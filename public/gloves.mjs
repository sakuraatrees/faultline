// Hands. One hand is grown from simple volumes with real proportions, gloved or bare, and then bent at
// its joints into every pose, so knuckles, webbing and glove art stay the same whatever it holds.
// Units are cm. Hand space: X runs from the wrist to the fingers, Y to the thumb side, Z out of the back.
// A pose is {at,f,r,b,q}: where the wrist is and which way X, Y and Z point, as [u,v,x] like rig.mjs, and
// q the joint angles of each digit: [spread,knuckle,middle,tip], and for the thumb [swing,oppose,knuckle,tip].
import {T,V,clamp} from './kit.mjs'
import {Rig,SURFACE} from './rig.mjs'
import {cap,ell,join,surface} from './volume.mjs'
export const GLOVE=0x2c3033,PALM=0x181b1d,PAD=0x25282b,SKIN=0xb27a56
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},near=(x,at,w)=>Math.exp(-(((x-at)/w)**2)),len=Math.hypot
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=len(...a);return a.map(n=>n/l)}
// Joints of the open hand: base, direction, bone lengths and the radius at each joint.
const DIGITS=[[[9,2.72,.12],[1,.15,0],[4.4,2.75,1.75],[1.1,1.01,.94,.8]],[[9.35,.78,.32],[1,.03,0],[4.9,3.05,1.9],[1.12,1.03,.96,.81]],[[8.85,-1.12,.2],[1,-.1,0],[4.55,2.85,1.85],[1.08,.99,.92,.78]],[[7.95,-2.85,-.12],[1,-.235,0],[3.55,2.1,1.6],[1,.9,.83,.71]],
 [[1.9,1.75,-.75],[.72,.66,-.2],[4.35,3.35,2.15],[1.5,1.2,1.12,.88]]].map(([m,d,l,r],i)=>{
 d=unit(d);const J=[m];for(const n of l)J.push(add(J.at(-1),d,n))
 // Digits flex about this axis, towards the palm. The thumb flexes across it.
 const axis=unit(cross(d,i<4?[0,0,-1]:[-.1,-.62,-.78]));return {J,d,l,r,axis,out:cross(d,axis),caps:l.map((n,k)=>cap(J[k],J[k+1],r[k],r[k+1]))}
})
function spin(p,o,a,t){
 if(!t)return p
 const c=Math.cos(t),s=Math.sin(t),x=p[0]-o[0],y=p[1]-o[1],z=p[2]-o[2],k=(a[0]*x+a[1]*y+a[2]*z)*(1-c)
 return [o[0]+x*c+(a[1]*z-a[2]*y)*s+a[0]*k,o[1]+y*c+(a[2]*x-a[0]*z)*s+a[1]*k,o[2]+z*c+(a[0]*y-a[1]*x)*s+a[2]*k]
}
const UP=[0,0,1],ALONG=[1,0,0]
// Bends a point with a digit. w is how much of each joint it feels.
function bend(p,i,q,w0,w1,w2){
 const {J,axis}=DIGITS[i]
 p=spin(p,J[2],axis,q[3]*w2);p=spin(p,J[1],axis,q[2]*w1)
 if(i<4)return spin(spin(p,J[0],axis,q[1]*w0),J[0],UP,q[0]*w0)
 return spin(spin(p,J[0],UP,q[0]*w0),J[0],ALONG,-q[1]*w0)
}
const joints=(i,q)=>{const J=DIGITS[i].J;return [J[0],bend(J[1],i,q,1,0,0),bend(J[2],i,q,1,1,0),bend(J[3],i,q,1,1,1)]}
export const place=(o,p)=>[0,1,2].map(k=>o.at[k]+o.f[k]*p[0]+o.r[k]*p[1]+o.b[k]*p[2])
// The hand as one volume. thin takes the glove off.
function flesh(thin){
 const bones=[1.35,.45,-.5,-1.45].map((y,i)=>cap([.3,y,0],DIGITS[i].J[0],1.36,i===3?1.02:1.14)),pads=[ell(6.3,-.35,-.55,4,3.5,1.05),ell(3.7,2.1,-1,2.9,1.75,1.35),cap([1.5,-1.55,-.62],[6.2,-2.85,-.5],1.42,1.08)],heads=DIGITS.slice(0,4).map(d=>ell(d.J[0][0]-.12,d.J[0][1],d.J[0][2]+.56,1.02,.8,.74))
 const cords=[0,1,2,3].map(i=>cap([2.6,[.9,.35,-.25,-.85][i],1.08],add(DIGITS[i].J[0],[-1.2,0,.72]),.3,.28))
 return (x,y,z)=>{
  // Wrist, widening into the cuff of a glove.
  const flare=thin?0:smooth((-x-1)/1.8)*.42,a=2.62+flare,b=1.78+flare,oval=(len(y/a,z/b)-1)*b*(.6+.4*Math.min(1,len(y,z)/a)),end=(thin?-6.4:-3.7)-x
  let d=join(Math.max(oval,end,x-1.4),bones[0](x,y,z),1.1)
  for(let i=1;i<4;i++)d=join(d,bones[i](x,y,z),1);for(const p of pads)d=join(d,p(x,y,z),.9);for(const h of heads)d=join(d,h(x,y,z),.5)
  for(const c of cords)d=join(d,c(x,y,z)+(thin?0:.12),thin?.45:.6)
  let all=1e3
  for(let i=0;i<5;i++){
   const D=DIGITS[i];if(i<4?x<D.J[0][0]-3.2:y<-1.5||x>17)continue
   const s=(x-D.J[0][0])*D.d[0]+(y-D.J[0][1])*D.d[1]+(z-D.J[0][2])*D.d[2],back=(x-D.J[0][0])*D.out[0]+(y-D.J[0][1])*D.out[1]+(z-D.J[0][2])*D.out[2]
   let e=Math.min(D.caps[0](x,y,z),D.caps[1](x,y,z),D.caps[2](x,y,z))
   // Knuckles stand a little proud, the pads between them are fuller, and cloth or skin gathers inside each bend.
   const [l0,l1]=D.l,j1=near(s,l0,.6),j2=near(s,l0+l1,.5),up=back>0?1:0
   e-=.075*(j1+j2)*up+.07*(near(s,l0*.62,.8)+near(s,l0+l1*.5,.6)+near(s,l0+l1+D.l[2]*.75,.6))*(1-up)
   e+=(thin?.05:.075)*(near(s,l0,.16)+near(s,l0+l1,.14)+(thin?0:.7*(near(s,l0-.55,.16)+near(s,l0+.55,.16))))*(thin||!up?1:.55)
   all=join(all,e,.1)
   if(i<4)d=join(d,e,.12+1.05*smooth(1-Math.abs(s-.4)/2.6));else d=join(d,e,.15+1.5*smooth(1-(s-2.6)/3))
  }
  if(!thin)d+=.05*Math.sin(x*4.2+.5*Math.sin(y*1.7))*near(x,-.7,.9)+.045*Math.sin(x*3.1+y*1.3)*near(x,4.6,2.2)*(z>0?1:0)
  return thin?d+.15:d
 }
}
// How strongly each point follows the digits. Two entries a point, [digit,share,w0,w1,w2], digit -1 is the palm.
function weigh(p){
 const near=DIGITS.map((D,i)=>[i,Math.min(D.caps[0](...p),D.caps[1](...p),D.caps[2](...p))]),joint=i=>{
  const {J,d,l}=DIGITS[i],s=(p[0]-J[0][0])*d[0]+(p[1]-J[0][1])*d[1]+(p[2]-J[0][2])*d[2]
  return i<4?[smooth((s+1.15)/2.3),smooth((s-l[0]+.75)/1.5),smooth((s-l[0]-l[1]+.62)/1.24)]:[smooth((s-.1)/3.4),smooth((s-l[0]+.95)/1.9),smooth((s-l[0]-l[1]+.8)/1.6)]
 }
 const thumb=near[4][1],fingers=near.slice(0,4).sort((a,b)=>a[1]-b[1])
 if(thumb<fingers[0][1]&&p[0]<DIGITS[0].J[0][0]+2){const s=(p[0]-1.9)*.72+(p[1]-1.75)*.66,k=Math.max(smooth(1-(thumb-.1)/2.4),smooth((s-4)/1.2))*smooth((fingers[0][1]-thumb)/1.5);return [[4,k,...joint(4)],[-1,1-k,0,0,0]]}
 const [a,b]=fingers,k=1/(1+Math.exp(-(b[1]-a[1])/.24));return [[a[0],k,...joint(a[0])],[b[0],1-k,...joint(b[0])]]
}
const bases=new Map(),C=new T.Color(),D2=new T.Color(),tint=(a,b,k)=>C.set(a).lerp(D2.set(b),clamp(k,0,1))
// kind is glove, bare, or low, the light glove other players wear.
function base(kind){
 if(bases.has(kind))return bases.get(kind)
 const thin=kind==='bare',m=surface(flesh(thin),[-6.8,20.6,-6.2,10,-4.6,3.2],kind==='low'?.78:.3),n=m.p.length/3,make=(p,idx,color,surf,W,cls)=>{
  const uv=[],art=[];for(let i=0;i<p.length;i+=3){const [x,y,z]=[p[i],p[i+1],p[i+2]];uv.push(x*.09,(y+z*.5)*.09);art.push((12.24-(x-7.6))/24.48,1-(clamp((6.12-y*.95-z*.15)/12.24,.004,.996))/2)}
  return {p,cls,W,idx:new T.Uint16BufferAttribute(idx,1),color:new T.Float32BufferAttribute(color,3),surf:new T.Float32BufferAttribute(surf,3),uv:new T.Float32BufferAttribute(uv,2),art:new T.Float32BufferAttribute(art,2)}
 }
 const color=[],shade=[],surf=[],W=[],[,rough]=SURFACE.glove
 for(let i=0;i<n;i++){
  const p=m.p.slice(i*3,i*3+3),nz=m.n[i*3+2],w=weigh(p);W.push(w);const [d,k]=w[0],D=DIGITS[Math.max(0,d)],s=len(...add(p,D.J[0],-1)),l=D.l,tip=k>.5&&s>l[0]+l[1]+.7?1:0,knuckle=k>.5&&d>=0?near(s,l[0],.5)+near(s,l[0]+l[1],.4)+(d<4?near(s,0,.8):0):0
  if(thin){tint(SKIN,0xc98a6a,(nz<-.2?.55:0)+tip*.3);C.lerp(D2.set(0x9a5c43),.34*knuckle*Math.max(0,nz));color.push(C.r,C.g,C.b);surf.push(0,.6,0)}
  else{
   // Dark leather on the palm and fingertips, cloth on the back, black inside the cuff.
   const leather=smooth((.12-nz)*2.6),inside=p[0]<-3.45?1:0;tint(GLOVE,PALM,Math.max(leather,tip*.75,near(p[0],-3.1,.3)*.8))
   // Twin seams follow a reinforced panel across the back of the glove.
   let stitch=1
   const panel=Math.abs(p[1]+.26)-2.23-.12*p[0],edge=Math.max(panel,Math.abs(p[0]-4.42)-2.67)
   if(nz>.3&&edge<.26){
    const seam=near(edge,.087,.106)*(.55+.45*Math.cos((p[0]+p[1])*10))
    stitch=1-.32*near(edge,-.14,.12)+seam*.47
    C.lerp(D2.set(PAD),.44*smooth(-edge*3)).multiplyScalar(stitch)
   }
   const cleft=d>=0&&p[0]>8.2?1-Math.abs(2*k-1):0,side=k>.5&&d>=0&&d<4&&s>1?Math.abs(p[1]-D.J[0][1]-D.d[1]*s)/D.r[1]:0;stitch*=1-.6*cleft-.3*near(side,.86,.09)-.16*knuckle*(nz>0?1:0)
   C.multiplyScalar(1-.6*cleft-.3*near(side,.86,.09)-.16*knuckle*(nz>0?1:0))
   if(inside)C.set(0x060708);color.push(C.r,C.g,C.b)
   const g=inside?.03:1-.62*Math.max(leather,.0)-.12*knuckle*(nz>0?0:1);shade.push(g*stitch,g*stitch,g*stitch);surf.push(0,rough-.12*leather,0)
  }
 }
 const out=[make(m.p,m.idx,color,surf,W,thin?'skin':'solid')];if(!thin)out[0].shade=new T.Float32BufferAttribute(shade,3)
 // Stiff pieces ride on one bone each: knuckle guards and a wrist strap, or fingernails.
 const bits={p:[],idx:[],color:[],surf:[],W:[]},rigid=(w,draw)=>{
  const r=new Rig();draw(r);for(const s of Object.values(r.data.body||{})){const from=bits.p.length/3;for(let i=0;i<s.p.length;i+=3){bits.p.push(-s.p[i+2]*100,s.p[i+1]*100,s.p[i]*100);bits.W.push([w,[-1,0,0,0,0]])}bits.color.push(...s.c);bits.surf.push(...s.s);for(const i of s.i)bits.idx.push(from+i)}
 }
 if(kind!=='low'){
  DIGITS.forEach(({J,d,l,r,out},i)=>{
   if(thin){
    // Nails lie along the last bone, on the side away from the palm.
    const c=add(add(J[2],d,l[2]*.78),out,r[3]*.62),e=add(c,d,.42),g=add(c,d,-.42);rigid([i,1,1,1,1],q=>q.sweep('skin',0xd9a48c,[g,c,e].map((p,n)=>add(p,out,[-.05,.02,-.1][n])),[.36,.42,.36],{n:9}));return
   }
   if(i<4){rigid([i,1,.45,0,0],q=>{
    // A moulded shell over each knuckle with slim pads down the finger.
    q.ball('rubber',PAD,J[0][0]-.05,J[0][1],J[0][2]+1.17,1.12,.9,.42)});const m=add(J[0],d,l[0]*.56),e=add(J[1],d,l[1]*.5);rigid([i,1,1,0,0],q=>q.ball('rubber',PAD,m[0],m[1],m[2]+r[1]*.86,1.12,.6,.24));rigid([i,1,1,1,0],q=>q.ball('rubber',PAD,...add(e,out,r[2]*.84),.78,.5,.2))}
  })
  if(!thin){
   const band=(q,x0,x1,o,c)=>q.lathe('rubber',c,[x0,x0-.12,x1+.12,x1],(u,a)=>{const e=2.62+smooth((-u-1)/1.8)*.42,g=1.78+smooth((-u-1)/1.8)*.42,k=u===x0||u===x1?-.12:o;return 1/len(Math.cos(a)/(g+k),Math.sin(a)/(e+k))},26)
   rigid([-1,1,0,0,0],q=>{band(q,-1.15,-2.5,.12,0x15181a);q.rect('poly',PAD,-2.4,-1.25,-1.7,1.5,.3,{x:2.3,r:.25,b:.1});band(q,-3.2,-3.78,.1,0x101214)})
  }
 }
 if(bits.idx.length)out.push(make(bits.p,bits.idx,bits.color,bits.surf,bits.W,thin?'skin':'solid'))
 bases.set(kind,out);return out
}
// Writes a posed hand into a geometry's points and normals.
function write(b,o,side,P,N){
 const {p,W,idx}=b,x=idx.array,q=o.q
 // Most points follow a single bone, so those are moved with one matrix each.
 const bones=[-1,0,1,2,3,4].map(d=>[0,1,2,3].map(n=>{const at=v=>place(o,d<0||!n?v:bend(v,d,q[d],1,n>1?1:0,n>2?1:0)),c=at([0,0,0]);return [c,...[[1,0,0],[0,1,0],[0,0,1]].map(e=>add(at(e),c,-1))]})),R=b.R??=W.map(([[d,k,a,m,t]])=>k>.995&&[a,m,t].every(n=>n<.004||n>.996)?(d+1)*4+(d<0?0:Math.round(a+m+t)):-1)
 for(let i=0;i<W.length;i++){
  if(R[i]>=0){const [c,X,Y,Z]=bones[R[i]>>2][R[i]&3],e=p[i*3],f=p[i*3+1],g=p[i*3+2];P[i*3]=(c[2]+X[2]*e+Y[2]*f+Z[2]*g)*side/100;P[i*3+1]=(c[1]+X[1]*e+Y[1]*f+Z[1]*g)/100;P[i*3+2]=-(c[0]+X[0]*e+Y[0]*f+Z[0]*g)/100;continue}
  const v=[p[i*3],p[i*3+1],p[i*3+2]];let X=0,Y=0,Z=0
  for(const [d,k,a,m,t] of W[i]){if(k<.001)continue;const e=d<0||!a?v:bend(v,d,q[d],a,m,t);X+=e[0]*k;Y+=e[1]*k;Z+=e[2]*k}
  const w=place(o,[X,Y,Z]);P[i*3]=w[2]*side/100;P[i*3+1]=w[1]/100;P[i*3+2]=-w[0]/100
 }
 N.fill(0)
 for(let i=0;i<x.length;i+=3){
  const a=x[i]*3,c=x[i+(side<0?2:1)]*3,d=x[i+(side<0?1:2)]*3,ux=P[c]-P[a],uy=P[c+1]-P[a+1],uz=P[c+2]-P[a+2],vx=P[d]-P[a],vy=P[d+1]-P[a+1],vz=P[d+2]-P[a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
  for(const j of [a,c,d]){N[j]+=nx;N[j+1]+=ny;N[j+2]+=nz}
 }
 for(let i=0;i<N.length;i+=3){const l=len(N[i],N[i+1],N[i+2])||1;N[i]/=l;N[i+1]/=l;N[i+2]/=l}
}
const mirrored=new Map()
function flipped(idx){if(!mirrored.has(idx)){const a=idx.array.slice();for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]];mirrored.set(idx,new T.Uint16BufferAttribute(a,1))}return mirrored.get(idx)}
// A posed hand as weapon-style pieces: {cls,geo} and, where glove skins go, a second copy as paint.
export function hand(o,side,kind='glove'){
 return base(kind).map(b=>{
  const n=b.p.length,P=new Float32Array(n),N=new Float32Array(n);write(b,o,side,P,N)
  const geo=new T.BufferGeometry(),set=(g,color,uv)=>{g.setAttribute('position',at);g.setAttribute('normal',nm);g.setAttribute('color',color);g.setAttribute('surf',b.surf);g.setAttribute('uv',uv);g.setIndex(side<0?flipped(b.idx):b.idx);return g},at=new T.BufferAttribute(P,3),nm=new T.BufferAttribute(N,3)
  const e={cls:b.cls,geo:set(geo,b.color,b.uv),base:b};if(b.shade)e.paint=set(new T.BufferGeometry(),b.shade,b.art);return e
 })
}
// Moves the fingers of a hand made earlier.
export function flex(pieces,o,side){for(const {geo,base:b} of pieces){const p=geo.attributes.position,n=geo.attributes.normal;write(b,o,side,p.array,n.array);p.needsUpdate=n.needsUpdate=true}}
// Cheap movement for small changes: the poses are bent once, then mixed. mix(shares) adds a share of each to the first.
export function swayer(pieces,poses,side){
 const kept=pieces.map(({geo,base:b})=>{const sets=poses.map(o=>{const n=b.p.length,P=new Float32Array(n),N=new Float32Array(n);write(b,o,side,P,N);return [P,N]});return ['position','normal'].map((k,j)=>[geo.attributes[k],sets[0][j],sets.slice(1).map(s=>s[j].map((v,i)=>v-sets[0][j][i]))])}).flat()
 return shares=>{for(const [to,from,moves] of kept){const a=to.array,[m,n]=moves,[k,l]=shares;for(let i=0;i<a.length;i++)a[i]=from[i]+m[i]*k+n[i]*l;to.needsUpdate=true}}
}
export const wrist=(o,side)=>{const [u,v,x]=place(o,[-2.6,0,0]);return V(x*side/100,v/100,-u/100)}
// Which way a hand faces in its group: x out of its back (its palm on a left hand), y to the thumb, z to the elbow. mid is the middle of the palm.
export function facing(o,side){
 const v=(p,k=1)=>V(p[2]*side*k,p[1]*k,-p[0]*k),z=v(o.f,-1).normalize(),y=v(o.r).normalize()
 return {turn:new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z)),mid:v(place(o,[5,0,0]),.01)}
}
export function mixPose(a,b,k){
 const l=(p,q)=>p.map((n,i)=>n+(q[i]-n)*k),f=unit(l(a.f,b.f)),r0=l(a.r,b.r),r=unit(add(r0,f,-(r0[0]*f[0]+r0[1]*f[1]+r0[2]*f[2])));return {at:l(a.at,b.at),f,r,b:cross(f,r),q:a.q.map((n,i)=>l(n,b.q[i]))}
}
// Axes from where the fingers point and roughly where the thumb is.
export function frame(f,r){f=unit(f);r=unit(add(r,f,-(r[0]*f[0]+r[1]*f[1]+r[2]*f[2])));return {f,r,b:cross(f,r)}}
// Draws the fingers together, as they are when they hold something.
export const gather=(o,k=1)=>{[-.1,-.02,.06,.17].forEach((n,i)=>{o.q[i][0]=n*k});return o}
// Closes each finger bone by bone until it touches what is held. hit(p) is the distance to it.
export function close(o,hit,{from=0,limit=[1.45,1.75,1.05],least=[-.12,.12,.08]}={}){
 for(let i=from;i<4;i++){
  const {r}=DIGITS[i],q=o.q[i],touch=j=>{const J=joints(i,q).map(p=>place(o,p));for(let n=1;n<=6;n++){const t=.25+n/6*.8,p=J[j].map((c,k)=>c+(J[j+1][k]-c)*t);if(hit(p)<r[j]+(r[j+1]-r[j])*Math.min(1,t)+.02)return true}return false}
  for(let j=0;j<3;j++){q[j+1]=least[j];while(q[j+1]<limit[j]&&!touch(j))q[j+1]+=.04}
 }
 return o
}
// Bends one digit so its tip and last joint reach for two points without going through what is held.
export function reach(o,i,tip,mid,hit){
 const {r}=DIGITS[i],lo=i<4?[-.3,-.35,-.05,-.1]:[-1.1,-.5,-.35,-.35],hi=i<4?[.3,1.4,1.7,1]:[.6,1.5,1,1.25],q=o.q[i],cost=()=>{
  const J=joints(i,q).map(p=>place(o,p));let c=len(...add(J[3],tip,-1))**2+.35*len(...add(J[2],mid,-1))**2
  if(hit)for(let j=0;j<3;j++)for(let n=1;n<=4;n++){const t=n/4,d=hit(J[j].map((a,k)=>a+(J[j+1][k]-a)*t))-(r[j]+(r[j+1]-r[j])*t);if(d<.04)c+=26*(.04-d)**2}
  return c+q.reduce((s,n,k)=>s+Math.max(0,lo[k]-n)**2*60+Math.max(0,n-hi[k])**2*60,0)+.05*(q[2]**2+q[3]**2)
 }
 // The thumb can get stuck on the wrong side of a grip, so it tries from a few places.
 let win=1e9,kept;for(const from of i<4?[[...q]]:[[...q],[-.8,0,.1,.1],[-.5,.9,.2,.2]]){
  from.forEach((n,k)=>{q[k]=n});let best=cost();for(let step=.32;step>.012;step*=.62)for(let n=0;n<4;n++)for(let k=0;k<4;k++)for(const s of [step,-step]){q[k]+=s;const c=cost();if(c<best)best=c;else q[k]-=s}
  if(best<win){win=best;kept=[...q]}
 }
 kept.forEach((n,k)=>{q[k]=n});return o
}
// Distance to an upright grip of half width W, F in front and B behind, with rounded corners.
export const upright=(F,B,W)=>([u,,x])=>{const c=Math.min(.9,W*.7),a=Math.abs(u-(F-B)/2)-(F+B)/2+c,b=Math.abs(x)-W+c;return len(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-c}
export const relaxed=(k=1)=>[[0,.24*k,.5*k,.24*k],[0,.32*k,.58*k,.28*k],[0,.42*k,.64*k,.32*k],[.03,.52*k,.66*k,.34*k],[-.3,.45*k,.2,.28]]
export const stretched=()=>[[0,.05,.1,.05],[0,.05,.1,.05],[0,.08,.12,.06],[0,.1,.16,.08],[-.1,.2,.05,.05]]
