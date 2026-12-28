import {test} from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {PassThrough} from 'node:stream'
import http from 'node:http'
import {gunzipSync} from 'node:zlib'
import {readFileSync} from 'node:fs'
import ws from './socket.cjs'
import {Match} from './match.mjs'
import {Atlas} from './atlas.mjs'
import {review} from './mapwork.mjs'
import {build,read,pack,start} from './public/mapfile.mjs'
import {DEFAULTS} from './public/weapons.mjs'
import {Loadout} from './public/loadout.mjs'
import {radar} from './public/ui.mjs'
import {changes,Unpacker} from './public/net.mjs'
import {World} from './public/world.mjs'
import {Vector3} from './public/three.module.min.js'

test('A bot taking over a seat without a pistol can play the next tick',()=>{
 const m=new Match('bots'),p=m.join('One',0)
 m.join('Two',1)
 m.action(p,'drop')
 m.buy(p,'zeus')
 m.action(p,4)
 p.bag[4].ammo=0
 m.leave(p)
 m.phase='live'
 m.tick()
 assert.equal(p.gun,'zeus')
})

test('A refund or a last throw with no firearms returns to the knife',()=>{
 const m=new Match('practice')
 m.adjust({ammo:false,bots:false})
 const p=m.join('One',0)
 m.action(p,'drop')
 m.buy(p,'ak47')
 assert.ok(m.refund(p,'ak47'))
 assert.equal(p.gun,'knife')
 m.buy(p,'smoke')
 m.action(p,8)
 m.toss(p)
 for(let i=0;i<40;i++)m.tick()
 assert.equal(p.gun,'knife')
})

test('Snapshots keep mutable equipment and round fields at their original tick',()=>{
 const m=new Match('practice'),p=m.join('One',0),reader=new Unpacker()
 const old=m.snapshot(),copy=structuredClone(old)
 reader.read(copy)
 p.bag[2].ammo--
 p.bag[2].skin='test'
 p.nades.flash++
 m.adjust({ammo:false})
 m.score[1]++
 const now=m.snapshot()
 assert.deepEqual(old,copy)
 assert.deepEqual(reader.read(changes(now,old)),now)
})

test('Deltas follow IDs across departures, reordering and new arrivals',()=>{
 const reader=new Unpacker(),old={type:'state',r:{t:1},players:[{id:0,x:1},{id:5,x:2},{id:1,x:3}],events:[]}
 const now={...old,players:[{id:1,x:3},{id:6,x:4},{id:5,x:7}]}
 reader.read(old)
 const packet=changes(now,old)
 assert.deepEqual(packet.players,[{id:6,x:4},{id:5,x:7}])
 assert.deepEqual(reader.read(packet),now)
})

test('A stationary grenade preview reuses its trail until the launch or map changes',()=>{
 const p={x:0,y:0,z:24,low:0,sit:0,yaw:.1,pitch:.21,alive:true,pin:.4,gun:'smoke'}
 const r={map:'relay',free:{path:true}}
 let writes=0
 const w={trail:{instanceMatrix:{},setMatrixAt(){writes++}},ring:{position:new Vector3()}}
 const draw=()=>World.prototype.path.call(w,p,r)
 draw()
 const first=writes
 assert.ok(first>0)
 p.pin+=.1
 draw()
 assert.equal(writes,first)
 for(const change of [{vx:1},{yaw:0},{sit:1},{low:1},{gun:'frag'},{pitch:.4},{}]){
  const before=writes
  Object.assign(p,change)
  if(!Object.keys(change).length)r.map='stadium'
  draw()
  assert.ok(writes>before)
  const end=w.ring.position.clone(),count=w.trail.count
  World.prototype.path.call({...w,preview:null},p,r)
  assert.deepEqual(w.ring.position,end)
  assert.equal(w.trail.count,count)
 }
})

test('A non-text map name is rejected without coercion',()=>{
 const map=pack(start('lanes','relay'))
 assert.ok(read({...map,name:{toString:null}}).error)
})

test('The worker returns the same posts as a local map build',()=>{
 const raw=pack(start('lanes','relay')),id='sample'
 const {def,posts}=review(raw,id)
 assert.deepEqual(posts,build(def,id).posts)
 assert.equal(build(def,id,posts).posts,posts)
})

test('Concurrent joins share one route job and can retry a failed check',async()=>{
 const atlas=new Atlas(),id='c123456789abc'
 atlas.shared.set(id,{def:start('lanes','relay')})
 let calls=0
 atlas.work=async()=>{calls++;return {errors:[{text:'busy'}]}}
 await Promise.all([atlas.ready(id),atlas.ready(id)])
 assert.equal(calls,1)
 await atlas.ready(id)
 assert.equal(calls,2)
})

test('The radar reuses the current player map and lets go of previous canvases',t=>{
 let made=0
 const c={canvas:{width:384},clearRect(){},drawImage(){},save(){},restore(){},translate(){},scale(){},fillRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){}}
 globalThis.document={createElement(){made++;return {getContext:()=>c}}}
 t.after(()=>{delete globalThis.document})
 const draw=id=>radar(c,[],null,{},{id,own:true,boxes:[],sites:[]})
 draw('first')
 draw('first')
 assert.equal(made,1)
 draw('second')
 draw('first')
 assert.equal(made,3)
})

