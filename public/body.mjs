// Player models: a Raider in a checked shirt, khaki vest and knitted three-hole balaclava, and a Warden in black kit
// with a gas mask and helmet. tools/body makes the files, and a skeleton bends one skinned mesh per player.
// Model space is metres with the feet at 0, facing -z. Side -1 is left, 1 is right.
import {T,V,as,shape,batch,clamp} from './kit.mjs'
import {GUNS} from './weapons.mjs'
import {distant,display,modelOf,wear,dress,transfer,prop} from './guns.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k
const HIPS=0,CHEST=1,HEAD=2,ARM=s=>s<0?3:5,FORE=s=>s<0?4:6,THIGH=s=>s<0?7:10,FOOT=s=>s<0?9:12,PALM=s=>s<0?13:14
// Helpers that follow the others: the waist, the neck, collarbones, the top of the arm, the end of the forearm, toes.
const SPINE=15,NECK=16,COLLAR=s=>s<0?17:18,UPPER=s=>s<0?19:20,LOWER=s=>s<0?21:22,TOE=s=>s<0?23:24
// Joints of the resting pose the models are built in.
const J={hips:[0,.873,0],chest:[0,1.09,.006],head:[0,1.547,-.008],spine:[0,.99,.002],neck:[0,1.483,.012],collar:[.071,1.423,.023],shoulder:[.205,1.392,.025],elbow:[.406,1.199,.019],wrist:[.573,1.019,-.079],hip:[.086,.873,0],knee:[.107,.485,-.016],ankle:[.114,.099,.014],toe:[.137,.03,-.085]}
// Broader shoulders than the people the models came from. The mesh is widened to match in fill.
const BROAD=.017;for(const k of ['shoulder','elbow','wrist'])J[k][0]+=BROAD
const at=(k,s=1)=>V(J[k][0]*s,J[k][1],J[k][2])
const TEAM=['raider','warden'],node=typeof process!=='undefined'&&!!process.versions?.node
async function read(name){
 const b=node?new Uint8Array(await (await import('node:fs/promises')).readFile(new URL(name,import.meta.url))).buffer:await (await fetch(name)).arrayBuffer()
 const n=new DataView(b).getUint32(0,true),list=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)))
 return list.map(e=>{
  const get=(A,k,c)=>new A(b,4+n+e[k],c),p=new Float32Array(e.verts*3),u=new Float32Array(e.verts*2),P=get(Uint16Array,'p',e.verts*3),U=get(Uint16Array,'u',e.verts*2)
  for(let i=0;i<p.length;i++)p[i]=e.min[i%3]+P[i]/65535*e.size[i%3]
  for(let i=0;i<u.length;i++)u[i]=U[i]/65535
  return {p,u,n:Float32Array.from(get(Int16Array,'n',e.verts*3),v=>v/32767),a:Float32Array.from(get(Uint8Array,'a',e.verts),v=>v/255),b:get(Uint8Array,'b',e.verts*4),w:get(Uint8Array,'w',e.verts*4),i:get(Uint16Array,'i',e.tris*3)}
 })
}
const shaped=d=>{const g=new T.BufferGeometry();for(const [k,a,n] of [['position',d.p,3],['normal',d.n,3],['uv',d.u,2],['shade',d.a,1]])g.setAttribute(k,new T.BufferAttribute(a,n));g.setAttribute('skinIndex',new T.BufferAttribute(d.b,4));g.setAttribute('skinWeight',new T.BufferAttribute(d.w,4,true));g.setIndex(new T.BufferAttribute(d.i,1));return g}
// Splits every triangle in four and rounds the outline to match the shading, for close up. Points that share a place
// move together, and hard corners stay where they are, so nothing tears open.
function rounded(d){
 const n=d.p.length/3,home=new Uint32Array(n),seen=new Map(),N=[],hard=[]
 for(let i=0;i<n;i++){
  const k=Math.round(d.p[i*3]*2e4)+','+Math.round(d.p[i*3+1]*2e4)+','+Math.round(d.p[i*3+2]*2e4),v=[d.n[i*3],d.n[i*3+1],d.n[i*3+2]];let h=seen.get(k)
  if(h===undefined){h=N.length;seen.set(k,h);N.push(v);hard.push(false)}else{const m=N[h],l=Math.sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);if((m[0]*v[0]+m[1]*v[1]+m[2]*v[2])/l<.75)hard[h]=true;for(let c=0;c<3;c++)m[c]+=v[c]}
  home[i]=h
 }
 N.forEach((m,i)=>{const l=hard[i]?1e9:Math.sqrt(m[0]*m[0]+m[1]*m[1]+m[2]*m[2]);for(let c=0;c<3;c++)m[c]/=l})
 const mids=new Map(),pairs=[],index=new Uint32Array(d.i.length*4);let at=0
 const mid=(a,b)=>{const k=a<b?a*65536+b:b*65536+a;let m=mids.get(k);if(m===undefined){m=n+pairs.length;mids.set(k,m);pairs.push([a,b])}return m}
 for(let t=0;t<d.i.length;t+=3){const [a,b,c]=[d.i[t],d.i[t+1],d.i[t+2]],x=mid(a,b),y=mid(b,c),z=mid(c,a);index.set([a,x,z,x,b,y,z,y,c,x,y,z],at);at+=12}
 const all=n+pairs.length,grow=(src,c,A)=>{const o=new A(all*c);o.set(src);return o},o={p:grow(d.p,3,Float32Array),n:grow(d.n,3,Float32Array),u:grow(d.u,2,Float32Array),a:grow(d.a,1,Float32Array),b:grow(d.b,4,Uint8Array),w:grow(d.w,4,Uint8Array),i:index}
 pairs.forEach(([a,b],k)=>{
  const m=n+k,A=N[home[a]],B=N[home[b]];let wa=0,wb=0;for(let c=0;c<3;c++){const e=d.p[b*3+c]-d.p[a*3+c];wa+=e*A[c];wb-=e*B[c]}
  for(let c=0;c<3;c++){o.p[m*3+c]=(d.p[a*3+c]+d.p[b*3+c])/2-(wa*A[c]+wb*B[c])/8;o.n[m*3+c]=d.n[a*3+c]+d.n[b*3+c]}
  const l=Math.sqrt(o.n[m*3]**2+o.n[m*3+1]**2+o.n[m*3+2]**2)||1;for(let c=0;c<3;c++)o.n[m*3+c]/=l
  o.u[m*2]=(d.u[a*2]+d.u[b*2])/2;o.u[m*2+1]=(d.u[a*2+1]+d.u[b*2+1])/2;o.a[m]=(d.a[a]+d.a[b])/2
  // Up to four bones, the heaviest first.
  const sum=new Map();for(const v of [a,b])for(let j=0;j<4;j++)if(d.w[v*4+j])sum.set(d.b[v*4+j],(sum.get(d.b[v*4+j])||0)+d.w[v*4+j]);const top=[...sum].sort((x,y)=>y[1]-x[1]).slice(0,4),s=top.reduce((x,y)=>x+y[1],0);let left=255
  top.forEach(([bone,w],j)=>{const v=Math.round(w/s*255);o.b[m*4+j]=bone;o.w[m*4+j]=v;left-=v});o.w[m*4]+=left
 });return o
}
// The people underneath have thin arms for the gear they wear, so sleeves and forearms are filled out here: how much
// thicker at each point from shoulder (0) over elbow (1) to wrist (2). Hands keep their size. LEGS is the same from hip
// over knee to ankle, and boots keep theirs.
const BULK=[[0,.12],[.3,.24],[.6,.27],[.9,.17],[1.15,.27],[1.4,.29],[1.7,.18],[1.92,.06],[2,0]]
const LEGS=[[0,.05],[.3,.14],[.7,.13],[1,.08],[1.35,.17],[1.65,.11],[1.9,0]]
const bulk=(B,t)=>{for(let i=1;i<B.length;i++)if(t<=B[i][0])return mix(B[i-1][1],B[i][1],smooth((t-B[i-1][0])/(B[i][0]-B[i-1][0])));return 0}
function fill(d){
 const n=d.p.length/3,limb=[-1,1].map(s=>['shoulder','elbow','wrist'].map(k=>at(k,s))),legs=[-1,1].map(s=>['hip','knee','ankle'].map(k=>at(k,s))),neck=at('neck'),v=V(0,0,0),e=V(0,0,0),o=V(0,0,0)
 // The trunk first: wider at the shoulders and hips, deeper through the chest, and a neck that can carry the head.
 for(let i=0;i<n;i++){
  const x=d.p[i*3],y=d.p[i*3+1],z=d.p[i*3+2],wide=smooth(Math.abs(x)/.19),up=smooth((y-.98)/.3),chest=smooth((y-1.02)/.18)*(1-smooth((y-1.38)/.09))*(1-smooth((Math.abs(x)-.19)/.05)),throat=smooth((y-1.42)/.05)*(1-smooth((y-1.5)/.075))*(1-smooth((Math.abs(x)-.075)/.05))
  // Hands hang below the hips, so whatever belongs to an arm moves out in full.
  let arm=0;for(let j=0;j<4;j++){const b=d.b[i*4+j];if(b>=3&&b<=6||b===13||b===14||b>=19&&b<=22)arm+=d.w[i*4+j]/255}
  if(y<1.44||arm>.5)d.p[i*3]+=Math.sign(x)*Math.max(BROAD*wide*up,BROAD*arm)
  d.p[i*3+2]+=(z-.01)*.055*chest*(1-arm);if(throat){d.p[i*3]+=x*.13*throat;d.p[i*3+2]+=(z-neck.z)*.13*throat}
 }
 for(let i=0;i<n;i++)for(const s of [-1,1])for(const [set,line,B] of [[[ARM(s),FORE(s),UPPER(s),LOWER(s)],limb,BULK],[[THIGH(s),THIGH(s)+1],legs,LEGS]]){
  let k=0;for(let j=0;j<4;j++)if(set.includes(d.b[i*4+j]))k+=d.w[i*4+j]/255
  if(k<.02)continue
  v.set(d.p[i*3],d.p[i*3+1],d.p[i*3+2]);const [a,m,w]=line[s<0?0:1];let best=9,t=0
  for(const [j,A,B] of [[0,a,m],[1,m,w]]){e.subVectors(B,A);const u=clamp(o.subVectors(v,A).dot(e)/e.lengthSq(),0,1);o.copy(A).addScaledVector(e,u);const far=o.distanceTo(v);if(far<best){best=far;t=j+u;e.copy(o);v.w=[o.x,o.y,o.z]}}
  const g=bulk(B,t)*smooth(k)*(B===LEGS&&(v.x-v.w[0])*s<0?.5:1); // Thighs grow outwards, or they would rub.
  for(let c=0;c<3;c++)d.p[i*3+c]+=(d.p[i*3+c]-v.w[c])*g
 }
 return d
}
const files=(await Promise.all(TEAM.map(t=>read('body-'+t+'.bin')))).map(l=>l.map(fill)),shapes=[]
// Three levels of detail per team: close, middle and far.
export const bodies=team=>shapes[team]??=[shaped(rounded(files[team][0])),shaped(files[team][0]),shaped(files[team][1])]
const paints=[]
// True once a team's pictures are here. Without them a body looks like black glass, so the menu waits.
export const dressed=team=>node||paints[team]&&[paints[team].map,paints[team].normalMap].every(t=>t.image?.width>1)
function material(team){
 if(paints[team])return paints[team]
 const load=(name,colour)=>{const t=node?new T.Texture():new T.TextureLoader().load('body-'+TEAM[team]+name+'.avif');t.flipY=false;t.anisotropy=8;if(colour)t.colorSpace=T.SRGBColorSpace;return t}
 const m=paints[team]=new T.MeshStandardMaterial({map:load('',true),normalMap:load('-n'),normalScale:new T.Vector2(1,-1)})
 m.onBeforeCompile=o=>{
  o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nattribute float shade;varying float vShade;').replace('#include <begin_vertex>','#include <begin_vertex>\nvShade=shade;')
  // The normal map keeps roughness in blue. Shade is how much open sky a point sees.
  o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nvarying float vShade;')
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=texture2D(normalMap,vNormalMapUv).b;')
   .replace('#include <normal_fragment_maps>','vec3 mapN=texture2D(normalMap,vNormalMapUv).xyz*2.-1.;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=normalize(tbn*mapN);')
   .replace('#include <map_fragment>','#include <map_fragment>\n'+(team?'diffuseColor.rgb=pow(diffuseColor.rgb,vec3(.86))*1.12;':'diffuseColor.rgb*=1.04;'))
   // Cloth catches light at its edges.
   .replace('#include <aomap_fragment>','float rim=1.-saturate(dot(normal,normalize(vViewPosition)));reflectedLight.indirectDiffuse*=1.+1.1*rim*rim*rim;float open=mix(.22,1.,smoothstep(.05,.9,vShade));reflectedLight.indirectDiffuse*=open;reflectedLight.indirectSpecular*=open;reflectedLight.directDiffuse*=mix(.55,1.,open);reflectedLight.directSpecular*=open;')
 };m.customProgramCacheKey=()=>'body'+team;return m
}
const REST=[at('hips'),at('chest'),at('head'),...[-1,1].flatMap(s=>[at('shoulder',s),at('elbow',s)]),...[-1,1].flatMap(s=>[at('hip',s),at('knee',s),at('ankle',s)]),at('wrist',-1),at('wrist',1),at('spine'),at('neck'),...['collar','shoulder'].flatMap(k=>[at(k,-1),at(k,1)]),...[-1,1].map(s=>at('elbow',s).lerp(at('wrist',s),.5)),at('toe',-1),at('toe',1)]
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),ZERO=V(0,0,0),TAU=Math.PI*2,run=(a,b,s)=>at(b,s).sub(at(a,s)),L={arm:run('shoulder','elbow',1).length(),fore:run('elbow','wrist',1).length(),thigh:run('hip','knee',1).length(),shin:run('knee','ankle',1).length()}
const q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion(),q4=new T.Quaternion(),turned=(...a)=>{const q=new T.Quaternion();for(let i=0;i<a.length;i+=2)q.multiply(q1.setFromAxisAngle(a[i],a[i+1]));return q},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// The turn that points a hand (axis along the fingers, back out of its back) along dir with its back facing want.
const basis=(a,b)=>{const y=b.clone().addScaledVector(a,-b.dot(a)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,y,a.clone().cross(y)))},align=(axis,back,dir,want)=>basis(dir.clone().normalize(),want).multiply(basis(axis,back).invert())
const swing=(from,to,q)=>new T.Quaternion().setFromUnitVectors(from.clone().applyQuaternion(q).normalize(),to.clone().normalize()).multiply(q),track=(t,keys)=>{for(let i=1;i<keys.length;i++)if(t<keys[i][0])return keys[i-1][1].clone().lerp(keys[i][1],smooth((t-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return keys.at(-1)[1].clone()}
// Santa hats: red for Raiders, green for Wardens. The tip flops to one side.
const hats=[]
function hat(team){
 if(hats[team])return hats[team]
 // It has to go over a Warden's helmet, but only over wool on a Raider. Felt sags in soft folds.
 const k=team?1.17:1.03,up=team?.022:0,g=new T.Group(),curve=new T.CatmullRomCurve3([[0,1.7,-.004],[0,1.752,.002],[.006,1.806,.016],[.034,1.842,.048],[.078,1.838,.084],[.116,1.792,.11],[.126,1.742,.118]].map(([x,y,z])=>V(x,1.7+(y-1.7)*k+up,z*k))),wide=[.106,.1,.083,.06,.042,.028,.016],n=36,rows=26,p=[],uv=[],index=[]
 const line=Array.from({length:rows},(_,i)=>{const t=i/(rows-1),c=curve.getPoint(t),f=t*(wide.length-1),j=Math.min(wide.length-2,f|0);return [c.x,c.y,c.z,mix(wide[j],wide[j+1],smooth(f-j))*k]})
 line.forEach(([x,y,z,r],i)=>{const a=V(...line[Math.max(0,i-1)].slice(0,3)),b=V(...line[Math.min(line.length-1,i+1)].slice(0,3)),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),b.sub(a).normalize());for(let j=0;j<=n;j++){const t=j/n*Math.PI*2,sag=1+.045*Math.sin(t*3+i*.55)*Math.min(1,i/5)+.03*Math.sin(i*1.35)*Math.min(1,i/6),v=V(Math.cos(t)*r*sag,0,Math.sin(t)*r*1.14*sag).applyQuaternion(q);p.push(x+v.x,y+v.y,z+v.z);uv.push(0,0);if(i&&j<n){const k=i*(n+1)+j,l=k-n-1;index.push(l,k,l+1,k,k+1,l+1)}}})
 const cone=new T.BufferGeometry();cone.setAttribute('position',new T.Float32BufferAttribute(p,3));cone.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cone.setIndex(index);cone.computeVertexNormals()
 // Fleece: soft lumps all over the trim and the bobble.
 const fluff=(g,a)=>{const q=g.attributes.position,N=g.attributes.normal;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),d=a*(Math.sin(x*210+z*90)*Math.sin(y*230+1)+Math.sin(z*260+x*70+2)*.7);q.setXYZ(i,x+N.getX(i)*d,y+N.getY(i)*d,z+N.getZ(i)*d)}g.computeVertexNormals();return g}
 const rim=new T.TorusGeometry(.107*k,.0205,12,72);rim.rotateX(Math.PI/2);rim.scale(1,1.2,1.14);fluff(rim,.0016)
 as('');shape(g,cone,team?0x1f6b43:0xb3202a,0,0,0,1,1,1);shape(g,rim,0xf1f0ea,0,1.705+up,-.004,1,1,1);const end=curve.getPoint(1);shape(g,fluff(new T.SphereGeometry(.03,26,18),.0018),0xf1f0ea,end.x,end.y-.012,end.z,1,1,1)
 return hats[team]=batch(g)
}
// How far the eyes drop to the magazine during a reload: down as it leaves, up between, and down again as the new one goes in.
const bump3=t=>smooth(t/.12)*(1-smooth((t-.24)/.1))+smooth((t-.44)/.1)*(1-smooth((t-.66)/.16))
export class Body{
 // fine is for close-ups in the menu: the full weapon and hands instead of the light ones.
 constructor(scene,team,blob,fine=false){
  this.team=team;this.fine=fine;this.root=new T.Group();scene.add(this.root)
  const near=bodies(team)[1];this.bones=REST.map(p=>{const b=new T.Bone();b.position.copy(p);return b})
  const mesh=this.mesh=new T.SkinnedMesh(near,material(team));mesh.boundingSphere=new T.Sphere(V(0,.9,0),1.6);for(const b of this.bones)mesh.add(b)
  this.root.add(mesh);this.root.updateMatrixWorld(true);mesh.bind(new T.Skeleton(this.bones,REST.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))),new T.Matrix4());mesh.bindMode='attached'
  this.weapon=new T.Group();this.root.add(this.weapon);this.guns={};this.held='';this.step=0;this.crouch=0;this.busy=0;this.move=V(0,0,0);this.pull=0;this.hurl=9;this.swing=9;this.air=0;this.pace=this.dt=this.gait=0;this.heading=V(0,0,-1);this.carried=false;this.reached={left:V(0,0,0),turn:new T.Quaternion(),slip:V(0,0,0),twist:new T.Quaternion(),t:9};this.lead=1;this.span=.34;this.poles={}
  this.lag=0;this.shuffle=0;this.push=V(0,0,0);this.sway=this.tip=0;this.land=9;this.drawn=9;this.kick=0;this.flinch=0;this.dead=0;this.feet=[V(-.13,.095,-.1),V(.13,.095,.1)]
  if(blob){const s=new T.Mesh(new T.PlaneGeometry(1.3,1.3),blob);s.rotation.x=-Math.PI/2;s.position.y=.025;this.root.add(s)}
 }
 // Puts a Santa hat on, or takes it off.
 festive(on){
  if(on&&!this.hat){const h=hat(this.team);this.hat=new T.Mesh(h.geometry,h.material);this.hat.castShadow=true;const r=REST[HEAD];this.hat.position.set(-r.x,-r.y,-r.z);this.bones[HEAD].add(this.hat)}
  if(this.hat)this.hat.visible=on
 }
 take(q){
  const key=q.gun+modelOf(q.skin);if(this.held===key)return
  for(const g of Object.values(this.guns)){g.root.removeFromParent();g.hand.removeFromParent()}
  const g=this.gun=this.guns[key]??=(this.fine?display:distant)(q.gun,modelOf(q.skin));this.held=key;this.weapon.add(g.root,g.hand);this.busy=0;this.drawn=0
  const {meta,back}=g.info,gun=GUNS[q.gun],long=gun.slot===1
  this.kind=long?'long':['knife','nade','empty'].includes(meta.kind)?meta.kind:'pistol'
  // Stocks sit in the shoulder. Short weapons are held out, so the elbow always has room to bend.
  this.at=long?V(.108,.078,Math.min(-.012-back,-.275+meta.grip[0]/100)):this.kind==='pistol'?V(meta.twin?.1:.03,.08,-.47):this.kind==='knife'?V(.17,-.3,-.3):V(.19,-.14,-.3)
 }
 // Two-part limb from a to b, bending towards pole. Returns the middle joint.
 reach(a,b,l1,l2,pole){
  const d=b.clone().sub(a),n=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.002);d.normalize()
  const x=(l1*l1-l2*l2+n*n)/(2*n),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
  return [a.clone().addScaledVector(d,x).addScaledVector(p,h),a.clone().addScaledVector(d,n)]
 }
 // Elbows swing round the arm at a human pace, even when the easiest place for them jumps to the other side.
 swivel(s,a,b,pole){
  const d=b.clone().sub(a).normalize(),flat=v=>v.addScaledVector(d,-v.dot(d)).normalize(),to=flat(pole.clone()),old=this.poles[s]
  if(!old||!this.dt){this.poles[s]=to.clone();return to}
  const from=flat(old.clone()),turn=Math.atan2(from.clone().cross(to).dot(d),from.dot(to));this.poles[s]=from.applyAxisAngle(d,clamp(turn*(1-Math.exp(-22*this.dt)),-11*this.dt,11*this.dt));return this.poles[s].clone()
 }
 limb(i,a,m,b,rest1,rest2,q){
  const A=this.bones[i],B=this.bones[i+1],old=A.quaternion.clone(),u=m.clone().sub(a),v=b.clone().sub(m),arm=i<7,s=i===3||i===7?-1:1
  A.position.copy(a);A.quaternion.copy(swing(rest1,u,q))
  // Elbows and knees are hinges, so the limb also turns until its crease faces the bend.
  const l=b.clone().sub(a).normalize(),p=u.clone().addScaledVector(l,-u.dot(l)),k=smooth(p.length()/(arm?.11:.05)),plain=A.quaternion.clone()
  if(k>0)A.quaternion.slerp(align(rest1.clone().normalize(),arm?V(s*.25,0,1):V(0,0,-1),u,p),k)
  // Arms roll about themselves only so fast.
  if(arm&&this.dt){const to=q4.copy(A.quaternion),dir=u.clone().normalize();A.quaternion.copy(old).premultiply(q3.setFromUnitVectors(rest1.clone().normalize().applyQuaternion(old),dir)).rotateTowards(to,14*this.dt)}
  B.position.copy(m);B.quaternion.copy(swing(rest2,v,A.quaternion))
  if(!arm)return
  const C=this.bones[COLLAR(s)],U=this.bones[UPPER(s)];C.position.copy(this.place(at('collar',s)));C.quaternion.copy(swing(run('collar','shoulder',s),a.clone().sub(C.position),q))
  U.position.copy(a);const last=q3.copy(U.quaternion);U.quaternion.copy(plain).slerp(A.quaternion,.45).slerp(C.quaternion,.12);if(this.dt){const to=q4.copy(U.quaternion);U.quaternion.copy(last).rotateTowards(to,16*this.dt)}
 }
 // Lets a shoulder follow its arm a little, as collarbones do.
 yoke(s,S,to,q){return S.addScaledVector(to.clone().sub(S).normalize().sub(run('shoulder','elbow',s).normalize().applyQuaternion(q)),.026)}
 // Turns the wrist to follow the hand, so the sleeve bends instead of breaking away from the arm. The forearm rolls with it.
 wrist(s,at,axis,back){
  const B=this.bones[PALM(s)],F=this.bones[FORE(s)],D=this.bones[LOWER(s)],rest=run('elbow','wrist',s),flat=V(s*.72,.69,0),dir=at.clone().sub(F.position)
  B.position.copy(at);B.quaternion.copy(align(rest.clone().normalize(),flat,axis,back));D.position.copy(F.position).lerp(at,.5);const old=q3.copy(D.quaternion);D.quaternion.copy(F.quaternion).slerp(align(rest.clone().normalize(),flat,dir,back),.6);if(this.dt){const to=q4.copy(D.quaternion);D.quaternion.copy(old).rotateTowards(to,16*this.dt)}
 }
 // Puts an empty hand at the end of an arm, in line with it.
 rest(s,elbow,at,want,k=1){
  const {info}=this.gun,w=this.weapon,left=s<0,axis=left?info.leftAxis:info.rightAxis,q=align(axis,left?info.leftBack:info.rightBack,at.clone().sub(elbow),want)
  if(left){const h=this.gun.hand,i=q2.copy(w.quaternion).invert();h.quaternion.slerp(q.premultiply(i),k);h.position.copy(at).sub(w.position).applyQuaternion(i).sub(info.leftWrist.clone().applyQuaternion(h.quaternion))}
  else{w.quaternion.slerp(q,k);w.position.copy(at).sub(info.rightWrist.clone().applyQuaternion(w.quaternion))}
 }
 // Sets the spine and returns a function that carries points of the resting torso along with it.
 trunk(hip,qh,qc,ql){
  const B=this.bones,rest=REST[HIPS],spine=at('chest').sub(rest).applyQuaternion(qh).add(hip),place=p=>p.clone().sub(REST[CHEST]).applyQuaternion(qc).add(spine)
  B[HIPS].position.copy(hip);B[HIPS].quaternion.copy(qh);B[CHEST].position.copy(spine);B[CHEST].quaternion.copy(qc);B[SPINE].quaternion.copy(qh).slerp(qc,.5);B[SPINE].position.copy(REST[SPINE]).sub(rest).applyQuaternion(qh).add(hip);this.place=place;this.nod(ql);return place
 }
 // Points the head, with the neck halfway.
 nod(q){const B=this.bones,N=B[NECK],H=B[HEAD];N.position.copy(this.place(REST[NECK]));N.quaternion.copy(B[CHEST].quaternion).slerp(q,.45);H.position.copy(REST[HEAD]).sub(REST[NECK]).applyQuaternion(N.quaternion).add(N.position);H.quaternion.copy(q)}
 leg(s,a,foot,pole,qh,qf,curl=0){
  const [K,F]=this.reach(a,foot,L.thigh,L.shin,pole);this.limb(THIGH(s),a,K,F,run('hip','knee',s),run('knee','ankle',s),qh);const toe=this.bones[FOOT(s)];toe.position.copy(F);toe.quaternion.copy(qf);const t=this.bones[TOE(s)];t.position.copy(REST[TOE(s)]).sub(REST[FOOT(s)]).applyQuaternion(qf).add(F);t.quaternion.copy(qf).multiply(q1.setFromAxisAngle(X,curl))
 }
 // Bent over the charge: the weapon hangs low in one hand while the other keys in the code or works at the wires.
 labour(k,clock,plant,aim){
  const tap=plant?Math.max(0,Math.sin(clock*13)):.5+.5*Math.sin(clock*5.2),sway=Math.sin(clock*2.1)
  return {look:[-.1*k+.04*sway*k,mix(aim*.8,plant?-.62:-.8,k),0],spot:V(.13,-.42,.17).multiplyScalar(k),tilt:new T.Euler(-.95*k,-.3*k,-.2*k),hand:V(-.075+.012*sway,(plant?1.13:.98)-.018*tap,-.42-.02*tap),palm:V(-.35,.92,.15),off:k,turn:.32*k,bow:-.2*k,tip:0,shrug:0,shift:.01*sway*k}
 }
 sight(q,range){this.take(q);wear(this.gun,q.skin);if(this.gun.dress!==(q.gloves||'')){this.gun.dress=q.gloves||'';dress(this.gun.right,q.gloves);dress(this.gun.palm||this.gun.hand,q.gloves)}this.mesh.geometry=bodies(this.team)[range>14?2:range>4.5?1:0]}
 pose(q,dt,clock,fresh,range){
  this.sight(q,range)
  const ease=(k,to,rate)=>this[k]+=(to-this[k])*(fresh?1:1-Math.exp(-rate*dt)),root=this.root,kind=this.kind,long=kind==='long',bare=kind==='empty',info=this.gun.info,{meta,rightWrist,leftWrist,rightAxis,leftAxis,mag,feed,gripWrist}=info
  this.toil=fresh?+(q.use>0):clamp((this.toil||0)+(q.use>0?3:-3)*dt,0,1)
  if(q.use>0)this.job=q.team
  this.dt=fresh?0:dt
  const show=q.idle||(this.toil?this.labour(smooth(this.toil),clock+(q.id||0),!this.job,clamp(q.pitch,-1.3,1.3)):null)
  // Movement, seen from the player's own facing.
  const to=V(q.x,q.y,q.z),old=root.position.clone(),jump=fresh||to.distanceTo(old)>2;root.position.copy(to)
  const spun=fresh?0:wrap(q.yaw+root.rotation.y);root.rotation.y=-q.yaw
  if(fresh){this.lag=this.sway=this.tip=0;this.push.set(0,0,0);this.nose=q.pitch;this.dead=0;this.move.set(0,0,0);this.hp=q.hp;this.drawn=9;this.flinch=this.kick=0;this.land=9}
  const going=jump?V(0,0,0):root.position.clone().sub(old).divideScalar(Math.max(dt,.004)).setY(0).applyAxisAngle(Y,q.yaw),was=this.move.clone();this.move.lerp(going,1-Math.exp(-12*dt))
  // Weight follows late: the body leans into a start, rocks back on a stop, and trails behind a quick turn.
  const soft=k=>1-Math.exp(-k*dt);if(dt>0&&!jump)this.push.lerp(this.move.clone().sub(was).divideScalar(Math.max(dt,.008)).clampLength(0,26),soft(9))
  this.sway+=(clamp(spun/Math.max(dt,.008),-7,7)-this.sway)*soft(11);this.tip+=(clamp((q.pitch-(this.nose??q.pitch))/Math.max(dt,.008),-5,5)-this.tip)*soft(11);this.nose=q.pitch
  const speed=Math.min(8.6,this.move.length()),dir=speed>.35?this.heading.copy(this.move).normalize().clone():this.heading.clone(),on=smooth(speed/1.1)
  if(this.air>.5&&q.ground)this.land=0
  ease('crouch',q.sit??(q.duck?1:0),q.sit===undefined?14:40);ease('busy',q.reload?1:0,10);ease('air',q.ground?0:1,q.ground?20:12);this.land+=dt;this.drawn+=dt
  this.pull=q.pin?this.pull+dt:0;this.hurl+=dt;this.swing+=dt;this.kick*=Math.exp(-15*dt);if(q.hp<this.hp)this.flinch=1;this.hp=q.hp;this.flinch*=Math.exp(-7*dt)
  const c=this.crouch,air=this.air,fast=clamp((speed-2.6)/4,0,1)*(1-c),aim=clamp(q.pitch,-1.3,1.3),breath=Math.sin(clock*1.75+(q.id||0)*1.7),still=(1-on)*(1-air),drift=clock+(q.id||0)*5.3,rock=(Math.sin(drift*.47)+.45*Math.sin(drift*1.13+1))/1.45
  // Steps: a foot stays put while the body passes over it, then swings to the front.
  // Running takes long steps with a moment off the ground, walking always keeps a foot down.
  const moving=jump?0:Math.min(8.6,going.length()),haste=Math.max(speed,moving)
  const pace=this.pace+=((clamp((haste-2.3)/2.2,0,1)*(1-c)*(1-Math.abs(Math.sin(Math.atan2(dir.x,-dir.z)))*.2))-this.pace)*(fresh?1:moving<.1&&this.gait>.02?0:1-Math.exp((haste>speed?-18:-5)*dt)),span=this.span+=(Math.min(.94,.34+haste*.115)*(1-.3*c)*(1-.14*Math.abs(dir.x))-this.span)*(fresh?1:moving<.1&&this.gait>.02?0:1-Math.exp((haste>speed?-20:-5)*dt)),plant=Math.max(.24,Math.min(mix(.62,.3,pace),2.3*span/Math.max(haste,.1)));if(moving>.1){
   // The foot on the ground stays exactly where it is, even while the length of the steps changes.
   const f=[0,.5].map(o=>(this.step+o)%1),n=f[0]<f[1]?0:1,L0=this.tread?.[0],u=this.tread&&f[n]<this.tread[1]?.42-(L0*(.42-f[n]/this.tread[1])-moving*dt)/span:2
   this.step=u>=0&&u<1?(u*plant-n*.5+1)%1:(this.step+moving*plant/span*dt)%1
  }
  this.tread=[span,plant]
  // Feet settle one after the other when a run ends, the one in the air first.
  this.rising=on>=this.gait;this.gait=fresh?on:this.rising?Math.min(on,this.gait+8*dt):Math.max(on,this.gait-4.6*dt);if(this.gait>.98)this.lead=this.step<plant*.5+.25?1:-1
  // Hips turn towards travel, and backpedal instead of spinning round. Standing still, the feet stay
  // planted while you look around, then shuffle to catch up.
  let way=Math.atan2(dir.x,-dir.z);const back=Math.abs(way)>1.85;if(back)way=wrap(way+Math.PI)
  this.lag=wrap(this.lag-spun);if(speed>.35){this.lag+=(way*.5-this.lag)*(1-Math.exp(-10*dt));this.shuffle=0}
  else{if(Math.abs(this.lag)>.75)this.shuffle=1;if(this.shuffle){this.lag*=Math.exp(-7*dt);this.shuffle=Math.abs(this.lag)>.07?this.shuffle+dt*9:0}}
  this.lag=clamp(this.lag,-1.15,1.15)
  const beat=TAU*this.step,dip=this.land<.42?Math.sin(this.land/.42*Math.PI)*(1-this.land)*.13:0,bob=mix(.013,-.034,pace)*Math.cos(2*beat-TAU*plant)*on*(1-c*.6)
  // Hips and spine. A long weapon turns the body side-on so both arms reach it.
  const ready=bare?0:1,turn=long?-.56:kind==='pistol'?-.3:bare?.05*rock*still:-.34,lean=mix((bare?.035:long?.255:.21)+.15*fast*(back?-.2:1),.5,c)-clamp(this.push.z*.011,-.16,.16)-aim*(bare?.12:.3)*(1-this.toil)+dip*1.2-.1*this.flinch-.05*this.kick
  const hip=V((bare?.026:.018)*rock*still*(1-c*.6),mix(bare?.852:.806,.42,c)-.02*fast+bob+.03*air-dip-.012*Math.abs(this.lag)-.006*Math.abs(rock)*still,mix(.02,.15,c)+Math.max(0,lean)*(bare?.09:.2));if(show)hip.x+=show.shift
  const qh=turned(Y,turn*.35-this.lag*.8+(.13+.07*pace)*Math.cos(beat+Math.PI)*on*(back?-1:1)*(1-c*.6),Z,.055*Math.sin(beat-TAU*plant*.5)*on*(1-c)+(bare?.045:.028)*rock*still*(1-c),X,-lean*(bare?.35:.5))
  const qc=turned(Y,turn-(bare?.14:long?.045:.06)*Math.cos(beat+Math.PI)*on*(1+.35*pace)-this.lag*.12+this.sway*.012,Z,-this.move.x*.013-clamp(this.push.x*.008,-.12,.12)-.05*this.flinch-(bare?.03:.022)*rock*still+(long?.035:0),X,-lean-.006*breath,...(show?[Y,show.turn,X,show.bow,Z,show.tip]:[]))
  const place=this.trunk(hip,qh,qc,turned(Y,long?-.05:0,X,aim*.8-(long?.15:kind==='pistol'?.09:0)*(1-this.busy)-.14*this.flinch-.3*dip-.2*this.busy*(q.reload?bump3(1-q.reload/GUNS[q.gun].reload):0),Z,long?-.2*(1-this.busy*.6):0));if(show)this.nod(turned(Y,show.look[0],X,show.look[1],Z,show.look[2]))
  // Weapon, held relative to the shoulders and always pointing where the player looks.
  const w=this.weapon,hand=this.gun.hand,rise=V(0,.0045*breath+(show?.shrug||0),0),SL=place(at('shoulder',-1)).add(rise),SR=place(at('shoulder',1)).add(rise);let left,right
  hand.position.set(0,0,0);hand.quaternion.identity()
  if(bare){
   // Arms hang and swing against the legs, bending as the pace picks up.
   const arms=[-1,1].map(s=>{const f=Math.cos(beat+(s>0?0:Math.PI))*on*(back?-.6:1);return V(s*(.095+.02*fast),-.485+.15*fast+.05*c+.05*Math.max(0,f)*(1+fast),-.05-.14*fast-f*(.1+.15*fast)-.12*c).applyAxisAngle(Y,-this.lag*.3).add(s<0?SL:SR)})
   right=arms[1];left=arms[0];if(this.toil){left.lerp(place(show.hand.clone()),show.off);right.lerp(place(show.hand.clone().add(V(.15,-.01,.02))),show.off)}
  }else{
   const qa=turned(X,aim*(1-this.toil)),spot=this.at.clone(),tilt=new T.Quaternion(),t=q.reload?1-q.reload/GUNS[q.gun].reload:0,b=this.busy
   if(show)spot.add(show.spot);spot.y+=.0055*breath+.004*rock*still+bob*.45-dip*.3-(long?.03:.02)*fast+.011*Math.cos(2*beat)*fast;spot.x+=(.007+.013*fast)*Math.sin(beat)*on-.004*this.sway;spot.z+=.035*this.kick
   tilt.setFromEuler(new T.Euler(.32*b+.05*this.kick,.22*b,-.42*b));if(kind!=='knife')tilt.multiply(q1.setFromEuler(new T.Euler(-.05*fast+.012*Math.cos(2*beat)*on-.012*this.tip+.004*breath,.015*Math.sin(beat)*on-.013*this.sway,.035*Math.sin(beat)*on+.05*fast+.022*this.sway+.006*rock*still)));spot.add(V(-.02,-.05,.02).multiplyScalar(b))
   // A weapon just taken out comes up from the hip.
   const low=1-smooth(this.drawn/.32);if(low){spot.add(V(.02,-.2,.07).multiplyScalar(low));tilt.multiply(q1.setFromAxisAngle(X,-.6*low))}
   if(kind==='knife'){const s=this.swing<.4?Math.sin(this.swing/.4*Math.PI):0;spot.add(V(-.16*s,.12*s,-.16*s));tilt.setFromEuler(new T.Euler(-.42-.5*s,.12+.3*s,.12+.9*s))}
   if(kind==='nade'){
    // Pull the pin at the chest, wind up beside the head, then follow through.
    const up=smooth((this.pull-.2)/.25),go=this.hurl<.5?this.hurl/.5:1
    if(go<1)spot.copy(track(go,q.low?[[0,V(.24,-.34,-.1)],[.35,V(.16,-.1,-.5)],[1,this.at]]:[[0,V(.24,.2,.02)],[.3,V(.1,.1,-.5)],[.6,V(-.02,-.25,-.36)],[1,this.at]]))
    else if(this.pull)spot.lerp(q.low?V(.24,-.34,-.1):V(.24,.2,.02),up).add(V(-.1,0,.02).multiplyScalar(smooth(this.pull/.14)*(1-up)))
    tilt.setFromEuler(new T.Euler(q.low?-.4*up:.5*up,0,.1));this.gun.root.children[0].visible=q.bag?.[5]?.ammo!==0
   }
   if(show)tilt.premultiply(q1.setFromEuler(show.tilt))
   w.position.copy(place(V(0,1.43,0))).add(spot.applyQuaternion(qa))
   // Looking down brings the stock into the vest, so the weapon moves out to clear it.
   if(long){const down=Math.max(0,-aim);w.position.add(V(.01,.04*down,-.02-.2*down))}
   w.quaternion.copy(qa).multiply(tilt)
   // Hands go where the weapon's own hands are. The left one also works the magazine.
   const world=p=>p.clone().applyQuaternion(w.quaternion).add(w.position);right=world(rightWrist)
   const move=feed&&t>0?transfer(feed,t,GUNS[q.gun].reload):null
   this.gun.load?.(move)
   const carrying=move&&!meta.twin&&move.k>.5,shells=kind==='long'&&meta.shell&&!move
   if(meta.twin)hand.position.x=-.2
   else if(!meta.hold){
    // The empty hand is held up in front, palm in. It pulls a grenade's pin, then points where the throw goes.
    const pin=kind==='nade'&&this.pull?smooth(this.pull/.12)*(1-smooth((this.pull-.2)/.3)):0,wind=kind==='nade'&&this.pull?smooth((this.pull-.3)/.3):0
    left=place(V(0,1.43,0)).add(V(kind==='nade'?-.1:-.09,-.21+.12*wind,-.33-.1*wind).add(rise)).lerp(world(leftWrist.clone().add(V(0,.05,0))),pin)
   }else if(move){
    hand.position.copy(move.hand)
    if(carrying)hand.quaternion.copy(move.rotation)
    else hand.position.sub(feed.home)
   }else if(b>.01&&t>0){
    const m=mag?V((mag[2]||0)/100-.02,mag[1]/100+.02,-mag[0]/100):V(-.02,-.1,-.05),h=V(meta.hold[2]==='wrap'?-.02:0,meta.hold[1]/100,-meta.hold[0]/100),belt=V(-.14,-.34,.02)
    // One shell after another, from the vest just below.
    if(shells){const port=V(-.02,meta.shell[1]/100-.03,-meta.shell[0]/100).sub(h),low=port.clone().add(V(-.05,-.17,.07));hand.position.copy(track(t,[[0,low],[.5,port],[.68,port],[1,low]]))}
    else hand.position.copy(track(t,[[0,ZERO],[.15,m.clone().sub(h)],[.22,m.clone().sub(h).add(V(-.02,-.09,0))],[.38,belt],[.46,belt],[.6,m.clone().sub(h)],[.78,ZERO]]))
   }
   if(meta.hold||meta.twin)left=world((carrying?gripWrist.clone().applyQuaternion(hand.quaternion):leftWrist.clone()).add(hand.position))
   // Letting go of the weapon for the magazine, or coming back, is one movement of the same hand.
   if(meta.hold){
    const r=this.reached,i=q2.copy(w.quaternion).invert();if(!fresh&&!!(carrying||shells&&t>0)!==this.carried){r.t=0;r.slip.copy(r.left).sub(left);r.twist.copy(r.turn).multiply(hand.quaternion.clone().invert())}
    this.carried=!!(carrying||shells&&t>0);r.t+=dt;const k=1-smooth(r.t/.16)
    if(k>0){left.addScaledVector(r.slip,k);hand.quaternion.premultiply(new T.Quaternion().slerp(r.twist,k));hand.position.copy(left).sub(w.position).applyQuaternion(i).sub((carrying?gripWrist:leftWrist).clone().applyQuaternion(hand.quaternion))}
    r.left.copy(left);r.turn.copy(hand.quaternion)
   }
   // Slide a far support hand back along the weapon if the arm would come up short.
   const span=SL.distanceTo.bind(SL),full=L.arm+L.fore
   // A weapon that would be out of reach comes closer. Its grip can't move along it as a handguard's can.
   {const pull=(S,to)=>{const d=S.distanceTo(to)-full+.008;if(d>0){const m=S.clone().sub(to).setLength(Math.min(d,.16));w.position.add(m);left.add(m);right.add(m)}};pull(SR,right);if(meta.hold&&meta.hold[2]!=='cup'&&!carrying&&!(show?.off>0))pull(SL,left)}
   for(let i=0;(meta.twin||meta.hold?.[2]==='cup')&&!carrying&&i<14&&span(left)>(long&&i<9?full*.89:full-.006);i++){hand.position.z+=.012;left=world(leftWrist.clone().add(hand.position))}
   // On the menu the free hand can let go to do something else.
   if(show?.off>0){const k=show.off;left.lerp(place(show.hand.clone()),k).add(V(-.05,-.05,-.05).multiplyScalar(Math.sin(k*Math.PI)))}
  }
  this.gun.relax?.(show&&meta.hold?show.off:0)
  for(const [s,S,W,i] of [[-1,SL,left,ARM(-1)],[1,SR,right,ARM(1)]]){
   this.yoke(s,S,W,qc)
   // Elbows swing to where the wrist stays straight, as long as that is somewhere an elbow can go.
   const free=bare||s<0&&!meta.hold&&!meta.twin,off=s<0?show?.off||0:0,axis=()=>s>0?rightAxis.clone().applyQuaternion(w.quaternion):leftAxis.clone().applyQuaternion(hand.quaternion).applyQuaternion(w.quaternion)
   const pole=bare?V(s*.35,-.25,1):s<0?V(-.4,-.95,.12):V(kind==='nade'&&this.pull>.3&&!q.low?.9:.46,-.9,.26);if(!free)pole.addScaledVector(axis(),-1.5*(1-off))
   const [E,H]=this.reach(S,W,L.arm,L.fore,this.swivel(s,S,W,pole));this.limb(i,S,E,H,run('shoulder','elbow',s),run('elbow','wrist',s),qc)
   if(free)this.rest(s,E,H,bare?V(s,.05,-.3):off?V(-.7,.35,-.6).lerp(show.palm,off):V(-.7,.35,-.6));else if(off)this.rest(s,E,H,show.palm,off)
   this.wrist(s,H,axis(),s>0?info.rightBack.clone().applyQuaternion(w.quaternion):info.leftBack.clone().applyQuaternion(hand.quaternion).applyQuaternion(w.quaternion))
  }
  // The charge itself, in front of whoever is planting it.
  if(this.toil>.35&&!this.job){if(!this.box){this.box=prop('charge',true);this.root.add(this.box)}this.box.visible=true;this.box.position.copy(left).add(V(.075,-.075,-.1));this.box.rotation.set(.35,.1,0)}else if(this.box)this.box.visible=false
  const twist=turned(Y,-this.lag),heading=back?-1:1
  for(const s of [-1,1]){
   const f=(this.step+(s>0?.5:0))%1,down=f<plant,u=down?f/plant:(f-plant)/(1-plant),a=REST[THIGH(s)].clone().sub(REST[HIPS]).applyQuaternion(qh).add(hip)
   const stand=V(s*mix(bare?.12:.178,.13,c),.095,bare?s*.045:s*mix(long?.19:.15,.1,c)-.02).applyQuaternion(twist),kneel=s<0?V(-.13,.095,-.2):V(.15,.17,.33),foot=stand.lerp(kneel,c*(1-on*.6))
   // Along the ground while planted, then up and forward. Heels strike first and toes leave last.
   const along=down?span*(.42-u):span*(-.58+smooth(u)),lift=down?.075*smooth((u-.66)/.34)*(1-c*.5):mix(mix(.085,.27,pace*(back?.45:1)),.06,c)*Math.sin(Math.PI*u**mix(.8,.62,pace))+.075*(1-smooth(u*2.2))*(1-c*.5),toes=back?.05*(down?1-smooth(u/.16):smooth((u-.6)/.4))*(1-c*.5):0
   const own=this.rising?smooth(this.gait):smooth(clamp(this.gait*1.8-(s===this.lead?.8:0),0,1)),g=dir.clone().multiplyScalar(along).add(V(s*mix(.095,.06,fast),.095+lift+toes,.02));foot.lerp(V(mix(g.x,foot.x+g.x*.8,c),g.y,mix(g.z,foot.z*.4+g.z,c)),own);foot.y+=.24*own*(1-own)*(1-c*.6)
   foot.y+=(s>0?.05:.035)*Math.sin(Math.PI*c)*(1-on)
   if(this.shuffle)foot.y+=.05*Math.max(0,Math.sin(this.shuffle+(s>0?Math.PI:0)))
   foot.lerp(V(s*.12,hip.y-.7+(s>0?.1:0),.08+s*.12),air)
   const roll=(down?.3*(1-smooth(u/.16))-.62*smooth((u-.62)/.38):mix(-.62-(back?0:.75)*pace*Math.abs(dir.z)*Math.sin(Math.PI*Math.min(1,u*1.5)),.3,smooth(u*1.15)))*own*heading*mix(.55,1,Math.abs(dir.z))*(1-c*.5)*(1-air)
   // However the boot is tipped, its lowest edge stays on the ground.
   foot.y=Math.max(foot.y,.093*Math.cos(roll)+(roll<0?.12*Math.sin(-roll):.075*Math.sin(roll)))
   this.feet[s>0?1:0].copy(foot);this.leg(s,a,foot,V(s*mix(.14,.35,c),0,-1).applyQuaternion(twist),qh,turned(Y,-s*.17-this.lag+turn*.25*(1-on)-(s>0&&!bare?.24*still*(1-c):0),X,roll-(s>0?1:0)*c*(1-on)*.85-.4*air),Math.max(0,-roll)*.8+(s>0?.7*c*(1-on):0))
  }
  return this
 }
 // A player who was just killed: the knees give way, then the body goes down and stays there.
 collapse(q,dt,range){
  if(!this.dead){this.way=(q.id*7+q.d*3)%5<2?-1:1;this.start=this.feet.map(f=>f.clone());this.twist=((q.id*5+q.d)%7/7-.5)*.9;const a=this.bones[HIPS];this.from=a.position.clone();this.hands=[-1,1].map(s=>this.bones[PALM(s)].position.clone());this.aimed=this.weapon.quaternion.clone();this.clasp=this.gun.hand.quaternion.clone();this.bent=[HIPS,CHEST,HEAD].map(i=>this.bones[i].quaternion.clone())}
  this.dead+=dt;this.sight(q,range);if(this.dead>1.7&&this.rested===range>8)return
  this.gun.load?.(null);this.gun.hand.quaternion.copy(this.clasp);if(this.box)this.box.visible=false
  this.rested=this.dead>1.7?range>8:null
  const t=this.dead,d=this.way,k=smooth(t/.38),n=smooth((t-.2)/.62),settle=t>.82?.02*Math.sin((t-.82)*17)*Math.exp(-(t-.82)*7):0
  this.root.position.y+=(q.y-this.root.position.y)*(1-Math.exp(-14*dt))
  const loose=smooth(t/.3),was=(i,q)=>q.slerp(this.bent[i],1-loose)
  const hip=V(this.from.x+.1*this.twist*n,mix(mix(this.from.y,.53,k),d>0?.14:.145,n)+settle,mix(this.from.z+.08*k,d*.3,n)),face=turned(Y,this.twist*n),flat=1.5*n
  const qh=was(0,turned(Y,this.twist*n,X,d*flat-.15*k*(1-n))),qc=was(1,turned(Y,this.twist*1.25*n,X,d*(1.53*n+.06)-.42*k*(1-n),Z,.08*n)),place=this.trunk(hip,qh,qc,was(2,turned(Y,this.twist*1.2*n+.55*n,X,d*(d>0?1.45:1.2)*n-.35*k*(1-n))))
  for(const s of [-1,1]){
   const i=s>0?1:0,a=REST[THIGH(s)].clone().sub(REST[HIPS]).applyQuaternion(qh).add(hip),end=V(s*(.16+.05*s),d>0?.125:.19,-d*(s>0?.4:.3)).applyQuaternion(face)
   const foot=this.start[i].clone().setY(mix(this.start[i].y,.095,k)).lerp(end,n);foot.y+=(d>0?.05:.12)*Math.sin(Math.PI*n);this.leg(s,a,foot,V(s*(.25+.7*n),d>0?.9*n:-.2*n,-1).applyQuaternion(face),qh,turned(Y,this.twist*n-s*(.2+.35*n),X,d>0?.75*n:-2.3*n))
  }
  const S=[-1,1].map(s=>place(at('shoulder',s))),hang=s=>V(s*.16,-.42,-.16),ends=[-1,1].map((s,i)=>{const o=V(s*(s>0?.4:.33),0,d*(s>0?.16:-.2)).applyQuaternion(face).add(S[i]);o.y=.05;return hang(s).add(S[i]).lerp(o,n)}),info=this.gun.info,{rightWrist,rightAxis,leftAxis}=info,w=this.weapon
  // The arms let go over the first moments, from wherever they were.
  ends.forEach((e,i)=>{e.lerp(this.hands[i],1-loose);e.y=Math.max(.045,e.y)});this.dt=dt
  const [EL,HL]=this.reach(S[0],ends[0],L.arm,L.fore,this.swivel(-1,S[0],ends[0],V(-.6,.2*n,.5))),[ER,HR]=this.reach(S[1],ends[1],L.arm,L.fore,this.swivel(1,S[1],ends[1],V(.6,.2*n,.5)))
  this.limb(ARM(-1),S[0],EL,HL,run('shoulder','elbow',-1),run('elbow','wrist',-1),qc);this.limb(ARM(1),S[1],ER,HR,run('shoulder','elbow',1),run('elbow','wrist',1),qc);const bare=this.kind==='empty'
  // The weapon ends up on its side, still in the open hand. Empty hands lie in line with the arms.
  if(bare)this.rest(1,ER,HR,V(.3,1,0),loose);else{w.quaternion.copy(turned(Y,-.7*n+this.twist*n,X,-.9*k*(1-n),Z,-1.45*n)).slerp(this.aimed,1-loose);w.position.copy(HR).sub(rightWrist.clone().applyQuaternion(w.quaternion));if(n>.5)w.position.y=Math.max(w.position.y,mix(w.position.y,.045,(n-.5)*2))}
  this.rest(-1,EL,HL,V(-.3,1,0),loose);this.wrist(1,HR,rightAxis.clone().applyQuaternion(w.quaternion),info.rightBack.clone().applyQuaternion(w.quaternion));this.wrist(-1,HL,leftAxis.clone().applyQuaternion(this.gun.hand.quaternion).applyQuaternion(w.quaternion),info.leftBack.clone().applyQuaternion(this.gun.hand.quaternion).applyQuaternion(w.quaternion))
 }
}

