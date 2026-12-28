import {STEP,STAIR,walk,clamp,siteAt,eye,dist,clear,direction,blockRay,point,GUNS,newGun,objective,launch,glide,spent,loot,pierce,THROW,DROP,TOP} from './public/sim.mjs'
import {MAPS,mapIds} from './public/maps.mjs'
import {climate,validAir,EVENT} from './public/climate.mjs'
import {DEFAULTS,EXTRAS,NADES,FULL,carried,canZoom,inLoadout,pace} from './public/weapons.mjs'
import {kick,recover,resetAim} from './public/recoil.mjs'
import {chart,follow} from './public/paths.mjs'
import {Cloud,SMOKE,flames,burning,FIRE} from './public/clouds.mjs'
import {randomKit} from './public/skins.mjs'
import {SORTIES,RUN,impacts,inLine,line,sortie,mission,flightAllowed} from './public/sorties.mjs'
const pick=a=>a[Math.floor(Math.random()*a.length)]
const names=['Flint','Cipher','Rook','Pulse','Sable','Lynx','Ghost','Vega','Orbit','Talon']
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a=1)=>(Math.random()*2-1)*a,F=v=>Math.round(v*1000)/1000+0
const blank=()=>({keys:0,yaw:0,pitch:0,shoot:false,use:false,zoom:false})
// Bot routes for each map. Player maps are charted ahead of time by atlas.mjs, so nothing waits for them.
const nav={}
export const learn=(id,chart)=>{nav[id]=chart},forget=id=>{delete nav[id]}
for(const map of Object.values(MAPS))nav[map.id]=chart(map)
export const route=(map,p,g)=>follow(map,nav[map.id]??=chart(map),p,g)
function trace(o,v,p){
 let top=eye(p),x=p.x-o.x,z=p.z-o.z,along=v.x*x+v.z*z,h=top-o.y
 let d=along+h*v.y,disc=.223**2-(x*x+z*z+h*h-d*d)
 if(d>0&&disc>=0)return [d-Math.sqrt(disc),'head']
 let q=v.x*v.x+v.z*v.z
 disc=along*along-q*(x*x+z*z-.335**2)
 if(disc<0)return []
 let y1=(p.y-o.y)/(v.y||1e-10),y2=(top-.13-o.y)/(v.y||1e-10)
 let t=Math.max(0,(along-Math.sqrt(disc))/q,Math.min(y1,y2))
 if(t<=Math.min((along+Math.sqrt(disc))/q,Math.max(y1,y2))){
  const at=(o.y+t*v.y-p.y)/(top-p.y);return [t,at<.38?'leg':at<.6?'belly':'body']
 }
 return []
}
// Seconds to pull the pin, and blast radius.
const PIN=.42,BLAST=8
// The charge: damage at its centre, and how quickly that fades with distance in meters. Bare, 14 m kills. In armor, 11 m does.
const BOMB={power:500,reach:8}
// Seconds between visits from the jets at the Stadium: the shortest and longest wait.
const LULL=[14,32]
// Moving slower than this is silent. A walk with a knife in hand is just under it.
const QUIET=3.85
// Practice options, all on or off. Turning attack off leaves the bots standing where they are.
export const PRACTICE={bots:true,attack:true,ammo:true,path:true,damage:true}
const none=()=>Object.fromEntries(NADES.map(id=>[id,0]))
// Money, as in CS2. The first round is fought with pistols. Losing pays more each time in a row, up to five.
const PURSE=800,CAP=16000,WIN=3250,CHARGE=3500,LOSS=n=>1400+500*Math.min(4,n),PLANTED=800,DEED=300,LATE=3500
// Seconds until the charge goes off.
const TIMER=40
function cone(p){
 const g=GUNS[p.gun],run=g.run*p.motion
 // A sniper scope takes a moment to settle.
 const base=(g.spread+p.spread)*(p.zoom?.68:1)*(p.duck?.72:1)
 return base+run+(p.ground?p.landing:.15)+(g.scope==='sniper'?.09*(1-(p.settled||0)):0)
}
// An empty finish is the original bare gun, even if its new owner has a skin.
const finish=(p,id)=>p.bag[GUNS[id].slot]?.skin??p.skins[id]??''
// Snapshots also serve as the next delta's baseline. Guns and their ammo change in place.
function equipment(bag){
 const copy={}
 for(const slot in bag)copy[slot]={...bag[slot]}
 return copy
}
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
  this.time=0;this.people=[];this.events=[];this.score=[0,0];this.number=0;this.phase='idle';this.until=0;this.bomb=null;this.smokes=[];this.fires=[];this.drops=[];this.nades=[];this.jets=null;this.lull=null;this.thrown=0;this.streak=[1,1];this.winner=-1;this.reason='';this.ended=false
 }
 get humans(){return this.people.filter(p=>!p.bot)}
 info(){return {map:this.mapId,name:this.map.name,mix:this.mix,size:this.size,fill:this.fill,difficulty:this.difficulty,counts:[0,1].map(t=>this.humans.filter(p=>p.team===t).length),score:this.score,phase:this.phase}}
 event(kind,data={}){this.events.push({kind,...data})}
 create(team,i,bot=true){
  const id=team*5+i
  let p={team,id,bot,name:names[id],k:0,d:0,a:0,kit:false,cash:PURSE,armor:0,nades:none(),helmet:false,bag:{},alive:false,skins:randomKit(),loadout:DEFAULTS,bought:[]}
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
    p=this.create(t,i,false);if(this.number>1)p.cash=LATE;this.spawn(p)
    if(['live','armed'].includes(this.phase))p.alive=false
  }
  if(this.free)this.host=p.team
  p.bot=false;p.name=name;p.skins=skins;p.loadout=loadout;p.last=null;p.played=p.alive;p.k=0;p.d=0;p.a=0;p.use=0;p.held=false;p.cmd={...blank(),yaw:p.yaw,pitch:p.pitch};p.q=[];p.seq=0;p.ping=0;p.bank=1;p.history=[]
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
     this.number=0;this.score=[0,0];this.streak=[1,1]
     for(let q of this.people){q.cash=PURSE;q.k=q.d=q.a=0;q.alive=false}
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
  if(!p.alive&&!this.free||!p.bag[2]){p.bag={2:newGun(p.loadout[p.team].pistol[0]),3:newGun('knife'),6:newGun('hands')};p.armor=0;p.helmet=p.kit=false;p.nades=none()}
  delete p.bag[5]
  for(const w of Object.values(p.bag))Object.assign(w,newGun(w.id))
  const yaw=p.team?Math.PI:0
  Object.assign(p,{x:[0,-3,3,-6,6][i],z:(p.team?-1:1)*(this.map.D-4.4+i%2*1.6),y:0,vy:0,ground:true,duck:false,jumped:false,yaw,pitch:0,hp:100,alive:true,gun:(p.bag[1]||p.bag[2]).id,cd:0,reload:0,spread:0,use:0,held:false,walked:0,cmd:{...blank(),yaw},q:[],bank:1,history:[],path:[],think:0,patrol:0,target:-1,alert:0,zoom:false,goal:null,pin:0,low:0,after:0,blind:0,vx:0,vz:0,seen:null,lob:null,sit:0,slow:1,jolt:0,settled:0,wounds:{},dazed:null,heat:0,singe:0,charge:0})
  if(this.free)p.cash=CAP
  if(p.bot){this.stock(p);p.goal=this.goal(p)}
 }
 // Bots shop as a team: everything they can afford, whatever is left, or almost nothing so the next round is better.
 stock(p){
  const mode=this.mood?.[p.team]||'full',kit=p.loadout[p.team],spare=mode==='save'?Math.max(0,p.cash-2400):p.cash
  let left=spare;const pay=n=>left>=n&&(left-=n,p.cash-=n,true),fits=(list,keep=0)=>list.filter(id=>GUNS[id].price<=left-keep)
  if(!p.bag[1]&&mode!=='save'){
   const id=Math.random()<.12&&left>=GUNS.awp.price+650?'awp':pick(fits(kit.rifle.filter(id=>GUNS[id].type==='Rifle'),650))||pick(fits(kit.mid,650))||pick(fits(kit.mid))
   if(id){pay(GUNS[id].price);p.bag[1]=newGun(id);p.gun=id}
  }
  if(!p.bag[1]&&mode==='save'&&Math.random()<.4){const id=pick(fits(kit.pistol.slice(1)));if(id){pay(GUNS[id].price);p.bag[2]=newGun(id);p.gun=id}}
  if(p.armor<40){if(pay(1000)){p.armor=100;p.helmet=true}else if(pay(650))p.armor=100}
  if(p.team===1&&!p.kit&&Math.random()<.6&&pay(EXTRAS.kit.price))p.kit=true
  for(const [id,chance] of [['frag',.35],['flash',.35],['smoke',.25],[p.team?'incendiary':'molotov',.3]])if(!p.nades[id]&&carried(p)<FULL&&Math.random()<chance&&pay(GUNS[id].price))p.nades[id]=1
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
    this.score=[0,0];this.number=0;this.streak=[1,1]
    if(this.mix)this.mapId=mapIds[(mapIds.indexOf(this.mapId)+1)%mapIds.length]
    this.air=climate(this.mapId,this.air)
    for(let p of this.people){p.k=p.d=p.a=0;p.cash=PURSE;p.alive=false}
  }
  this.phase=!this.fill&&!this.info().counts.every(Boolean)?'wait':'buy'
  if(this.phase==='buy')this.number++
  this.attackSide=pick([0,1]);this.until=this.time+12;this.bomb=null;this.smokes=[];this.fires=[];this.drops=[];this.nades=[];this.jets=null;this.lull=null;this.winner=-1;this.reason=''
  this.mood=[0,1].map(t=>{
   const side=this.people.filter(p=>p.team===t),cash=side.reduce((n,p)=>n+p.cash+(p.alive&&p.bag[1]?2700:0),0)/(side.length||1)
   return this.number===1||cash>=3500||this.score[1-t]===4||Math.random()<.25?'full':'save'
  })
  for(const p of this.people){this.spawn(p);p.played=true}
  this.event('round')
 }
 finish(team,reason,charge=false){
  // Practice never ends. A charge that went off or was defused just clears the site.
  if(this.free){this.bomb=null;this.phase='live';this.until=Infinity;this.event('notice',{text:reason});return}
  this.score[team]++;this.phase='over';this.reason=reason;this.winner=team
  this.until=this.time+(this.score[team]===5?8:7)
  // The living can walk around and take weapons until the next round. Nobody can shoot.
  for(let p of this.people){p.use=p.pin=0;p.zoom=false}
  // Raiders who sit out the clock without planting get nothing.
  const pay=[0,1].map(t=>t===team?charge?CHARGE:WIN:LOSS(this.streak[t])+(t===0&&this.bomb?PLANTED:0)),late=reason==='Time expired'
  for(let p of this.people)p.cash=Math.min(CAP,p.cash+(late&&p.team===0&&p.alive?0:pay[p.team]))
  this.streak[team]=Math.max(0,this.streak[team]-1);this.streak[1-team]=Math.min(4,this.streak[1-team]+1)
  this.event('end',{team,reason,pay})
  // Everyone who spawned this round is rewarded, dead or alive.
  if(this.reward)for(let p of this.humans)if(p.played)this.reward(p,{won:p.team===team,match:this.score[team]===5,map:this.mapId})
 }
 // Host tools. The server checks who is asking. The sky must suit the map, and the live event only runs on its own map.
 weather(air){if(!validAir(this.mapId,air))return false;this.air={time:air.time,weather:air.weather};return true}
 finale(){
  if(this.mapId!==EVENT.map||['idle','event'].includes(this.phase))return false
  this.phase='event';this.until=this.time+EVENT.time;this.bomb=null;this.nades=[];this.smokes=[];this.fires=[];this.drops=[];this.winner=-1
  for(const p of this.people){Object.assign(p,{use:0,pin:0,reload:0,zoom:false,blind:0,cmd:{...blank(),yaw:p.yaw,pitch:p.pitch},q:[]});resetAim(p)}
  this.event('finale');return true
 }
 // Buying and dropping weapons are allowed at the same times.
 get shopping(){return this.phase==='buy'||!!this.free&&this.phase!=='event'}
 buy(p,id){
  if(!this.shopping||!p.alive)return
  if(this.free)p.cash=CAP
  const had={armor:p.armor,helmet:p.helmet},note=(cost,old)=>{p.bought.push({id,cost,had:old});if(p.bought.length>24)p.bought.shift()},pay=n=>p.cash>=n&&(p.cash-=n,note(n,had),true)
  if(id==='armor'&&p.armor<100&&pay(EXTRAS.armor.price))p.armor=100
  // Only the helmet is charged when the vest is already full.
  if(id==='helmet'&&!p.helmet&&pay(EXTRAS.helmet.price-(p.armor===100?EXTRAS.armor.price:0))){p.armor=100;p.helmet=true}
  if(id==='kit'&&p.team===1&&!p.kit&&pay(EXTRAS.kit.price))p.kit=true
  if(NADES.includes(id)&&(GUNS[id].team??p.team)===p.team&&p.nades[id]<GUNS[id].max&&carried(p)<FULL&&pay(GUNS[id].price))p.nades[id]++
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
  if(id==='kit')return p.kit?b:null
  if(NADES.includes(id))return p.nades[id]&&!p.pin?b:null
  return p.bag[GUNS[id].slot]?.id===id&&p.bag[GUNS[id].slot].ammo===GUNS[id].ammo?b:null
 }
 // Undoes the last purchase of an item and brings back what it replaced.
 refund(p,id){
  const b=this.returnable(p,id);if(!b)return false
  p.bought.splice(p.bought.lastIndexOf(b),1);p.cash=Math.min(CAP,p.cash+b.cost)
  if(id==='armor'||id==='helmet'){p.armor=b.had.armor;p.helmet=b.had.helmet;return true}
  if(id==='kit'){p.kit=false;return true}
  if(NADES.includes(id))p.nades[id]--
  else{const s=GUNS[id].slot;if(b.had)p.bag[s]=b.had;else delete p.bag[s]}
  if(p.gun===id&&!(NADES.includes(id)&&p.nades[id])){delete p.bag[5];p.gun=(!NADES.includes(id)&&b.had||p.bag[1]||p.bag[2]||p.bag[3]).id;p.reload=0;p.zoom=false;resetAim(p)}
  else if(p.bag[5]&&p.gun===id)p.bag[5].ammo=p.nades[id]
  return true
 }
 // Puts something on the ground, or tosses it ahead. Where it comes to rest is worked out at once, so it is only sent once.
 place(p,item,push=0){
  const v=direction(p.yaw,.35),n={x:p.x,y:p.y+(push?eye(p)-p.y-.3:.7),z:p.z,vx:v.x*push+p.vx*.5,vy:push*.45,vz:v.z*push+p.vz*.5,fuse:9}
  if(!push){n.vx+=rnd(1.4);n.vz+=rnd(1.4)}
  const from={ox:F(n.x),oy:F(n.y),oz:F(n.z)};for(let i=0;i<180&&!n.still;i++)glide(n,this.map)
  this.drops.push({n:++this.thrown,...item,x:F(n.x),y:F(n.y-.07),z:F(n.z),...from,yaw:F(p.yaw+rnd(1)),t:F(this.time),by:p.id});if(this.drops.length>40)this.drops.shift()
 }
 // Lets go of what is in hand: a gun, or one grenade.
 discard(p){
  const g=GUNS[p.gun],w=p.bag[g.slot];if(!w||p.pin||p.after||!(g.slot<3||g.nade&&p.nades[p.gun]))return
  if(g.nade){p.nades[p.gun]--;this.place(p,{id:p.gun},5.5);delete p.bag[5]}
  else{this.place(p,{id:w.id,ammo:w.ammo,res:w.res,skin:finish(p,w.id)},5.5);delete p.bag[g.slot]}
  // What you gave away can't be refunded.
  p.bought=p.bought.filter(b=>b.id!==g.id)
  this.event('drop',{id:p.id,x:F(p.x),z:F(p.z)});this.wield(p,(p.bag[1]||p.bag[2]||p.bag[3]).id)
 }
 wield(p,id){p.gun=id;p.reload=p.pin=p.after=0;p.cd=GUNS[id].draw;p.zoom=false;p.settled=0;delete p.bag[5];resetAim(p)}
 // Swaps your weapon for the nearest one on the ground.
 take(p){
  const o=p.alive&&this.phase!=='event'&&loot(p,this.drops);if(!o)return false
  const s=GUNS[o.id].slot,mine=p.bag[s];this.drops.splice(this.drops.indexOf(o),1)
  if(mine){this.place(p,{id:mine.id,ammo:mine.ammo,res:mine.res,skin:finish(p,mine.id)});p.bought=p.bought.filter(b=>b.id!==mine.id)}
  this.equip(p,o);return true
 }
 equip(p,o){
  p.bag[GUNS[o.id].slot]={id:o.id,ammo:o.ammo,res:o.res,skin:o.skin};this.wield(p,o.id);this.event('take',{id:p.id,gun:o.id,x:F(p.x),z:F(p.z)})
 }
 // Walking over something picks it up if you have room for it.
 gather(p){
  for(const o of this.drops){
   if(Math.abs(o.x-p.x)>1.05||Math.abs(o.z-p.z)>1.05||Math.abs(o.y-p.y)>1.2||this.time-o.t<(o.by===p.id?1.6:.4))continue
   const g=GUNS[o.id]
   if(o.id==='kit'){if(p.team!==1||p.kit)continue;p.kit=true}
   else if(g.nade){if(p.nades[o.id]>=g.max||carried(p)>=FULL)continue;p.nades[o.id]++}
   else if(p.bag[g.slot])continue
   else if(g.slot===1&&!p.pin&&!p.use){this.equip(p,o);this.drops.splice(this.drops.indexOf(o),1);return}
   else p.bag[g.slot]={id:o.id,ammo:o.ammo,res:o.res,skin:o.skin}
   this.drops.splice(this.drops.indexOf(o),1);this.event('take',{id:p.id,gun:o.id,x:F(p.x),z:F(p.z)});return
  }
 }
 // Someone dies. Their best gun, one grenade and their kit stay on the ground.
 fall(q){
  q.alive=false;q.d++;q.use=q.pin=0;q.zoom=false
  const s=[1,2].find(s=>q.bag[s]),w=q.bag[s]
  if(w){this.place(q,{id:w.id,ammo:w.ammo,res:w.res,skin:finish(q,w.id)});delete q.bag[s]}
  const extra=NADES.find(id=>q.nades[id]);if(extra){q.nades[extra]--;this.place(q,{id:extra})}
  if(q.kit){q.kit=false;this.place(q,{id:'kit'})}
  delete q.bag[5];q.gun='hands'
 }
 action(p,what){
  if(!p.alive||this.phase==='event')return
  if(what==='drop'){if(this.shopping)this.discard(p);return}
  // 9 puts everything away.
  if(what===9)what=6;else if(what===6)what='frag'
  if([1,2,3,4,6].includes(what)){
    if(p.bag[what]&&p.gun!==p.bag[what].id)this.wield(p,p.bag[what].id)
  }
  // 5 steps through your grenades. 6, 7, 8 and 0 pick one directly.
  if(what===5){
   const have=NADES.filter(id=>p.nades[id]);if(have.length)this.hold(p,have[(have.indexOf(p.gun)+1)%have.length])
  }
  const kind={frag:'frag',7:'flash',8:'smoke',0:p.nades.molotov?'molotov':'incendiary'}[what];if(kind&&p.nades[kind])this.hold(p,kind)
  if(what==='reload')this.reloadGun(p)
 }
 hold(p,id){
  if(p.gun===id&&p.bag[5]?.ammo)return
  p.gun=id;p.bag[5]={id,ammo:p.nades[id],res:0};p.reload=0;p.cd=.35;p.pin=p.after=0;p.zoom=false;resetAim(p)
 }
 // Pressing fire pulls the pin and letting go throws. The other button throws underhand, and both together land between.
 cook(p,tap){
  if(p.after){
   p.after=Math.max(0,p.after-STEP);if(p.after)return
   if(p.nades[p.gun])this.hold(p,p.gun);else this.action(p,p.bag[1]?1:p.bag[2]?2:3)
   return
  }
  const press=p.cmd.shoot||p.cmd.zoom||tap
  if(!p.pin){if(press&&!p.cd&&p.bag[5]?.ammo){p.pin=STEP;p.low=p.cmd.zoom?p.cmd.shoot||tap?.5:1:0;p.press=0}return}
  p.pin=Math.min(9,p.pin+STEP)
  // Letting go of one button a moment before the other still counts as both.
  if(press){const now=p.cmd.zoom?p.cmd.shoot?.5:1:0;if(now===.5||now===p.low)p.press=this.time;if(now===.5||this.time-(p.press||0)>.12)p.low=now}
  else if(p.pin>=PIN)this.toss(p)
 }
 toss(p){
  const kind=p.gun
  if(!this.free?.ammo||p.bot)p.nades[kind]--
  p.bag[5].ammo=0;p.pin=0;p.after=.55
  this.nades.push({n:++this.thrown,by:p,...launch(p,this.map,kind)})
  this.event('toss',{id:p.id,gun:kind,low:!!p.low,x:p.x,z:p.z})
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
  const at={x:F(n.x),y:F(n.y),z:F(n.z)},gun=GUNS[n.kind]
  if(n.kind==='smoke'){
   const s={...at,y:F(Math.max(0,n.y-.07)),n:++this.thrown,end:this.time+SMOKE};s.cloud=new Cloud(this.map,s);this.smokes.push(s);this.event('fog',at)
   const out=this.fires.filter(f=>f.cells.filter(c=>s.cloud.find(c.x,c.y+.3,c.z)).length>f.cells.length*.3)
   if(out.length){this.fires=this.fires.filter(f=>!out.includes(f));this.event('douse',at)}
   return
  }
  if(gun.fire){
   // A bottle that never reached the ground burns out in the air. Smoke puts fire out.
   if(!n.landed&&n.landed!==undefined||this.smokes.some(s=>s.cloud.inside({x:n.x,y:n.y+.3,z:n.z},this.time))){this.event('douse',at);return}
   const y=F(Math.max(0,n.y-.07)),cells=flames(this.map,{...at,y},n.kind)
   this.fires.push({n:++this.thrown,kind:n.kind,...at,y,start:this.time,end:this.time+FIRE[n.kind][0],by:n.by,cells});this.event('ignite',at);return
  }
  this.event(n.kind==='frag'?'boom':'pop',at)
  if(n.kind==='frag')for(const s of this.smokes)s.cloud.blow({x:n.x,y:n.y+.4,z:n.z},this.time)
  if(this.phase!=='live'&&this.phase!=='armed')return
  const o={x:n.x,y:n.y+.2,z:n.z},seen=(q,y)=>blockRay(this.map,o,{x:q.x-o.x,y:y-o.y,z:q.z-o.z},1)>=1
  for(const q of this.people){
   if(!q.alive)continue
   const d=Math.hypot(q.x-o.x,q.y+.9-o.y,q.z-o.z)
   if(n.kind==='frag'){
    if(d>BLAST||q.team===n.by.team&&q!==n.by||!seen(q,q.y+.9)&&!seen(q,eye(q)))continue
    this.sear(n.by,q,GUNS.frag.damage*(1-d/BLAST),GUNS.frag)
   }else{
    if(d>32||!seen(q,eye(q)))continue
    // Looking at it is far worse than having it behind you.
    const v=direction(q.yaw,q.pitch),e=Math.max(.1,Math.hypot(o.x-q.x,o.y-eye(q),o.z-q.z)),facing=((o.x-q.x)*v.x+(o.y-eye(q))*v.y+(o.z-q.z)*v.z)/e
    const was=q.blind;q.blind=Math.max(q.blind,3.4*(1-Math.max(0,d-5)/36)*(facing>.55?1:facing>-.1?.55:.18))
    if(q.blind>was&&q.blind>.8)q.dazed={by:n.by.id,until:this.time+q.blind}
   }
  }
 }
 // Damage follows a bell curve as in CS2, and goes through walls: deadly close by, a scratch far away. Armor halves it.
 shatter(at){
  for(const s of this.smokes)s.cloud.blow({x:at.x,y:(at.y||0)+.4,z:at.z},this.time)
  for(const q of this.people){
   if(!q.alive||this.free&&!this.free.damage&&!q.bot)continue
   const d=dist(q,at),force=BOMB.power*Math.exp(-d*d/(2*BOMB.reach**2)),harm=Math.round(force*(q.armor>0?.5:1));if(harm<1)continue
   if(q.armor>0){q.armor=Math.max(0,Math.round(q.armor-force*.25));if(!q.armor)q.helmet=false}
   q.hp=Math.max(0,q.hp-harm);q.slow=Math.min(q.slow??1,.5);if(!q.hp)this.fall(q)
   this.event('hit',{id:-1,gun:'frag',victim:q.id,damage:0,...(q.hp?{}:{kill:true,charge:true})})
  }
 }
 // Don't replace a flight in progress, especially one that has warned of incoming fire.
 callJets(act){
  if(this.map.theme!=='stadium'||this.jets||!flightAllowed(act,this.phase,this.until-this.time))return false
  this.scramble(mission(act));return true
 }
 // Jets over the Stadium. One visit at a time, and nothing flies when no round is on.
 patrol(){
  if(this.map.theme!=='stadium')return
  const e=this.jets
  // The first round of a match opens with a formation overhead.
  if(this.phase==='buy'){if(!e&&this.number===1&&this.until-this.time<10.5){this.scramble({...sortie(Math.random,true),act:'show'});this.lull=this.until+8+Math.random()*10}else if(e&&this.time-e.at>SORTIES[e.act].time)this.jets=null;return}
  if(!e){if(this.time>=(this.lull??=this.time+5+Math.random()*12))this.scramble();return}
  const t=this.time-e.at
  if(e.act==='guns'&&t>=RUN.first)while(e.hits.length&&e.hits[0].t<=t)this.strafe(e.hits.shift())
  if(t>SORTIES[e.act].time){this.jets=null;this.lull=this.time+LULL[0]+Math.random()*(LULL[1]-LULL[0])}
 }
 // A gun run needs time to be seen coming and to finish before the round does.
 scramble(o=sortie(Math.random,!this.free&&this.until-this.time<14)){
  this.jets={...o,at:F(this.time)};this.event('jets',{...this.jets});if(o.act==='guns')this.jets.hits=impacts(this.jets,this.map)
 }
 // One cannon round landing. Nobody gets the kill, as with the charge.
 strafe(h){
  if(this.phase!=='live'&&this.phase!=='armed')return
  for(const q of this.people){
   if(!q.alive||this.free&&!this.free.damage&&!q.bot)continue
   const d=Math.hypot(q.x-h.x,q.z-h.z,Math.max(0,h.y-q.y-1.7));if(d>RUN.near||!h.open&&h.y>q.y+2)continue
   const force=RUN.harm*(1-.5*d/RUN.near),harm=Math.round(force*(q.armor>0?.62:1));if(q.armor>0){q.armor=Math.max(0,Math.round(q.armor-force*.2));if(!q.armor)q.helmet=false}
   q.hp=Math.max(0,q.hp-harm);q.slow=Math.min(q.slow??1,.6);if(!q.hp)this.fall(q)
   this.event('hit',{id:-1,gun:'frag',victim:q.id,damage:0,...(q.hp?{}:{kill:true,charge:true,jet:true})})
  }
 }
 // Harm from a grenade, which can also be your own.
 sear(by,q,amount,gun){
  const damage=this.hurt(by,q,amount,gun.fire?'leg':'body',gun);let kill=false
  if(!damage)return
  if(q===by){if(!q.hp){this.fall(q);kill=true}}else kill=this.credit(by,q,gun)
  this.event('hit',{id:by.id,gun:gun.id,victim:q.id,damage,...(kill?{kill}:{})})
 }
 // Fire bites five times a second, harder the longer you stand in it.
 burn(){
  this.fires=this.fires.filter(f=>f.end>this.time)
  if(this.phase!=='live'&&this.phase!=='armed')return
  for(const q of this.people){
   if(!q.alive)continue
   const f=this.fires.find(f=>(q===f.by||q.team!==f.by.team)&&burning(f.cells,q,this.time-f.start))
   if(!f){if((q.singe-=STEP)<-.6)q.heat=0;q.singe=Math.max(q.singe,-1);continue}
   if((q.singe-=STEP)>0)continue
   q.singe=.2;q.heat=Math.min(8,q.heat+2);this.sear(f.by,q,q.heat,GUNS[f.kind])
  }
 }
 // Whether smoke hides one point from another.
 hidden(a,b){return this.smokes.some(s=>s.cloud.blocks(a,b,this.time))}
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
  // Hits slow you down, and shake your aim if nothing covers you there.
  if(!g.fire)q.slow=Math.min(q.slow??1,g.nade?.55:g.tag)
  if(!g.fire&&!g.nade&&!g.melee)q.jolt=Math.min(.09,(q.jolt||0)+(shield?.0035:part==='head'?.05:part==='leg'?.008:.02))
  if(!q.armor)q.helmet=false
  q.hp-=damage;if(q!==p){q.wounds??={};q.wounds[p.id]=(q.wounds[p.id]||0)+damage}
  return damage
 }
 // Finishes a hit: marks the kill and pays for it.
 credit(p,q,g=GUNS[p.gun]){
  if(q.hp>0)return false
  // Assists go to whoever did much of the damage, or blinded the victim.
  for(const o of this.people)if(o!==p&&o.team===p.team&&((q.wounds?.[o.id]||0)>40||q.dazed?.by===o.id&&q.dazed.until>this.time))o.a++
  this.fall(q);p.k++;p.cash=Math.min(CAP,p.cash+g.award)
  // Wardens share a little for every Raider who falls.
  if(!this.free&&p.team===1)for(const o of this.people)if(o.team===1)o.cash=Math.min(CAP,o.cash+50)
  return true
 }
 // Where q was on p's screen. Each input says which moment it was aimed at, up to a quarter second ago.
 past(p,q,view=p.cmd.view){
  if(p.bot||typeof view!=='number'||!q.history.length)return q
  const t=clamp(view,this.time-.25,this.time);let best=q.history[0]
  for(const h of q.history)if(Math.abs(h.t-t)<Math.abs(best.t-t))best=h
  return best
 }
 // at is where the mouse was at the moment of the click, which can fall between two inputs.
 shot(p,heavy=false,at=null){
  let gun=GUNS[p.gun],mag=p.bag[gun.slot]
  if(gun.melee){this.slash(p,heavy);return}
  if(!mag.ammo){this.reloadGun(p);return}
  mag.ammo--;p.cd=gun.delay;p.reload=0
  const o={x:p.x,y:eye(p),z:p.z},reach=gun.range||95,wide=cone(p),stray=(p.bot?[.085,.055,.029][this.difficulty]*(p.team?1.01:1):0)
  const hits=[],marks=[],holes=[],foes=this.people.filter(q=>q!==p&&q.alive&&q.team!==p.team).map(q=>[q,this.past(p,q,at?.view??p.cmd.view)])
  // Most shots land nearer the middle. Pellets and bots spread evenly.
  const aim=(radius,yaw,pitch,even)=>{
   const angle=Math.random()*Math.PI*2;radius*=even?Math.sqrt(Math.random()):Math.random()
   return [yaw+Math.cos(angle)*radius,clamp(pitch+Math.sin(angle)*radius,-1.54,1.54)]
  }
  const [yaw,pitch]=aim(stray,...aim(wide,(at?.yaw??p.yaw)+p.rx,(at?.pitch??p.pitch)+p.ry+(p.jolt||0)),true)
  kick(p)
  for(let i=0;i<(gun.pellets||1);i++){
   const v=direction(...(gun.pellets?aim(gun.cone,yaw,pitch,true):[yaw,pitch]))
   const {end,through}=pierce(this.map,o,v,v.y<0?Math.min(reach,-o.y/v.y):reach,gun.power);let d=end,victim=null,part
   for(const [q,pos] of foes){
    if(!q.hp)continue
    const [t,at]=trace(o,v,pos)
    if(t<d){d=t;victim=q;part=at}
   }
   const crossed=through.filter(w=>w.from<d),keep=crossed.at(-1)?.keep??1
   marks.push(point(o,v,d));if(i<3)for(const w of crossed)holes.push(point(o,v,w.from),...(w.to<d?[point(o,v,w.to)]:[]))
   for(const s of this.smokes)if(i<3)s.cloud.cut(o,point(o,v,d),this.time)
   if(!victim)continue
   const damage=this.hurt(p,victim,keep*gun.damage*(part==='head'?gun.head:part==='leg'?.75:part==='belly'?1.25:1)*gun.fall**(d/12.7),part)
   let h=hits.find(h=>h.victim===victim.id)
   if(!h)hits.push(h={victim:victim.id,damage:0,head:false,hit:point(o,v,d),...(crossed.length?{wall:true}:{}),...(this.hidden(o,point(o,v,d))?{fog:true}:{}),...(p.blind>.7?{dazed:true}:{}),...(gun.scope==='sniper'&&!p.zoom?{raw:true}:{})})
   h.damage+=damage;h.head=part==='head'
  }
  const base={id:p.id,gun:gun.id,o,...(holes.length?{holes}:{})}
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
    if(d>best)continue
    const v={x:q.x-p.x,y:eye(q)-eye(p)-.18,z:q.z-p.z}
    if(blockRay(this.map,{x:p.x,y:eye(p),z:p.z},v,1)<1)continue
    if(d>9&&Math.abs(wrap(Math.atan2(v.x,-v.z)-p.yaw))>1.7&&q.cd<=0&&q.id!==p.target)continue
    if(this.hidden({x:p.x,y:eye(p),z:p.z},{x:q.x,y:eye(q)-.2,z:q.z}))continue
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
   else if(!mag.ammo&&!mag.res&&p.bag[2]?.ammo)this.action(p,2)
   else if(!target&&mag.ammo<6)this.reloadGun(p)
  }
  let q=this.people.find(q=>q.id===p.target&&q.alive)
  let act=this.free?null:objective(p,this,this.map)
  input.shoot=false;input.use=false;input.keys=0;input.zoom=!!q&&!!GUNS[p.gun].scope
  if(p.lob){
   const {x,z,start}=p.lob,yaw=Math.atan2(x-p.x,p.z-z)
   if(t>start+1.7||q&&!p.pin&&!p.after){p.lob=null;if(GUNS[p.gun].nade)this.action(p,p.bag[1]?1:p.bag[2]?2:3)}
   else{
    input.yaw+=clamp(wrap(yaw-p.yaw),-.19,.19);input.pitch=clamp(.5*Math.asin(Math.min(1,dist(p,p.lob)*.75*DROP/THROW**2))-.12,-.2,.7);input.shoot=t<start+.85
    p.yaw=input.yaw;p.pitch=input.pitch;return
   }
  }
  if(act&&(!q||p.use>0||this.until-t<(act.time+2))){input.use=true;return}
  if(q){
   let yaw=Math.atan2(q.x-p.x,p.z-q.z),pitch=Math.atan2(eye(q)-eye(p)-.26,dist(q,p))
   input.yaw+=clamp(wrap(yaw-p.yaw),-.115,.115)
   input.pitch+=clamp(pitch-p.pitch,-.07,.07)
   if(t>p.alert&&Math.abs(wrap(yaw-p.yaw))<.075&&Math.sin((t+p.id)*4.6)<.65)input.shoot=GUNS[p.gun].auto||!p.cd
   // Step aside between bursts, and stop dead before shooting.
   if(input.shoot)this.steer(p,input)
   else if(dist(q,p)>6&&Math.sin((t+p.id)*4.6)>=.65)input.keys=Math.sin(t*2+p.id)>0?4:8
  }else{
   if(p.path[0]&&dist(p,p.path[0])<.3)p.path.shift()
   let g=p.path[0]
   if(g){
    let yaw=Math.atan2(g.x-p.x,p.z-g.z)
    input.yaw+=clamp(wrap(yaw-p.yaw),-.19,.19)
    const d=dist(p,g)||1,v=p.path.length>1?TOP:Math.min(TOP,d*5)
    p.yaw=input.yaw;const hot=(this.fires.length||this.jets?.hits)&&this.scorched(p,(g.x-p.x)/d,(g.z-p.z)/d);if(hot)this.steer(p,input,hot.x*TOP,hot.z*TOP);else this.steer(p,input,(g.x-p.x)/d*v,(g.z-p.z)/d*v)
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
  const kind=NADES.find(id=>p.nades[id]&&(fresh?id!=='smoke':id!=='frag'&&!GUNS[id].fire||Math.random()<.4))
  if(!at||!kind||Math.random()>.3||blockRay(this.map,{x:p.x,y:eye(p),z:p.z},direction(Math.atan2(at.x-p.x,p.z-at.z),0),6)<6)return
  p.lob={x:at.x,z:at.z,start:this.time};p.nextLob=this.time+7;this.hold(p,kind)
 }
 // Which way a bot should go because of fire or a gun run: out of it, or nowhere until it is over. Null when the way is clear.
 scorched(p,dx,dz){
  const e=this.jets,t=e&&this.time-e.at
  if(e?.hits&&t>1.2&&t<RUN.first+RUN.shots*RUN.gap){
   const side=Math.sign(p.x-line(e,p.z))||1;if(inLine(e,p,RUN.wide+.3))return {x:side,z:0}
   if(inLine(e,{x:p.x+dx*1.2,z:p.z+dz*1.2},RUN.wide+.3))return {x:0,z:0}
  }
  for(const f of this.fires){
   if(burning(f.cells,p,99)){const x=p.x-f.x,z=p.z-f.z,l=Math.hypot(x,z)||1;return {x:x/l,z:z/l}}
   if(burning(f.cells,{x:p.x+dx*1.3,y:p.y,z:p.z+dz*1.3},99))return {x:0,z:0}
  }
  return null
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
  p.cd=Math.max(0,p.cd-STEP);p.blind=Math.max(0,p.blind-STEP);recover(p,STEP);p.jolt=p.jolt>.0005?p.jolt*Math.exp(-9*STEP):0
  // A spent Zeus charges up again.
  const z4=p.bag[4];if(z4&&!z4.ammo){if((p.charge+=STEP)>=30){z4.ammo=1;p.charge=0}}else p.charge=0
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
  let x=p.x,z=p.z,tap=false,at=null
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
     if(input.use&&!p.cmd.use&&!objective(p,this,this.map))this.take(p)
     if(input.shoot&&!p.cmd.shoot){tap=true;at=input.click}
     p.cmd=input
    }
    if(this.time-(p.lastInput||0)>.25){p.cmd.shoot=p.cmd.use=false}
  }
  p.history.push({t:this.time,x:p.x,y:p.y,z:p.z,duck:p.duck,sit:p.sit});if(p.history.length>17)p.history.shift()
  if((live||over)&&this.drops.length)this.gather(p)
  if(!live)return
  p.zoom=p.cmd.zoom&&!p.reload&&canZoom(p.gun);p.settled=p.zoom?Math.min(1,p.settled+STEP/.2):0
  let moved=Math.hypot(p.x-x,p.z-z)
  if(!grounded&&p.ground)p.landing=.07
  else p.landing=Math.max(0,p.landing-STEP*.35)
  // Below about a third of your running speed you shoot as if standing still, so stopping with the opposite key pays off.
  p.motion=clamp((Math.hypot(p.vx,p.vz)/(TOP*pace(p.gun)*Math.max(.6,p.slow))-.34)/.61,0,1)
  let act=objective(p,this,this.map)
  if(p.cmd.use&&act&&moved<.004&&!p.reload){
    p.use+=STEP
    if(p.use>=act.time){
     if(this.phase==='live'){
       this.phase='armed';this.until=this.time+TIMER;this.bomb={x:p.x,y:p.y,z:p.z,site:siteAt(p,this.map).id}
       p.cash=Math.min(CAP,p.cash+DEED)
       for(let q of this.people){q.use=0;if(q.bot){q.goal=this.goal(q);q.path=[]}}
       this.event('plant',{...this.bomb})
     }else{p.cash=Math.min(CAP,p.cash+DEED);this.event('defuse',{...this.bomb});this.finish(1,'Charge defused',true)}
    }
  }else{
   p.use=0
   const g=GUNS[p.gun],shells=g.shells&&p.reload&&p.bag[g.slot].ammo
   if(g.nade)this.cook(p,tap)
   else if(g.empty);
   else if(g.melee&&p.cmd.zoom&&!p.cd)this.shot(p,true)
   else if((p.cmd.shoot||tap)&&(!p.held||g.auto||g.melee||tap)&&!p.cd&&(!p.reload||shells))this.shot(p,false,tap?at:null)
  }
  p.held=p.cmd.shoot
  if(this.free?.ammo&&!p.bot&&p.bag[GUNS[p.gun].slot])p.bag[GUNS[p.gun].slot].res=GUNS[p.gun].res
 }
 tick(){
  if(this.phase==='idle')return
  this.time+=STEP
  // Nothing can move or be hurt during the live event. When it is over the server sends everyone back to the menu.
  if(this.phase==='event'){if(this.time>=this.until)this.ended=true;return}
  if(this.phase==='over'){this.fly();this.burn();this.smokes=this.smokes.filter(s=>s.end>this.time);for(const p of this.people)if(p.alive)this.update(p);if(this.time>=this.until)this.start();return}
  if(this.phase==='buy'&&this.time>=this.until){this.phase='live';for(const p of this.people)p.bought=[];this.until=this.time+100;this.event('go')}
  this.smokes=this.smokes.filter(s=>s.end>this.time)
  for(let p of this.people)if(p.alive&&this.phase!=='over')this.update(p)
  if(this.free)for(const p of this.people){
   if(p.alive)p.down=0
   else if((p.down=(p.down||0)+STEP)>(p.bot?3:1.6)){this.spawn(p);p.down=0;this.event('back',{id:p.id})}
  }
  if(this.phase==='live'||this.phase==='armed'){this.fly();this.burn()}
  this.patrol()
  if(this.phase==='armed'&&this.time>=this.until){const at=this.bomb;this.event('blast',{x:at.x,y:at.y||0,z:at.z});this.finish(0,'Charge detonated',true);this.shatter(at)}
  else if(this.phase==='live'&&this.time>=this.until)this.finish(1,'Time expired')
  else if(!this.free&&(this.phase==='armed'||this.phase==='live')){
   if(!this.people.some(p=>p.alive&&p.team===1))this.finish(0,'Wardens eliminated')
   else if(this.phase!=='armed'&&!this.people.some(p=>p.alive&&p.team===0))this.finish(1,'Raiders eliminated')
  }
 }
 snapshot(){
  let r={t:F(this.time),map:this.mapId,air:this.air,phase:this.phase,left:F(Math.max(0,Math.min(999,this.until-this.time))),free:this.free&&{...this.free},score:[...this.score],number:this.number,bomb:this.bomb,smokes:this.smokes.map(({n,x,y,z,end})=>({n,x,y,z,end:F(end)})),fires:this.fires.map(({n,kind,x,y,z,start,end})=>({n,kind,x,y,z,start:F(start),end:F(end)})),drops:this.drops.map(({ammo,res,by,...o})=>o),nades:this.nades.map(({n,kind,x,y,z})=>({n,kind,x:F(x),y:F(y),z:F(z)})),winner:this.winner,reason:this.reason}
  const players=this.people.map(p=>({id:p.id,name:p.name,team:p.team,bot:p.bot,alive:p.alive,hp:p.hp,armor:p.armor,helmet:p.helmet,kit:p.kit,gun:p.gun,skin:finish(p,p.gun),gloves:p.skins.hands||'',bag:equipment(p.bag),nades:{...p.nades},back:p.bot||!p.bought.length?[]:[...new Set(p.bought.map(b=>b.id))].filter(id=>this.returnable(p,id)),pin:F(p.pin),low:p.low,blind:F(p.blind),
   cash:p.cash,k:p.k,d:p.d,a:p.a,x:F(p.x),y:F(p.y),z:F(p.z),vy:F(p.vy),ground:p.ground,duck:p.duck,sit:F(p.sit),slow:F(p.slow),jolt:F(p.jolt),jumped:p.jumped,
   yaw:F(p.yaw),pitch:F(p.pitch),rx:F(p.rx),ry:F(p.ry),cone:F(cone(p)),zoom:p.zoom,reload:F(p.reload),use:F(p.use),seq:p.seq||0,ping:p.ping||0,vx:p.bot?0:F(p.vx),vz:p.bot?0:F(p.vz)}))
  if(this.map.theme==='stadium')r.jetUntil=this.jets?F(this.jets.at+SORTIES[this.jets.act].time):0
  return {type:'state',r,players,events:this.events.splice(0)}
 }
}

