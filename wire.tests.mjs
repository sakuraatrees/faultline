import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Match} from './match.mjs'
import {changes} from './public/net.mjs'
import {encode,decode} from './public/wire.mjs'

const utf=new TextEncoder()
const json=m=>JSON.parse(JSON.stringify(m))
function check(m){
 const want=json(m), got=decode(encode(m))
 assert.deepEqual(got,want)
 return want
}

test('JSON values, future fields and event kinds',()=>{
 const shape={id:0,x:0,z:null,yaw:false,pitch:'',y:undefined,vy:-1.001}
 const odd=JSON.parse('{"__proto__":{"polluted":true},"constructor":null,"toString":false}')
 const names=['','\uFEFFstart','Zo\u00eb \u674e \u{1f680}','a\ud800b','\udc00','\u0000']
 const values=[null,false,true,0,-0,undefined,NaN,Infinity,-Infinity,1.007,-8.192,8.191,8.192,
  1048.575,-1048.576,-4096,4095,4096,1.0000000000000002,Number.MIN_VALUE,Number.MAX_VALUE,
  Number.MAX_SAFE_INTEGER,-Number.MAX_SAFE_INTEGER,1e27,1/3,{},[],[,1],...names]
 check({})
 check({r:{},players:[],events:[]})
 check({d:1,r:{future:{...odd,...Object.fromEntries(names.map(s=>[s,s]))}},ids:[0],players:[shape],
  events:[{kind:'unannounced',future:values}],absent:undefined})
 check({also:new Date(0),nested:{toJSON:k=>k},missing:()=>0})
 check({extra:odd,values,players:[shape]})
 const bits=new DataView(new ArrayBuffer(8))
 const floats=[]
 let seed=51671
 for(let i=0;i<2048;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  bits.setUint32(0,seed)
  bits.setUint32(4,i)
  floats.push(bits.getFloat64(0),((seed%200000)-100000)/1000)
 }
 check({floats})
 const deep={}
 let tail=deep
 for(let i=0;i<150;i++)tail=tail.next={}
 check(deep)
 const a=encode({extra:names}), copy=a.slice()
 encode({extra:'x'.repeat(12000)})
 assert.deepEqual(a,copy)
 const framed=new Uint8Array(a.length+7)
 framed.set(a,3)
 assert.deepEqual(decode(framed.subarray(3,3+a.length)),json({extra:names}))
 assert.deepEqual(decode(a.buffer),json({extra:names}))
 assert.equal(Object.getPrototypeOf(decode(encode(odd))),Object.prototype)
 assert.equal({}.polluted,undefined)
})

test('Truncation and corruption stay bounded',()=>{
 const packets=[encode({}),encode({r:{future:'\u00e9\ud800'},players:[{id:4,x:5.425,z:-13.557,vy:1/3}],events:[{kind:'future',a:[0,false,null]}]}),
  encode({future:Array.from({length:520},(_,i)=>i/121)})]
 for(const b of packets){
  for(let i=0;i<b.length;i+=Math.max(1,Math.floor(b.length/350))){
   assert.throws(()=>decode(b.subarray(0,i)))
   const copy=b.slice()
   copy[i]^=255
   try{decode(copy)}catch(e){assert.ok(e instanceof Error)}
  }
  const extra=new Uint8Array(b.length+1)
  extra.set(b)
  assert.throws(()=>decode(extra))
 }
 assert.throws(()=>decode(Uint8Array.of(166,255,255,255,255,127)))
 assert.throws(()=>decode(Uint8Array.of(167,255,255,255,255,127)))
 assert.throws(()=>decode(Uint8Array.of(167,1,255)))
 assert.throws(()=>decode(2**32))
})

function median(xs){
 xs.sort((a,b)=>a-b)
 return xs[Math.floor(xs.length/2)]
}

