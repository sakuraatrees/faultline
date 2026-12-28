// Keep these tables in wire order. Keys outside the tables carry their own text.
const motion='id x z yaw pitch y vx vz vy cone rx ry seq reload jolt sit'.split(' ')
const keys=[...motion,...('type d r ids players events t map air phase left free score number bomb smokes fires drops nades winner reason jetUntil time weather end start n kind name team bot alive hp armor helmet kit gun skin gloves bag back pin low blind cash k a ground duck slow jumped zoom use ping ammo res 1 2 3 4 5 6 frag flash smoke molotov incendiary text v dir lean at act hit marks damage victim kill extra charge jet pay from to site'.split(' '))]
const codes=Object.assign(Object.create(null),Object.fromEntries(keys.map((k,i)=>[k,i+1])))
const words='state buy live armed over idle wait event step shot round end go notice toss drop take clink boom pop fog ignite jets reload knife hands frag flash smoke molotov incendiary'.split(' ')
const word=new Map(words.map((s,i)=>[s,i+192]))
// Names this version of the tables and tags. The website and a public server are updated separately, so a server
// only sends this format to a page that names the same one. Raise the number in front if a tag changes meaning.
export const WIRE='1.'+([...keys,...words].join(' ').split('').reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261)).toString(36)
const utf=new TextEncoder(), unutf=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true})
const fallback=Symbol()
let buf=new Uint8Array(4096), view=new DataView(buf.buffer), at=0

function room(n){
 if(at+n<=buf.length)return
 const next=new Uint8Array(Math.max(at+n,buf.length*2))
 next.set(buf)
 buf=next
 view=new DataView(buf.buffer)
}
function byte(n){
 room(1)
 buf[at++]=n
}
function uint(n){
 while(n>=128){
  byte(n%128+128)
  n=Math.floor(n/128)
 }
 byte(n)
}
function text(s){
 const b=utf.encode(s)
 uint(b.length)
 room(b.length)
 buf.set(b,at)
 at+=b.length
}
function string(s){
 const tag=word.get(s)
 if(tag!==undefined)byte(tag)
 else if(!s.length)byte(170)
 else if(/[\uD800-\uDFFF]/u.test(s)){
  byte(173)
  text(JSON.stringify(s))
 }else{
  byte(167)
  text(s)
 }
}
function number(n){
 if(!Number.isFinite(n)){byte(160);return}
 // Use thousandths only when dividing reproduces the original double.
 const int=Number.isInteger(n), m=int?n:Math.round(n*1000)
 const z=m<0?-2*m-1:2*m
 if(int&&z<64){byte(z);return}
 if(!int&&z<16384&&m/1000===n){byte(64+(z>>8));byte(z);return}
 if(int&&z<8192){byte(128+(z>>8));byte(z);return}
 if(z<=0x1fffff&&(int||m/1000===n)){
  byte(int?163:164)
  uint(z)
  return
 }
 byte(165)
 room(8)
 view.setFloat64(at,n,true)
 at+=8
}
function put(v,depth){
 if(v==null){byte(160);return}
 switch(typeof v){
 case 'number':number(v);return
 case 'boolean':byte(v?162:161);return
 case 'string':string(v);return
 case 'object':break
 default:throw fallback
 }
 if(depth===64||typeof v.toJSON==='function')throw fallback
 if(Array.isArray(v)){
  if(v.length<16)byte(176+v.length)
  else{byte(166);uint(v.length)}
  for(let i=0;i<v.length;i++)put(v[i],depth+1)
  return
 }
 const proto=Object.getPrototypeOf(v)
 if(proto!==Object.prototype&&proto!==null)throw fallback
 const start=at
 byte(168)
 // Common movement fields share a presence mask. Other fields keep their keys.
 let mask=0
 if(typeof v.id==='number'&&('yaw' in v||'x' in v&&'z' in v)){
  room(2)
  at+=2
  for(let i=0;i<motion.length;i++){
   const k=motion[i]
   if(!Object.hasOwn(v,k)||v[k]===undefined)continue
   mask|=1<<i
   put(v[k],depth+1)
  }
  buf[start]=169
  view.setUint16(start+1,mask,true)
 }
 for(const k in v){
  if(!Object.hasOwn(v,k)||v[k]===undefined)continue
  const code=codes[k]
  if(mask&&code<=16&&(mask&(1<<(code-1))))continue
  if(code)byte(code)
  else{
   byte(255)
   // JSON escaping preserves isolated UTF-16 surrogates in keys.
   text(JSON.stringify(k))
  }
  put(v[k],depth+1)
 }
 byte(0)
}

