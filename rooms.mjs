// Every match on this host apart from practice. Each mode has one open room that always exists, and more are
// made when it fills up. Private lobbies are only reachable with their code.
import {randomInt} from 'node:crypto'
import {Match} from './match.mjs'
export const OPEN=['duel','bots','squad'],CODE=5
// No letters or digits that look alike.
const SIGNS='ABCDEFGHJKMNPQRSTUVWXYZ23456789',EXTRA=6,PRIVATE=30,EACH=3,EMPTY=90000
export const cleanCode=s=>typeof s==='string'?s.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,CODE+1):''
export class Rooms{
 // ready(room) runs for each new room, so the server can listen for its rewards.
 constructor(ready=()=>{}){
  this.ready=ready;this.list=[];this.codes=new Map()
  this.base=Object.fromEntries(OPEN.map(k=>[k,this.make(k)]))
 }
 make(kind,code=''){
  const r=new Match(kind);Object.assign(r,{kind,code,empty:0});this.list.push(r);if(code)this.codes.set(code,r)
  this.ready(r);return r
 }
 // The open room someone would land in: the fullest one with a free seat. Null means a new one is needed.
 spot(kind){
  const free=this.list.filter(r=>r.kind===kind&&!r.code&&r.phase!=='event'&&r.humans.length<r.size*2)
  return free.sort((a,b)=>b.humans.length-a.humans.length)[0]||null
 }
 more(kind){return this.list.filter(r=>r.kind===kind&&!r.code).length<=EXTRA}
 open(kind){return this.spot(kind)||(this.more(kind)?this.make(kind):null)}
 // by is whoever asks, so one person can't use up every lobby.
 create(kind,by=''){
  if(this.codes.size>=PRIVATE||[...this.codes.values()].filter(r=>r.by===by).length>=EACH)return null
  let code;do code=Array.from({length:CODE},()=>SIGNS[randomInt(SIGNS.length)]).join('');while(this.codes.has(code))
  return Object.assign(this.make(kind,code),{by})
 }
 find(code){return this.codes.get(cleanCode(code))||null}
 // What the menu shows for each mode: the match you would land in, everyone playing in open ones, and if there is room. Private lobbies are never mentioned.
 info(){
  return Object.fromEntries(OPEN.map(k=>{const r=this.spot(k),total=this.list.reduce((n,q)=>n+(q.kind===k&&!q.code?q.humans.length:0),0)
   return [k,{...r?r.info():{...this.base[k].info(),counts:[0,0],score:[0,0],phase:'idle'},total,open:!!r||this.more(k)}]}))
 }
 // Lets go of extra rooms and lobbies nobody has been in for a while.
 sweep(now=Date.now()){
  this.list=this.list.filter(r=>{
   if(r===this.base[r.kind])return true
   if(r.humans.length){r.empty=0;return true}
   r.empty||=now
   if(now-r.empty<EMPTY)return true
   this.codes.delete(r.code);return false
  })
 }
}
