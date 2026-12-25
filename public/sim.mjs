import {GUNS,newGun,pace,canZoom} from './weapons.mjs'
export {GUNS,newGun}
export const teams=['Raiders','Wardens'], colors=['#ffb337','#64c6ff']
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const siteAt=(p,map)=>map.sites.find(s=>Math.abs(s.x-p.x)<4.9&&Math.abs(s.z-p.z)<4.9)
export const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
export function placeName(p,map){
 const site=siteAt(p,map)
 if(site)return 'Site '+site.id
 if(p.z>map.D-8)return map.bases[0]
 if(p.z<7-map.D)return map.bases[1]
 return map.place(p)
}
// STAIR is the tallest box a grounded player walks onto without jumping.
export const STEP=1/60, R=.35, STAIR=.45
// Movement works as in Source: you push towards a speed and friction pulls you back. 250 units a second there is TOP here.
// In the air you can only push up to DRIFT along your keys, which is what makes air strafing work.
export const TOP=7.2
// SKIN: touching a wall this lightly doesn't count as being in it. Positions are rounded when sent, and without this
// someone sliding along a wall could be pushed out of its far side.
const SKIN=.002
const GRIP=5.2,PUSH=5.5,AIR=12,SLOW=2.3,DRIFT=.864,HOP=1.1
// sit is how far down a crouch is, 0 to 1. Getting down or up takes about a sixth of a second.
export const eye=p=>p.y+1.62-.57*(p.sit??(p.duck?1:0))
const SIT=6
// Being hit slows you for a moment. slow is the share of your speed left, and it comes back at this rate a second.
const RALLY=.55
export function walk(p,input,map,dt=STEP){
 const {yaw,keys}=input,grounded=p.ground,climb=grounded?STAIR:0
 p.duck=!!(keys&32);p.sit=clamp((p.sit??0)+(p.duck?SIT:-SIT)*dt,0,1)
 let f=(keys&1?1:0)-(keys&2?1:0), r=(keys&8?1:0)-(keys&4?1:0)
 // Walking tops out at the same pace with a knife, so it stays silent.
 const full=TOP*pace(p.gun)*(p.slow??1),n=Math.hypot(f,r),wish=n?Math.min(p.duck?2.45:full,keys&16?Math.min(full,TOP)*.52:full,input.zoom&&canZoom(p.gun)?3.4:full):0
 const ux=n?(r*Math.cos(yaw)+f*Math.sin(yaw))/n:0,uz=n?(r*Math.sin(yaw)-f*Math.cos(yaw))/n:0
 p.vx||=0;p.vz||=0;p.slow=Math.min(1,(p.slow??1)+RALLY*dt)
 // Jumping skips the ground's friction, so a hop on landing keeps your speed, up to a tenth over a run.
 if((keys&64)&&p.ground){
  p.vy=7.45;p.ground=false
  const k=full*HOP/Math.hypot(p.vx,p.vz);if(k<1){p.vx*=k;p.vz*=k}
 }
 if(p.ground){const v=Math.hypot(p.vx,p.vz),k=v>.01?Math.max(0,v-Math.max(v,SLOW)*GRIP*dt)/v:0;p.vx*=k;p.vz*=k}
 const gain=Math.min((p.ground?PUSH:AIR)*wish*dt,(p.ground?wish:Math.min(wish,DRIFT))-p.vx*ux-p.vz*uz)
 if(gain>0){p.vx+=ux*gain;p.vz+=uz*gain}
 const launched=grounded&&!p.ground
 p.jumped=!!(keys&64)
 p.vy-=20*dt
 let floor=0
 p.x+=p.vx*dt
 for(const b of map.boxes){
  if(p.y+climb>=b.h||p.z<=b.t-R+SKIN||p.z>=b.b+R-SKIN||p.x<=b.l-R||p.x>=b.r+R)continue
  // Hitting a wall stops you going into it, and you slide along it.
  p.x=p.x<b.x?b.l-R:b.r+R;p.vx=0
 }
 p.z+=p.vz*dt
 for(const b of map.boxes){
  if(p.z<=b.t-R||p.z>=b.b+R||p.x<=b.l-R+SKIN||p.x>=b.r+R-SKIN)continue
  if(p.y+climb>=b.h)floor=Math.max(floor,b.h)
  else{p.z=p.z<b.z?b.t-R:b.b+R;p.vz=0}
 }
 p.y+=p.vy*dt
 // Stay on the ground when stepping up or down a low stair.
 p.ground=p.y<=floor||grounded&&!launched&&p.y-floor<=STAIR
 if(p.ground){p.y=floor;p.vy=0}
}
export function direction(yaw,pitch){
 let c=Math.cos(pitch)
 return {x:Math.sin(yaw)*c,y:Math.sin(pitch),z:-Math.cos(yaw)*c}
}
// Slab test against a static wall or a padded movement corridor.
export function blockRay(map,o,v,max=110,pad=0){
 let ix=1/(v.x||1e-10),iy=1/(v.y||1e-10),iz=1/(v.z||1e-10)
 for(const b of map.boxes){
  let x1=(b.l-pad-o.x)*ix,x2=(b.r+pad-o.x)*ix,z1=(b.t-pad-o.z)*iz,z2=(b.b+pad-o.z)*iz
  let min=Math.max(0,Math.min(x1,x2),Math.min(z1,z2)),hi=Math.min(max,Math.max(x1,x2),Math.max(z1,z2))
  if(min>hi||min>=max)continue
  let y1=-o.y*iy,y2=(b.h-o.y)*iy
  min=Math.max(min,Math.min(y1,y2))
  if(min<=Math.min(hi,Math.max(y1,y2)))max=min
 }
 return max
}
// What bullets go through: the share of damage kept for entering, then for each metre inside.
// Kinds left out stop everything. Walls and buildings only let shots through where they are thin.
const THIN={case:[.74,.8],amp:[.62,.7],sled:[.7,.7],helmet:[.8,.86],tent:[.92,.95],heap:[.6,.42],tarp:[.6,.4],truck:[.55,.84],seats:[.6,.8],screen:[.6,.5],suite:[.5,.25],crate:[.74,.84],gift:[.78,.84],stall:[.62,.8],sleigh:[.62,.8],organ:[.6,.7],snowman:[.7,.7],fir:[.6,.45],cottage:[.5,.25],container:[.58,.84],van:[.55,.84],vend:[.55,.8],kiosk:[.55,.8],bench:[.7,.7],table:[.8,.8],board:[.85,.7],slide:[.75,.8],post:[.7,.5],log:[.65,.55],stump:[.6,.5],tree:[.6,.45],tomb:[.5,.45],coil:[.5,.5],brazier:[.5,.5],pillar:[.5,.22],rampart:[.5,.3],crypt:[.5,.22],keep:[.5,.22],shop:[.55,.25],base:[.5,.25],rock:[.45,.2]}
// Follows a bullet through cover. Returns where it stops, and each wall with the share of damage left behind it.
export function pierce(map,o,v,max,power){
 const ix=1/(v.x||1e-10),iy=1/(v.y||1e-10),iz=1/(v.z||1e-10),walls=[]
 for(const b of map.boxes){
  const x1=(b.l-o.x)*ix,x2=(b.r-o.x)*ix,z1=(b.t-o.z)*iz,z2=(b.b-o.z)*iz,y1=-o.y*iy,y2=(b.h-o.y)*iy
  const from=Math.max(0,Math.min(x1,x2),Math.min(z1,z2),Math.min(y1,y2)),to=Math.min(Math.max(x1,x2),Math.max(z1,z2),Math.max(y1,y2))
  if(from<=to&&from<max)walls.push({from,to,k:b.k})
 }
 walls.sort((a,b)=>a.from-b.from);let keep=1;const through=[]
 for(const w of walls){
  const q=power&&through.length<4?THIN[w.k]:null
  if(q)keep*=(q[0]*q[1]**(w.to-w.from))**(2/power)
  if(!q||keep<.12)return {end:w.from,through}
  through.push({from:w.from,to:w.to,keep})
 }
 return {end:max,through}
}
export function point(o,v,t){return {x:o.x+v.x*t,y:o.y+v.y*t,z:o.z+v.z*t}}
export function clear(map,a,b,pad=.42){
 return blockRay(map,{x:a.x,y:.5,z:a.z},{x:b.x-a.x,y:0,z:b.z-a.z},1,pad)>=1
}
// How fast each throw leaves the hand, and how hard grenades fall.
export const THROW=19,LOB=8.5,DROP=13
// The nearest weapon on the ground within reach that you aren't already holding.
export function loot(p,drops){
 let best=null,near=2.3
 for(const o of drops||[]){
  const g=GUNS[o.id];if(!(g?.slot<3)||p.bag[g.slot]?.id===o.id&&(p.bag[g.slot].skin??'')===(o.skin||''))continue
  const d=Math.hypot(o.x-p.x,o.z-p.z,((o.y||0)-(p.y||0))*1.5);if(d<near){near=d;best=o}
 }
 return best
}
export function launch(p,map,kind){
 const o={x:p.x,y:eye(p)-.08-.37*p.low,z:p.z},v=direction(p.yaw,clamp(p.pitch+(.12+.14*p.low)*Math.cos(p.pitch),-1.5,1.5)),s=THROW+(LOB-THROW)*p.low
 const at=point(o,v,Math.max(0,Math.min(.4,blockRay(map,o,v,1)-.12)))
 return {kind,...at,vx:v.x*s+(p.vx||0)*.6,vy:v.y*s,vz:v.z*s+(p.vz||0)*.6,fuse:kind==='smoke'?4:GUNS[kind]?.fire?2.6:1.6,still:false,landed:false}
}
// One step of a grenade: it bounces off boxes and rolls to a stop. Returns how hard it hit something.
export function glide(n,map){
 const r=.07,boxes=map.boxes;let hard=0
 n.fuse-=STEP;if(n.still)return 0
 const inside=b=>n.x>b.l-r&&n.x<b.r+r&&n.z>b.t-r&&n.z<b.b+r&&n.y-r<b.h
 for(const [a,lo,hi] of [['x','l','r'],['z','t','b']]){
  const k='v'+a,v=n[k];n[a]+=v*STEP
  for(const b of boxes)if(inside(b)){n[a]=v>0?b[lo]-r-.001:b[hi]+r+.001;n[k]=-v*.45;n.vx*=.85;n.vz*=.85;hard=Math.max(hard,Math.abs(v));break}
  const edge=a==='x'?map.W:map.D;if(Math.abs(n[a])>edge-r){n[a]=Math.sign(n[a])*(edge-r);n[k]*=-.45}
 }
 n.vy-=DROP*STEP;n.y+=n.vy*STEP
 let floor=r;for(const b of boxes)if(inside(b))floor=Math.max(floor,b.h+r)
 if(n.y<=floor){
  n.y=floor;n.landed=true;hard=Math.max(hard,-n.vy);n.vy=n.vy<-1.6?-n.vy*.42:0;const drag=n.vy?.72:.93;n.vx*=drag;n.vz*=drag
  if(!n.vy&&Math.hypot(n.vx,n.vz)<.25){n.still=true;n.vx=n.vz=0}
 }
 return hard
}
// Fire breaks on the first ground it meets, smoke waits until it lies still, and the rest have a timer.
export const spent=n=>GUNS[n.kind]?.fire?n.landed||n.fuse<=0:n.kind==='smoke'?n.fuse<=0||n.still&&n.fuse<3.2:n.fuse<=0
export function objective(p,round,map){
 if(!p?.alive||!p.ground||p.y>STAIR)return null
 if(round.phase==='live'&&p.team===0&&siteAt(p,map))return {label:'Plant charge',time:3}
 if(round.phase==='armed'&&p.team===1&&dist(p,round.bomb)<2.55&&clear(map,p,round.bomb,0))return {label:'Defuse charge',time:p.kit?5:10}
 return null
}
