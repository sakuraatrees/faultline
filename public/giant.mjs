// The giant wears a grey trail hoodie. His dog has a chestnut double coat and cream markings.
// Both are built in metres at human size, facing +z, and scaled up by finale.mjs. Built one piece at a time.
import {T,V,clamp,batch,group} from './kit.mjs'
import {cap,ell,blend,join,both,carve,surface} from './volume.mjs'
import {hand,frame} from './gloves.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},near=(d,w)=>Math.exp(-((d/w)**2)),C=new T.Color(),D=new T.Color()
const mat=new T.MeshLambertMaterial({vertexColors:true}),mix=(a,b,k)=>C.set(a).lerp(D.set(b),clamp(k,0,1))
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5;return s-Math.floor(s)}
// Meshes a volume. paint sets C for each point.
function solid(f,box,step,paint){
 const m=surface(f,box,step),g=new T.BufferGeometry(),c=[];for(let i=0;i<m.p.length;i+=3){paint(m.p[i],m.p[i+1],m.p[i+2],m.n[i],m.n[i+1],m.n[i+2]);c.push(C.r,C.g,C.b)}
 for(const [k,a] of [['position',m.p],['normal',m.n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.setIndex(m.idx);return new T.Mesh(g,mat)
}
// Swept tapered locks, eyebrows, seams and whiskers. Merge static details by material.
function lock(parent,points,radii,color,sides=7,steps=12){
 const path=new T.CatmullRomCurve3(points.map(p=>V(...p))),g=new T.TubeGeometry(path,steps,1,sides),p=g.attributes.position
 for(let i=0;i<=steps;i++){
  const k=i/steps*(radii.length-1),j=Math.min(radii.length-2,Math.floor(k)),r=radii[j]+(radii[j+1]-radii[j])*(k-j),v=path.getPointAt(i/steps)
  for(let a=0;a<=sides;a++){const b=i*(sides+1)+a,n=V().fromBufferAttribute(g.attributes.normal,b).multiplyScalar(r).add(v);p.setXYZ(b,n.x,n.y,n.z)}
 }
 g.computeVertexNormals()
 const o=new T.Mesh(g,new T.MeshLambertMaterial({color}));parent.add(o);return o
}
const sphere=new T.SphereGeometry(1,24,16)
function bead(parent,color,x,y,z,w,h,d,shine=false){
 const o=new T.Mesh(sphere,color?.isMaterial?color:shine?new T.MeshPhongMaterial({color,specular:0x87776a,shininess:52}):new T.MeshLambertMaterial({color}))
 o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
const gleam=new T.MeshBasicMaterial({color:0xfff7eb})
const SKIN=0xdd9b75,CLOTH=0x959aa4,SHADE=0x404757,PANTS=0x343943
export const ARM=[.31,.3],SHOULDER=V(.195,1.39,-.005),NECK=V(0,1.455,-.01)
// Folds that run round a sleeve or across the front of a sweatshirt.
const folds=(x,y,z)=>.0028*Math.sin(y*38+Math.sin(x*17+z*9)*1.9)+.0016*Math.sin(y*71+x*43+z*29)
export class Giant{
 constructor(){
  this.root=new T.Group();this.head=new T.Group();this.head.position.copy(NECK);this.root.add(this.head);this.arms=[0,1].map(()=>{const a={upper:new T.Group(),fore:new T.Group(),hand:new T.Group()};this.root.add(a.upper,a.fore,a.hand);return a});this.eyes=[];this.lids=[]
  this.todo=[()=>this.torso(),()=>this.hood(),()=>this.legs(),()=>this.face(),()=>this.hair(),()=>this.sleeves(),()=>this.hands()]
 }
 torso(){
  const base=blend(.09,ell(0,1.27,0,.205,.2,.128),ell(0,1.05,.005,.212,.21,.14),both(cap([.05,1.415,-.012],[.185,1.385,-.01],.068,.078))),collar=(x,y,z)=>{const q=Math.hypot(x,(z+.004)*1.12)-.078;return Math.hypot(q,(y-1.462-z*.28)*.9)-.017},hem=(x,y,z)=>{const q=Math.hypot(x/1.42,z)-.146;return Math.max(Math.abs(q)-.006,Math.abs(y-.86)-.028)-.007}
  const f=(x,y,z)=>{let d=base(x,y,z)+folds(x,y,z)*(.1+1.3*smooth((1.3-y)*4));d=join(d,hem(x,y,z),.03);const hole=.07-Math.hypot(x,(z+.004)*1.12);if(y>1.44)d=Math.max(d,hole);return Math.min(d,collar(x,y,z))}
  this.root.add(solid(f,[-.32,.32,.8,1.52,-.21,.21],.0125,(x,y,z,nx,ny)=>{mix(CLOTH,SHADE,.35*smooth(-ny*1.5)+.35*near(y-.86,.03)+.3*near(Math.hypot(x,z)-.078,.016)*smooth((y-1.44)*40)+.12*hash(x*60|0,y*60|0,z*60|0))}))
 }
 hood(){
  const h=group(this.root),rim=0x475060,gold=0xf0ae44
  // A folded hood with a recessed lining, a reinforced yoke and a stitched kangaroo pocket.
  bead(h,rim,0,1.432,-.059,.173,.083,.133)
  for(const s of [-1,1]){
   bead(h,CLOTH,s*.096,1.447,-.018,.068,.071,.134).rotation.z=s*.34
   lock(h,[[s*.12,1.47,-.084],[s*.113,1.48,.042],[s*.063,1.437,.098],[0,1.403,.11]],[.032,.041,.035,.017],0x737c8a)
   lock(h,[[s*.09,1.47,.068],[s*.067,1.452,.1],[0,1.414,.121]],[.007,.006,.006],rim)
   bead(h,0x303440,s*.055,1.425,.13,.011,.011,.004)
   const X=s*.043,Z=.152,end=1.178+.035*s
   lock(h,[[s*.055,1.425,.13],[s*.052,1.39,.147],[X,1.295,.161],[X+s*.01,end,Z]],[.005,.005],0x252e39)
   lock(h,[[X+s*.01,end+.01,Z],[X+s*.01,end-.008,Z],[X+s*.01,end-.021,Z]],[.0054,.0054],gold)
   lock(h,[[s*.13,1.424,.052],[s*.169,1.363,.081],[s*.185,1.261,.079]],[.004,.003],rim)
   lock(h,[[s*.16,.93,.093],[s*.122,.99,.126],[s*.093,1.065,.143],[0,1.068,.154]],[.008,.007,.004],0x696e78)
  }
  // Embroidered Faultline mark.
  for(const line of [[[.079,1.278],[.098,1.337],[.146,1.337]],[[.093,1.31],[.13,1.31]],[[.104,1.289],[.117,1.289]]]){
   const a=line.map(([x,y])=>[x,y,.153-.325*x]);lock(h,a,[.006,.006],gold,6,8)
  }
  batch(h,false,true,{even:true})
 }
 legs(){
  const f=both((x,y,z)=>join(cap([.085,.86,0],[.1,.48,.012],.112,.09)(x,y,z),cap([.1,.48,.012],[.105,.13,-.015],.088,.066)(x,y,z),.05)+folds(x,y,z)*.9)
  this.root.add(solid(f,[-.23,.23,.08,1,-.14,.14],.018,(x,y)=>mix(PANTS,0x8f8c90,.5*near(y-.12,.03)+.3*near(x,.03))))
  const shoe=both(blend(.03,ell(.105,.045,.05,.047,.045,.13),ell(.105,.075,-.02,.045,.06,.07)));this.root.add(solid(shoe,[-.17,.17,-.02,.15,-.12,.2],.014,(x,y)=>C.set(y<.02?0xf0eeea:0x34373c)))
 }
 face(){
  const skull=blend(.05,ell(0,.18,-.012,.076,.098,.092),ell(0,.102,.022,.061,.064,.062),cap([0,-.06,-.025],[0,.075,-.012],.054,.05)),nose=blend(.012,cap([0,.172,.076],[0,.132,.096],.0075,.0105),both(ell(.0105,.127,.087,.008,.0065,.009)))
  const bits=both(blend(.014,ell(.032,.187,.071,.026,.008,.012),ell(.036,.128,.052,.024,.026,.022))),lips=blend(.006,ell(0,.0945,.0805,.021,.0052,.0085),ell(0,.0865,.0795,.018,.0058,.009)),socket=both(ell(.0315,.166,.09,.0165,.0095,.016)),ear=both(blend(.006,ell(.079,.142,-.012,.009,.027,.018),ell(.082,.152,-.016,.007,.019,.017))),hollow=both(ell(.09,.146,-.008,.006,.014,.009))
  const f=carve(.006,carve(.01,(x,y,z)=>join(join(join(join(skull(x,y,z),bits(x,y,z),.03),nose(x,y,z),.018),lips(x,y,z),.008),ear(x,y,z),.012),socket),hollow)
  this.head.add(solid(f,[-.1,.1,-.075,.3,-.125,.125],.0042,(x,y,z,nx,ny)=>{
   const a=Math.abs(x);mix(SKIN,0xc98775,.55*near(a-.04,.026)*near(y-.128,.03)*(z>.02?1:0)+.5*near(a,.014)*near(y-.13,.016)*(z>.07?1:0)+(a>.074?.45:0)+.25*smooth(-ny));const lip=near(a,.021)*near(y-.0905,.0085)*smooth((z-.066)*90);C.lerp(D.set(0xb8685f),.85*lip)
   C.lerp(D.set(0x3a2a21),.86*near(y-.188-.05*(a-.03),.0055)*smooth((a-.01)*140)*smooth((.056-a)*110)*(z>.03?1:0))
   if(y>.2&&z<.06||z<-.04&&y>.07)C.lerp(D.set(0x4a372b),.7)
  }))
  this.brows=[]
  const eye=(s,g)=>{const e=new T.Group();e.position.set(s*.0315,.1655,.0735);const ball=(r,c,x,y,z,k=1)=>{const m=new T.Mesh(new T.SphereGeometry(r,16,12),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.z=k;e.add(m);return m};ball(.0136,0xf3efea,0,0,0);ball(.008,0x261712,0,0,.0102,.62);ball(.0069,0x89623b,0,0,.011,.62);ball(.0046,0x0c0d10,0,0,.014,.5);const glint=new T.Mesh(new T.SphereGeometry(.0014,6,5),new T.MeshBasicMaterial({color:0xffffff}));glint.position.set(.002,.0025,.0166);e.add(glint);g.add(e);return e}
  for(const s of [-1,1]){
   this.eyes.push(eye(s,this.head));const lid=new T.Mesh(new T.SphereGeometry(.0152,16,8,0,Math.PI*2,0,Math.PI*.5),new T.MeshLambertMaterial({color:0xd09c82}));lid.position.set(s*.0315,.1655,.0735);this.head.add(lid);this.lids.push(lid)
   const brow=lock(this.head,[[s*.012,.185,.084],[s*.028,.19,.084],[s*.044,.192,.078],[s*.055,.185,.067]],[.003,.005,.004,.0006],0x361d16)
   this.brows.push(brow)
   bead(this.head,0x683827,s*.008,.124,.097,.0036,.0018,.0023)
   lock(this.head,[[0,.091,.0895],[s*.011,.091,.087],[s*.022,.095,.081]],[.0014,.0015,.0003],0x6f3027)
   lock(this.head,[[s*.019,.166,.08],[s*.032,.173,.0855],[s*.046,.166,.075]],[.0007,.0013,.0009],0x6b392a)
  }
 }
 hair(){
  // A side part, with individually tapered curls that break up the silhouette.
  const hair=group(this.head)
  const crown=blend(.02,ell(0,.215,-.024,.089,.091,.104),ell(0,.165,-.058,.079,.105,.056))
  this.head.add(solid((x,y,z)=>Math.max(crown(x,y,z),.137+z*.88-y)+.0011*Math.sin(x*391+y*214+z*62),[-.11,.11,.02,.323,-.15,.111],.006,(x,y,z)=>mix(0x241710,0x563326,.18+.38*smooth((y-.17)*9)+.16*hash(x*160|0,y*90|0,z*70|0))))
  for(let i=0;i<46;i++){
   const u=i/45,x=-.083+u*.168,s=x<-.038?-1:1,d=hash(i,3,1),a=Math.abs(x)/.085,y=.218+.025*d-.043*a*a,z=.097-.052*a*a
   const path=[[x*.7-.02,.266,-.033],[x*.83-.015,.299-a*.033,.011],[x-.008*s,.279-a*.041,.068-.03*a],[x+.004*s,.251-a*.043,z+.004*d],[x-.008*s,y,z]]
   lock(hair,path,[.013,.013+d*.007,.011,.008,.00035],mix(0x2b1811,0x67402a,d*.81).clone(),7,16)
  }
  for(const s of [-1,1])for(let i=0;i<13;i++){
   const z=.054-i*.012
   lock(hair,[[s*.062,.259,z-.024],[s*.08,.235,z],[s*.084,.194,z+.004],[s*.078,.143+.033*hash(3,i,5),z-.012]],[.016,.015,.009,.0005],i%3?0x392016:0x47291e)
  }
  batch(hair,false,true,{even:true})
 }
 sleeves(){
  this.arms.forEach(({upper,fore},i)=>{
   const [a,b]=ARM,o=i*3;upper.add(solid((x,y,z)=>cap([0,.004,0],[0,-a,0],.073,.063)(x,y,z)+folds(x+o,y,z)*1.2*smooth(-y*9),[-.1,.1,-a-.09,.11,-.1,.1],.014,(x,y,z,nx,ny)=>mix(CLOTH,SHADE,.4*smooth(-nx*.6+.1)*.5+.25*near(y+a,.06))))
   fore.add(solid((x,y,z)=>{const s=cap([0,0,0],[0,-b+.045,0],.067,.052)(x,y,z)+folds(x,y+o,z)*1.5,c=Math.max(Math.hypot(x,z)-.0405,Math.abs(y+b-.01)-.026)-.005;return Math.max(join(s,c,.02),.031-Math.hypot(x,z)-(y>-b+.03?1:0))},[-.09,.09,-b-.05,.09,-.09,.09],.012,(x,y,z)=>mix(CLOTH,SHADE,.45*near(y+b-.03,.022)+.12*hash(x*50|0,y*50|0,z*50|0))))
  })
 }
 hands(){
  // The game's own bare hand, relaxed around something round. The wrist sits at the origin with the fingers along -z.
  const o={...frame([1,0,0],[0,1,0]),at:[2.6,0,0],q:[[.1,.42,.5,.24],[.02,.46,.54,.26],[-.06,.5,.56,.28],[-.12,.55,.6,.3],[-.35,.35,.2,.25]]},m=new T.MeshLambertMaterial({vertexColors:true,color:new T.Color(1.55,1.62,1.75)})
  this.arms.forEach(({hand:g},i)=>{for(const p of hand(o,i?-1:1,'bare')){const k=new T.Mesh(p.geo,m);k.scale.setScalar(1.06);g.add(k)}})
 }
 // Bends an arm from the shoulder to a wrist. forward is where the fingers point, thumb is up for them.
 reach(i,wrist,forward,thumb,bend=V(.75,-1,-.25)){
  const s=i?1:-1,{upper,fore,hand}=this.arms[i],A=SHOULDER.clone();A.x*=s;const [l,m]=ARM,d=wrist.clone().sub(A),n=clamp(d.length(),.08,l+m-.004);d.normalize();const x=(l*l-m*m+n*n)/(2*n),h=Math.sqrt(Math.max(0,l*l-x*x)),pole=V(s*bend.x,bend.y,bend.z),p=pole.addScaledVector(d,-pole.dot(d)).normalize(),E=A.clone().addScaledVector(d,x).addScaledVector(p,h),W=A.clone().addScaledVector(d,n),down=V(0,-1,0)
  upper.position.copy(A);upper.quaternion.setFromUnitVectors(down,E.clone().sub(A).normalize());fore.position.copy(E);fore.quaternion.setFromUnitVectors(down,W.clone().sub(E).normalize());hand.position.copy(W)
  const z=forward.clone().normalize().negate(),y=thumb.clone().addScaledVector(z,-thumb.dot(z)).normalize();hand.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z));return W
 }
 // look [x,y] turns the eyes, shut closes the lids.
 gaze(x,y,shut=0){for(const [i,e] of this.eyes.entries()){e.rotation.set(-y,x,0);this.lids[i].rotation.x=-.46+1.96*shut-y*.38;this.brows[i].position.y=.005*y+.002*x*(i?1:-1)-.002*shut}}
}
// The dog, upright as if held under the front legs, with its back to the holder.
export class Dog{
 constructor(){
  this.root=new T.Group();this.head=new T.Group();this.head.position.set(0,.135,.03);this.tail=new T.Group();this.tail.position.set(0,-.2,-.05);this.legs=[];this.ears=[];this.eyes=[];this.root.add(this.head,this.tail)
  this.todo=[()=>this.body(),()=>this.skull(),()=>this.limbs()]
 }
 // Volume plus a coat of separate tufts lying along the surface.
 furry(parent,f,box,step,paint,{count=500,long=.03,lay=V(0,-1,0),skip}={}){
  const shag=(x,y,z)=>f(x,y,z)+.0019*Math.sin(x*130+Math.sin(y*80)*2)*Math.sin(y*95+z*70)+.002*Math.sin(x*240+y*60)*Math.sin(z*210),m=solid(shag,box,step,paint);parent.add(m)
  const P=m.geometry.attributes.position,N=m.geometry.attributes.normal,p=[],n=[],c=[],a=V(0,0,0),q=V(0,0,0)
  for(let i=0;i<count;i++){
   const j=Math.floor(hash(i,3,box[0])*P.count);a.fromBufferAttribute(P,j);q.fromBufferAttribute(N,j);if(skip?.(a,q))continue
   const dir=q.clone().multiplyScalar(.55).add(lay).add(V(hash(i,1,1)-.5,hash(i,2,1)-.5,hash(i,3,1)-.5).multiplyScalar(.7)).normalize(),side=dir.clone().cross(q).normalize(),l=long*(.6+hash(i,5,5)*.8),w=l*.128,root=a.clone().addScaledVector(q,-.004);paint(a.x,a.y,a.z,q.x,q.y,q.z);const k=C.clone().multiplyScalar(.78+.5*hash(i,8,2)),tip=k.clone().multiplyScalar(1.22)
   const [A,B,E,F]=[root.clone().addScaledVector(side,w),root.clone().addScaledVector(side,-w),root.clone().addScaledVector(q,w*1.1),root.clone().addScaledVector(dir,l).addScaledVector(q,l*.12)]
   for(const t of [[A,E,F],[E,B,F],[B,A,F]])t.forEach((v,g)=>{p.push(v.x,v.y,v.z);const o=q.clone().addScaledVector(side,g===0?.28:g===1?-.28:0);n.push(o.x,o.y,o.z);const z=g===2?tip:k;c.push(z.r,z.g,z.b)})
  }
  const g=new T.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(d,3));parent.add(new T.Mesh(g,furMat))
 }
 body(){
  const f=blend(.06,ell(0,.03,.0,.08,.105,.078),ell(0,-.11,-.005,.072,.12,.072),ell(0,.085,.035,.075,.075,.062),both(ell(.045,-.185,.01,.045,.06,.055)))
  this.furry(this.root,f,[-.13,.13,-.28,.19,-.13,.13],.0075,(x,y,z)=>{
   mix(0x452318,0xa25526,.26+.4*near(y-.02,.126)+.3*hash(x*90|0,y*50|0,z*90|0))
   C.lerp(D.set(0xffe1ac),smooth((z-.035)*33)*smooth((.065-Math.abs(x)+y*.29)*94))
  },{count:3400,long:.035})
 }
 skull(){
  // A broad fox-like face. The white blaze follows the bridge of the muzzle.
  const muzzle=blend(.009,ell(0,-.014,.064,.034,.021,.035),both(ell(.013,-.022,.076,.021,.016,.024)))
  const face=blend(.016,ell(0,.009,.002,.079,.069,.066),muzzle,both(ell(.046,-.015,.007,.042,.041,.045)),both(ell(.031,.028,.044,.025,.019,.015)))
  const f=carve(.005,face,both(ell(.031,.012,.063,.019,.016,.014)))
  this.furry(this.head,f,[-.12,.12,-.08,.1,-.09,.125],.0046,(x,y,z)=>{
   const a=Math.abs(x),speck=hash(x*230|0,y*200|0,z*260|0)
   mix(0x562512,0xd07631,.25+.44*near(y,.058)+.27*speck)
   C.lerp(D.set(0xffdfad),smooth((z-.018)*32)*Math.max(smooth((-y-.003-a*.14)*92),smooth((.013-.12*y-a)*160)))
   C.lerp(D.set(0x35170f),.94*near(a-.031,.022)*near(y-.011,.018)*smooth((z-.02)*62))
   C.lerp(D.set(0xffce85),near(a-.034,.015)*near(y-.037,.008)*smooth((z-.035)*60))
  },{count:4700,long:.018,lay:V(0,-.35,-.98),skip:a=>a.z>.038&&Math.abs(a.x)<.058})
  const detail=group(this.head)
  for(const s of [-1,1]){
   const e=group(this.head,s*.053,.042,-.009);e.rotation.set(-.06,s*.2,-s*.37)
   const ear=(x,y,z)=>{const k=clamp(y/.087,0,1),w=.041*(1-k)**.78+.004;return Math.max(Math.hypot(x/w,z/(.015-k*.008))-1,-y/.02-1,y/.087-1)*.014}
   this.furry(e,ear,[-.051,.051,-.03,.1,-.025,.025],.0048,(x,y,z,nx,ny,nz)=>mix(0x502511,0xe39d7e,nz>.51&&Math.abs(x)<.029*(1-y/.092)?.9:.18),{count:410,long:.014,lay:V(s*.45,.9,-.2),skip:(a,q)=>q.z>.5&&Math.abs(a.x)<.021})
   this.ears.push(e)
   const eye=group(this.head,s*.031,.012,.055)
   bead(eye,0x150e0e,0,0,0,.016,.016,.013,true)
   bead(eye,0x995720,0,0,.007,.013,.013,.0075,true)
   bead(eye,0x0a0607,-s*.001,.001,.01,.011,.012,.006,true)
   bead(eye,gleam,-.004,.005,.016,.003,.003,.001)
   bead(eye,gleam,.005,-.004,.0155,.001,.001,.001)
   const core=bead(eye,new T.MeshBasicMaterial({color:0xffb237,fog:false}),0,0,.014,.013,.013,.005)
   core.visible=false;this.eyes.push(core)
   // Muzzle dots and fine, curved whiskers.
   for(let i=0;i<4;i++){
    const y=-.016-i*.0035,x=s*(.019+.004*(i%2))
    bead(detail,0x794b37,x,y,.096,.0013,.0012,.0011)
    lock(detail,[[x,y,.096],[s*.042,y+.001,.1],[s*(.073+i*.004),y-.004-i*.003,.094]],[.00038,.00029,.00004],0xffefd9,4,6)
   }
  }
  bead(this.head,0x211618,0,-.009,.099,.017,.011,.011,true)
  for(const s of [-1,1])bead(detail,0x080509,s*.008,-.009,.108,.004,.0028,.002)
  bead(detail,0x2e1312,0,-.036,.074,.026,.011,.019)
  this.jaw=group(this.head,0,-.029,.055)
  bead(this.jaw,0xf2cd99,0,-.014,.015,.027,.009,.024)
  bead(this.jaw,0x411815,0,-.009,.019,.024,.008,.022)
  this.tongue=bead(this.jaw,0xf28483,0,-.009,.035,.014,.005,.021,true)
  this.tongue.rotation.x=.28
  for(const s of [-1,1])lock(detail,[[0,-.019,.101],[s*.009,-.032,.096],[s*.025,-.032,.088],[s*.033,-.023,.074]],[.0013,.0018,.0014,.0002],0x361814)
  batch(detail,false,true,{even:true})
 }
 express(t,bark,charge){
  if(!this.jaw)return
  this.jaw.rotation.x=.14+.16*Math.sin(t*9)+bark*.63-charge*.23
  this.tongue.scale.z=.021*(1-charge*.68)
  const blink=(1-charge)*Math.max(0,1-Math.abs(t%3.1-.1)/.105)
  for(const eye of this.eyes){
   eye.parent.scale.y=1-blink*.93-charge*.13
   eye.visible=charge>.005
   eye.scale.set(.014,.014,.006).multiplyScalar(Math.sqrt(charge))
   eye.material.color.setRGB(1,.21+.73*charge,.045+.67*charge)
  }
 }
 limbs(){
  const coat=(x,y)=>{mix(0x5f3b29,0x8a5c40,.35*hash(Math.round(x*120),Math.round(y*60),2));C.lerp(D.set(0xe9dfcf),smooth((-.088-y)*60))}
  for(const [x,y,z,l,tilt] of [[-.045,.055,.055,1,-.95],[.045,.055,.055,1,-.95],[-.05,-.2,.025,.85,-.5],[.05,-.2,.025,.85,-.5]]){
   const g=new T.Group();g.position.set(x,y,z);g.rotation.x=tilt;g.scale.setScalar(l);g.userData.tilt=tilt;this.furry(g,blend(.015,cap([0,0,0],[0,-.09,0],.027,.0155),ell(0,-.108,.007,.019,.014,.024)),[-.04,.04,-.13,.04,-.04,.045],.0072,coat,{count:130,long:.022,skip:a=>a.y<-.095});bead(g,0x42241b,0,-.121,.006,.011,.0035,.009)
   for(let i=-1;i<=1;i++){
    bead(g,0xf8e5c3,i*.011,-.112,.021,.0075,.01,.012)
    bead(g,0x553229,i*.011,-.121,.021,.0045,.0025,.005)
   }
   this.root.add(g);this.legs.push(g)
  }
  const tail=blend(.03,cap([0,0,0],[.0,-.055,-.045],.022,.034),cap([0,-.055,-.045],[.01,-.12,-.03],.036,.014));this.furry(this.tail,tail,[-.06,.07,-.16,.04,-.11,.03],.0085,(x,y)=>mix(0x56331f,0x9a6a4a,smooth((-y-.05)*12)*.7),{count:420,long:.055})
 }
}
const furMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
furMat.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
