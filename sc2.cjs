const fs = require('node:fs')
const path = require('node:path')
const z = require('node:zlib')
const [op, src, dest] = process.argv.slice(2)
function check(ok, msg) { if (!ok) throw Error(msg) }
const head = Buffer.from('fe0000ff3f0000','hex')
const pal = Buffer.from('0000000101013eb84974d07d5955e08076f1b95e5165dbef'+
  'db6559ff897dccc35eded0873aa241b766b5ccccccffffff','hex')
function png(p) {
  function u(n) { const a=Buffer.alloc(4); a.writeUInt32BE(n); return a }
  function chunk(t,b) {
    const data=Buffer.concat([Buffer.from(t),b])
    return Buffer.concat([u(b.length),data,u(z.crc32(data))])
  }
  const rows=Buffer.alloc(257*192)
  for(let y=0;y<192;y++) p.copy(rows,257*y+1,256*y,256*y+256)
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
    chunk('IHDR',Buffer.concat([u(256),u(192),Buffer.from([8,3,0,0,0])])),
    chunk('PLTE',pal),chunk('IDAT',z.deflateSync(rows)),chunk('IEND',Buffer.alloc(0))])
}
function render(bg,ss) {
  check(Array.isArray(ss) && ss.length<=32,'Lista inválida ou mais de 32 sprites')
  const img=Buffer.from(bg), used=new Map(), lines=Array.from({length:192},()=>[])
  ss.forEach(({x,y,c,mask},n)=>{
    check([x,y,c].every(Number.isInteger) && x>=0 && x<=240 && y>=0 && y<=176 &&
      c>=1 && c<=15,'Posição ou cor inválida no sprite '+n)
    check(Array.isArray(mask) && mask.length===16 &&
      mask.every(r=>typeof r==='string' && /^[.#]{16}$/.test(r)) &&
      mask.some(r=>r.includes('#')),'Máscara inválida ou vazia no sprite '+n)
    mask.forEach((r,j)=>{
      const ids=lines[y+j]
      ids.push(n)
      check(ids.length<=4,'Quinto sprite em y='+(y+j)+' — índices '+ids)
      for(let i=0;i<16;i++) if(r[i]==='#') {
        const k=(y+j)*256+x+i
        check(!used.has(k),'Sobreposição em '+(x+i)+','+(y+j)+' — '+used.get(k)+' e '+n)
        img[k]=c; used.set(k,n)
      }
    })
  })
  return {img,lines}
}
function encode(bg,ss) {
  const v=Buffer.alloc(16384)
  for(let i=0;i<768;i++) v[0x1800+i]=i&255
  for(let y=0;y<192;y++) for(let x=0;x<256;x+=8) {
    const k=256*y+x, a=bg.subarray(k,k+8)
    const cs=[...new Set(a)].sort((a,b)=>a-b)
    check(cs.length<=2 && cs[0]>=1 && cs.at(-1)<=15,
      'Bloco inválido x='+x+'..'+(x+7)+' y='+y+' cores '+cs)
    const off=(y>>3)*256+x+(y&7)
    let bits=0
    for(const c of a) bits=(bits<<1)|Number(c!==cs[0])
    v[off]=bits
    v[0x2000+off]=(cs.at(-1)<<4)|cs[0]
  }
  ss.forEach(({x,y,c,mask},n)=>{
    v.set([(y-1)&255,x,4*n,c],0x1b00+4*n)
    mask.forEach((r,j)=>{
      for(let i=0;i<16;i++) if(r[i]==='#')
        v[0x3800+n*32+(i>>3)*16+j]|=128>>(i&7)
    })
  })
  if(ss.length<32) v[0x1b00+ss.length*4]=208
  return Buffer.concat([head,v])
}
function decode(file) {
  check(file.length===16391 && file.subarray(0,7).equals(head),'Esperado SC2 completo de 16 KiB + 7')
  const v=file.subarray(7), bg=Buffer.alloc(49152), ss=[]
  for(let k=0;k<bg.length;k++) {
    const x=k&255, y=k>>8
    const tile=v[0x1800+(y>>3)*32+(x>>3)]
    const off=(y>>6)*2048+tile*8+(y&7)
    bg[k]=(v[0x2000+off]>>((v[off]&(128>>(x&7)))?4:0))&15
    check(bg[k]!==0,'Cor 0 no fundo em '+x+','+y)
  }
  for(let n=0;n<32;n++) {
    const a=0x1b00+n*4, sy=v[a]
    if(sy===208) break
    const x=v[a+1], y=(sy+1)&255, t=v[a+2], c=v[a+3]
    check(!(t&3) && !(c&240),'Atributos fora do perfil no sprite '+n)
    const mask=[]
    for(let j=0;j<16;j++) {
      let row=''
      for(let i=0;i<16;i++) {
        const bits=v[0x3800+8*t+16*(i>>3)+j]
        row+=(bits&(128>>(i&7)))?'#':'.'
      }
      mask.push(row)
    }
    ss.push({x,y,c,mask})
  }
  return {bg,ss}
}
function read(dir,name) { return fs.readFileSync(path.join(dir,name),'utf8') }
function main() {
  check(src && dest && ['build','split'].includes(op),'Uso: node sc2.cjs build|split origem pasta-nova')
  check(!fs.existsSync(dest),'Escolha uma pasta de saída nova')
  let file, expected
  if(op==='build') {
    const rows=read(src,'fundo.txt').trimEnd().split(/\r?\n/)
    check(rows.length===192 && rows.every(r=>/^[1-9A-Fa-f]{256}$/.test(r)),
      'fundo.txt requer 192 linhas de 256 dígitos entre 1 e F')
    const bg=Buffer.from([...rows.join('')].map(h=>parseInt(h,16)))
    const ss=JSON.parse(read(src,'sprites.json'))
    expected=render(bg,ss).img
    file=encode(bg,ss)
  } else file=fs.readFileSync(src)
  const {bg,ss}=decode(file), {img,lines}=render(bg,ss)
  if(expected) check(expected.equals(img),'A composição mudou na codificação')
  fs.mkdirSync(dest,{recursive:true})
  function save(name,data) { fs.writeFileSync(path.join(dest,name),data) }
  const hex=[...bg].map(n=>n.toString(16)).join('').toUpperCase()
  save('fundo.txt',hex.match(/.{256}/g).join('\n')+'\n')
  save('sprites.json',JSON.stringify(ss,null,2)+'\n')
  save('fundo.png',png(bg)); save('TELA.png',png(img))
  save('linhas.csv','y,quantidade,indices\n'+lines.map((l,y)=>[y,l.length,l.join(' ')].join(',')).join('\n')+'\n')
  if(op==='build') {
    save('TELA.SC2',file)
    save('AUTOEXEC.BAS','10 COLOR 15,1,1\r\n20 SCREEN 2,2\r\n30 BLOAD "TELA.SC2",S\r\n40 IF STRIG(0)=0 THEN 40\r\n50 SCREEN 0:END\r\n\x1a')
    save("TELA.DSK",disk720(fs.readFileSync(path.join(dest,"AUTOEXEC.BAS")),file))
  }
  console.log({blocos:6144,sprites:ss.length,pico:Math.max(...lines.map(l=>l.length)),pixels:img.length})
}
function disk720(bas,sc2) {
  const disk=Buffer.alloc(720*1024),fat=disk.subarray(512,2048)
  disk.write('MSX1ART ',3)
  disk.set(Buffer.from('0002020100027000a005f90300090002000000','hex'),11)
  disk[30]=201; disk[510]=85; disk[511]=170
  fat.set([249,255,255])
  let k=2
  function add(n,name,buf) {
    const off=3584+32*n
    disk.write(name,off); disk[off+11]=32
    disk.writeUInt16LE(0x2821,off+24)
    disk.writeUInt16LE(k,off+26)
    disk.writeUInt32LE(buf.length,off+28)
    buf.copy(disk,7168+(k-2)*1024)
    for(let j=0;j<buf.length;j+=1024,k++) {
      const next=j+1024>=buf.length?4095:k+1, f=(3*k)>>1
      if(k&1) { fat[f]|=next<<4; fat[f+1]=next>>4 }
      else { fat[f]=next; fat[f+1]=next>>8 }
    }
  }
  add(0,'AUTOEXECBAS',bas); add(1,'TELA    SC2',sc2)
  fat.copy(disk,2048)
  return disk
}
main()
