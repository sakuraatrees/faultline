// Just enough of Node for server.mjs, locker.mjs, atlas.mjs and mapwork.mjs to run in a browser worker.
// web/build.mjs points their node: imports here. Files live in memory, and inventories are passed to the page to keep.
globalThis.process={env:{DATA_DIR:'data'},argv:[],on(){},exit(){}}
globalThis.Buffer={concat:parts=>({toString:()=>parts.join('')})}
class Emitter{
 on(k,f){((this.heard??={})[k]??=[]).push(f);return this}
 emit(k,...a){for(const f of this.heard?.[k]||[])f(...a)}
}
export const files=new Map(),LOCKERS='data/lockers.json'
const missing=f=>{throw Error('No file '+f)}
export const existsSync=f=>files.has(f),mkdirSync=()=>{},unlinkSync=f=>{files.delete(f)},readdirSync=()=>[]
export const readFileSync=f=>files.has(f)?files.get(f):missing(f)
export const writeFileSync=(f,text)=>{files.set(f,text)}
export function renameSync(a,b){files.set(b,readFileSync(a));files.delete(a);if(b===LOCKERS)postMessage({save:files.get(b)})}
export const readFile=async f=>readFileSync(f),stat=async f=>missing(f),readdir=async()=>[]
export const createReadStream=missing,pipeline=()=>{},gzip=(b,done)=>done(null,b),execFile=()=>{},networkInterfaces=()=>({})
export const fileURLToPath=String,join=(...a)=>a.join('/'),dirname=f=>f.replace(/\/[^/]*$/,''),extname=f=>/\.[^./]+$/.exec(f)?.[0]||''
export const performance=globalThis.performance
// Only names maps and their owner in this browser, so it needs no real cryptography.
export function createHash(){
 let text='';const part=n=>{let h=2166136261^Math.imul(n,0x9e3779b1);for(let i=0;i<text.length;i++){h=Math.imul(h^text.charCodeAt(i),16777619);h^=h>>>13}h=Math.imul(h^h>>>16,0x85ebca6b);return ((h^h>>>13)>>>0).toString(16).padStart(8,'0')}
 return {update(s){text+=s;return this},digest:()=>[1,2,3,4,5,6,7,8].map(part).join('')}
}
// Some browsers don't let a worker start another, so the page starts the map checker and passes notes. See link.mjs.
const crew=new Map()
export const randomInt=n=>Math.floor(Math.random()*n),timingSafeEqual=(a,b)=>a===b
export class Worker extends Emitter{
 constructor(url){super();this.id=crew.size+1;crew.set(this.id,this);this.tell({url:String(url)})}
 tell(m){postMessage({crew:this.id,...m})}
 postMessage(note){this.tell({note})}
 terminate(){this.tell({end:true})}
 ref(){} unref(){}
}
export const heard=m=>crew.get(m.crew)?.emit(m.failed?'error':'message',m.note)
export const parentPort={on(k,f){addEventListener(k,e=>f(e.data))},postMessage:m=>postMessage(m)}
// The one web server and the one player.
export const net={}
class WebSocketServer extends Emitter{constructor(){super();this.clients=new Set();net.sockets=this}}
class Socket extends Emitter{
 readyState=1;bufferedAmount=0
 send(text){postMessage({text})}
 ping(){this.emit('pong')}
 terminate(){}
}
export function enter(){const s=new Socket();net.sockets.clients.add(s);net.sockets.emit('connection',s,{socket:{remoteAddress:'browser'}});return s}
const createServer=answer=>{net.answer=answer;return {on(){},listen(){}}}
export default {createServer,WebSocketServer}
