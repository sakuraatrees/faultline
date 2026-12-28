// Shared. Sends only what changed since the last snapshot, and plays other players back smoothly.
import {kick,recover,resetAim} from './recoil.mjs'
// Snapshots contain plain records and arrays. Compare them without making JSON strings.
function same(a,b){
 if(a===b)return true
 if(!a||!b||typeof a!=='object'||typeof b!=='object')return false
 if(Array.isArray(a)){
  if(!Array.isArray(b)||a.length!==b.length)return false
  for(let i=0;i<a.length;i++)if(!same(a[i],b[i]))return false
  return true
 }
 if(Array.isArray(b))return false
 for(const k in a)if(!same(a[k],b[k]))return false
 for(const k in b)if(!Object.hasOwn(a,k))return false
 return true
}
function fields(now,old){
 let o=null
 for(const k in now){
  const a=now[k],b=old[k]
  if(a!==b&&(typeof a!=='object'||!same(a,b))){
   o??={}
   o[k]=a
  }
 }
 return o
}
// What changed between two snapshots. ids lists everyone present, so players who left can be dropped.
export function changes(now,old){
 const ids=[],players=[]
 for(const p of now.players){
  // Only joins and departures can move a player to another index.
  let was=old.players[ids.length]
  if(was?.id!==p.id)was=old.players.find(q=>q.id===p.id)
  ids.push(p.id)
  if(!was)players.push(p)
  else{
   const delta=fields(p,was)
   if(delta){
    delta.id=p.id
    players.push(delta)
   }
  }
 }
 return {type:'state',d:1,r:fields(now.r,old.r)||{},ids,players,events:now.events}
}
// Puts the pieces back together. Every result is made of fresh objects.
export class Unpacker{
 read(m){
  if(!m.d){this.r=m.r;this.players=m.players}
  else{
   if(!this.r)return null
   const was=new Map(this.players.map(p=>[p.id,p])),got=new Map(m.players.map(p=>[p.id,p]));this.r={...this.r,...m.r}
   this.players=m.ids.map(id=>({...was.get(id),...got.get(id)}))
  }
  return {type:'state',r:this.r,players:this.players,events:m.events}
 }
}
// How loud footsteps are from d metres away. They fade to nothing a third of the way across the map,
// so a bigger map carries them further. v is the loudness of the step: hard landings carry further.
export const earshot=(map,v=1)=>Math.hypot(map.W,map.D)*2*.34*Math.sqrt(v)
export const footfall=(d,map,v=1)=>d>=earshot(map,v)?0:v*Math.min(.83,5/(d+2))*(1-d/earshot(map,v))**1.4
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Other players are shown a moment in the past, between two snapshots, so they move evenly.
// The delay follows how unevenly snapshots arrive. time is the server moment on screen, in seconds.
export class Playback{
 constructor(){this.reset()}
 reset(){this.list=[];this.base=null;this.jitter=0;this.delay=30;this.time=0}
 push(t,players,now){
  const late=now-t*1000,last=this.list.at(-1);if(last&&t<=last.t)return
  // base is the quickest trip seen. It drifts up slowly in case the route gets longer.
  if(this.base===null||late<this.base)this.base=late;else this.base+=Math.min(.05,(late-this.base)*.01)
  this.jitter=Math.max(late-this.base,this.jitter*.985);this.list.push({t,at:new Map(players.map(p=>[p.id,p]))});if(this.list.length>40)this.list.shift()
 }
 step(now,dt){
  if(!this.list.length)return
  const want=Math.min(130,22+this.jitter);this.delay+=(want-this.delay)*(1-Math.exp(-(want>this.delay?12:1.2)*dt))
  const t=(now-this.base-this.delay)/1000;this.time=Math.abs(t-this.time)>.4?t:Math.max(this.time,t)
  while(this.list.length>2&&this.list[1].t<=this.time)this.list.shift()
 }
 // The moment a shot was aimed at, never newer than what has arrived.
 get view(){return this.list.length?Math.min(this.time,this.list.at(-1).t):0}
 // Copies of the players where they should be drawn. skip is you: your own moves are predicted.
 show(players,skip){
  const [a,b]=this.list;if(!b)return players
  // Past the newest snapshot, movement carries on for a moment to hide a hiccup.
  const span=b.t-a.t,k=Math.max(0,Math.min((this.time-a.t)/span,1+Math.min(.06,span*4)/span))
  return players.map(p=>{
   const x=a.at.get(p.id),y=b.at.get(p.id);if(p.id===skip||!x||!y||!p.alive||!x.alive||!y.alive||Math.hypot(y.x-x.x,y.z-x.z)>2.5)return p
   const f=n=>x[n]+(y[n]-x[n])*k;return {...p,x:f('x'),y:Math.max(0,f('y')),z:f('z'),yaw:x.yaw+wrap(y.yaw-x.yaw)*Math.min(1,k),pitch:x.pitch+(y.pitch-x.pitch)*Math.min(1,k),...(y.sit===undefined?{}:{sit:x.sit+(y.sit-x.sit)*Math.min(1,k)})}
  })
 }
}
// Guesses your own shots, so the flash, sound and recoil don't wait for the server. It changes nothing but looks:
// ammo, spread and hits still come from the server, which confirms each shot.
export class Trigger{
 constructor(){this.reset()}
 // aim is how far your gun has climbed.
 reset(){this.cd=0;this.held=false;this.gun='';this.due=[];this.aim={gun:'knife'};resetAim(this.aim)}
 // Call once per input. Returns true when a shot should be shown now.
 step(dt,me,gun,shoot,free,now){
  this.cd=Math.max(0,this.cd-dt);const edge=shoot&&!this.held;this.held=shoot;this.due=this.due.filter(t=>now-t<600)
  if(this.gun!==gun.id){this.gun=gun.id;this.cd=gun.draw;this.due=[];resetAim(this.aim)}
  Object.assign(this.aim,{gun:gun.id,duck:me.duck,zoom:me.zoom});recover(this.aim,dt)
  const mag=me.bag[gun.slot]
  if(!free||!shoot||gun.melee||gun.nade||gun.empty||this.cd>0||me.reload||!(edge||gun.auto)||!mag||mag.ammo-this.due.length<=0)return false
  this.cd=gun.delay;this.due.push(now);kick(this.aim);return true
 }
 // The server says you fired. True means it was already shown.
 confirm(gun){if(this.due.length){this.due.shift();return true}this.cd=Math.max(this.cd,gun.delay*.6);if(this.gun===gun.id)kick(this.aim);return false}
}
