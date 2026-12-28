// The website's host: the real server.mjs, run in a worker for the one player on this page.
import {files,LOCKERS,enter,net,heard} from './node.mjs'
console.log=()=>{}
let player=null
// Hands the server a map from the editor the way a browser would send it.
function upload(job){
 const at='127.0.0.1:8787',body=JSON.stringify(job)
 return new Promise(done=>net.answer({method:'POST',url:'/maps',headers:{host:at,origin:'http://'+at,'content-type':'application/json'},socket:{remoteAddress:'browser'},setTimeout(){},async *[Symbol.asyncIterator](){yield body}},{headersSent:false,setHeader(){},writeHead(){this.headersSent=true},end(text){done(JSON.parse(text))}}))
}
addEventListener('message',async({data:m})=>{
 if(m.text!==undefined)player?.emit('message',m.text)
 else if(m.crew)heard(m)
 else if(m.n)postMessage({n:m.n,got:await upload(m.job)})
 else if('saved' in m){
  if(m.saved)files.set(LOCKERS,m.saved)
  await import('./server.mjs')
  postMessage({ready:true});player=enter()
 }
})