test('Every full and delta packet in three simulated 5v5 matches',t=>{
 let seed=89217
 const rand=t.mock.method(Math,'random',()=>{
  seed=(Math.imul(seed,1664525)+1013904223)>>>0
  return seed/2**32
 })
 const samples=[]
 let count=0, plain=0, packed=0, fullPlain=0, fullPacked=0
 for(const map of ['relay','gtforest','stadium']){
  const m=new Match('bots',map)
  assert.equal(m.mapId,map)
  const a=m.join('Zo\u00eb \u{1f680}',0), b=m.join('\u674e',1)
  const humans=[a,b,m.join('Mara',0),m.join('Ren',1)]
  const ids=new Set(humans.map(p=>p.id))
  assert.equal(m.people.length,10)
  assert.equal(m.people.filter(p=>p.bot).length,6)
  const seen=new Set()
  let old, moved=false, humanShot=false, botShot=false, grenade=false, drop=false
  const start=a.z
  for(let i=0;i<1020;i++){
   if(i===0){
    m.action(a,'drop')
    m.until=m.time+.05
   }
   if(i===60){
    a.nades.frag=1
    m.hold(a,'frag')
    m.toss(a)
   }
   if(i===465&&m.phase==='live')m.until=m.time
   if(m.phase==='buy'&&i>20)m.until=Math.min(m.until,m.time+.05)
   for(const p of humans){
    p.lastInput=m.time
    p.q.push({seq:i+1,yaw:(p.team?Math.PI:0)+Math.sin(i/40)*.35,pitch:Math.sin(i/30)*.1,
     keys:i%150<100?1:4,shoot:i%24<11,use:false,zoom:false})
   }
   m.tick()
   moved||=a.z!==start
   const full=m.snapshot(), s=JSON.stringify(full), f=encode(full), now=JSON.parse(s)
   assert.deepEqual(decode(f),now)
   fullPlain+=utf.encode(s).length
   fullPacked+=f.length
   grenade||=full.r.nades.length>0
   drop||=full.r.drops.length>0
   for(const e of full.events){
    seen.add(e.kind)
    if(e.kind==='shot'){
     if(ids.has(e.id))humanShot=true
     else botShot=true
    }
   }
   if(old){
    const d=changes(full,old), text=JSON.stringify(d), bytes=encode(d)
    assert.deepEqual(decode(bytes),JSON.parse(text))
    count++
    plain+=utf.encode(text).length
    packed+=bytes.length
    if(i%4===0)samples.push({d,text,bytes})
   }
   old=now
  }
  assert.ok(moved,map+' moving')
  assert.ok(humanShot&&botShot,map+' human and bot shooting')
  assert.ok(grenade&&drop,map+' flying grenades and ground drops')
  for(const e of ['shot','toss','boom','drop','end'])assert.ok(seen.has(e),map+' '+e)
 }
 rand.mock.restore()
 for(let i=0;i<5;i++)for(const {d,text,bytes} of samples){
  encode(d)
  decode(bytes)
  JSON.parse(text)
 }
 const enc=[], dec=[], parse=[]
 for(let i=0;i<9;i++){
  for(const {d,text,bytes} of samples){
   let at=performance.now()
   for(let j=0;j<8;j++)encode(d)
   enc.push((performance.now()-at)/8)
   at=performance.now()
   for(let j=0;j<8;j++)decode(bytes)
   dec.push((performance.now()-at)/8)
   at=performance.now()
   for(let j=0;j<8;j++)JSON.parse(text)
   parse.push((performance.now()-at)/8)
  }
 }
 const e=median(enc), d=median(dec), j=median(parse)
 t.diagnostic(count+' deltas, mean '+(packed/count).toFixed(1)+' B binary / '+(plain/count).toFixed(1)+' B JSON ('+(100*packed/plain).toFixed(1)+'%)')
 t.diagnostic('Full snapshots, mean '+(fullPacked/(count+3)).toFixed(1)+' B binary / '+(fullPlain/(count+3)).toFixed(1)+' B JSON')
 t.diagnostic('Median ms per delta: encode '+e.toFixed(5)+', decode '+d.toFixed(5)+', JSON.parse '+j.toFixed(5)+' ('+(d/j).toFixed(2)+'x)')
})
