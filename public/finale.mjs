// The live event on GT FOREST. A giant peeks over the cliffs, holds up a dog, and its eyes blow the map into space.
// Everything follows the time the server says is left, so all players see the same moment.
import {T,V,clamp,rand} from './kit.mjs'
import {EVENT} from './climate.mjs'
import {Giant,Dog} from './giant.mjs'
import {ground} from './sky.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},span=(t,a,b)=>smooth((t-a)/(b-a)),mix=(a,b,k)=>a+(b-a)*k,SIZE=60,Y=V(0,1,0)
// When each part starts, in seconds.
export const BEAT={grip:4,peek:6.4,lift:10.6,charge:15,beam:18,boom:21,end:EVENT.time}
const CUES=[['rumble',.2],['grip',BEAT.grip+.7],['grip',BEAT.grip+1.5],['peek',BEAT.peek],['bark',13.6],['bark',14.3],['charge',BEAT.charge],['beam',BEAT.beam],['boom',BEAT.boom],['space',BEAT.boom+1.2]]
export class Finale{
 constructor(world){this.w=world;this.on=false;this.cover=null;this.oncue=null}
 begin(r){
  const w=this.w;this.on=true;this.t=EVENT.time-r.left;this.cue=CUES.findIndex(c=>c[1]>this.t-.5);if(this.cue<0)this.cue=CUES.length;this.st=w.stage;this.blown=false;this.swap=[];this.next=0;this.hit=0
  if(!this.giant){
   this.giant=new Giant();this.dog=new Dog();this.jobs=[...this.giant.todo,...this.dog.todo];this.eyes=[0,1].map(()=>w.spark())
   const beam=(r,c,o)=>{const m=new T.Mesh(new T.CylinderGeometry(r,r,1,12,1,true).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:c,transparent:true,opacity:o,depthWrite:false,blending:T.AdditiveBlending,fog:false,side:T.DoubleSide}));m.frustumCulled=false;return m}
   this.beams=[0,1].map(()=>[beam(.55,0xffa45c,.5),beam(.22,0xffffff,.95)]);this.spots=[0,1].map(()=>w.spark());this.planet=this.world()
   for(const s of [...this.eyes,...this.spots]){s.material.color.set(0xffb066);s.material.fog=false}
  }else this.jobs=this.jobs||[]
  // Pieces of the map are cut ready while the giant is on screen.
  this.cuts=[];this.st.root.traverse(o=>{if(o.isMesh&&o.geometry.attributes.position&&o!==this.st.root.userData.peaks)this.cuts.push(o)})
  const {hemi,sun}=this.st.root.userData.lit;this.lit={hemi:hemi.intensity,sun:sun.intensity,sky:hemi.color.clone(),ground:hemi.groundColor.clone(),color:sun.color.clone(),shadow:sun.shadow.intensity}
  this.fov=w.cam.fov;w.scene.add(this.giant.root,this.dog.root,...this.eyes,...this.spots,...this.beams.flat(),this.planet);this.hide()
 }
 hide(){for(const o of [...this.eyes,...this.spots,...this.beams.flat(),this.planet])o.visible=false}
 world(){
  const g=new T.SphereGeometry(30,96,64),p=g.attributes.position,c=[],a=V(0,0,0),k=new T.Color(),d=new T.Color(),wave=(x,y,z)=>Math.sin(x*1.7+Math.sin(z*2.1)*1.3)*Math.cos(y*2.3+Math.sin(x*1.1))+.5*Math.sin(x*4.1+z*3.7+Math.sin(y*5))*Math.cos(z*4.4)+.25*Math.sin(x*9+y*7)*Math.sin(z*11)
  for(let i=0;i<p.count;i++){a.fromBufferAttribute(p,i).multiplyScalar(1/13);const n=wave(a.x,a.y,a.z);k.set(0x1d4f8c);if(n>.12)k.set(0x3f7a45).lerp(d.set(0x9a8a5a),clamp((n-.3)*1.4,0,1));k.lerp(d.set(0xf2f6fa),Math.max(span(Math.abs(a.y),1.95,2.15),.75*span(wave(a.y*1.6+4,a.x*1.3,a.z*2),.35,.8)));c.push(k.r,k.g,k.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(c,3));const o=new T.Group(),halo=this.w.spark();halo.material.color.set(0x3f86d8);halo.material.opacity=.55;halo.material.fog=false;halo.scale.setScalar(88);halo.position.set(0,0,-6);o.add(halo,new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,fog:false})));o.position.set(-62,34,-112);return o
 }
 // Splits a mesh into chunks a few metres wide. Each triangle remembers the middle of its chunk.
 cut(o){
  const from=o.geometry,g=from.index?from.toNonIndexed():from.clone(),p=g.attributes.position,c=new Float32Array(p.count*3)
  for(let i=0;i<p.count;i+=3)for(let k=0;k<3;k++){const m=(p.array[i*3+k]+p.array[i*3+3+k]+p.array[i*3+6+k])/3,v=(Math.floor(m/2.6)+.5)*2.6+.01;c[i*3+k]=c[i*3+3+k]=c[i*3+6+k]=v}
  g.setAttribute('cell',new T.BufferAttribute(c,3));this.swap.push([o,from,g,o.frustumCulled])
 }
 explode(){
  while(this.cuts.length)this.cut(this.cuts.pop())
  for(const [o,,g] of this.swap){o.geometry=g;o.frustumCulled=false}
  this.blown=true;const p=this.st.root.userData.peaks;if(p)p.visible=false;if(this.st.moving)this.st.moving.visible=false;this.w.marks.count=0
 }
 stop(){
  if(!this.on)return
  this.on=false;const w=this.w,{hemi,sun}=this.st.root.userData.lit,l=this.lit;ground.burst.value=0;w.sky.u.space.value=w.sky.u.flash.value=0
  if(this.blown)for(const [o,from,,c] of this.swap){o.geometry=from;o.frustumCulled=c}
  for(const [,,g] of this.swap)g.dispose();this.swap=[];this.cuts=[]
  const p=this.st.root.userData.peaks;if(p)p.visible=true;if(this.st.moving)this.st.moving.visible=true
  hemi.color.copy(l.sky);hemi.groundColor.copy(l.ground);sun.color.copy(l.color);sun.shadow.intensity=l.shadow;w.sky.key=''
  for(const o of [this.giant.root,this.dog.root,...this.eyes,...this.spots,...this.beams.flat(),this.planet])o.removeFromParent()
  for(const m of Object.values(w.models)){m.init=m.floating=false;m.root.visible=false;m.root.rotation.set(0,0,0);for(const o of m.root.children)if(o.isMesh&&!o.isSkinnedMesh)o.visible=true}
  w.cam.fov=this.fov;w.cam.rotation.set(0,0,0);w.effects.forEach(f=>w.drop(f));w.effects=[]
  this.screen(0,0,false)
 }
 // The black bars, and the cover that fades to white or black.
 screen(white,black,on=true){const c=this.cover;if(!c)return;c.hidden=!on;const b=c.lastElementChild;b.style.opacity=Math.max(white,black);b.style.background=white>black?'#fff':'#000'}
 draw(me,players,r,dt,clock){
  if(!this.on)this.begin(r)
  const w=this.w,cam=w.cam,sky=w.sky,left=EVENT.time-r.left
  this.t+=dt;this.t+=(left-this.t)*(Math.abs(left-this.t)>.6?1:1-Math.exp(-2*dt));const t=this.t
  if(this.jobs.length)this.jobs.shift()()
  else if(t>2&&this.cuts.length&&!this.blown&&(this.gap=(this.gap||0)-dt)<0){this.gap=.12;this.cut(this.cuts.pop())}
  while(this.cue<CUES.length&&t>=CUES[this.cue][1]){this.oncue?.(CUES[this.cue][0]);this.cue++}
  if(t>=BEAT.boom&&!this.blown)this.explode()
  const b=BEAT,space=t>=b.boom,after=t-b.boom,{hemi,sun}=this.st.root.userData.lit
  if(space)this.drift(me,players,dt,clock,after);else this.scene(t,dt,clock)
  // Light: the day fades as the eyes charge, then hard sunlight in space.
  const dark=span(t,b.charge,b.beam)*.8
  sky.tick(cam,dt,clock,w.onbolt);sky.u.space.value=space?1:0;if(!sky.flash||sky.flash<.05)sky.u.flash.value=space?0:-dark;if(space)sky.drops.visible=false
  const fog=w.scene.fog;fog.density=space?0:mix(sky.thick,.0036,span(t,0,1.5));fog.color.copy(sky.fog).multiplyScalar(1-dark)
  if(space){hemi.color.set(0x8fa6dc);hemi.groundColor.set(0x2b2450);hemi.intensity=1.15;sun.color.set(0xfff1dc);sun.intensity=3.1;sun.shadow.intensity=0}
  else{const lift=Math.max(1,1.9/this.lit.hemi);hemi.intensity=this.lit.hemi*mix(1,lift,span(t,3,7))*(1-dark*.75);sun.intensity=Math.max(this.lit.sun,1.2)*(1-dark)}
  ground.burst.value=space?46*(1-Math.exp(-after*.16))+after*.5:0
  w.effects=w.effects.filter(f=>{f.ttl-=dt;if(f.ttl<=0){w.drop(f);return false}if(f.v){if(f.fall)f.v.y-=f.fall*dt;f.obj.position.addScaledVector(f.v,dt);if(f.grow)f.obj.scale.addScalar(f.grow*dt)}f.obj.material.opacity=Math.min(1,f.ttl/f.total)*(f.grow?.8:1);return true})
  cam.updateProjectionMatrix();w.renderer.clear();w.renderer.render(w.scene,cam)
  const start=this.jobs.length?1:1-span(t,1.1,2.2);this.screen(space?1-span(after,.15,1.9):span(t,b.boom-.35,b.boom-.02),Math.max(start,span(t,b.end-2,b.end-.5)))
 }
 scene(t,dt,clock){
  const w=this.w,cam=w.cam,b=BEAT,{giant,dog}=this,shake=.12*span(t,0,2)*(1-span(t,5,7))+.3*span(t,b.charge,b.beam)+.5*span(t,b.beam,b.boom)+this.hit;this.hit*=Math.exp(-5*dt)
  for(const m of Object.values(w.models))m.root.visible=false
  w.charge.visible=w.trail.visible=w.ring.visible=false;for(const s of w.smokes)s.visible=false;for(const [n,o] of w.nades)w.putAway(n,o)
  // Rises from behind the north cliff, then stands taller as the dog goes up.
  const up=span(t,b.peek,b.peek+2.6),tall=span(t,b.lift,b.lift+2),lift=span(t,b.lift+.3,b.lift+3),sway=Math.sin(clock*.9)*.006
  giant.root.scale.setScalar(SIZE);giant.root.position.set(0,mix(-84,-54,up)+9*tall,-50);giant.root.rotation.set(0,sway*3,0)
  const look=t<b.lift?Math.sin(clamp((t-b.peek-1.6)/2.4,0,1)*Math.PI*2):0;giant.head.rotation.set(mix(.16,-.16*lift+.12,span(t,b.lift,b.lift+2)),look*.42,sway*4+look*.05)
  const blink=Math.max(0,1-Math.abs(((t+.4)%3.1)-.12)/.11);giant.gaze(look*.4,-.28+.55*lift*(t<b.charge?1:.6),blink)
  // Two hands on the edge, one after the other. Later both hold the dog.
  dog.root.scale.setScalar(SIZE);const hold=V(.035*lift+Math.sin(clock*1.3)*.008,mix(.95,1.95,lift),mix(.24,.165,lift))
  dog.root.visible=lift>0;dog.root.position.copy(hold).multiplyScalar(SIZE).add(giant.root.position);dog.root.rotation.set(.24*lift,Math.sin(clock*2.1)*.05*(1-span(t,b.charge,b.charge+1)),Math.sin(clock*2.7)*.04)
  for(const i of [0,1]){
   const s=i?1:-1,g=span(t,b.grip+(i?.8:0),b.grip+(i?1.5:.7)),edge=V(s*.25,(32+4*(1-g)-giant.root.position.y)/SIZE,mix(.17,.275,g)),from=V(s*.25,(4-giant.root.position.y)/SIZE,.1),grip=from.lerp(edge,g),held=V(hold.x+s*.105,hold.y-.01,hold.z-.04),wrist=grip.lerp(held,tall)
   giant.reach(i,wrist,V(0,-.35,1).lerp(V(-s*.22,.42,.85),tall),V(-s,.3,0).lerp(V(0,1,-.5),tall),V(.7,.9,-1).lerp(V(.8,-.8,-.25),tall))
  }
  this.wag(clock,1-span(t,b.charge,b.charge+1.5)*.7);const bark=Math.max(0,1-Math.abs(t-13.7)/.18,1-Math.abs(t-14.4)/.18);dog.head.rotation.set(-.3*bark+.2*span(t,b.charge,b.beam),Math.sin(clock*1.4)*.3*(1-span(t,b.charge-1,b.charge+.5)),Math.sin(clock*1.9)*.12*(1-span(t,b.charge,b.beam)))
  // Low in the clearing, then closer to the dog as it charges.
  const zoom=span(t,b.charge-.4,b.charge+2.4)*(1-span(t,b.beam,b.beam+.9)),near=span(t,2,12),wide=span(t,b.beam,b.beam+.9),aim=V(0,mix(mix(24,37,up),53,lift),-46).lerp(V(0,dog.root.position.y+5,-36),zoom).lerp(V(0,42,-46),wide)
  cam.fov=mix(mix(mix(62,44,span(t,b.peek-1,b.peek+2)),58,lift),30,zoom)+25*wide;cam.position.set(Math.sin(t*.16)*1.6,mix(10.5,13.5,near)+6*wide,mix(24,19,near)+6*wide);cam.lookAt(aim);cam.rotation.x+=Math.sin(clock*41)*shake*.012*(1-zoom*.6);cam.rotation.y+=Math.sin(clock*37+1)*shake*.012*(1-zoom*.6);cam.rotation.z+=Math.sin(clock*33+2)*shake*.01
  // Grit falls from the edge while the hands land, and loose stones float up before the blast.
  this.next-=dt
  if(this.next<0&&(t>b.grip+.4&&t<b.peek+1.5||t>b.charge)){this.next=.045;const late=t>b.charge,o=w.effect('dust',late?2.2:1.6,()=>new T.Sprite(new T.SpriteMaterial({map:w.puff_,transparent:true,depthWrite:false}))),f=w.effects.at(-1);o.material.color.set(late?0xb99a7c:0x8d877d);o.scale.setScalar(late?.18+rand()*.3:1.5+rand()*2)
   o.position.set(late?(rand()-.5)*34:(rand()<.5?-1:1)*(12+rand()*4),late?rand()*3:29+rand()*2,late?-20+rand()*32:-28+rand()*2);f.v=late?V(0,3+rand()*6,0):V((rand()-.5)*3,-1,2+rand()*3);f.fall=late?-2:7;f.grow=late?.01:1.6}
  if(this.cue>1&&t>b.grip+.7&&t<b.grip+.8||t>b.grip+1.5&&t<b.grip+1.6)this.hit=1.4
  this.glow(t,clock,dt)
 }
 wag(clock,k){const {dog}=this;dog.tail.rotation.set(-.35,Math.sin(clock*13)*.5*k,Math.sin(clock*13+.6)*.55*k);dog.legs.forEach((l,i)=>{l.rotation.x=l.userData.tilt+Math.sin(clock*5.2+i*2.3)*.3*k});dog.ears.forEach((e,i)=>{e.rotation.x=-.06+Math.max(0,Math.sin(clock*1.7+i*2))**12*.35})}
 // The dog's eyes: a dim shine, then blinding, then two beams across the ground.
 glow(t,clock,dt){
  if(this.jobs.length)return
  const w=this.w,b=BEAT,k=span(t,b.charge,b.beam-.3),fire=t>=b.beam&&t<b.boom,at=this.dog.eyes.map(e=>e.getWorldPosition(V(0,0,0)));this.dog.root.updateMatrixWorld(true)
  this.dog.eyes.forEach((e,i)=>{e.getWorldPosition(at[i]);e.material.color.setRGB(1,mix(.72,.9,k),mix(.42,.72,k));e.scale.setScalar(1+.18*k);const s=this.eyes[i];s.visible=this.dog.root.visible;s.position.copy(at[i]).add(V(0,0,.7));s.scale.setScalar(1.6+k*(3.4+Math.sin(clock*31+i)*.5)+(fire?2:0));s.material.opacity=.4+.35*k})
  for(const i of [0,1]){
   for(const m of this.beams[i])m.visible=fire;this.spots[i].visible=fire;if(!fire)continue
   const u=(t-b.beam)/(b.boom-b.beam),s=i?1:-1,to=V(s*mix(16,1.5,smooth(u))+Math.sin(t*5+i*2)*2.5,.3,mix(-22,9,smooth(u))+Math.cos(t*4+i)*2),grow=smooth((t-b.beam)/.15)
   this.beams[i].forEach((m,j)=>{m.position.copy(at[i]).lerp(to,.5);m.lookAt(to);const r=grow*(1+.18*Math.sin(clock*47+i+j*2));m.scale.set(r,r,at[i].distanceTo(to))});this.spots[i].position.copy(to).setY(1);this.spots[i].scale.setScalar(9+Math.sin(clock*39+i)*1.5)
   this.pop=(this.pop||0)-dt;if(this.pop<0){this.pop=.13;w.blast({x:to.x,y:.7,z:to.z},true);this.hit=1;this.onblast?.()}
  }
 }
 // Weightless: everyone tumbles between pieces of the map while the two of them float past.
 drift(me,players,dt,clock,s){
  const w=this.w,cam=w.cam,{giant,dog}=this;for(const o of [...this.beams.flat(),...this.spots])o.visible=false
  const mine=V(0,14+s*.12,4);let n=0
  for(const [id,m] of Object.entries(w.models)){
   const p=players.find(p=>p.id===+id);m.root.visible=!!p;if(!p)continue
   const own=p.id===me.id,k=own?0:++n,a=k*2.4+.6,d=own?0:2.6+k*.75,at=mine.clone().add(V(Math.cos(a)*d,Math.sin(k*1.9)*1.9,-1.5-Math.abs(Math.sin(a))*d)).addScaledVector(V(Math.cos(a),Math.sin(k*3),-.4),own?0:s*.13)
   m.pose({...p,alive:true,x:at.x,y:at.y,z:at.z,yaw:own?.7:k*1.3,pitch:.2*Math.sin(clock*.7+k),ground:false,duck:false,reload:0,pin:0,hp:100},dt,clock,!m.floating,5);m.floating=true
   for(const o of m.root.children)if(o.isMesh&&!o.isSkinnedMesh)o.visible=false
   m.root.position.copy(at);m.root.rotation.set(.35+s*(own?.16:.12+k*.03),(own?2.6:k*1.3)+s*.1,.25*Math.sin(s*.3+k))
  }
  const near=span(s,0,3);giant.root.position.set(25-s*.35,-22+s*.5,-54-s*1.1);giant.root.scale.setScalar(26);giant.root.rotation.set(.1*Math.sin(s*.3),-.28+s*.012,-.16+s*.012);giant.head.rotation.set(-.02,-.12+.12*Math.sin(s*.7),.06*Math.sin(s*.9));giant.gaze(-.12,-.05,Math.max(0,1-Math.abs((s%3.4)-.2)/.12))
  // One hand waves, the dog floats beside the other on its leash.
  giant.reach(0,V(-.42,1.62+.02*Math.sin(s*6),.2),V(.45*Math.sin(s*5),1,.1),V(1,0,.25));giant.reach(1,V(.5,1.2+.02*Math.sin(s),.3),V(.5,.1,1),V(-.4,1,0))
  dog.root.visible=true;dog.root.scale.setScalar(26);dog.root.position.set(43-s*.35,14+s*.5+Math.sin(s*.8)*.8,-45-s*1.1);dog.root.rotation.set(.15*Math.sin(s*.5),-.45+.25*Math.sin(s*.4),-.25+s*.03);dog.head.rotation.set(0,-.2+.25*Math.sin(s*.9),.15*Math.sin(s*1.1));this.wag(clock,1)
  dog.eyes.forEach((e,i)=>{e.scale.setScalar(1);e.material.color.setRGB(1,.8,.5);const g=this.eyes[i];g.visible=true;e.getWorldPosition(g.position);g.position.z+=.4;g.scale.setScalar(1.1);g.material.opacity=.45})
  this.planet.visible=true;this.planet.rotation.y=s*.02
  cam.fov=mix(74,60,near);cam.position.set(mine.x-.5+Math.sin(s*.1)*.9,mine.y+.7+s*.03,mine.z+3.3+s*.1);cam.lookAt(V(mine.x+1.15+s*.05,mine.y+.75,mine.z-3));cam.rotation.z+=.1*Math.sin(s*.22)
 }
}
