import {STEP,STAIR,walk,clamp,siteAt,eye,dist,clear,direction,blockRay,point,GUNS,newGun,objective,launch,glide,spent,loot,THROW,DROP,TOP} from './public/sim.mjs'
import {MAPS,mapIds} from './public/maps.mjs'
import {climate,validAir,EVENT} from './public/climate.mjs'
import {DEFAULTS,EXTRAS,NADES,canZoom,inLoadout,pace} from './public/weapons.mjs'
import {randomKit} from './public/skins.mjs'
const pick=a=>a[Math.floor(Math.random()*a.length)]
const names=['Flint','Cipher','Rook','Pulse','Sable','Lynx','Ghost','Vega','Orbit','Talon']
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a=1)=>(Math.random()*2-1)*a,F=v=>Math.round(v*1000)/1000+0
const blank=()=>({keys:0,yaw:0,pitch:0,shoot:false,use:false,zoom:false})
// Walkable points around every obstacle, with shortest paths between them.
const nav={}
for(const map of Object.values(MAPS)){
 const nodes=[]
 for(const b of map.boxes)if(b.h>STAIR)for(const x of [b.l-.54,b.r+.54])for(const z of [b.t-.54,b.b+.54]){
  if(Math.abs(x)>map.W-.5||Math.abs(z)>map.D-.5)continue
  if(clear(map,{x,z},{x,z},.43))nodes.push({x,z})
 }
 const paths=nodes.map(a=>nodes.map((b,j)=>({d:clear(map,a,b)?dist(a,b):Infinity,n:j})))
 for(let k=0;k<nodes.length;k++)for(let i=0;i<nodes.length;i++)for(let j=0;j<nodes.length;j++){
  const q=paths[i][k].d+paths[k][j].d
  if(q<paths[i][j].d)paths[i][j]={d:q,n:paths[i][k].n}
 }
 nav[map.id]={nodes,paths}
}
export function route(map,p,g){
 if(clear(map,p,g,.38))return [g]
 const {nodes,paths}=nav[map.id]
 let start=[],end=[],best=Infinity,path=[]
 nodes.forEach((n,i)=>{if(clear(map,p,n,.345))start.push(i);if(clear(map,g,n,.35))end.push(i)})
 for(let i of start)for(let j of end){
  let d=dist(nodes[i],p)+paths[i][j].d+dist(nodes[j],g)
  if(d<best){
    best=d;path=[nodes[i]]
    let a=i
    while(a!==j&&path.length<25){a=paths[a][j].n;path.push(nodes[a])}
    path.push(g)
  }
 }
 return path
}
function smokeObstructs(a,b,smokes){
 for(let s of smokes){
  const dx=b.x-a.x,dz=b.z-a.z
  let t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz||1),0,1)
  if(Math.hypot(a.x+t*dx-s.x,a.z+t*dz-s.z)<3.6)return true
 }
 return false
}
function trace(o,v,p){
 let top=eye(p),x=p.x-o.x,z=p.z-o.z,along=v.x*x+v.z*z,h=top-o.y
 let d=along+h*v.y,disc=.223**2-(x*x+z*z+h*h-d*d)
 if(d>0&&disc>=0)return [d-Math.sqrt(disc),'head']
 let q=v.x*v.x+v.z*v.z
 disc=along*along-q*(x*x+z*z-.335**2)
 if(disc<0)return []
 let y1=(p.y-o.y)/(v.y||1e-10),y2=(top-.13-o.y)/(v.y||1e-10)
 let t=Math.max(0,(along-Math.sqrt(disc))/q,Math.min(y1,y2))
 if(t<=Math.min((along+Math.sqrt(disc))/q,Math.max(y1,y2)))return [t,o.y+t*v.y<p.y+.61?'leg':'body']
 return []
}
// Seconds to pull the pin, and blast radius.
const PIN=.42,BLAST=8
// Moving slower than this is silent. A walk with a knife in hand is just under it.
const QUIET=3.85
// Practice options, all on or off. Turning attack off leaves the bots standing where they are.
export const PRACTICE={bots:true,attack:true,ammo:true,path:true,damage:true}
const none=()=>({frag:0,flash:0,smoke:0})
// Recoil offsets in milliradians. Interpolate between anchors for each shot.
const patterns={
 ak:[[0,0,0],[1,0,11],[3,-4,43],[6,6,92],[9,14,120],[13,-34,130],[16,-26,128],[21,38,126],[25,34,124],[30,-14,130]],
 m4:[[0,0,0],[1,0,9],[3,3,33],[7,-5,76],[11,-27,96],[15,16,100],[20,34,100],[26,-12,104],[35,-20,106]],
 smg:[[0,0,0],[2,-3,13],[6,9,42],[10,-14,63],[14,-24,68],[19,22,77],[23,29,70],[28,-16,76],[34,-7,79],[64,16,82]],
 pistol:[[0,0,0],[1,2,14],[3,-6,35],[6,10,49],[10,-8,51],[15,6,55],[30,-5,58]],
 heavy:[[0,0,0],[1,-5,42],[3,12,82],[5,-15,98],[8,7,104]],
 sniper:[[0,0,0],[1,5,62],[4,-10,96],[20,8,120]],
 lmg:[[0,0,0],[2,3,20],[6,-8,72],[12,24,112],[20,-26,124],[32,18,118],[50,-12,112],[150,4,96]]
}
// recovery delay, recovery duration, extra spread per shot, spread cap
const tuning={ak:[.15,.32,.0024,.019],m4:[.14,.3,.0021,.017],smg:[.11,.26,.002,.017],pistol:[.13,.22,.0032,.018],heavy:[.2,.37,.009,.036],sniper:[.16,.41,.012,.04],lmg:[.16,.36,.0011,.016]}
function resetAim(p){
 Object.assign(p,{rx:0,ry:0,burst:0,age:2,spread:0})
}
function kick(p){
 let g=GUNS[p.gun],pts=patterns[g.kick[0]],n=p.burst=Math.min(p.burst+1,pts.at(-1)[0])
 let i=pts.findIndex(a=>a[0]>=n),a=pts[i-1],b=pts[i],t=(n-a[0])/(b[0]-a[0])
 const factor=(p.duck?.84:1)*(p.zoom?.85:1)*(p.bot?.35:1)*g.kick[1]/1000
 p.rx=(a[1]+(b[1]-a[1])*t)*factor
 p.ry=(a[2]+(b[2]-a[2])*t)*factor
 p.age=0
 const [,,step,cap]=tuning[g.kick[0]]
 p.spread=Math.min(cap,p.spread+step)
}
function recover(p){
 const [delay,duration]=tuning[GUNS[p.gun].kick[0]]
 p.age+=STEP
 if(p.age<=delay||!p.burst)return
 const f=clamp((p.age-delay)/duration,0,1)
 if(f>=1){resetAim(p);return}
 const k=((1-f)/(1-Math.max(0,f-STEP/duration)))**2
 p.rx*=k;p.ry*=k;p.spread*=k
 p.burst*=k
}
function cone(p){
 const g=GUNS[p.gun],run=g.run*p.motion
 const base=(g.spread+p.spread)*(p.zoom?.68:1)*(p.duck?.72:1)
 return base+run+(p.ground?p.landing:.105)+(g.scope==='sniper'&&!p.zoom?.056:0)
}
// An empty finish is the original bare gun, even if its new owner has a skin.
const finish=(p,id)=>p.bag[GUNS[id].slot]?.skin??p.skins[id]??''
export class Match{
 constructor(mode='duel',map='relay'){
  this.size=mode==='duel'?1:5
  this.fill=mode==='bots';this.free=mode==='practice'?{...PRACTICE}:null
  this.difficulty=1;this.reward=null;this.choose(map);this.reset()
 }
 // An unknown id means rotation: a random map now, then the next one after each match.
 choose(id){
  this.mix=!Object.hasOwn(MAPS,id)
  this.mapId=this.mix?pick(mapIds):id
  this.air=climate(this.mapId)
 }
 get map(){return MAPS[this.mapId]}
 reset(){
  this.time=0;this.people=[];this.events=[];this.score=[0,0];this.number=0;this.phase='idle';this.until=0;this.bomb=null;this.smokes=[];this.nades=[];this.thrown=0;this.winner=-1;this.reason='';this.ended=false
 }
 get humans(){return this.people.filter(p=>!p.bot)}
 info(){return {map:this.mapId,mix:this.mix,size:this.size,fill:this.fill,difficulty:this.difficulty,counts:[0,1].map(t=>this.humans.filter(p=>p.team===t).length),score:this.score,phase:this.phase}}
 event(kind,data={}){this.events.push({kind,...data})}
 create(team,i,bot=true){
  const id=team*5+i
  let p={team,id,bot,name:names[id],k:0,d:0,cash:4200,armor:0,nades:none(),helmet:false,bag:{},alive:false,skins:randomKit(),loadout:DEFAULTS,bought:[]}
  this.people.push(p)
  return p
 }
 join(name,t,skins={},loadout=DEFAULTS){
  if(this.phase==='event')return null
  let counts=this.info().counts
  if(t!==0&&t!==1)t=counts[0]<=counts[1]?0:1
  if(counts[t]>=this.size)return null
  let first=!this.humans.length
  let p=this.free?null:this.people.find(q=>q.team===t&&q.bot&&q.alive)||this.people.find(q=>q.team===t&&q.bot)
  if(!p){
    let i=0
    while(this.people.some(q=>q.id===t*5+i))i++
    p=this.create(t,i,false);this.spawn(p)
    if(['live','armed'].includes(this.phase))p.alive=false
  }
  if(this.free)this.host=p.team
  p.bot=false;p.name=name;p.skins=skins;p.loadout=loadout;p.last=null;p.played=p.alive;p.k=0;p.d=0;p.use=0;p.held=false;p.cmd={...blank(),yaw:p.yaw,pitch:p.pitch};p.q=[];p.seq=0;p.ping=0;p.bank=1;p.history=[]
  if(first){
   if(this.fill)for(let team=0;team<2;team++)for(let i=0;i<this.size;i++)if(!this.people.some(q=>q.id===team*5+i))this.create(team,i)
   this.start()
  }else if(this.phase==='wait'&&counts[1-t])this.start()
  this.event('notice',{text:name+' joined '+(t?'Wardens':'Raiders')})
  return p
 }
 leave(p){
  if(!p||p.bot)return
  this.event('notice',{text:p.name+' left the match'})
  if(this.fill){p.bot=true;p.name=names[p.id];p.skins=randomKit();p.loadout=DEFAULTS;p.cmd=blank();p.q=[];p.path=[];p.think=0;p.target=-1;p.goal=this.goal(p)}
  else this.people=this.people.filter(q=>q!==p)
  if(!this.humans.length)this.reset()
  else if(this.phase==='event')return
  else if(!this.fill&&!this.humans.some(q=>q.team===p.team)){
    if(this.size===1){
     this.number=0;this.score=[0,0]
     for(let q of this.people){q.cash=4200;q.k=q.d=0;q.alive=false}
    }
    this.start()
  }
 }
 // Changes practice options. Bots only ever join the other side, so nobody blocks your lineups.
 adjust(set){
  if(!this.free||this.phase==='event'||!set||typeof set!=='object')return
  for(const k in PRACTICE)if(typeof set[k]==='boolean')this.free[k]=set[k]
  if(this.phase!=='idle')this.crowd()
 }
 crowd(){
  const there=this.people.some(p=>p.bot)
  if(!this.free.bots)this.people=this.people.filter(p=>!p.bot)
  else if(!there)for(let i=0;i<5;i++)this.spawn(this.create(1-this.host,i))
 }
 spawn(p){
  resetAim(p);p.motion=0;p.landing=0;p.bought=[]
  let i=p.id%5
  if(!p.alive&&!this.free||!p.bag[2]){p.bag={2:newGun(p.loadout[p.team].pistol[0]),3:newGun('knife'),6:newGun('hands')};p.armor=0;p.helmet=false;p.nades=none()}
  delete p.bag[5]
  for(const w of Object.values(p.bag))Object.assign(w,newGun(w.id))
  const yaw=p.team?Math.PI:0
  Object.assign(p,{x:[0,-3,3,-6,6][i],z:(p.team?-1:1)*(this.map.D-4.4+i%2*1.6),y:0,vy:0,ground:true,duck:false,jumped:false,yaw,pitch:0,hp:100,alive:true,gun:(p.bag[1]||p.bag[2]).id,cd:0,reload:0,spread:0,use:0,held:false,walked:0,cmd:{...blank(),yaw},q:[],bank:1,history:[],path:[],think:0,patrol:0,target:-1,alert:0,zoom:false,goal:null,pin:0,low:false,after:0,blind:0,vx:0,vz:0,seen:null,lob:null})
  if(this.free)p.cash=12000
  if(p.bot){
    if(!p.bag[1]){
     const kit=p.loadout[p.team],fits=list=>list.filter(id=>GUNS[id].price<=p.cash)
     const weapon=pick(fits(kit.rifle.filter(id=>GUNS[id].type==='Rifle')))||pick(fits(kit.mid))
     if(Math.random()<.12&&p.cash>=GUNS.awp.price){p.bag[1]=newGun('awp');p.cash-=GUNS.awp.price}
     else if(weapon){p.bag[1]=newGun(weapon);p.cash-=GUNS[weapon].price}
     if(p.bag[1])p.gun=p.bag[1].id
    }
    if(p.armor<40){
     if(p.cash>=1000){p.armor=100;p.helmet=true;p.cash-=1000}
     else if(p.cash>=650){p.armor=100;p.cash-=650}
    }
    for(const [id,chance] of [['frag',.35],['flash',.35],['smoke',.15]])if(!p.nades[id]&&p.cash>=GUNS[id].price&&Math.random()<chance){p.nades[id]=1;p.cash-=GUNS[id].price}
    p.goal=this.goal(p)
  }
 }
 goal(p){
  if(this.free)return {...pick([...this.map.posts,...this.map.sites.flatMap(s=>[[3,3],[-3,-3],[3,-3],[-3,3]].map(([x,z])=>({x:s.x+x,z:s.z+z})).filter(q=>clear(this.map,q,q,.45)))])}
  if(!this.bomb&&p.team===1){
   return {...this.map.posts[p.id%5]}
  }
  let s=this.bomb||this.map.sites[this.attackSide||0]
  for(let i=0;i<30;i++){
    let r=this.bomb?(p.team===0?6:1):4.4,dest={x:s.x+rnd(r),z:s.z+rnd(r)}
    if(clear(this.map,dest,dest,.48)&&(!this.bomb||p.team===0||clear(this.map,s,dest,0)))return dest
  }
  return s
 }
 start(){
  if(this.free){
   this.phase='live';this.number=1;this.until=Infinity;this.bomb=null
   for(const p of this.people){this.spawn(p);p.played=true}
   this.crowd();this.event('round');return
  }
  if(Math.max(...this.score)>=5){
    this.score=[0,0];this.number=0
    if(this.mix)this.mapId=mapIds[(mapIds.indexOf(this.mapId)+1)%mapIds.length]
    this.air=climate(this.mapId,this.air)
    for(let p of this.people){p.k=p.d=0;p.cash=4200;p.alive=false}
  }
  this.phase=!this.fill&&!this.info().counts.every(Boolean)?'wait':'buy'
  if(this.phase==='buy')this.number++
  this.attackSide=pick([0,1]);this.until=this.time+12;this.bomb=null;this.smokes=[];this.nades=[];this.winner=-1;this.reason=''
  for(const p of this.people){this.spawn(p);p.played=true}
  this.event('round')
 }
 finish(team,reason){
  // Practice never ends. A charge that went off or was defused just clears the site.
  if(this.free){this.bomb=null;this.phase='live';this.until=Infinity;this.event('notice',{text:reason});return}
  this.score[team]++;this.phase='over';this.reason=reason;this.winner=team
  this.until=this.time+(this.score[team]===5?8:7)
  // The living can walk around and take weapons until the next round. Nobody can shoot.
  for(let p of this.people){p.use=p.pin=0;p.zoom=false}
  for(let p of this.people)p.cash=Math.min(12000,p.cash+(team===p.team?3000:2050))
  this.event('end',{team,reason})
  // Everyone who spawned this round is rewarded, dead or alive.
  if(this.reward)for(let p of this.humans)if(p.played)this.reward(p,{won:p.team===team,match:this.score[team]===5})
 }
 // Host tools. The server checks who is asking. The sky must suit the map, and the live event only runs on its own map.
 weather(air){if(!validAir(this.mapId,air))return false;this.air={time:air.time,weather:air.weather};return true}
 finale(){
  if(this.mapId!==EVENT.map||['idle','event'].includes(this.phase))return false
  this.phase='event';this.until=this.time+EVENT.time;this.bomb=null;this.nades=[];this.smokes=[];this.winner=-1
  for(const p of this.people){Object.assign(p,{use:0,pin:0,reload:0,zoom:false,blind:0,cmd:{...blank(),yaw:p.yaw,pitch:p.pitch},q:[]});resetAim(p)}
  this.event('finale');return true
 }
 buy(p,id){
  if(this.phase!=='buy'&&!this.free||this.phase==='event'||!p.alive)return
  if(this.free)p.cash=12000
  const had={armor:p.armor,helmet:p.helmet},note=(cost,old)=>p.bought.push({id,cost,had:old}),pay=n=>p.cash>=n&&(p.cash-=n,note(n,had),true)
  if(id==='armor'&&p.armor<100&&pay(EXTRAS.armor.price))p.armor=100
  // Only the helmet is charged when the vest is already full.
  if(id==='helmet'&&!p.helmet&&pay(EXTRAS.helmet.price-(p.armor===100?EXTRAS.armor.price:0))){p.armor=100;p.helmet=true}
  if(NADES.includes(id)&&p.nades[id]<GUNS[id].max&&pay(GUNS[id].price))p.nades[id]++
  let g=id==='zeus'||inLoadout(p.loadout[p.team],id)?GUNS[id]:null
  if(g&&p.cash>=g.price&&p.bag[g.slot]?.id!==id){
    p.cash-=g.price;note(g.price,p.bag[g.slot]);p.bag[g.slot]=newGun(id);if(id!=='zeus')p.gun=id;resetAim(p);p.reload=0;p.zoom=false
  }
 }
 // Whether a purchase can still be undone: you must have it, and a vest goes back only after the helmet on it.
 returnable(p,id){
  const b=p.bought.findLast(b=>b.id===id);if(!b||this.phase!=='buy'&&!this.free||this.phase==='event'||!p.alive)return null
  if(id==='armor')return p.armor===100&&!p.bought.some(b=>b.id==='helmet')?b:null
  if(id==='helmet')return p.helmet&&p.armor===100?b:null
  if(NADES.includes(id))return p.nades[id]&&!p.pin?b:null
  return p.bag[GUNS[id].slot]?.id===id&&p.bag[GUNS[id].slot].ammo===GUNS[id].ammo?b:null
 }
 // Undoes the last purchase of an item and brings back what it replaced.
 refund(p,id){
  const b=this.returnable(p,id);if(!b)return false
  p.bought.splice(p.bought.lastIndexOf(b),1);p.cash=Math.min(12000,p.cash+b.cost)
  if(id==='armor'||id==='helmet'){p.armor=b.had.armor;p.helmet=b.had.helmet;return true}
  if(NADES.includes(id))p.nades[id]--
  else{const s=GUNS[id].slot;if(b.had)p.bag[s]=b.had;else delete p.bag[s]}
  if(p.gun===id&&!(NADES.includes(id)&&p.nades[id])){delete p.bag[5];p.gun=(!NADES.includes(id)&&b.had||p.bag[1]||p.bag[2]).id;p.reload=0;p.zoom=false;resetAim(p)}
  else if(p.bag[5]&&p.gun===id)p.bag[5].ammo=p.nades[id]
  return true
 }
 // Trades your weapon for a fallen player's.
 take(p){
  const found=this.phase==='over'&&p.alive&&loot(p,this.people);if(!found)return false
  const {from:q,slot:s,id}=found,mine=p.bag[s],gun=q.bag[s]
  gun.skin=finish(q,id)
  if(mine){mine.skin=finish(p,mine.id);q.bag[s]=mine}else delete q.bag[s]
  p.bag[s]=gun
  if(GUNS[q.gun].slot===s||!q.bag[GUNS[q.gun].slot])q.gun=(q.bag[s]||q.bag[6]).id
  delete p.bag[5];p.gun=id;p.reload=p.pin=p.after=0;p.cd=.45;p.zoom=false;resetAim(p);this.event('take',{id:p.id,gun:id,x:F(p.x),z:F(p.z)});return true
 }
 action(p,what){
  if(!p.alive||this.phase==='event')return
  // 9 puts everything away.
  if(what===9)what=6;else if(what===6)what='frag'
  if([1,2,3,4,6].includes(what)){
    if(p.bag[what]&&p.gun!==p.bag[what].id){p.gun=p.bag[what].id;p.reload=0;p.cd=Math.max(.45,p.cd);p.pin=p.after=0;delete p.bag[5];resetAim(p);p.zoom=false}
  }
  // 5 steps through your grenades. 6, 7 and 8 pick one directly.
  if(what===5){
   const have=NADES.filter(id=>p.nades[id]);if(have.length)this.hold(p,have[(have.indexOf(p.gun)+1)%have.length])
  }
  const kind={frag:'frag',7:'flash',8:'smoke'}[what];if(kind&&p.nades[kind])this.hold(p,kind)
  if(what==='reload')this.reloadGun(p)
 }
 hold(p,id){
  if(p.gun===id&&p.bag[5]?.ammo)return
  p.gun=id;p.bag[5]={id,ammo:p.nades[id],res:0};p.reload=0;p.cd=Math.max(.35,p.cd);p.pin=p.after=0;p.zoom=false;resetAim(p)
 }
 // Pressing fire pulls the pin and letting go throws. The other button throws underhand.
 cook(p,tap){
  if(p.after){
   p.after=Math.max(0,p.after-STEP);if(p.after)return
   if(p.nades[p.gun])this.hold(p,p.gun);else this.action(p,p.bag[1]?1:2)
   return
  }
  const press=p.cmd.shoot||p.cmd.zoom||tap
  if(!p.pin){if(press&&!p.cd&&p.bag[5]?.ammo){p.pin=STEP;p.low=p.cmd.zoom&&!p.cmd.shoot&&!tap}return}
  p.pin=Math.min(9,p.pin+STEP)
  if(press)p.low=p.cmd.zoom&&!p.cmd.shoot
  else if(p.pin>=PIN)this.toss(p)
 }
 toss(p){
  const kind=p.gun
  if(!this.free?.ammo||p.bot)p.nades[kind]--
  p.bag[5].ammo=0;p.pin=0;p.after=.55
  this.nades.push({n:++this.thrown,by:p,...launch(p,this.map,kind)})
  this.event('toss',{id:p.id,gun:kind,low:p.low,x:p.x,z:p.z})
 }
 fly(){
  const left=[]
  for(const n of this.nades){
   const hard=glide(n,this.map)
   if(hard>2)this.event('clink',{x:F(n.x),z:F(n.z),v:F(Math.min(1,hard/12))})
   if(spent(n))this.burst(n);else left.push(n)
  }
  this.nades=left
 }
 burst(n){
  const at={x:F(n.x),y:F(n.y),z:F(n.z)}
  if(n.kind==='smoke'){this.smokes.push({...at,y:F(n.y-.07),end:this.time+12});this.event('fog',at);return}
  this.event(n.kind==='frag'?'boom':'pop',at)
  if(this.phase!=='live'&&this.phase!=='armed')return
  const o={x:n.x,y:n.y+.2,z:n.z},seen=(q,y)=>blockRay(this.map,o,{x:q.x-o.x,y:y-o.y,z:q.z-o.z},1)>=1
  for(const q of this.people){
   if(!q.alive)continue
   const d=Math.hypot(q.x-o.x,q.y+.9-o.y,q.z-o.z)
   if(n.kind==='frag'){
    if(d>BLAST||q.team===n.by.team&&q!==n.by||!seen(q,q.y+.9)&&!seen(q,eye(q)))continue
    const damage=this.hurt(n.by,q,GUNS.frag.damage*(1-d/BLAST),'body',GUNS.frag)
    let kill=false
    if(q===n.by){if(!q.hp){q.alive=false;q.d++;q.use=0;kill=true}}else kill=this.credit(n.by,q,GUNS.frag)
    this.event('hit',{id:n.by.id,gun:'frag',victim:q.id,damage,...(kill?{kill}:{})})
   }else{
    if(d>32||!seen(q,eye(q)))continue
    // Looking at it is far worse than having it behind you.
    const v=direction(q.yaw,q.pitch),e=Math.max(.1,Math.hypot(o.x-q.x,o.y-eye(q),o.z-q.z)),facing=((o.x-q.x)*v.x+(o.y-eye(q))*v.y+(o.z-q.z)*v.z)/e
    q.blind=Math.max(q.blind,3.4*(1-Math.max(0,d-5)/36)*(facing>.55?1:facing>-.1?.55:.18))
   }
  }
 }
 reloadGun(p){
  let g=GUNS[p.gun],w=p.bag[g.slot]
  if(w.res&&w.ammo<g.ammo&&!p.reload){
    p.reload=g.reload;p.zoom=false
    this.event('reload',{id:p.id,x:p.x,z:p.z})
  }
 }
 // Health and armor loss for one hit. Returns the damage dealt.
 hurt(p,q,amount,part,g=GUNS[p.gun]){
  if(this.free&&!this.free.damage&&!q.bot)return 0
  const shield=part!=='leg'&&q.armor>0&&(part!=='head'||q.helmet)
  const damage=Math.min(q.hp,Math.max(1,Math.round(amount*(shield?g.pen:1))))
  if(shield)q.armor=Math.max(0,q.armor-Math.ceil(amount*(1-g.pen)*.5))
  if(!q.armor)q.helmet=false
  q.hp-=damage
  return damage
 }
 // Finishes a hit: marks the kill and pays for it.
 credit(p,q,g=GUNS[p.gun]){
  if(q.hp>0)return false
  q.alive=false;q.d++;p.k++;q.use=0;p.cash=Math.min(12000,p.cash+g.award);return true
 }
 // Where q was on p's screen. Each input says which moment it was aimed at, up to a quarter second ago.
 past(p,q){
  const view=p.cmd.view;if(p.bot||typeof view!=='number'||!q.history.length)return q
  const t=clamp(view,this.time-.25,this.time);let best=q.history[0]
  for(const h of q.history)if(Math.abs(h.t-t)<Math.abs(best.t-t))best=h
  return best
 }
 shot(p,heavy=false){
  let gun=GUNS[p.gun],mag=p.bag[gun.slot]
  if(gun.melee){this.slash(p,heavy);return}
  if(!mag.ammo){this.reloadGun(p);return}
  mag.ammo--;p.cd=gun.delay;p.reload=0
  const o={x:p.x,y:eye(p),z:p.z},reach=gun.range||95,wide=cone(p)+(p.bot?[.085,.055,.029][this.difficulty]*(p.team?.955:1):0)
  const hits=[],marks=[],foes=this.people.filter(q=>q!==p&&q.alive&&q.team!==p.team).map(q=>[q,this.past(p,q)])
  const aim=(radius,yaw,pitch)=>{
   const angle=Math.random()*Math.PI*2;radius*=Math.sqrt(Math.random())
   return [yaw+Math.cos(angle)*radius,clamp(pitch+Math.sin(angle)*radius,-1.54,1.54)]
  }
  const [yaw,pitch]=aim(wide,p.yaw+p.rx,p.pitch+p.ry)
  kick(p)
  for(let i=0;i<(gun.pellets||1);i++){
   const v=direction(...(gun.pellets?aim(gun.cone,yaw,pitch):[yaw,pitch]))
   let d=blockRay(this.map,o,v,v.y<0?Math.min(reach,-o.y/v.y):reach),victim=null,part
   for(const [q,pos] of foes){
    if(!q.hp)continue
    const [t,at]=trace(o,v,pos)
    if(t<d){d=t;victim=q;part=at}
   }
   marks.push(point(o,v,d))
   if(!victim)continue
   const damage=this.hurt(p,victim,gun.damage*(part==='head'?gun.head:part==='leg'?.75:1)*gun.fall**(d/12.7),part)
   let h=hits.find(h=>h.victim===victim.id)
   if(!h)hits.push(h={victim:victim.id,damage:0,head:false,hit:marks.at(-1)})
   h.damage+=damage;h.head=part==='head'
  }
  const base={id:p.id,gun:p.gun,o}
  hits.forEach((h,i)=>{const kill=this.credit(p,this.people.find(q=>q.id===h.victim));this.event('shot',{...base,...h,...(kill?{kill}:{}),...(i?{extra:true}:{marks:marks.slice(1)})})})
  if(!hits.length)this.event('shot',{...base,hit:marks[0],marks:marks.slice(1)})
 }
 // Light swings hit fast. Heavy stabs are slow, and both are deadly from behind.
 slash(p,heavy){
  p.cd=heavy?1:.45
  const o={x:p.x,y:eye(p),z:p.z},reach=heavy?1.7:1.95
  let best=null,near=reach
  for(const q of this.people){
   if(q===p||!q.alive||q.team===p.team)continue
   const pos=this.past(p,q)
   for(const [a,b] of [[0,0],[-.16,0],[.16,0],[-.32,0],[.32,0],[0,-.3],[0,.25]]){
    const v=direction(p.yaw+a,clamp(p.pitch+b,-1.5,1.5)),[t]=trace(o,v,pos)
    if(t<near&&blockRay(this.map,o,v,t)>=t){near=t;best=q}
   }
  }
  const result={id:p.id,gun:p.gun,o,melee:true,heavy,hit:point(o,direction(p.yaw,p.pitch),near),solid:!best&&blockRay(this.map,o,direction(p.yaw,p.pitch),reach)<reach}
  if(best){
   const behind=Math.cos(wrap(Math.atan2(best.x-p.x,p.z-best.z)-best.yaw))>.5
   result.victim=best.id;result.damage=this.hurt(p,best,heavy?(behind?212:76):(behind?106:40),'body');result.behind=behind
   if(this.credit(p,best))result.kill=true
  }
  this.event('shot',result)
 }
 think(p){
  const t=this.time,input=p.cmd
  if(t>p.think){
   p.think=t+.09+Math.random()*.07
   let target,best=50
   for(let q of this.people){
    if(p.blind>.5||!q.alive||q.team===p.team)continue
    let d=dist(p,q)
    if(d>best||smokeObstructs(p,q,this.smokes))continue
    const v={x:q.x-p.x,y:eye(q)-eye(p)-.18,z:q.z-p.z}
    if(blockRay(this.map,{x:p.x,y:eye(p),z:p.z},v,1)<1)continue
    if(d>9&&Math.abs(wrap(Math.atan2(v.x,-v.z)-p.yaw))>1.7&&q.cd<=0&&q.id!==p.target)continue
    best=d;target=q
   }
   if(target){
    if(target.id!==p.target)p.alert=t+([.75,.48,.28][this.difficulty]+Math.random()*.25)*(p.team?p.path.length?.8:.5:1)
    p.target=target.id;p.seen={x:target.x,z:target.z,t}
   }else p.target=-1
   if(!target&&!p.lob&&!p.use)this.plan(p)
   // Practice bots wander between posts until they find you.
   if(this.free&&!target&&t>(p.patrol||0)){p.goal=this.goal(p);p.patrol=t+9+Math.random()*6;p.path=[]}
   if(!this.free&&!target&&p.team===1&&this.phase==='live'&&this.until-this.time<67&&t>(p.patrol||0)){
    p.goal=pick(this.people.filter(q=>q.team===0&&q.alive))||this.map.sites[0];p.patrol=t+4;p.path=[]
   }
   if(!p.path.length&&p.goal&&dist(p,p.goal)>.4)p.path=route(this.map,p,p.goal)
   let mag=p.bag[GUNS[p.gun].slot]
   if(GUNS[p.gun].nade);
   else if(!mag.ammo&&!mag.res&&p.bag[2].ammo)this.action(p,2)
   else if(!target&&mag.ammo<6)this.reloadGun(p)
  }
  let q=this.people.find(q=>q.id===p.target&&q.alive)
  let act=this.free?null:objective(p,this,this.map)
  input.shoot=false;input.use=false;input.keys=0;input.zoom=!!q&&!!GUNS[p.gun].scope
  if(p.lob){
   const {x,z,start}=p.lob,yaw=Math.atan2(x-p.x,p.z-z)
   if(t>start+1.7||q&&!p.pin&&!p.after){p.lob=null;if(GUNS[p.gun].nade)this.action(p,p.bag[1]?1:2)}
   else{
    input.yaw+=clamp(wrap(yaw-p.yaw),-.19,.19);input.pitch=clamp(.5*Math.asin(Math.min(1,dist(p,p.lob)*.75*DROP/THROW**2))-.12,-.2,.7);input.shoot=t<start+.85
    p.yaw=input.yaw;p.pitch=input.pitch;return
   }
  }
  if(act&&(!q||p.use>0||this.until-t<7)){input.use=true;return}
  if(q){
   let yaw=Math.atan2(q.x-p.x,p.z-q.z),pitch=Math.atan2(eye(q)-eye(p)-.26,dist(q,p))
   input.yaw+=clamp(wrap(yaw-p.yaw),-.115,.115)
   input.pitch+=clamp(pitch-p.pitch,-.07,.07)
   if(t>p.alert&&Math.abs(wrap(yaw-p.yaw))<.075&&Math.sin((t+p.id)*4.6)<.65)input.shoot=GUNS[p.gun].auto||!p.cd
   if(dist(q,p)>6&&Math.sin(t*3+p.id)>.2)input.keys=(Math.sin(t*2+p.id)>0?4:8)|16
  }else{
   if(p.path[0]&&dist(p,p.path[0])<.3)p.path.shift()
   let g=p.path[0]
   if(g){
    let yaw=Math.atan2(g.x-p.x,p.z-g.z)
    input.yaw+=clamp(wrap(yaw-p.yaw),-.19,.19)
    const d=dist(p,g)||1,v=p.path.length>1?TOP:Math.min(TOP,d*5)
    p.yaw=input.yaw;this.steer(p,input,(g.x-p.x)/d*v,(g.z-p.z)/d*v)
    if(t>(p.stuckAt||0)){
     if(p.last&&dist(p,p.last)<.25)p.path=[]
     p.last={x:p.x,z:p.z};p.stuckAt=t+.65
    }
   }else{this.steer(p,input);input.yaw+=clamp(wrap((p.team?Math.PI:0)+Math.sin(t*.7+p.id)*1.1-p.yaw),-.05,.05)}
   input.pitch*=.9
  }
  p.yaw=input.yaw;p.pitch=input.pitch
 }
 // Bots throw at where they last saw someone, or into the site they are about to enter.
 plan(p){
  if(this.time<(p.nextLob||0))return
  const near=o=>o&&dist(p,o)>7&&dist(p,o)<19,site=p.team===0&&!this.bomb&&this.map.sites[this.attackSide||0]
  const fresh=p.seen&&this.time-p.seen.t<3&&near(p.seen)?p.seen:null,at=fresh||(near(site)&&Math.random()<.04?site:null)
  const kind=NADES.find(id=>p.nades[id]&&(fresh?id!=='smoke':id!=='frag'))
  if(!at||!kind||Math.random()>.3||blockRay(this.map,{x:p.x,y:eye(p),z:p.z},direction(Math.atan2(at.x-p.x,p.z-at.z),0),6)<6)return
  p.lob={x:at.x,z:at.z,start:this.time};p.nextLob=this.time+7;this.hold(p,kind)
 }
 // Bots press whichever keys take them from the way they are drifting to the way they want to go.
 steer(p,input,dx=0,dz=0){
  const ex=dx-p.vx,ez=dz-p.vz,f=ex*Math.sin(p.yaw)-ez*Math.cos(p.yaw),r=ex*Math.cos(p.yaw)+ez*Math.sin(p.yaw),least=Math.max(.7,Math.max(Math.abs(f),Math.abs(r))*.38)
  input.keys=(f>least?1:f<-least?2:0)|(r>least?8:r<-least?4:0)
 }
 // Moves a player and works out what their feet do. v is how loud: 1 is a running step.
 stride(p,q){
  const air=!p.ground,fall=p.vy,x=p.x,z=p.z;walk(p,q,this.map)
  const tread=v=>{this.event('step',{id:p.id,x:F(p.x),y:F(p.y),z:F(p.z),v});p.walked=0;p.tread=this.time}
  if(air&&p.ground&&fall<-2.5)tread(+clamp(.8-fall*.12,1,1.8).toFixed(2))
  else if(!air&&!p.ground&&p.vy>0){if(this.time-(p.tread??-1)>.12)tread(1.1)}
  else if(p.ground&&!p.duck&&Math.hypot(p.vx,p.vz)>QUIET){p.walked+=Math.hypot(p.x-x,p.z-z);if(p.walked>2.05)tread(1)}
 }
 update(p){
  p.cd=Math.max(0,p.cd-STEP);p.blind=Math.max(0,p.blind-STEP);recover(p)
  const grounded=p.ground
  if(p.reload){
    p.reload=Math.max(0,p.reload-STEP)
    if(!p.reload){
     let g=GUNS[p.gun],w=p.bag[g.slot],amount=Math.min(g.shells?1:g.ammo-w.ammo,w.res)
     w.ammo+=amount;w.res-=amount
     if(g.shells)this.reloadGun(p)
    }
  }
  const live=this.phase==='live'||this.phase==='armed',over=this.phase==='over'
  let x=p.x,z=p.z,tap=false
  if(p.bot&&live){
    if(this.free&&!this.free.attack)Object.assign(p.cmd,{keys:0,shoot:false,use:false,zoom:false});else this.think(p)
    this.stride(p,p.cmd)
  }else if(!p.bot){
    // Catches up after a lag spike. Anything less than the queue's length would leave a lasting delay.
    p.bank=Math.min(13,p.bank+1)
    while(p.q.length&&p.bank>=1){
     let input=p.q.shift();p.bank--;p.seq=input.seq
     p.yaw=input.yaw;p.pitch=input.pitch
     if(live||over)this.stride(p,input)
     if(over&&input.use&&!p.cmd.use)this.take(p)
     if(input.shoot&&!p.cmd.shoot)tap=true
     p.cmd=input
    }
    if(this.time-(p.lastInput||0)>.25){p.cmd.shoot=p.cmd.use=false}
  }
  p.history.push({t:this.time,x:p.x,y:p.y,z:p.z,duck:p.duck});if(p.history.length>17)p.history.shift()
  if(!live)return
  p.zoom=p.cmd.zoom&&!p.reload&&canZoom(p.gun)
  let moved=Math.hypot(p.x-x,p.z-z)
  if(!grounded&&p.ground)p.landing=.048
  else p.landing=Math.max(0,p.landing-STEP*.24)
  // Below about a third of your running speed you shoot as if standing still, so stopping with the opposite key pays off.
  p.motion=clamp((Math.hypot(p.vx,p.vz)/(TOP*pace(p.gun))-.34)/.61,0,1)
  let act=objective(p,this,this.map)
  if(p.cmd.use&&act&&moved<.004&&!p.reload){
    p.use+=STEP
    if(p.use>=act.time){
     if(this.phase==='live'){
       this.phase='armed';this.until=this.time+35;this.bomb={x:p.x,y:p.y,z:p.z,site:siteAt(p,this.map).id}
       p.cash=Math.min(12000,p.cash+300)
       for(let q of this.people){q.use=0;if(q.bot){q.goal=this.goal(q);q.path=[]}}
       this.event('plant',{...this.bomb})
     }else this.finish(1,'Charge defused')
    }
  }else{
   p.use=0
   const g=GUNS[p.gun],shells=g.shells&&p.reload&&p.bag[g.slot].ammo
   if(g.nade)this.cook(p,tap)
   else if(g.empty);
   else if(g.melee&&p.cmd.zoom&&!p.cd)this.shot(p,true)
   else if((p.cmd.shoot||tap)&&(!p.held||g.auto||g.melee||tap)&&!p.cd&&(!p.reload||shells))this.shot(p)
  }
  p.held=p.cmd.shoot
  if(this.free?.ammo&&!p.bot&&p.bag[GUNS[p.gun].slot])p.bag[GUNS[p.gun].slot].res=GUNS[p.gun].res
 }
 tick(){
  if(this.phase==='idle')return
  this.time+=STEP
  // Nothing can move or be hurt during the live event. When it is over the server sends everyone back to the menu.
  if(this.phase==='event'){if(this.time>=this.until)this.ended=true;return}
  if(this.phase==='over'){this.fly();this.smokes=this.smokes.filter(s=>s.end>this.time);for(const p of this.people)if(p.alive)this.update(p);if(this.time>=this.until)this.start();return}
  if(this.phase==='buy'&&this.time>=this.until){this.phase='live';for(const p of this.people)p.bought=[];this.until=this.time+100;this.event('go')}
  this.smokes=this.smokes.filter(s=>s.end>this.time)
  for(let p of this.people)if(p.alive&&this.phase!=='over')this.update(p)
  if(this.free)for(const p of this.people){
   if(p.alive)p.down=0
   else if((p.down=(p.down||0)+STEP)>(p.bot?3:1.6)){this.spawn(p);p.down=0;this.event('back',{id:p.id})}
  }
  if(this.phase==='live'||this.phase==='armed')this.fly()
  if(this.phase==='armed'&&this.time>=this.until){this.event('blast',this.bomb);this.finish(0,'Charge detonated')}
  else if(this.phase==='live'&&this.time>=this.until)this.finish(1,'Time expired')
  else if(!this.free&&(this.phase==='armed'||this.phase==='live')){
   if(!this.people.some(p=>p.alive&&p.team===1))this.finish(0,'Wardens eliminated')
   else if(this.phase!=='armed'&&!this.people.some(p=>p.alive&&p.team===0))this.finish(1,'Raiders eliminated')
  }
 }
 snapshot(){
  let r={t:F(this.time),map:this.mapId,air:this.air,phase:this.phase,left:F(Math.max(0,Math.min(999,this.until-this.time))),free:this.free,score:this.score,number:this.number,bomb:this.bomb,smokes:this.smokes.map(s=>({...s,end:F(s.end)})),nades:this.nades.map(({n,kind,x,y,z})=>({n,kind,x:F(x),y:F(y),z:F(z)})),winner:this.winner,reason:this.reason}
  const players=this.people.map(p=>({id:p.id,name:p.name,team:p.team,bot:p.bot,alive:p.alive,hp:p.hp,armor:p.armor,helmet:p.helmet,gun:p.gun,skin:finish(p,p.gun),gloves:p.skins.hands||'',bag:p.bag,nades:p.nades,back:p.bot?[]:[...new Set(p.bought.map(b=>b.id))].filter(id=>this.returnable(p,id)),pin:F(p.pin),low:p.low,blind:F(p.blind),
   cash:p.cash,k:p.k,d:p.d,x:F(p.x),y:F(p.y),z:F(p.z),vy:F(p.vy),ground:p.ground,duck:p.duck,jumped:p.jumped,
   yaw:F(p.yaw),pitch:F(p.pitch),rx:F(p.rx),ry:F(p.ry),cone:F(cone(p)),zoom:p.zoom,reload:F(p.reload),use:F(p.use),seq:p.seq||0,ping:p.ping||0,vx:p.bot?0:F(p.vx),vz:p.bot?0:F(p.vz)}))
  return {type:'state',r,players,events:this.events.splice(0)}
 }
}

