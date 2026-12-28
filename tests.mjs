import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {Match,route} from './match.mjs'
import {Lockers} from './locker.mjs'
import {CASES,SKINS,TIERS,roll} from './public/skins.mjs'
import {walk,clear,blockRay,pierce} from './public/sim.mjs'
import {GUNS,DEFAULTS,GROUPS,allowed,validSlots,newGun,canZoom} from './public/weapons.mjs'
import {SORTIES,RUN,impacts,flight,line,sortie} from './public/sorties.mjs'
import {weapon} from './public/arsenal.mjs'
import {fit,poseOf,transfer} from './public/guns.mjs'
import {MAPS,mapIds} from './public/maps.mjs'
import {read,pack,text,build,inspect,copyOf,start,LIMIT,THEMES} from './public/mapfile.mjs'
import {Atlas} from './atlas.mjs'
import {spawn,execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {fileURLToPath} from 'node:url'
import {request} from 'node:http'
import {Rooms} from './rooms.mjs'
import {decode,WIRE} from './public/wire.mjs'
import {hand,relaxed,frame,close,upright,mixPose} from './public/gloves.mjs'
import {readLink,songUrl,validSong} from './public/songs.mjs'
import {CLIMATE,TIMES,WEATHER,climate,validAir,EVENT,festive} from './public/climate.mjs'
import {clip,footing,struck,passed,SURFACES,TAKES} from './public/audio.mjs'
import {PACKS,BEDS} from './public/sounds.mjs'
import {layers} from './public/ambience.mjs'
import {ACTIONS,assign,bindable,cleanBinds,defaults,keyName} from './public/controls.mjs'
import {cleanPrefs,showpiece,LOBBY,DEFAULTS as USUAL,PRESETS,presetOf,TURN} from './public/settings.mjs'
import {cues} from './public/viewmodel.mjs'
import {changes,Unpacker,Playback,Trigger,earshot,footfall} from './public/net.mjs'
import {Jukebox} from './jukebox.mjs'
import {Viewmodel} from './public/viewmodel.mjs'
import {Cloud} from './public/clouds.mjs'
import {Mouse} from './public/mouse.mjs'
import {resetAim} from './public/recoil.mjs'
import {World} from './public/world.mjs'
import {CROSS,cleanCross,crossCode,readCode} from './public/crosshair.mjs'

const REPORT=JSON.parse(readFileSync('tools/sound/report.json'))
function ticks(m,n,p=null,overrides={}){
 for(let i=0;i<n;i++){
  if(p){
   p.lastInput=m.time
   p.q.push({keys:0,shoot:false,use:false,zoom:false,yaw:0,pitch:0,seq:p.seq+1,...overrides})
  }
  m.tick()
 }
}
function pair(){
 let m=new Match('duel'),a=m.join('Alpha',0),b=m.join('Beta',1);a.cash=b.cash=4200
 return {m,a,b}
}
test('Duel waits indefinitely, caps each team at one human and never substitutes bots',()=>{
 let m=new Match('duel'),a=m.join('A',-1)
 ticks(m,7200)
 assert.equal(m.phase,'wait');assert.equal(m.people.length,1)
 assert.equal(m.join('B',0),null)
 let b=m.join('B',-1);assert.ok(b);assert.equal(m.phase,'buy');assert.equal(m.join('C',-1),null)
 ticks(m,730);assert.equal(m.phase,'live')
 m.leave(b);ticks(m,1000)
 assert.equal(m.phase,'wait');assert.deepEqual(m.people,[a]);assert.equal(a.bot,false)
 m.join('New rival',1);assert.equal(m.phase,'buy');assert.equal(m.number,1)
 assert.ok(m.people.every(p=>!p.bot))
})
test('Human teams stay bot-free, allow ten players, and reset when empty',()=>{
 let m=new Match('squad')
 for(let i=0;i<10;i++)assert.ok(m.join('Player '+i,-1))
 assert.equal(m.join('Overflow',1),null);assert.deepEqual(m.info().counts,[5,5])
 for(let p of [...m.people])m.leave(p)
 assert.equal(m.phase,'idle');assert.equal(m.people.length,0)
})
test('Only Bot Match backfills open and vacated slots',()=>{
 let m=new Match('bots')
 let p=m.join('A',1);assert.equal(m.people.filter(q=>q.bot).length,9)
 let q=m.join('B',0);assert.equal(m.people.length,10);assert.equal(m.humans.length,2)
 m.leave(q);assert.equal(m.people.length,10);assert.ok(q.bot)
 ticks(m,790);assert.ok(m.people.some(q=>q.bot&&Math.abs(q.z)<22))
 m.leave(p);assert.equal(m.phase,'idle');assert.equal(m.people.length,0)
})
test('Inventory, cash, buy freeze, firing, reloading and switching',()=>{
 let {m,a}=pair()
 m.buy(a,'ak47');m.buy(a,'smoke');m.buy(a,'armor');m.buy(a,'ak47')
 assert.equal(a.armor,100);assert.equal(a.cash,4200-2700-300-650);assert.equal(a.nades.smoke,1)
 ticks(m,100,a,{keys:1,shoot:true})
 assert.equal(a.z,24.6);assert.equal(a.bag[1].ammo,30)
 ticks(m,630,a);m.buy(a,'p250');assert.equal(a.bag[2].id,'glock')
 ticks(m,1,a,{shoot:true});assert.equal(a.bag[1].ammo,29)
 m.action(a,'reload');ticks(m,148,a)
 assert.equal(a.bag[1].res,89);assert.equal(a.bag[1].ammo,30)
 m.action(a,2);assert.equal(a.gun,'glock')
})
// Pulls the pin, holds, lets go and waits until the hand is free again.
function lob(m,p,id,o={}){
 m.action(p,{frag:6,flash:7,smoke:8}[id]);assert.equal(p.gun,id);ticks(m,24,p,o);ticks(m,30,p,{shoot:true,...o});ticks(m,1,p,o)
}
test('Grenades are drawn, cooked, thrown and run out',()=>{
 const {m,a}=pair();a.cash=9000;m.buy(a,'ak47')
 for(const id of ['smoke','smoke','flash','flash','flash','frag','frag'])m.buy(a,id)
 m.buy(a,'molotov');m.buy(a,'incendiary');assert.deepEqual(a.nades,{frag:1,flash:2,smoke:1,molotov:0,incendiary:0},'four at most');assert.equal(a.cash,9000-2700-300-400-300)
 ticks(m,725);m.action(a,5);assert.equal(a.gun,'frag');m.action(a,5);assert.equal(a.gun,'flash');m.action(a,1);assert.equal(a.gun,'ak47');assert.equal(a.bag[5],undefined)
 lob(m,a,'smoke');assert.equal(m.nades.length,1);assert.equal(a.nades.smoke,0)
 ticks(m,40,a);assert.equal(a.gun,'ak47','back to the rifle');m.action(a,8);assert.equal(a.gun,'ak47','none left')
 ticks(m,260,a);assert.equal(m.nades.length,0);assert.equal(m.smokes.length,1);assert.ok(Math.hypot(m.smokes[0].x-a.x,m.smokes[0].z-a.z)>4)
 ticks(m,1090,a);assert.equal(m.smokes.length,0)
 // Letting go early still waits for the pin, and switching away puts it back.
 m.action(a,7);ticks(m,24,a);ticks(m,3,a,{shoot:true});ticks(m,5,a);assert.equal(m.nades.length,0);ticks(m,25,a);assert.equal(m.nades.length,1)
 ticks(m,40,a);assert.equal(a.gun,'flash');ticks(m,24,a);ticks(m,10,a,{shoot:true});m.action(a,1);ticks(m,40,a);assert.equal(a.nades.flash,1)
})
test('Grenades stay inside every map and always go off',()=>{
 for(const id of Object.keys(MAPS))for(let i=0;i<24;i++){
  const m=new Match('duel',id),a=m.join('A',0);m.join('B',1);ticks(m,725);a.nades.frag=1
  lob(m,a,'frag',{yaw:i*.55,pitch:(i%5)*.3-.4})
  for(let t=0;m.nades.length;t++){const n=m.nades[0];assert.ok(Math.abs(n.x)<=m.map.W&&Math.abs(n.z)<=m.map.D&&n.y>=0&&t<240,id+' '+JSON.stringify([n.x,n.y,n.z]));ticks(m,1,a)}
 }
})
test('Blasts hurt by distance, stop at walls and spare teammates',()=>{
 const go=(set,kind='frag')=>{const x=pair();ticks(x.m,725);const {m,a,b}=x;Object.assign(a,{x:0,z:24});Object.assign(b,{x:0,z:21,yaw:Math.PI});set?.(x);m.burst({kind,by:a,x:0,y:.1,z:20,...x.at});return x}
 const near=go().b.hp;assert.ok(near<40);assert.ok(go(({b})=>{b.z=15}).b.hp>near);assert.ok(go(({b})=>{b.armor=100}).b.hp>near)
 assert.equal(go(({b})=>{b.x=9;b.z=5.5}).b.hp,100,'through a wall')
 const own=go(({a})=>{a.z=20.6}).a;assert.ok(own.hp<60)
 const kill=go(({b})=>{b.hp=20});assert.equal(kill.b.alive,false);assert.equal(kill.a.k,1);assert.equal(kill.m.events.findLast(e=>e.kind==='hit').kill,true)
 const s=new Match('squad'),p=s.join('A',0),q=s.join('B',0);s.join('C',1);ticks(s,725);q.x=1;q.z=21;s.burst({kind:'frag',by:p,x:0,y:.1,z:20});assert.equal(q.hp,100)
})
test('Flashbangs blind by angle, distance and cover, then wear off',()=>{
 const blind=(yaw,z=16,x=0)=>{const {m,b}=pair();ticks(m,725);Object.assign(b,{x,z,yaw});m.burst({kind:'flash',by:b,x:0,y:1.4,z:20});return b.blind}
 const front=blind(Math.PI);assert.ok(front>3);assert.ok(blind(0)<front*.25);assert.equal(blind(Math.PI,5.5,9),0)
 const {m,b}=pair();ticks(m,725);b.blind=1;ticks(m,70);assert.equal(b.blind,0)
})
test('Cover stops shots, head damage works, deaths and kills score once',()=>{
 const {m,a,b}=pair();m.buy(a,'ak47');ticks(m,725)
 ticks(m,1,a,{shoot:true});assert.equal(b.hp,100)
 ticks(m,22,a);b.z=20;b.history=[]
 ticks(m,1,a,{shoot:true})
 assert.equal(b.hp,0);assert.equal(b.d,1);assert.equal(a.k,1)
 assert.equal(m.phase,'over');assert.deepEqual(m.score,[1,0]);assert.equal(m.events.findLast(e=>e.kind==='shot').head,true)
 ticks(m,430);assert.equal(m.phase,'buy');assert.equal(b.hp,100);assert.ok(b.alive)
})
test('Plant progress cancels on release and Wardens can defuse after a plant',()=>{
 const {m,a,b}=pair();ticks(m,725);a.x=-17;a.z=-8
 ticks(m,123,a,{use:true});ticks(m,1,a);assert.equal(a.use,0)
 ticks(m,182,a,{use:true});assert.equal(m.phase,'armed');assert.equal(m.bomb.site,'A')
 b.x=-16;b.z=-8;a.alive=false
 ticks(m,590,b,{use:true});assert.equal(m.phase,'armed','ten seconds without a kit');ticks(m,14,b,{use:true});assert.equal(m.reason,'Charge defused');assert.equal(m.winner,1)
})
test('The charge kills anyone close, hurts those further out and spares the far side of the map',()=>{
 const harm=(d,armor=0)=>{const {m,a}=pair();ticks(m,725);Object.assign(a,{x:d,z:0,hp:100,armor});m.shatter({x:0,y:0,z:0});return 100-a.hp}
 for(const d of [0,5,10,14])assert.equal(harm(d),100,d+' m')
 assert.equal(harm(10,100),100);assert.ok(harm(14,100)<100,'armor saves you at 14 m')
 let last=100;for(const d of [15,17,20,23]){const h=harm(d);assert.ok(h>0&&h<last,d+' m does '+h);last=h}
 assert.equal(harm(30),0)
 const {m,a}=pair();ticks(m,725);Object.assign(a,{x:0,z:0});m.free={damage:false};m.shatter({x:0,y:0,z:0});assert.equal(a.hp,100)
})
test('B detonation and unplanted timeout award opposite teams',()=>{
 let {m,a}=pair();ticks(m,725);a.x=17;a.z=-8
 ticks(m,183,a,{use:true});assert.equal(m.bomb.site,'B')
 ticks(m,2405);assert.equal(m.winner,0);assert.equal(m.reason,'Charge detonated')
 ticks(m,125+300+720+6000);assert.equal(m.winner,1);assert.equal(m.reason,'Time expired')
})
test('First to five resets the match for the next game',()=>{
 let {m,a,b}=pair()
 for(let i=0;i<5;i++){ticks(m,725);b.alive=false;m.tick();assert.equal(m.score[0],i+1);if(i<4)ticks(m,422)}
 ticks(m,482)
 assert.deepEqual(m.score,[0,0]);assert.equal(a.cash,800);assert.equal(m.number,1)
})
test('Movement hits walls and jumping lands',()=>{
 const {a}=pair()
 for(let i=0;i<240;i++)walk(a,{keys:1,yaw:0},MAPS.relay)
 assert.ok(Math.abs(a.z-13.75)<.001);assert.ok(clear(MAPS.relay,a,a,.34))
 for(let i=0;i<10;i++)walk(a,{keys:64,yaw:0},MAPS.relay)
 assert.ok(a.y>.3)
 for(let i=0;i<120;i++)walk(a,{keys:0,yaw:0},MAPS.relay)
 assert.equal(a.y,0);assert.ok(a.ground)
})
test('Held jump chains hops and releasing it ends the chain',()=>{
 const {m,a}=pair();ticks(m,730)
 let launches=0
 for(let i=0;i<150;i++){
  let grounded=a.ground
  ticks(m,1,a,{keys:64})
  if(grounded&&!a.ground)launches++
 }
 assert.equal(launches,4)
 ticks(m,90,a)
 assert.equal(a.ground,true)
 assert.equal(a.y,0)
})
test('Rifle spray climbs, sweeps sideways and recovers',()=>{
 let {m,a}=pair();m.buy(a,'ak47');ticks(m,725)
 ticks(m,78,a,{shoot:true})
 assert.ok(a.ry>.09&&a.rx<-.02&&a.spread>.01)
 ticks(m,66,a,{shoot:true})
 assert.ok(a.rx>.02)
 ticks(m,40,a)
 assert.deepEqual([a.rx,a.ry,a.spread,a.burst],[0,0,0,0])
})
test('Movement, crouching and air time change the shot cone',()=>{
 let {m,a}=pair();ticks(m,725)
 const read=keys=>{ticks(m,45,a,{keys:keys&~64});ticks(m,1,a,{keys});return m.snapshot().players[0].cone}
 const still=read(0),duck=read(32),walk=read(17),run=read(1),air=read(65)
 assert.ok(duck<still&&still<walk&&walk<run&&run<air)
 ticks(m,90,a);assert.equal(read(0),still)
})
for(const map of Object.values(MAPS)){
 const spawns=new Match('squad',map.id)
 for(let i=0;i<10;i++)spawns.join('P'+i,i%2)
 test(map.name+' has open spawns, reachable sites and no spawn to spawn sightlines',()=>{
  for(const p of spawns.people){
   assert.ok(clear(map,p,p,.4),'spawn '+p.id+' is blocked')
   for(const g of [...map.sites,...map.posts]){
    // The middle of a site may hold cover, so aim for open ground near it.
    let spot=[[0,0],[2.6,0],[-2.6,0],[0,2.6],[0,-2.6],[3,3],[-3,-3]].map(([x,z])=>({x:g.x+x,z:g.z+z})).find(q=>clear(map,q,q,.45))
    assert.ok(spot,'no open ground at '+g.x+','+g.z);assert.ok(route(map,p,spot).length,'no route to '+g.x+','+g.z)
   }
   for(const q of spawns.people)if(p.team<q.team)assert.ok(blockRay(map,{x:p.x,y:1.62,z:p.z},{x:q.x-p.x,y:0,z:q.z-p.z},1)<1,'spawn '+p.id+' sees '+q.id)
  }
  for(const post of map.posts)assert.ok(clear(map,post,post,.36),'post '+post.x+','+post.z+' is blocked')
 })
 test('Bots play full rounds on '+map.name,()=>{
  const m=new Match('bots',map.id),me=m.join('Idle',1)
  let plants=0,ends=0
  for(let i=0;i<60*60*14;i++){
   me.lastInput=m.time;m.tick()
   for(const e of m.events.splice(0)){if(e.kind==='plant')plants++;if(e.kind==='end')ends++}
   for(const p of m.people)assert.ok(Math.abs(p.x)<map.W&&Math.abs(p.z)<map.D&&p.y>=0)
  }
  assert.ok(ends>5,'rounds '+ends);assert.ok(plants>0,'nobody planted')
 })
}
test('Stairs are walkable, low, and hold a planted charge',()=>{
 const {m,a}=pair();m.choose('dreadhold');m.start();ticks(m,725)
 a.x=3;a.z=-5.5
 ticks(m,40,a,{keys:1});assert.equal(a.y,.4);assert.ok(a.ground)
 // Sliding to a stop takes a moment, and planting starts after it.
 ticks(m,40,a)
 ticks(m,183,a,{use:true});assert.equal(m.phase,'armed');assert.equal(m.bomb.y,.4);assert.equal(m.bomb.site,'B')
 ticks(m,40,a,{keys:2});assert.equal(a.y,0)
})
test('Rotation changes the map after a match, a picked map stays',()=>{
 for(const [pick,same] of [['mix',false],['afterglow',true]]){
  const {m,b}=pair();m.choose(pick);const before=m.mapId;m.start()
  for(let i=0;i<5;i++){ticks(m,725);b.alive=false;m.tick();if(i<4)ticks(m,422)}
  assert.equal(m.mapId,before);ticks(m,482);assert.equal(m.mapId===before,same)
 }
})
test('Case odds total 100 and match what is rolled',()=>{
 for(const [id,box] of Object.entries(CASES)){
  assert.ok(Math.abs(box.odds.reduce((a,b)=>a+b)-100)<1e-9)
  const n=60000,seen=[0,0,0,0,0]
  for(let i=0;i<n;i++)seen[SKINS[roll(id)].tier]++
  box.odds.forEach((p,i)=>assert.ok(Math.abs(seen[i]/n*100-p)<.9,id+' tier '+i))
 }
 assert.ok(Object.keys(GUNS).every(g=>GUNS[g].nade||Object.values(SKINS).some(s=>s.gun===g)));assert.ok(Object.values(SKINS).every(s=>GUNS[s.gun]&&TIERS[s.tier]))
})
test('Holiday skins only come from the Holiday Case, which arrives at Christmas and is won on Winterfest',()=>{
 const days=[[2026,10,30,0],[2026,11,1,2026],[2026,11,25,2026],[2027,0,6,2026],[2027,0,7,0],[2027,5,1,0]];for(const [y,m,d,want] of days)assert.equal(festive(new Date(y,m,d)),want)
 for(let i=0;i<4000;i++){assert.equal(SKINS[roll('holiday')].box,'holiday');assert.ok(!SKINS[roll(i%2?'monarch':'field')].box)}
 const l=new Lockers(),id='e'.repeat(32),summer=new Date(2027,5,1),p=l.get(id,summer);assert.equal(p.cases.holiday,undefined);l.keep(p)
 for(const day of [20,25,31])l.get(id,new Date(2027,11,day));l.get(id,new Date(2028,0,3));assert.equal(p.cases.holiday,3,'one present a year')
 l.get(id,new Date(2028,11,24));assert.equal(p.cases.holiday,6)
 assert.deepEqual(l.reward(p,{won:true,match:false,map:'winterfest'}),{relay:1,holiday:1})
 assert.deepEqual(l.reward(p,{won:false,match:false,map:'winterfest'}),{relay:1});assert.deepEqual(l.reward(p,{won:true,match:false,map:'relay'}),{relay:1})
})
test('Everyone who starts a round earns cases, late arrivals wait',()=>{
 const {m,a,b}=pair(),got=[];m.reward=(p,r)=>got.push([p.name,r.won,r.match])
 ticks(m,725);b.alive=false;m.tick()
 assert.deepEqual(got,[['Alpha',true,false],['Beta',false,false]])
 const s=new Match('squad'),late=[];s.join('A',0);const w=s.join('B',1);s.reward=p=>late.push(p.name)
 ticks(s,725);s.join('Late',0);w.alive=false;s.tick()
 assert.deepEqual(late,['A','B'])
})
test('Lockers spend cases, only equip owned skins and survive a restart',()=>{
 const dir=mkdtempSync(join(tmpdir(),'faultline-')),file=join(dir,'lockers.json'),token='a'.repeat(32)
 const l=new Lockers(file),p=l.get(token)
 assert.equal(l.get('nope'),null);assert.equal(l.get('__proto__'),null)
 assert.equal(l.open(p,'monarch'),null);assert.equal(l.open(p,'constructor'),null)
 assert.ok(l.open(p,'field'))
 assert.deepEqual(l.reward(p,{won:true,match:true}),{relay:1,monarch:2})
 const id=l.open(p,'monarch',()=>.999);assert.equal(SKINS[id].tier,4);assert.equal(p.cases.monarch,1)
 const other=Object.keys(SKINS).find(k=>!p.skins[k]&&SKINS[k].gun==='ak47')
 assert.equal(l.equip(p,'ak47',other),false);assert.equal(l.equip(p,SKINS[id].gun==='glock'?'ak47':'glock',id),false)
 assert.ok(l.equip(p,SKINS[id].gun,id));l.save()
 const again=new Lockers(file).get(token)
 assert.equal(again.equipped[SKINS[id].gun],id);assert.equal(again.cases.monarch,1);assert.equal(again.opened,2)
 writeFileSync(file,'{broken');assert.deepEqual(new Lockers(file).people,{})
 assert.ok(readdirSync(dir).some(f=>f.includes('damaged')))
 rmSync(dir,{recursive:true})
})
// Stands b in front of a, both alive in a live round.
function face(gun,gap=6){
 const x=pair();ticks(x.m,725);const {a,b}=x
 a.bag[GUNS[gun].slot]=newGun(gun);a.gun=gun;a.z=24;b.x=a.x;b.z=24-gap;b.yaw=Math.PI;b.history=[];return x
}
test('Every weapon has stats, a model with clean geometry and a place in the game',()=>{
 for(const [id,g] of Object.entries(GUNS)){
  assert.ok((g.damage>0||g.nade||g.empty)&&g.delay>0&&g.speed>=100&&g.ammo>0,id)
  const w=weapon(id);assert.ok(w.parts.body,id)
  for(const list of Object.values(w.parts))for(const {geo} of list)for(const v of geo.attributes.position.array)if(!Number.isFinite(v))assert.fail(id+' has a broken point')
  if(g.res)assert.ok(g.shells||w.meta.mag,id+' has nothing to reload')
 }
 for(const s of Object.values(SKINS))if(s.model)assert.equal(weapon(s.gun,s.model).meta.model,s.model)
})
test('The loading hand stays on the magazine until it seats, then returns to the fore-end',()=>{
 for(const [id,g] of Object.entries(GUNS)){
  if(!g.res||g.shells||id==='r8')continue
  const {feed}=fit(id)
  assert.ok(feed,id)
  for(let i=0;i<=200;i++){
   const t=i/200,m=transfer(feed,t,g.reload)
   assert.ok(Number.isFinite(m.offset.length()+m.hand.length()+m.rotation.length()),id)
   if(!feed.twin&&t>=(feed.free?.33:.17)&&t<=.615){
    const grip=feed.at.clone().applyQuaternion(m.twist).add(m.offset)
    assert.ok(grip.distanceTo(m.hand)<1e-6&&m.close===1,id+' grip at '+t)
   }
   if(t>=.615)assert.ok(m.offset.length()<1e-6&&m.twist.w===1,id+' seat')
   if(t>=.86)assert.ok(m.hand.distanceTo(feed.home)<1e-6,id+' return')
  }
 }
})
test('Weapon meshes share corners, face outward and have a light version for other players',()=>{
 const count=w=>{let n=0;for(const list of Object.values(w.parts))for(const {geo} of list)n+=geo.index.count/3;return n}
 for(const id of Object.keys(GUNS)){
  const w=weapon(id);let flipped=0
  for(const list of Object.values(w.parts))for(const {geo} of list){
   const p=geo.attributes.position.array,n=geo.attributes.normal.array,x=geo.index.array;assert.ok(p.length/3<x.length,id+' repeats corners')
   for(let i=0;i<x.length;i+=3){
    const [a,b,c]=[x[i]*3,x[i+1]*3,x[i+2]*3],u=[0,1,2].map(k=>p[b+k]-p[a+k]),v=[0,1,2].map(k=>p[c+k]-p[a+k])
    if([0,1,2].reduce((s,k)=>s+(u[(k+1)%3]*v[(k+2)%3]-u[(k+2)%3]*v[(k+1)%3])*(n[a+k]+n[b+k]+n[c+k]),0)<0)flipped++
   }
  }
  assert.ok(flipped<=(id==='hands'?8:0),id+' has inside-out faces') // Bent hands fold a little between the fingers.
  if(!GUNS[id].empty)assert.ok(count(weapon(id,'',true))<count(w)*.5,id+' light model is too heavy')
 }
})
test('Crosshair settings reject junk and survive a share code',()=>{
 for(const bad of [null,7,'x',{},{color:'red',size:NaN,dot:1,gap:'9'}])assert.deepEqual(cleanCross(bad),CROSS)
 assert.equal(cleanCross({size:999}).size,30);assert.equal(cleanCross({gap:-99}).gap,-4)
 const mine=cleanCross({color:'#FF00aa',size:7.5,thick:1.5,gap:-2.5,outline:.5,alpha:65,lines:false,dot:false,tee:true,circle:true,spread:false})
 assert.deepEqual(readCode(' '+crossCode(mine)+' '),mine);assert.deepEqual(readCode(crossCode(CROSS)),CROSS)
 for(const bad of ['','FL1-','FL1-zzzzzz_1_1_1_1_1_11111',crossCode(CROSS)+'_1'])assert.equal(readCode(bad),null)
})
test('Only weapons in your loadout for your side can be bought',()=>{
 const {m,a,b}=pair()
 for(const p of [a,b])p.cash=12000
 for(const id of ['m4a4','knife','negev','constructor','usp']){m.buy(a,id);assert.equal(a.cash,12000,id)}
 m.buy(b,'m4a4');assert.equal(b.gun,'m4a4');m.buy(b,'ak47');assert.equal(b.gun,'m4a4')
 a.loadout=structuredClone(DEFAULTS);a.loadout[0].mid[0]='negev';m.buy(a,'negev');assert.equal(a.gun,'negev')
 m.buy(a,'zeus');assert.equal(a.bag[4].id,'zeus');assert.equal(a.gun,'negev');m.action(a,4);assert.equal(a.gun,'zeus');m.action(a,3);assert.equal(a.gun,'knife')
})
test('Loadout slots reject wrong sides, groups, repeats and junk',()=>{
 for(const [t,set] of DEFAULTS.entries())for(const g of Object.keys(GROUPS))assert.ok(validSlots(t,g,set[g]))
 const rifles=DEFAULTS[0].rifle,put=(i,id)=>rifles.map((v,j)=>j===i?id:v)
 for(const bad of [put(0,'m4a4'),put(0,'mac10'),put(0,'awp'),put(0,'__proto__'),put(0,7),rifles.slice(1),null,'ak47'])assert.equal(validSlots(0,'rifle',bad),false)
 assert.equal(validSlots(0,'pistol',['deagle','elite','p250','tec9','glock']),false);assert.equal(validSlots(2,'rifle',rifles),false);assert.equal(validSlots(0,'constructor',rifles),false)
 assert.ok(allowed('awp',0,'rifle')&&!allowed('awp',0,'mid'))
 const l=new Lockers(),p=l.get('b'.repeat(32));assert.ok(l.arrange(p,0,'rifle',put(0,'g3sg1')));assert.equal(p.loadout[0].rifle[0],'g3sg1');assert.equal(l.arrange(p,0,'rifle',put(0,'aug')),false)
 assert.equal(DEFAULTS[0].rifle[0],'galil')
})
test('Everyone gets the gift knives, and plain ones are never put on for you',()=>{
 const l=new Lockers(),p=l.get('e'.repeat(32));assert.equal(p.equipped.knife,'knife-karambit-astral');assert.equal(SKINS[p.equipped.knife].tier,3)
 for(const id of ['knife-karambit','knife-butterfly-knife']){assert.ok(SKINS[id].plain&&p.skins[id]);assert.ok(l.equip(p,'knife',id));assert.equal(p.equipped.knife,id)}
 for(let i=0;i<4000;i++)assert.ok(!SKINS[roll(i%2?'field':'monarch')].gift)
})
test('Everyone owns the Temukau, it starts equipped and never drops',()=>{
 const l=new Lockers(),p=l.get('c'.repeat(32));assert.equal(p.equipped.m4a4,'m4a4-temukau');assert.equal(p.skins['m4a4-temukau'],1)
 l.people['d'.repeat(32)]={token:'d'.repeat(32),cases:{},skins:{},equipped:{},rounds:3,opened:0};assert.equal(l.get('d'.repeat(32)).skins['m4a4-temukau'],1)
 l.equip(p,'m4a4','');l.open(p,'field');assert.equal(l.get(p.token).equipped.m4a4,undefined)
 for(let i=0;i<4000;i++)assert.notEqual(roll('monarch'),'m4a4-temukau')
})
test('Money follows CS2: a pistol round, growing loss pay, and rewards for the charge',()=>{
 const m=new Match('duel'),a=m.join('A',0),b=m.join('B',1),end=(t,why='x',c=false)=>{const was=[a.cash,b.cash];m.finish(t,why,c);const got=[a.cash-was[0],b.cash-was[1]];m.start();return got}
 assert.equal(a.cash,800);assert.deepEqual(end(1),[1900,3250]);assert.deepEqual(end(1),[2400,3250]);assert.deepEqual(end(0),[3250,1400]);assert.deepEqual(end(0,'x',true),[3500,1900])
 a.cash=b.cash=0;m.bomb={x:0,z:0,site:'A'};assert.deepEqual(end(1,'Charge defused',true),[1900+800,3500],'planting pays even when you lose')
 a.cash=0;m.phase='live';assert.equal(end(1,'Time expired')[0],0,'nothing for hiding until time runs out')
})
test('Working on the charge has a sound for every move, and defusing is announced',async()=>{
 const {WORK}=await import('./public/work.mjs'),{PACKS}=await import('./public/sounds.mjs')
 for(const [kind,most] of [['plant',3],['defuse',10.5]]){let last=0;for(const [at,name] of WORK[kind]){assert.ok(PACKS.gear[name],name+' is missing');assert.ok(at>last&&at<most,kind+' at '+at);last=at}}
 for(const name of ['plant','defuse'])assert.ok(PACKS.gear[name],name)
 const {m,a,b}=pair();m.phase='armed';m.until=m.time+40;m.bomb={x:0,z:0,y:0,site:'A'};Object.assign(b,{x:0,z:0,y:0,kit:true});a.x=20;a.z=20;m.events=[]
 ticks(m,310,b,{use:true});assert.equal(m.reason,'Charge defused');assert.equal(m.events.filter(e=>e.kind==='defuse').length,1)
})
test('A defuse kit halves the defuse, only Wardens buy it, and it drops with them',()=>{
 const {m,a,b}=pair();m.buy(a,'kit');assert.equal(a.kit,false);m.buy(b,'kit');assert.ok(b.kit&&b.cash===3800);assert.ok(m.refund(b,'kit'));assert.ok(!b.kit&&b.cash===4200);m.buy(b,'kit')
 ticks(m,725);a.x=-17;a.z=-8;ticks(m,182,a,{use:true});assert.equal(m.phase,'armed');assert.ok(m.until-m.time>39);b.x=-16;b.z=-8;b.y=0
 ticks(m,304,b,{use:true});assert.equal(m.reason,'Charge defused')
 m.fall(b);assert.ok(!b.kit&&m.drops.some(o=>o.id==='kit'))
})
test('Fire needs the ground, burns harder with time, spares teammates and dies in smoke',()=>{
 const m=new Match('squad'),a=m.join('A',0),mate=m.join('C',0),b=m.join('B',1);ticks(m,725)
 const at={x:0,y:.07,z:20};for(const p of [mate,b])Object.assign(p,{x:0,z:20.2});a.x=3;a.z=26
 m.burst({kind:'molotov',by:a,landed:false,...at,y:3});assert.equal(m.fires.length,0,'nothing in the air')
 m.burst({kind:'molotov',by:a,landed:true,...at});assert.equal(m.fires.length,1);ticks(m,62);const one=100-b.hp;ticks(m,60);const two=100-b.hp-one
 assert.ok(one>8&&two>one&&two<=40,one+' then '+two);assert.equal(mate.hp,100)
 b.x=9;b.z=5.5;const hp=b.hp;ticks(m,60);assert.equal(b.hp,hp,'safe outside');m.burst({kind:'smoke',by:b,...at});assert.equal(m.fires.length,0)
 m.burst({kind:'incendiary',by:b,landed:true,...at});assert.equal(m.fires.length,0,'not inside smoke either')
})
test('Smoke fills the space it has, hides people, and opens for bullets and blasts',()=>{
 for(const map of Object.values(MAPS)){const at=[[0,20],[0,25],[8,20]].find(([x,z])=>!map.boxes.some(b=>x>b.l-.4&&x<b.r+.4&&z>b.t-.4&&z<b.b+.4)),c=new Cloud(map,{x:at[0],y:0,z:at[1]});assert.ok(c.cells.length>150,map.id);assert.ok(c.cells.every(q=>!map.boxes.some(b=>q.y<b.h&&q.x>b.l&&q.x<b.r&&q.z>b.t&&q.z<b.b)),'never inside a wall')}
 const {m,a}=pair();ticks(m,725);m.burst({kind:'smoke',by:a,x:0,y:.07,z:20});const s=m.smokes[0].cloud,o={x:0,y:1.5,z:27},e={x:0,y:1.5,z:14}
 assert.ok(m.hidden(o,e));assert.ok(!m.hidden({x:-6,y:1.5,z:27},{x:-6,y:1.5,z:24}))
 s.cut(o,e,m.time);assert.ok(!m.hidden(o,e),'a hole');ticks(m,60);assert.ok(m.hidden(o,e),'which closes')
 m.burst({kind:'frag',by:a,x:0,y:1,z:20});assert.ok(!m.hidden(o,e));ticks(m,60);assert.ok(!m.hidden(o,e));ticks(m,200);assert.ok(m.hidden(o,e))
 assert.equal(JSON.stringify(m.snapshot().r.smokes).includes('cells'),false)
})
test('Bullets go through crates and thin cover for less damage, but never through solid walls',()=>{
 const box=(k,w)=>({boxes:[{l:-1,r:1,t:-w,b:0,h:3,k,x:0,z:-w/2}]}),go=(k,w,power)=>pierce(box(k,w),{x:0,y:1,z:3},{x:0,y:0,z:-1},50,power),keep=(...q)=>go(...q).through[0]?.keep||0
 assert.ok(keep('crate',2,2)>.4&&keep('crate',2,2)<.8);assert.ok(keep('crate',2,2.5)>keep('crate',2,2)&&keep('crate',2,1)<keep('crate',2,2))
 assert.equal(keep('wall',.3,2.5),0);assert.ok(keep('base',.5,2)>0&&keep('base',5,2.5)===0);assert.equal(go('base',5,2).end,3)
 const {m,a,b}=pair();ticks(m,725);const c=m.map.boxes.find(b=>b.k==='crate'&&b.h>2);Object.assign(a,{x:c.x,z:c.b+1,y:0,bag:{1:newGun('ak47')},gun:'ak47'});Object.assign(b,{x:c.x,z:c.t-1,y:0,history:[]})
 for(let i=0;i<9&&b.hp===100;i++){a.cd=0;a.motion=0;resetAim(a);m.shot(a)}const e=m.events.findLast(e=>e.kind==='shot'&&e.victim===b.id);assert.ok(e?.wall&&e.holes.length>=2);assert.ok(b.hp<100)
})
test('Weapons can be dropped for teammates, picked up by walking over, and left behind on death',()=>{
 const m=new Match('squad'),a=m.join('A',0),c=m.join('C',0);m.join('B',1);a.cash=4200;a.skins.ak47='x';m.buy(a,'ak47');m.action(a,'drop')
 assert.equal(a.bag[1],undefined);assert.equal(a.gun,'glock');assert.equal(m.refund(a,'ak47'),false);const o=m.drops[0];assert.ok(Math.hypot(o.x-a.x,o.z-a.z)>1.5&&Math.hypot(o.x-a.x,o.z-a.z)<6);assert.equal('ammo' in m.snapshot().r.drops[0],false)
 ticks(m,725);Object.assign(c,{x:o.x,z:o.z,y:o.y});ticks(m,2);assert.equal(c.bag[1].id,'ak47');assert.equal(c.bag[1].skin,'x');assert.equal(c.gun,'ak47');assert.equal(m.drops.length,0)
 assert.equal(m.phase,'live');m.action(c,'drop');assert.equal(m.drops.length,0,'only while buying');assert.equal(c.gun,'ak47');m.phase='buy';m.action(c,3);m.action(c,'drop');assert.equal(m.drops.length,0,'knives stay');m.phase='live';c.nades.smoke=1;c.hp=0;m.fall(c);assert.deepEqual(m.drops.map(o=>o.id).sort(),['ak47','smoke']);assert.equal(c.gun,'hands');m.snapshot()
})
test('A knife is the quickest thing to run with, and walking with it stays silent',()=>{
 const top=(gun,keys)=>{const p={x:0,y:0,z:0,vx:0,vy:0,vz:0,ground:true,gun};for(let i=0;i<90;i++){walk(p,{yaw:0,keys},{boxes:[],w:999,h:999,d:999});p.x=p.z=0}return Math.hypot(p.vx,p.vz)}
 for(const g of Object.keys(GUNS))if(g!=='knife')assert.ok(top('knife',1)>top(g,1)*1.1,g)
 assert.ok(top('knife',17)<3.85)
})
test('Only guns with a scope can aim, as in CS2',()=>{
 assert.deepEqual(Object.keys(GUNS).filter(canZoom).sort(),['aug','awp','g3sg1','scar20','sg553','ssg08'])
 const {m,a:p}=pair();m.phase='live';m.until=1e9
 for(const id of ['ak47','m4a4','awp','aug']){const g=newGun(id);p.bag[1]=g;p.gun=id;p.cd=0;p.reload=0;ticks(m,20,p,{yaw:0,pitch:0,zoom:true});assert.equal(!!p.zoom,canZoom(id),id)}
})
test('Jets fly the same path for everyone, warn before they fire, and cover stops the rounds',()=>{
 const map=MAPS.stadium;let k=0;const rng=()=>(k=(k*16807+11)%2147483647)/2147483647
 for(let i=0;i<60;i++){
  const e={...sortie(rng),at:0},s=SORTIES[e.act]
  for(let t=0;t<s.time;t+=.05)for(let j=0;j<s.ships.length;j++){const q=flight(e,j,t);assert.ok(Object.values(q).every(Number.isFinite));if(Math.abs(q.x)<70&&Math.abs(q.z)<75)assert.ok(q.y>26,e.act+' flies above the stands')}
 }
 const e={act:'guns',dir:1,x:2,lean:.1,at:0},a=impacts(e,map);assert.deepEqual(a,impacts({...e},map));assert.equal(a.length,RUN.shots);assert.ok(a[0].t>=4,'time to get off the line')
 for(const h of a){assert.ok(Math.abs(h.x-line(e,h.z))<RUN.wide+.01);assert.ok(!map.boxes.some(b=>h.x>b.l+.01&&h.x<b.r-.01&&h.z>b.t+.01&&h.z<b.b-.01&&h.y<b.h-.01),'never lands inside a box')}
 const run=(place)=>{const m=new Match('duel','stadium'),p=m.join('A',0);m.join('B',1);m.phase='live';m.until=1e9;m.scramble({...e});const q=place(m);let low=100;Object.assign(p,{x:q.x,y:0,z:q.z,hp:100,armor:0,alive:true});for(let i=0;i<60*8;i++){p.x=q.x;p.z=q.z;p.vx=p.vz=0;m.tick();low=Math.min(low,p.alive?p.hp:0)}return low}
 const open=a.filter(h=>h.open)[4];assert.ok(run(()=>({x:open.x,z:open.z}))<100,'standing on the line hurts');assert.equal(run(()=>({x:open.x+7,z:open.z})),100,'off the line is safe')
 const other=new Match('bots','relay');other.join('A',0);ticks(other,60*20);assert.ok(!other.jets,'only at the Stadium')
})
test('Hits slow you, shake an unarmored aim, and assists count',()=>{
 const m=new Match('squad'),a=m.join('A',0),c=m.join('C',0),b=m.join('B',1);ticks(m,725);m.hurt(a,b,50,'body',GUNS.ak47);assert.equal(b.slow,GUNS.ak47.tag);const raw=b.jolt;b.jolt=0;b.armor=100;m.hurt(c,b,10,'body',GUNS.ak47);assert.ok(b.jolt<raw)
 const far=slow=>{const p={x:0,y:0,z:28,vx:0,vz:0,vy:0,ground:true,gun:'ak47',slow};for(let i=0;i<20;i++)walk(p,{yaw:0,keys:1},m.map);return 28-p.z};assert.ok(far(.4)<far(1)*.75)
 b.hp=0;assert.ok(m.credit(c,b,GUNS.ak47));assert.deepEqual([c.k,a.a,c.a],[1,1,0])
})
test('Knives slash, stab, need reach and kill from behind',()=>{
 let {m,a,b}=face('knife',1.4);ticks(m,1,a,{shoot:true});assert.equal(b.hp,60)
 ticks(m,40,a);ticks(m,1,a,{zoom:true});assert.equal(b.hp,0);assert.equal(a.cash,4200+1500+3250,'kill and round reward')
 ;({m,a,b}=face('knife',1.4));b.yaw=0;ticks(m,1,a,{zoom:true});assert.equal(b.hp,0);assert.equal(m.events.findLast(e=>e.kind==='shot').behind,true)
 ;({m,a,b}=face('knife',3));ticks(m,1,a,{shoot:true});assert.equal(b.hp,100)
})
test('Armor softens hits, helmets protect heads, shotguns fire pellets',()=>{
 const hit=(gear,part)=>{const {m,a,b}=face('ak47');Object.assign(b,gear);const n=m.hurt(a,b,36*(part==='head'?4:1),part);return n}
 assert.equal(hit({},'body'),36);assert.equal(hit({armor:100},'body'),28);assert.equal(hit({armor:100},'head'),100)
 const {m,a,b}=face('mac10');b.armor=100;assert.equal(m.hurt(a,b,60,'head'),60);b.hp=100;b.helmet=true;assert.equal(m.hurt(a,b,60,'head'),Math.round(60*GUNS.mac10.pen))
 const x=face('nova',3);ticks(x.m,1,x.a,{shoot:true});const e=x.m.events.findLast(e=>e.kind==='shot');assert.equal(e.marks.length,8);assert.ok(e.damage>26)
})
test('Shotguns load one shell at a time and can fire mid-reload',()=>{
 const {m,a}=face('nova',20);a.bag[1].ammo=5;m.action(a,'reload');ticks(m,35,a);assert.equal(a.bag[1].ammo,6);assert.ok(a.reload>0)
 ticks(m,1,a,{shoot:true});assert.equal(a.bag[1].ammo,5);assert.equal(a.reload,0)
})
test('Player models are clean, light at a distance and follow their skeleton',async()=>{
 const {bodies}=await import('./public/body.mjs')
 for(const team of [0,1]){
  const [near,mid,far]=bodies(team)
  for(const [g,most] of [[near,90000],[mid,23000],[far,4700]]){
   const {position:p,normal:n,skinWeight:w,skinIndex:b}=g.attributes
   assert.ok(g.index.count/3<most,'triangles '+g.index.count/3)
   assert.ok([...p.array,...n.array].every(Number.isFinite))
   assert.ok(g.index.array.every(i=>i<p.count))
   for(let i=0;i<p.count;i++){
    assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<.001,'weights at '+i)
    assert.ok([0,1,2,3].every(k=>b.getComponent(i,k)<25)&&p.getY(i)>-.02&&p.getY(i)<1.86)
   }
  }
 }
})
test('Hands stay on the arms and wrists never fold, with every weapon and menu idle',async()=>{
 const pixels=new Uint8ClampedArray(1<<22),one=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='data'?pixels:one,apply:()=>one,set:()=>true}),blank=()=>one,kept=[globalThis.document,globalThis.matchMedia]
 globalThis.document={createElement:()=>({getContext:()=>blank()}),createElementNS:()=>({getContext:()=>blank()})};globalThis.matchMedia=()=>({matches:false})
 try{
  const {Body}=await import('./public/body.mjs'),{Hall,IDLES}=await import('./public/hall.mjs'),T=await import('./public/three.module.min.js'),scene=new T.Scene(),body=new Body(scene,0)
  const base={id:0,team:0,skin:'',gloves:'',x:0,y:0,z:0,yaw:0,pitch:0,hp:100,ground:true,sit:0,bag:{}},check=(b,q,name,most)=>{
   for(let i=0;i<12;i++)b.pose({...base,...q},.05,i*.05,!i,1)
   const {info,hand}=b.gun,w=b.weapon,at=p=>p.applyQuaternion(w.quaternion).add(w.position)
   for(const [s,fore,palm,wrist] of [['left',4,13,at(info.leftWrist.clone().applyQuaternion(hand.quaternion).add(hand.position))],['right',6,14,at(info.rightWrist.clone())]]){
    // The hand may roll with the forearm, so only the bend counts: the angle between the arm and the hand.
   const F=b.bones[fore],P=b.bones[palm],q=w.quaternion.clone(),axis=(s==='left'?info.leftAxis:info.rightAxis).clone();if(s==='left')q.multiply(hand.quaternion);const angle=axis.applyQuaternion(q).angleTo(P.position.clone().sub(F.position))*180/Math.PI
    assert.ok(angle<most,name+' bends the '+s+' wrist '+angle.toFixed());assert.ok(P.position.distanceTo(wrist)<.02,name+' '+s+' hand is '+(P.position.distanceTo(wrist)*100).toFixed(1)+' cm off the arm')
   }
  }
  for(const gun of Object.keys(GUNS)){check(body,{gun},gun,56);check(body,{gun,sit:1},gun+' crouched',56);check(body,{gun,pitch:.8},gun+' up',56);check(body,{gun,pitch:-.9},gun+' down',75)}
  // Working on the charge, for both teams. Nothing may turn to NaN, and hands stay near the body's front.
  for(const team of [0,1])for(const gun of ['ak47','glock','elite','knife','hands'])for(const sit of [0,1]){
   const b=new Body(scene,team);for(let i=0;i<30;i++)b.pose({...base,team,gun,sit,use:.1+i*.1},.05,i*.05,!i,1)
   for(const n of [4,6,13,14])assert.ok(['x','y','z'].every(k=>Number.isFinite(b.bones[n].position[k])),gun+' working, joint '+n)
  }
  for(const [kind,gun] of [['long','ak47'],['long','awp'],['pistol','deagle'],['knife','knife']])for(const [name,[long,can]] of Object.entries(IDLES))if(can(kind))for(let t=0;t<long;t+=.2){
   const h={act:name,since:t,rest:9,done:'',who:{team:0}},idle=Hall.prototype.stance.call(h,kind,0,t);check(body,{gun,idle,pitch:(kind==='knife'?0:-.42)+idle.raise},name+' with '+gun+' at '+t.toFixed(1),75)
  }
 }finally{[globalThis.document,globalThis.matchMedia]=kept}
})
test('Gloves drop from cases, everyone starts with one legendary pair, and hands can be empty',()=>{
 const gloves=Object.values(SKINS).filter(s=>s.gun==='hands'),gift=gloves.filter(s=>s.gift),p=new Lockers().get('c'.repeat(32))
 assert.equal(gift.length,1);assert.equal(TIERS[gift[0].tier].name,'Legendary');assert.equal(p.equipped.hands,gift[0].id)
 for(let t=0;t<TIERS.length;t++)assert.ok(gloves.some(s=>s.tier===t&&!s.gift),'no gloves in tier '+t)
 const won=new Set();for(let i=0;i<6000;i++)won.add(roll('monarch'))
 assert.ok(gloves.some(s=>won.has(s.id)));assert.ok(!won.has(gift[0].id))
 const {m,a,b}=pair();ticks(m,740);m.action(a,9);assert.equal(a.gun,'hands');ticks(m,60,a,{shoot:true});assert.equal(a.gun,'hands');assert.equal(b.hp,100)
 m.action(a,6);assert.equal(a.gun,'hands','6 is still the HE grenade');m.action(a,3);assert.equal(a.gun,'knife')
})
test('Practice never ends, refills, respawns and lets bots be switched off',()=>{
 const m=new Match('practice'),a=m.join('Solo',0),bots=()=>m.people.filter(p=>p.bot);let paid=0;m.reward=()=>paid++
 assert.equal(m.phase,'live');assert.equal(bots().length,5);assert.ok(bots().every(p=>p.team===1))
 m.adjust({bots:false,damage:false,junk:1,ammo:'no'});assert.equal(bots().length,0);assert.deepEqual([m.free.ammo,m.free.junk],[true,undefined])
 ticks(m,60*130);assert.equal(m.phase,'live')
 m.buy(a,'ak47');m.buy(a,'frag');assert.equal(a.gun==='ak47'||a.bag[1].id==='ak47',true)
 m.action(a,6);ticks(m,60,a,{shoot:true});ticks(m,90,a);assert.equal(a.nades.frag,1,'grenades refill')
 m.adjust({bots:true,attack:false,damage:true});assert.equal(bots().length,5);const at=bots().map(p=>[p.x,p.z]);ticks(m,120,a);assert.deepEqual(bots().map(p=>[p.x,p.z]),at)
 for(const p of [...bots(),a])p.alive=false
 ticks(m,60*4);assert.ok(m.people.every(p=>p.alive));assert.equal(m.phase,'live');assert.equal(paid,0);assert.ok(a.bag[1],'keeps guns')
 JSON.stringify(m.snapshot());m.leave(a);assert.equal(m.phase,'idle')
 const real=new Match('bots');real.join('A',0);real.adjust({bots:false});assert.equal(real.people.length,10)
})
test('Every match gets a sky that suits its map, and only a valid one can be set',()=>{
 for(const map of Object.keys(MAPS)){let last=null;for(let i=0;i<200;i++){const air=climate(map,last);assert.ok(validAir(map,air));if(last)assert.notDeepEqual(air,last);last=air}assert.ok(CLIMATE[map].times.length>1&&CLIMATE[map].weather.length>3)}
 for(const time of Object.keys(TIMES))for(const weather of Object.keys(WEATHER))assert.ok(validAir('stadium',{time,weather}),'Stadium at '+time+' in '+weather)
 assert.ok(Object.values(CLIMATE).every(c=>c.weather.includes('snow')))
 const {m}=pair();assert.ok(validAir(m.mapId,m.snapshot().r.air))
 m.choose('relay');m.air={time:'day',weather:'clear'}
 for(const bad of [null,'rain',{},{time:'day'},{time:'day',weather:'storm'},{time:'constructor',weather:'clear'},{time:['day'],weather:'clear'}])assert.equal(m.weather(bad),false)
 assert.equal(m.weather({time:'dusk',weather:'snow',junk:1}),true);assert.deepEqual(m.air,{time:'dusk',weather:'snow'})
})
test('The live event runs only on its map, freezes play and ends the match',()=>{
 for(const mode of ['duel','bots','practice']){
  const m=new Match(mode);m.choose('relay');assert.equal(m.finale(),false,'nobody is playing')
  const a=m.join('A',0),b=mode==='duel'?m.join('B',1):null;assert.equal(m.finale(),false,'wrong map')
  m.reset();m.choose(EVENT.map);const p=m.join('A',0),q=mode==='duel'?m.join('B',1):null;let paid=0;m.reward=()=>paid++
  if(mode!=='practice')ticks(m,60*13);assert.equal(m.phase,'live');assert.equal(m.finale(),true);assert.equal(m.finale(),false,'one at a time')
  const at=m.people.map(o=>[o.x,o.z,o.hp]),cash=p.cash,gun=p.gun
  m.buy(p,'ak47');m.action(p,3);m.adjust({bots:false});ticks(m,120,p,{keys:1,shoot:true})
  assert.deepEqual(m.people.map(o=>[o.x,o.z,o.hp]),at);assert.deepEqual([p.cash,p.gun],[cash,gun]);assert.equal(m.join('Late',-1),null)
  const left=m.snapshot().r.left;assert.ok(left>EVENT.time-3&&left<EVENT.time)
  if(q){m.leave(q);assert.equal(m.phase,'event','one player leaving does not stop it')}
  assert.equal(m.ended,false);ticks(m,60*EVENT.time);assert.equal(m.ended,true);assert.equal(paid,0)
  m.reset();assert.deepEqual([m.phase,m.ended,m.people.length],['idle',false,0])
 }
})
test('Small updates rebuild the full snapshot, including joins and leaves',()=>{
 const m=new Match('bots');m.choose('relay');const a=m.join('A',0),r=new Unpacker(),copy=v=>JSON.parse(JSON.stringify(v));let old=null,small=0,full=0
 assert.equal(r.read({d:1,r:{},ids:[],players:[],events:[]}),null,'a change needs something to change')
 for(let i=0;i<60*20;i++){
  if(i===300)m.join('B',1);if(i===500)m.leave(m.humans[1]);if(i===700)m.weather({time:'dusk',weather:'snow'})
  ticks(m,1,a,{keys:1,yaw:i/50,shoot:i%40<20});const now=copy(m.snapshot()),packet=copy(old?changes(now,old):now),got=r.read(packet);assert.deepEqual(got,now);if(old){small+=JSON.stringify(packet).length;full+=JSON.stringify(now).length}old=now
 }
 assert.ok(small<full*.35,'changes are much smaller: '+(small/full).toFixed(2))
})
test('Other players play back evenly through jitter, and never far in the past',()=>{
 const p=new Playback(),line=[];for(let i=0;i<400;i++)line.push([1000+i*1000/60+20+(i*7919%13),i/60])
 let now=1000,k=0,last=null,worst=0,gone=0
 for(let f=0;f<380;f++){now+=1000/60;while(k<line.length&&line[k][0]<=now){const t=line[k][1];p.push(t,[{id:1,alive:true,x:t*6,y:0,z:0,yaw:3.1+t,pitch:0}],now);k++}
  p.step(now,1/60);if(!p.list.length)continue;const [q]=p.show([{id:1,alive:true,x:0,y:0,z:0,yaw:0,pitch:0}],0);if(f>80){worst=Math.max(worst,Math.abs(q.x-last-.1));gone=Math.max(gone,p.list.at(-1).t-p.view)}last=q.x}
 assert.ok(worst<.03,'steady steps '+worst);assert.ok(gone<.08,'delay '+gone)
 assert.equal(p.show([{id:0,alive:true,x:9}],0)[0].x,9,'you are never delayed')
})
test('Shots hit where the shooter saw the target, within a quarter second',()=>{
 for(const [back,hit] of [[.15,true],[0,false],[.6,false],[NaN,false]]){
  const {m,a,b}=pair();ticks(m,60*13);assert.equal(m.phase,'live');m.map.boxes.length;Object.assign(a,{x:0,y:0,z:m.map.D-4.4});b.y=0
  b.history=[];for(let i=16;i>=0;i--)b.history.push({t:m.time-i/60,x:i>=8&&i<=10?0:9,y:0,z:a.z-3,duck:false});Object.assign(b,{x:9,z:a.z-3,hp:100})
  a.cmd={...a.cmd,view:Number.isNaN(back)?null:m.time-back};const q=m.past(a,b);assert.equal(q.x===0,hit,'looking '+back+' s back')
 }
})
test('Every control can be moved, and no key ever does two things',()=>{
 for(const k of ['KeyL','Backquote','Mouse3','WheelUp','ControlLeft','F1','NumpadAdd'])assert.ok(bindable(k),k)
 for(const k of ['Escape','Delete','F5','F11','MetaLeft','',null,7,'<b>','a'])assert.ok(!bindable(k),String(k))
 const d=defaults(),all=o=>Object.values(o).flat().filter(Boolean),ids=ACTIONS.flatMap(([,l])=>l.map(a=>a[0]))
 assert.equal(new Set(all(d)).size,all(d).length);assert.equal(new Set(ids).size,ids.length);assert.deepEqual(d.crouch,['KeyC',''],'crouch is never Ctrl by itself');assert.ok(!all(d).some(k=>/^Control/.test(k)))
 const a=assign(d,'jump',1,'WheelDown');assert.equal(a.lost,'next');assert.deepEqual(a.binds.jump,['Space','WheelDown']);assert.deepEqual(a.binds.next,['','']);assert.deepEqual(d.next,['WheelDown',''],'the old keys are untouched')
 assert.deepEqual(assign(d,'jump',1,'Space').binds.jump,['','Space']);assert.deepEqual(assign(d,'fire',0,'').binds.fire,['',''])
 const c=cleanBinds({fire:['KeyC','<x>'],reload:'KeyR',evil:['KeyZ'],crouch:['KeyC','']});assert.deepEqual(c.fire,['','']);assert.deepEqual(c.crouch,['KeyC','']);assert.deepEqual(c.reload,['KeyR','']);assert.ok(!c.evil)
 for(const junk of [null,7,'x',[],{fire:null}])assert.deepEqual(cleanBinds(junk),d)
 assert.deepEqual([keyName('KeyL'),keyName('Mouse0'),keyName('Mouse3'),keyName('Digit4'),keyName('Backquote')],['L','Mouse 1','Mouse 4','4','`'])
})
test('The mouse can always be freed and taken back, even when the browser refuses at first',async()=>{
 // A browser that behaves like Chrome: answers late, refuses for 1.25 s after Esc, and may lack raw input.
 let clock=0,jobs=[];const later=(f,t=0)=>jobs.push([clock+t,f]),flush=()=>new Promise(d=>setImmediate(d))
 const pass=async t=>{const end=clock+t;for(;;){await flush();jobs.sort((a,b)=>a[0]-b[0]);if(!jobs.length||jobs[0][0]>end)break;const [at,f]=jobs.shift();clock=Math.max(clock,at);f()}clock=end}
 const rig=({raw=true,never=false,old=false}={})=>{
  const on={},doc={pointerLockElement:null,cool:0,asked:0,addEventListener:(k,f)=>on[k]=f,exitPointerLock:()=>later(()=>{if(doc.pointerLockElement){doc.pointerLockElement=null;on.pointerlockchange()}},8)}
  const el={requestPointerLock(o){doc.asked++;const p=new Promise((yes,no)=>later(()=>{
   const why=never?'SecurityError':o?.unadjustedMovement&&!raw?'NotSupportedError':clock<doc.cool?'SecurityError':''
   if(why){on.pointerlockerror();const e=Error(why);e.name=why;no(e)}else{doc.pointerLockElement=el;on.pointerlockchange();yes()}
  },8));if(old){p.catch(()=>{});return}return p}}
  const seen={lost:0,hopeless:0},m=new Mouse(el,{raw:()=>true,lost:()=>seen.lost++,hopeless:()=>seen.hopeless++},doc,later)
  return {m,doc,seen,esc(){doc.pointerLockElement=null;doc.cool=clock+1250;on.pointerlockchange()}}
 }
 for(const o of [{},{raw:false},{old:true}]){
  const {m,doc,seen,esc}=rig(o);m.take();await pass(50);assert.ok(m.locked&&!m.dragging,JSON.stringify(o))
  for(let i=0;i<6;i++){m.toggle();await pass(50);assert.equal(m.locked,i%2===1,'toggle '+i)}
  // Resume straight after Esc: refused at first, then it works by itself. This used to leave the lock key dead.
  esc();assert.deepEqual([m.locked,seen.lost],[false,1]);m.take();await pass(60);assert.ok(!m.locked&&!m.aims);await pass(2500);assert.ok(m.locked&&!m.dragging)
  // Pressing twice before the browser answers ends where you asked.
  m.toggle();m.toggle();await pass(60);assert.ok(m.locked);m.toggle();await pass(60);assert.ok(!m.locked&&!m.want)
  m.take();m.give();await pass(60);assert.ok(!m.locked,'a late lock is given back');assert.equal(seen.lost,1)
  // Pressing again during the retries asks at once.
  m.take();await pass(50);esc();m.take();await pass(60);const n=doc.asked;m.toggle();assert.equal(doc.asked,n+1);await pass(3000);assert.ok(m.locked);assert.equal(seen.hopeless,0)
 }
 // Only a browser that never agrees ends up aiming by dragging.
 const {m,seen}=rig({never:true});m.take();await pass(4000);assert.ok(!m.aims);m.take();await pass(4000);assert.ok(m.dragging);assert.equal(seen.hopeless,1)
 m.give();assert.ok(!m.aims);m.take();await pass(4000);assert.ok(m.dragging)
})
test('Settings survive an update, and broken ones fall back',()=>{
 const p=cleanPrefs({sensitivity:100,volume:30,fov:80,resolution:75,lockKey:'KeyV',cross:{size:3},muted:true})
 assert.ok(Math.abs(p.sens*TURN-.0022)<2e-6,'aim feels the same as before');assert.equal(p.raw,false);assert.deepEqual([p.volume,p.fov,p.resolution,p.muted],[30,80,75,true]);assert.equal(p.binds.mouse[0],'KeyV');assert.deepEqual(p.cross,{size:3});assert.ok(!('lockKey' in p)&&!('sensitivity' in p))
 assert.deepEqual(cleanPrefs(p),p,'reading twice changes nothing')
 const bad=cleanPrefs({volume:'loud',fov:9999,shadows:'constructor',limit:7,aa:'no',sens:NaN,hud:null});assert.deepEqual([bad.volume,bad.fov,bad.shadows,bad.limit,bad.aa,bad.sens,bad.hud],[45,95,'high',0,true,5.73,100])
 for(const junk of [null,[],'x'])for(const [k,v] of Object.entries(USUAL))assert.equal(cleanPrefs(junk)[k],v)
 assert.equal(presetOf(USUAL),'high');for(const n in PRESETS)assert.equal(presetOf(cleanPrefs(PRESETS[n])),n)
})
test('Main menu settings show the side, weapon and map you pick',()=>{
 const p=cleanPrefs({lobbyTeam:'raider',lobbyMap:'relay',lobbyGun:'zeus',lobbyBlur:3,lobbyXmas:false});assert.deepEqual(LOBBY.map(r=>p[r[0]]),['raider','auto','relay','auto',false])
 assert.deepEqual(Object.keys(LOBBY.find(r=>r[0]==='lobbyMap')[3]),['auto',...Object.keys(MAPS)])
 const owned={m4a4:'m4a4-temukau',usp:'usp-starforge',knife:'knife-karambit-astral'},see=(lobbyTeam,lobbyGun,e=owned)=>showpiece(e,{lobbyTeam,lobbyGun})
 assert.equal(see('warden','primary'),'m4a4');assert.equal(see('raider','primary'),'ak47','never a gun the other side owns');assert.equal(see('raider','pistol'),'glock');assert.equal(see('warden','pistol'),'usp');assert.equal(see('auto','knife',{}),'knife')
 for(const t of ['auto','raider','warden'])for(const g of ['auto','primary','pistol','knife'])for(const e of [{},owned,{ak47:'gone'}]){const id=see(t,g,e);assert.ok(GUNS[id]);if(t!=='auto')assert.ok([undefined,+(t==='warden')].includes(GUNS[id].team))}
})
test('Your own shots are shown once: guessed first, then confirmed',()=>{
 const t=new Trigger(),g=GUNS.ak47,me={reload:0,bag:{1:{ammo:3}}};let shown=0,now=0;const run=(n,shoot=true,free=true)=>{for(let i=0;i<n;i++){now+=1000/60;if(t.step(1/60,me,g,shoot,free,now))shown++}}
 run(48);assert.equal(shown,0,'still drawing the gun');run(5);assert.equal(shown,1);run(30);assert.equal(shown,3,'stops when the magazine is empty')
 assert.deepEqual([t.confirm(g),t.confirm(g),t.confirm(g),t.confirm(g)],[true,true,true,false])
 me.bag[1].ammo=30;me.reload=1;run(30);assert.equal(shown,3);me.reload=0;run(30,true,false);assert.equal(shown,3,'not while frozen')
 const s=new Trigger(),pistol=GUNS.glock,you={reload:0,bag:{2:{ammo:20}}};let n=0;for(let i=0;i<90;i++)if(s.step(1/60,you,pistol,i>40,true,i))n++;assert.equal(n,1,'one shot for each click')
})
test('After a round the living can walk and swap weapons with the fallen',()=>{
 const {m,a,b}=pair();ticks(m,60*13);b.bag[1]=newGun('awp');b.gun='awp';b.hp=0;m.fall(b);ticks(m,2);assert.equal(m.drops.length,1);assert.equal(m.phase,'over');assert.ok(m.until-m.time>6.9&&m.until-m.time<=7)
 const z=a.z;ticks(m,20,a,{keys:1});assert.ok(Math.abs(a.z-z)>.5,'can walk')
 const ammo=a.bag[2].ammo;ticks(m,20,a,{shoot:true});assert.equal(a.bag[2].ammo,ammo,'cannot shoot')
 ticks(m,2,a,{use:true});assert.equal(a.bag[1],undefined,'too far away')
 Object.assign(a,{x:m.drops[0].x+1.5,z:m.drops[0].z,y:0});ticks(m,2,a,{});assert.equal(a.bag[1],undefined,'not close enough to walk over');ticks(m,5,a,{use:true});assert.equal(a.bag[1].id,'awp');assert.equal(a.gun,'awp');assert.equal(b.bag[1],undefined);m.snapshot()
 ticks(m,60*7);assert.equal(m.phase,'buy');assert.equal(a.bag[1].id,'awp','kept');assert.equal(b.bag[1],undefined)
})
test('A swapped finish stays with the gun, including a bare gun, and never changes the locker',()=>{
 const {m,a,b}=pair(),skin=()=>m.snapshot().players.find(p=>p.id===a.id).skin
 const id='m4a4',art='m4a4-temukau'
 b.skins[id]=art;b.bag[1]=newGun(id);a.bag[1]=newGun('awp')
 ticks(m,780);b.hp=0;m.fall(b);ticks(m,2);Object.assign(a,{x:m.drops[0].x,z:m.drops[0].z})
 assert.ok(m.take(a));assert.equal(skin(),art);assert.deepEqual(a.skins,{})
 assert.equal(m.drops[0].skin,'')
 assert.ok(m.take(a));assert.equal(skin(),'');assert.ok(m.take(a));assert.equal(skin(),art)
 m.action(a,2);assert.equal(skin(),'');m.action(a,1);assert.equal(skin(),art)
 ticks(m,421);assert.equal(m.phase,'buy');assert.equal(skin(),art)
 a.cash=12000;m.buy(a,'ak47');assert.equal(skin(),'');assert.ok(m.refund(a,'ak47'));assert.equal(skin(),art)
 a.alive=false;m.spawn(a);assert.equal(a.bag[1],undefined)
 a.skins[id]=art;delete b.skins[id];b.bag[1]=newGun(id);b.hp=0;m.fall(b);m.phase='over'
 Object.assign(a,{x:m.drops.at(-1).x,z:m.drops.at(-1).z});assert.ok(m.take(a));assert.equal(skin(),'');assert.equal(a.skins[id],art)
})
test('Purchases can be undone until the menu is reopened or the round starts',()=>{
 const {m,a}=pair();a.cash=12000;const start=a.bag[2].id,back=()=>m.snapshot().players.find(p=>p.id===a.id).back
 for(const id of ['armor','helmet','frag','zeus'])m.buy(a,id);const [one,two]=a.loadout[a.team].rifle.filter(id=>GUNS[id].slot===1);m.buy(a,one);m.buy(a,two)
 assert.equal(m.refund(a,'armor'),false,'the helmet goes first');assert.equal(m.refund(a,one),false,'replaced')
 assert.ok(m.refund(a,two));assert.equal(a.bag[1].id,one);assert.ok(m.refund(a,one));assert.equal(a.bag[1],undefined);assert.equal(a.gun,start)
 for(const id of ['helmet','armor','frag','zeus'])assert.ok(m.refund(a,id),id);assert.equal(a.cash,12000);assert.equal(a.armor,0);assert.equal(a.helmet,false);assert.equal(a.nades.frag,0);assert.equal(a.bag[4],undefined);assert.equal(m.refund(a,'frag'),false);assert.equal(m.refund(a,'__proto__'),false)
 m.buy(a,one);assert.deepEqual(back(),[one]);a.bought=[];assert.equal(m.refund(a,one),false);m.buy(a,'frag');ticks(m,60*13);assert.equal(m.phase,'live');assert.deepEqual(back(),[]);assert.equal(m.refund(a,'frag'),false)
})
test('Song links are read strictly and rebuilt from their id',()=>{
 const yes={'https://youtu.be/dQw4w9WgXcQ?si=x':'youtube','https://music.youtube.com/watch?v=dQw4w9WgXcQ&list=a':'youtube','youtube.com/shorts/dQw4w9WgXcQ':'youtube','https://open.spotify.com/intl-de/track/4uLU6hMCjMI75M1A2tKUQC?si=1':'spotify','spotify:album:4uLU6hMCjMI75M1A2tKUQC':'spotify'}
 for(const [link,src] of Object.entries(yes)){const s=readLink(link);assert.equal(s?.src,src,link);assert.deepEqual(readLink(songUrl(s)),s)}
 for(const link of ['','lofi beats','https://evil.example/watch?v=dQw4w9WgXcQ','https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ','https://youtube.com/watch?v=<b>','javascript:alert(1)','https://soundcloud.com/forss/flickermood','https://open.spotify.com/user/4uLU6hMCjMI75M1A2tKUQC'])assert.equal(readLink(link),null,link)
 assert.ok(!validSong({src:'constructor',id:'a'}))
})
test('Song search uses the host keys, caches answers and never leaks them',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'faultline-')),file=join(dir,'music.json'),calls=[]
 const get=async url=>{calls.push(url);const body=url.includes('oembed')?{title:'Named',author_name:'Someone',thumbnail_url:'http://plain.example/a.jpg'}:url.includes('token')?{access_token:'tok',expires_in:3600}:url.includes('googleapis')?{items:[{id:{videoId:'dQw4w9WgXcQ'},snippet:{title:'A &amp; B &#39;live&#39;',channelTitle:'C',thumbnails:{medium:{url:'https://i.ytimg.com/a.jpg'}}}},{id:{videoId:'bad'},snippet:{title:'x',channelTitle:'y'}}]}:url.includes('spotify')?{tracks:{items:[{id:'4uLU6hMCjMI75M1A2tKUQC',name:'S',artists:[{name:'D'},{name:'E'}],album:{images:[]}}]}}:{};return {ok:true,json:async()=>body}}
 try{
  const j=new Jukebox(file,get);assert.equal((await j.search('youtube','x')).error,'setup');assert.equal(calls.length,0)
  writeFileSync(file,JSON.stringify({youtubeKey:'SECRET',spotifyId:'i',spotifySecret:'SECRET'}))
  const y=await j.search('youtube','  Song '),s=await j.search('spotify','song')
  assert.deepEqual(y.list,[{src:'youtube',id:'dQw4w9WgXcQ',title:"A & B 'live'",by:'C',art:'https://i.ytimg.com/a.jpg'}]);assert.equal(s.list[0].by,'D, E');assert.equal(await j.search('soundcloud','song'),null)
  assert.ok(!JSON.stringify([y,s]).includes('SECRET'));const n=calls.length;await j.search('youtube','song');assert.equal(calls.length,n)
  assert.equal(await j.search('constructor','x'),null);assert.equal(await j.search('youtube',{}),null);assert.equal(await j.name('https://evil.example/'),null)
  const named=await j.name('https://youtu.be/dQw4w9WgXcQ');assert.equal(named.title,'Named');assert.equal(named.art,'')
 }finally{rmSync(dir,{recursive:true})}
})
test('Gun grips reach the trigger and the support fingers curl up the far side',()=>{
 for(const [id,g] of Object.entries(GUNS)){
  if(g.slot>2)continue
  const {right,left}=fit(id),[u,v]=right.trigger
  const points=(name,size)=>hand(poseOf(name,size),1,'low')[0].geo.attributes.position.array
  const p=points('grasp',right)
  let gap=Infinity
  for(let i=0;i<p.length;i+=3)gap=Math.min(gap,Math.hypot(p[i]*100,p[i+1]*100-v,-p[i+2]*100-u))
  assert.ok(gap<1,id+' trigger gap '+gap)
  if(left?.bottom==null)continue
  const a=points('support',left)
  let around=0
  for(let i=0;i<a.length;i+=3)if(a[i]*100<-left.W&&a[i+1]*100>1.5)around++
  assert.ok(around>12,id+' support hand')
 }
})
test('Weapon sway follows the view, settles, and starts fresh on another player',()=>{
 const v={swayX:0,swayY:0,dip:0,fall:0,turned:null,airborne:false},step=(me,dt=1/60)=>Viewmodel.prototype.weight.call(v,me,dt,1),me={id:1,yaw:0,pitch:0,ground:true}
 for(let i=0;i<20;i++){me.yaw+=.05;step(me)}
 assert.ok(v.swayX>1&&v.swayX<=7)
 for(let i=0;i<120;i++)step(me)
 assert.ok(Math.abs(v.swayX)<.01)
 me.ground=false;for(let i=0;i<40;i++)step(me)
 me.ground=true;let low=0;for(let i=0;i<150;i++){step(me);low=Math.min(low,v.dip)}
 assert.ok(low<-.01&&low>-.12,'landing dip '+low);assert.ok(Math.abs(v.dip)<.002)
 // A slow frame must not throw the weapon off screen, nor a new player's angles.
 me.ground=false;step(me,.4);me.ground=true;step(me,.4);assert.ok(Math.abs(v.dip)<.2)
 assert.deepEqual(step({id:2,yaw:9,pitch:1,ground:true},1/60).slice(0,2),[0,0])
})
test('Bullet marks lie flat on the wall, floor or crate that was hit',()=>{
 const f=(mapId,p)=>World.prototype.facing.call({mapId},p,{x:9,y:9,z:9}),n=v=>[v.x,v.y,v.z]
 for(const id of Object.keys(MAPS)){
  assert.deepEqual(n(f(id,{x:0,y:0,z:0})),[0,1,0])
  assert.deepEqual(n(f(id,{x:5,y:3,z:-29})),[0,0,1]);assert.deepEqual(n(f(id,{x:-27,y:3,z:5})),[1,0,0])
 }
})
test('Hands bend without breaking, mirror cleanly and close around a grip without cutting into it',()=>{
 const rest={...frame([1,0,0],[0,1,0]),at:[0,0,0],q:relaxed()},hit=upright(1.6,1.6,1.3),held=close({...frame([1,.1,.2],[0,1,0]),at:[-11,-1,.8],q:relaxed()},hit)
 for(const kind of ['glove','bare','low'])for(const o of [rest,held,mixPose(rest,held,.5)]){
  const [a,b]=[1,-1].map(s=>hand(o,s,kind)[0].geo.attributes.position.array);assert.ok(a.every(Number.isFinite))
  for(let i=0;i<a.length;i+=300)assert.ok(Math.abs(a[i]+b[i])<1e-6&&a[i+1]===b[i+1])
 }
 const p=hand(held,1,'glove')[0].geo.attributes.position.array;let deep=0,front=0;for(let i=0;i<p.length;i+=3){const u=-p[i+2]*100,x=p[i]*100;deep=Math.min(deep,hit([u,0,x]));if(u>1.6&&x<0)front++}
 assert.ok(deep>-.55,'fingers sink '+deep);assert.ok(front>50,'fingers never reach around')
})
test('Only the host PC can give out skins and cases',async()=>{
 const l=new Lockers(),p=l.get('d'.repeat(32)),drop=Object.values(SKINS).find(s=>!s.gift),gift=Object.values(SKINS).find(s=>s.gift)
 assert.ok(l.grant(p,drop.id)&&l.grant(p,undefined,'relay',10));assert.deepEqual([p.skins[drop.id],p.cases.relay],[1,10])
 for(const a of [[gift.id],['constructor'],[{}],[undefined,'field',1],[undefined,'relay',-1],[undefined,'relay',1e9],[undefined,'relay',.5],[undefined,'toString',1]])assert.equal(l.grant(p,...a),false)
 for(const s of [drop,gift]){assert.ok(l.grant(p,s.id,undefined,1,true));assert.deepEqual([p.equipped[s.gun],p.skins[s.id]],[s.id,1])};assert.equal(l.grant(p,'constructor',undefined,1,true),false)
 const dir=mkdtempSync(join(tmpdir(),'faultline-')),port=18799,host=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,DATA_DIR:dir}}),W=createRequire(import.meta.url)('./socket.cjs').WebSocket
 try{
  await new Promise((ok,no)=>{host.stdout.on('data',d=>{if(String(d).includes('Play here'))ok()});host.on('exit',()=>no(Error('host stopped')))})
  const ask=localAddress=>new Promise((ok,no)=>{const s=new W('ws://127.0.0.1:'+port+'/play',{origin:'http://127.0.0.1:'+port,localAddress}),got=[];s.on('error',no);s.on('open',()=>{s.send(JSON.stringify({type:'hello',token:localAddress==='127.0.0.1'?'e'.repeat(32):'f'.repeat(32)}));s.send(JSON.stringify({type:'dev',skin:drop.id}));setTimeout(()=>{s.close();ok(got)},400)});s.on('message',m=>got.push(JSON.parse(m)))})
  const mine=await ask('127.0.0.1');assert.ok(mine.some(m=>m.type==='dev'));assert.equal(mine.filter(m=>m.type==='locker').at(-1).skins[drop.id],1)
  // Other loopback addresses stand in for a friend's PC.
  const theirs=await ask('127.0.0.2');assert.ok(!theirs.some(m=>m.type==='dev'));assert.equal(theirs.filter(m=>m.type==='locker').at(-1).skins[drop.id],undefined)
 }finally{host.removeAllListeners('exit');host.kill();await new Promise(ok=>host.on('exit',ok));rmSync(dir,{recursive:true,force:true})}
})

