// The two giants of the live event: a tall figure in a grey sweatshirt and a fluffy brown dog on a green leash.
// Both are built in metres at human size, facing +z, and scaled up by finale.mjs. Built one piece at a time.
import {T,V,clamp} from './kit.mjs'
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
const plain=color=>()=>C.set(color)
const SKIN=0xdcab8f,CLOTH=0xb9b8ba,SHADE=0x8b8a90,PANTS=0x9a989d
export const ARM=[.31,.3],SHOULDER=V(.195,1.39,-.005),NECK=V(0,1.455,-.01)
// Folds that run round a sleeve or across the front of a sweatshirt.
const folds=(x,y,z)=>.0028*Math.sin(y*38+Math.sin(x*17+z*9)*1.9)+.0016*Math.sin(y*71+x*43+z*29)
export class Giant{
 constructor(){
  this.root=new T.Group();this.head=new T.Group();this.head.position.copy(NECK);this.root.add(this.head);this.arms=[0,1].map(()=>{const a={upper:new T.Group(),fore:new T.Group(),hand:new T.Group()};this.root.add(a.upper,a.fore,a.hand);return a});this.eyes=[];this.lids=[]
  this.todo=[()=>this.torso(),()=>this.legs(),()=>this.face(),()=>this.hair(),()=>this.sleeves(),()=>this.hands()]
 }
 torso(){
  const base=blend(.09,ell(0,1.27,0,.205,.2,.128),ell(0,1.05,.005,.212,.21,.14),both(cap([.05,1.415,-.012],[.185,1.385,-.01],.068,.078))),collar=(x,y,z)=>{const q=Math.hypot(x,(z+.004)*1.12)-.078;return Math.hypot(q,(y-1.462-z*.28)*.9)-.017},hem=(x,y,z)=>{const q=Math.hypot(x/1.42,z)-.146;return Math.max(Math.abs(q)-.006,Math.abs(y-.86)-.028)-.007}
  const f=(x,y,z)=>{let d=base(x,y,z)+folds(x,y,z)*(.1+1.3*smooth((1.3-y)*4));d=join(d,hem(x,y,z),.03);const hole=.07-Math.hypot(x,(z+.004)*1.12);if(y>1.44)d=Math.max(d,hole);return Math.min(d,collar(x,y,z))}
  this.root.add(solid(f,[-.32,.32,.8,1.52,-.21,.21],.0125,(x,y,z,nx,ny)=>{mix(CLOTH,SHADE,.35*smooth(-ny*1.5)+.35*near(y-.86,.03)+.3*near(Math.hypot(x,z)-.078,.016)*smooth((y-1.44)*40)+.12*hash(x*60|0,y*60|0,z*60|0))}))
 }
 legs(){
  const f=both((x,y,z)=>join(cap([.085,.86,0],[.1,.48,.012],.112,.09)(x,y,z),cap([.1,.48,.012],[.105,.13,-.015],.088,.066)(x,y,z),.05)+folds(x,y,z)*.9)
  this.root.add(solid(f,[-.23,.23,.08,1,-.14,.14],.018,(x,y)=>mix(PANTS,0x8f8c90,.5*near(y-.12,.03)+.3*near(x,.03))))
  const shoe=both(blend(.03,ell(.105,.045,.05,.047,.045,.13),ell(.105,.075,-.02,.045,.06,.07)));this.root.add(solid(shoe,[-.17,.17,-.02,.15,-.12,.2],.014,(x,y)=>C.set(y<.02?0xf0eeea:0x34373c)))
 }
 face(){
  const skull=blend(.05,ell(0,.18,-.012,.076,.098,.092),ell(0,.098,.022,.055,.06,.062),cap([0,-.06,-.025],[0,.075,-.012],.054,.05)),nose=blend(.012,cap([0,.172,.076],[0,.132,.096],.0075,.0105),both(ell(.0105,.127,.087,.008,.0065,.009)))
  const bits=both(blend(.014,ell(.032,.187,.071,.026,.008,.012),ell(.036,.128,.052,.024,.026,.022))),lips=blend(.006,ell(0,.0945,.0805,.021,.0052,.0085),ell(0,.0865,.0795,.018,.0058,.009)),socket=both(ell(.0315,.166,.09,.0165,.0095,.016)),ear=both(blend(.006,ell(.079,.142,-.012,.009,.027,.018),ell(.082,.152,-.016,.007,.019,.017))),hollow=both(ell(.09,.146,-.008,.006,.014,.009))
  const f=carve(.006,carve(.01,(x,y,z)=>join(join(join(join(skull(x,y,z),bits(x,y,z),.03),nose(x,y,z),.018),lips(x,y,z),.008),ear(x,y,z),.012),socket),hollow)
  this.head.add(solid(f,[-.1,.1,-.075,.3,-.125,.125],.0062,(x,y,z,nx,ny)=>{
   const a=Math.abs(x);mix(SKIN,0xc98775,.55*near(a-.04,.026)*near(y-.128,.03)*(z>.02?1:0)+.5*near(a,.014)*near(y-.13,.016)*(z>.07?1:0)+(a>.074?.45:0)+.25*smooth(-ny));const lip=near(a,.021)*near(y-.0905,.0085)*smooth((z-.066)*90);C.lerp(D.set(0xb8685f),.85*lip)
   C.lerp(D.set(0x3a2a21),.86*near(y-.188-.05*(a-.03),.0055)*smooth((a-.01)*140)*smooth((.056-a)*110)*(z>.03?1:0))
   if(y>.2&&z<.06||z<-.04&&y>.07)C.lerp(D.set(0x4a372b),.7)
  }))
  const eye=(s,g)=>{const e=new T.Group();e.position.set(s*.0315,.1655,.0715);const ball=(r,c,x,y,z,k=1)=>{const m=new T.Mesh(new T.SphereGeometry(r,16,12),new T.MeshLambertMaterial({color:c}));m.position.set(x,y,z);m.scale.z=k;e.add(m);return m};ball(.0136,0xf3efea,0,0,0);ball(.0072,0x51606b,0,0,.0092,.62);ball(.0037,0x0c0d10,0,0,.0126,.5);const glint=new T.Mesh(new T.SphereGeometry(.0014,6,5),new T.MeshBasicMaterial({color:0xffffff}));glint.position.set(.002,.0025,.0142);e.add(glint);g.add(e);return e}
  for(const s of [-1,1]){
   this.eyes.push(eye(s,this.head));const lid=new T.Mesh(new T.SphereGeometry(.0152,16,8,0,Math.PI*2,0,Math.PI*.5),new T.MeshLambertMaterial({color:0xd09c82}));lid.position.set(s*.0315,.1655,.0712);this.head.add(lid);this.lids.push(lid)
  }
 }
 hair(){
  // Longer on top, combed forward into an uneven fringe, short round the back and sides.
  const top=ell(0,.2,-.012,.0875,.1,.104),side=ell(0,.165,-.034,.0805,.105,.084),locks=[]
  for(let i=0;i<13;i++){const u=(i-6)/6,x=u*.066,l=.199-.017*Math.abs(Math.sin(i*2.3))+.012*u*u+(u<0?-.004:0);locks.push(cap([x*.86-.006,.262-.012*u*u,.052-.03*u*u],[x+.006*Math.sin(i*1.9)+.004,l,.0905-.034*u*u],.0155,.0038))}
  for(let i=0;i<9;i++){const a=i/8*Math.PI-Math.PI/2;locks.push(cap([Math.sin(a)*.045,.268,-.02+Math.cos(a)*.03],[Math.sin(a)*.084,.238+.004*Math.sin(i*3),-.012+Math.cos(a)*.07],.02,.011))}
  const fringe=blend(.006,...locks),strand=(x,y,z)=>.0016*Math.sin(x*420+Math.sin(z*60)*2+y*60)+.0012*Math.sin(x*760+z*240)
  const f=(x,y,z)=>{const face=Math.max(-(z-.03),y-.232),low=Math.max(top(x,y,z),-(face+.0));let d=join(Math.max(low,.196-y+(z<.03?-.05:0)),Math.max(side(x,y,z),.075+Math.max(0,z+.01)*1.1-y+Math.max(0,Math.abs(x)-.07)*0,z-.045),.02);return join(d,fringe(x,y,z),.008)+strand(x,y,z)}
  this.head.add(solid(f,[-.108,.108,.05,.31,-.135,.118],.0058,(x,y,z)=>mix(0x2e211a,0x5a4232,smooth((y-.16)*8)*.55+.45*hash(Math.round(x*210),0,Math.round(z*40))*(z>0?1:.5))))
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
 gaze(x,y,shut=0){for(const e of this.eyes)e.rotation.set(-y,x,0);for(const l of this.lids)l.rotation.x=-.12+1.5*shut-y*.4}
}
// The dog, upright as if held under the front legs, with its back to the holder.
export class Dog{
 constructor(){
  this.root=new T.Group();this.head=new T.Group();this.head.position.set(0,.135,.03);this.tail=new T.Group();this.tail.position.set(0,-.2,-.05);this.legs=[];this.ears=[];this.eyes=[];this.root.add(this.head,this.tail)
  this.todo=[()=>this.body(),()=>this.skull(),()=>this.limbs(),()=>this.lead()]
 }
 // Volume plus a coat of separate tufts lying along the surface.
 furry(parent,f,box,step,paint,{count=500,long=.03,lay=V(0,-1,0),skip}={}){
  const shag=(x,y,z)=>f(x,y,z)+.0035*Math.sin(x*130+Math.sin(y*80)*2)*Math.sin(y*95+z*70)+.002*Math.sin(x*240+y*60)*Math.sin(z*210),m=solid(shag,box,step,paint);parent.add(m)
  const P=m.geometry.attributes.position,N=m.geometry.attributes.normal,p=[],n=[],c=[],a=V(0,0,0),q=V(0,0,0)
  for(let i=0;i<count;i++){
   const j=Math.floor(hash(i,3,box[0])*P.count);a.fromBufferAttribute(P,j);q.fromBufferAttribute(N,j);if(skip?.(a,q))continue
   const dir=q.clone().multiplyScalar(.55).add(lay).add(V(hash(i,1,1)-.5,hash(i,2,1)-.5,hash(i,3,1)-.5).multiplyScalar(.7)).normalize(),side=dir.clone().cross(q).normalize(),l=long*(.6+hash(i,5,5)*.8),w=l*.2,root=a.clone().addScaledVector(q,-.004);paint(a.x,a.y,a.z,q.x,q.y,q.z);const k=C.clone().multiplyScalar(.78+.5*hash(i,8,2)),tip=k.clone().multiplyScalar(1.22)
   const [A,B,E,F]=[root.clone().addScaledVector(side,w),root.clone().addScaledVector(side,-w),root.clone().addScaledVector(q,w*1.1),root.clone().addScaledVector(dir,l).addScaledVector(q,l*.12)]
   for(const t of [[A,E,F],[E,B,F],[B,A,F]])t.forEach((v,g)=>{p.push(v.x,v.y,v.z);const o=q.clone().addScaledVector(side,t===0?.4:0);n.push(o.x,o.y,o.z);const z=g===2?tip:k;c.push(z.r,z.g,z.b)})
  }
  const g=new T.BufferGeometry();for(const [k,d] of [['position',p],['normal',n],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(d,3));parent.add(new T.Mesh(g,furMat))
 }
 body(){
  const f=blend(.06,ell(0,.03,.0,.08,.105,.078),ell(0,-.11,-.005,.072,.12,.072),ell(0,.085,.035,.075,.075,.062),both(ell(.045,-.185,.01,.045,.06,.055)))
  this.furry(this.root,f,[-.13,.13,-.28,.19,-.13,.13],.0095,(x,y,z)=>{mix(0x5a3727,0x8a5c40,smooth((z-.02)*12)*smooth((y+.02)*7)*.8+.25*hash(Math.round(x*90),Math.round(y*50),Math.round(z*90)))},{count:1100,long:.045})
 }
 skull(){
  const muzzle=blend(.014,cap([0,-.014,.038],[0,-.02,.078],.0275,.0185),both(ell(.011,-.028,.068,.013,.012,.018))),f=blend(.022,ell(0,.004,0,.06,.052,.055),muzzle,both(ell(.045,-.028,-.004,.034,.04,.034)),both(ell(.021,.022,.038,.017,.012,.014)))
  this.furry(this.head,f,[-.1,.1,-.09,.08,-.08,.115],.0062,(x,y,z)=>{mix(0x5f3b29,0xa87d5c,.95*smooth((z-.045)*45)*smooth((.012-y)*70)+.4*smooth((Math.abs(x)-.035)*30)*smooth((-y)*30)+.2*hash(Math.round(x*150),Math.round(y*90),Math.round(z*150)));C.lerp(D.set(0xb98f6c),.6*near(Math.abs(x)-.021,.009)*near(y-.034,.006)*(z>.03?1:0));C.lerp(D.set(0x2a1712),.8*near(y+.0345+.1*Math.abs(x),.0028)*smooth((z-.05)*60))},{count:620,long:.026,lay:V(0,-.5,-.75),skip:(a)=>a.z>.05&&Math.abs(a.x)<.032})
  for(const s of [-1,1]){
   const e=new T.Group();e.position.set(s*.04,.036,-.008);e.rotation.set(-.06,s*.22,-s*.42);const ear=(x,y,z)=>{const k=clamp(y/.092,0,1),w=.036*(1-k)**.72+.004;return Math.max(Math.hypot(x/w,(z+.004)/(.0125*(1-k*.6)))-1,-y/.03-1,y/.092-1)*.012}
   this.furry(e,ear,[-.046,.046,-.02,.1,-.026,.022],.0052,(x,y,z,nx,ny,nz)=>mix(0x5b3826,0xc08e78,nz>.45&&Math.abs(x)<.022*(1-y/.1)?.85:.12),{count:150,long:.024,lay:V(s*.35,.5,0),skip:(a,q)=>q.z>.5&&Math.abs(a.x)<.016});this.head.add(e);this.ears.push(e)
   const dark=new T.Mesh(new T.SphereGeometry(.0112,14,10),new T.MeshLambertMaterial({color:0x1a0f0b}));dark.position.set(s*.0235,.0125,.0475);const glow=new T.Mesh(new T.SphereGeometry(.0092,14,10),new T.MeshBasicMaterial({color:0xffe2b8,fog:false}));glow.position.set(s*.0238,.0128,.0512);this.head.add(dark,glow);this.eyes.push(glow)
  }
  const nose=new T.Mesh(new T.SphereGeometry(.0105,14,10),new T.MeshLambertMaterial({color:0x4a2a22}));nose.scale.set(1.15,.85,.8);nose.position.set(0,-.0075,.096);const tongue=new T.Mesh(new T.SphereGeometry(.0085,10,8),new T.MeshLambertMaterial({color:0xd97f86}));tongue.scale.set(1,.5,1.5);tongue.position.set(0,-.041,.076);tongue.rotation.x=.5;this.tongue=tongue;this.head.add(nose,tongue)
 }
 limbs(){
  const coat=(x,y)=>{mix(0x5f3b29,0x8a5c40,.35*hash(Math.round(x*120),Math.round(y*60),2));C.lerp(D.set(0xe9dfcf),smooth((-.088-y)*60))}
  for(const [x,y,z,l,tilt] of [[-.045,.055,.055,1,-.95],[.045,.055,.055,1,-.95],[-.05,-.2,.025,.85,-.5],[.05,-.2,.025,.85,-.5]]){
   const g=new T.Group();g.position.set(x,y,z);g.rotation.x=tilt;g.scale.setScalar(l);g.userData.tilt=tilt;this.furry(g,blend(.015,cap([0,0,0],[0,-.09,0],.027,.0155),ell(0,-.108,.007,.019,.014,.024)),[-.04,.04,-.13,.04,-.04,.045],.0072,coat,{count:130,long:.022,skip:a=>a.y<-.095});this.root.add(g);this.legs.push(g)
  }
  const tail=blend(.03,cap([0,0,0],[.0,-.055,-.045],.022,.034),cap([0,-.055,-.045],[.01,-.12,-.03],.036,.014));this.furry(this.tail,tail,[-.06,.07,-.16,.04,-.11,.03],.0085,(x,y)=>mix(0x56331f,0x9a6a4a,smooth((-y-.05)*12)*.7),{count:420,long:.055})
 }
 lead(){
  const green=new T.MeshLambertMaterial({color:0x2fa06c}),collar=new T.Mesh(new T.TorusGeometry(.069,.0085,8,28),green);collar.rotation.x=1.35;collar.position.set(0,.088,.015);this.root.add(collar)
  const curve=new T.CatmullRomCurve3([V(-.066,.082,.03),V(-.13,.055,.06),V(-.24,.045,.05),V(-.4,.01,.0),V(-.6,-.12,-.06),V(-.78,-.42,-.1)]),g=new T.TubeGeometry(curve,48,.0085,6),m=new T.Mesh(g,green);m.scale.set(1,1,1);this.leash=m;this.root.add(m)
 }
}
const furMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
furMat.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')}
