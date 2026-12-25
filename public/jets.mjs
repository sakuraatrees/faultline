// The jets over the Stadium: a twin-engined fighter, its smoke, burners and shadow, and the gun run's rounds and marks.
// sorties.mjs says where each one is, so everyone sees the same flight.
import {T,V} from './kit.mjs'
import {SORTIES,RUN,flight,impacts,line} from './sorties.mjs'
const mix=(a,b,t)=>a+(b-a)*t,ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
// Lofts a skin through cross-sections. ring(i) gives the points round one of them, all in the same order.
function loft(rings,shut=true){
 const n=rings[0].length,p=rings.flat(2),x=[];for(let i=0;i<rings.length-1;i++)for(let j=0;j<n-(shut?0:1);j++){const a=i*n+j,b=i*n+(j+1)%n,c=a+n,d=b+n;x.push(a,b,c,b,d,c)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);g.computeVertexNormals();return g
}
// Metres, nose towards +z, y up. Half-width, top and bottom of the body at each station, and how square it is there.
const BODY=[[8.6,.02,.02,-.02,2],[8.1,.15,.13,-.17,2],[7.2,.34,.3,-.36,2],[6.2,.47,.45,-.5,2.1],[5.2,.55,.55,-.6,2.2],[4.2,.6,.58,-.66,2.4],[3.2,.68,.6,-.7,2.7],[2.2,.92,.62,-.72,3.2],[1,1.32,.64,-.74,4],[-.6,1.44,.66,-.74,4.4],[-2.4,1.46,.64,-.7,4.4],[-4.2,1.42,.58,-.6,4],[-5.8,1.3,.48,-.48,3.4],[-7,1.14,.34,-.34,3]]
const oval=(z,w,t,b,k,n=40)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),e=1/((Math.abs(c)**k+Math.abs(s)**k)**(1/k)),m=(t+b)/2,h=(t-b)/2;return [c*e*w,m+s*e*h,z]})
// A wing with a real section: root and tip as [z of the leading edge, chord, x, y], thickness as a share of the chord.
function wing(root,tip,thick,s=1,steps=8){
 const cut=[[0,0],[.03,.42],[.1,.74],[.24,.98],[.42,1],[.65,.72],[.85,.34],[1,.02]],rings=[]
 for(let i=0;i<=steps;i++){const t=i/steps,[z,c,x,y]=root.map((v,k)=>mix(v,tip[k],t)),h=thick*c/2*(1-.35*t),up=cut.map(([u,v])=>[x*s,y+v*h,z-u*c]),lo=cut.slice(1,-1).reverse().map(([u,v])=>[x*s,y-v*h*.75,z-u*c]);rings.push([...up,...lo])}
 const last=rings.at(-1);rings.push(last.map(([x,y,z])=>[x+.03*s,mix(y,tip[3],.8),mix(z,tip[0]-tip[1]*.45,.06)]),last.map(()=>[(tip[2]+.035)*s,tip[3],tip[0]-tip[1]*.45]));return loft(rings)
}
function fin(root,tip,thick,s){const g=wing([root[0],root[1],0,0],[tip[0],tip[1],1,0],thick,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getX(i),d=p.getY(i);p.setXYZ(i,s*(mix(root[2],tip[2],t))+d*.95*s,mix(root[3],tip[3],t)+d*.3,p.getZ(i))}g.computeVertexNormals();return g}
// Paint: two greys, panel lines, rivets, stains and markings, laid on from above and below.
let skin
function livery(){
 if(skin)return skin
 const W=1024,H=2048,c=document.createElement('canvas'),b=document.createElement('canvas');c.width=b.width=W;c.height=b.height=H
 const g=c.getContext('2d'),q=b.getContext('2d'),k=W/12,X=x=>W/2+x*k,Z=z=>H/2-z*(H/20);let r=7;const rnd=()=>((r=(Math.imul(r,1664525)+1013904223)>>>0)/4294967296)
 g.fillStyle='#8e989f';g.fillRect(0,0,W,H);q.fillStyle='#8a8a8a';q.fillRect(0,0,W,H)
 // A darker grey in soft patches over the back and wings.
 for(const [x,z,w,l] of [[0,1.4,2.2,5.2],[-3.6,-2.6,2.4,2.8],[3.6,-2.6,2.4,2.8],[0,-5,1.8,2.6],[-1.8,-6.8,1.6,1.6],[1.8,-6.8,1.6,1.6],[0,6.4,.9,1.8]])for(let i=0;i<24;i++){g.fillStyle='rgba(84,95,104,.09)';g.beginPath();g.ellipse(X(x),Z(z),w*k*(1-i*.022),l*H/20*(1-i*.022),0,0,7);g.fill()}
 for(let i=0;i<2600;i++){g.fillStyle=rnd()<.5?'rgba(255,255,255,.035)':'rgba(24,30,36,.05)';g.fillRect(rnd()*W,rnd()*H,rnd()*5,8+rnd()*70)}
 const seam=(x0,z0,x1,z1,w=1.6)=>{for(const s of [-1,1]){g.strokeStyle='rgba(38,46,53,.62)';g.lineWidth=w;g.beginPath();g.moveTo(X(x0*s),Z(z0));g.lineTo(X(x1*s),Z(z1));g.stroke();q.strokeStyle='#4a4a4a';q.lineWidth=w+.6;q.beginPath();q.moveTo(X(x0*s),Z(z0));q.lineTo(X(x1*s),Z(z1));q.stroke();const n=Math.hypot((x1-x0)*k,(z1-z0)*H/20)/7;for(let i=0;i<n;i++){g.fillStyle='rgba(38,46,53,.45)';g.fillRect(X(mix(x0,x1,i/n)*s)+3,Z(mix(z0,z1,i/n))+3,1.4,1.4)}}}
 for(const z of [7.4,6.6,5.6,4.6,3.4,2.2,1,-.4,-1.8,-3.2,-4.6,-5.9])seam(0,z,z>3?.7:1.5,z);for(const x of [.42,.95,1.38])seam(x,x<.5?7:2,x,-6.6);for(const x of [2.2,3.2,4.3,5.2])seam(x,-.6-x*.3,x,-4.6);seam(1.5,-3.6,5.6,-3.9,2.2);seam(1.5,-1.1,5.6,-2.9,2);seam(1.2,-7.6,3.2,-8.1)
 // Hatches, warning marks and exhaust stains.
 for(let i=0;i<70;i++){const x=(rnd()-.5)*8,z=rnd()*12-7,w=.12+rnd()*.34,l=.14+rnd()*.4;g.strokeStyle='rgba(38,46,53,.45)';g.lineWidth=1.1;g.strokeRect(X(x),Z(z),w*k,l*H/20)}
 for(const s of [-1,1]){for(let i=0;i<16;i++){g.fillStyle='rgba(30,27,25,.05)';g.beginPath();g.ellipse(X(s*.62),Z(-6.6),(.62-i*.02)*k,(1.5-i*.07)*H/20,0,0,7);g.fill()}
  // A star in a circle on each wing, a number on the nose, and a red walkway line.
  g.save();g.translate(X(s*3.7),Z(-2.7));g.fillStyle='#4d575f';g.beginPath();g.arc(0,0,.56*k,0,7);g.fill();g.fillStyle='#aeb7bd';g.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,R=(i%2?.21:.54)*k;g.lineTo(Math.cos(a)*R,Math.sin(a)*R)}g.fill();g.restore()
  g.strokeStyle='rgba(150,48,40,.8)';g.lineWidth=2;g.strokeRect(X(s>0?1.55:-2.05),Z(-1.6),.5*k,1.7*H/20);g.fillStyle='rgba(44,52,60,.9)';g.font='700 34px Cond,Arial';g.textAlign='center';g.save();g.translate(X(s*.36),Z(5.05));g.rotate(s*Math.PI/2);g.fillText('716',0,0);g.restore()}
 const T_=(v,col)=>{const t=new T.CanvasTexture(v);if(col)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
 return skin={map:T_(c,true),bump:T_(b)}
}
const chart=g=>{const p=g.attributes.position,u=[];for(let i=0;i<p.count;i++)u.push(p.getX(i)/12+.5,p.getZ(i)/20+.5);g.setAttribute('uv',new T.Float32BufferAttribute(u,2));return g}
function merge(list){
 const p=[],n=[],u=[],x=[];for(const g of list){const b=p.length/3,P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));u.push(U?U.getX(i):0,U?U.getY(i):0)}const I=g.index;for(let i=0;i<(I?I.count:P.count);i++)x.push(b+(I?I.getX(i):i))}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(x);return g
}
const put=(g,x,y,z,rx=0,ry=0,rz=0,s=1)=>{g=g.index?g:g;g.applyMatrix4(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),typeof s==='number'?V(s,s,s):V(...s)));return g}
let parts
function model(){
 if(parts)return parts
 const grey=[],dark=[],steel=[],glow=[]
 grey.push(loft(BODY.map(([z,w,t,b,k])=>oval(z,w,t,b,k))))
 // Between the engines and round each of them the body tapers to a nozzle.
 for(const s of [-1,1]){
  grey.push(loft([[-4.6,.6,.52,-.5,3],[-6,.58,.47,-.47,2.4],[-7.2,.53,.44,-.44,2],[-7.9,.47,.42,-.42,2]].map(([z,w,t,b,k])=>oval(z,w,t,b,k,28).map(([x,y,Z])=>[x+s*.62,y,Z]))))
  // Nozzle petals: every other one stands a little proud. Inside, a flame holder.
  const petals=[[-7.8,.46],[-8.25,.43],[-8.75,.335]].map(([z,r],i)=>Array.from({length:40},(_,j)=>{const a=j/40*Math.PI*2,e=r*(1+(j%2?-.018:.018)*(i+1));return [Math.cos(a)*e+s*.62,Math.sin(a)*e,z]}));steel.push(loft(petals));dark.push(loft([[-8.75,.32],[-8.1,.38],[-7.7,.36]].map(([z,r])=>Array.from({length:28},(_,j)=>{const a=-j/28*Math.PI*2;return [Math.cos(a)*r+s*.62,Math.sin(a)*r,z]}))))
  const cap=new T.CircleGeometry(.36,28);put(cap,s*.62,0,-7.95,0,Math.PI);glow.push(cap)
  // Intakes: a raked box with a dark mouth and a splitter plate, set off from the body.
  grey.push(loft([[3.05,.3,.3,-.6,5],[2.4,.36,.34,-.66,5],[1,.4,.4,-.7,5],[-1,.4,.4,-.68,5]].map(([z,w,t,b,k],i)=>oval(z,w,t,b,k,28).map(([x,y,Z])=>[x+s*(1.02+i*.05),y,Z+(i?0:(y+.6)*.55)]))))
  const mouth=new T.PlaneGeometry(.54,.84);put(mouth,s*1.02,-.13,2.92,.5,0,0);dark.push(mouth);grey.push(put(new T.BoxGeometry(.035,.86,1.3),s*.7,-.14,2.75))
  // Leading-edge root, wing, tail and the two canted fins.
  grey.push(wing([5.1,5.8,.42,.16],[.9,2.6,1.5,.1],.02,s,5),wing([.55,5.1,1.3,.08],[-2.75,1.55,5.5,-.02],.045,s,10),wing([-5.4,2.7,1.15,-.05],[-7.3,1.15,3.35,-.12],.04,s,6),fin([-3.5,3,.98,.45],[-6,1.25,1.72,3.05],.045,s))
  // Rail, missile and drop tank.
  const rail=(x,y,z)=>{grey.push(put(new T.BoxGeometry(.09,.1,2.5),x,y,z));const m=new T.CapsuleGeometry(.075,2.5,4,12);put(m,x+(Math.abs(x)>5?s*.1:0),y-(Math.abs(x)>5?0:.16),z+.25,Math.PI/2);grey.push(m);for(const [q,sz] of [[1.05,.34],[-.95,.46]])for(let i=0;i<2;i++)grey.push(put(new T.BoxGeometry(sz,.015,.24),x+(Math.abs(x)>5?s*.1:0),y-(Math.abs(x)>5?0:.16),z+q,0,0,Math.PI/4+i*Math.PI/2))}
  rail(s*5.56,-.02,-3.1);rail(s*3.6,-.28,-2.6);grey.push(put(new T.BoxGeometry(.09,.34,1.5),s*2.5,-.2,-2.2));const tank=new T.LatheGeometry([[0,-2.6],[.16,-2.2],[.33,-1.2],[.37,0],[.34,1.1],[.17,2.1],[0,2.6]].map(([r,y])=>new T.Vector2(r,y)),20);put(tank,s*2.5,-.62,-1.7,Math.PI/2);grey.push(tank)
 }
 grey.push(put(new T.CylinderGeometry(.02,.035,.9,8),0,-.02,8.95,Math.PI/2),put(new T.BoxGeometry(.05,.24,.7),0,.72,-1.2),put(new T.BoxGeometry(.05,.2,.5),0,-.8,2.4))
 // The gun port sits on top of the nose. Tail cone, vents and hook.
 dark.push(put(new T.BoxGeometry(.13,.05,.7),0,.41,6.55,.1),put(new T.BoxGeometry(.5,.02,.8),.5,.665,-1.6),put(new T.BoxGeometry(.5,.02,.8),-.5,.665,-1.6),put(new T.BoxGeometry(.5,.02,.5),0,.62,-4.1));steel.push(put(new T.BoxGeometry(.09,.09,2.2),0,-.52,-6.4,.06))
 // Cockpit: a frame, the seat and pilot's helmet, under a clear bubble.
 dark.push(put(new T.SphereGeometry(.5,18,12),0,.5,4.55,0,0,0,[.8,.3,2.5]),put(new T.SphereGeometry(.5,14,10),0,.86,4.35,0,0,0,[.3,.34,.34]),put(new T.BoxGeometry(.34,.62,.16),0,.76,4.02,-.2))
 const glass=loft([[6.05,.05,.52,.46],[5.65,.27,.8,.42],[5.1,.4,1.06,.4],[4.5,.44,1.16,.38],[3.8,.42,1.08,.38],[3.1,.32,.86,.4],[2.4,.12,.66,.46]].map(([z,w,t,b])=>oval(z,w,t,b,2.1,28)));const bow=new T.TorusGeometry(.4,.028,6,24,Math.PI);put(bow,0,.44,5.12,-.32,0,0,[1.02,1.62,1]);dark.push(bow)
 const all={grey:chart(merge(grey)),dark:merge(dark),steel:merge(steel),glow:merge(glow),glass}
 const {map,bump}=livery(),fog=false
 return parts={all,mats:{grey:new T.MeshPhongMaterial({map,bumpMap:bump,bumpScale:1.2,emissive:0x20262b,specular:0x59636b,shininess:38,fog,side:T.DoubleSide}),dark:new T.MeshPhongMaterial({color:0x15181b,specular:0x30363c,shininess:30,fog,side:T.DoubleSide}),steel:new T.MeshPhongMaterial({color:0x4f4a46,specular:0xb8a898,shininess:60,fog,side:T.DoubleSide}),glow:new T.MeshBasicMaterial({color:0xffb27a,fog,toneMapped:false,side:T.DoubleSide}),glass:new T.MeshPhongMaterial({color:0x6b5426,specular:0xffffff,shininess:140,transparent:true,opacity:.62,fog,depthWrite:false,side:T.DoubleSide})}}
}
// The burner: nested cones with shock diamonds, brightest near the nozzle.
const flame=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{time:{value:0},power:{value:1}},
 vertexShader:'uniform float time,power;varying vec3 q;void main(){q=position;vec3 p=position;p.z*=power*(1.+.05*sin(time*71.+p.x*40.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
 fragmentShader:'uniform float time,power;varying vec3 q;void main(){float u=clamp(-q.z/5.2,0.,1.),d=pow(.5+.5*cos(u*34.-time*3.),4.)*(1.-u);vec3 c=mix(vec3(1.,.5,.2),vec3(.3,.26,.95),smoothstep(.0,.5,u))+d*vec3(.45,.35,.25);gl_FragColor=vec4(c,(.26*pow(1.-u,1.8)+.3*d)*power);\n#include <colorspace_fragment>\n}'})
