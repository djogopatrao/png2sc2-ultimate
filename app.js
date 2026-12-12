'use strict'
const $=id=>document.getElementById(id)
const paths={
 folder:'M2 18V5h8l2 3h10v3M2 19l3-8h18l-3 8z',
 image:'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M15 7h1v1h-1z',
 undo:'M3 10l5-5M3 10l5 5M4 10h11a6 6 0 010 12',
 redo:'M21 10l-5-5M21 10l-5 5M20 10H9a6 6 0 000 12',
 help:'M22 12a10 10 0 11-20 0 10 10 0 1120 0 M9 9a3 3 0 116 0c0 2-3 2-3 5 M12 17h.1',
 download:'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
 hand:'M7 13V6a1.5 1.5 0 013 0v5-7a1.5 1.5 0 013 0v7-6a1.5 1.5 0 013 0v7-4a1.5 1.5 0 013 0v7q0 7-7 7c-4 0-5-3-9-8-1-2 1-4 4-1z',
 pen:'M3 21l1-5L17 3q1-1 3 1t1 3L8 20zM14 6l4 4M4 16l4 4',
 fill:'M3 13l10-10 8 8-10 10zM3 13h16M4 2l9 9M20 16q-4 6 0 6t0-6z',
 pick:'M4 20l1-5L15 5l4 4L9 19zM12 4l8 8M16 6l3-3q3-1 2 2l-3 3',
 sprite:'M7 3v3h10V3M7 6H5v4H2v8h3v-4h14v4h3v-8h-3V6h-2M7 14v5h4M17 14v5h-4M8 10h1m6 0h1',
 grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
 box:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6M8 8h8v8H8z',
 target:'M20 12a8 8 0 11-16 0 8 8 0 1116 0M12 1v6M12 17v6M1 12h6M17 12h6M11 12h2',
 fit:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
 convert:'M3 10a9 9 0 0116-4l2 3M21 3v6h-6M21 14a9 9 0 01-16 4l-2-3M3 21v-6h6',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'
}
for(let b of document.querySelectorAll('[data-icon]')){
  b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[b.dataset.icon]+'"/></svg>')
  if(b.title)b.setAttribute('aria-label',b.title)
}
let state,view,mode='img',tool='pan',ink=15,sel=0,placing=false
let grid=false,boxes=false,errors=false,zoom=1,auto=true,dx=0,dy=0
let delay,job,drag,toastTimer,opening=0,historyBack=[],historyNext=[]
const stage=$('stage'),screenCtx=$('canvas').getContext('2d')
const opts=()=>({limit:+$('limit').value,dither:+$('dither').value,brightness:+$("brightness").value,contrast:+$('contrast').value,ratio:$('ratio').value,sample:$('sample').value})
function feedback(msg){
  $('notice').textContent=msg;$('notice').hidden=false
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('notice').hidden=true,4300)
}
function safe(fn){try{fn()}catch(e){feedback(e.message)}}
function color(i){
  ink=i;$('ink').style.background='#'+palette[i]
  $('color').textContent=i.toString(16).toUpperCase()+' · #'+palette[i].toUpperCase()
  Array.from($('palette').children).forEach((b,n)=>b.classList.toggle('active',n===i))
}
palette.forEach((v,i)=>{
  let b=document.createElement('button')
  b.title=i?i+' · #'+v:'Transparente (reservado)'
  b.textContent=i.toString(16).toUpperCase()
  b.disabled=!i
  if(i)b.style.background='#'+v
  b.style.color=[0,1,4,6,12].includes(i)?'white':'#111'
  b.onclick=()=>color(i);$('palette').append(b)
})
function updateLabels(){
  const brightness=+$("brightness").value
  $("br").textContent=(brightness>0?"+":"")+brightness+"%"
  $('co').textContent=$('contrast').value+'%';$('li').textContent=$('limit').value+' / 32';$('di').textContent=$('dither').value+'%'
}
function setOptions(o){
  for(let k in o)$(k).value=o[k]
  updateLabels()
}
function status(){
  $('status').classList.toggle('busy',!!job)
  $('status').textContent=job?(job.autoFit?'Ajustando imagem…':'Convertendo imagem…'):state?'SC2 válido · 6.144 blocos verificados':'Preparando tela…'
  for(const el of document.querySelectorAll('#settings input,#settings select,#reset'))el.disabled=!state||!!job?.reset
  $('save').disabled=$('convert').disabled=!!job||!state
  $('undo').disabled=!!job||!historyBack.length
  $('redo').disabled=!!job||!historyNext.length
}
function imageOf(p){
  const a=new ImageData(256,192)
  p.forEach((v,k)=>{if(v){a.data.set(colors[v],k*4);a.data[k*4+3]=255}})
  return a
}
function old(stack,item){stack.push(item);if(stack.length>30)stack.shift()}
function commit(next,remember=true,reset=false){
  const result=verify(next)
  if(remember&&state){old(historyBack,state);historyNext=[]}
  state=next;view=result
  $('hint').textContent=next.q!=null&&!next.edited
    ? 'Semelhança com o original · '+formatScore(next.before)+' → '+formatScore(next.q)
    : 'Os ajustes são aplicados automaticamente neste navegador.'
  if(reset){auto=true;dx=dy=0;sel=0;mode='img';errors=false;boxes=false;placing=false}
  sel=Math.max(0,Math.min(sel,state.ss.length-1))
  $('name').textContent=state.name;$('name').title=state.name
  const n=state.ss.length,peak=Math.max(...view.lines.map(l=>l.length))
  $('count').textContent=n+' / 32';$('bar').style.width=n/32*100+'%';$('peak').textContent=peak+' / 4'
  const diff=state.target?.reduce((s,c,k)=>s+(c!==view.img[k]),0)
  $('errors').disabled=!state.target
  if(!state.target)errors=false
  $('report').innerHTML='<p>6.144 blocos válidos · 0 sobreposições<br>49.152 pixels conferidos na VRAM<br>'+view.lines.filter(l=>l.length===4).length+' linhas com quatro sprites'+(diff==null?'':'<br>'+diff.toLocaleString('pt-BR')+' pixels diferentes do alvo quantizado')+'</p>'
  let ctx=$('chart').getContext('2d')
  ctx.clearRect(0,0,576,140)
  view.lines.forEach((l,y)=>{ctx.fillStyle=l.length===4?'#e39a3b':'#5b8def';ctx.fillRect(3*y,140,2,-Math.max(2,l.length*34))})
  $('list').replaceChildren(...state.ss.map((s,i)=>new Option('#'+i+' · Cor '+s.c+' · '+s.x+', '+s.y,i)))
  if(!n)$('list').add(new Option('Sem sprites',''))
  $('new').disabled=n>=32
  spriteDetail();status();paint()
}
function change(fn){
  if(!state||job)return
  safe(()=>{let next={...state,bg:state.bg.slice(),ss:structuredClone(state.ss)}
    fn(next);next.edited=true;commit(next)})
}
function travel(from,to){
  if(!from.length||job)return
  old(to,state);const next=from.pop();setOptions(next.options);commit(next,false);status()
}
$('undo').onclick=()=>travel(historyBack,historyNext)
$('redo').onclick=()=>travel(historyNext,historyBack)
function show(modeName){
  mode=modeName
  if(mode!=='img')errors=false
  paint()
}
function paint(){
  if(!view)return
  let p=view.img
  if(mode==='sprites'){
    p=new Uint8Array(49152)
    for(let s of state.ss)s.mask.forEach((r,j)=>{for(let i=0;i<16;i++)if(r[i]==='#')p[(s.y+j)*256+s.x+i]=s.c})
  }
  screenCtx.putImageData(mode==='source'?state.source:imageOf(mode==='bg'?state.bg:p),0,0)
  document.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('active',mode===b.dataset.view))
  layout()
}
function layout(){
  if(!state)return
  let sw=stage.clientWidth,sh=stage.clientHeight
  if(auto)zoom=Math.max(.1,Math.min((sw-12)/256,(sh-12)/192))
  const w=Math.round(zoom*256),h=Math.round(zoom*192)
  let clamp=(d,m)=>Math.min(m,Math.max(-m,d))
  dx=clamp(dx,Math.max(0,(w-sw)/2));dy=clamp(dy,Math.max(0,(h-sh)/2))
  Object.assign($('sheet').style,{width:w+'px',height:h+'px',left:Math.round((sw-w)/2+dx)+'px',top:Math.round((sh-h)/2+dy)+'px'})
  $('scale').textContent=Math.round(zoom*100)+'%'
  const o=$('overlay')
  o.width=w;o.height=h
  let c=o.getContext('2d'),a=w/256,b=h/192
  if(errors&&state.target){
    c.fillStyle='#090b1688';c.fillRect(0,0,w,h);c.fillStyle='#ff635e'
    state.target.forEach((v,k)=>{if(v!==view.img[k])c.fillRect((k%256)*a,(k>>8)*b,a,b)})
  }
  if(grid){
    c.fillStyle='#8fcaff75'
    for(let x=0;x<w;x+=8*a)c.fillRect(Math.round(x),0,1,h)
    c.fillStyle='#8fcaff40'
    for(let y=0;y<h;y+=b*(zoom>=4?1:8))c.fillRect(0,Math.round(y),w,1)
  }
  if((boxes||tool==='sprite')&&mode!=='source'&&mode!=='bg'){
    state.ss.forEach((s,n)=>{
      c.strokeStyle=n===sel?'#ffcf51':'#70ddff';c.lineWidth=n===sel?2:1
      c.strokeRect(s.x*a,s.y*b,16*a,16*b)
    })
  }
  for(let [id,v] of Object.entries({grid,boxes,errors}))$(id).classList.toggle('active',v)
  $('tip').textContent=errors?'Vermelho · diferenças da imagem quantizada':grid?'Grade '+(zoom>=4?'8 × 1':'8 × 8 · amplie a 400% para ver as linhas'):({pan:'Arraste para mover · Use a roda para ampliar',pen:'Lápis · Desenhe no fundo com até duas cores por faixa',pick:'Clique para escolher uma cor',fill:'Preenchimento · Clique em uma área do fundo',sprite:placing?'Clique na tela para criar um sprite':'Clique em um sprite para editar a máscara'})[tool]
}
new ResizeObserver(layout).observe(stage)
function resize(f,x=0,y=0){
  let before=zoom;auto=false;zoom=Math.max(.5,Math.min(16,zoom*f))
  dx=x-(x-dx)*zoom/before;dy=y-(y-dy)*zoom/before;layout()
}
$('minus').onclick=()=>resize(.8);$('plus').onclick=()=>resize(1.25)
$('fit').onclick=()=>{auto=true;dx=dy=0;layout()}
stage.onwheel=e=>{
  e.preventDefault();let r=stage.getBoundingClientRect()
  resize(e.deltaY<0?1.22:1/1.22,e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
}
$('grid').onclick=()=>{grid=!grid;layout()}
$('boxes').onclick=()=>{boxes=!boxes;show('img')}
$('errors').onclick=()=>{errors=!errors;show('img')}
function tab(id){
  for(let b of document.querySelectorAll('[data-tab]')){
    let on=b.dataset.tab===id
    b.classList.toggle('active',on);$(b.dataset.tab).hidden=!on
  }
}
function setTool(t){
  tool=t;placing=false
  stage.style.cursor=t==='pan'?'grab':'crosshair'
  for(let b of document.querySelectorAll('[data-tool]'))b.classList.toggle('active',t===b.dataset.tool)
  if(t==='sprite'){tab('editor');show('img');spriteDetail()}
  if(t==='pen'||t==='fill')show('bg')
  layout()
}
for(let b of document.querySelectorAll('[data-tool]'))b.onclick=()=>setTool(b.dataset.tool)
for(let b of document.querySelectorAll('[data-view]'))b.onclick=()=>{if(tool!=='pick')setTool('pan');show(b.dataset.view)}
for(let b of document.querySelectorAll('[data-tab]'))b.onclick=()=>{if(b.dataset.tab==='editor')setTool('sprite');else{tab(b.dataset.tab);if(tool==='sprite')setTool('pan')}}
function spriteDetail(){
  const s=state?.ss[sel]
  $('list').value=sel
  $('del').disabled=!s;$('spriteDetails').hidden=!s
  $('spriteHint').textContent=placing?'Clique no primeiro pixel do novo sprite.':s?'Edite a posição ou a máscara de 16 × 16.':'Use + e clique na tela para criar um sprite.'
  if(!s)return
  $('sx').value=s.x;$('sy').value=s.y
  const c=$('mask').getContext('2d')
  c.fillStyle='#3b3e47';c.fillRect(0,0,256,256)
  s.mask.forEach((r,j)=>{for(let i=0;i<16;i++){
    c.fillStyle=r[i]==='#'?'#'+palette[s.c]:((i+j)%2?'#1b1d22':'#23262d')
    c.fillRect(i*16,j*16,15,15)
  }})
}
$('list').onchange=()=>{sel=+$('list').value;placing=false;spriteDetail();layout()}
$('new').onclick=()=>{setTool('sprite');placing=true;spriteDetail();layout()}
$('del').onclick=()=>change(a=>a.ss.splice(sel,1))
for(let id of ['sx','sy'])$(id).onchange=()=>{change(a=>a.ss[sel][id[1]]=+$(id).value);spriteDetail()}
$('recolor').onclick=()=>change(a=>a.ss[sel].c=ink)
$('mask').onclick=e=>change(a=>{
  let i=Math.floor(e.offsetX*16/$('mask').clientWidth),j=Math.floor(e.offsetY*16/$('mask').clientHeight)
  let s=a.ss[sel];pixel(s,i,j,s.mask[j][i]!== '#')
})
$('chart').onmousemove=e=>{
  let y=Math.min(191,Math.floor(e.offsetX*192/$('chart').clientWidth))
  $('chartInfo').textContent='Y '+y+' · '+(view.lines[y].map(i=>'#'+i).join(', ')||'Sem sprites')
}
function point(e){
  const r=$('sheet').getBoundingClientRect()
  const x=Math.floor((e.clientX-r.left)*256/r.width),y=Math.floor((e.clientY-r.top)*192/r.height)
  return {x,y,k:y*256+x,ok:x>=0&&y>=0&&x<256&&y<192}
}
function flood(bg,k){
  let queue=[k],c=bg[k]
  if(c===ink)return
  while(queue.length){
    let n=queue.pop()
    if(bg[n]!==c)continue
    bg[n]=ink
    if(n%256)queue.push(n-1)
    if(n%256<255)queue.push(n+1)
    queue.push(n+256,n-256)
  }
}
stage.onpointerdown=e=>{
  if(!state||job||drag)return
  let {x,y,k,ok}=point(e)
  stage.setPointerCapture(e.pointerId)
  if(tool==='pan'||e.button===1){drag={x:e.clientX-dx,y:e.clientY-dy};return}
  if(!ok)return
  if(tool==='pick'||e.button===2){
    let c=mode==='source'?nearest(state.source.data,k):mode==='bg'?state.bg[k]:view.img[k]
    color(c);return
  }
  if(tool==='sprite'){
    if(placing){
      change(a=>{
        let s=blank(Math.min(240,x),Math.min(176,y),ink)
        pixel(s,x-s.x,y-s.y,true);a.ss.push(s)
      })
      placing=false;sel=Math.max(0,state.ss.length-1)
    }else{
      const hit=state.ss.filter(s=>x>=s.x&&y>=s.y&&x<s.x+16&&y<s.y+16)
      const s=hit.find(s=>s.mask[y-s.y][x-s.x]==='#')||hit[0]
      if(s)sel=state.ss.indexOf(s)
      else feedback('Use + no painel para adicionar um sprite.')
    }
    spriteDetail();layout();return
  }
  if(tool==='fill')change(a=>flood(a.bg,k))
  if(tool==='pen'){
    drag={points:new Set([k]),x,y};screenCtx.fillStyle='#'+palette[ink];screenCtx.fillRect(x,y,1,1)
  }
}
stage.oncontextmenu=e=>e.preventDefault()
stage.onpointermove=e=>{
  let {x,y,ok}=point(e)
  $('pos').textContent=ok?'X '+x+'  Y '+y+'  ·  '+view.lines[y].length+'/4':''
  if(!drag)return
  if(!drag.points){dx=e.clientX-drag.x;dy=e.clientY-drag.y;layout();return}
  if(!ok)return
  let n=Math.max(1,Math.abs(x-drag.x),Math.abs(y-drag.y))
  for(let i=1;i<=n;i++){
    let a=Math.round(drag.x+(x-drag.x)*i/n),b=Math.round(drag.y+(y-drag.y)*i/n)
    drag.points.add(b*256+a);screenCtx.fillRect(a,b,1,1)
  }
  drag.x=x;drag.y=y
}
stage.onpointerup=()=>{
  if(drag?.points){change(a=>drag.points.forEach(k=>a.bg[k]=ink));paint()}
  drag=null
}
stage.onpointercancel=()=>{drag=null;paint()}
function nearest(data,k){
  let dist=Infinity,idx=1
  for(let i=1;i<=15;i++){
    const d=colors[i].reduce((sum,v,j)=>sum+(v-data[k*4+j])**2,0)
    if(d<dist){idx=i;dist=d}
  }
  return idx
}
function raster(input,o){
  if(input instanceof ImageData)return input
  const c=document.createElement('canvas');c.width=256;c.height=192
  let g=c.getContext('2d')
  g.fillStyle='#010101';g.fillRect(0,0,256,192)
  g.imageSmoothingEnabled=o.sample==='smooth';g.imageSmoothingQuality='high'
  let w=input.width,h=input.height,f=(o.ratio==='fit'?Math.min:Math.max)(256/w,192/h)
  w=o.ratio==='stretch'?256:Math.max(1,Math.round(w*f))
  h=o.ratio==='stretch'?192:Math.max(1,Math.round(h*f))
  g.drawImage(input,Math.round((256-w)/2),Math.round((192-h)/2),w,h)
  return g.getImageData(0,0,256,192)
}
const formatScore=n=>n.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})
function stopJob(){
  clearTimeout(delay)
  job?.terminate()
  job=null
}
function processImage(input,name,reset,autoFit=false){
  stopJob()
  const options=opts(),source=raster(input,options)
  const task=new Worker('worker.js?v=3')
  job=task;task.reset=reset;task.autoFit=autoFit;status()
  const done=({data})=>{
    if(job!==task)return
    if(data.progress){$('status').textContent='Ajuste automático · teste '+data.progress;return}
    stopJob();status()
    if(data.error){if(state)setOptions(state.options);return feedback(data.error)}
    safe(()=>{
      const chosen=data.options||options
      setOptions(chosen)
      commit({...data,input,name,source,options:chosen},true,reset)
      show('img')
      if(reset){setTool('pan');tab('settings')}
    })
  }
  task.onmessage=done
  task.onerror=()=>done({data:{error:'Falha no conversor. Abra o site via HTTP ou HTTPS.'}})
  task.postMessage({rgba:source.data,options,autoFit})
}
function attach(doc,name){
  const source=imageOf(verify(doc).img)
  commit({...doc,name,options:opts(),input:source,source},true,true)
  setTool('pan');tab('stats')
  feedback('Camadas preservadas. Converter novamente recalcula o fundo e os sprites.')
}
async function openFiles(list){
  if(!list.length)return
  const id=++opening
  stopJob();if(state)setOptions(state.options);status()
  try{
    const f=list[0]
    if(list.length===2){
      let txt=list.find(a=>/\.txt$/i.test(a.name)),json=list.find(a=>/\.json$/i.test(a.name))
      check(txt&&json,'Selecione fundo.txt e sprites.json juntos.')
      const pair=await Promise.all([txt.text(),json.text()])
      if(id===opening)attach(layers(...pair),'Camadas')
    }else if(list.length!==1)throw Error('Abra uma imagem, um SC2 ou o par TXT e JSON.')
    else if(/\.sc2$/i.test(f.name)){
      const buf=new Uint8Array(await f.arrayBuffer())
      if(id===opening)attach(decode(buf),f.name)
    }else{
      check(/\.(png|webp|jpe?g|bmp|gif)$/i.test(f.name),'Abra uma imagem, um SC2 ou selecione fundo.txt e sprites.json juntos.')
      let img=await createImageBitmap(f)
      if(id===opening)processImage(img,f.name,true)
    }
  }catch(e){feedback(e.message)}
}
$('open').onclick=()=>$('files').click()
$('files').onchange=()=>{openFiles([...$('files').files]);$('files').value=''}
document.ondragover=e=>{e.preventDefault();stage.classList.add('drag')}
document.ondragleave=e=>{if(!e.relatedTarget)stage.classList.remove('drag')}
document.ondrop=e=>{e.preventDefault();stage.classList.remove('drag');openFiles([...e.dataTransfer.files])}
document.onpaste=e=>{if(e.clipboardData.files.length)openFiles([...e.clipboardData.files])}
const defaults=opts()
const tips={
  ratio:['Enquadramento','Ajustar preserva a imagem inteira e adiciona margens pretas quando necessário. Preencher corta as bordas para ocupar a tela. Esticar usa os 256 × 192 pixels e pode deformar a imagem.'],
  sample:['Reamostragem','Pixel art mantém bordas nítidas ao redimensionar. Suave mistura pixels vizinhos e pode reduzir serrilhados em fotos e ilustrações.'],
  brightness:['Brilho','Aumente para revelar detalhes nas sombras ou diminua para escurecer os meios-tons. A curva de gama preserva o preto e o branco puros. Em 0% não há correção.'],
  contrast:['Contraste','Acima de 100%, tons claros e escuros ficam mais separados. Reduza para recuperar detalhes que se confundem com preto ou branco.'],
  dither:['Retícula ordenada','Alterna cores em um padrão de pontos para simular tons intermediários. Use 0% para letras e áreas sólidas. Aumente aos poucos para suavizar degradês.'],
  limit:['Limite de sprites','Define quantos dos 32 sprites podem recuperar detalhes de cor. Use 0 para gerar só o fundo. O MSX1 exibe até quatro sprites por linha, mesmo quando há pixels transparentes.'],
  convert:['Ajuste automático','Testa combinações de brilho, contraste e retícula. Compara estrutura, luminosidade e cores com o original redimensionado. Avalia os finalistas com sprites e mantém o ajuste atual se nenhum melhorar a pontuação. Quanto mais perto de 100, maior a semelhança. Confira a legibilidade dos textos e os rostos.']
}
for(const b of document.querySelectorAll('[data-help]')){
  const [title,description]=tips[b.dataset.help]
  b.title=description
  b.onclick=()=>dialog(title,'<p>'+description+'</p>')
}
function adjust(autoFit=false){
  updateLabels()
  if(!state||job?.reset)return
  if((state.edited||!state.target)&&!job&&
     !confirm('Recalcular o fundo e os sprites? Isso substitui as camadas atuais. Você poderá desfazer.')){
    setOptions(state.options);return
  }
  stopJob()
  if(autoFit)return processImage(state.input,state.name,false,true)
  job={terminate:()=>clearTimeout(delay)}
  status()
  delay=setTimeout(()=>processImage(state.input,state.name,false),100)
}
$('reset').onclick=()=>{setOptions(defaults);adjust()}
$('example').onclick=()=>{opening++;setOptions(defaults);processImage(sunset(),'Farol.png',true)}
$('convert').onclick=()=>adjust(true)
$('settings').oninput=()=>adjust()
function csv(){
  return bytes('y,quantidade,indices\n'+view.lines.map((l,y)=>[y,l.length,l.join(' ')].join(',')).join('\n')+'\n')
}
function download(name,data){
  const a=document.createElement('a'),url=URL.createObjectURL(new Blob([data],{type:'application/octet-stream'}))
  a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)
}
function dialog(title,html){
  $('title').textContent=title;$('content').innerHTML=html;$('modal').showModal()
}
$('close').onclick=()=>$('modal').close()
$('help').onclick=()=>dialog('PNG2SC2 Ultimate',`
<p>Abra ou arraste um PNG, JPEG, WebP, BMP, GIF estático, um SC2 completo ou o par fundo.txt e sprites.json. Também é possível colar uma imagem.</p>
<p>A conversão escolhe duas cores por grupo de 8 × 1 e recupera detalhes com sprites de 16 × 16. A retícula simula tons intermediários. Confira o resultado antes de exportar.</p>
<p>H mover · P lápis · F preencher · I conta-gotas · S sprites · G grade · B caixas · D diferenças · 0 ajustar · Ctrl+Z desfazer.</p>
<p>O lápis e o balde editam o fundo. Se precisar de uma terceira cor, use + em Sprites. Cada sprite ocupa 16 linhas, mesmo com pixels transparentes.</p>
<p>As imagens ficam no navegador. Baixe o ZIP antes de fechar a página para preservar as camadas.</p>
<p><a href="https://github.com/djogopatrao/png2sc2-ultimate/blob/main/Guia-MSX1-SCREEN2.md" target="_blank" rel="noopener">Guia de SCREEN 2 ↗</a></p>`)
$('csv').onclick=()=>download('linhas.csv',csv())
$('save').onclick=()=>{
  dialog('Exportar tela','<p>256 × 192 · '+state.ss.length+' sprites · 16 KiB de VRAM</p>')
  const {file,img}=view,{bg,ss}=state
  const entries=[
    ['TELA.SC2','VRAM com cabeçalho',()=>file],
    ['TELA.DSK','Disquete com AUTOEXEC.BAS',()=>disk720(loader,file)],
    ['TELA.png','Imagem indexada',()=>indexed(img)],
    ['fundo.png','Fundo sem sprites',()=>indexed(bg)],
    ['camadas.zip','Fundo TXT e sprites JSON',()=>zip(editable())],
    ['TELA.zip','Pacote completo',async()=>zip({...editable(),'TELA.SC2':file,'TELA.DSK':disk720(loader,file),'AUTOEXEC.BAS':loader,'linhas.csv':csv(),'TELA.png':await indexed(img),'fundo.png':await indexed(bg)})]
  ]
  function editable(){return {'fundo.txt':bytes([...bg].map(n=>n.toString(16)).join('').toUpperCase().match(/.{256}/g).join('\n')+'\n'),'sprites.json':bytes(JSON.stringify(ss,null,2)+'\n')}}
  for(let [name,label,run] of entries){
    const b=document.createElement('button')
    b.innerHTML=label+'<code>'+name+'</code>'
    b.onclick=async()=>{try{download(name,await run());$('modal').close()}catch(e){$('modal').close();feedback(e.message)}}
    $('content').append(b)
  }
}
document.onkeydown=e=>{
  if($('modal').open||/INPUT|SELECT/.test(e.target.tagName))return
  const k=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){
    if(k==='z'||k==='y'){e.preventDefault();$(e.shiftKey||k==='y'?'redo':'undo').click()}
    return
  }
  const toolKey={p:'pen',i:'pick',f:'fill',s:'sprite',h:'pan'}
  if(toolKey[k])setTool(toolKey[k])
  const btn={g:'grid',b:'boxes',d:'errors',0:'fit','+':'plus','-':'minus'}
  if(btn[k])$(btn[k]).click()
}
color(15);setTool('pan');updateLabels();$('example').click()