test('Movement has weight: it builds up, stops fast on the opposite key, and turns in the air',()=>{
 const map={boxes:[]},fresh=()=>({x:0,y:0,z:0,vy:0,vx:0,vz:0,ground:true,gun:'hands'}),v=p=>Math.hypot(p.vx,p.vz),go=(p,n,keys,yaw=0)=>{for(let i=0;i<n;i++)walk(p,{keys,yaw},map);return p}
 const first=v(go(fresh(),6,1)),p=go(fresh(),90,1);assert.ok(first>2&&first<5);assert.ok(Math.abs(v(p)-7.2)<.01)
 const until=keys=>{const q={...p};let n=0;while(v(q)>7.2*.34&&n<200){go(q,1,keys);n++}return n};assert.ok(until(2)*2<=until(0),'the opposite key stops you sooner')
 const hop=go({...p},45,65);assert.ok(v(hop)>7.1,'a hop keeps its speed');const turn=go({...p},1,64);for(let i=0;i<40;i++)go(turn,1,8,Math.PI/2*i/40);assert.ok(turn.vx>5&&v(turn)>=7.2,'air strafing turns without losing speed')
 for(let i=0,yaw=0;i<900;i++){const side=(i/45|0)%2,was=p.ground;yaw+=side?-.035:.035;go(p,1,(was?64:0)|(side?4:8),yaw);if(was)assert.ok(v(p)<=7.2*1.1+.9,'hopping never runs away')}
 const wall={boxes:[{x:0,z:-3,l:-50,r:50,t:-4,b:-2,h:3}]},w=fresh();for(let i=0;i<120;i++)walk(w,{keys:9,yaw:0},wall);assert.equal(w.vz,0);assert.ok(w.vx>4.5,'you slide along walls')
})
test('Rounded positions never push a player through a wall',()=>{
 const round=v=>Math.round(v*1000)/1000
 for(const map of Object.values(MAPS))for(const b of map.boxes)for(const [x,z] of [[b.l-.35,b.t-.1],[b.r+.35,b.b+.1],[b.l+.1,b.t-.35],[b.r-.1,b.b+.35],[b.l-.35,b.z],[b.x,b.b+.35]])for(const keys of [0,1,2,4,8])for(const e of [-.0005,0,.0005]){
  const p={x:round(x+e),y:0,z:round(z+e),vx:0,vy:0,vz:0,ground:true,gun:'knife'},free=map.boxes.every(o=>o===b||p.x<o.l-.6||p.x>o.r+.6||p.z<o.t-.6||p.z>o.b+.6);if(!free)continue
  const at={x:p.x,z:p.z};walk(p,{keys,yaw:0},map);assert.ok(Math.hypot(p.x-at.x,p.z-at.z)<.2,map.id+' '+b.k+' threw a player '+Math.hypot(p.x-at.x,p.z-at.z))
 }
})
test('Footsteps match what is underfoot, and every sound is clean',()=>{
 const on=(id,k,weather)=>{const map=MAPS[id],b=map.boxes.find(b=>b.k===k);return footing(map,{x:b.x,y:b.h,z:b.z},weather)},open=(id,weather)=>footing(MAPS[id],{x:0,y:0,z:MAPS[id].D-4.4},weather)
 assert.deepEqual(['relay','afterglow','dreadhold','gtforest','winterfest','stadium'].map(id=>open(id)),['road','road','stone','soil','snow','soil'])
 assert.deepEqual([on('relay','crate'),on('relay','container'),on('dreadhold','dais'),on('gtforest','log'),on('gtforest','rock')],['wood','metal','stone','wood','stone'])
 assert.deepEqual([open('relay','snow'),open('relay','rain'),open('gtforest','storm'),on('relay','crate','snow')],['snow','wet','soil','wood'])
 const shop=MAPS.afterglow.boxes.find(b=>b.k==='shop');assert.equal(footing(MAPS.afterglow,{x:shop.x,y:0,z:shop.b+.6}),'stone')
 // No surface may be much quieter than another, or it would be worth more to stand on.
 const db=SURFACES.flatMap(s=>['land-'+s,...Array.from({length:TAKES},(_,i)=>'step-'+s+':'+i)]).map(n=>REPORT.steps[n].db);assert.ok(Math.max(...db)-Math.min(...db)<2)
 const crate=MAPS.relay.boxes.find(b=>b.k==='crate');assert.equal(struck(MAPS.relay,{x:crate.x,y:crate.h/2,z:crate.b}),'chip:wood');assert.equal(struck(MAPS.gtforest,{x:0,y:0,z:MAPS.gtforest.D-4.4}),'chip:soil')
 for(const m of Object.values(MAPS))for(const b of m.boxes)assert.ok(clip(struck(m,{x:b.x,y:b.h/2,z:b.z})),b.k)
})
test('Every gun has its own sound, silencers are quiet, and nothing distorts',()=>{
 const guns=Object.values(GUNS).filter(g=>!g.melee&&!g.nade&&!g.empty),g=id=>REPORT.guns[id+':0']
 for(const a of guns){
  for(const n of [0,1,2])assert.ok(clip(a.id+':'+n),a.id);if(a.id==='zeus')continue
  assert.ok(clip(a.id+':far'),a.id+' far');for(const [,,part] of cues(a.id,true))assert.ok(clip(a.id+':'+part),a.id+' '+part);if(a.pump||a.bolt)assert.ok(clip(a.id+':back')&&clip(a.id+':home'))
  for(const b of guns)if(a.id<b.id&&b.id!=='zeus')assert.ok(Math.hypot(...g(a.id).tone.map((v,i)=>v-g(b.id).tone[i]))>2.5,a.id+' sounds like '+b.id)
  assert.ok(g(a.id).tone.slice(1).reduce((x,y)=>x+y)>50,a.id+' is lost on small speakers')
 }
 for(const [loud,quiet] of [['glock','usp'],['m4a4','m4a1s'],['mp9','mp5sd']])assert.ok(g(loud).db-g(quiet).db>5)
 for(const pack of Object.values(REPORT))for(const [k,v] of Object.entries(pack))assert.ok(v.peak<=1&&v.peak>.05&&Number.isFinite(v.db),k)
})
test('Sound files are all there and match their list, and ambience stays under footsteps',()=>{
 for(const [pack,clips] of Object.entries(PACKS)){
  assert.deepEqual(Object.keys(clips),Object.keys(REPORT[pack]));assert.ok(statSync('public/sound-'+pack+'.ogg').size>5e4)
  let end=0;for(const [k,[at,len]] of Object.entries(clips)){assert.ok(at>=end+.03&&len>.03,k);end=at+len}
  // The last Ogg page says how long the file is.
  const f=readFileSync('public/sound-'+pack+'.ogg'),last=f.lastIndexOf('OggS');assert.ok(Number(f.readBigInt64LE(last+6))/48000>end,pack+' is cut short')
 }
 for(const map in MAPS)for(const time of ['dawn','day','dusk','night'])for(const weather of ['clear','cloudy','rain','storm','snow','fog']){
  const want=layers(map,{time,weather});assert.ok(Object.keys(want).length,map);for(const [k,v] of Object.entries(want)){assert.ok(BEDS[k]&&statSync('public/bed-'+k+'.ogg').size,k);assert.ok(v>0&&v<=.125,map+' '+weather+' '+k)}
  assert.ok(!(want.birds&&want.night)&&!(['rain','storm'].includes(weather)&&want.birds))
 }
 const near=passed({x:0,y:1.5,z:0},{x:0,y:1.5,z:-20},{x:1,y:1.5,z:-10});assert.ok(Math.abs(near.d-1)<1e-9);assert.equal(passed({x:0,y:1.5,z:0},{x:0,y:1.5,z:-5},{x:1,y:1.5,z:-10}),null,'it stopped before you')
})
test('Bunny hopping is louder than running, and footsteps fade out across the map',()=>{
 const m=new Match(),p=m.join('A');m.phase='live';m.left=60;Object.assign(p,{x:0,z:22,y:0,vy:0,ground:true,yaw:0,alive:true})
 const heard=keys=>{m.events.length=0;Object.assign(p,{y:0,vy:0,ground:true,walked:0});const out=[];for(let i=0;i<150;i++){p.x=0;p.z=22;m.stride(p,{yaw:0,pitch:0,keys});m.time+=1/60}for(const e of m.events)if(e.kind==='step')out.push(e.v);return out}
 const run=heard(1),hop=heard(65)
 assert.ok(run.length>=7&&run.every(v=>v===1));assert.ok(hop.length>=3&&hop.filter(v=>v>1.5).length>=2,'each landing is loud: '+hop)
 assert.equal(heard(17).length,0,'walking stays silent');assert.equal(heard(33).length,0,'crouching stays silent')
 for(const map of Object.values(MAPS)){
  const far=Math.hypot(map.W,map.D)*2;assert.ok(footfall(4,map)>.4);assert.ok(footfall(12,map)<footfall(6,map)/2);assert.equal(footfall(far*.4,map),0);assert.ok(footfall(10,map,1.7)>footfall(10,map)*1.6)
 }
 assert.ok(earshot({W:54,D:58})>earshot({W:27,D:29})*1.9,'bigger maps carry sound further')
})