test('The buy menu only updates the clock until the shopping state changes',t=>{
 let writes=0
 const b={style:{},classList:{toggle(){},add(){}},querySelector(){return b},querySelectorAll(){return []},setAttribute(){writes++}}
 globalThis.document={getElementById:()=>b}
 t.after(()=>{delete globalThis.document})
 const m=new Match('bots')
 m.join('One',0)
 const p=m.snapshot().players[0],shop=Object.assign(Object.create(Loadout.prototype),{sets:DEFAULTS,inventory:{},menu:'0'+JSON.stringify(DEFAULTS[0])+'undefined'})
 shop.shop(p,12)
 assert.ok(writes)
 writes=0
 shop.shop(structuredClone(p),11)
 assert.equal(writes,0)
 assert.equal(b.textContent,11)
 for(const change of [{cash:100},{armor:100},{back:['armor']},{nades:{...p.nades,flash:1}},{}]){
  if(!Object.keys(change).length)shop.column=1
  Object.assign(p,change)
  shop.shop(p,11)
  assert.ok(writes)
  writes=0
 }
})

// Exercise the real handlers without listening on an adapter or running a clock.
test('Host requests',async t=>{
 const hub=new EventEmitter()
 hub.clients=new Set()
 let app
 t.mock.method(ws,'WebSocketServer',function(){return hub})
 t.mock.method(http.Server.prototype,'listen',function(){app=this})
 t.mock.method(globalThis,'setInterval',()=>({}))
 const env=process.env
 process.env={...env,PUBLIC_URL:'https://play.test',DATA_DIR:'./.empty-health'}
 t.after(()=>{process.env=env})
 await import('./server.mjs')
 const connect=()=>{
  const log=[],s=Object.assign(new EventEmitter(),{readyState:1,bufferedAmount:0,send:b=>log.push(JSON.parse(b)),terminate(){this.readyState=3}})
  hub.clients.add(s)
  hub.emit('connection',s,{socket:{remoteAddress:'127.0.0.1'},headers:{'x-forwarded-for':'127.0.0.1'}})
  return {s,log,say:o=>s.emit('message',JSON.stringify(o))}
 }
 const map='c123456789abc',join={type:'join',mode:'bots',map}
 t.mock.method(Atlas.prototype,'has',id=>id===map)
 let finish
 t.mock.method(Atlas.prototype,'ready',function(id){
  return new Promise(done=>{
   finish=ok=>{
    if(ok)this.charted.add(id)
    done()
   }
  })
 })
 await t.test('Leave cancels pending map work and permits an immediate new join',async()=>{
  const {say,log}=connect()
  say(join)
  say({type:'leave'})
  say({type:'join',mode:'practice',map:'relay'})
  finish()
  await new Promise(setImmediate)
  assert.deepEqual(log.filter(m=>m.type==='joined').map(m=>m.mode),['practice'])
 })
 await t.test('Failed route work never falls back to charting during a tick',async()=>{
  const {say,log}=connect()
  say(join)
  finish()
  await new Promise(setImmediate)
  assert.equal(log.at(-1).type,'error')
 })
 await t.test('A completed route job resumes the right join exactly once',async()=>{
  const {say,log,s}=connect()
  say(join)
  const first=finish
  say({type:'leave'})
  say({...join,mode:'practice'})
  first(true)
  await new Promise(setImmediate)
  assert.ok(!s.player)
  finish(true)
  await new Promise(setImmediate)
  assert.deepEqual(log.filter(m=>m.type==='joined').map(m=>m.mode),['practice'])
  assert.equal(s.limit,3)
 })
 await t.test('A congested socket cannot enter a match without its join packet',()=>{
  const {say,s}=connect()
  s.bufferedAmount=170000
  say({type:'join',mode:'practice',map:'relay'})
  assert.ok(!s.player)
 })
 await t.test('Binary assets stream unchanged and HEAD sends only headers',async()=>{
  const bytes=readFileSync('public/summit.png')
  for(const method of ['GET','HEAD']){
   const res=new PassThrough(),parts=[]
   let head
   res.setHeader=()=>{}
   res.writeHead=(code,h)=>{head=h}
   await app.listeners('request')[0]({method,url:'/summit.png',headers:{host:'play.test'}},res)
   for await(const b of res)parts.push(b)
   assert.equal(head['Content-Length'],bytes.length)
   assert.ok(Buffer.concat(parts).equals(method==='GET'?bytes:Buffer.alloc(0)))
  }
 })
 await t.test('Parallel gzip responses agree, and a zero quality forbids compression',async()=>{
  const get=async encoding=>{
   let head,body
   await app.listeners('request')[0]({method:'GET',url:'/net.mjs',headers:{host:'play.test','accept-encoding':encoding}},
    {setHeader(){},writeHead(code,h){head=h},end(b){body=b}})
   assert.equal(body.length,head['Content-Length'])
   assert.match(head.Vary,/Origin/)
   return body
  }
  const bytes=readFileSync('public/net.mjs')
  const [a,b]=await Promise.all([get('gzip'),get('gzip')])
  assert.deepEqual(gunzipSync(a),bytes)
  assert.deepEqual(b,a)
  assert.ok(bytes.equals(await get('gzip;q=0, identity')))
 })
})
