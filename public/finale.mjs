// GT FOREST live event. All cuts and animation follow the host's event clock.
import {T,V,clamp} from './kit.mjs'
import {EVENT} from './climate.mjs'
import {Giant,Dog} from './giant.mjs'
import {Eruption,Fracture,strike} from './fracture.mjs'
import {Lens,planet} from './cinema.mjs'

const span=(t,a,b)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)}
const mix=(a,b,k)=>a+(b-a)*k, SIZE=60
const {sin,cos,exp}=Math
export const BEAT={grip:5.06,peek:6,lift:9.45,charge:14.55,beam:18,boom:26,end:EVENT.time}
const cues=[['rumble',.18],['grip',BEAT.grip],['grip',BEAT.grip+.35],['peek',BEAT.peek],['lift',10.6],
 ['charge',BEAT.charge],['beam',BEAT.beam],['split',18.36],['split',19.56],['split',20.78],
 ['split',21.86],['split',22.92],['split',23.91],['collapse',24.9],['boom',BEAT.boom],['space',27.45]]
const color=n=>new T.Color(n)
const warm=color(0xffca92),cold=color(0x899fc8),coal=color(0x240d19),dusk=color(0x453051)

export class Finale{
 constructor(world){this.w=world;this.on=false;this.cover=null;this.oncue=null}
 build(){
  if(this.cast)return
  const g=this.cast=new T.Group()
  this.giant=new Giant();this.dog=new Dog()
  this.jobs=[...this.giant.todo,...this.dog.todo]
  this.fx=new Eruption(this.w)
  this.planet=planet()
  this.halo=this.w.spark();this.halo.material.color.set(0x629eff);this.halo.material.opacity=.55
  this.halo.scale.setScalar(119);this.halo.position.copy(this.planet.position);this.halo.position.z-=6
  this.rim=new T.DirectionalLight(0xffb672,2.4);this.rim.position.set(21,10,-25)
  this.key=new T.DirectionalLight(0xffe0c2,1.8);this.key.position.set(-19,25,30)
  g.add(this.giant.root,this.dog.root,this.fx.root,this.planet,this.halo,this.rim,this.key)
 }
 begin(r){
  const w=this.w
  this.on=true;this.t=EVENT.time-r.left
  this.cue=0
  while(this.cue<cues.length&&cues[this.cue][1]<this.t-.5)this.cue++
  this.st=w.stage;this.fov=w.cam.fov;this.near=w.cam.near
  this.build()
  this.lens=new Lens()
  this.fracture=new Fracture(this.st)
  const {hemi,sun}=this.st.root.userData.lit
  this.lit={fill:hemi.intensity,power:sun.intensity,sky:hemi.color.clone(),ground:hemi.groundColor.clone(),color:sun.color.clone(),shadow:sun.shadow.intensity}
  w.scene.add(this.cast)
  w.cam.near=.15
  w.charge.visible=w.trail.visible=w.ring.visible=false
  w.bang.stop();w.haze.reset();w.marks.count=0
  for(const [n,o] of w.nades)w.putAway(n,o)
  for(const o of w.lying.values())o.removeFromParent()
  w.lying.clear()
  w.effects.forEach(f=>w.drop(f));w.effects=[]
  for(const m of Object.values(w.models))m.root.visible=false
  this.screen(0,1)
 }
 stop(){
  if(!this.on)return
  this.on=false
  const w=this.w,{hemi,sun}=this.st.root.userData.lit,l=this.lit
  this.cast.removeFromParent();this.lens.dispose();this.lens=null
  this.fracture.restore();this.fracture=null
  w.sky.u.space.value=w.sky.u.flash.value=0
  this.st.root.visible=this.st.root.userData.peaks.visible=this.st.moving.visible=true
  hemi.color.copy(l.sky);hemi.groundColor.copy(l.ground);sun.color.copy(l.color);sun.shadow.intensity=l.shadow
  w.sky.key='';w.sky.set(this.st,w.sky.air)
  for(const m of Object.values(w.models)){
   m.init=m.floating=false;m.root.visible=false;m.root.rotation.set(0,0,0)
   for(const o of m.root.children)if(o.isMesh&&!o.isSkinnedMesh)o.visible=true
  }
  w.cam.fov=this.fov;w.cam.near=this.near;w.cam.rotation.set(0,0,0);w.cam.updateProjectionMatrix()
  this.screen(0,0,false)
 }
 screen(white,black,on=true){
  if(!this.cover)return
  this.cover.hidden=!on
  const b=this.cover.lastElementChild
  b.style.opacity=Math.max(white,black);b.style.background=white>black?'#fff':'#000'
 }
 draw(me,players,r,dt){
  if(!this.on)this.begin(r)
  const w=this.w,b=BEAT,elapsed=b.end-r.left
  this.t+=dt
  const error=elapsed-this.t
  this.t+=error*(Math.abs(error)>.45?1:1-exp(-3*dt))
  const t=this.t,after=t-b.boom,space=after>=.72,charge=span(t,b.charge,b.beam-.15)
  if(this.jobs.length)this.jobs.shift()()
  if(t>2&&this.jobs.length)while(this.jobs.length)this.jobs.shift()()
  while(this.cue<cues.length&&t>=cues[this.cue][1]){
   const [sound,at]=cues[this.cue++]
   if(t-at<.45)this.oncue?.(sound)
  }
  // Load the replacement meshes over the first few seconds. Nobody in a
  // normal round carries the extra geometry or pays for the shaders.
  const launch=after<0?0:44*(1-exp(-after*.86))+after*3
  if(!this.jobs.length)this.fracture.tick(t-b.beam,launch)
  this.planet.visible=this.halo.visible=space
  this.st.root.userData.peaks.visible=this.st.moving.visible=!space
  this.fx.root.visible=!space
  if(space)this.drift(me,players,dt,after-.72)
  else{
   this.perform(t,charge)
   this.fx.tick(this.dog,t-b.beam,charge,w.set_?.detail)
   this.shots(t)
  }
  this.light(t,space,charge)
  w.cam.updateProjectionMatrix()
  this.lens.draw(w,t,this.focus,this.aperture,space?0:charge,clamp(after*1.75,0,1))
  const intro=this.jobs.length?1:1-span(t,.55,1.55)
  this.screen(span(after,.17,.62)*(1-span(after,.74,1.5)),Math.max(intro,span(t,b.end-1.55,b.end-.12)))
 }
 light(t,space,charge){
  const {sky,cam,scene}=this.w,{hemi,sun}=this.st.root.userData.lit,l=this.lit
  const hot=span(t,18,24),dark=span(t,12.8,18),sunset=span(t,0,6)
  sky.tick(cam,0,t)
  sky.u.space.value=space?1:0
  sky.u.flash.value=space?0:-.36*sunset-.51*dark
  sky.drops.visible=!space&&sky.fall>0
  sky.dome.position.copy(cam.position)
  scene.fog.density=space?0:mix(sky.thick,.0031,span(t,.8,4))
  scene.fog.color.copy(sky.fog).lerp(dusk,.32*sunset+.54*dark).lerp(coal,.5*hot)
  sun.shadow.intensity=l.shadow*(1-span(t,16,21))
  if(space){
   hemi.color.set(0xb5c6ff);hemi.groundColor.set(0x503762);hemi.intensity=.85
   sun.color.set(0xb0caff);sun.intensity=.55
   this.key.color.set(0xffdbb8);this.key.intensity=1.4
   this.rim.color.set(0x90cfff);this.rim.intensity=3.8
  }else{
   hemi.color.copy(l.sky).lerp(cold,.66*sunset)
   hemi.groundColor.copy(l.ground).lerp(coal,charge).lerp(warm,.55*hot)
   hemi.intensity=mix(l.fill,1.09,sunset)*(1-.44*dark)
   sun.color.copy(l.color).lerp(warm,sunset);sun.intensity=l.power*(1-.74*sunset)*(1-dark)
   this.key.color.set(0xffe0c6).lerp(cold,.89*dark)
   this.key.intensity=sunset*(1.76-1.4*dark)
   this.rim.color.set(0xffc276).lerp(cold,dark)
   this.rim.intensity=sunset*(2.18+.74*charge-1.7*hot)
  }
 }
 perform(t,charge){
  const {giant:g,dog:d}=this,b=BEAT
  const up=span(t,b.peek,8.58),stand=span(t,b.lift,11.45),lift=span(t,10.06,12.98)
  const look=sin(span(t,7.37,10)*Math.PI*2),breath=sin(t*1.75)
  g.root.visible=true;g.root.scale.setScalar(SIZE)
  g.root.position.set(0,-82+27*up+10*stand+breath*.15,-50)
  g.root.rotation.set(0,sin(t*.93)*.016,look*.016)
  g.head.rotation.set(.22-.42*lift+.16*charge,look*.4,.046*look+.06*lift)
  g.gaze(look*.36,-.24+.58*lift,Math.max(0,1-Math.abs((t+.95)%3.15-.12)/.095))
  // The wrists land independently. Both palms rotate inward to cradle the ribcage.
  const hold=V(.02*lift+.006*sin(t*1.6),mix(1.02,1.935,lift)+lift*.009*breath,mix(.29,.21,lift))
  d.root.visible=lift>0;d.root.scale.setScalar(SIZE)
  d.root.position.copy(hold).multiplyScalar(SIZE).add(g.root.position)
  d.root.rotation.set(.13*lift+.09*charge,.12*sin(t*1.8)*(1-charge),sin(t*2.4)*.04)
  for(let i=0;i<2;i++){
   const s=i?1:-1,at=b.grip+i*.35,rise=span(t,at-1.01,at-.18),slam=span(t,at-.18,at+.045)
   const y=7+31*rise-7.5*slam+sin(t*4+i)*.08
   const wrist=V(s*.24,(y-g.root.position.y)/SIZE,.105+.116*rise+.031*slam)
   const grip=span(t,b.lift,10.92)
   wrist.lerp(V(hold.x+s*.098,hold.y-.069,hold.z-.046),grip)
   g.reach(i,wrist,V(0,-.52,1).lerp(V(-s*.46,.46,.8),grip),
    V(-s,.22,0).lerp(V(0,1,-.54),grip),V(.7,.84,-1).lerp(V(.93,-.75,-.25),grip))
  }
  const bark=Math.max(0,1-Math.abs(t-13.57)/.17,1-Math.abs(t-13.94)/.17)
  const fire=span(t,b.beam-.34,b.beam+.12)
  d.head.rotation.set(-bark*.27+.12*lift+.39*charge+.24*fire-.23*span(t,18,24),sin(t*1.67)*.26*(1-charge),-.19*sin(t*2.31)*(1-charge))
  this.wag(t,1-.83*charge);d.express(t,bark,charge)
 }
 wag(t,k){
  const d=this.dog
  d.tail.rotation.set(-.35,sin(t*13)*.61*k,sin(t*13+.6)*.62*k)
  d.legs.forEach((l,i)=>{l.rotation.x=l.userData.tilt+sin(t*5+i*2.3)*.28*k})
  d.ears.forEach((e,i)=>{e.rotation.x=-.06+Math.max(0,sin(t*2+i*2))**12*.36*k})
 }
 // Position, point of interest, vertical field of view, lens blur and roll.
 camera(p,a,fov,aperture=0,roll=0){
  const c=this.w.cam
  c.position.copy(p);c.fov=fov;c.lookAt(a);c.rotateZ(roll)
  this.focus=p.distanceTo(a);this.aperture=aperture
 }
 shots(t){
  const b=BEAT,cam=this.w.cam,eye=this.dog.head.getWorldPosition(V()),head=this.giant.head.getWorldPosition(V())
  const cut=(start,end,p,q,a,c,fov,blur=0,roll=0)=>{
   const u=clamp((t-start)/(end-start),0,1)
   this.camera(V(...p).lerp(V(...q),u),V(...a).lerp(V(...c),u),fov,blur,roll)
  }
  if(t<3.62){
   // Skim the ferns and look up past the treehouse as the tremor starts.
   cut(0,3.62,[-15.1,.5,6],[-17.8,3.8,1.2],[-20,1.8,-7],[-14,13,-19],52,3,-.021)
  }else if(t<5.91){
   cut(3.62,5.91,[-21,23,-11],[-9,22,-8],[-14,29,-32],[1,31,-34],53,2,.045)
  }else if(t<8.15){
   cut(5.91,8.15,[7.6,5,17],[6.4,3.1,10],[0,23,-41],[0,38,-46],52,2)
  }else if(t<10.43){
   const u=span(t,8.15,10.75)
   this.camera(V(-12+17*u,head.y+7.3,-25-u*5),head.add(V(.1,9,3.7)),42,6,-.023)
  }else if(t<12.96){
   const u=span(t,10.43,12.96)
   this.camera(V(20-21*u,24+20*u,1-.9*u),V(0,48+26*u,-40),55,1.4,.08*(1-u))
  }else if(t<15.25){
   const u=(t-12.96)/2.29
   this.camera(eye.clone().add(V(11-15*u,-2+5*u,26-u*3)),eye.add(V(0,.9,2.3)),46,6,-.035+u*.07)
  }else if(t<17.98){
   const u=span(t,15.25,18)
   this.camera(eye.clone().add(V(-4+5*u,-6.5,17-5*u)),eye.add(V(0,-1,2.7)),39-6*u,8)
  }else if(t<19.37){
   cut(17.98,19.37,[24,11,18],[16,7,16],[0,38,-34],[0,22,-26],79,0,-.057)
  }else if(t<21.86){
   // A low tracking shot follows the advancing contact patch on the right.
   const target=strike(1,t-b.beam),u=(t-19.37)/2.49
   this.camera(target.clone().add(V(-5.7+3*u,2.42+1.7*u,5.9)),target.add(V(0,1,0)),61,3.5,.07-.1*u)
  }else if(t<24.28){
   const u=(t-21.86)/2.42
   this.camera(V(17-u*29,39+u*9,16-u*3),V(0,0,-1+u*4),60,0,.05)
  }else if(t<25.36){
   cut(24.28,25.36,[-13,3,20],[-8,2.4,18],[1,1.6,6],[0,2.1,9],65,3,.045)
  }else{
   cut(25.36,26.72,[7,13,22],[-2,21,27],[0,5,3],[0,9,4],76)
  }
  if(this.w.set_?.shake!==false){
   const hit=at=>t<at?0:exp((at-t)*6)
   const a=.0009*span(t,1,3)+.021*(hit(5.06)+hit(5.41)+hit(18))+.003*span(t,18,25)+.038*hit(26)
   cam.rotateX(a*sin(t*42));cam.rotateY(a*sin(t*53.2));cam.rotateZ(.6*a*sin(t*29))
  }
 }
 drift(me,players,dt,t){
  const {giant:g,dog:d,w}=this
  const center=V(0,14+t*.15,4)
  // Players rise through the debris. The local player passes nearest the lens.
  let n=0
  for(const [id,m] of Object.entries(w.models)){
   const p=players.find(q=>q.id===+id)
   m.root.visible=!!p
   if(!p)continue
   const own=p.id===me.id,k=own?0:++n,a=k*2.4+.6,r=own?0:3+k*.82
   const at=center.clone().add(V(cos(a)*r,sin(k*1.9)*1.9,-1.5-Math.abs(sin(a))*r))
   if(!own)at.addScaledVector(V(cos(a),sin(k*3),-.4),t*.18)
   m.pose({...p,alive:true,x:at.x,y:at.y,z:at.z,yaw:own?.7:k*1.3,pitch:.2*sin(t*.7+k),ground:false,duck:false,sit:0,reload:0,pin:0,hp:100},dt,t,!m.floating,5)
   m.floating=true
   for(const o of m.root.children)if(o.isMesh&&!o.isSkinnedMesh)o.visible=false
   m.root.position.copy(at);m.root.rotation.set(.2+t*(own?.16:.12+k*.03),(own?2.6:k*1.3)+t*.17,.25*sin(t*.3+k))
  }
  g.root.visible=d.root.visible=true
  g.root.position.set(18-t*.4,-19+t*.48,-54-t*.64);g.root.scale.setScalar(25)
  g.root.rotation.set(.09*sin(t*.45),-.15,-.19+.032*t)
  g.head.rotation.set(.13,-.55+.12*sin(t*.7),.1*sin(t*.9))
  g.gaze(-.22,-.19,Math.max(0,1-Math.abs((t%3.4)-.2)/.12))
  g.reach(0,V(-.54,1.25+.04*sin(t*2),.39),V(-.55,.21,.83),V(.3,1,.2))
  g.reach(1,V(.48,1.6+.025*sin(t*4),.16),V(.46*sin(t*4),1,.15),V(-1,0,.24))
  d.root.scale.setScalar(17)
  d.root.position.set(-8+.68*t,17+.42*t+sin(t*.8)*.72,-21-1.35*t)
  d.root.rotation.set(.08+.18*sin(t*.53),.42*sin(t*.52),.55-.155*t)
  d.head.rotation.set(-.09,.24*sin(t),.18*sin(t*1.2));d.express(t,0,0);this.wag(t,.62)
  this.planet.rotation.y=t*.024
  if(t<3.75){
   this.camera(center.clone().add(V(-1.3+t*.5,.9+.28*t,1.1+.66*t)),center.clone().add(V(.24*t,.6,-1.9)),62,2,.21-.14*t)
  }else if(t<6.07){
   const h=d.head.getWorldPosition(V()),u=(t-3.75)/2.32
   this.camera(h.clone().add(V(-2+3*u,1.2,7+3*u)),h.add(V(1,-.6,0)),48,3,.12-.19*u)
  }else{
   const u=(t-6.07)/3.2
   this.camera(V(4+6*u,18+4*u,-14+6*u),V(5,17,-45),51+u*6,1.1,.08-.07*u)
  }
 }
}