test('The lobby trailer streams as MP4 and supports seeking',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'trailer-')),port=18798,url='http://127.0.0.1:'+port+'/faultline-trailer.mp4'
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,DATA_DIR:dir}})
 try{
  await new Promise((resolve,reject)=>{child.stdout.on('data',b=>{if(/Play here/.test(b))resolve()});child.once('exit',reject)})
  const size=statSync('public/faultline-trailer.mp4').size,head=await fetch(url,{method:'HEAD'})
  assert.equal(head.status,200);assert.equal(head.headers.get('content-type'),'video/mp4')
  assert.equal(head.headers.get('accept-ranges'),'bytes');assert.equal(+head.headers.get('content-length'),size)
  const part=range=>fetch(url,{headers:{Range:'bytes='+range}})
  const first=await part('4-7')
  assert.equal(first.status,206);assert.equal(first.headers.get('content-range'),'bytes 4-7/'+size)
  assert.equal(await first.text(),'ftyp')
  for(const range of ['-12',size-12+'-']){
   const tail=await part(range)
   assert.equal(tail.status,206);assert.equal((await tail.arrayBuffer()).byteLength,12)
  }
  const past=await part(size+'-')
  assert.equal(past.status,416);assert.equal(past.headers.get('content-range'),'bytes */'+size)
  // Closing the player during a seek must leave the host available.
  const stream=await part('0-')
  await stream.body.cancel()
  assert.equal((await part('4-7')).status,206)
 }finally{child.kill();await new Promise(r=>setTimeout(r,150));rmSync(dir,{recursive:true,force:true})}
})

