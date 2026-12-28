// Modelling kit for weapons and hands. Everything is in centimetres on a side view:
// u runs forward along the barrel, v runs up, x runs to the shooter's right. v 0 is the bore.
// A class ending in * can wear a skin. Pieces collect into named moving parts, merged per material.
// Class grip is checkered by the shader in guns.mjs, so texture costs no triangles.
// Set Rig.low while building to get a light version for weapons seen from afar. Rig.wide makes everything that much thicker
// from side to side, which gives guns their weight. Round parts keep their shape and only move outwards.
import {T} from './kit.mjs'
const C=new T.Color()
// How metallic and how rough each class is. Wood, cloth and glow have materials of their own.
export const SURFACE={metal:[.62,.42],steel:[.92,.28],poly:[0,.6],rubber:[0,.9],grip:[0,.8],glass:[.85,.05],glove:[0,.74],wood:[0,.45],cloth:[0,.95],glow:[0,1],skin:[0,.6]}
const OWN={wood:1,cloth:1,glow:1,skin:1}
// Bevelled shapes: big faces keep their own shading and the bevels blend between them, so edges
// read as rounded. Matching corners are then shared and empty triangles dropped.
function tidy(g,worn){
 const P=g.attributes.position,n=P.count/3,F=[],near=new Map(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),key=v=>Math.round(v.x*2e3)+','+Math.round(v.y*2e3)+','+Math.round(v.z*2e3)
 for(let i=0;i<n;i++){
  a.fromBufferAttribute(P,i*3);b.fromBufferAttribute(P,i*3+1);c.fromBufferAttribute(P,i*3+2)
  const k=[key(a),key(b),key(c)];if(k[0]===k[1]||k[1]===k[2]||k[0]===k[2])continue
  const v=[a.clone(),b.clone(),c.clone()],m=b.clone().sub(a).cross(c.clone().sub(a)),size=m.length();if(size<1e-7)continue
  m.divideScalar(size);const side=Math.abs(m.x),flat=side>.97||side<.05,f={v,k,m,edge:flat?0:worn,w:size*(side>.97?60:flat?12:1)};F.push(f);for(const q of k)near.has(q)?near.get(q).push(f):near.set(q,[f])
 }
 const p=[],N=[],e=[],idx=[],seen=new Map()
 for(const f of F)for(let j=0;j<3;j++){
  a.set(0,0,0);for(const o of near.get(f.k[j]))if(o.m.dot(f.m)>.64)a.addScaledVector(o.m,o.w)
  a.normalize();const id=f.k[j]+'|'+Math.round(a.x*60)+','+Math.round(a.y*60)+','+Math.round(a.z*60)+f.edge
  let i=seen.get(id);if(i===undefined){i=p.length/3;seen.set(id,i);p.push(...f.v[j]);N.push(a.x,a.y,a.z);e.push(f.edge)}
  idx.push(i)
 }
 return {p,n:N,e,idx}
}
function rounded(path,p,r){
 const n=p.length/2,at=i=>[p[(i+n)%n*2],p[(i+n)%n*2+1]]
 for(let i=0;i<n;i++){
  const a=at(i-1),b=at(i),c=at(i+1),la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),k=Math.min(r,la*.45,lc*.45)
  // Points along a gentle curve need no corner of their own.
  if(i&&((a[0]-b[0])*(c[0]-b[0])+(a[1]-b[1])*(c[1]-b[1]))/(la*lc)<-.985){path.lineTo(...b);continue}
  const s=[b[0]+(a[0]-b[0])/la*k,b[1]+(a[1]-b[1])/la*k],e=[b[0]+(c[0]-b[0])/lc*k,b[1]+(c[1]-b[1])/lc*k]
  if(i)path.lineTo(...s);else path.moveTo(...s)
  if(k>.02)path.quadraticCurveTo(b[0],b[1],e[0],e[1]);else path.lineTo(...e)
 }
 path.closePath();return path
}
export class Rig{
 static low=false
 static wide=1
 static lift=0
 constructor(){this.wide=Rig.wide;this.lift=Rig.lift;this.data={};this.part='body';this.box=[1e9,-1e9,1e9,-1e9];this.meta={};this.low=Rig.low}
 on(name){this.part=name;return this}
 push(geo,cls,color,worn=0){
  const paint=cls.endsWith('*'),name=paint?cls.slice(0,-1):cls,part=this.data[this.part]??={},key=(paint?'skin:':'')+(OWN[name]?name:'solid'),out=part[key]??={p:[],n:[],c:[],uv:[],s:[],i:[]},base=out.p.length/3
  const g=geo.index?{p:geo.attributes.position.array,n:geo.attributes.normal.array,idx:geo.index.array}:tidy(geo,worn),[metal,rough]=SURFACE[name];C.set(color)
  // Gun steel and moulded plastic are dark grey, not black, so dark colours are raised and light ones left alone.
  if(this.lift&&!OWN[name]&&name!=='glass'){const l=(C.r+C.g+C.b)/3,k=1+this.lift*(metal?1:.55)*Math.max(0,1-l)**9;for(const c of ['r','g','b'])C[c]=(C[c]+(l*1.01-C[c])*Math.max(0,.6-l*6))*k}
  for(let i=0;i<g.p.length;i+=3){
   const x=g.p[i],y=g.p[i+1],z=g.p[i+2],ny=g.n[i+1],nz=g.n[i+2],e=g.e?.[i/3]||0,k=1+e*.22
   out.p.push(x/100,y/100,z/100);out.n.push(g.n[i],ny,nz);out.c.push(Math.min(1,C.r*k+e*.004),Math.min(1,C.g*k+e*.004),Math.min(1,C.b*k+e*.004));out.s.push(metal,rough,e)
   out.uv.push((Math.abs(nz)>.75?x:-z)*.09,(Math.abs(ny)>.7?x:y)*.09)
   if(paint){const b=this.box;b[0]=Math.min(b[0],-z);b[1]=Math.max(b[1],-z);b[2]=Math.min(b[2],y);b[3]=Math.max(b[3],y)}
  }
  for(const i of g.idx)out.i.push(base+i)
  geo.dispose();return this
 }
 // b is how far a bevel reaches in from the outline, bt how deep it goes. A deep bt makes the section oval.
 poly(cls,color,w,pts,o={}){
  let {x=0,r=.25,b=.13,holes=[]}=o;x*=this.wide;w*=this.wide
  if(this.low){
   const u=pts.filter((v,i)=>i%2===0),v=pts.filter((v,i)=>i%2);if(Math.max(Math.max(...u)-Math.min(...u),Math.max(...v)-Math.min(...v))<1.7)return this
   r=0;b=b<.4?0:b
  }
  const s=rounded(new T.Shape(),pts,r)
  for(const h of holes)s.holes.push(rounded(new T.Path(),h,this.low?0:o.hr??.5))
  const bevel=Math.min(b,o.bt?b:w*.3),deep=Math.min(o.bt?o.bt*this.wide:bevel,w*.47),wide=bevel>.4||deep>.4,g=new T.ExtrudeGeometry(s,{depth:w-deep*2,curveSegments:r<.3?2:4,bevelEnabled:bevel>.015,bevelThickness:deep,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:this.low?1:wide?o.bt?4:3:1})
  g.translate(0,0,-(w-deep*2)/2);g.rotateY(Math.PI/2);g.translate(x,0,0)
  return this.push(g,cls,color,bevel<.05?0:wide?.45:1)
 }
 rect(cls,color,u0,u1,v0,v1,w,o){return this.poly(cls,color,w,[u0,v0,u1,v0,u1,v1,u0,v1],{r:.12,b:.08,...o})}
 tube(cls,color,u0,u1,v,r,o={}){
  if(this.low&&Math.max(u1-u0,r*2)<1.4)return this
  const g=new T.CylinderGeometry(o.r2??r,r,u1-u0,this.low?7:o.n||(r<.7?12:20),1,!!o.open);g.rotateX(-Math.PI/2);if(o.sx)g.scale(o.sx,1,1);g.translate((o.x||0)*this.wide,v,-(u0+u1)/2)
  return this.push(g,cls,color)
 }
 pin(cls,color,u,v,r,w,x=0,n=12){x*=this.wide;w*=this.wide;if(this.low&&Math.max(w,r*2)<1.7)return this;const g=new T.CylinderGeometry(r,r,w,this.low?6:n);g.rotateZ(Math.PI/2);g.translate(x,v,-u);return this.push(g,cls,color)}
 post(cls,color,u,v0,v1,r,o={}){if(this.low&&v1-v0<1.7)return this;const g=new T.CylinderGeometry(o.r2??r,r,v1-v0,this.low?6:o.n||12);g.translate((o.x||0)*this.wide,(v0+v1)/2,-u);return this.push(g,cls,color)}
 ball(cls,color,u,v,x,a,b=a,c=a){if(this.low&&Math.max(a,b,c)<.7)return this;const big=Math.max(a,b,c)>1.2,g=new T.SphereGeometry(1,this.low?6:big?18:10,this.low?4:big?12:7);g.scale(c,b,a);g.translate(x*this.wide,v,-u);return this.push(g,cls,color)}
 ring(cls,color,u,v,r,t,x=0){if(this.low)return this;const g=new T.TorusGeometry(r,t,t<.13?4:6,22);g.translate(x*this.wide,v,-u);return this.push(g,cls,color)}
 // One closed tube through [u,v,x] points, a radius for each, rounded at both ends.
 sweep(cls,color,pts,radii,o={}){
  const low=this.low,n=low?5:o.n||10,steps=pts.length>2?(low?1:o.steps||4):1,cap=low?1:3,P=pts.map(p=>new T.Vector3(p[2]*this.wide,p[1],-p[0])),curve=P.length>2&&new T.CatmullRomCurve3(P,false,'centripetal'),total=(P.length-1)*steps,at=[]
  for(let i=0;i<=total;i++){const t=i/total,k=Math.min(P.length-2,Math.floor(i/steps)),m=i/steps-k;at.push({c:curve?curve.getPoint(t):P[i].clone(),d:curve?curve.getTangent(t):P[1].clone().sub(P[0]).normalize(),r:radii[k]+(radii[k+1]-radii[k])*m*m*(3-2*m)})}
  const p=[],N=[],idx=[],side=new T.Vector3(1,0,0),up=new T.Vector3(),v=new T.Vector3();if(Math.abs(at[0].d.x)>.8)side.set(0,1,0)
  const loop=(q,lean)=>{side.addScaledVector(q.d,-side.dot(q.d)).normalize();up.crossVectors(q.d,side);const cos=Math.cos(lean),sin=Math.sin(lean)
   for(let i=0;i<n;i++){const a=i/n*Math.PI*2;v.copy(side).multiplyScalar(Math.cos(a)*cos).addScaledVector(up,Math.sin(a)*cos).addScaledVector(q.d,sin);N.push(v.x,v.y,v.z);p.push(q.c.x+v.x*q.r,q.c.y+v.y*q.r,q.c.z+v.z*q.r)}}
  for(let j=cap;j>0;j--)loop(at[0],-j/(cap+.35)*Math.PI/2)
  for(const q of at)loop(q,0)
  for(let j=1;j<=cap;j++)loop(at[total],j/(cap+.35)*Math.PI/2)
  const rows=p.length/3/n
  for(let j=0;j<rows-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  for(const [q,s,row] of [[at[0],-1,0],[at[total],1,rows-1]]){const k=p.length/3;p.push(q.c.x+q.d.x*q.r*s,q.c.y+q.d.y*q.r*s,q.c.z+q.d.z*q.r*s);N.push(q.d.x*s,q.d.y*s,q.d.z*s);for(let i=0;i<n;i++){const a=row*n+i,b=row*n+(i+1)%n;idx.push(...(s>0?[a,b,k]:[b,a,k]))}}
  return this.push({attributes:{position:{array:p},normal:{array:N}},index:{array:idx},dispose(){}},cls,color)
 }
 limb(cls,color,a,b,r,r2=r){return this.sweep(cls,color,[a,b],[r,r2])}
 // A turned shape along u. radius(u,angle) can wobble, for cloth folds.
 lathe(cls,color,us,radius,n=16,u0=0,v0=0,x0=0){
  const p=[],idx=[],g=new T.BufferGeometry()
  for(const u of us)for(let i=0;i<n;i++){const a=i/n*Math.PI*2,r=radius(u,a);p.push(Math.cos(a)*r,Math.sin(a)*r,-u)}
  for(let j=0;j<us.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();g.translate(x0,v0,-u0);return this.push(g,cls,color)
 }
 // A magazine that follows an arc from [u,v] at its top. lean and bend are angles, forward positive.
 // ribs run along it, bands across it. plate is the thickness of the floorplate.
 clip(cls,color,{u,v,len,depth,w,lean=0,bend=0,ribs=[],bands=[],plate=.9,lip=.25,rib=0x17191b,b=.22}){
  const n=!bend?1:this.low?3:9,at=k=>{const a=lean+bend*k,q=[u,v],m=12;for(let i=0;i<m;i++){const t=lean+bend*k*(i+.5)/m;q[0]+=Math.sin(t)*len*k/m;q[1]-=Math.cos(t)*len*k/m}return {q,s:Math.sin(a),c:Math.cos(a)}}
  // d runs from -1 at the back to 1 at the front.
  const p=(k,d)=>{const {q,s,c}=at(k);return [q[0]+c*d*depth/2,q[1]+s*d*depth/2]},ks=Array.from({length:n+1},(_,i)=>i/n),strip=(k0,k1,d0,d1,m=n)=>{const l=Array.from({length:m+1},(_,i)=>k0+(k1-k0)*i/m);return [...l.flatMap(k=>p(k,d1)),...l.reverse().flatMap(k=>p(k,d0))]}
  this.poly(cls,color,w,strip(0,1,-1,1),{r:.02,b})
  if(!this.low){
   for(const d of ribs)this.poly(cls,color,w+.12,strip(.24,.95,d-.09,d+.09),{r:.02,b:.05})
   for(const k of bands)this.poly('metal',rib,w+.1,strip(k,k+.022,-.96,.96,1),{r:.02,b:.04})
  }
  if(plate){const {q,s,c}=at(1),e=depth/2+lip,g=(d,h)=>[q[0]+c*d+s*h,q[1]+s*d-c*h];this.poly('poly',0x1a1b1d,w+.35,[...g(-e,-.12),...g(e,-.12),...g(e+.1,plate*.6),...g(e-.15,plate),...g(-e,plate)],{r:.2,b:.12})}
  return this
 }
 // A shallow line where two pieces meet, a flush window and a raised rim around an opening.
 seam(u0,u1,v,w,t=.07){return this.low?this:this.rect('metal',0x050607,u0,u1,v-t/2,v+t/2,w+.025,{r:0,b:0})}
 port(color,u0,u1,v0,v1,x,rim=.22){
  const s=Math.sign(x);this.rect('metal',0x070809,u0,u1,v0,v1,.1,{x,r:.12,b:0});if(this.low)return this
  return this.poly('metal',color,.18,[u0-rim,v0-rim,u1+rim,v0-rim,u1+rim,v1+rim,u0-rim,v1+rim],{x:x+s*.03,r:.2,b:.05,hr:.12,holes:[[u0,v0,u1,v0,u1,v1,u0,v1]]})
 }
 // n thin strips across a surface, for serrations, grip texture and vents. slant leans them.
 slots(cls,color,u0,u1,v0,v1,n,w,o={}){
  if(this.low)return this
  const step=(u1-u0)/n,t=step*(o.fill||.5),k=o.slant||0
  for(let i=0;i<n;i++){const a=u0+step*(i+.5)-t/2;this.poly(cls,color,w,[a,v0,a+t,v0,a+t+k,v1,a+k,v1],{r:.02,b:.03,x:o.x||0})}
  return this
 }
 rows(cls,color,u0,u1,v0,v1,n,w,o={}){
  if(this.low)return this
  const step=(v1-v0)/n,t=step*(o.fill||.5),k=o.lean||0
  for(let i=0;i<n;i++){const b=v0+step*(i+.5)-t/2,s=k*(i+.5)/n;this.poly(cls,color,w,[u0+s,b,u1+s,b,u1+s,b+t,u0+s,b+t],{r:.02,b:.03,x:o.x||0})}
  return this
 }
 rail(color,u0,u1,v,o={}){
  if(this.low)return this.rect(o.cls||'metal',color,u0,u1,o.down?v-.6:v,o.down?v:v+.6,o.w||2.1,{x:o.x||0,b:0})
  const s=o.down?-1:1,n=Math.round((u1-u0)/1.02),step=(u1-u0)/n,pts=[u0,v,u0,v+s*.35]
  for(let i=0;i<n;i++){const a=u0+i*step;pts.push(a+.02,v+s*.35,a+.02,v+s*.78,a+step*.55,v+s*.78,a+step*.55,v+s*.35)}
  pts.push(u1,v+s*.35,u1,v)
  return this.poly(o.cls||'metal',color,o.w||2.1,pts,{r:0,b:.05,x:o.x||0})
 }
 sideRail(color,u0,u1,v,x){
  this.rect('metal',color,u0,u1,v-1,v+1,.4,{x})
  if(this.low)return this
  const n=Math.round((u1-u0)/1.02),step=(u1-u0)/n
  for(let i=0;i<n;i++)this.rect('metal',color,u0+i*step,u0+(i+.55)*step,v-1.05,v+1.05,.4,{x:x+Math.sign(x)*.32,r:0,b:.04})
  return this
 }
 screw(u,v,w,x=0,r=.32){if(this.low)return this;this.pin('steel',0x5b5f63,u,v,r,w,x,10);return this.pin('metal',0x111315,u,v,r*.45,w+.05,x,6)}
 // Merged geometry per part and material, with skin coordinates on paintable pieces.
 build(){
  const [u0,u1,v0,v1]=this.box,painted=u1>u0,span=painted?Math.max((u1-u0)*1.02,(v1-v0)*2.04):1,front=(u0+u1)/2+span/2,top=(v0+v1)/2+span/4,parts={}
  for(const [name,set] of Object.entries(this.data)){
   const out=parts[name]=[]
   for(const [key,d] of Object.entries(set)){
    const g=new T.BufferGeometry(),skin=key.startsWith('skin:'),cls=skin?key.slice(5):key
    for(const [k,a,n] of [['position',d.p,3],['normal',d.n,3],['color',d.c,3],['surf',d.s,3],['uv',d.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
    g.setIndex(d.i)
    const e={cls,geo:g}
    if(skin){
     // One sheet holds both sides: left on the top half, right on the bottom.
     const uv=[]
     for(let i=0;i<d.p.length/3;i++){
      const x=d.p[i*3]*100,y=d.p[i*3+1]*100,u=-d.p[i*3+2]*100,flat=Math.abs(d.n[i*3+1])>.75,end=Math.abs(d.n[i*3+2])>.8
      const s=(front-u-(end?x:0))/span,t=Math.min(.996,Math.max(.004,(top-y-(flat?x:0))/(span/2)))
      uv.push(s,1-(t+(x>0?1:0))/2)
     }
     const pg=new T.BufferGeometry();for(const k of ['position','normal','color','surf'])pg.setAttribute(k,g.attributes[k])
     pg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pg.setIndex(g.index);e.paint=pg
    }
    out.push(e)
   }
  }
  return {parts,meta:this.meta,box:this.box,sheet:{front,span,top}}
 }
}
