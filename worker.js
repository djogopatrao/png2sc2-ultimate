if(typeof importScripts==='function')importScripts('screen.js?v=3')

function optimizer({colors,convert,render}){

// Compare aligned 8x8 patches with the unmodified source. Average the
// RGB error over 2x2 pixels so that useful ordered dithering gets credit.
function quality(src,img){
  let score=0
  for(let y=0;y<192;y+=8)for(let x=0;x<256;x+=8){
    let a=0,b=0,aa=0,bb=0,ab=0,error=0
    for(let j=0;j<8;j+=2)for(let i=0;i<8;i+=2){
      let r=0,g=0,z=0
      for(let t=0;t<4;t++){
        const p=(y+j+(t>>1))*256+x+i+(t&1),k=4*p,c=colors[img[p]]
        const u=.299*src[k]+.587*src[k+1]+.114*src[k+2]
        const v=.299*c[0]+.587*c[1]+.114*c[2]
        a+=u;b+=v;aa+=u*u;bb+=v*v;ab+=u*v
        r+=src[k]-c[0];g+=src[k+1]-c[1];z+=src[k+2]-c[2]
      }
      error+=Math.sqrt((r*r+g*g+z*z)/3)/4
    }
    a/=64;b/=64
    const luminance=(2*a*b+6.5025)/(a*a+b*b+6.5025)
    const structure=(2*(ab/64-a*b)+58.5225)/(aa/64-a*a+bb/64-b*b+58.5225)
    score+=.7*luminance*structure+.3*(1-error/(16*255))
  }
  return 100*score/768
}
function optimize(src,options,progress=()=>{}){
  const ranked=[],seen=new Set()
  function trial(o){
    const key=[o.brightness,o.contrast,o.dither].join()
    if(seen.has(key))return
    seen.add(key)
    ranked.push({o,q:quality(src,convert(src,{...o,limit:0}).bg)})
    ranked.sort((a,b)=>b.q-a.q)
  }
  trial(options)
  for(const brightness of [0,15,30,-15,50,-35]){
    for(const contrast of [100,85,115])trial({...options,brightness,contrast,dither:0})
    progress(seen.size)
  }
  const best=ranked[0].o
  for(const dither of [0,20,45])
    for(const delta of [-7,0,7])
      trial({...best,brightness:Math.max(-100,Math.min(100,best.brightness+delta)),dither})
  let result,before,count=seen.size
  for(const o of new Set([options,...ranked.slice(0,4).map(r=>r.o)])){
    const doc=convert(src,o),q=quality(src,render(doc.bg,doc.ss).img)
    if(!result)before=q
    if(!result||q>result.q)result={...doc,q,before,options:o}
    progress(++count)
  }
  return result
}
  return {optimize,quality}
}
if(typeof module!=='undefined')module.exports=optimizer(require('./screen.js'))
else {
const {optimize}=optimizer({colors,convert,render})
onmessage=({data})=>{
  try{postMessage(data.autoFit?optimize(data.rgba,data.options,progress=>postMessage({progress})):convert(data.rgba,data.options))}
  catch(e){postMessage({error:e.message})}
}
}