test('Removing a shared map never takes the host down, even with a room still set to it',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'host-')),port=8791,at='http://localhost:'+port,child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,DATA_DIR:dir},stdio:['ignore','pipe','pipe']}),nap=t=>new Promise(r=>setTimeout(r,t))
 try{
  await new Promise((r,j)=>{child.stdout.on('data',b=>/Play here/.test(b)&&r());child.once('exit',j)})
  const post=(b,origin=at)=>fetch(at+'/maps',{method:'POST',headers:{'Content-Type':'application/json',Origin:origin},body:JSON.stringify(b)}),token='a'.repeat(32),map=pack(start('lanes','relay'))
  assert.equal((await post({map},'http://evil.test')).status,403)
  const {id}=await (await post({map,job:'share',token,by:'Ann'})).json();assert.match(id,/^c[a-f0-9]{12}$/)
  const {WebSocket}=createRequire(import.meta.url)('./socket.cjs'),s=new WebSocket('ws://localhost:'+port+'/play',{origin:at}),log=[];s.on('message',b=>log.push(JSON.parse(b)));await new Promise(r=>s.once('open',r))
  const say=o=>s.send(JSON.stringify(o));say({type:'hello',token});await nap(200);say({type:'join',mode:'bots',map:id,name:'Ann',team:0,level:1});await nap(500)
  const kinds=log.map(m=>m.type);assert.ok(kinds.includes('map')&&kinds.indexOf('map')<kinds.indexOf('joined'),'the map comes before the match')
  say({type:'unshare',id});await nap(1300);assert.equal(child.exitCode,null);say({type:'leave'});await nap(200);log.length=0;await nap(2300);assert.equal(child.exitCode,null,'the host is still up')
  const {rooms}=log.findLast(m=>m.type==='lobby');assert.ok(mapIds.includes(rooms.bots.map),'the empty room moved on');s.terminate()
 }finally{child.kill();await new Promise(r=>setTimeout(r,150));rmSync(dir,{recursive:true,force:true})}
})
const THEME_IDS=['relay','afterglow','dreadhold','gtforest','winterfest','stadium']
test('Every map piece has its own colour on the editor plan',()=>{
 const src=readFileSync('public/editor.mjs','utf8'),list=src.slice(src.indexOf('const TONES='),src.indexOf('export const tone'));for(const [id,t] of Object.entries(THEMES))for(const k of Object.keys(t.pieces))assert.ok(new RegExp('\\b'+k+':\\[').test(list),id+' '+k)
})
test('Map files keep only known values, survive saving and loading, and broken ones are refused',()=>{
 for(const theme of THEME_IDS)for(const def of [start('lanes',theme),start('cross',theme),copyOf(theme)]){
  const got=read(text(def));assert.equal(got.error,undefined,theme);assert.deepEqual(pack(got.def),pack(read(text(got.def)).def))
  const map=build(got.def,'cTest');assert.deepEqual(inspect(map).errors,[],theme+' '+def.name);assert.equal(map.theme,theme);assert.ok(map.own)
 }
 const good=()=>pack(start('lanes','relay')),bad=f=>{const m=good();f(m);const {def,error}=read(m);assert.ok(error&&!def,String(f))}
 for(const raw of [null,1,'','{','[]','null',[],{},'x'.repeat(LIMIT.bytes+1)])assert.ok(read(raw).error)
 for(const f of [m=>{m.faultline=2},m=>{m.theme='__proto__'},m=>{m.theme='constructor'},m=>{m.theme=['relay']},m=>{m.sites=[]},m=>{m.sites[0]=[NaN,0]},m=>{m.sites[0]=['1',0]},m=>{m.pieces='x'},m=>{m.pieces.push(['nope',0,0,1,1,1,0,0])},m=>{m.pieces.push(['toString',0,0,1,1,1,0,0])},
  m=>{m.pieces[0][1]=1e9},m=>{m.pieces[0][3]=-4},m=>{m.pieces[0][5]=Infinity},m=>{m.pieces[0][7]=9},m=>{m.pieces=Array.from({length:LIMIT.pieces+1},()=>m.pieces[0])}])bad(f)
 const m=good();m.name='<img src=x>'+'y'.repeat(90);m.extra={a:1};m.__evil=1;const {def}=read(m);assert.ok(def.name.length<=LIMIT.name&&!/[<>]/.test(def.name));assert.ok(!('extra' in pack(def)))
 assert.ok(inspect(build(start('blank','relay'),'cBlank')).errors.length,'spawns see each other on an empty map')
})
test('Shared maps are checked, saved, owned and removed, and bots can play them',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'maps-')),a='a'.repeat(32),b='b'.repeat(32);let used=''
 try{
  const atlas=new Atlas(dir,id=>id===used),map=pack(start('cross','winterfest'))
  assert.ok((await atlas.add(pack(start('blank','relay')),{token:a,by:'A',share:true})).errors.length);assert.ok((await atlas.add(map,{token:'bad',share:true})).errors.length);assert.equal(atlas.list('').length,0)
  const draft=await atlas.add(map,{token:a});assert.ok(MAPS[draft.id].own);assert.equal(atlas.list('').length,0,'a test play is not shared')
  const {id}=await atlas.add(map,{token:a,by:'Ann',share:true});assert.equal(id,draft.id);assert.deepEqual(atlas.list(atlas.owner(a)).map(m=>[m.by,m.mine]),[['Ann',true]]);assert.equal(atlas.list(atlas.owner(b))[0].mine,false)
  assert.ok(!atlas.file(id).includes(atlas.owner(a)));assert.ok(atlas.packet(id).length<LIMIT.bytes)
  const m=new Match('bots');m.choose(id);m.join('Solo',0);assert.equal(m.mapId,id);assert.ok(validAir(id,m.air));const seen=new Set();for(let i=0;i<60*60*3;i++){m.tick();for(const e of m.events.splice(0))seen.add(e.kind)};assert.ok(seen.has('end'),'rounds finish')
  assert.ok(!mapIds.includes(id),'the rotation keeps to the game\'s own maps')
  used=id;assert.equal(atlas.remove(id,atlas.owner(b)),false);assert.equal(atlas.remove(id,atlas.owner(a)),true);assert.ok(MAPS[id],'kept while a match is on it');assert.ok(atlas.packet(id));used='';atlas.sweep();assert.equal(MAPS[id],undefined);assert.ok(readdirSync(dir).includes(id+'.removed'))
  const next=await atlas.add(map,{token:a,by:'Ann',share:true}),swap=await atlas.add({...map,name:'Second'},{token:a,by:'Ann',share:true,replace:next.id});assert.deepEqual(atlas.list('').map(m=>m.name),['Second'])
  writeFileSync(join(dir,'c'+'0'.repeat(12)+'.json'),'{"map":{"faultline":1}}');const again=new Atlas(dir);assert.deepEqual(again.list('').map(m=>m.id),[swap.id],'bad files are skipped');atlas.worker?.terminate()
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('The website version builds with nothing private in it, and every part of Node it needs has a stand-in',()=>{
 const dir=mkdtempSync(join(tmpdir(),'site-'))
 try{
  execFileSync(process.execPath,[new URL('web/build.mjs',import.meta.url).pathname.replace(/^\/(?=\w:)/,'').replaceAll('%20',' '),dir])
  const files=readdirSync(dir);for(const f of files)assert.ok(!/^(music\.json|data|data-dev|lockers|\.|tests|Play|CLAUDE)/i.test(f),f+' is private')
  assert.match(readFileSync(join(dir,'link.mjs'),'utf8'),/SOLO=!SERVER\|\|/);assert.match(readFileSync(new URL('public/link.mjs',import.meta.url),'utf8'),/SOLO=false/)
  const has=new Set([...readFileSync(join(dir,'node.mjs'),'utf8').matchAll(/export (?:const|class|function) (.*)/g)].flatMap(m=>[...m[0].matchAll(/(?:(?:const|class|function) |,)(\w+)(?==|\(|\{| )/g)].map(q=>q[1])))
  for(const f of files.filter(f=>f.endsWith('.mjs'))){
   const code=readFileSync(join(dir,f),'utf8');if(f!=='body.mjs')assert.ok(!/from ['"]node:/.test(code),f)
   for(const m of code.matchAll(/import \{([^}]+)\} from '\.\/node\.mjs'/g))for(const n of m[1].split(','))assert.ok(has.has(n.trim()),f+' needs '+n)
   for(const m of code.matchAll(/from '\.\/([^']+)'/g))assert.ok(files.includes(m[1]),f+' needs '+m[1])
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
})
test('Open rooms multiply when full, and lobbies need their code',()=>{
 const seen=[],h=new Rooms(r=>seen.push(r)),a=h.open('duel');assert.equal(a,h.base.duel)
 a.join('A',0);assert.equal(h.open('duel'),a,'a waiting player gets the next one');a.join('B',1);const b=h.open('duel');assert.notEqual(b,a);assert.equal(seen.length,4)
 const l=h.create('squad','me');assert.match(l.code,/^[A-Z2-9]{5}$/);assert.equal(h.find(' '+l.code.toLowerCase()+' '),l);assert.equal(h.find('AAAA'),null);assert.equal(h.find(null),null)
 l.join('C',0);assert.notEqual(h.spot('squad'),l);assert.deepEqual(h.info().squad.counts,[0,0]);assert.ok(!JSON.stringify(h.info()).includes(l.code));assert.deepEqual([h.info().duel.total,h.info().duel.counts,h.info().duel.open,h.info().squad.total],[2,[0,0],true,0])
 h.create('duel','me');h.create('duel','me');assert.equal(h.create('duel','me'),null,'three each');assert.ok(h.create('duel','you'))
 h.sweep(1);h.sweep(1e6);assert.equal(h.find(l.code),l,'kept while someone is in it');assert.equal(h.codes.size,1);assert.ok(!h.list.includes(b));assert.ok(Object.values(h.base).every(r=>h.list.includes(r)))
})
test('A public server only answers our pages, never trusts an address, and keeps DEV behind its key',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'public-')),port=18803,key='k'.repeat(32),site='https://site.test',W=createRequire(import.meta.url)('./socket.cjs').WebSocket,open=[]
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:port,DATA_DIR:dir,PUBLIC_URL:'https://play.test',SITES:site,INVITE_URL:site+'/games/faultline',DEV_KEY:key},stdio:['ignore','pipe','pipe']})
 const nap=t=>new Promise(r=>setTimeout(r,t)),ask=(path,o={})=>new Promise((ok,no)=>{const q=request({host:'127.0.0.1',port,path,method:o.method||'GET',headers:{host:'play.test',...o.headers}},r=>{let s='';r.on('data',d=>s+=d);r.on('end',()=>ok({code:r.statusCode,head:r.headers,text:s}))});q.on('error',no);q.end(o.body)})
 const dial=(at,o={})=>new Promise(done=>{const s=new W('ws://127.0.0.1:'+port+'/play',{headers:{host:'play.test',origin:site,'x-forwarded-for':'6.6.6.6, '+at,...o}});s.log=[];s.say=m=>s.send(JSON.stringify(m));s.kinds=new Set();s.on('message',(d,bin)=>{const m=bin?decode(d):JSON.parse(d);if(m.type==='state'||m.d)s.kinds.add(bin);else s.log.push(m)});s.on('open',()=>{open.push(s);done(s)});s.on('error',()=>done(null))})
 const until=async f=>{for(let i=0;i<100;i++){const v=f();if(v)return v;await nap(20)}throw Error('timed out '+f)}
 try{
  for(let i=0;i<100;i++){try{await ask('/health');break}catch{await nap(50)}}
  assert.equal((await ask('/health',{headers:{host:'127.0.0.1:'+port}})).code,403);const h=await ask('/health',{headers:{origin:site}});assert.equal(h.head['access-control-allow-origin'],site);assert.equal(JSON.parse(h.text).url,site+'/games/faultline')
  assert.equal((await ask('/health',{headers:{origin:'https://evil.test'}})).head['access-control-allow-origin'],undefined)
  assert.equal((await ask('/maps',{method:'OPTIONS',headers:{origin:site}})).code,204);assert.equal((await ask('/maps',{method:'POST',headers:{origin:'https://evil.test','content-type':'application/json','x-forwarded-for':'7.7.7.7'},body:'{}'})).code,403)
  assert.equal(await dial('1.1.1.1',{origin:'https://evil.test'}),null);assert.equal(await dial('1.1.1.1',{host:'other.test'}),null)
  const a=await dial('127.0.0.1');a.say({type:'hello',token:'a'.repeat(32),wire:WIRE,dev:'x'.repeat(32)});await until(()=>a.log.some(m=>m.type==='locker'));assert.ok(!a.log.some(m=>m.type==='dev'),'neither the address nor a wrong key opens DEV')
  const d=await dial('2.2.2.2');d.say({type:'hello',token:'d'.repeat(32),dev:key});await until(()=>d.log.some(m=>m.type==='dev'))
  a.say({type:'join',mode:'squad',lobby:true,map:'relay',name:'A',team:0});const {code}=await until(()=>a.log.find(m=>m.type==='joined'));assert.match(code,/^[A-Z2-9]{5}$/)
  d.say({type:'join',mode:'duel',code,name:'D',team:1});assert.deepEqual((({mode,code})=>({mode,code}))(await until(()=>d.log.find(m=>m.type==='joined'))),{mode:'squad',code})
  await until(()=>a.kinds.size&&d.kinds.size);assert.deepEqual([[...a.kinds],[...d.kinds]],[[true],[false]],'only a page with the same format gets packed snapshots')
  const g=await dial('3.3.3.3');for(let i=0;i<14;i++)g.say({type:'join',mode:'duel',code:'ZZZZZ',name:'G'});await until(()=>g.log.some(m=>/Too many/.test(m.message)));g.say({type:'join',mode:'duel',code,name:'G'});await nap(80);assert.ok(!g.log.some(m=>m.type==='joined'),'guessing is stopped')
  // Objects that can't be turned into text used to stop the server.
  const bad={toString:1,valueOf:1},e=await dial('5.5.5.5');for(const x of [{type:'loadout',team:0,group:bad,slots:[]},{type:'join',mode:'practice',map:bad,name:bad,team:bad},{type:'action',what:bad},{type:'hello',token:bad}])e.say(x);await nap(60);e.say(null);e.say({type:'hello',token:'e'.repeat(32)});for(let i=0;i<4;i++)e.say({type:'loadout',team:0,group:bad,slots:[]});await nap(80);assert.equal((await ask('/health')).code,200,'still up')
  assert.equal(await dial('not an address',{}),null);const six=await Promise.all(Array.from({length:10},(_,i)=>dial('2001:db8:1:2::'+i.toString(16))));assert.equal(six.filter(Boolean).length,8,'one IPv6 home counts once')
  assert.equal((await ask('/maps',{method:'POST',headers:{origin:site,'content-type':'application/json'},body:'{}'})).code,429,'an unknown address is turned away')
  const same=await Promise.all(Array.from({length:10},()=>dial('4.4.4.4')));assert.equal(same.filter(Boolean).length,8,'eight connections for each address')
 }finally{for(const s of open)s.terminate();child.kill();await new Promise(r=>child.exitCode!==null?r():child.on('exit',r));rmSync(dir,{recursive:true,force:true})}
})
