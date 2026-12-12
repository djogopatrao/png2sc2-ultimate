importScripts('screen.js')
onmessage=({data})=>{
  try{postMessage(convert(data.rgba,data.options))}
  catch(e){postMessage({error:e.message})}
}