const plume=()=>{const l=[];for(const s of [-1,1])for(const [r,n] of [[.33,5.2],[.2,3.4]]){const g=new T.CylinderGeometry(r*.12,r,n,18,10,true);g.rotateX(-Math.PI/2);g.translate(s*.62,0,-n/2);l.push(g)}return merge(l)}
// Trails are ribbons that always face the camera. Each point keeps its place and age and widens as it drifts.
class Trail{
 constructor(parent,color,wide,life,strength,soft=.5){
  this.n=90;this.wide=wide;this.life=life;const g=this.g=new T.BufferGeometry(),x=[],e=new Float32Array(this.n*2);for(let i=0;i<this.n;i++){e[i*2]=-1;e[i*2+1]=1;if(i<this.n-1){const a=i*2;x.push(a,a+1,a+2,a+1,a+3,a+2)}}
  this.p=new T.BufferAttribute(new Float32Array(this.n*6),3);this.t=new T.BufferAttribute(new Float32Array(this.n*6),3);this.a=new T.BufferAttribute(new Float32Array(this.n*4),2);for(const b of [this.p,this.t,this.a])b.setUsage(T.DynamicDrawUsage);g.setAttribute('position',this.p);g.setAttribute('along',this.t);g.setAttribute('age',this.a);g.setAttribute('edge',new T.BufferAttribute(e,1));g.setIndex(x)
  this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:{color:{value:new T.Color(color)},wide:{value:wide},strength:{value:strength},grow:{value:soft}},
   vertexShader:'attribute vec3 along;attribute vec2 age;attribute float edge;uniform float wide,grow;varying float k,e,s;void main(){k=age.x;s=age.y;e=edge;vec3 d=normalize(along+1e-5),l=normalize(cameraPosition-position),r=normalize(cross(d,l)+1e-5);float w=wide*(1.+k*grow*9.);vec3 p=position+r*edge*w*.5;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',
   fragmentShader:'uniform vec3 color;uniform float strength;varying float k,e,s;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float q=n(vec2(s*.7,e*1.6+k*2.))*.6+n(vec2(s*1.9,e*3.4))*.4,a=(1.-e*e)*mix(1.,smoothstep(.12,.75,q+.25*(1.-k)),min(1.,k*3.))*(1.-k)*smoothstep(0.,.02,k)*strength;gl_FragColor=vec4(color*(.82+.3*q),a);\n#include <colorspace_fragment>\n}'})
  this.o=new T.Mesh(g,this.m);this.o.frustumCulled=false;this.o.renderOrder=4;this.o.visible=false;parent.add(this.o)
 }
 // pos(t) gives the point the trail left at time t, or null when it was off.
 draw(now,pos){
  let count=0,last=null;const step=this.life/(this.n-1)
  for(let i=0;i<this.n;i++){
   const t=now-i*step,q=pos(t)||last,k=q&&pos(t)?i*step/this.life:1,next=q||[0,-99,0],d=last?[last[0]-next[0],last[1]-next[1],last[2]-next[2]]:[0,0,1];if(pos(t))count++
   for(const j of [0,1]){this.p.setXYZ(i*2+j,next[0],next[1]+k*k*1.5,next[2]);this.t.setXYZ(i*2+j,...(d[0]||d[1]||d[2]?d:[0,0,1]));this.a.setXY(i*2+j,k,t*8)}
   last=next
  }
  if(this.n>1)for(const j of [0,1])this.t.setXYZ(j,this.t.getX(2),this.t.getY(2),this.t.getZ(2))
  this.o.visible=count>1;for(const b of [this.p,this.t,this.a])b.needsUpdate=true
 }
}
class Jet{
 constructor(parent){
  const {all,mats}=model(),g=this.g=new T.Group();g.rotation.order='YXZ';for(const k of ['grey','dark','steel','glow','glass'])g.add(new T.Mesh(all[k],mats[k]));for(const o of g.children)o.frustumCulled=false
  this.fire=flame();const f=new T.Mesh(plume(),this.fire);f.position.z=-8.6;f.frustumCulled=false;f.renderOrder=5;g.add(f);g.visible=false;parent.add(g)
  const lamp=(c,x,y,z,s)=>{const o=new T.Mesh(new T.SphereGeometry(.09,8,6),new T.MeshBasicMaterial({color:c,fog:false,toneMapped:false}));o.position.set(x,y,z);o.scale.setScalar(s);g.add(o)};lamp(0xff3326,5.62,0,-2.6,1);lamp(0x38ff6a,-5.62,0,-2.6,1);lamp(0xffffff,0,.2,-7.4,.9)
  this.flash=new T.Mesh(new T.IcosahedronGeometry(.6,1),new T.MeshBasicMaterial({color:0xffd58a,fog:false,transparent:true,opacity:.9,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false}));this.flash.position.set(0,.45,7.6);this.flash.visible=false;g.add(this.flash)
  this.smoke=new Trail(parent,0xe9edf2,1,3.2,.5);this.tips=[-1,1].map(()=>new Trail(parent,0xf4f8ff,.12,.55,.55,.12))
 }
 hide(){this.g.visible=false;this.smoke.o.visible=false;for(const t of this.tips)t.o.visible=false}
}
const SMOKES=[0xf2f4f7,0xd8302c,0x2456b8,0xf2f4f7]
export class Jets{
 constructor(scene){
  this.scene=scene;this.root=new T.Group();scene.add(this.root);this.ships=[];this.e=null;this.root.visible=false
  // Shadows that race over the ground, tracers, and the strip that warns of a gun run.
  const blot=document.createElement('canvas');blot.width=blot.height=128;const c=blot.getContext('2d');c.translate(64,64);c.scale(7,7);c.filter='blur(3px)';c.fillStyle='#000';c.beginPath();for(const [x,y] of [[0,-8],[.9,-3],[5.4,1.8],[5.4,3.4],[1.3,3.4],[1.2,5],[3.2,7],[3.2,7.8],[-3.2,7.8],[-3.2,7],[-1.2,5],[-1.3,3.4],[-5.4,3.4],[-5.4,1.8],[-.9,-3]])c.lineTo(x,y);c.fill()
  this.dark=new T.MeshBasicMaterial({map:new T.CanvasTexture(blot),color:0,transparent:true,opacity:.34,depthWrite:false});this.shades=[0,1,2,3].map(()=>{const o=new T.Mesh(new T.PlaneGeometry(18.3,18.3),this.dark);o.rotation.order='YXZ';o.position.y=.03;o.visible=false;o.renderOrder=1;this.root.add(o);return o})
  const m=this.zone=new T.Mesh(new T.PlaneGeometry(RUN.wide*2,RUN.reach*2+3),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{time:{value:0},on:{value:0},dir:{value:1}},vertexShader:'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float time,on,dir;varying vec2 q;void main(){float e=smoothstep(.94,.985,abs(q.x-.5)*2.),z=(q.y-.5)*26.*dir,c=step(.55,fract(z+abs(q.x-.5)*2.2-time*2.6)),a=(.95*e+.42*c+.1)*(.86+.14*sin(time*11.))*on*smoothstep(0.,.03,q.y)*smoothstep(1.,.97,q.y);gl_FragColor=vec4(1.,.17,.08,a);\n#include <colorspace_fragment>\n}'}))
  m.rotation.order='YXZ';m.rotation.x=-Math.PI/2;m.position.y=.035;m.renderOrder=2;m.visible=false;this.root.add(m)
  const tr=this.tracers=new T.InstancedMesh(new T.CylinderGeometry(.045,.02,1,5),new T.MeshBasicMaterial({color:0xffc46a,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,fog:false}),RUN.shots);tr.count=0;tr.frustumCulled=false;this.root.add(tr);for(let i=0;i<4;i++)this.ships.push(new Jet(this.root));this.primed=0
 }
 // Drawn once below the ground while the map loads, so nothing is built when the first jet arrives.
 prime(){
  if(this.primed>1)return
  const on=!this.primed++,r=this.root;r.position.y=on?-400:0;r.visible=on;r.traverse(o=>{if(o.isMesh){o.frustumCulled=false;if(on)o.visible=true}});for(const s of this.ships){s.g.visible=on;if(!on)s.hide()}
  this.tracers.count=on?1:0;this.zone.visible=on;for(const s of this.shades)s.visible=on;if(!on)for(const s of this.ships)s.flash.visible=false
 }
 // hit(shot) is called as each round lands.
 start(e,map,hit){while(this.primed<2)this.prime();this.e=e;this.hit=hit;this.shots=e.act==='guns'?impacts(e,map):[];this.next=0;this.root.visible=true;this.ships.forEach(s=>s.hide())}
 stop(){if(!this.e)return;this.e=null;this.root.visible=false;this.ships.forEach(s=>s.hide())}
 // The line of a gun run that is about to hit, for the radar.
 get danger(){const e=this.e;return e?.act==='guns'&&this.t<RUN.first+1.5?[line(e,-RUN.reach),-RUN.reach,line(e,RUN.reach),RUN.reach]:null}
 // t is seconds since the visit began.
 tick(now,sun=1){
  const e=this.e;if(!e)return
  const t=this.t=now-e.at,s=SORTIES[e.act];if(t>s.time||t<-1)return this.stop()
  s.ships.forEach((_,i)=>{
   const j=this.ships[i],q=flight(e,i,t),near=Math.abs(q.u)<330;j.g.visible=near;if(near){j.g.position.set(q.x,q.y,q.z);j.g.rotation.set(-q.pitch,q.yaw,q.roll);j.fire.uniforms.time.value=now%100;j.fire.uniforms.power.value=e.act==='show'?.35:e.act==='guns'?mix(.15,1.15,ease((q.u+10)/40)):1}
   // Coloured smoke for the display, thin exhaust haze for the others, and vapour off the wing tips in a hard turn.
   const o=j.smoke;o.m.uniforms.color.value.set(e.act==='show'?SMOKES[i]:0xbfc7cf);o.m.uniforms.strength.value=e.act==='show'?.85:.16;o.m.uniforms.wide.value=e.act==='show'?1.3:.9
   const past=(T_,x,y,z)=>{const p=flight(e,i,T_);if(Math.abs(p.u)>260||T_<0)return null;const c=Math.cos(p.roll),n=Math.sin(p.roll),X=x*c-y*n,Y=x*n+y*c,cy=Math.cos(p.yaw),sy=Math.sin(p.yaw);return [p.x+X*cy+z*sy,p.y+Y+z*Math.sin(p.pitch),p.z-X*sy+z*cy]}
   if(near||t<s.time)o.draw(t,T_=>past(T_,0,0,-9));const pull=e.act==='show'?0:ease((q.u+4)/16)*(1-ease((q.u-110)/60));j.tips.forEach((tip,k)=>{tip.m.uniforms.strength.value=.6*pull;if(pull>.02&&near)tip.draw(t,T_=>past(T_,(k?1:-1)*5.6,0,-3.6));else tip.o.visible=false})
   // Its shadow slides over the field away from the light.
   const sh=this.shades[i],k=q.y/40;sh.position.x=q.x+16*k*.4;sh.position.z=q.z+13*k*.4;sh.visible=near&&Math.abs(sh.position.x)<34&&Math.abs(sh.position.z)<36;sh.rotation.set(-Math.PI/2,q.yaw+Math.PI,0)
   if(!i&&e.act==='guns'){const on=t>RUN.first-.32&&t<RUN.first+RUN.shots*RUN.gap-.2;j.flash.visible=on&&Math.sin(now*150)>-.2;j.flash.scale.setScalar(.7+Math.random()*.8)}
  });for(let i=s.ships.length;i<4;i++)this.shades[i].visible=false
  this.dark.opacity=.34*sun
  if(e.act!=='guns'){this.zone.visible=false;this.tracers.count=0;return}
  const m=this.zone,on=ease(t/.5)*(1-ease((t-RUN.first-.9)/.7));m.visible=on>.01;m.material.uniforms.on.value=on;m.material.uniforms.time.value=t;m.material.uniforms.dir.value=-e.dir;m.position.x=line(e,0);m.rotation.y=Math.atan(e.lean)
  // Each round flies for about a quarter second from the nose to where it lands.
  let n=0;const M=new T.Matrix4(),up=V(0,1,0),FLY=.26;for(const h of this.shots){const k=(t-h.t+FLY)/FLY;if(k<=0||k>=1)continue;const g=flight(e,0,h.t-FLY),a=V(g.x,g.y+.4,g.z),b=V(h.x,h.y,h.z),d=b.clone().sub(a),p=a.addScaledVector(d,k),q=new T.Quaternion().setFromUnitVectors(up,d.normalize());this.tracers.setMatrixAt(n++,M.compose(p,q,V(1.5,7,1.5)))}
  this.tracers.count=n;this.tracers.instanceMatrix.needsUpdate=true
  while(this.next<this.shots.length&&this.shots[this.next].t<=t){const h=this.shots[this.next++];if(t-h.t<.3)this.hit?.(h)}
 }
}
