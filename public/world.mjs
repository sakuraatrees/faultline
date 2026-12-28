import {T,V,cube,rand,group,box,batch,texture} from './kit.mjs'
import {eye,dist,clamp,GUNS,launch,glide,spent} from './sim.mjs'
import {VIEW} from './recoil.mjs'
import {Haze} from './haze.mjs'
import {Blast} from './blast.mjs'
import {MAPS} from './maps.mjs'
import {buildStage,lights} from './stages.mjs'
import {Jets} from './jets.mjs'
import {sharpen} from './materials.mjs'
import {Sky,scrap} from './sky.mjs'
import {coat,distant,modelOf,prop,surroundings,wear} from './guns.mjs'
import {SKINS} from './skins.mjs'
import {Body} from './body.mjs'
import {Viewmodel,LENS} from './viewmodel.mjs'
import {Finale} from './finale.mjs'
let shadowTex,glowTex,cloud
// Light that fades smoothly to nothing, for flashes and glows.
function bloomTex(){
 return texture(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);for(const [k,a] of [[0,1],[.08,.82],[.2,.46],[.4,.18],[.65,.05],[1,0]])g.addColorStop(k,`rgba(255,255,255,${a})`);c.fillStyle=g;c.fillRect(0,0,128,128)})
}
function fadeTex(){
 return texture(128,128,c=>{
  let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#fff');g.addColorStop(.4,'#ffffffbd');g.addColorStop(1,'#fff0')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
}
// A billowy puff with an uneven edge, for smoke and dust.
function puffTex(){
 return texture(128,128,c=>{
  for(let i=0;i<46;i++){const a=rand()*6.3,d=rand()*34,r=12+rand()*16,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,k=205+rand()*50|0,g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,`rgba(${k},${k},${k},.42)`);g.addColorStop(1,`rgba(${k},${k},${k},0)`);c.fillStyle=g;c.fillRect(0,0,128,128)}
 })
}
// A bullet hole: a dark pit, a chipped rim and hairline cracks.
function holeTex(){
 return texture(128,128,c=>{
  let g=c.createRadialGradient(64,64,8,64,64,60);for(const [k,a] of [[0,'#0b0b0bd0'],[.35,'#14131180'],[.65,'#1a181530'],[1,'#1a181500']])g.addColorStop(k,a);c.fillStyle=g;c.fillRect(0,0,128,128)
  const ring=(r,wob,color)=>{c.fillStyle=color;c.beginPath();for(let i=0;i<18;i++){const a=i/18*Math.PI*2,q=r+(rand()-.5)*wob;c.lineTo(64+Math.cos(a)*q,64+Math.sin(a)*q)}c.fill()}
  ring(30,13,'#8f887c');ring(23,8,'#4a453e');ring(16,4,'#060606')
  c.strokeStyle='#1c1a18b0';for(let i=0;i<7;i++){const a=rand()*6.3,q=34+rand()*22;c.lineWidth=1+rand();c.beginPath();c.moveTo(64+Math.cos(a)*22,64+Math.sin(a)*22);c.lineTo(64+Math.cos(a+.12)*q*.75,64+Math.sin(a+.12)*q*.75);c.lineTo(64+Math.cos(a)*q,64+Math.sin(a)*q);c.stroke()}
 })
}
const FRONT=V(0,0,1),spot=new T.Matrix4(),tilt=new T.Quaternion(),turned=new T.Quaternion(),size3=V(1,1,1)
export class World{
 constructor(canvas,smooth=true){
  const renderer=this.renderer=new T.WebGLRenderer({canvas,antialias:smooth,alpha:false,powerPreference:'high-performance'})
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.autoClear=false
  let s=this.scene=new T.Scene()
  shadowTex=fadeTex();glowTex=bloomTex();cloud=puffTex()
  this.stages={}
  this.cam=new T.PerspectiveCamera(72,1,.038,219);this.cam.rotation.order='YXZ'
  this.fps=new T.Scene();this.fpsLight=lights(this.fps,false)
  this.fpCam=new T.PerspectiveCamera(63,1,.02,5)
  this.sky=new Sky(s,this.fpsLight);this.onbolt=null
  this.models={};this.effects=[];this.haze=new Haze(s,cloud,glowTex);this.lying=new Map();this.follow=VIEW;this.pool={beam:[],flash:[],dust:[]};this.nades=new Map();this.spare={frag:[],flash:[],smoke:[],molotov:[],incendiary:[]};this.shake=0;this.queue=[];this.wait=0
  // Bullet marks share one draw call. The oldest is reused once all are on the walls.
  this.marks=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshLambertMaterial({map:holeTex(),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30}),240);this.marks.frustumCulled=false;this.marks.count=0;this.markAt=0;s.add(this.marks)
  // Practice: dots along a grenade's flight, and a ring where it goes off.
  this.trail=new T.InstancedMesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:0xffd27a,transparent:true,opacity:.9,depthWrite:false}),160);this.trail.frustumCulled=false;this.trail.visible=false;s.add(this.trail)
  this.ring=new T.Mesh(new T.RingGeometry(.2,.27,32),new T.MeshBasicMaterial({color:0xffb933,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide}));this.ring.rotation.x=-Math.PI/2;this.ring.visible=false;s.add(this.ring)
  this.bob=0;this.bobAmp=0;this.last=null;this.lift=0
  this.fps.environment=surroundings(renderer);this.fps.environmentIntensity=.6;this.view=new Viewmodel(this.fps,glowTex);this.scoped=false
  let b=this.charge=group(s)
  // A good deal larger than life, so it can be found across a site.
  const kit=prop('charge');kit.scale.setScalar(2.3);b.add(kit);b.visible=false
  let red=new T.Sprite(new T.SpriteMaterial({map:shadowTex,color:0xff2818,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  b.add(red);red.position.set(.09,.15,-.07);this.red=red
  const blob=new T.MeshBasicMaterial({color:0x11191d,transparent:true,opacity:.35,depthWrite:false,map:shadowTex})
  for(let i=0;i<10;i++){this.models[i]=new Body(s,i>4?1:0,blob);this.models[i].root.visible=false}
  this.puff_=cloud;this.bang=new Blast(s);this.quake=0;this.finale=new Finale(this);this.factor=1;this.resize()
 }
 // A grenade without the hand that held it.
 loose(kind){return distant(kind).info.bare}
 // Builds a map the first time it is played, then keeps it.
 setMap(id){
  if(this.mapId===id)return
  const old=this.mapId;this.mapId=id
  const st=this.stage=this.stages[id]??=buildStage(this.scene,id)
  // Maps not in play leave the scene.
  for(let [k,v] of Object.entries(this.stages))if(k!==id)v.root.removeFromParent()
  // Player maps are let go after use, since there can be any number of them.
  if(MAPS[old]?.own||this.stages[old]&&!MAPS[old]){scrap(this.stages[old]);delete this.stages[old]}
  this.scene.add(st.root);this.shade(st);this.jets?.stop();if(MAPS[id].theme==='stadium')this.jets??=new Jets(this.scene)
 }
 // Applies the Video page of the settings.
 graphics(p){
  this.set_=p;this.fpCam.fov=p.gunFov;this.resize(p.resolution/100);const share={low:.35,medium:.65,high:1}[p.detail]
  this.renderer.domElement.style.filter=p.bright===100?'':'brightness('+p.bright+'%)'
  this.sky.density(share);this.room=Math.round(240*share);this.marks.count=this.markAt=0;this.view.casings=share
  sharpen(Math.min(p.filter,this.renderer.capabilities.getMaxAnisotropy()));if(this.stage)this.shade(this.stage)
 }
 // Shadows are drawn once per map, so their size costs memory more than speed.
 shade(st){
  const sun=st.root.userData.lit.sun,n={off:0,low:1024,medium:2048,high:4096}[this.set_?.shadows]??4096;if(sun.castShadow===!!n&&(!n||sun.shadow.mapSize.x===n))return
  sun.castShadow=!!n;if(n){sun.shadow.mapSize.set(n,n);sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.needsUpdate=true}
 }
 resize(factor=this.factor){
  this.factor=factor
  let a=innerWidth/innerHeight
  for(let c of [this.cam,this.fpCam]){c.aspect=a;c.updateProjectionMatrix()}
  this.renderer.setPixelRatio(Math.min(1.5,devicePixelRatio)*factor);this.renderer.setSize(innerWidth,innerHeight,false)
 }
 // Effects are kept and reused, so firing never builds materials or shaders mid-fight.
 effect(kind,ttl,make){
  const obj=this.pool[kind].pop()||make();this.scene.add(obj);this.effects.push({obj,kind,ttl,total:ttl});return obj
 }
 drop(f){f.obj.removeFromParent();this.pool[f.kind].push(f.obj)}
 // Builds weapons ahead of time, one now and then, so buying or drawing one doesn't stutter.
 // Also the charge and tools, so the first plant of a match doesn't cause a hitch.
 warm(list){this.queue=list.slice();if(!this.view.work.made)this.queue.push(['charge']);this.queue.unshift(...this.view.missing().map(k=>['hand',k]))}
 reset(){this.view.idle();this.finale.stop();this.jets?.stop();for(const m of Object.values(this.models)){m.dead=0;m.init=false}this.effects.forEach(f=>this.drop(f));this.effects=[];this.shake=this.quake=0;this.bang.stop();this.gone=false;this.haze.reset();for(const [n,o] of this.lying){o.removeFromParent();this.lying.delete(n)}for(const [n,o] of this.nades)this.putAway(n,o);this.marks.count=this.markAt=0;this.last=null;this.view.flash=0;this.view.look=9}
 // Guns, grenades and kits on the ground. They tumble out to where they come to rest.
 floor(drops,now){
  const seen=new Set()
  for(const d of drops||[]){
   seen.add(d.n);let o=this.lying.get(d.n)
   if(!o){
    o=group(this.scene);const g=GUNS[d.id]
    if(g){const m=distant(d.id,modelOf(d.skin));m.right.removeFromParent();if(g.nade)m.root.children[0].geometry=this.loose(d.id);else wear(m,d.skin||'');m.root.rotation.z=Math.PI/2;m.root.scale.setScalar(g.nade?1.25:1.08);o.add(m.root);o.lift=g.nade?.05:.045}
    else{const c=group(o);box(c,0x2c4a5c,0,.05,0,.3,.1,.2);box(c,0x9fb4c0,0,.105,0,.16,.02,.05);box(c,0xd6483a,.1,.105,.05,.04,.02,.04);box(c,0x1b2126,0,.12,-.06,.12,.03,.02);o.lift=0}
    o.traverse(q=>{q.castShadow=false});this.lying.set(d.n,o)
   }
   const t=clamp((now-d.t)/.55,0,1),k=1-(1-t)**2;o.position.set(d.ox+(d.x-d.ox)*k,d.oy+(d.y+o.lift-d.oy)*t*t+Math.sin(t*Math.PI)*.25,d.oz+(d.z-d.oz)*k);o.rotation.set((1-t)*5,-d.yaw+(1-t)*3,0)
  }
  for(const [n,o] of this.lying)if(!seen.has(n)){o.removeFromParent();this.lying.delete(n)}
 }
 // Thrown grenades reuse their models.
 putAway(n,o){o.root.removeFromParent();this.spare[o.id].push(o);this.nades.delete(n)}
 toss(e,local){if(local)this.view.toss();else if(this.models[e.id])this.models[e.id].hurl=0}
 // A flash, rolling smoke and sparks. big is an explosion, small a flashbang.
 blast(e,big){
  const at=V(e.x,e.y+.25,e.z),glow=(size,ttl,color)=>{const o=this.effect('flash',ttl,()=>this.spark());o.material.color.set(color);o.position.copy(at);o.scale.setScalar(size);return this.effects.at(-1)}
  glow(big?11:10,big?.24:.3,big?0xffc46b:0xffffff);glow(big?3.6:4,.12,0xffffff)
  for(let i=0;i<(big?26:6);i++){const fire=big&&i>17
   const o=this.effect('dust',fire?.25+rand()*.2:big?1.1+rand()*1.1:.6,()=>new T.Sprite(new T.SpriteMaterial({map:cloud,transparent:true,depthWrite:false}))),a=rand()*6.3,f=this.effects.at(-1);o.material.color.set(!big?0xd6dade:fire?0xff9a3c:[0x3d3935,0x5c554e,0x7b7267][i%3]);o.material.rotation=rand()*6.3;o.position.copy(at);o.scale.setScalar(fire?1.5:big?1.3:.7)
   const q=(big?2:1)*(.6+rand()*2.6);f.v=V(Math.cos(a)*q,rand()*(big?6.5:2.5),Math.sin(a)*q);f.grow=fire?5:big?1.7:1.2
  }
  if(big){
   this.haze.blow(e)
   for(let i=0;i<20;i++){const f=glow(.2+rand()*.16,.35+rand()*.4,0xffb347),a=rand()*6.3;f.v=V(Math.cos(a)*(3+rand()*6),2+rand()*5,Math.sin(a)*(3+rand()*6));f.fall=9}
   if(e.y<.6){const r=.55,at=V(e.x,Math.max(.01,e.y-.06),e.z);this.mark(at,V(0,1,0),r*2.6)}
   if(this.last)this.shake=Math.max(this.shake,clamp(1.3-dist(this.last,e)/16,0,1))
  }
 }
 // Jets over the Stadium. The clock follows the server's, smoothed, so they glide instead of stepping.
 scramble(e,now){if(!this.jets)return;this.wing=now;this.jets.start(e,MAPS[this.mapId],h=>this.shell(h))}
 // A cannon round landing: a spout of turf or snow, a flash, and a hole.
 shell(h){
  const at=V(h.x,h.y+.05,h.z),snow=this.sky.air?.weather==='snow',f=this.effect('flash',.12,()=>this.spark());f.material.color.set(0xffc873);f.position.copy(at).setY(at.y+.2);f.scale.setScalar(2.6)
  for(let i=0;i<5;i++){
   const o=this.effect('dust',.55+rand()*.5,()=>new T.Sprite(new T.SpriteMaterial({map:cloud,transparent:true,depthWrite:false}))),q=this.effects.at(-1),a=rand()*6.3,up=i<3;o.material.color.set(snow?[0xe8eef5,0xcfd8e3,0xaab6c2][i%3]:h.y>.1?0x9c958a:[0x3a4a2a,0x5d5138,0x84775c][i%3]);o.material.rotation=rand()*6.3;o.position.copy(at);o.scale.setScalar(.35);q.v=V(Math.cos(a)*(up?.7:2.2),up?4.5+rand()*5:.8+rand(),Math.sin(a)*(up?.7:2.2));q.grow=up?2.2:2.8;q.dim=.85
  }
  for(let i=0;i<2;i++){const o=this.effect('flash',.35,()=>this.spark()),q=this.effects.at(-1),a=rand()*6.3;o.material.color.set(0xffb347);o.position.copy(at);o.scale.setScalar(.16);q.v=V(Math.cos(a)*4,3+rand()*4,Math.sin(a)*4);q.fall=12}
  if(h.y<.1)this.mark(V(h.x,.01,h.z),V(0,1,0),.62);if(this.last)this.shake=Math.max(this.shake,clamp(.75-dist(this.last,h)/22,0,.6))
 }
 // The charge. It happens around you while you keep playing.
 detonate(e){
  const at=V(e.x,(e.y||0)+.2,e.z),d=this.cam.position.distanceTo(at);this.gone=true;this.bang.start(at);this.haze.blow({x:e.x,y:e.y||0,z:e.z});this.sky.flash=Math.max(this.sky.flash,.75)
  for(const [size,ttl,color] of [[34,.3,0xffb35c],[13,.16,0xffffff]]){const o=this.effect('flash',ttl,()=>this.spark());o.material.color.set(color);o.position.copy(at).setY(at.y+1.5);o.scale.setScalar(size)}
  this.jar={wait:d/340,k:clamp(1.5-d/38,.3,1.35)}
 }
 spark(){return new T.Sprite(new T.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))}
 // shown means the flash and kick were already played, before the server answered.
 fire(e,local,shown){
  const g=GUNS[e.gun],o=V(e.o.x,e.o.y,e.o.z)
  if(!e.melee)for(const hit of [e.hit,...(e.marks||[])].slice(0,3))this.haze.cut(e.o,hit)
  // Where a bullet went into cover and came out again.
  for(const h of e.holes||[])this.puff(h,o,false,g,true)
  if(local&&!e.extra&&!shown)this.view.fire(e,g)
  if(this.models[e.id]){if(e.melee)this.models[e.id].swing=0;else this.models[e.id].kick=Math.min(1.4,.55+g.damage/110)}
  if(e.melee){if(e.victim!=null||e.solid)this.puff(e.hit,o,e.victim!=null,g,false);return}
  if(local){
   const long=g.slot===1;o.copy(V(long?.06:.05,long?-.09:-.08,long?-.75:-.55).applyQuaternion(this.cam.quaternion).add(this.cam.position))
  }else{
   o.y-=.27;const m=this.models[e.id],z=m?.root.visible&&!m.dead&&m.gun?.info.meta.muzzle
   // Shots by others leave from the end of their barrel, with a flash.
   if(z&&!e.extra){m.root.updateMatrixWorld(true);const p=m.weapon.localToWorld(V((z[2]||0)/100,z[1]/100,-z[0]/100));if(p.distanceTo(o)<1.6){o.copy(p);if(!g.quiet){const f=this.effect('flash',.055,()=>this.spark());f.material.color.set(g.id==='zeus'?0x8fe3ff:0xffb257);f.position.copy(o);f.scale.setScalar(.42+.3*rand())}}}
  }  for(const [i,hit] of [e.hit,...(e.marks||[])].entries()){
   const v=V(hit.x,hit.y,hit.z)
   if(!g.quiet&&(i<4)){
    const b=this.effect('beam',.07,()=>new T.Mesh(cube,new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}))),w=g.pellets?.007:.012
    b.material.color.set(g.id==='zeus'?0x8fe3ff:0xffd685);b.position.copy(o).lerp(v,.5);b.scale.set(w,w,o.distanceTo(v));b.lookAt(v)
   }
   this.puff(hit,o,!i&&e.victim!=null,g,true)
  }
 }
 // Impact flash, plus a mark that stays on walls.
 puff(at,o,flesh,g,mark){
  const v=V(at.x,at.y,at.z),hit=this.effect('flash',.16,()=>this.spark())
  hit.material.color.set(flesh?0xff5e3a:0xffdc93)
  hit.position.copy(v).lerp(o,.003);hit.scale.setScalar(g.pellets?.36:g.melee?.4:.62)
  if(flesh||!mark)return
  // Dust and a chip or two jump back from the wall.
  const away=o.clone().sub(v).normalize()
  for(let i=0;i<(g.pellets?1:3);i++){
   const chip=i===2,d=this.effect(chip?'flash':'dust',chip?.28:.4+rand()*.25,()=>chip?this.spark():new T.Sprite(new T.SpriteMaterial({map:cloud,transparent:true,depthWrite:false}))),f=this.effects.at(-1);d.position.copy(v).addScaledVector(away,.05);d.scale.setScalar(chip?.05:.12);d.material.color.set(chip?0xffc46b:0x9c958a)
   if(!chip)d.material.rotation=rand()*6.3;f.v=away.clone().multiplyScalar(chip?2.4:.9+rand()*.7).add(V(rand()-.5,.4+rand()*.9,rand()-.5));f.grow=chip?0:1.1;f.fall=chip?9:0;f.dim=chip?1:.42
  }
  this.mark(v,this.facing(v,away),g.pellets?.075:.1)
 }
 // Leaves a mark flat on a surface. Instances share one draw call.
 mark(at,normal,size){
  const m=this.marks;tilt.setFromUnitVectors(FRONT,normal).multiply(turned.setFromAxisAngle(FRONT,rand()*6.28));spot.compose(at.addScaledVector(normal,.006),tilt,size3.setScalar(size*(.85+rand()*.3)))
  m.setMatrixAt(this.markAt,spot);m.instanceMatrix.needsUpdate=true;const most=this.room||240;this.markAt=(this.markAt+1)%most;m.count=Math.min(most,Math.max(m.count,this.markAt||most))
 }
 // Which way the surface at a hit faces, from the collision boxes.
 facing(p,away){
  if(p.y<.03)return V(0,1,0)
  let best=.06,n=away;for(const b of MAPS[this.mapId]?.boxes||[]){
   if(p.x<b.l-.06||p.x>b.r+.06||p.z<b.t-.06||p.z>b.b+.06||p.y>b.h+.06)continue
   for(const [d,x,y,z] of [[Math.abs(p.x-b.l),-1,0,0],[Math.abs(p.x-b.r),1,0,0],[Math.abs(p.z-b.t),0,0,-1],[Math.abs(p.z-b.b),0,0,1],[Math.abs(p.y-b.h),0,1,0]])if(d<best){best=d;n=V(x,y,z)}
  }
  return n
 }
 path(me,r){
  const on=this.trail.visible=this.ring.visible=!!(r.free?.path&&me.alive&&me.pin&&GUNS[me.gun].nade);if(!on)return
  // Holding the pin still leaves both the landing spot and the instance buffer unchanged.
  const map=MAPS[r.map],n=launch(me,map,me.gun),old=this.preview
  if(old?.map===map&&old.kind===n.kind&&old.x===n.x&&old.y===n.y&&old.z===n.z&&old.vx===n.vx&&old.vy===n.vy&&old.vz===n.vz)return
  this.preview={map,...n}
  let last=null,count=0
  for(let i=0;i<600&&!spent(n);i++){
   glide(n,map);if(count<160&&(!last||Math.hypot(n.x-last.x,n.y-last.y,n.z-last.z)>.34)){last={x:n.x,y:n.y,z:n.z};if(i>3)this.trail.setMatrixAt(count++,spot.makeTranslation(n.x,n.y,n.z))}
  }
  this.trail.count=count;this.trail.instanceMatrix.needsUpdate=true;this.ring.position.set(n.x,n.y-.045,n.z)
 }
 draw(me,players,r,dt,opts,clock){
  const s=this.scene,cam=this.cam
  this.setMap(r.map);this.sky.set(this.stage,r.air||{time:this.stage.base,weather:'clear'});this.stage.tick?.(clock)
  if(r.phase==='event')return this.finale.draw(me,players,r,dt,clock)
  this.finale.stop();this.path(me,r);this.stage.boards?.(r,players,clock)
  if(this.jets&&MAPS[r.map].theme==='stadium')this.jets.prime()
  if(this.jets?.e){this.wing+=dt;const off=r.t-this.wing;this.wing=Math.abs(off)>.35?r.t:this.wing+off*Math.min(1,dt*2);this.jets.tick(this.wing,this.sky.air?.weather==='clear'?1:.35)}
  this.wait-=dt;if(this.queue.length&&this.wait<0&&!me.reload&&!me.zoom){this.wait=.2;const [gun,skin]=this.queue.shift();let made;if(gun==='hand')made=this.view.lend(skin);else if(gun==='charge'){this.view.work.build();prop(gun,true);made=this.view.work.root}else{const h=this.view.get(gun,modelOf(skin));for(const a of h.guns)wear(a,skin||'');made=h.root}
   // Its shaders are built off to the side, or the first look at it would freeze the picture.
   this.renderer.compileAsync(made,this.fpCam,this.fps).catch(()=>{});if(gun!=='hand'&&skin&&!SKINS[skin].plain)this.renderer.initTexture(coat(skin).near.map)}
  for(let [id,m] of Object.entries(this.models)){
   let q=players.find(p=>p.id===+id);m.festive(MAPS[r.map].theme==='winterfest')
   // Anyone you saw fall stays down until the next round.
   if(q&&!q.alive&&(m.init||m.dead)&&me.id!==+id){m.init=false;m.root.visible=true;m.collapse(q,dt,m.root.position.distanceTo(cam.position));continue}
   m.root.visible=!!q?.alive&&me.id!==+id;m.dead=0
   if(!m.root.visible){m.init=false;continue}
   m.pose(q,dt,clock,!m.init,m.init?m.root.position.distanceTo(cam.position):0);m.init=true
  }
  const seen=new Set()
  for(const n of r.nades||[]){
   seen.add(n.n);let o=this.nades.get(n.n)
   if(!o){o=this.spare[n.kind].pop();if(!o){o=distant(n.kind);o.right.removeFromParent();o.root.children[0].geometry=this.loose(n.kind);const g=this.spark();g.material.color.set({frag:0xff8a4a,flash:0xe8f4ff,smoke:0x9fd0c0}[n.kind]||0xff9a3c);g.material.opacity=.4;g.scale.setScalar(.2);o.root.add(g)}o.root.scale.setScalar(1.7);o.root.position.set(n.x,n.y,n.z);s.add(o.root);this.nades.set(n.n,o)}
   const far=o.root.position.distanceTo(V(n.x,n.y,n.z));o.root.position.lerp(V(n.x,n.y,n.z),1-Math.exp(-26*dt))
   if(far>.02){o.root.rotation.x+=far*3.4;o.root.rotation.z+=far*2.1}
  }
  for(const [n,o] of this.nades)if(!seen.has(n))this.putAway(n,o)
  this.floor(r.drops,r.t)
  if(r.phase==='armed')this.gone=false
  this.charge.visible=!!r.bomb&&!this.gone;this.bang.tick(dt,this.sky.smoke||[1,1,1],{low:.35,medium:.65,high:1}[opts.detail]??1)
  // The ground shakes when the wave reaches you.
  if(this.jar&&(this.jar.wait-=dt)<=0){this.quake=Math.max(this.quake,this.jar.k);this.jar=null}
  if(r.bomb){
   this.charge.position.set(r.bomb.x,r.bomb.y||0,r.bomb.z);this.red.scale.setScalar(.4+Math.sin(clock*13)*.3)
  }
  this.effects=this.effects.filter(f=>{
    f.ttl-=dt
    if(f.ttl<=0){this.drop(f);return false}
    if(f.v){if(f.fall)f.v.y-=f.fall*dt;else f.v.multiplyScalar(Math.exp(-2.6*dt));f.obj.position.addScaledVector(f.v,dt);if(f.grow)f.obj.scale.addScalar(f.grow*dt)}
    f.obj.material.opacity=Math.min(1,f.ttl/f.total)*(f.dim??(f.grow?.8:1));return true
  })
  const speed=this.last&&this.last.id===me.id?clamp(dist(me,this.last)/(dt*6+.001),0,1):0
  // Ease the view over stairs instead of snapping.
  if(this.last?.id===me.id&&me.ground&&this.last.ground)this.lift=clamp(this.lift+this.last.y-me.y,-.5,.5)
  this.lift*=Math.exp(-13*dt)
  this.last={...me}
  this.bobAmp+=(speed-this.bobAmp)*Math.min(dt*12,1);this.bob+=dt*11*(.5+.5*this.bobAmp)
  let amp=this.bobAmp*(me.ground?1:0)
  cam.position.set(me.x,eye(me)+this.lift+Math.sin(this.bob*2)*amp*.007,me.z)
  // From the hip your view shows part of the climb, and shots land above the crosshair by the rest. gap is that rest.
  this.follow+=((me.zoom?1:VIEW)-this.follow)*(1-Math.exp(-15*dt));const kx=me.rx||0,ky=me.ry||0;this.gap=[kx*(1-this.follow),ky*(1-this.follow)]
  cam.rotation.set(clamp(me.pitch+ky*this.follow+(me.jolt||0),-1.54,1.54),-me.yaw-kx*this.follow,0)
  this.quake*=Math.exp(-2.1*dt);if(this.quake>.01&&opts.shake!==false){const k=this.quake*.034;cam.rotation.x+=(Math.sin(clock*37)+.6*Math.sin(clock*71+2))*k;cam.rotation.y+=(Math.sin(clock*31+1)+.5*Math.sin(clock*59))*k;cam.rotation.z+=Math.sin(clock*27+2)*k*.9}
  this.shake*=Math.exp(-5*dt);if(this.shake>.01&&opts.shake!==false){const k=this.shake*.045;cam.rotation.x+=Math.sin(clock*61)*k;cam.rotation.y+=Math.sin(clock*47+1)*k;cam.rotation.z+=Math.sin(clock*53+2)*k*.8}
  // Bolt-action scopes drop while the bolt is worked, as in CS2.
  const gun=GUNS[me.gun],scoped=this.scoped=!!(me.alive&&me.zoom&&!me.use&&gun.scope&&!me.reload&&!(gun.bolt&&this.view.now?.a.id===me.gun&&this.view.since<1.05))
  let fov=scoped?(gun.scope==='optic'?38:me.close?10:27):opts.fov
  cam.fov+=(fov-cam.fov)*(1-Math.exp(-25*dt));cam.updateProjectionMatrix()
  this.sky.tick(cam,dt,clock,this.onbolt);cam.updateMatrixWorld();this.haze.draw(r,MAPS[r.map],cam,clock,this.sky.smoke||[1,1,1]);this.foggy=me.alive&&this.haze.inside(cam.position)
  this.renderer.clear();this.renderer.render(s,cam)
  if(this.foggy)this.haze.veil(this.renderer,cam,clock,this.sky.smoke||[1,1,1],me.yaw,me.pitch)
  if(!me.alive){this.view.idle();return}
  // Sniper scopes fill the screen. The AUG and SG 553 are looked through, so their gun stays in view.
  const optic=gun.scope==='optic',half=Math.tan(this.fpCam.fov*Math.PI/360);this.lens=scoped&&optic?LENS*this.view.aim:0
  this.view.draw(optic?{...me,zoom:scoped}:{...me,zoom:false},dt,{amp,bob:this.bob,clock,half})
  if(scoped&&!optic)return
  this.renderer.clearDepth();this.renderer.render(this.fps,this.fpCam)
 }
 project(x,y,z){
  let p=V(x,y,z).project(this.cam)
  if(p.z<0||p.z>1||Math.abs(p.x)>1||Math.abs(p.y)>1)return
  return [(1+p.x)*innerWidth/2,(1-p.y)*innerHeight/2]
 }
}
