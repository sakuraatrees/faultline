// First-person weapon: hands, firing, bolts, reloads, knife swings, drawing and inspecting.
// Reload timings are fractions of the server reload, so a weapon change cancels cleanly.
import {T,V,cone,shape,group,rand} from './kit.mjs'
import {GUNS} from './weapons.mjs'
import {SKINS} from './skins.mjs'
import {assemble,dig,wear,dress,modelOf,fit,loader,transfer,grasp,support,forearm,pose,helper,looseGlove,live,flexed,drifting,poseOf} from './guns.mjs'
import {relaxed,mixPose} from './gloves.mjs'
import {Work} from './work.mjs'
const P=(u,v,x=0)=>V(x/100,v/100,-u/100),clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)}
const ease=(t,a,b)=>smooth((t-a)/(b-a)),bump=(t,a,b,c,d)=>ease(t,a,b)-ease(t,c,d)
// Eased position along [time, point] keys.
function track(t,keys){
 for(let i=1;i<keys.length;i++)if(t<keys[i][0])return keys[i-1][1].clone().lerp(keys[i][1],ease(t,keys[i-1][0],keys[i][0]))
 return keys.at(-1)[1].clone()
}
function around(o,pivot,axis,angle,offset){
 o.quaternion.setFromAxisAngle(axis,angle);o.position.copy(pivot).sub(pivot.clone().applyQuaternion(o.quaternion));if(offset)o.position.add(offset)
}
// How much of half the screen's height the glass of the AUG and SG 553 takes up while aiming.
export const LENS=.62
const X=V(1,0,0),Z=V(0,0,1),ZERO=V(0,0,0),SHELL=new T.CylinderGeometry(.0042,.0046,.026,8)
// A Raider's shirt is rolled up to the elbow, a Warden wears a charcoal jacket.
const sleeves=[0xc9b69c,0x4a5058]
// Inspecting lasts longer and gets showier with rarity, by skin tier.
const SHOW=[4.3,5,6,6.6,7.8],BLADE=[3.6,4.3,5.3,6.6,7.8],GLOVES=[6.2,6.2,6.2,6.8,7.6]
const TAU=Math.PI*2
// Seconds for one hand to take over from another, and the furthest a wrist bends.
const RELAY=.15,WRIST=.85
// A knock that rings out: s seconds since it landed.
const ring=(s,speed=26,fade=9)=>s>0?Math.sin(s*speed)*Math.exp(-s*fade):0
// How a knife rests: palm down, the blade lying forward across the view. f is where the knuckles point and b out of the
// back of the hand. A karambit is held the other way round, ring at the thumb and blade past the little finger.
const lying=(f,b)=>{f=V(...f).normalize();const r=V(...b).cross(f).normalize(),n=f.clone().cross(r);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(n,r,f.negate()))}
const HOLD={blade:{at:V(.1,-.1,-.36),q:lying([.3,.28,-.9],[.12,.8,.6])},karambit:{at:V(.12,-.125,-.36),q:lying([-.42,.5,-.78],[.02,.75,.62])}}
const RING=P(1.2,-10.9),TURNED=-5.5
// The free hand is raised and open, in line with its forearm. f is where the fingers point and b out of its back.
const OFF={at:V(-.193,-.112,-.375),elbow:V(-.345,-.38,-.1),q:(()=>{const f=V(.3,.55,-.78).normalize(),r=f.clone().cross(V(-.7,.55,.3)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f.clone().cross(r),r,f.clone().negate()))})()}
// When each reload sound lands. Shared with game.mjs. empty adds the rack.
export function cues(id,empty){
 const g=GUNS[id]
 if(g.shells)return [[.66,.8,'shell']]
 if(id==='r8')return [[.17,.7,'out'],[.62,.85,'in'],[.79,.8,'home']]
 return [[.23,.75,'out'],[.615,1,'in'],...(empty||g.slot===1&&g.type==='Machine gun'?[[.8,.8,'back'],[.87,.95,'home']]:[])]
}
export class Viewmodel{
 constructor(scene,glow){
  this.scene=scene;this.glow=glow;this.held={};this.id='';this.age=9;this.since=9;this.kick=0;this.pose=0;this.aim=0;this.look=9;this.swing=1;this.brass=[];this.empty=false;this.flash=0
  this.light=new T.PointLight(0xff9631,0,2.4);scene.add(this.light)
  this.shellMat=new T.MeshStandardMaterial({color:0xc79a45,metalness:.9,roughness:.25})
  this.swayX=this.swayY=this.dip=this.fall=0;this.turned=null;this.airborne=false;this.puffs=[];this.puffAt=0
  this.hurl=9;this.pull=0;this.span=3.6;this.jobs={};this.under=0;this.looked=9;this.cut=false;this.tuck=0;this.was=[0,1].map(()=>({node:null,at:V(0,0,0),turn:new T.Quaternion(),slip:V(0,0,0),twist:new T.Quaternion(),t:9}));this.stood={at:V(0,0,0),turn:new T.Quaternion()};this.past=[null,null];this.give=this.push=0;this.toil=this.lean=this.twist=this.told=0;this.work=new Work(scene,sleeves);this.makeAura()
  for(let i=0;i<14;i++){const m=new T.Mesh(SHELL,this.shellMat);m.visible=false;scene.add(m);this.brass.push({m,ttl:0,v:V(0,0,0),spin:0})}
 }
 // Rings and motes that surround a floating weapon.
 makeAura(){
  const g=this.aura=new T.Group(),add=o=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,...o});this.ringMat=add();this.burstMat=add();this.moteMat=new T.SpriteMaterial({map:this.glow,transparent:true,depthWrite:false,blending:T.AdditiveBlending});this.haloMat=this.moteMat.clone()
  const torus=new T.TorusGeometry(1,.006,5,72);this.rings=[0,1,2].map(()=>{const m=new T.Mesh(torus,this.ringMat);g.add(m);return m})
  this.burst=new T.Mesh(new T.RingGeometry(.93,1,64),this.burstMat);g.add(this.burst)
  this.halo=new T.Sprite(this.haloMat);g.add(this.halo);this.motes=Array.from({length:26},(_,i)=>{const m=new T.Sprite(this.moteMat);m.userData={a:rand()*TAU,r:.55+rand()*.75,h:rand()*2-1,s:.5+rand()*1.2,z:.35+rand()*.65};g.add(m);return m})
  g.visible=false;this.scene.add(g)
 }
 // Every weapon borrows the same few helping hands.
 // Five short-job hands serve every weapon. World.warm has them built before they are needed.
 missing(){return ['pinch1','pinch-1','open1','open-1','point1'].filter(k=>!this.jobs[k])}
 lend(k){return this.jobs[k]??=helper(k.slice(0,k.endsWith('-1')?-2:-1),k.endsWith('-1')?-1:1)}
 spare(h,name,side){const k=name+side,g=this.lend(k);if(g.parent!==h.root)h.root.add(g);if(g.userData.gloves!==h.gloves)dress(g,g.userData.gloves=h.gloves);h.extra[k]=g;return g}
 // One hand hands over to another without a jump: the new one starts where the old one was, and the fingers follow.
 // Both are placed by the middle of the palm, in the weapon's own space.
 relay(h,hands,dt){
  if(this.relayed!==h){this.relayed=h;this.past=[null,null]}
  const root=h.root
  for(let n=0;n<2;n++){
   let m=hands[n],p=this.past[n];if(!m||!m.visible||!m.userData.face){this.past[n]=null;continue}
   const turn=m.quaternion.clone().multiply(m.userData.face.turn),mid=m.userData.face.mid.clone().applyQuaternion(m.quaternion).add(m.position)
   if(m.parent!==root){const o=m.parent;turn.premultiply(o.quaternion);mid.applyQuaternion(o.quaternion).add(o.position)}
   // After a cut the weapon is somewhere else, so the last place counts from the eye.
   if(p&&this.cut){const s=this.stood,i=root.quaternion.clone().invert();p.mid.applyQuaternion(s.turn).add(s.at).sub(root.position).applyQuaternion(i);p.turn.premultiply(s.turn).premultiply(i);p.go.set(0,0,0)}
   if(!p)p=this.past[n]={want:m,shown:m,len:RELAY,mid:mid.clone(),turn:turn.clone(),slip:V(0,0,0),go:V(0,0,0),twist:new T.Quaternion(),t:9}
   else if(p.want!==m||this.cut&&p.mid.distanceTo(mid)>.02){
    // A longer way takes a little longer. Too far to be the same reach at all, such as after a pause, and it just appears.
    const far=p.mid.distanceTo(mid),near=far<.75;p.was=p.want===m?null:p.want;p.want=m;p.t=near?0:9;p.len=clamp(far/1.5,RELAY,.34)
    if(near){p.slip.copy(p.mid).add(p.go).sub(mid);p.twist.copy(p.turn).multiply(turn.clone().invert())}
   }
   p.t+=dt;const k=1-smooth(p.t/p.len)
   if(k>0){mid.addScaledVector(p.slip,k);turn.premultiply(new T.Quaternion().slerp(p.twist,k))}
   // A helping hand closes into a fist before the holding hand takes its place.
   let shown=m;const job=m.userData.job
   if(!job&&p.was?.userData.job&&p.t<RELAY*.75){shown=p.was;m.visible=false;shown.visible=true;hands[n]=shown}
   if(shown.userData.job){const c=job?1-smooth(p.t/(RELAY*1.2)):smooth(p.t/(RELAY*.75));if(shown.userData.curl!==c){shown.userData.curl=c;shown.userData.sway([c,0])}}
   if(k>0||shown!==m){const f=shown.userData.face;shown.quaternion.copy(turn).multiply(f.turn.clone().invert());shown.position.copy(mid).sub(f.mid.clone().applyQuaternion(shown.quaternion));if(shown.parent!==root){const o=shown.parent,i=o.quaternion.clone().invert();shown.position.sub(o.position).applyQuaternion(i);shown.quaternion.premultiply(i)}}
   p.go.copy(mid).sub(p.mid).clampLength(0,.05);p.mid.copy(mid);p.turn.copy(turn)
  }
  this.stood.at.copy(root.position);this.stood.turn.copy(root.quaternion)
 }
 // Gloves show on whatever hands this weapon uses.
 clothe(h,id=''){if(h.gloves===id)return;h.gloves=id;for(const g of [h.left,h.right,h.leftGrab,h.off,...(h.empties||[]),h.extra.live])if(g)dress(g,id)}
 get(id,model){
  const key=id+model
  if(this.held[key])return this.held[key]
  if(id==='hands')return this.held[key]=this.nothing()
  const root=new T.Group(),a=assemble(id,model),{meta}=a,size=fit(id,model),h={root,a,meta,guns:[a],extra:{},feed:size.feed};a.size=size.right
  root.add(a.root)
  h.right=grasp(1,size.right);root.add(h.right)
  h.arms=[0,1].map(t=>{const g=[-1,1].map(s=>forearm(sleeves[t],false,!t,s));g.forEach(o=>root.add(o));return g})
  if(meta.twin){
   // The second pistol hangs off the left hand.
   const b=assemble(id,model);h.other=group(root,-.17,0,0);h.other.add(b.root);h.guns.push(b);h.left=grasp(-1,size.right);h.other.add(h.left);h.leftGrab=null
  }else if(meta.hold){
   const cup=meta.hold[2]==='cup';h.left=cup?support(-1,size.left):grasp(-1,size.left);h.leftGrab=h.feed?loader(meta,size):meta.kind==='shell'?pose('pinch',-1):grasp(-1,size.mag);root.add(h.left,h.leftGrab)
   h.home=P(meta.hold[0],cup?size.left.bottom:meta.hold[1])
  }
  if(meta.kind==='knife'){const rest={...poseOf('rest'),q:relaxed(.72)};[-.1,-.03,.05,.14].forEach((n,i)=>{rest.q[i][0]=n});h.off=drifting([rest,{...rest,q:relaxed(1.2)},{...rest,q:relaxed().map((n,f)=>n.map((a,j)=>a+(j?.12*Math.sin(f*1.7+.6):0)))}],-1);root.add(h.off)}
  if(meta.kind==='nade'){h.left=h.leftGrab=grasp(-1,{F:.9,B:.9,W:.5});root.add(h.left)}
  h.flash=group(root,...P(...(meta.muzzle||[0,0])).toArray())
  const flare=new T.Sprite(new T.SpriteMaterial({color:0xff9525,map:this.glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false}));flare.scale.setScalar(.34);h.flash.add(flare)
  for(let i=0;i<5;i++){const g=group(h.flash);g.rotation.z=i*1.26;shape(g,cone,new T.MeshBasicMaterial({color:0xffe58a,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false}),0,.03,-.045,.026,.13,.03,-1.1)}
  return this.held[key]=h
 }
 // Empty hands: gloved, bare, and a pair of gloves that can come off.
 nothing(){
  const root=new T.Group(),add=o=>{o.visible=false;root.add(o);return o},pair=f=>[-1,1].map(s=>add(f(s))),h={root,meta:{kind:'empty',grip:[0,0]},guns:[],extra:{},a:{id:'hands',parts:{}}}
  const rest=poseOf('rest'),q=relaxed().map((n,f)=>n.map((a,j)=>a+(j?.14*Math.sin(f*1.7+.6):0)));h.worn=pair(s=>drifting([rest,{...rest,q:relaxed(1.5)},{...rest,q}],s));h.skin=pair(s=>pose('rest',s,true));h.hold=pair(s=>pose('pinch',s,true));h.tug=pair(s=>pose('pinch',s))
  h.loose2=pair(s=>{const g=looseGlove();g.scale.x=s;return g});h.empties=[...h.worn,...h.tug,...h.loose2]
  h.arms=[0,1].map(t=>pair(s=>forearm(sleeves[t],false,!t,s)));h.bareArms=[0,1].map(t=>pair(s=>forearm(sleeves[t],true,!t,s)));return h
 }
 // After a cut the weapon glides from where it was, spins and tosses included. node carries it, and sits in the root for a second pistol.
 settle(h,node,a,w,dt){
  const over=node===h.root?null:h.root,turn=node.quaternion.clone().multiply(a.root.quaternion),at=h.a.middle.clone().applyQuaternion(a.root.quaternion).add(a.root.position).applyQuaternion(node.quaternion).add(node.position)
  if(over){turn.premultiply(over.quaternion);at.applyQuaternion(over.quaternion).add(over.position)}
  if(w.node!==node){w.node=node;w.t=9}
  else if(this.cut){w.t=0;w.twist.copy(w.turn).multiply(turn.clone().invert());w.slip.copy(w.at).sub(at)}
  w.t+=dt;const k=1-smooth(w.t/.17)
  if(k>0){
   const q=new T.Quaternion().slerp(w.twist,k),goal=at.clone().addScaledVector(w.slip,k);turn.premultiply(q);at.copy(goal)
   // Work back from the weapon to what carries it.
   const n=turn.clone().multiply(a.root.quaternion.clone().invert()),p=goal.sub(h.a.middle.clone().applyQuaternion(a.root.quaternion).add(a.root.position).applyQuaternion(n))
   if(over){const i=over.quaternion.clone().invert();n.premultiply(i);p.sub(over.position).applyQuaternion(i)}
   node.quaternion.copy(n);node.position.copy(p)
  }
  w.turn.copy(turn);w.at.copy(at)
 }
 // Forearms always run back to the elbows.
 sleeve(h,hands,team){
  h.root.updateMatrixWorld(true)
  for(const [set,bare] of [[h.arms,false],[h.bareArms,true]])set?.forEach((pair,t)=>pair.forEach((arm,n)=>{
   const palm=hands[n];arm.visible=t===team&&!!palm?.visible&&!!palm.userData.bare===bare;if(!arm.visible)return
   const wrap=h.meta.hold?.[2]==='wrap',cup=h.meta.hold?.[2]==='cup'
   const wrist=h.root.worldToLocal(palm.localToWorld(palm.userData.wrist.clone())),face=palm.userData.face
   const elbow=h.root.worldToLocal(!n&&palm===h.off?OFF.elbow.clone():n?V(wrap?.29:h.off?.34:.25,wrap?-.295:-.36,.1):V(wrap?-.275:cup?-.228:h.off?-.42:-.33,wrap?-.285:cup?-.338:-.34,.06))
   // Elbows belong to the body, so they only partly follow the weapon as it turns, and trail behind a hand that reaches away.
   if(h.base&&palm!==h.off){
    const body=h.root.worldToLocal(elbow.clone().add(h.base));elbow.lerp(body,n?.6:h.meta.hold?.[2]==='cup'?.12:.5)
    // Held up to show its right side, the weapon rests on an arm that comes from below, never over the stock.
    if(!n&&this.under)elbow.lerp(h.root.worldToLocal(h.root.localToWorld(wrist.clone()).add(V(.05,-.34,.1))),this.under)
    if(palm.parent===h.root)elbow.addScaledVector(palm.position.clone().sub(n?h.gripAt:h.home||h.gripAt),.34)
   }
   arm.position.copy(wrist);const dir=elbow.sub(wrist).normalize()
   if(!face){arm.quaternion.setFromUnitVectors(Z,dir);return}
   // The arm rolls with the hand, and a wrist only bends so far.
   const turn=palm.getWorldQuaternion(new T.Quaternion()).premultiply(h.root.getWorldQuaternion(new T.Quaternion()).invert()).multiply(face.turn),back=Z.clone().applyQuaternion(turn),bend=back.angleTo(dir)
   const most=WRIST+(n?0:h.meta.top?.32:.32*this.under);if(bend>most)dir.lerp(back,1-most/bend).normalize()
   arm.quaternion.setFromUnitVectors(back,dir).multiply(turn)
  }))
 }
 // Holding nothing. Inspecting takes the gloves off for a look; rare pairs lift off and circle each other.
 bareHands(h,me,dt,o){
  const skin=SKINS[me.gloves],tier=skin?.tier||0,dur=this.span=GLOVES[tier],i=this.look<dur?this.look:0,rare=tier>2,amp=o.amp,raise=1-smooth(this.age/.4)
  const euler=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),sides=[-1,1],use=smooth(this.toil)
  h.root.rotation.set(0,0,0);h.root.position.set(.006*amp*Math.cos(o.bob),.006*amp*Math.sin(o.bob*2)-.2*raise-.3*use,0)
  for(const g of [...h.worn,...h.skin,...h.hold,...h.tug,...h.loose2])g.visible=false
  const hands=[null,null],put=(g,p,q)=>{g.visible=true;g.position.copy(p);g.quaternion.copy(q);return g}
  // Resting: relaxed at the bottom of the view with the thumbs in. The arms swing in turn as you walk.
  const idle=s=>{const sway=Math.sin(o.bob+(s>0?0:Math.PI))*amp;return [V(s*(.155-.012*sway),-.165+.003*Math.sin(o.clock*1.7+s*.6)+.012*sway,-.36-.05*sway),euler(.3+.16*sway+.012*Math.sin(o.clock*1.7),s*(.2+.05*sway),s*(.92-.08*sway))]}
  // Fingers never hold quite still: a slow drift, and a looser or tighter curl with each swing.
  if(!i)sides.forEach((s,n)=>h.worn[n].userData.sway([.7*amp+.25*amp*Math.sin(o.bob+(s>0?0:Math.PI))+.05*Math.sin(o.clock*.9+s),.9*Math.sin(o.clock*.7+s*1.4)]))
  else if(this.look-dt<=0)for(const g of h.worn)g.userData.sway([0,0])
  // Fingers up with the back of the hand towards you, then turned by a.
  const upright=(s,a,lean=0)=>new T.Quaternion().setFromAxisAngle(V(0,1,0),a).multiply(new T.Quaternion().setFromAxisAngle(Z,lean)).multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V(0,0,s),V(-s,0,0),V(0,-1,0))))
  let show=null
  if(!i)sides.forEach((s,n)=>{hands[n]=put(h.worn[n],...idle(s))})
  else if(!rare){
   // One glove is pulled off by its fingertips, both are held up and turned, then they go back on.
   const together=bump(i,0,.5,1.15,1.45),pull=ease(i,.62,1.12),down=ease(i,1.05,1.42),up=bump(i,1.5,2,4.35,4.75),back=ease(i,4.8,5.25),snug=bump(i,4.95,5.35,5.75,dur)
   if(i<1.46||i>4.78){
    const again=i>4.78,k=again?snug:together,low=again?.3*(1-back):.34*down,tugs=sides.map((s,n)=>{
     const [p,q]=idle(s),R=[V(.045,-.095,-.36),euler(.16,.85,.55)];if(s>0)return [p.clone().lerp(R[0],k),q.clone().slerp(R[1],k)]
     return [p,q]
    }),[p,q]=tugs[1],along=V(0,0,-1).applyQuaternion(q),drop=V(0,-low,0),tip=p.clone().addScaledVector(along,again?-.055-.02*bump(i,5.3,5.5,5.6,5.75):.095+.19*pull)
    p.add(drop);const bare=!again&&pull>0,slid=p.clone().addScaledVector(along,.19*pull)
    hands[1]=put(bare?h.skin[1]:h.worn[1],p,q);if(bare)put(h.loose2[1],slid,q)
    const [lp,lq]=tugs[0],pinching=k>.75
    const at=lp.clone().lerp(tip.add(V(-.018,-.004,.012)),smooth(k*1.25)).add(V(0,-low,0)),turn=lq.clone().slerp(euler(.1,-.95,-.35),smooth(k*1.25))
    hands[0]=put(pinching?h.tug[0]:h.worn[0],at,turn)
   }else{
    const look=ease(i,2.5,3.15)*(1-ease(i,3.75,4.35)),turn=2.75*look+.22*Math.sin(i*1.7)*(1-look)
    sides.forEach((s,n)=>{
     const at=V(s*.098,-.02-.36*(1-up)+.004*Math.sin(i*2.1+n),-.43),q=upright(s,s*(-.28+turn),-s*.1),a=euler(1.32,0,0)
     put(h.loose2[n],at,q);const spin=new T.Quaternion().setFromAxisAngle(V(0,1,0),s*(.15+turn*.86))
     hands[n]=put(h.hold[n],at.clone().add(V(0,-.083,0).applyQuaternion(new T.Quaternion().setFromAxisAngle(Z,-s*.1))),spin.multiply(a))
    })
   }
  }else{
   // Both gloves slide off by themselves, rise and circle once, and settle back on.
   const top=tier===4,lift=bump(i,0,.5,dur-.5,dur),off=bump(i,.5,1.05,dur-1.15,dur-.6),fly=bump(i,.95,1.8,dur-1.9,dur-1.15),s0=smooth((i-1.2)/(dur-2.4)),turn=TAU*(top?2:1)*s0,roll=bump(i,1.25,1.85,dur-1.95,dur-1.3)
   sides.forEach((s,n)=>{
    const [p0,q0]=idle(s),p=p0.lerp(V(s*.115,-.105+.006*Math.sin(i*2.2+n),-.4),lift),on=q0.slerp(euler(.28,s*.1,s*1.25),lift),q=on.clone().slerp(euler(.42,s*.16,-s*1.3),roll)
    if(off<.002){hands[n]=put(h.worn[n],p,q);return}
    hands[n]=put(h.skin[n],p.clone().add(V(s*.02,-.02,.01).multiplyScalar(roll)),q)
    const a=turn+(s>0?0:Math.PI),orbit=V(Math.cos(a)*.092,.052+.012*Math.sin(i*2.1+n*2),-.5+Math.sin(a)*.055),slide=p.clone().addScaledVector(V(0,0,-1).applyQuaternion(on),.17*off)
    put(h.loose2[n],slide.lerp(orbit,fly),on.slerp(upright(s,s*.3*Math.sin(i*1.2)+(top?turn*.5:0)*s,-s*.14),fly))
   })
   show={k:Math.min(1,fly*1.1),q:clamp((i-(dur-1.1))/.6,0,1),at:V(0,.05,-.5),top,size:.17,i}
  }
  this.relay(h,hands,dt);this.sleeve(h,hands,me.team);this.light.color.set(0xff9631);this.light.intensity=0;this.shine(h,me.gloves,show)
 }
 fire(e,gun){
  this.kick=Math.min(this.kick+.45+Math.min(gun.damage*(gun.pellets||1)/160,.75),1.5);this.since=0;this.look=9
  this.heavy=!!e.heavy;this.swing=-this.swing;this.twist=rand()*2-1
  if(!gun.melee&&!gun.quiet)this.flash=.05
  if(!gun.bolt&&!gun.pump)this.eject()
  if(!gun.melee)this.smoke(gun)
 }
 loader6(h){const g=group(h.root),disc=new T.Mesh(new T.CylinderGeometry(.0165,.0165,.012,20).rotateX(Math.PI/2),this.loaderMat??=new T.MeshStandardMaterial({color:0x1b1d1f,roughness:.6}));g.add(disc);for(let i=0;i<6;i++){const a=i/6*TAU,m=new T.Mesh(SHELL,this.shellMat);m.rotation.x=Math.PI/2;m.position.set(Math.cos(a)*.0108,Math.sin(a)*.0108,-.018);g.add(m)}return g}
 // A thin wisp drifts off the muzzle. The same few sprites are used again and again.
 smoke(gun){
  const h=this.now;if(!h?.meta.muzzle||h.meta.kind==='nade')return
  if(!this.puffs.length)for(let i=0;i<8;i++){const m=new T.Sprite(new T.SpriteMaterial({map:this.glow,color:0xb9bcbd,transparent:true,depthWrite:false,opacity:0}));m.visible=false;this.scene.add(m);this.puffs.push({m,t:9,v:V(0,0,0)})}
  const p=this.puffs[this.puffAt=(this.puffAt+1)%8];h.root.updateMatrixWorld();h.flash.getWorldPosition(p.m.position);p.t=0;p.k=gun.quiet?.6:1;p.v.set(.05*(rand()-.5),.1+rand()*.08,-.25-rand()*.2);p.m.visible=true
  h.flash.scale.setScalar(.75+rand()*.5)
 }
 // The weapon trails a little behind the view as it turns, and drops when you land.
 weight(me,dt,hip){
  const last=this.turned,step=Math.max(dt,.001);if(last&&last.id===me.id&&dt>0){
   const k=1-Math.exp(-14*dt),x=clamp((me.yaw-last.yaw)/step,-7,7),y=clamp((me.pitch-last.pitch)/step,-5,5);this.swayX+=(x-this.swayX)*k;this.swayY+=(y-this.swayY)*k
  }else this.swayX=this.swayY=0
  this.turned??={};this.turned.id=me.id;this.turned.yaw=me.yaw;this.turned.pitch=me.pitch
  const air=me.ground===false;if(this.airborne&&!air)this.fall=-1.1;this.airborne=air
  // A damped spring: down on landing, slightly up in the air.
  const s=Math.min(dt,.03);this.fall+=((air?.012:0)-this.dip)*170*s-this.fall*17*s;this.dip+=this.fall*s
  return [this.swayX*hip,this.swayY*hip,this.dip*hip]
 }
 eject(){
  const h=this.now,port=h?.meta.port
  if(!port)return
  const b=this.brass.slice(0,Math.ceil(14*(this.casings??1))).find(b=>b.ttl<=0);if(!b)return
  h.root.updateMatrixWorld();b.m.position.copy(h.root.localToWorld(P(...port)));b.m.rotation.set(1.4,rand(),rand());b.ttl=.7;b.spin=9+rand()*16
  b.v.set(.75+rand()*.5,.75+rand()*.45,.12+rand()*.3);b.m.visible=true;b.m.scale.setScalar(h.meta.kind==='shell'?2.1:h.meta.kind==='pistol'?.75:1)
 }
 inspect(){if(this.look>this.span-.6&&!this.busy&&!this.pull&&this.hurl>.6)this.look=this.told=0}
 toss(){this.hurl=0;this.pull=0}
 // A karambit between its two grips: 0 is reversed, as it rests, 1 is blade up. spins turns it on the first finger.
 regrip(h,s,spins=0){const q=new T.Quaternion().setFromAxisAngle(X,TAU*spins).multiply(new T.Quaternion().setFromAxisAngle(Z,Math.PI*(1-s))),at=P(1.2,2*TURNED+10.9).lerp(RING,s);h.a.root.quaternion.copy(q);h.a.root.position.copy(at).sub(RING.clone().applyQuaternion(q));h.loose=true;return at}
 // Blade and handle positions of a butterfly knife. fold closes it, whip swings the loose handle.
 flip(h,fold,whip){const {blade,swing}=h.a.parts;around(blade,P(1.1,.6),X,-fold);around(swing,P(-1.1,.6),X,fold+whip);h.loose=true}
 // Working a butterfly knife one-handed. n counts flicks: a whole number is open, half way between is shut.
 // One handle stays in the hand. The other swings the blade over the top, then falls behind it, or back again.
 // The fingers open to let it past in front, and the thumb lifts as it goes by behind.
 balisong(h,n,at,rot,k=1){
  if(!h.flips){const F=h.a.size;h.flips={grip:poseOf('grasp',F),both:poseOf('handle',{F:4.4}),wide:poseOf('handle',{shut:0}),lift:poseOf('handle',{lift:1}),hold:poseOf('handle')};h.extra.live=live(h.flips.grip,1);h.root.add(h.extra.live);dress(h.extra.live,h.gloves)}
  const u=1-Math.abs(((n%1)+1)%1*2-1),shut=clamp(u,0,1),p=1-shut,f=h.flips
  // p runs from shut to open. Each half speeds up and stops hard, like something with weight.
  const rush=t=>{t=clamp(t,0,1);return t*t*(2.6-1.6*t)},a=rush((p-.08)/.4),b=rush((p-.54)/.4)
  this.flip(h,Math.PI*(1-a),Math.PI*(a+b))
  const keys=[[0,f.both],[.1,f.wide],[.46,f.wide],[.56,f.lift],[.9,f.lift],[1,f.grip]];let j=1;while(j<keys.length-1&&p>keys[j][0])j++
  flexed(h.extra.live,mixPose(keys[j-1][1],keys[j][1],smooth((p-keys[j-1][0])/(keys[j][0]-keys[j-1][0]))))
  // The wrist throws it: over with the blade, back with the handle.
  const flick=Math.sin(Math.PI*clamp((p-.02)/.5,0,1)),back=Math.sin(Math.PI*clamp((p-.5)/.5,0,1));rot.x+=(-.34*flick+.3*back)*k;rot.z+=(.12*flick-.16*back)*k;at.y+=(.012*flick-.008*back)*k;at.z-=.012*(flick+back)*k
  return [h.extra.live,P(0,-5),[0,0,0]]
 }
 // Takes hold of the charging handle or slide, k from 0 to 1, with whichever hand is on its side. slid is how far it is
 // pulled. right and left are moved, and what comes back swaps in the pinching hand.
 handle(h,rk,k,slid,right,left){
  const p=P(...rk.at),far=p.x>.018,side=far?1:-1,arc=4*k*(1-k);p.z+=slid*rk.travel/100;p.x=side*Math.max(.027,Math.abs(p.x)+.006)
  if(far){right.lerp(p,k);right.x+=.073*arc;return k>.47?{right:[this.spare(h,'pinch',1),right,[-.19,0,.12]]}:null}
  left.lerp(p,k);left.x-=.096*arc;return k>.47?{left:[this.spare(h,'pinch',-1),left,[-.14,0,-.12]]}:null
 }
 // Everything the hands and weapon do while inspecting. i is the time into it.
 // Common skins get a look at both sides, better ones are tossed and spun, and the best float.
 flourish(h,tier,i,dur,at,rot,long){
  const {meta}=h,knife=meta.kind==='knife',grip=P(meta.grip[0],meta.grip[1]),c=h.a.middle,out={};h.loose=true
  const free=(a,q,to,k=1)=>{a.root.quaternion.copy(q);a.root.position.copy(c).lerp(to,k).sub(c.clone().applyQuaternion(q))}
  const turn=(x,y,z,order='YXZ')=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,order))
  if(tier>2){
   const top=tier===4,k=bump(i,.12,.95,dur-1,dur-.25),s=smooth((i-.45)/(dur-1.05)),turns=knife?top?4:3:top?2:1,yaw=TAU*turns*s+Math.sin(2*TAU*turns*s)*(knife?.36:top?.24:.4)
   at.lerp(V(0,-.17,long?-.74:knife?-.42:-.5),k);rot.multiplyScalar(1-k);rot.x+=.1*k
   const roll=.16*Math.sin(i*1.5)*k+(top?TAU*ease(i,dur*.44,dur*.6):0),q=knife?turn(.35*k*Math.sin(i*1.2),yaw,.5*k+(top?TAU*ease(i,dur*.4,dur*.56):0)):turn(.1*Math.sin(i*1.1)*k,yaw,roll)
   const to=V(0,.135+.012*Math.sin(i*2.3),long?.05:0),e=bump(i,1.15,1.9,dur-2.2,dur-1.45)*(top?1:.72)
   if(knife){
    if(meta.model==='karambit')q.multiply(turn(-TAU*(top?5:3)*ease(i,.9,dur-1.1),0,0))
    else if(meta.model==='butterfly'){const u=clamp((i-.9)/(dur-2.1),0,1),n=top?4:3;this.flip(h,Math.PI*(.5-.5*Math.cos(TAU*n*u)),TAU*n*ease(u,0,1))}
    else q.multiply(turn(-TAU*(top?3:2)*ease(i,1.1,dur-1.3),0,0))
   }
   h.guns.forEach((a,n)=>free(a,n?turn(0,-yaw,-roll):q,h.other?n?to.clone().add(V(.055,.035,0)):to.clone().add(V(.115,-.03,0)):to,k))
   // Parts drift apart in the middle and lock back in at the end.
   out.late=()=>{for(const a of h.guns)for(const [n,p] of Object.entries(a.parts)){
    if(e<.002||knife||['body','trigger','hammer','shell'].includes(n))continue
    const m=meta.mag?.out||[0,-1,0],d=n==='mag'?P(m[0],m[1],m[2]||0).multiplyScalar(100).normalize().multiplyScalar(long?.085:.06):n==='slide'||n==='lid'?V(0,.045,.012):n==='pump'||n==='fore'?V(0,-.05,-.03):V(.055,.02,.02)
    p.position.addScaledVector(d,e*(1+.08*Math.sin(i*3+d.y*40)))
   }}
   const w=clamp(k*1.35,0,1),lift=.012*Math.sin(i*2.3+.6)
   if(k>.1){out.right=[this.spare(h,'open',1),grip.clone().lerp(V(.135,-.055+lift,long?.12:.06),w),[.25,.12,-.3]];out.left=[this.spare(h,'open',-1),(h.home||grip).clone().lerp(V(-.135,-.055-lift,long?.12:.06),w),[.25,-.12,.3]]}
   out.aura={k,q:clamp((i-(dur-1.05))/.6,0,1),at:to,top,size:long?.36:knife?.17:.2,i}
   return out
  }
  if(knife){
   const a=bump(i,0,.42,dur-.55,dur-.05),swap=i>.34&&i<dur-.5;at.lerp(V(.045,-.045,-.36),a);rot.y+=.72*a;rot.z-=.12*a;rot.x+=.35*a
   if(meta.model==='karambit'){
    // Kept in the fist: one side of the blade, a turn of the wrist, then the other side.
    const m=dur*.46,b=bump(i,m,m+.5,dur-.75,dur-.2),tilt=.05*Math.sin(i*2.4)*a
    rot.y-=2.05*b;rot.z+=.3*a-.5*b+tilt;rot.x+=.22*b+tilt;at.x+=.012*b;at.y+=.01*b
   }else if(meta.model==='butterfly'){
    // Shut, a beat, open again, once or more for better finishes. Then both sides of the blade.
    const n=tier+1,beat=1.42,t=clamp(i-.42,0,n*beat)/beat,j=Math.min(n-1,Math.floor(t)),f=t-j,shown=.42+n*beat,b=bump(i,shown+.05,shown+.4,dur-.75,dur-.2)
    at.y+=.022*a;rot.y-=2.15*b;rot.z-=.3*b;rot.x+=.25*b
    if(i>.36&&i<shown+.04)out.right=this.balisong(h,j+.5*ease(f,0,.43)+.5*clamp((f-.5)/.48,0,1),at,rot,a)
   }else{
    const n=tier+1,g=(dur-1.3)/n,j=clamp(Math.floor((i-.75)/g),0,n-1),f=clamp((i-.75-j*g)/(g*.72),0,1),up=4*f*(1-f)
    rot.y-=1.5*bump(i,.42,.55,.62,.75);free(h.a,turn(-TAU*(1+(j&1))*smooth(f),0,0),c.clone().add(V(0,.15*up,0)))
    if(f>.1&&f<.9)out.right=[this.spare(h,'open',1),P(-1,-9.5),[.2,0,-.2]]
   }
   return out
  }
  // Guns: the left side, then the right with a look into the chamber, then tosses for the better finishes.
  const a=bump(i,0,.55,1.35,1.95),b=bump(i,1.35,1.95,3.15,3.75),z=tier?ease(i,3.3,3.7)*(1-ease(i,dur-.4,dur)):0
  at.lerp(V(long?.02:.01,long?-.055:-.03,long?-.45:-.3),Math.max(a,b,z*.8));rot.y+=(long?.95:1.15)*a-.95*b+.5*z;rot.z+=.32*a-.4*b;rot.x+=.16*(a+b)+.05*z
  // Nothing held in the hand is ever quite still, and the gun rolls a touch further than it should before it settles.
  rot.y+=.05*a*Math.sin(i*2.3)-.05*b*Math.sin(i*1.9+1);rot.z+=.035*(a+b)*Math.sin(i*1.7)+.12*bump(i,.3,.5,.55,.85)-.12*bump(i,1.65,1.9,1.95,2.25);at.y+=.004*(a+b)*Math.sin(i*2.6)
  this.under=long?b:0;const rk=meta.rack,far=rk&&!rk.pump&&rk.at[2]>1.8;out.hide=rk&&rk.part!=='bolt'&&!meta.twin?bump(i,0,.45,far?1.45:1.5,far?1.85:1.98):bump(i,0,.45,dur-.55,dur-.05)
  // A handle behind the receiver would pull the arm across the stock, so those guns are only held up to look at.
  if(rk&&rk.part!=='bolt'&&!meta.twin&&(!long||rk.pump||rk.at[0]>0)){
   out.check=rk.pump?0:bump(i,1.9,2.2,2.74,3.05);out.slid=.5*bump(i,2.24,2.44,2.66,2.71);rot.x-=.05*bump(i,2.24,2.44,2.66,2.74);rot.z+=.05*bump(i,2.66,2.71,2.73,2.9)
   if(this.told<1&&i>2.26){this.told=1;this.tell?.('back')}if(this.told<2&&i>2.67){this.told=2;this.tell?.('home')}
  }
  if(tier){
   const n=tier,g=(dur-3.75)/n,j=clamp(Math.floor((i-3.65)/g),0,n-1),f=clamp((i-3.65-j*g)/(g*.82),0,1),up=4*f*(1-f),spin=TAU*smooth(f)
   if(f>0&&f<1){
    const q=j?long?turn(0,spin,0):turn(-spin*2,0,0):long?turn(0,0,spin):turn(-spin,0,0)
    for(const w of h.guns)free(w,q,c.clone().add(V(0,(long?.1:.13)*up,0)))
    if(f>.08&&f<.92){out.right=[this.spare(h,'open',1),grip.clone().add(V(0,-.025-.03*up,0)),[.15,0,-.15]];if(meta.twin)out.left=[this.spare(h,'open',-1),grip.clone().add(V(-.17,-.025-.03*up,0)),[.15,0,.15]];if(long){out.left=[this.spare(h,'open',-1),h.home.clone().add(V(0,-.05-.03*up,0)),[.15,0,.15]];out.hide=0}}
   }
  }
  return out
 }
 // Draws the glow for a floating weapon, or hides it.
 shine(h,skin,o){
  const g=this.aura;g.visible=!!o&&o.k>.01;if(!g.visible)return
  const color=SKINS[skin].colors[1],{k,q,top,i}=o;g.position.copy(h.root.localToWorld(o.at.clone()));g.scale.setScalar(o.size)
  for(const m of [this.ringMat,this.burstMat,this.moteMat,this.haloMat])m.color.set(color)
  this.ringMat.opacity=.85*k;this.moteMat.opacity=.95*k;this.haloMat.opacity=.2*k*(1+.25*Math.sin(i*4));this.halo.scale.setScalar(3.4);this.halo.position.z=-.5
  this.rings.forEach((r,n)=>{r.visible=top||!n;r.rotation.set(1.25+n*.7+.25*Math.sin(i*.8+n),i*(n%2?-1.1:.9),i*.5);r.scale.setScalar((1-.13*n)*(.4+.6*k))})
  for(const m of this.motes){const u=m.userData,a=u.a+i*u.s,r=u.r*(1.5-.5*k);m.position.set(Math.cos(a)*r,Math.sin(i*u.s*.8+u.a)*.35+u.h*.4,Math.sin(a)*r*.7);m.scale.setScalar(.055*u.z*(1+.4*Math.sin(i*5+u.a)))}
  this.burst.visible=q>0&&q<1;this.burst.scale.setScalar(.3+q*1.7);this.burstMat.opacity=(1-q)*.8
  this.light.color.set(color);this.light.intensity=.9*k;this.light.position.copy(g.position).add(V(0,.05,.2))
 }
 // Opens the scope's glass while you aim. The first disc only marks depth, so whatever the scope hides stays the world drawn before it.
 glass(h,on){
  if(!on&&!h.lens)return
  if(!h.lens){
   const [u,k]=h.meta.lens,g=h.lens=new T.Group(),c=document.createElement('canvas'),q=c.getContext('2d');c.width=c.height=256
   const a=q.createRadialGradient(128,128,84,128,128,128);a.addColorStop(0,'rgba(8,14,20,0)');a.addColorStop(.62,'rgba(5,8,12,.34)');a.addColorStop(1,'rgba(1,2,3,.97)');q.fillStyle='rgba(120,168,190,.045)';q.fillRect(0,0,256,256);q.fillStyle=a;q.fillRect(0,0,256,256)
   const b=q.createLinearGradient(40,20,120,150);b.addColorStop(0,'rgba(170,205,255,.1)');b.addColorStop(1,'rgba(170,205,255,0)');q.fillStyle=b;q.beginPath();q.arc(128,128,112,Math.PI*.95,Math.PI*1.62);q.arc(150,156,118,Math.PI*1.6,Math.PI*.98,true);q.fill()
   const disc=new T.CircleGeometry(k*.0088,96),hole=new T.Mesh(disc,new T.MeshBasicMaterial({colorWrite:false})),pane=new T.Mesh(disc,new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false}))
   // A rounder, ribbed rubber cup than the scope needs from further away.
   const e=k/100,cup=new T.Mesh(new T.LatheGeometry([[.86,-.002],[.875,.0012],[.93,.002],[1.02,.0017],[1.07,.0004],[1.075,-.003],[1.05,-.0036],[1.075,-.0042],[1.075,-.008],[1.05,-.0086],[1.075,-.0092],[1.075,-.02]].map(([a,b])=>new T.Vector2(a*e,b)),96).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x17181a,roughness:.78,side:T.DoubleSide}))
   hole.renderOrder=-10;pane.renderOrder=9;pane.position.z=.0002;g.add(hole,pane,cup);g.position.copy(P(u-.1,h.meta.sight));h.a.root.add(g)
  }
  h.lens.visible=on
 }
 // Weapons that are put away leave the scene, so they cost nothing.
 show(h){if(this.shown===h)return;this.shown?.root.removeFromParent();if(h)this.scene.add(h.root);this.shown=h}
 // Nobody is at the charge any more: another player, another life or another round.
 idle(){this.toil=0;this.work.kind='';this.work.root.visible=false}
 draw(me,dt,o){
  const id=me.gun,g=GUNS[id],model=modelOf(me.skin),h=this.get(id,model),{meta}=h,slot=g.slot
  const nade=meta.kind==='nade';this.hurl+=dt;this.pull=nade&&me.pin?Math.max(this.pull+dt,me.pin):0
  if(this.now!==h||this.who!==me.id||nade&&this.empties&&me.bag[5]?.ammo){this.empties=false;this.now=h;if(this.who!==me.id)this.idle();this.who=me.id;this.age=this.told=0;this.since=9;this.look=9;this.pose=0;this.kick=0}
  dig(1.5);this.age+=dt;this.since+=dt;this.look+=dt;this.flash-=dt
  if(me.reload||me.zoom||me.use||me.pin)this.look=9
  // Cutting an inspect short brings the weapon back quickly instead of at once.
  this.cut=this.looked<this.span&&this.look>=9;this.looked=this.look;if(nade&&this.hurl<dt*1.5)this.cut=true
  this.clothe(h,me.gloves||'')
  // The weapon goes down out of sight while your hands are busy with the charge.
  this.toil+=((me.use?1:0)-this.toil)*(1-Math.exp(-(me.use?13:9)*dt));if(this.toil<.004)this.toil=0
  this.work.draw(me,this.toil,o.clock,(w,hands,team)=>this.sleeve(w,hands,team));h.root.visible=this.toil<.97
  if(meta.kind==='empty'){this.show(h);this.busy=false;this.weight(me,dt,1);this.bareHands(h,me,dt,o);this.shells(dt);return}
  if(h.loose){for(const a of h.guns){a.root.position.set(0,0,0);a.root.quaternion.identity();for(const p of Object.values(a.parts)){p.position.set(0,0,0);p.quaternion.identity()}}h.loose=false}
  this.show(h);for(const a of h.guns)wear(a,me.skin||'')
  const t=me.reload?1-me.reload/g.reload:0,ammo=me.bag[slot]?.ammo??1
  this.busy=!!me.reload
  // The magazine only refills when the reload ends, so this holds throughout it.
  if(me.reload)this.empty=ammo===0
  this.pose+=((me.reload&&(g.shells||t<.86)?1:0)-this.pose)*(1-Math.exp(-17*dt))
  const ads=me.zoom&&!me.reload&&!!meta.lens;this.aim+=((ads?1:0)-this.aim)*(1-Math.exp(-22*dt))
  this.kick*=Math.exp(-13*dt);if(meta.lens)this.glass(h,this.aim>.5)
  // The arms give under recoil and swing back a little past where they started.
  {const s=Math.min(dt,.03);this.push+=((this.kick*.5-this.give)*260-this.push*19)*s;this.give+=this.push*s}
  const k=this.kick,p=smooth(this.pose),aim=this.aim,hip=1-aim,long=slot===1,root=h.root,amp=o.amp*hip,use=smooth(this.toil),raise=1-smooth(this.age/Math.max(.28,g.draw*.6))
  // Where the weapon sits.
  const at=long?V(.085,-.111,-.285):V(.064,-.092,-.445)
  const knife=meta.kind==='knife',hook=meta.model==='karambit',hold=HOLD[hook?'karambit':'blade'];let up=0
  if(knife)at.set(.115,-.1,-.36)
  if(meta.twin)at.set(.1,-.098,-.36)
  if(nade)at.set(.12,-.12,-.36)
  if(g.speed<200)at.y-=.02
  // Short guns with a front grip sit further out, where both hands can be seen.
  const stubby=long&&meta.hold&&!meta.hold[2];if(stubby)at.add(V(.012,-.004,-.075))
  // Eye right behind the glass, so the scope fills the same share of any field of view.
  if(meta.lens)at.lerp(V(0,-meta.sight/100,(meta.lens[0]-meta.lens[1]/(LENS*(o.half||.61)))/100),aim)
  at.x+=.006*amp*Math.cos(o.bob)+use*.05;at.y+=.005*amp*Math.sin(o.bob*2)+.0016*hip*Math.cos(o.clock*2.2)-use*.34-.24*raise
  at.z+=k*(long?.03:.022)*(1-(meta.lens?.8:0)*aim)+this.give*hip*.012;at.y+=k*hip*.004-this.give*hip*.007
  if(this.base!==h){this.base=h;h.base=at.clone();h.gripAt=meta.grip?P(meta.grip[0],meta.grip[1]):P(0,-5)}
  const rot=V(this.give*hip*(long?.03:.06)+k*(long?.035:.11)*(1-aim*.55)-use*.5-raise*.75+.015*hip,.055*hip+(knife?.15:0)+(stubby?.05*hip:0),-use*.35-.01*amp*Math.sin(o.bob)-raise*.25)
  // Breath and small corrections while standing, a lean into sideways movement, and a twist with every shot.
  const side=((me.vx||0)*Math.cos(me.yaw)+(me.vz||0)*Math.sin(me.yaw))/5;this.lean+=(clamp(side,-1,1)*hip-this.lean)*(1-Math.exp(-7*dt));rot.z-=.045*this.lean;at.x-=.006*this.lean
  rot.x+=hip*.006*Math.sin(o.clock*1.13)+.007*amp*Math.sin(o.bob*2-.7);rot.y+=.009*amp*Math.cos(o.bob-.5);rot.y+=hip*.005*Math.sin(o.clock*.71+1);rot.z+=hip*(.007*Math.sin(o.clock*.53)+.03*k*this.twist);rot.y+=hip*.018*k*this.twist
  at.add(V(long?-.035:-.03,long?.035:.045,long?0:.03).multiplyScalar(p));rot.x+=p*(long?.16:.3);rot.y+=p*(long?.2:.22);rot.z-=p*(long?.42:.3)
  const [sx,sy,drop]=this.weight(me,dt,hip);at.x-=sx*.0022;at.y+=drop*.45-sy*.0016;rot.y+=sx*.0065;rot.z+=sx*.006;rot.x-=sy*.0055+drop*.5
  // Shared hand anchors.
  const grip=meta.grip?P(meta.grip[0],meta.grip[1]):P(0,-5),home=h.home?.clone()||grip.clone(),pouch=V(-.16,-.36,-.06)
  let right=grip.clone(),left=home.clone(),grab=false,handTurn=null,rack=0,turn=0
  const parts=h.a.parts,rk=meta.rack,shotT=this.since/g.delay
  const low={at:at.clone(),x:rot.x,y:rot.y-.205,z:rot.z}
  if(knife){
   const s=this.since,len=this.heavy?.62:.36,q=s/len,hit=q<1?Math.sin(Math.PI*Math.min(1,q*1.12)):0,w=this.swing,side=hook?1:-1
   rot.x-=.75;rot.z+=.42
   // Slashes cross the view with the blade leading, then stabs drive it straight ahead.
   low.at.add(hold.at).sub(V(.115,-.1,-.36))
   if(this.heavy){low.at.add(V(-.015,.05,-.17).multiplyScalar(hit));low.y+=side*.6*hit;low.x-=.3*hit}
   else{low.at.add(V(-.105,.045,-.13).multiplyScalar(hit));low.at.y+=w*.03*Math.sin(TAU*Math.min(q,1));low.y+=side*(hook?.5:.25)*hit;low.x-=.3*hit;low.z+=(w*.35-(hook?0:.15))*hit}
  }
  if(nade){
   // Pin out with the left hand, wind up, then the throw itself.
   const p=this.pull,go=this.hurl<.55?this.hurl/.55:1,mid=bump(p,0,.14,.26,.42),up=ease(p,.26,.48),low=me.low
   this.empties=!ammo;h.a.root.visible=!(this.hurl<.6&&go>.12)&&ammo>0
   rot.x-=.15;at.lerp(V(.035,-.085,-.33),mid);const back=low?V(.13,-.2,-.36):V(.18,-.005,-.31)
   if(go<1){at.copy(track(go,low?[[0,back],[.3,V(.07,-.09,-.52)],[1,V(.14,-.5,-.4)]]:[[0,back],[.22,V(.03,.0,-.56)],[.5,V(-.03,-.17,-.5)],[1,V(.05,-.55,-.4)]]));rot.x+=low?.5*Math.sin(go*3):.6-1.7*ease(go,0,.4)}
   else{at.lerp(back,up);rot.x+=(low?-.5:.75)*up}
   const ringAt=P(-1.6,4.6).add(V(-.005,-.045,.01));left=p?track(p,[[0,V(-.2,-.3,.05)],[.13,ringAt],[.2,ringAt],[.4,V(-.3,-.2,.06)]]):V(-.3,-.42,.06)
   h.a.parts.pin.visible=p<.4;h.a.parts.pin.position.copy(p>.2?left.clone().sub(ringAt):ZERO)
   // A lit rag.
   if(id==='molotov'){
    if(!this.lit){this.lit=new T.Sprite(new T.SpriteMaterial({map:this.glow,color:0xff8a30,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));this.lit.position.copy(P(.9,10.2))}
    if(this.lit.parent!==h.a.root)h.a.root.add(this.lit);this.lit.visible=p>.2;this.lit.scale.setScalar(.13+.03*Math.sin(o.clock*31)+.02*Math.sin(o.clock*47))
   }
  }
  // Inspecting. See flourish. Drawing a karambit or butterfly knife gets a quick spin too.
  const skin=SKINS[me.skin],tier=skin&&!skin.plain?skin.tier:0,dur=this.span=(knife?BLADE:SHOW)[tier],i=this.look<dur&&!nade?this.look:0
  let show=null,roll=0;this.under=0
  if(i){show=this.flourish(h,tier,i,dur,at,rot,long);if(show.hide)left.lerp(pouch,show.hide)
   if(show.slid)rack=show.slid;if(show.check){const s=this.handle(h,rk,show.check,show.slid,right,left);if(s)Object.assign(show,s)}
   up=bump(i,0,.4,dur-.5,dur)
   if(hook){
    if(tier>2){const a=h.a.root,q=a.quaternion.clone(),p=a.position.clone();this.regrip(h,bump(i,.12,.95,dur-1,dur-.25));a.position.applyQuaternion(q).add(p);a.quaternion.premultiply(q)}
    // Spun on the first finger into the other grip, and back again at the end.
    else{const s=bump(i,.05,.5,dur-.6,dur-.12),p=this.regrip(h,s,s);roll=s;if(s>0&&s<1)show.right=[this.spare(h,'point',1),p,[0,0,0]]}
   }
  }
  else if(hook){
   const s=tier>2?1-ease(this.age,.12,.66):0,p=this.regrip(h,s,s);up=roll=s;if(s>0)show={right:[this.spare(h,'point',1),p,[0,0,0]]}
  }else if(knife&&this.age<.8){
   up=meta.model==='butterfly'?1-ease(this.age,.5,.78):0
   if(meta.model==='butterfly'&&this.age<.76)show={right:this.balisong(h,.5+.5*clamp((this.age-.12)/.6,0,1),at,rot,1)}
  }
  else if(!t&&!nade&&!meta.twin&&this.age<1.1&&this.since>1&&meta.hold){
   // Out of the holster or off the shoulder: the free hand finds its place, and a pistol's slide is run once.
   const len=Math.max(.45,g.draw||.9),d=this.age/len
   if(meta.kind==='pistol'&&rk&&ammo){const k=bump(d,.18,.42,.72,.98);rack=bump(d,.46,.6,.64,.7);show=this.handle(h,rk,k,rack,right,left);rot.z+=.16*k;rot.x+=.1*k;at.z+=.02*rack;if(this.toil>.3)this.told=4;if(this.told<3&&d>.47){this.told=3;this.tell?.('back')}if(this.told<4&&d>.66){this.told=4;this.tell?.('home')}if(d>.98)rack=0}
   else if(long)left.lerp(pouch,1-ease(d,.18,.62))
   const w=(d-.62)*7;if(w>0)rot.x+=.035*Math.sin(w)*Math.exp(-w*.55);if(w>0)at.y-=.004*Math.sin(w)*Math.exp(-w*.55)
  }
  for(const [n,a] of h.guns.entries()){
   const {parts}=a
   if(parts.mag&&meta.kind!=='revolver'){parts.mag.position.set(0,0,0);parts.mag.quaternion.identity()}
   // Bolt or slide travel while firing. An empty pistol locks open until it is racked.
   const back=clamp(1-Math.abs(this.since-.035)/.045,0,1)
   if(meta.cycle&&parts[meta.cycle[0]])parts[meta.cycle[0]].position.z=back*meta.cycle[1]/100
   if(meta.kind==='pistol'){
    const lock=ammo===0&&(!me.reload||t<.85)?1-ease(t,.8,.85):0
    parts.slide.position.z=Math.max(back*(!meta.twin||(this.swing>0)===!n?1:0),lock,t?0:rack)*rk.travel/100
   }
   if(parts.trigger)parts.trigger.rotation.x=0,parts.trigger.position.z=.004*clamp(1-this.since/.12,0,1)
   if(parts.hammer)around(parts.hammer,P(-1.8,-.6),X,-.7*clamp(1-this.since/.06,0,1)+(meta.kind==='revolver'?0:.35))
  }
  if(meta.twin)h.other.position.y=0
  if(t&&h.feed){
   const belt=meta.kind==='belt',pull=this.empty||belt
   const move=transfer(h.feed,t,g.reload,pull&&(rk?.pump||rk?.at[2]>1.8))
   // Both hand and magazine follow the same rigid transform, even on a rocking AK.
   for(const a of h.guns){
    a.parts.mag.position.copy(move.offset)
    a.parts.mag.quaternion.copy(move.twist)
   }
   if(meta.twin){
    // Both hands are occupied. Lower the pistols to the spare magazines on the belt.
    const dip=bump(t,.225,.38,.518,.655)
    at.y-=.184*dip;rot.x+=.28*dip;rot.z+=.34*dip
    h.other.position.y=-.074*bump(t,.265,.39,.55,.655)
   }else{
    grab=true;left=move.hand;handTurn=move.rotation
    h.leftGrab.blend(move.k,move.curl)
   }
   if(pull&&rk){
    rack=bump(t,.775,.83,.835,.865)
    if(rk.part==='bolt'){
     rack=bump(t,.76,.82,.86,.9);turn=bump(t,.7,.75,.91,.95)
     right=track(t,[[.706,grip],[.756,P(...rk.at)],[.95,P(...rk.at)],[1,grip]])
    }else if(rk.pump){
     left.z+=rack*rk.travel/100
    }else if(!meta.twin&&t>.674&&t<.984){
     // Approach from the side the lever is on. A slide is already locked back.
     show=this.handle(h,rk,bump(t,P(...rk.at).x>.018?.716:.674,.775,.865,.984),meta.kind==='pistol'?1-ease(t,.8,.85):rack,right,left)||show
    }
   }
   if(belt){const lid=bump(t,.07,.14,.71,.75);around(parts.lid,P(...meta.lid),X,.72*lid);at.z-=.12*lid;at.y-=.03*lid}
   // A handle at the back of the weapon is pulled at arm's length, clear of the camera.
   if(pull&&rk?.at[0]<0&&meta.kind==='mag'&&rk.part==='charge'){const b=bump(t,.68,.77,.87,.97);at.z-=.19*b;at.x-=.03*b;at.y-=.012*b}
   // Every contact is felt: the magazine leaving, seating, and the action slamming shut. In between, the gun tips as you look for the new one.
   const since=n=>(t-n)*g.reload,out=ring(since(.23)),home=ring(since(.615),30,8),shut=pull?ring(since(.87),32,9):0,look=bump(t,.27,.42,.47,.6),light=long?.6:1
   at.y+=(.006*home-.004*out)*light;rot.x+=(.05*home-.022*out-.03*shut)*light;rot.z+=(.03*home+.018*shut)*light-.05*look;rot.y+=.045*look;at.z-=.007*shut;at.y-=.006*look
   const lift=bump(t,.04,.18,.615,.855),seat=bump(t,.6,.625,.63,.68)
   at.y+=.012*seat+.026*lift;rot.x+=.05*seat-.046*lift
   rot.z-=.094*lift;at.z-=.04*lift
  }else if(parts.lid)parts.lid.quaternion.identity(),parts.lid.position.set(0,0,0)
  if(meta.top){rot.z+=p*.5;at.z-=.13*p;at.y-=.03*p}
  if(meta.kind==='shell'){
   const port=P(...meta.shell),under=port.clone().add(V(0,-.031,.014)),inside=port.clone().add(V(0,-.007,-.04))
   parts.shell.visible=!!t&&t<.72&&(t>.3||this.past[0]?.t>.25)
   if(t){
    const shell=track(t,[[0,pouch],[.29,V(-.083,-.149,-.071)],[.51,under],[.72,inside]])
    grab=true;parts.shell.position.copy(shell)
    // Hold the brass end and let go before the rim disappears into the port.
    left=shell.clone().add(V(-.006,-.011,.009))
    if(t>.65)left=track(t,[[.65,left],[.79,V(-.06,-.122,-.04)],[1,pouch]])
   }
   rot.x+=p*.1
  }
  if(meta.kind==='revolver'){
   const open=bump(t,.1,.18,.73,.79);around(parts.mag,P(0,-2.6,-.9),Z,1.55*open)
   if(t){const cyl=P(6,-1,-4.4);rot.x+=.75*bump(t,.17,.28,.36,.48)-.3*bump(t,.42,.52,.72,.8);left=track(t,[[.04,home],[.13,cyl],[.3,cyl],[.42,pouch],[.6,cyl],[.78,cyl],[.92,home]]);grab=t<.85
    // Six fresh rounds in a loader. It stays behind in the hand for a moment once they are in.
    const s=h.six??=this.loader6(h);s.visible=t>.4&&t<.74;s.position.copy(left).add(V(.012,-.004,-.012));s.children.forEach((m,n)=>{if(n)m.visible=t<.62})
   }else if(h.six)h.six.visible=false
   if(!t)parts.mag.children.length&&around(parts.mag,P(0,-.4),Z,clamp(this.since/.16,0,1)*Math.PI/4)
  }
  // Pumps and bolts are worked between shots, never while still aiming down the barrel.
  if(this.since<g.delay*1.05&&!t&&rk){
   if(rk.pump){const b=bump(shotT,.28,.44,.5,.66);rack=b;if(b>.96&&!this.spent)this.eject(),this.spent=true;rot.x+=.05*b;rot.z-=.06*b}
   else if(g.bolt){
    const q=clamp(this.since/1.05,0,1);turn=bump(q,.24,.34,.72,.82);rack=bump(q,.36,.5,.54,.7);right=track(q,[[.08,grip],[.22,P(...rk.at)],[.84,P(...rk.at)],[1,grip]])
    if(rack>.96&&!this.spent)this.eject(),this.spent=true
    rot.z-=.12*turn;rot.x+=.03*rack
   }
  }else this.spent=false
  if(this.since<.1)this.spent=false
  if(rk&&!(meta.kind==='pistol')&&parts[rk.part]&&(rack||turn||rk.part!==meta.cycle?.[0])){
   const o=parts[rk.part];o.position.set(0,0,0);o.quaternion.identity()
   if(rk.turn){around(o,P(0,rk.turn[0]),Z,-rk.turn[1]*turn,V(0,0,rack*rk.travel/100))
    if(right.distanceTo(grip)>.0003){const m=P(...rk.at).sub(P(0,rk.turn[0])).applyAxisAngle(Z,-rk.turn[1]*turn).add(P(0,rk.turn[0]));m.z+=rack*rk.travel/100;const w=clamp(1-right.distanceTo(P(...rk.at))/grip.distanceTo(P(...rk.at)),0,1)
     right=grip.clone().lerp(m.add(V(.006,0,0)),w)
     {
      right.x+=.075*4*w*(1-w)
      if(w>.5)show={right:[this.spare(h,'pinch',1),right,[-.19,0,.12]]}
     }
    }
   }else o.position.z=rack*rk.travel/100
   if(rk.pump&&!t)left.z+=rack*rk.travel/100
  }else if(rack&&parts[rk.part])parts[rk.part].position.z=rack*rk.travel/100
  root.position.copy(at);root.rotation.set(rot.x,rot.y,rot.z);if(!knife)this.settle(h,root,h.a,this.was[0],dt)
  if(meta.twin){h.other.quaternion.identity();h.other.position.set(-.17,h.other.position.y,0);this.settle(h,h.other,h.guns[1],this.was[1],dt)}
  if(knife){
   // From the resting hold to the upright one that inspecting uses.
   const q=new T.Quaternion().setFromEuler(new T.Euler(low.x,low.y,low.z)).multiply(hold.q);root.quaternion.copy(q.slerp(root.quaternion.clone(),up));root.position.lerpVectors(low.at,at,up)
   // Rolled over while it spins on the finger, so the wrist stays straight above the forearm.
   if(roll)root.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(Z,-1.5*roll))
   this.settle(h,root,h.a,this.was[0],dt);this.tuck+=clamp(up-this.tuck,-5.5*dt,5.5*dt);up=this.tuck
   // The free hand hovers open on the left, and drops out of the way for inspecting.
   const hit=this.since<.4?Math.sin(Math.PI*this.since/.4):0,sway=Math.sin(o.bob+Math.PI)*amp,back=root.quaternion.clone().invert()
   h.off.userData.sway([.35*amp+.5*hit+.06*Math.sin(o.clock*.9),.8*Math.sin(o.clock*.7)])
   h.off.position.copy(OFF.at).add(V(-.012*sway-.05*hit-.05*up,.007*sway+.003*Math.sin(o.clock*1.7)-.24*raise-.26*up-.045*hit+drop*.45-use*.34,-.012*sway+.03*hit)).sub(root.position).applyQuaternion(back)
   h.off.quaternion.copy(back).multiply(new T.Quaternion().setFromEuler(new T.Euler(-.5*raise-.05*sway,.12*hit,0)).multiply(OFF.q));h.off.visible=up<.98
  }
  show?.late?.()
  const hands=[h.off?.visible?h.off:h.left,h.right];h.right.position.copy(right);h.right.rotation.set(meta.kind==='knife'?0:(meta.grip[2]||0),0,0)
  if(nade){h.left.position.copy(left);h.left.rotation.set(.3,0,-.5)}
  else if(h.left&&!meta.twin){
   h.left.position.copy(left);h.leftGrab.position.copy(left);h.left.visible=!grab;h.leftGrab.visible=grab
   h.left.rotation.set(meta.hold[2]==='wrap'?meta.grip[2]||0:0,0,0)
   if(handTurn)h.leftGrab.quaternion.copy(handTurn)
   else h.leftGrab.rotation.set(meta.kind==='shell'?.1:0,0,0)
  }
  if(meta.twin)h.left.position.copy(grip),h.left.rotation.set(meta.grip[2],0,0),h.flash.position.copy(P(...meta.muzzle)).add(this.swing>0?ZERO:h.other.position)
  // Inspect poses swap in hands of their own.
  for(const o of Object.values(h.extra))o.visible=false
  h.right.visible=!show?.right;if(show?.left&&h.left){h.left.visible=false;if(h.leftGrab)h.leftGrab.visible=false}else if(meta.twin)h.left.visible=!show?.right
  if(grab&&h.leftGrab)hands[0]=h.leftGrab
  if(show?.left&&h.off)h.off.visible=false
  for(const [n,o] of [[0,show?.left],[1,show?.right]])if(o){const [m,p,r]=o;m.visible=true;m.position.copy(p);m.rotation.set(...r);hands[n]=m}
  this.relay(h,hands,dt);this.sleeve(h,hands,me.team)
  h.flash.visible=this.flash>0&&!g.quiet;h.flash.rotation.z=rand()*6.28
  this.light.color.set(0xff9631);this.light.intensity=this.flash>0?1.1:0;this.light.position.set(.03,-.05,-.9);this.shine(h,me.skin,show?.aura)
  this.shells(dt)
 }
 shells(dt){
  for(const p of this.puffs)if(p.m.visible){p.t+=dt;const k=p.t/.55;if(k>=1){p.m.visible=false;continue}p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(.035+.13*k);p.m.material.opacity=.16*p.k*(1-k)*Math.min(1,k*8)}
  for(const b of this.brass)if(b.ttl>0){
   b.ttl-=dt;b.v.y-=5.2*dt;b.m.position.addScaledVector(b.v,dt);b.m.rotation.x+=b.spin*dt;b.m.rotation.z+=b.spin*.6*dt;b.m.visible=b.ttl>0
  }
 }
}
