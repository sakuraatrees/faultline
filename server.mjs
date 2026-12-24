import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile,readdir,stat} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {extname,join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {execFile} from 'node:child_process'
import ws from './socket.cjs'
import {Match} from './match.mjs'
import {Lockers} from './locker.mjs'
import {Jukebox} from './jukebox.mjs'
import {STEP,clamp} from './public/sim.mjs'
import {changes} from './public/net.mjs'
import {gzipSync} from 'node:zlib'

const root=fileURLToPath(new URL('public/',import.meta.url))
const files=new Set(await readdir(root))
const port=Number(process.env.PORT||8787)
const vpn=Object.entries(networkInterfaces()).find(([name])=>/radmin/i.test(name))?.[1]?.find(a=>a.family==='IPv4'&&!a.internal)?.address
const local='127.0.0.1'
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.jpg':'image/jpeg','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.svg':'image/svg+xml'}
const rooms={duel:new Match('duel'),bots:new Match('bots'),squad:new Match('squad')}
const lockers=new Lockers(join(process.env.DATA_DIR||fileURLToPath(new URL('data/',import.meta.url)),'lockers.json'))
const jukebox=new Jukebox(fileURLToPath(new URL('music.json',import.meta.url)))
// Only the music panel's players, their scripts and song pictures may come from outside.
const csp=["default-src 'self'","script-src 'self' https://www.youtube.com","frame-src 'self' https://www.youtube.com","img-src 'self' https://i.ytimg.com https://i.scdn.co https://*.spotifycdn.com","style-src 'self' 'unsafe-inline'","connect-src 'self' ws:","frame-ancestors 'none'","object-src 'none'"].join('; ')
// Spotify's script needs eval, so it gets a page of its own that only the game can frame.
const spotifyCsp="default-src 'self'; script-src 'self' 'unsafe-eval' https://open.spotify.com https://embed-cdn.spotifycdn.com; frame-src https://open.spotify.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; object-src 'none'"
// The DEV page answers only this PC, whether it opened the local address or its own Radmin one. The
// address comes from the connection itself, so a browser elsewhere can't claim it.
const hosting=address=>[local,vpn].filter(Boolean).includes(String(address).replace(/^::ffff:/,''))
const solo=new Set(),SOLO=16
const online=new Set()
function status(){
 return {type:'lobby',url:online.has(vpn)?'http://'+vpn+':'+port:'',rooms:Object.fromEntries(Object.entries(rooms).map(([k,m])=>[k,m.info()]))}
}
const sockets=new ws.WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
function send(s,m){if(s.readyState===1&&s.bufferedAmount<160000)s.send(typeof m==='string'?m:JSON.stringify(m))}
function shareLocker(p,extra={}){
 const packet=JSON.stringify({...lockers.view(p),...extra})
 for(let s of sockets.clients)if(s.locker===p)send(s,packet)
}
for(let r of Object.values(rooms))r.reward=(p,result)=>{
 for(let s of sockets.clients)if(s.player===p&&s.locker)shareLocker(s.locker,{gained:lockers.reward(s.locker,result)})
}
function lobby(){
 let packet=JSON.stringify(status())
 for(let s of sockets.clients)if(!s.player)send(s,packet)
}
function release(s){
 if(s.player){s.room.leave(s.player);solo.delete(s.room);s.player=null;s.room=null}
 lobby()
}
sockets.on('connection',(s,req)=>{
 s.lastPong=Date.now();s.limit=0;s.dev=hosting(req.socket.remoteAddress)
 send(s,status())
 if(s.dev)send(s,{type:'dev'})
 s.on('error',()=>s.terminate())
 s.on('close',()=>release(s))
 s.on('pong',()=>{s.lastPong=Date.now()})
 s.on('message',raw=>{
  if(++s.limit>350)return
  let m
  try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return
  let p=s.player,r=s.room
  if(m.type==='ping'){send(s,{type:'pong',t:m.t});if(p&&Number.isFinite(m.ms))p.ping=clamp(Math.round(m.ms),0,400);return}
  if(m.type==='leave'){release(s);return}
  if(m.type==='hello'&&!s.locker){
   // Tabs sharing a token share one locker object.
   for(let q of sockets.clients)if(q.locker&&q.locker.token===m.token)s.locker=q.locker
   s.locker??=lockers.get(m.token)
   if(s.locker)send(s,lockers.view(s.locker))
   return
  }
  if(m.type==='open'&&s.locker){
   if(Date.now()<(s.nextOpen||0))return
   const id=typeof m.box==='string'?lockers.open(s.locker,m.box):null
   if(!id){send(s,{type:'drop',id:null});return}
   s.nextOpen=Date.now()+250
   send(s,{type:'drop',box:m.box,id});shareLocker(s.locker);return
  }
  if(m.type==='equip'&&s.locker){
   if(typeof m.gun==='string'&&(m.id===''||typeof m.id==='string')&&lockers.equip(s.locker,m.gun,m.id))shareLocker(s.locker)
   return
  }
  if(m.type==='dev'){
   if(!s.dev)return
   if(m.air)r?.weather(m.air)
   else if(m.finale)r?.finale()
   else if(s.locker&&lockers.grant(s.locker,m.skin,m.box,m.n,m.wear===true))shareLocker(s.locker)
   return
  }
  // Song lookups for the menu music panel. One at a time for each player.
  if(m.type==='songs'||m.type==='song'){
   if(s.tuning||Date.now()<(s.nextSong||0))return
   s.tuning=true;s.nextSong=Date.now()+400
   ;(m.type==='songs'?jukebox.search(m.src,m.q):jukebox.name(m.link)).then(a=>{if(a)send(s,{type:m.type,...a})}).catch(()=>{}).finally(()=>{s.tuning=false})
   return
  }
  if(m.type==='loadout'&&s.locker){
   if(lockers.arrange(s.locker,m.team,m.group,m.slots))shareLocker(s.locker)
   return
  }
  if(m.type==='join'&&!p&&typeof m.mode==='string'&&(m.mode==='practice'||Object.hasOwn(rooms,m.mode))){
   if(m.mode==='practice'){
    if(solo.size>=SOLO)return send(s,{type:'error',message:'Too many people are practising. Try again soon.'})
    r=new Match('practice');r.adjust(m.practice);solo.add(r)
   }else r=rooms[m.mode]
   if(r.phase==='event')return send(s,{type:'error',message:'A live event is ending this match. Try again in a moment.'})
   if(!r.humans.length)r.choose(String(m.map))
   if((m.mode==='bots'||r.free)&&!r.humans.length&&[0,1,2].includes(m.level))r.difficulty=m.level
   let name=String(m.name||'').replace(/[^A-Za-z0-9 _.-]/g,'').trim().slice(0,16)||'Operator'
   let base=name,j=2
   while(r.people.some(q=>q.name.toLowerCase()===name.toLowerCase()))name=base.slice(0,13)+' '+j++
   let t=m.team
   if(m.mode==='duel'&&r.humans.length)t=1-r.humans[0].team
   p=r.join(name,t,s.locker?.equipped,s.locker?.loadout)
   if(!p)return send(s,{type:'error',message:r.humans.length===r.size*2?'Match full. Choose another mode.':'Team full. Try Auto assign.'})
   s.player=p;s.room=r
   send(s,{type:'joined',id:p.id,mode:m.mode,url:status().url})
   lobby();return
  }
  if(!p)return
  if(m.type==='input'&&Array.isArray(m.frames)){
   for(let frame of m.frames.slice(0,8)){
    if(!Array.isArray(frame))continue
    let [seq,yaw,pitch,keys,flags,view,cy,cp,cv]=frame
    if(!Number.isSafeInteger(seq)||seq<=(p.q.at(-1)?.seq??p.seq)||![yaw,pitch,keys,flags].every(Number.isFinite))continue
    if(p.q.length>12)p.q.shift()
    p.q.push({seq,yaw:yaw%(2*Math.PI),pitch:clamp(pitch,-1.5,1.5),keys:keys&127,shoot:!!(flags&1),use:!!(flags&2),zoom:!!(flags&4),view:Number.isFinite(view)?view:null,click:[cy,cp,cv].every(Number.isFinite)?{yaw:cy%(2*Math.PI),pitch:clamp(cp,-1.5,1.5),view:cv}:null})
    p.lastInput=r.time
   }
   // Windows timers are coarse, so arriving input also keeps the clock on time.
   pump();return
  }
  if(m.type==='buy'&&typeof m.item==='string')r.buy(p,m.item)
  if(m.type==='refund'&&typeof m.item==='string')r.refund(p,m.item)
  // Opening the buy menu makes everything bought before it final.
  if(m.type==='shop')p.bought=[]
  if(m.type==='action')r.action(p,m.what)
  if(m.type==='practice')r.adjust(m.set)
 })
})
setInterval(()=>{
 for(let s of sockets.clients){
  s.limit=0
  if(Date.now()-s.lastPong>12000)s.terminate()
  else if(s.readyState===1)s.ping()
 }
 lobby()
},1000)
for(let sig of ['SIGINT','SIGTERM','SIGHUP'])process.on(sig,()=>{if(lockers.timer)lockers.save();process.exit()})
// Everyone in step gets the same small packet of changes. A player who just joined, or whose connection
// fell behind, gets a full one. Snapshots are skipped rather than queued, but their events are kept.
function broadcast(r){
 const now=r.snapshot(),old=r.sent;r.sent={r:structuredClone(now.r),players:structuredClone(now.players)};let small,full
 for(let s of sockets.clients){
  if(s.room!==r||s.readyState!==1)continue
  if(s.bufferedAmount>24000){s.missed=[...(s.missed||[]),...now.events].slice(-120);s.synced=null;continue}
  if(old&&s.synced===old)s.send(small??=JSON.stringify(changes(now,old)))
  else s.send(s.missed?.length?JSON.stringify({...now,events:[...s.missed,...now.events]}):full??=JSON.stringify(now))
  s.missed=null;s.synced=r.sent
 }
}
let last=performance.now(),bank=0
function pump(){
 let now=performance.now()
 bank+=Math.min(.16,(now-last)/1000);last=now
 while(bank>=STEP){
  bank-=STEP
  for(let r of [...Object.values(rooms),...solo]){
   if(r.phase==='idle')continue
   r.tick()
   if(r.ended){
    for(let s of sockets.clients)if(s.room===r){send(s,{type:'ended'});release(s)}
    r.reset();continue
   }
   broadcast(r)
  }
 }
}
setInterval(pump,4)
// Files are kept packed in memory and only sent again when they changed.
const packed=new Map()
function valid(req){return [local,'localhost',vpn].filter(Boolean).some(ip=>req.headers.host===ip+':'+port)}
function listen(ip){
 let app=http.createServer(async(req,res)=>{
  if(!valid(req)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return}
  let file=req.url.split('?')[0].slice(1)||'index.html'
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',file==='spotify.html'?spotifyCsp:csp)
  if(file==='health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({game:'Faultline',...status()}));return}
  if(!files.has(file)||!mime[extname(file)]){res.writeHead(404);res.end();return}
  try{
   const at=join(root,file),{mtimeMs,size}=await stat(at),tag='"'+size.toString(36)+'-'+Math.round(mtimeMs).toString(36)+'"',head={'Content-Type':mime[extname(file)],'Cache-Control':'no-cache',ETag:tag,Vary:'Accept-Encoding'}
   if(req.headers['if-none-match']===tag){res.writeHead(304,head);res.end();return}
   let bytes=await readFile(at)
   if(/\.(m?js|css|html|svg)$/.test(file)&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
    let z=packed.get(file);if(z?.tag!==tag)packed.set(file,z={tag,bytes:gzipSync(bytes)})
    bytes=z.bytes;head['Content-Encoding']='gzip'
   }
   res.writeHead(200,{...head,'Content-Length':bytes.length})
   res.end(req.method==='HEAD'?undefined:bytes)
  }catch{res.writeHead(404);res.end()}
 })
 app.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/play'||!valid(req)||req.headers.origin!=='http://'+req.headers.host||sockets.clients.size>=48)return socket.destroy()
  sockets.handleUpgrade(req,socket,head,s=>sockets.emit('connection',s,req))
 })
 app.on('error',e=>{
  console.error('Could not start on '+ip+'  '+e.message)
  if(ip===local)process.exit(1)
 })
 app.listen(port,ip,()=>{
  online.add(ip)
  console.log((ip===local?'Play here    ':'Radmin VPN   ')+'http://'+ip+':'+port)
  if(ip===local&&process.argv.includes('--open'))execFile('explorer.exe',['http://'+local+':'+port],()=>{})
 })
}
console.log('\n   F A U L T L I N E     /     RELAY\n')
listen(local)
if(vpn)listen(vpn)
else console.log('Radmin adapter unavailable. Connect to Radmin VPN and restart to host for friends.')
console.log('Keep this window open to host. Press Ctrl+C to stop.\n')
