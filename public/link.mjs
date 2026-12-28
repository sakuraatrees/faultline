// How this page reaches its host. The website version swaps in web/link.mjs, which runs the host in the browser.
export const SOLO=false
export const dial=()=>new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/play')
export const mapFile=id=>fetch('maps/'+id+'.faultline')
export const post=job=>fetch('maps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(job)}).then(r=>r.json())