export function encode(m){
 at=0
 try{put(m,0)}
 catch(e){
  if(e!==fallback)throw e
  const s=JSON.stringify(m)
  if(s===undefined)throw new TypeError('Expected a JSON value')
  at=0
  byte(174)
  text(s)
 }
 return buf.slice(0,at)
}

const bad=()=>{throw new RangeError('Invalid snapshot packet')}
const signed=n=>n&1?-(n+1)/2:n/2

class Reader{
 constructor(b){
  this.b=b
  this.end=b.length
  this.at=0
  this.view=new DataView(b.buffer,b.byteOffset,b.byteLength)
 }
 byte(){
  if(this.at>=this.end)bad()
  return this.b[this.at++]
 }
 uint(){
  let n=0
  for(let shift=0;shift<=28;shift+=7){
   const b=this.byte()
   n+=(b&127)*2**shift
   if(b<128)return n
  }
  bad()
 }
 text(){
  const n=this.uint(), at=this.at
  if(n>this.end-at)bad()
  this.at+=n
  return unutf.decode(this.b.subarray(at,at+n))
 }
 array(n,depth){
  // Each element needs at least one byte. Don't trust the count for allocation.
  if(n>this.end-this.at)bad()
  const a=[]
  for(let i=0;i<n;i++)a.push(this.read(depth+1))
  return a
 }
 object(mask,depth){
  const o={}
  while(mask){
   const bit=mask&-mask
   o[motion[31-Math.clz32(bit)]]=this.read(depth+1)
   mask^=bit
  }
  let code
  while((code=this.byte())!==0){
   const k=code===255?JSON.parse(this.text()):keys[code-1]
   if(typeof k!=='string')bad()
   const v=this.read(depth+1)
   if(k==='__proto__')Object.defineProperty(o,k,{value:v,writable:true,enumerable:true,configurable:true})
   else o[k]=v
  }
  return o
 }
 read(depth){
  if(depth>64)bad()
  const n=this.byte()
  if(n<64)return signed(n)
  if(n<128)return signed(((n-64)<<8)|this.byte())/1000
  if(n<160)return signed(((n-128)<<8)|this.byte())
  if(n>=192&&n<192+words.length)return words[n-192]
  if(n>=176&&n<192)return this.array(n-176,depth)
  switch(n){
  case 160:return null
  case 161:return false
  case 162:return true
  case 163:
  case 164:{
   const z=this.uint()
   if(z>0x1fffff)bad()
   return n===163?signed(z):signed(z)/1000
  }
  case 165:{
   const v=this.view.getFloat64(this.at,true)
   this.at+=8
   if(!Number.isFinite(v))bad()
   return v===0?0:v
  }
  case 166:return this.array(this.uint(),depth)
  case 167:return this.text()
  case 168:return this.object(0,depth)
  case 169:{
   const mask=this.view.getUint16(this.at,true)
   this.at+=2
   return this.object(mask,depth)
  }
  case 170:return ''
  case 173:{
   const s=JSON.parse(this.text())
   if(typeof s!=='string')bad()
   return s
  }
  case 174:
   if(depth!==0)bad()
   return JSON.parse(this.text())
  default:bad()
  }
 }
}

export function decode(bytes){
 if(bytes instanceof ArrayBuffer)bytes=new Uint8Array(bytes)
 if(!(bytes instanceof Uint8Array))throw new TypeError('Expected snapshot bytes')
 const r=new Reader(bytes)
 const m=r.read(0)
 if(r.at!==r.end)bad()
 return m
}
