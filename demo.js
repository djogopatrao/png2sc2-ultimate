// Original demonstration scene. Seeded drawing makes the conversion repeatable.
function sunset(){
  let seed=78
  function random(n){seed=(1664525*seed+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
  let p=new Uint8Array(49152)
  function put(x,y,c){if(x>=0&&x<256&&y>=0&&y<192)p[(y|0)*256+(x|0)]=c}
  function box(x,y,w,h,c){for(let j=0;j<h;j++)for(let i=0;i<w;i++)put(x+i,y+j,c)}
  function line(x,y,a,b,c){
    let n=Math.max(Math.abs(a-x),Math.abs(b-y),1)
    for(let i=0;i<=n;i++)put(Math.round(x+(a-x)*i/n),Math.round(y+(b-y)*i/n),c)
  }
  function disk(x,y,r,c){
    for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=r*r)put(x+i,y+j,c)
  }
  function fade(y,stop,lo,hi){
    for(let j=y;j<stop;j++)for(let x=0;x<256;x++){
      const t=(j-y)/(stop-y)
      put(x,j,t>[.16,.68,.84,.4][x%2+2*(j%2)]?hi:lo)
    }
  }
  box(0,0,256,110,4)
  fade(15,32,4,5);box(0,32,256,20,5);fade(49,60,5,13);box(0,60,256,20,13)
  fade(72,84,13,9);box(0,84,256,20,9);fade(96,110,9,11)
  for(let i=0;i<56;i++){
    let x=random(256),y=random(43)
    put(x,y,15)
    if(i%12===0){line(x-2,y,x+2,y,15);line(x,y-2,x,y+2,15)}
  }
  for(let i=0;i<17;i++){
    let x=random(260)-15,y=43+random(47),w=10+random(48)
    for(let j=0;j<4;j++)box(x+random(16),y+j*2,w-random(w/2),2,y>70?8:13)
    box(x+5,y+8,w-5,1,9)
  }
  disk(163,79,30,11)
  for(let y of [82,88,94,95,100,101,102])box(132,y,63,1,9)
  for(let [x,y,w] of [[122,63,22],[173,71,31],[131,76,15],[154,92,53]])box(x,y,w,1,9)
  for(let x=0;x<256;x++){
    let h=Math.floor(7+4*Math.sin(x*.07)+2*Math.cos(x*.22)+random(3)+Math.max(0,x-201)*.3)
    box(x,110-h,1,h,5)
    if(x>215||x<99)box(x,113-h+random(3),1,h,4)
  }
  box(0,110,256,82,4);fade(110,128,5,4)
  for(let i=0;i<410;i++){
    let x=random(256),y=110+random(82)
    box(x,y,random(10)+1,1,y>148?5:random(2)?13:7)
  }
  for(let y=110;y<185;y++){
    let w=32-(y-110)*.3
    for(let j=0;j<4;j++)box(163+random(w*2)-w,y,2+random(14),1,random(4)?(y<140?11:9):8)
  }
  for(let [x,y,w] of [[104,51,6],[115,44,4],[119,57,3],[195,32,4],[205,29,3]]){
    for(let i=-w;i<=w;i++)put(x+i,y+Math.round(3*(1-Math.abs(i)/w)**2),1)
    put(x,y+2,1)
  }
  // Sailing boat
  line(199,96,199,125,1)
  for(let i=1;i<24;i++){box(198-Math.floor(i*.57),97+i,Math.floor(i*.57),1,15);box(201,97+i,Math.floor(i*.39),1,11)}
  for(let i=0;i<5;i++)box(182+i*2,123+i,33-i*4,1,1)
  for(let i=0;i<6;i++)box(189+random(9),130+i*2,random(15)+2,1,1)
  function pine(x,y,h,c){
    box(x-1,y-h,2,h,c)
    for(let j=2;j<h-3;j++){let r=Math.floor((j%6)*.6+j*.14);box(x-r,y-h+j,r*2+1,1,c)}
  }
  for(let x=0;x<129;x++){
    let y=107+Math.floor(Math.max(0,x-69)*.88+Math.sin(x*.2)*3+random(3))
    box(x,y,1,162-y,1)
    if(x>81&&x%5!==0)box(x,y,1,random(6),6)
  }
  for(let x=0;x<42;x+=4)pine(x,111,18+random(30),1)
  for(let x=81;x<99;x+=5)pine(x,127,16+random(16),1)
  // Lighthouse
  for(let y=49;y<111;y++){
    let half=7+Math.floor((y-49)/12),c=Math.floor((y-48)/12)%2?8:15
    box(60-half-2,y,half*2+5,1,1);box(60-half,y,half*2+1,1,c)
    box(60-half,y,half-2,1,c===8?6:14)
  }
  for(let y of [56,77,98])box(61,y,3,6,1)
  box(48,46,25,4,1);box(51,32,19,14,1);box(53,34,15,10,11)
  box(56,34,2,10,1);box(63,34,2,10,1);box(59,36,3,6,15)
  for(let j=0;j<9;j++)box(59-j,23+j,3+2*j,1,1)
  box(48,31,25,2,1);box(60,15,1,9,1);box(59,17,3,2,8)
  box(46,41,29,1,1)
  for(let x=46;x<75;x+=4)box(x,41,1,6,1)
  box(32,94,20,17,1);box(34,98,15,10,14);box(39,101,5,9,1)
  for(let i=0;i<6;i++)box(34-i,91+i,15+2*i,1,8)
  for(let x=0;x<256;x++){
    let y=Math.floor(191-Math.max(0,x-178)*.4-Math.max(0,123-x)*.38+Math.sin(x*.15)*3-random(4))
    box(x,y,1,192-y,1)
  }
  for(let x=215;x<262;x+=6)pine(x,174,17+random(27),1)
  for(let x=0;x<80;x+=4)pine(x,176,20+random(29),1)
  let rgba=new Uint8ClampedArray(p.length*4)
  p.forEach((c,i)=>{rgba.set(colors[c],4*i);rgba[i*4+3]=255})
  return new ImageData(rgba,256,192)
}
