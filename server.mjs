import http from 'node:http'
import {networkInterfaces} from 'node:os'
import {readFile,readdir,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'
import {pipeline} from 'node:stream'
import {fileURLToPath} from 'node:url'
import {extname,join} from 'node:path'
import {performance} from 'node:perf_hooks'
import {execFile} from 'node:child_process'
import ws from './socket.cjs'
import {createHash,timingSafeEqual} from 'node:crypto'
import {Match} from './match.mjs'
import {encode,WIRE} from './public/wire.mjs'
import {Rooms,OPEN,cleanCode} from './rooms.mjs'
import {Lockers} from './locker.mjs'
import {Jukebox} from './jukebox.mjs'
import {Atlas} from './atlas.mjs'
import {LIMIT} from './public/mapfile.mjs'
import {STEP,clamp} from './public/sim.mjs'
import {changes} from './public/net.mjs'
import {gzip} from 'node:zlib'

const root=fileURLToPath(new URL('public/',import.meta.url))
const files=new Set(await readdir(root))
const port=Number(process.env.PORT||8787)
const vpn=Object.entries(networkInterfaces()).find(([name])=>/radmin/i.test(name))?.[1]?.find(a=>a.family==='IPv4'&&!a.internal)?.address
const local='127.0.0.1'
// On a public server a web server in front (Caddy) handles https and passes players on from this same machine.
// PUBLIC_URL is its address, SITES are other pages that may connect, and INVITE_URL is the page invites open.
const list=s=>String(s||'').split(',').map(u=>u.trim()).filter(Boolean).map(u=>new URL(u).origin)
const PUBLIC=process.env.PUBLIC_URL?new URL(process.env.PUBLIC_URL):null
const origins=new Set(PUBLIC?[PUBLIC.origin,...list(process.env.SITES)]:[])
const INVITE=String(process.env.INVITE_URL||PUBLIC?.origin||'').replace(/\/+$/,'')
const SEATS=PUBLIC?Number(process.env.SEATS)||80:48,EACH=8
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.png':'image/png','.avif':'image/avif','.bin':'application/octet-stream','.jpg':'image/jpeg','.woff2':'font/woff2','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.mp4':'video/mp4','.svg':'image/svg+xml'}
const data=process.env.DATA_DIR||fileURLToPath(new URL('data/',import.meta.url))
const rooms=new Rooms(r=>{r.reward=(p,result)=>{
 for(let s of sockets.clients)if(s.player===p&&s.locker)shareLocker(s.locker,{gained:lockers.reward(s.locker,result)})
}})
const lockers=new Lockers(join(data,'lockers.json')),solo=new Set(),SOLO=16
const atlas=new Atlas(join(data,'maps'),id=>[...rooms.list,...solo].some(r=>r.mapId===id),PUBLIC?100:Infinity)
// Saving stops the game for a moment once there are many inventories, so a public server does it less often.
if(PUBLIC)lockers.pause=10000
const LOCKERS=5000
const jukebox=new Jukebox(fileURLToPath(new URL('music.json',import.meta.url)))
// Only the music panel's players, their scripts and song pictures may come from outside.
const csp=["default-src 'self'","script-src 'self' https://www.youtube.com","frame-src 'self' https://www.youtube.com","img-src 'self' https://i.ytimg.com https://i.scdn.co https://*.spotifycdn.com","style-src 'self' 'unsafe-inline'","connect-src 'self' "+(PUBLIC?'wss:':'ws:'),"frame-ancestors 'none'","object-src 'none'"].join('; ')
// Spotify's script needs eval, so it gets a page of its own that only the game can frame.
const spotifyCsp="default-src 'self'; script-src 'self' 'unsafe-eval' https://open.spotify.com https://embed-cdn.spotifycdn.com; frame-src https://open.spotify.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; object-src 'none'"
// The DEV page answers only this PC, whether it opened the local address or its own Radmin one. The
// address comes from the connection itself, so a browser elsewhere can't claim it.
const hosting=address=>!PUBLIC&&[local,vpn].filter(Boolean).includes(String(address).replace(/^::ffff:/,''))
// Behind the web server every address looks like this PC, so a public server never goes by address. The DEV
// page needs DEV_KEY there, and does not exist without one.
const digest=s=>createHash('sha256').update(String(s)).digest()
const DEV=PUBLIC&&String(process.env.DEV_KEY||'').length>=24?digest(process.env.DEV_KEY):null
const holds=key=>!!DEV&&typeof key==='string'&&timingSafeEqual(digest(key),DEV)
// One home connection can use a whole block of IPv6 addresses, so those count as one.
const block=a=>{
 if(!a.includes(':')||/^::ffff:/i.test(a))return a
 const [x,y]=a.split('::').map(s=>s.split(':').filter(Boolean));return (y?[...x,...Array(Math.max(0,8-x.length-y.length)).fill('0'),...y]:x).slice(0,4).join(':')
}
// Who is asking, for limits. Only the last forwarded address was written by our own web server. Empty if there is none.
const who=req=>{
 if(!PUBLIC)return req.socket.remoteAddress
 const a=String(req.headers['x-forwarded-for']||'').split(',').at(-1).trim();return /^[0-9a-f.:]{3,45}$/i.test(a)?block(a):''
}
// Whether an address may do something once more, at most n times in ms. Friends on Radmin are never limited.
const spent=new Map()
const ration=(what,at,n,ms)=>{
 if(!PUBLIC)return true
 const k=what+' '+at,now=Date.now();let o=spent.get(k);if(!o||now>o.until)spent.set(k,o={n:0,until:now+ms})
 return ++o.n<=n
}
// Wrong lobby codes and DEV keys, counted for each address every minute.
const wrong=new Map(),GUESSES=12
const missed=at=>wrong.set(at,(wrong.get(at)||0)+1),barred=at=>(wrong.get(at)||0)>=GUESSES
setInterval(()=>{wrong.clear();const now=Date.now();for(const [k,o] of spent)if(now>o.until)spent.delete(k)},60000).unref?.()
const online=new Set()
function status(){
 return {type:'lobby',net:PUBLIC?'Online':'',url:PUBLIC?INVITE:online.has(vpn)?'http://'+vpn+':'+port:'',rooms:rooms.info()}
}
const sockets=new ws.WebSocketServer({noServer:true,maxPayload:4096,perMessageDeflate:false})
function send(s,m){if(s.readyState===1&&s.bufferedAmount<160000)s.send(typeof m==='string'?m:JSON.stringify(m))}
function shareLocker(p,extra={}){
 const packet=JSON.stringify({...lockers.view(p),...extra})
 for(let s of sockets.clients)if(s.locker===p)send(s,packet)
}
// The list of player maps. Each browser is told which ones are its own.
function shelf(only){for(const s of only?[only]:sockets.clients)send(s,{type:'maps',list:atlas.list(atlas.owner(s.locker?.token))})}
// Told together, so someone joining and leaving over and over can't flood everyone.
let telling=null
function lobby(){
 telling??=setTimeout(()=>{telling=null;const packet=JSON.stringify(status());for(let s of sockets.clients)if(!s.player)send(s,packet)},50)
}
function release(s){
 s.waiting=null
 if(s.player){s.room.leave(s.player);solo.delete(s.room);s.player=null;s.room=null;s.missed=null;s.synced=null}
 lobby()
}
sockets.on('connection',(s,req)=>{
 s.lastPong=Date.now();s.limit=0;s.dev=hosting(req.socket.remoteAddress);s.at=who(req)
 send(s,status())
 if(s.dev)send(s,{type:'dev'})
 s.on('error',()=>s.terminate())
 s.on('close',()=>release(s))
 s.on('pong',()=>{s.lastPong=Date.now()})
 const hear=(raw,resumed)=>{
  if(!resumed&&++s.limit>350)return
  let m
  try{m=JSON.parse(raw)}catch{return}
  if(!m||typeof m!=='object')return
  let p=s.player,r=s.room
  if(m.type==='ping'){send(s,{type:'pong',t:m.t});if(p&&Number.isFinite(m.ms))p.ping=clamp(Math.round(m.ms),0,400);return}
  if(m.type==='leave'){release(s);return}
  if(m.type==='hello'&&!s.locker){
   s.packed=m.wire===WIRE
   if(m.dev&&DEV&&!s.dev&&!barred(s.at)){if(holds(m.dev)){s.dev=true;send(s,{type:'dev'})}else missed(s.at)}
   // Tabs sharing a token share one locker object.
   for(let q of sockets.clients)if(q.locker&&q.locker.token===m.token)s.locker=q.locker
   const known=typeof m.token==='string'&&Object.hasOwn(lockers.people,m.token)
   if(!s.locker&&(known||!PUBLIC||Object.keys(lockers.people).length<LOCKERS&&ration('locker',s.at,20,36e5)))s.locker=lockers.get(m.token)
   if(s.locker)send(s,lockers.view(s.locker))
   shelf(s)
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
   else if(m.flight!==undefined){
    if(!r?.callJets(m.flight))send(s,{type:'devNote',message:'Flight unavailable. Check the round timer and active jets.'})
   }
   else if(s.locker&&lockers.grant(s.locker,m.skin,m.box,m.n,m.wear===true))shareLocker(s.locker)
   return
  }
  // Song lookups for the menu music panel. One at a time for each player.
  if(m.type==='songs'||m.type==='song'){
   if(s.tuning||Date.now()<(s.nextSong||0))return
   if(!ration('song',s.at,40,36e5)){if(m.type==='songs')send(s,{type:'songs',src:m.src,q:m.q,error:'limit'});return}
   s.tuning=true;s.nextSong=Date.now()+400
   ;(m.type==='songs'?jukebox.search(m.src,m.q):jukebox.name(m.link)).then(a=>{if(a)send(s,{type:m.type,...a})}).catch(()=>{}).finally(()=>{s.tuning=false})
   return
  }
  if(m.type==='loadout'&&s.locker){
   if(lockers.arrange(s.locker,m.team,m.group,m.slots))shareLocker(s.locker)
   return
  }
  if(m.type==='unshare'&&typeof m.id==='string'){if(atlas.remove(m.id,atlas.owner(s.locker?.token),s.dev))shelf();return}
  if(m.type==='join'&&!p&&!s.waiting&&typeof m.mode==='string'&&(m.mode==='practice'||OPEN.includes(m.mode))){
   // A player map may need its bot routes first. That happens off to the side, then the join carries on.
   const want=typeof m.map==='string'?m.map:''
   if(s.bufferedAmount>=160000)return s.terminate()
   if(!resumed&&!ration('join',s.at,60,60000))return send(s,{type:'error',message:'One moment, then try again.'})
   if(atlas.has(want)&&!atlas.charted.has(want)){
    const job=s.waiting=atlas.ready(want)
    const resume=()=>{
     if(s.waiting!==job||s.readyState!==1)return
     s.waiting=null
     if(!atlas.charted.has(want))return send(s,{type:'error',message:'Could not prepare this map. Try again in a moment.'})
     receive(raw,true)
    }
    job.then(resume,resume)
    return
   }
   if(m.mode==='practice'){
    if(solo.size>=SOLO)return send(s,{type:'error',message:'Too many people are practising. Try again soon.'})
    r=new Match('practice');r.adjust(m.practice);solo.add(r)
   }else if(m.code){
    if(barred(s.at))return send(s,{type:'error',message:'Too many wrong codes. Wait a minute and try again.'})
    r=rooms.find(m.code)
    if(!r){missed(s.at);return send(s,{type:'error',message:'No lobby has the code '+cleanCode(m.code)+'. Check it with whoever made it.'})}
   }else{
    r=m.lobby===true?rooms.create(m.mode,s.at):rooms.open(m.mode)
    if(!r)return send(s,{type:'error',message:m.lobby===true?'No more lobbies can be made right now. Close one or try again in a few minutes.':'Every room is taken right now. Try again in a few minutes.'})
   }
   // A lobby found by its code brings its own mode.
   const mode=r.kind||'practice'
   if(r.phase==='event')return send(s,{type:'error',message:'A live event is ending this match. Try again in a moment.'})
   if(!r.humans.length)r.choose(want)
   if((mode==='bots'||r.free)&&!r.humans.length&&[0,1,2].includes(m.level))r.difficulty=m.level
   let name=(typeof m.name==='string'?m.name:'').replace(/[^A-Za-z0-9 _.-]/g,'').trim().slice(0,16)||'Operator'
   let base=name,j=2
   while(r.people.some(q=>q.name.toLowerCase()===name.toLowerCase()))name=base.slice(0,13)+' '+j++
   let t=m.team
   if(mode==='duel'&&r.humans.length)t=1-r.humans[0].team
   p=r.join(name,t,s.locker?.equipped,s.locker?.loadout)
   if(!p)return send(s,{type:'error',message:r.humans.length===r.size*2?'Match full. Choose another mode.':'Team full. Try Auto assign.'})
   s.player=p;s.room=r;s.missed=null;s.synced=null
   if(r.map.own)s.send(atlas.packet(r.mapId))
   s.send(JSON.stringify({type:'joined',id:p.id,mode,code:r.code||'',url:status().url}))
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
  if(m.type==='action'&&['string','number'].includes(typeof m.what))r.action(p,m.what)
  if(m.type==='practice')r.adjust(m.set)
 }
 // Nothing a player sends may take the server down with it.
 function receive(raw,resumed=false){
  try{hear(raw,resumed)}catch(e){
   s.faults=(s.faults||0)+1
   if(s.faults<3)console.error('Ignored a bad message. '+e.message)
   else s.terminate()
  }
 }
 s.on('message',raw=>receive(raw))
})
setInterval(()=>{
 for(let s of sockets.clients){
  s.limit=0
  if(Date.now()-s.lastPong>12000)s.terminate()
  else if(s.readyState===1)s.ping()
 }
 // An empty room moves on from a map that was taken off the list, and only then is the map let go.
 for(const r of rooms.list)if(r.map.own&&!r.humans.length&&!atlas.has(r.mapId))r.choose('mix')
 rooms.sweep();atlas.sweep();lobby()
},1000)
for(let sig of ['SIGINT','SIGTERM','SIGHUP'])process.on(sig,()=>{if(lockers.timer)lockers.save();process.exit()})
// Everyone in step gets the same small packet of changes. A player who just joined, or whose connection
// fell behind, gets a full one. Snapshots are skipped rather than queued, but their events are kept.
function broadcast(r){
 const now=r.snapshot(),old=r.sent;r.sent={r:now.r,players:now.players};const small={},full={}
 let delta
 // Packed once for everyone who reads that form.
 const as=(s,cup,make)=>s.packed?cup.bytes??=encode(make()):cup.text??=JSON.stringify(make())
 for(let s of sockets.clients){
  if(s.room!==r||s.readyState!==1)continue
  if(s.bufferedAmount>24000){s.missed=[...(s.missed||[]),...now.events].slice(-120);s.synced=null;continue}
  if(old&&s.synced===old)s.send(as(s,small,()=>delta??=changes(now,old)))
  else s.send(as(s,s.missed?.length?{}:full,()=>s.missed?.length?{...now,events:[...s.missed,...now.events]}:now))
  s.missed=null;s.synced=r.sent
 }
}
let last=performance.now(),bank=0
function pump(){
 let now=performance.now()
 bank+=Math.min(.16,(now-last)/1000);last=now
 while(bank>=STEP){
  bank-=STEP
  for(let r of [...rooms.list,...solo]){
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
function compressed(file,at,tag){
 const old=packed.get(file)
 if(old?.tag===tag)return old.bytes
 // Share the read and compression too, even if several pages arrive at once.
 const bytes=readFile(at).then(b=>new Promise((done,fail)=>gzip(b,(e,z)=>e?fail(e):done(z))))
 packed.set(file,{tag,bytes})
 bytes.catch(()=>{if(packed.get(file)?.bytes===bytes)packed.delete(file)})
 return bytes
}
function acceptsGzip(header=''){
 for(const part of header.split(',')){
  const m=/^\s*gzip\s*(?:;\s*q\s*=\s*(0(?:\.\d{0,3})?|1(?:\.0{0,3})?))?\s*$/i.exec(part)
  if(m)return m[1]===undefined||Number(m[1])>0
 }
 return false
}
function valid(req){return PUBLIC?req.headers.host===PUBLIC.host:[local,'localhost',vpn].filter(Boolean).some(ip=>req.headers.host===ip+':'+port)}
// Whether the page asking is one of ours. A browser always tells the truth about this, and other sites can't.
const ours=req=>PUBLIC?origins.has(req.headers.origin):req.headers.origin==='http://'+req.headers.host
// Takes a map from the editor: a test play, a bot trial, or sharing it. Only this game's own page may send one.
const asked=new Map(),busy=new Map()
async function upload(req,res){
 const at=who(req),n=busy.get(at)||0,all=[...busy.values()].reduce((a,b)=>a+b,0)
 if(!at||n>=2||all>=8){res.writeHead(429,{'Content-Type':'application/json',Connection:'close'});res.end(JSON.stringify({errors:[{text:'The host is busy with other maps. Try again in a moment.'}],tips:[]}));return}
 busy.set(at,n+1)
 try{await take(req,res)}finally{const left=busy.get(at)-1;left?busy.set(at,left):busy.delete(at)}
}
async function take(req,res){
 const reply=(code,o)=>{if(!res.headersSent){res.writeHead(code,{'Content-Type':'application/json','X-Content-Type-Options':'nosniff',Connection:'close'});res.end(JSON.stringify(o))}},fail=(code,text)=>reply(code,{errors:[{text}],tips:[]}),from=who(req),now=Date.now()
 if(!valid(req)||!ours(req)||!/^application\/json\b/.test(req.headers['content-type']||''))return fail(403,'Open the game from its own address.')
 if(now-(asked.get(from)||0)<700)return fail(429,'One moment, then try again.')
 if(asked.size>500)asked.clear();asked.set(from,now)
 const parts=[];let size=0;req.setTimeout(8000,()=>req.destroy())
 // However slowly it trickles in, it has to be here by then.
 const late=setTimeout(()=>req.destroy(),20000)
 try{for await(const b of req){size+=b.length;if(size>LIMIT.bytes+2000)return fail(413,'This file is too big to be a Faultline map.');parts.push(b)}}catch{return}finally{clearTimeout(late)}
 let m;try{m=JSON.parse(Buffer.concat(parts).toString('utf8'))}catch{return fail(400,'This is not a Faultline map file.')}
 if(!m||typeof m!=='object')return fail(400,'This is not a Faultline map file.')
 try{
  if(m.job==='trial')return reply(200,await atlas.trial(m.map))
  const share=m.job==='share',got=await atlas.add(m.map,{token:m.token,by:m.by,share,replace:typeof m.replace==='string'?m.replace:''})
  if(share&&got.id)shelf();reply(200,got)
 }catch(e){console.error('Could not take a map. '+e.message);fail(500,'The host could not save this map.')}
}
// Stream only the requested part when a viewer seeks in the trailer.
function video(req,res,at,size,head){
 head['Accept-Ranges']='bytes'
 const range=req.method==='GET'&&(!req.headers['if-range']||req.headers['if-range']===head.ETag)
  &&/^bytes=(\d*)-(\d*)$/.exec(req.headers.range||'')
 let start=0,end=size-1,status=200
 if(range&&(range[1]||range[2])){
  start=range[1]?Number(range[1]):Math.max(0,size-Number(range[2]))
  if(range[1]&&range[2])end=Math.min(end,Number(range[2]))
  if(start>end){res.writeHead(416,{...head,'Content-Range':'bytes */'+size});res.end();return}
  head['Content-Range']='bytes '+start+'-'+end+'/'+size;status=206
 }
 res.writeHead(status,{...head,'Content-Length':end-start+1})
 if(req.method==='HEAD')res.end()
 else pipeline(createReadStream(at,{start,end}),res,()=>{}) // A seek can cancel the previous stream.
}
function listen(ip){
 let app=http.createServer(async(req,res)=>{
  // The website asks this server from another address, so it has to be let in by name.
  if(PUBLIC&&origins.has(req.headers.origin)){res.setHeader('Access-Control-Allow-Origin',req.headers.origin);res.setHeader('Vary','Origin')}
  if(PUBLIC&&req.method==='OPTIONS'&&valid(req)&&ours(req)){res.writeHead(204,{'Access-Control-Allow-Methods':'GET, POST','Access-Control-Allow-Headers':'Content-Type','Access-Control-Max-Age':'86400'});res.end();return}
  if(req.method==='POST'&&req.url==='/maps')return upload(req,res)
  if(!valid(req)||!['GET','HEAD'].includes(req.method)){res.writeHead(403);res.end();return}
  let file=req.url.split('?')[0].slice(1)||'index.html'
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Content-Security-Policy',file==='spotify.html'?spotifyCsp:csp)
  if(file==='health'){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({game:'Faultline',...status()}));return}
  const own=/^maps\/(c[a-f0-9]{12})\.faultline$/.exec(file);if(own){const body=atlas.file(own[1]);res.writeHead(body?200:404,{'Content-Type':'application/json','Cache-Control':'no-cache'});res.end(body);return}
  if(!files.has(file)||!mime[extname(file)]){res.writeHead(404);res.end();return}
  try{
   const at=join(root,file),{mtimeMs,size}=await stat(at),tag='"'+size.toString(36)+'-'+Math.round(mtimeMs).toString(36)+'"',head={'Content-Type':mime[extname(file)],'Cache-Control':'no-cache',ETag:tag,Vary:PUBLIC?'Origin, Accept-Encoding':'Accept-Encoding'}
   // The browser can cancel a seek while stat is pending.
   if(res.destroyed)return
   if(req.headers['if-none-match']===tag){res.writeHead(304,head);res.end();return}
   if(head['Content-Type']==='video/mp4')return video(req,res,at,size,head)
   const text=/\.(m?js|css|html|svg)$/.test(file)
   if(!text){
    res.writeHead(200,{...head,'Content-Length':size})
    if(req.method==='HEAD'||!size)res.end()
    else pipeline(createReadStream(at,{end:size-1}),res,()=>{})
    return
   }
   const zip=acceptsGzip(req.headers['accept-encoding'])
   const bytes=zip?await compressed(file,at,tag):await readFile(at)
   if(res.destroyed)return
   if(zip)head['Content-Encoding']='gzip'
   res.writeHead(200,{...head,'Content-Length':bytes.length})
   res.end(req.method==='HEAD'?undefined:bytes)
  }catch{
   if(res.headersSent||res.destroyed)res.destroy()
   else{res.writeHead(404);res.end()}
  }
 })
 app.on('upgrade',(req,socket,head)=>{
  if(req.url!=='/play'||!valid(req)||!ours(req)||sockets.clients.size>=SEATS)return socket.destroy()
  if(PUBLIC){const at=who(req);if(!at)return socket.destroy();let n=0;for(const s of sockets.clients)if(s.at===at)n++;if(n>=EACH)return socket.destroy()}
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
if(PUBLIC)console.log('Public at '+PUBLIC.origin+(DEV?'':'. The DEV page is off, since DEV_KEY is missing or shorter than 24 characters.'))
else if(vpn)listen(vpn)
else console.log('Radmin adapter unavailable. Connect to Radmin VPN and restart to host for friends.')
console.log('Keep this window open to host. Press Ctrl+C to stop.\n')
