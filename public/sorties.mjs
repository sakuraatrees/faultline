// Shared. The jets over the Stadium: when they come, the paths they fly, and where a gun run hits.
// The server sends one event with a kind, a line and a start time. Both sides work out everything else from that.
import {blockRay} from './sim.mjs'
// time is how long a visit lasts, over the second the leader crosses midfield, speed in metres a second, low the height there.
export const SORTIES={
 pass:{time:9,over:4.6,speed:92,low:52,ships:[[0,0,0],[13,-2,15]]},
 show:{time:12,over:6,speed:60,low:66,ships:[[0,0,0],[-13,-1,13],[13,-1,13],[0,-2,26]]},
 guns:{time:11,over:6.1,speed:84,low:31,ships:[[0,0,0]]}
}
// A gun run: shots, seconds between them, when the first lands, and half the length of the line they walk along.
export const RUN={shots:34,gap:.042,first:4.6,reach:25,wide:2.3,harm:46,near:1.5}
const hash=(n,k)=>{const s=Math.sin(n*12.9898+k*78.233)*43758.5453;return s-Math.floor(s)}
// Where the line lies at a given z. x is where it crosses midfield, lean how far it slants.
export const line=(e,z)=>e.x+e.lean*z
export function impacts(e,map){
 const out=[],up=.62
 for(let i=0;i<RUN.shots;i++){
  const u=(i/(RUN.shots-1)*2-1)*RUN.reach,z=e.dir*u+(hash(i,3)-.5)*1.1,x=line(e,z)+(hash(i,7)-.5)*2.1,t=RUN.first+i*RUN.gap
  // Rounds come down at a slant from behind the jet's nose, so tall cover catches them.
  const o={x:x-e.lean*e.dir*40,y:up*40,z:z-e.dir*40},v={x:x-o.x,y:-o.y,z:z-o.z},k=blockRay(map,o,v,1)
  out.push({t,x:o.x+v.x*k,y:o.y+v.y*k,z:o.z+v.z*k,open:k>=.999})
 }
 return out
}
// Whether someone at p would be caught by the run.
export const inLine=(e,p,pad=RUN.wide)=>Math.abs(p.x-line(e,p.z))<pad&&Math.abs(p.z)<RUN.reach+2
// Position, nose direction and bank of one ship, t seconds after the start.
export function flight(e,ship,t){
 const s=SORTIES[e.act],[side,rise,back]=s.ships[ship],u=(t-s.over)*s.speed-back
 let y=s.low+rise,slope=0,roll=0
 if(e.act==='guns'){
  // Dives over the stands, then pulls up hard and rolls away.
  if(u<0){y+=u*u*.0021;slope=u*.0042}else{y+=u*u*.0052;slope=u*.0104}
  const k=Math.max(0,Math.min(1,(u-26)/60));roll=k*k*(3-2*k)*1.5
 }else if(e.act==='pass'){
  y+=u*u*.0009;slope=u*.0018;const k=Math.max(0,Math.min(1,(u-10)/110));roll=k*k*(3-2*k)*(ship?-.75:-.95)
 }else if(u>0){const k=Math.min(1,u/120);y+=u*u*.0016;slope=u*.0032;roll=ship===0?0:ship===3?0:(ship===1?-1:1)*k*.9}
 const fan=e.act==='show'&&u>0?(side/13)*u*u*.0011:0,z=e.dir*u,x=line(e,z)+side*e.dir+fan*e.dir
 return {x,y,z,pitch:Math.atan(slope),yaw:Math.atan2(e.lean*e.dir+(e.act==='show'&&u>0?(side/13)*u*.0022*e.dir:0),e.dir),roll,u}
}
// The next visit. calm keeps the guns quiet.
export function sortie(rng=Math.random,calm=false){
 const n=rng(),act=!calm&&n<.27?'guns':n<.6?'show':'pass'
 return mission(act,rng)
}
// The host picks only the kind of flight. Its route is still rolled by the server.
export function mission(act,rng=Math.random){
 const dir=rng()<.5?-1:1
 return {act,dir,x:Math.round((rng()-.5)*(act==='guns'?13:26)*10)/10,lean:Math.round((rng()-.5)*(act==='guns'?.3:.36)*100)/100}
}
export function flightAllowed(act,phase,left){
 if(act==='show'&&phase==='buy')return true
 return (act==='show'||act==='guns')&&(phase==='live'||phase==='armed')&&left>=SORTIES[act].time
}
