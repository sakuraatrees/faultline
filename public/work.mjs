// Planting and defusing as you see it yourself: the charge on your palm while you key in the code, then set down, or
// pliers going through its wires one by one. t is how long you have been at it, and WORK holds the moments things happen,
// which game.mjs plays sounds at, so hands and sounds always agree.
import {T,V,clamp} from './kit.mjs'
import {assemble,pose,grasp,forearm,dress} from './guns.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},ease=(t,a,b)=>smooth((t-a)/(b-a)),bump=(t,a,b,c,d)=>ease(t,a,b)*(1-ease(t,c,d))
// Seven digits, then the button that arms it. Column and row of each key on the pad.
const KEYS=[[0,1],[1,0],[1,1],[1,1],[2,1],[0,3],[1,2],[2,3]],CODE='7355608'
export const WORK={
 plant:[[.06,'charge:open'],...[.5,.74,.97,1.2,1.45,1.69,1.92].map(t=>[t,'charge:key']),[2.26,'charge:arm'],[2.72,'charge:set']],
 defuse:[[.08,'defuse:open'],...Array.from({length:11},(_,i)=>[.95+i*.86,i%3===2?'defuse:snip':'defuse:work:'+i%2])]
}
// The pliers lie across a palm-down fist with the jaws to the left. f is where the knuckles point, b out of the back of the hand.
const LYING=(()=>{const f=V(.34,.2,-.92).normalize(),r=V(.1,.86,.5).cross(f).normalize(),n=f.clone().cross(r);return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(n,r,f.negate()))})()
const Y=V(0,1,0)
export class Work{
 constructor(scene,sleeves){
  this.scene=scene;this.t=0;this.kind='';const root=this.root=new T.Group();root.visible=false;scene.add(root)
  this.box=new T.Group();root.add(this.box);this.sleeves=sleeves
 }
 build(){
  if(this.made)return
  this.made=true;const {root,box}=this,a=assemble('charge'),c=document.createElement('canvas');box.add(a.root);c.width=256;c.height=64;this.pen=c.getContext('2d')
  this.map=new T.CanvasTexture(c);this.map.colorSpace=T.SRGBColorSpace
  const face=new T.Mesh(new T.PlaneGeometry(.052,.013),new T.MeshBasicMaterial({map:this.map,toneMapped:false}));face.rotation.x=-Math.PI/2;face.position.set(0,.0546,-.029);box.add(face)
  this.palm=pose('open',-1);this.finger=pose('press',1);this.pinch=pose('pinch',-1);this.fist=grasp(1,{F:1.5,B:1.5,W:.9})
  this.tool=assemble('pliers');this.tool.root.rotation.x=Math.PI/2;this.tool.root.position.y=.07
  this.grip=new T.Group();this.grip.add(this.fist,this.tool.root);root.add(this.palm,this.finger,this.pinch,this.grip)
  // The wire being worked on, running from the fingertips down to the charge.
  const line=new T.CatmullRomCurve3([V(-.01,.004,0),V(.012,.002,-.004),V(.034,-.006,-.012),V(.05,-.045,-.03),V(.04,-.16,-.05)]);this.wire=new T.Mesh(new T.TubeGeometry(line,18,.0017,7),new T.MeshStandardMaterial({color:0xb02a20,roughness:.45}));this.pinch.add(this.wire)
  this.arms=[0,1].map(t=>[-1,1].map(s=>{const g=forearm(this.sleeves[t],false,!t,s);root.add(g);return g}));this.meta={};this.write('')
 }
 write(s){
  if(this.said===s)return;this.said=s;const x=this.pen;x.fillStyle='#0a160c';x.fillRect(0,0,256,64);x.fillStyle='#7dff9a';x.shadowColor='#4dff7a';x.shadowBlur=9;x.font='700 46px Consolas,monospace';x.textAlign='right';x.textBaseline='middle';x.fillText(s,246,35);x.shadowBlur=0;this.map.needsUpdate=true
 }
 // k is how far the weapon has been put away for this. sleeve draws the forearms.
 draw(me,k,clock,sleeve,rest){
  if(me.use){this.kind=me.team?'defuse':'plant';this.t=me.use}
  const on=k>.02&&!!this.kind;this.root.visible=on;if(!on){if(!me.use)this.kind='';return}
  if(!this.made)this.build()
  if(this.gloves!==(me.gloves||'')){this.gloves=me.gloves||'';for(const h of [this.palm,this.finger,this.pinch,this.fist])dress(h,this.gloves)}
  const {root,box,t}=this,plant=this.kind==='plant',up=smooth(k*1.15-.15)
  for(const h of [this.palm,this.finger])h.visible=plant;for(const h of [this.pinch,this.grip])h.visible=!plant;box.visible=plant
  root.position.set(0,-.3*(1-up)+.0025*Math.sin(clock*2.1),0);root.rotation.set(-.35*(1-up),0,0)
  let hands
  if(plant){
   // Held up to read, then lowered towards the ground and let go.
   const down=ease(t,2.5,2.98),hit=WORK.plant.filter(e=>e[1]!=='charge:open'&&e[1]!=='charge:set'),n=hit.filter(e=>t>=e[0]).length
   box.position.set(-.005,-.135-.12*down,-.35-.05*down);box.rotation.set(.62-.35*down,.09,.05)
   // The box gives a little under each press.
   let press=0,key=0;hit.forEach(([at],i)=>{const p=bump(t,at-.075,at,at+.02,at+.1);if(t>at-.13)key=i;press=Math.max(press,p)})
   const spot=i=>{const [c,r]=KEYS[Math.min(i,KEYS.length-1)];return V((c-1)*.0195,.0605,-.0105+r*.0112)},last=hit[key]?.[0]||0,a=spot(Math.max(0,key-1)),b=spot(key),go=ease(t,last-.13,last-.05)
   box.position.y-=.003*press;box.updateMatrix();const tip=a.lerp(b,go);tip.y+=.017*(1-press);tip.applyMatrix4(box.matrix)
   const away=Math.max(1-ease(t,.22,.42),ease(t,2.34,2.6));tip.lerp(V(.13,-.2,-.33),away)
   this.finger.position.copy(tip);this.finger.rotation.set(-.12+.05*press,.1,0)
   this.palm.position.set(0,-.004,.012).applyMatrix4(box.matrix);this.palm.quaternion.copy(box.quaternion)
   this.write(t<.3?'':n>7?(t*6%2<1?'ARMED':''):CODE.slice(0,n).padStart(7,'*'));hands=[this.palm,this.finger]
  }else{
   // One hand holds a wire out, the other works the pliers. Every third go cuts it.
   const beat=(t-.95)/.86,i=Math.max(0,Math.floor(beat)),f=beat-i,snip=i%3===2,bite=beat<0?0:snip?bump(f,0,.09,.14,.34):.55*bump(f,0,.12,.2,.34)+.4*bump(f,.4,.5,.55,.7),turn=beat<0||snip?0:bump(f,0,.3,.55,.9)
   const at=V(.098,-.112,-.345),into=ease(t,.15,.7);at.x-=.03*(beat>0)*bump(f,0,.24,.42,.86);at.y+=.004*Math.sin(clock*3.1);at.lerp(V(.16,-.27,-.28),1-into)
   const g=this.grip,open=.17*(1-bite);g.position.copy(at);g.quaternion.copy(LYING).multiply(new T.Quaternion().setFromAxisAngle(Y,-.4*turn))
   this.tool.parts.left.rotation.y=open;this.tool.parts.right.rotation.y=-open
   const pull=snip&&beat>0?ease(f,.1,.3)*(1-ease(f,.6,.95)):0
   this.pinch.position.set(-.052-.03*pull,-.098+.016*pull+.003*Math.sin(clock*2.6),-.4+.02*pull).lerp(V(-.17,-.28,-.3),1-into);this.pinch.rotation.set(-.35,-.32,.18-.25*pull);hands=[this.pinch,this.fist]
  }
  sleeve(this,hands,me.team)
 }
}
