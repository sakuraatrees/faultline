// Takes the place of public/link.mjs on the website. The host runs in a worker here, for one player.
// Once a public server exists, its https address goes here. Multiplayer opens up while that server answers, and
// the page falls back to singleplayer when it doesn't.
const SERVER=''
const awake=async()=>{try{return (await (await fetch(SERVER+'/health',{signal:AbortSignal.timeout(3000)})).json()).game==='Faultline'}catch{return false}}
export const SOLO=!SERVER||!await awake()
export const mapFile=id=>fetch(SERVER+'/maps/'+id+'.faultline')
const KEY='fl.locker',jobs=new Map()
let host=null,count=0
// The map checker's own worker, started for the host. See Worker in node.mjs.
const crew=new Map()
function hand(to,m){
 const id=m.crew
 if(m.url){const w=new Worker(m.url,{type:'module'});crew.set(id,w);w.onmessage=e=>to.postMessage({crew:id,note:e.data});w.onerror=()=>to.postMessage({crew:id,failed:true})}
 else if(m.end){crew.get(id)?.terminate();crew.delete(id)}
 else crew.get(id)?.postMessage(m.note)
}
export function dial(){
 if(!SOLO)return new WebSocket(SERVER.replace(/^http/,'ws')+'/play')
 const s={readyState:0,send(text){host.postMessage({text})}},w=host=new Worker(new URL('host.mjs',import.meta.url),{type:'module'})
 let saved=null;try{saved=localStorage.getItem(KEY)}catch{}
 w.onmessage=({data:m})=>{
  if(m.text!==undefined)s.onmessage?.({data:m.text})
  else if(m.crew)hand(w,m)
  else if(m.ready){s.readyState=1;s.onopen?.()}
  else if(m.save!==undefined){try{localStorage.setItem(KEY,m.save)}catch{}}
  else if(m.n){jobs.get(m.n)?.(m.got);jobs.delete(m.n)}
 }
 w.onerror=e=>{console.error(e.message);w.terminate();for(const c of crew.values())c.terminate();crew.clear();s.readyState=3;for(const done of jobs.values())done({errors:[{text:'The game stopped. Try again.'}],tips:[]});jobs.clear();s.onclose?.()}
 w.postMessage({saved});return s
}
export const post=job=>!SOLO?fetch(SERVER+'/maps',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(job)}).then(r=>r.json()):new Promise(done=>{jobs.set(++count,done);host.postMessage({n:count,job})})
