importScripts('screen.js?v=2')
onmessage=({data})=>{
  try{postMessage(convert(data.rgba,data.options))}
  catch(e){postMessage({error:e.message})}
}
