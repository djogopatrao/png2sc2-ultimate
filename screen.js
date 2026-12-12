'use strict'
function check(ok, msg) { if (!ok) throw Error(msg) }
const head=Uint8Array.of(254,0,0,255,63,0,0)
function render(bg,ss) {
  check(Array.isArray(ss) && ss.length<=32,'Lista inválida ou mais de 32 sprites')
  const img=Uint8Array.from(bg), used=new Map(), lines=Array.from({length:192},()=>[])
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
  const v=new Uint8Array(16384)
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
  return join(head,v)
}
function decode(file) {
  check(file.length===16391 && head.every((b,i)=>file[i]===b),'Esperado SC2 completo de 16 KiB + 7')
  const v=file.subarray(7), bg=new Uint8Array(49152), ss=[]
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
function disk720(bas,sc2) {
  const disk=new Uint8Array(720*1024),fat=disk.subarray(512,2048)
  disk.set(bytes('MSX1ART '),3)
  disk.set(hex('0002020100027000a005f90300090002000000'),11)
  disk[30]=201; disk[510]=85; disk[511]=170
  fat.set([249,255,255])
  let k=2
  function add(n,name,buf) {
    const off=3584+32*n
    disk.set(bytes(name),off); disk[off+11]=32
    new DataView(disk.buffer).setUint16(off+24,0x2821,true)
    new DataView(disk.buffer).setUint16(off+26,k,true)
    new DataView(disk.buffer).setUint32(off+28,buf.length,true)
    disk.set(buf,7168+(k-2)*1024)
    for(let j=0;j<buf.length;j+=1024,k++) {
      const next=j+1024>=buf.length?4095:k+1, f=(3*k)>>1
      if(k&1) { fat[f]|=next<<4; fat[f+1]=next>>4 }
      else { fat[f]=next; fat[f+1]=next>>8 }
    }
  }
  add(0,'AUTOEXECBAS',bas); add(1,'TELA    SC2',sc2)
  disk.set(fat,2048)
  return disk
}

const palette=['000000','010101','3eb849','74d07d','5955e0','8076f1','b95e51','65dbef','db6559','ff897d','ccc35e','ded087','3aa241','b766b5','cccccc','ffffff']
const bytes=s=>new TextEncoder().encode(s)
const hex=s=>Uint8Array.from(s.match(/../g),x=>parseInt(x,16))
const colors=palette.map(hex)
function join(...parts){
  const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0))
  let pos=0
  for(const p of parts){out.set(p,pos);pos+=p.length}
  return out
}
function blank(x,y,c){return {x,y,c,mask:Array(16).fill('.'.repeat(16))}}
function pixel(s,i,j,on){
  const r=s.mask[j]
  s.mask[j]=r.slice(0,i)+(on?'#':'.')+r.slice(i+1)
}
function layers(txt,json){
  const rows=txt.trimEnd().split(/\r?\n/)
  check(rows.length===192&&rows.every(r=>/^[1-9a-f]{256}$/i.test(r)),'Fundo inválido. Use 192 linhas de 256 dígitos de 1 a F.')
  return {bg:Uint8Array.from(rows.join(''),h=>parseInt(h,16)),ss:JSON.parse(json)}
}
function verify({bg,ss}){
  check(bg.length===49152,'Tamanho incorreto do fundo')
  const view=render(bg,ss),file=encode(bg,ss),back=decode(file)
  const restored=render(back.bg,back.ss).img
  check(view.img.every((c,i)=>restored[i]===c),'Falha na reconstrução da VRAM')
  return {...view,file}
}
// Minimize weighted RGB error independently in each aligned eight-pixel run.
function convert(rgba,{limit=32,dither=0,contrast=100,brightness=0}={}){
  const bg=new Uint8Array(49152),target=bg.slice(),gain=new Float64Array(bg.length)
  // Gamma on the peak channel keeps RGB ratios and leaves black and white fixed.
  const gamma=2**(-brightness/50)
  const scale=Float64Array.from({length:256},(_,v)=>v ? (v/255)**(gamma-1) : 1)
  const threshold=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
  const cost=new Float64Array(128),first=new Float64Array(8)
  for(let k=0;k<bg.length;k+=8){
    for(let i=0;i<8;i++){
      let p=i+k,d=(threshold[((p>>6)&12)+(p&3)]-7.5)*dither*.09
      const j=4*p, factor=scale[Math.max(rgba[j],rgba[j+1],rgba[j+2])]
      const r=(rgba[j]*factor-128)*contrast/100+128+d
      const g=(rgba[j+1]*factor-128)*contrast/100+128+d
      const b=(rgba[j+2]*factor-128)*contrast/100+128+d
      first[i]=Infinity
      for(let c=1;c<=15;c++){
        let q=colors[c],err=3*(r-q[0])**2+5*(g-q[1])**2+2*(b-q[2])**2
        cost[c*8+i]=err
        if(err<first[i]){first[i]=err;target[p]=c}
      }
    }
    let best=Infinity,l=1,h=1
    for(let a=1;a<15&&best;a++)for(let b=a+1;b<=15;b++){
      let score=0
      for(let j=0;j<8&&score<best;j++)score+=Math.min(cost[8*a+j],cost[8*b+j])
      if(score<best){l=a;h=b;best=score}
    }
    for(let i=0;i<8;i++){
      let c=cost[8*l+i]<=cost[8*h+i]?l:h
      bg[k+i]=c
      gain[k+i]=cost[8*c+i]-first[i]
    }
  }
  return {bg,ss:repair(target,gain,limit),target}
}
// Integral images score every 16x16 window. Recalculate after each placement.
function repair(target,gain,limit){
  const ss=[],occ=new Uint8Array(192),sums=new Float64Array(257*193)
  while(ss.length<limit){
    let best=0,pick
    const blocked=new Set()
    for(let y=0;y<192;y++)if(occ[y]>=4)for(let j=Math.max(0,y-15);j<=y;j++)blocked.add(j)
    for(let c=1;c<=15;c++){
      let total=0
      for(let y=0;y<192;y++){
        let row=0
        for(let x=0;x<256;x++){
          let k=y*256+x,t=y*257+x+1
          if(target[k]===c)row+=gain[k]
          sums[t+257]=row+sums[t]
        }
        total+=row
      }
      if(total<=best)continue
      for(let y=0;y<=176;y++)if(!blocked.has(y)){
        for(let x=0;x<=240;x++){
          let k=y*257+x,m=k+4112
          let score=sums[m+16]-sums[m]-sums[k+16]+sums[k]
          if(score>best+.001){pick=[x,y,c];best=score}
        }
      }
    }
    if(!pick)break
    let [x,y,c]=pick,s=blank(x,y,c)
    for(let j=0;j<16;j++){
      occ[y+j]++
      for(let i=0;i<16;i++){
        let k=(y+j)*256+x+i
        if(target[k]===c&&gain[k]>0){pixel(s,i,j,true);gain[k]=0}
      }
    }
    ss.push(s)
  }
  return ss
}
function crc(b){
  let v=-1
  for(const c of b){v^=c;for(let i=0;i<8;i++)v=(v>>>1)^((v&1)?0xedb88320:0)}
  return (v^-1)>>>0
}
function num(v,n=4,little=true){
  let b=new Uint8Array(n)
  for(let i=0;i<n;i++)b[little?i:n-1-i]=v>>>(i*8)
  return b
}
const le=n=>num(n,2),be=n=>num(n,4,false)
function zip(files){
  let offset=0,local=[],central=[]
  for(let [name,b] of Object.entries(files)){
    let n=bytes(name),info=join(le(20),le(0),le(0),le(0),le(33),num(crc(b)),num(b.length),num(b.length),le(n.length),le(0))
    let entry=join(num(0x04034b50),info,n,b)
    local.push(entry)
    central.push(join(num(0x02014b50),le(20),info,new Uint8Array(10),num(offset),n))
    offset+=entry.length
  }
  let dir=join(...central)
  return join(...local,dir,num(0x06054b50),num(0),le(local.length),le(local.length),num(dir.length),num(offset),le(0))
}
async function indexed(p){
  function chunk(t,b){let data=join(bytes(t),b);return join(be(b.length),data,be(crc(data)))}
  const rows=new Uint8Array(192*257)
  for(let y=0;y<192;y++)rows.set(p.subarray(256*y,256*y+256),y*257+1)
  let stream=new Blob([rows]).stream().pipeThrough(new CompressionStream('deflate'))
  let packed=new Uint8Array(await new Response(stream).arrayBuffer())
  return join(hex('89504e470d0a1a0a'),chunk('IHDR',join(be(256),be(192),Uint8Array.of(8,3,0,0,0))),chunk('PLTE',join(...colors)),chunk('IDAT',packed),chunk('IEND',new Uint8Array()))
}
const loader=bytes('10 COLOR 15,1,1\r\n20 SCREEN 2,2\r\n30 BLOAD "TELA.SC2",S\r\n40 IF STRIG(0)=0 THEN 40\r\n50 SCREEN 0:END\r\n\x1a')
if(typeof module!=='undefined')module.exports={colors,verify,decode,render,convert,disk720,loader,layers,indexed,zip}
