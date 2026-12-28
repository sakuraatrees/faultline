// Art for GT FOREST: a woodland clearing under grey cliffs, with a pavilion, a treehouse and rope bridges.
import {as,surfaced,span,KIND,T,V,rand,group,box,ball,cyl,beam,batch,texture,plane} from './kit.mjs'
const lattice=(n=64)=>{const a=Array.from({length:n*n},()=>rand());return (u,v)=>{const i=Math.floor(u),j=Math.floor(v),s=k=>k*k*(3-2*k),x=s(u-i),y=s(v-j),q=(p,r)=>a[((r%n+n)%n)*n+(p%n+n)%n];return (q(i,j)*(1-x)+q(i+1,j)*x)*(1-y)+(q(i,j+1)*(1-x)+q(i+1,j+1)*x)*y}}
const hash=(x,y,z)=>{const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5;return s-Math.floor(s)}
const C=new T.Color()
// A cut-out picture for leaves and grass. Its hidden parts are filled in, so edges don't turn dark from afar.
function cutout(w,h,fill,draw){
 const t=texture(w,h,c=>{draw(c);const d=c.getImageData(0,0,w,h),f=new T.Color(fill),q=[f.r,f.g,f.b].map((v,i)=>[(fill>>16)&255,(fill>>8)&255,fill&255][i]);for(let i=0;i<d.data.length;i+=4)if(d.data[i+3]<140){d.data[i]=q[0];d.data[i+1]=q[1];d.data[i+2]=q[2]}c.putImageData(d,0,0)})
 t.anisotropy=8;return t
}
// Collects triangles for one material.
export class Pile{
 constructor(){this.p=[];this.n=[];this.uv=[];this.c=[]}
 tri(a,b,c,uv,color,normal){
  const n=normal||V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize();C.set(color)
  for(const [i,q] of [a,b,c].entries()){this.p.push(...q);this.n.push(n.x,n.y,n.z);this.uv.push(...uv[i]);this.c.push(C.r,C.g,C.b)}
 }
 quad(a,b,c,d,uv,color,normal){this.tri(a,b,c,[uv[0],uv[1],uv[2]],color,normal);this.tri(a,c,d,[uv[0],uv[2],uv[3]],color,normal)}
 // kind gives it a real surface, uv then counts in units of size metres. Smooth blends gentle corners.
 mesh(root,mat,cast=true,{kind='',size=1,smooth=0}={}){
  if(smooth){
   const at=new Map(),key=i=>this.p.slice(i,i+3).map(v=>Math.round(v*200)).join();for(let i=0;i<this.p.length;i+=3){const k=key(i);at.has(k)?at.get(k).push(i):at.set(k,[i])}
   // Colours blend across the same corners, so the rock doesn't look like patchwork.
   const hue=this.c.slice();for(const l of at.values())for(let k=0;k<3;k++){const m=l.reduce((s,j)=>s+hue[j+k],0)/l.length;for(const i of l)this.c[i+k]=m}
   const n=this.n.slice();for(const l of at.values())for(const i of l){const v=V();for(const j of l)if(n[i]*n[j]+n[i+1]*n[j+1]+n[i+2]*n[j+2]>smooth)v.add(V(n[j],n[j+1],n[j+2]));v.normalize();this.n[i]=v.x;this.n[i+1]=v.y;this.n[i+2]=v.z}
  }
  const g=new T.BufferGeometry();for(const [k,a,s] of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3]])g.setAttribute(k,new T.Float32BufferAttribute(a,s))
  if(kind){const l=[],k=size/span(kind);for(let i=0;i<this.uv.length;i+=2)l.push(this.uv[i]*k,this.uv[i+1]*k,KIND[kind]);g.setAttribute('lay',new T.Float32BufferAttribute(l,3))}
  const m=new T.Mesh(g,mat);m.castShadow=cast;m.receiveShadow=true;m.userData.merged=true;root.add(m);return m
 }
}
const flat=(p,k,axis)=>axis==='x'?[p[2]*k,p[1]*k]:axis==='y'?[p[0]*k,p[2]*k]:[p[0]*k,p[1]*k]
const tones=[0x8b8880,0x7a776f,0x99958c]
// A boulder that fills its collision box, with worn corners and cracked faces.
function boulder(pile,b){
 const {x,z,w,d,h,v}=b,step=.52,half=[w/2,h/2,d/2]
 const point=q=>{
  const r=Math.hypot(...q.map(n=>n**4))**.25||1,k=1-.13*Math.max(0,r-1)*4,s=hash(q[0]*3.1+x,q[1]*2.7+h,q[2]*3.3+z)-.5,t=hash(q[2]*5+x,q[0]*4,q[1]*3+z)-.5
  const Y=(q[1]+1)*half[1],o=x*1.7+z,layer=Y/.85+.5*Math.sin(q[0]*2.3+o)+.4*Math.sin(q[2]*2.9+o),ledge=.17*(layer-Math.floor(layer)),bulk=.13*(1+Math.sin(q[0]*4.1+o)*Math.sin(q[2]*3.7+o*2)*Math.cos(Y*1.3+o))
  const dent=1-(.1*(.5+s)+(Y>.2?ledge+bulk:0))*(1-.6*Math.abs(q[1]));return [x+q[0]*half[0]*k*(half[0]>1?1-(1-dent)/half[0]:1)+s*.12,Math.max(-.05,(q[1]+1)*half[1]*(q[1]>0?1-.11*(q[0]**4+q[2]**4):1)+(q[1]>.4?t*.24:t*.07)),z+q[2]*half[2]*k*(half[2]>1?1-(1-dent)/half[2]:1)+t*.12]
 }
 for(const [axis,i,j,k] of [['x',0,2,1],['y',1,0,2],['z',2,0,1]])for(const s of [-1,1]){
  if(axis==='y'&&s<0)continue
  const nu=Math.max(2,Math.round(half[j]*2/step)),nv=Math.max(2,Math.round(half[k]*2/step))
  for(let a=0;a<nu;a++)for(let c=0;c<nv;c++){
   const at=(m,n)=>{const q=[0,0,0];q[i]=s;q[j]=m/nu*2-1;q[k]=n/nv*2-1;return point(q)}
   let q=[at(a,c),at(a+1,c),at(a+1,c+1),at(a,c+1)];if((axis==='z')===(s<0))q.reverse()
   const low=Math.min(1,.62+q[0][1]/h*.5),col=new T.Color(tones[(v+(hash(a,c,s+i)>.72?1:0))%3]).multiplyScalar(low*(.84+.26*hash(a*2,c*3,i+x)))
   const e=V(...q[2]).sub(V(...q[0])).cross(V(...q[3]).sub(V(...q[1]))).normalize(),moss=Math.max(0,e.y-.25)*(.45+.55*Math.sin(q[0][0]*1.9+x)*Math.cos(q[0][2]*1.7+z));if(moss>.12)col.lerp(new T.Color(hash(a,c,x)>.5?0x56602f:0x47552b),Math.min(.75,moss*1.3))
   pile.quad(...q,q.map(p=>flat(p,.3,axis)),col)
  }
 }
}
// Rock face behind each outer wall. It only leans away from the arena, never into it.
function cliff(pile,length,edge,turn){
 const nu=Math.round(length/2.3),nv=13,H=29,cos=Math.cos(turn),sin=Math.sin(turn),crag=lattice(32),jag=lattice(32),o=turn*7
 const at=(i,j)=>{const u=(i/nu-.5)*length,y=j/nv*H*(.86+.3*crag(i*.31+o,3)),back=j===0?0:.15+2.3*jag(i*.5+o,j*.62)+j*.42+(jag(i*1.3,j*1.7+o)>.62?.7:0),z=-edge-back,x=u+(hash(i,j,o)-.5)*.9;return [x*cos+z*sin,j?y:-.1,-x*sin+z*cos]}
 for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
  const q=[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],k=.6+.45*hash(i*1.7,j*2.3,o)
  const col=new T.Color(tones[(i*7+j*3)%3]).multiplyScalar(k*(.74+.028*j));if(hash(i,j*5,o+2)>.86)col.lerp(new T.Color(0x4c5a30),.5)
  pile.tri(q[0],q[1],q[2],[q[0],q[1],q[2]].map(p=>[(p[0]*cos-p[2]*sin)*.3,p[1]*.3]),col);pile.tri(q[0],q[2],q[3],[q[0],q[2],q[3]].map(p=>[(p[0]*cos-p[2]*sin)*.3,p[1]*.3]),col.clone().multiplyScalar(.82+.3*hash(j,i,o)))
 }
}
// Leaves and grass are lit the same from both sides.
function foliage(map){const m=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.5,side:T.DoubleSide});m.onBeforeCompile=o=>{o.fragmentShader=o.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')};return m}
// A tapered tube through points, for trunks and branches.
function trunk(pile,pts,radii,color,n=8){
 let last=null,run=0
 pts.forEach((p,i)=>{
  const d=V(...(pts[i+1]||p)).sub(V(...(i?pts[i-1]:p))).normalize(),side=Math.abs(d.y)>.9?V(1,0,0):V(0,1,0).cross(d).normalize(),up=d.clone().cross(side).normalize();side.copy(up).cross(d).normalize()
  if(i)run+=V(...p).distanceTo(V(...pts[i-1]))
  const loop=Array.from({length:n+1},(_,k)=>{const a=k/n*Math.PI*2,m=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(up,Math.sin(a));return {q:V(...p).addScaledVector(m,radii[i]).toArray(),m,uv:[k/n*Math.max(1,Math.round(radii[i]*5)),run*.55]}})
  if(last)for(let k=0;k<n;k++){
   const [a,b,c,e]=[last[k],last[k+1],loop[k+1],loop[k]],m=a.m.clone().add(b.m).normalize(),tone=new T.Color(color).multiplyScalar(.84+.3*hash(k,i,p[0]))
   const face=V(...b.q).sub(V(...a.q)).cross(V(...c.q).sub(V(...a.q)));if(face.dot(m)>0)pile.quad(a.q,b.q,c.q,e.q,[a.uv,b.uv,c.uv,e.uv],tone,m);else pile.quad(e.q,c.q,b.q,a.q,[e.uv,c.uv,b.uv,a.uv],tone,m)
  }
  last=loop
 })
}
// A few crossed cards of jagged leaves.
function leaves(pile,x,y,z,size,n=3){
 for(let i=0;i<n;i++){
  const a=rand()*Math.PI*2,t=(rand()-.5)*1.1,s=size*(.75+rand()*.5),u=V(Math.cos(a),(rand()-.5)*.35,Math.sin(a)).multiplyScalar(s),v=V(-Math.sin(a)*Math.cos(t),Math.sin(t)+.15,Math.cos(a)*Math.cos(t)).multiplyScalar(s*.72),o=V(x,y,z).add(V((rand()-.5)*size*.7,(rand()-.5)*size*.4,(rand()-.5)*size*.7))
  const p=(m,k)=>o.clone().addScaledVector(u,m).addScaledVector(v,k).toArray(),up=V((rand()-.5)*.5,1,(rand()-.5)*.5).normalize(),f=Math.floor(rand()*2)/2
  pile.quad(p(-1,-1),p(1,-1),p(1,1),p(-1,1),[[f,0],[f+.5,0],[f+.5,1],[f,1]],new T.Color([0x55703a,0x415c30,0x687f45][i%3]).multiplyScalar(.8+rand()*.45),up)
 }
}
function tree(bark,leaf,x,z,r,h,low,seed,dense=1.6){
 const tone=[0x75685a,0x685d53,0x7d7060][seed%3],bend=a=>[x+Math.sin(seed*2.1)*a*a*1.1,a*h,z+Math.cos(seed*1.7)*a*a*1.1]
 trunk(bark,[0,.02,.07,.28,.55,.8,1].map(a=>a<.07?[x,a*h-.05,z]:bend(a)),[r*1.3,r*1.12,r,r*.88,r*.66,r*.4,r*.1],tone,9)
 for(let i=0;i<6;i++){const a=i*1.047+seed+hash(i,seed,1)*.4;trunk(bark,[[x+Math.cos(a)*r*.55,.62,z+Math.sin(a)*r*.5],[x+Math.cos(a)*r*1.1,.12,z+Math.sin(a)*r*1.1],[x+Math.cos(a)*r*1.55,-.06,z+Math.sin(a)*r*1.55]],[r*.46,r*.3,r*.08],tone,6)}
 const n=Math.round(7*dense)
 for(let i=0;i<n;i++){
  const t=low+(1-low)*(i+rand()*.6)/n,o=bend(Math.min(.97,t)),a=i*2.4+seed,l=(1-t*.6)*(h*.23)*(.8+rand()*.5),tip=[o[0]+Math.cos(a)*l,o[1]+l*(.1+rand()*.3),o[2]+Math.sin(a)*l],mid=[o[0]+Math.cos(a+.15)*l*.5,o[1]+l*.02,o[2]+Math.sin(a+.15)*l*.5]
  trunk(bark,[o,mid,tip],[r*.3*(1.2-t),r*.2*(1.2-t),r*.05],tone,5)
  leaves(leaf,mid[0],mid[1]+.15,mid[2],l*.36,3);leaves(leaf,tip[0],tip[1],tip[2],l*.4,3);leaves(leaf,(mid[0]+tip[0])/2,(mid[1]+tip[1])/2+.1,(mid[2]+tip[2])/2,l*.36,2)
  const s=a+.9;leaves(leaf,mid[0]+Math.cos(s)*l*.3,mid[1]+.2,mid[2]+Math.sin(s)*l*.3,l*.36,2)
 }
 leaves(leaf,...bend(1),h*.075,4);leaves(leaf,...bend(.93),h*.085,4)
}
// Sagging plank walkway with rope rails between two points.
function bridge(wood,rope,a,b,sag,width=1.15){
 const at=t=>V(...a).lerp(V(...b),t).add(V(0,-sag*4*t*(1-t),0)),n=Math.round(V(...a).distanceTo(V(...b))/.42),side=V(b[2]-a[2],0,a[0]-b[0]).normalize()
 for(let i=0;i<n;i++){const p=at((i+.5)/n),q=at((i+.9)/n),m=box(wood,[0x8a6f55,0x7a6049,0x967b60,0x6d5641][i%4],p.x,p.y+(rand()-.5)*.05,p.z,.34,.07,width+rand()*.16);m.rotation.set(0,Math.atan2(-(q.z-p.z),q.x-p.x),(rand()-.5)*.1)}
 for(const s of [-1,1])for(const y of [0,.95])for(let i=0;i<n;i+=3){const o=side.clone().multiplyScalar(s*width*.52).add(V(0,y,0)),p=at(i/n).add(o),q=at(Math.min(1,(i+3)/n)).add(o);beam(rope,0x9b7a4d,p.toArray(),q.toArray(),.055);if(!y)beam(rope,0x8d6d44,p.toArray(),p.clone().add(V(0,.95,0)).toArray(),.035)}
}
export function forest(root,map,{turned,siteMarks,contacts,lights,spill,sky}){
 const rock=new Pile(),bark=new Pile(),leaf=new Pile(),blade=new Pile(),earth=new Pile(),wood=group(root),stone=group(root),paint=group(root)
 sky(root)
 // Ground: earth and leaf litter, worn to bare soil along the lanes and grassy between them.
 const GW=60,GD=64,big=lattice(),mid=lattice(),small=lattice(),pal={grass:[0x5d6a34,0x4f5c2d,0x6d7840],litter:[0x7d6c50,0x6c5c44,0x8d7b5c],dirt:[0x68563f,0x584833,0x786449]}
 const tint=(x,z)=>{const n=big(x*.13+9,z*.13+9)*.6+mid(x*.42,z*.42)*.4,m=small(x*1.3,z*1.3),lane=Math.exp(-(((Math.abs(Math.abs(x)-6.6)+2*big(z*.1,5)-1)/1.7)**2))*.32+(Math.abs(z)>21?.1:0),k=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)},pick=l=>new T.Color(l[0]).lerp(new T.Color(l[m>.5?1:2]),Math.abs(m-.5)*2)
  return pick(pal.litter).lerp(pick(pal.dirt),k((n+lane-.58)/.2)).lerp(pick(pal.grass),k((n+m*.3-.6)/.2)*(1-k((lane-.12)/.2)*.8))}
 const soil=p=>[p[0],p[2]],land=new Pile(),nx=72,nz=76
 {const at=(i,j)=>[(i/nx-.5)*GW,0,(j/nz-.5)*GD],col=[];for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const p=at(i,j);col.push(tint(p[0],p[2]))}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)for(const l of [[[i,j+1],[i+1,j+1],[i+1,j]],[[i,j+1],[i+1,j],[i,j]]])for(const [a,b] of l){const p=at(a,b),c=col[b*(nx+1)+a];land.p.push(...p);land.n.push(0,1,0);land.uv.push(p[0],p[2]);land.c.push(c.r,c.g,c.b)}}
 const slope=(l,r,t,b,h,out)=>{const T0=[[l,h,t],[r,h,t],[r,h,b],[l,h,b]],B0=[[l-out,.005,t-out],[r+out,.005,t-out],[r+out,.005,b+out],[l-out,.005,b+out]];const base=tint((l+r)/2,(t+b)/2);earth.quad(T0[3],T0[2],T0[1],T0[0],[3,2,1,0].map(i=>soil(T0[i])),base);for(let i=0;i<4;i++){const j=(i+1)%4,q=[T0[i],T0[j],B0[j],B0[i]];earth.quad(...q,q.map(soil),base.clone().multiplyScalar(.92))}}
 for(const s of [-1,1]){const e=.55;for(const q of [[[s*27,.4,-29],[s*27,.4,29],[s*(27-e),.005,29],[s*(27-e),.005,-29]],[[-27,.4,s*29],[27,.4,s*29],[27,.005,s*(29-e)],[-27,.005,s*(29-e)]]]){const n=V(...q[1]).sub(V(...q[0])).cross(V(...q[2]).sub(V(...q[0])));if(n.y<0)q.reverse();earth.quad(...q,q.map(soil),0x5d5038)}}
 // Cliffs and boulders.
 cliff(rock,88,29,0);cliff(rock,88,29,Math.PI);cliff(rock,90,27,Math.PI/2);cliff(rock,90,27,-Math.PI/2)
 // Two sprays of leaves side by side, each leaf drawn with a pale vein.
 const tufts=cutout(512,256,0x6d7a55,c=>{for(let q=0;q<2;q++)for(let i=0;i<150;i++){
  const a=rand()*6.283,r=Math.sqrt(rand())*100,x=128+q*256+Math.cos(a)*r*1.06,y=128+Math.sin(a)*r,l=11+rand()*11,w=l*(.3+rand()*.14),v=95+rand()*135|0
  c.save();c.translate(x,y);c.rotate(a+(rand()-.5)*1.5);c.fillStyle='rgb('+(v*.93|0)+','+v+','+(v*.72|0)+')';c.beginPath();c.moveTo(-l,0);c.quadraticCurveTo(0,-w*1.7,l,0);c.quadraticCurveTo(0,w*1.7,-l,0);c.fill();c.strokeStyle='rgba(255,255,220,.32)';c.lineWidth=1.2;c.beginPath();c.moveTo(-l,0);c.lineTo(l*.8,0);c.stroke();c.restore()}})
 // Four tufts of grass blades that bend over at the tips.
 const reed=cutout(512,128,0x8a9a58,c=>{for(let q=0;q<4;q++)for(let i=0;i<34;i++){
  const x=q*128+16+rand()*96,h=45+rand()*76,b=(rand()-.5)*44,w=2+rand()*2.4,v=130+rand()*125|0,tip=Math.max(q*128+3,Math.min(q*128+125,x+b));c.fillStyle='rgb('+v+','+v+','+(v*.72|0)+')';c.beginPath();c.moveTo(x-w,128);c.quadraticCurveTo(x-w+b*.1,128-h*.6,tip,128-h);c.quadraticCurveTo(x+w+b*.1,128-h*.6,x+w,128);c.fill()}})
 for(const b of map.boxes)if(b.k==='rock')boulder(rock,b)
 let n=0
 for(const b of map.boxes)if(b.k==='tree'||b.k==='bigtree')tree(bark,leaf,b.x,b.z,b.w*.5,b.k==='tree'?15+n%4*1.6:20,b.k==='tree'?.3:.5,n++)
 // The wood carries on above the cliffs.
 for(let i=0;i<30;i++){const a=i/30*Math.PI*2+rand()*.1,d=39+rand()*8,x=Math.cos(a)*d*1.02,z=Math.sin(a)*d*1.06;const l=new Pile(),k=new Pile();tree(k,l,x,z,.42,15+rand()*7,.42,i,1);const lift=8+rand()*7;for(const [from,to] of [[l,leaf],[k,bark]]){for(let q=1;q<from.p.length;q+=3)from.p[q]+=lift;for(const key of ['p','n','uv','c'])for(const v of from[key])to[key].push(v)}}
 // Grass grows in clumps, away from anything solid.
 for(let i=0;i<3600;i++){
  const x=(rand()-.5)*53,z=(rand()-.5)*57;if(big(x*.13+9,z*.13+9)<.42&&i%3)continue;if(map.boxes.some(b=>x>b.l-.25&&x<b.r+.25&&z>b.t-.25&&z<b.b+.25))continue
  const a=rand()*3.14,s=.16+rand()*.2,h=.13+rand()*.2,f=Math.floor(rand()*4)/4
  for(const t of [a,a+1.57]){const u=Math.cos(t)*s,v=Math.sin(t)*s;blade.quad([x-u,0,z-v],[x+u,0,z+v],[x+u,h,z+v],[x-u,h,z-v],[[f,0],[f+.25,0],[f+.25,1],[f,1]],new T.Color([0x74823f,0x5d6f33,0x968f58][i%3]).multiplyScalar(.75+rand()*.4),V(0,1,0))}
 }
 // Ferns at the foot of rocks and trees: arching fronds, knee high at most.
 for(const b of map.boxes)if(['rock','tree','bigtree','stump'].includes(b.k))for(let i=0,m=b.k==='rock'?9:3;i<m;i++){
  const e=Math.floor(rand()*4),u=rand()-.5,x=e<2?b.x+u*b.w:b.x+(e===2?1:-1)*(b.w/2+.16),z=e<2?b.z+(e?1:-1)*(b.d/2+.16):b.z+u*b.d;if(Math.abs(x)>26.4||Math.abs(z)>28.4)continue
  const size=.26+rand()*.2,turn=rand()*6;for(let k=0;k<7;k++){
   const a=turn+k*.9,c=Math.cos(a),s=Math.sin(a),color=new T.Color([0x4a6331,0x587139,0x3d552b][k%3]).multiplyScalar(.85+rand()*.35),at=(t,o)=>[x+c*size*t-s*o,.03+size*1.15*Math.sin(t*2.3)*.8,z+s*size*t+c*o]
   for(let j=0;j<3;j++){const p=j/3,q=(j+1)/3,w0=.075*(1-p*.8),w1=.075*(1-q*.95);blade.quad(at(p,-w0),at(q,-w1),at(q,w1),at(p,w0),[[.12,.02],[.12,.05],[.125,.05],[.125,.02]],color,V(0,1,0))}
  }
 }
 as('wood')
 const all={wood,paint,stone,root}
 for(const one of map.boxes){
  const [b,wood,paint,stone,root]=turned(one.k==='mound'?{...one,turn:0}:one,all.wood,all.paint,all.stone,all.root),{x,z,w,d,h}=b
  if(b.k==='mound')slope(b.l,b.r,b.t,b.b,h,.5)
  else if(b.k==='slab'){
   box(stone,0x746e64,x,.118,z,w,.236,d)
   for(let i=0;i<5;i++)for(let j=0;j<4;j++)box(stone,[0x9f937f,0x998b78,0xa49a89][(i+j*2)%3],x+(i-2)*w/5,h-.044,z+(j-1.5)*d/4,w/5-.018,.088,d/4-.018)
  }else if(b.k==='post'){
   box(wood,0x90704c,x,h/2,z,w-.09,h,d-.09)
   box(stone,0x746e64,x,.476,z,w,.312,d)
   for(const y of [.67,2.82]){
    box(paint,0x434843,x,y,z,w,.13,d)
    for(const s of [-1,1])box(paint,0xb8ae92,x,y,z+s*.204,.065,.068,.05)
   }
   for(const s of [-1,1])box(wood,0xb38e58,x+s*.155,1.72,z,.051,1.98,.395)
  }else if(b.k==='log'){
   const L=Math.max(w,d),g=group(wood,x,h/2,z)
   if(d>w)g.rotation.y=Math.PI/2
   cyl(g,0x513928,0,0,0,.908,L-.044,0,Math.PI/2)
   for(let i=0;i<12;i++){
    const a=i*Math.PI/6,f=group(g);f.rotation.x=a
    const split=(i*7%11-5)*.18,end=L/2-.04
    for(const s of [-1,1]){
     const mid=(split+s*end)/2,len=end-s*split
     box(f,[0x73533b,0x664633,0x805b3a,0x674a38][(i+s+1)%4],mid,.451,0,len-.018,.065,.216)
     box(f,0x513928,mid,.484,s*.046,len*.58,.014,.021)
    }
    if(i===2||i===10){
     cyl(f,0x5b402e,split,.46,0,.17,.124)
     cyl(f,0xbf9458,split,.522,0,.128,.018)
    }
   }
   for(const s of [-1,1]){
    for(let i=0;i<5;i++)cyl(g,[0xc59a5f,0x95663d,0xd5ac72,0x9f7542,0xbc9059][i],s*(L/2-.025+i*.004),0,0,.821-i*.156,.017,0,Math.PI/2)
    box(g,0x69462c,s*(L/2-.008),.192,-.167,.015,.29,.026,.62)
    for(let i=0;i<4;i++)box(g,i%2?0x758a42:0x576c33,-L*.19+i*.23,.467,s*.086,.26,.064,i%2?.16:.223)
   }
  }else if(b.k==='stump'){cyl(wood,0x6b5240,x,h*.45,z,w*.95,h*.9);cyl(wood,0xc9a873,x,h*.94,z,w*.86,.09);for(const r of [.62,.34])cyl(wood,r>.5?0xa98452:0xbf9b64,x,h*.945,z,w*r,.1);for(let i=0;i<5;i++){const a=i*1.26;beam(wood,0x5b4535,[x+Math.cos(a)*w*.36,.3,z+Math.sin(a)*w*.36],[x+Math.cos(a)*w*.58,.02,z+Math.sin(a)*w*.58],.2)}}
  else if(b.k==='table'){
   const g=group(wood,x,0,z),plank=[0x8f6b4a,0x80603f,0x9b7754]
   for(let i=-2;i<=2;i++)box(g,plank[(i+3)%3],0,h-.05,i*.166,w,.1,.157)
   box(g,0x77442a,0,.602,0,w-.38,.128,.105)
   for(const s of [-1,1]){
    const X=s*w*.35
    box(g,0x85502f,X,.959,0,.109,.123,.84)
    box(g,0x8b5330,X,.653,0,.118,.107,d-.069)
    for(const t of [-1,1]){
     beam(g,0x8b5330,[X,.378,t*.678],[X,.942,-t*.183],.102)
     box(g,plank[t+1],0,.75,s*(.676+t*.083),w,.088,.156)
     box(g,0x533625,X,.353,t*.668,.151,.066,.22)
     for(const y of [.604,.949])cyl(g,0x62655d,X+s*.059,y,t*(y>.8?.143:.28),.061,.04,0,Math.PI/2)
    }
   }
  }else if(b.k==='board'){
   for(const s of [-1,1]){box(wood,0x6d4c31,x+s*(w/2-.12),h/2+.1,z,.16,h-.2,.16);box(wood,0x6d4c31,x+s*(w/2-.12),.38,z,.14,.12,.34)}
   box(paint,0x155c2c,x,1.86,z,w-.1,2.1,.14);for(const [Y,q] of [[2.93,.12],[.79,.12]])box(wood,0x7f5a3a,x,Y,z,w,q,.22)
   const words=texture(512,360,(c,A,B)=>{c.fillStyle='#17672f';c.fillRect(0,0,A,B);for(let i=0;i<1800;i++){c.fillStyle='rgba('+(i%2?'255,255,255':'0,0,0')+',.05)';c.fillRect(rand()*A,rand()*B,6,6)}c.fillStyle='#eef6ee';c.textAlign='center';c.font='bold 40px monospace';c.fillText('NOT CURRENTLY',A/2,B*.47);c.fillText('CONNECTED TO A ROOM',A/2,B*.61)})
   const mat=new T.MeshLambertMaterial({map:words,emissive:0x17402a,emissiveIntensity:.5});plane(root,mat,x,1.86,z+.078,w-.16,2.02);plane(root,mat,x,1.86,z-.078,w-.16,2.02,Math.PI)
  }else if(b.k==='slide'){
   const g=group(paint,x,0,z-d/2),blue=0x3e6399,steel=0xabb9cd
   const at=t=>[1.59-1.36*t*t*(3-2*t),.82+t*(d-.92)]
   box(g,blue,0,1.53,.48,1.04,.132,.764)
   for(const s of [-1,1]){
    for(const u of [.13,.79]){
     box(g,0x46505a,s*.48,.97,u,.095,1.94,.105)
     box(g,blue,s*.48,.064,u,.192,.128,.202)
    }
    box(g,0xe4a344,s*.48,h-.053,.46,.105,.106,.776)
    box(g,blue,s*.48,1.722,.47,.084,.242,.6)
    box(g,0x46505a,s*.34,.13,d-.44,.087,.26,.11)
    beam(g,blue,[s*.43,.17,.78],[s*.43,1.1,1.66],.082)
   }
   for(let i=0;i<5;i++){
    box(g,steel,0,.254+i*.261,.129,.92,.076,.165)
    box(g,0x485361,0,.295+i*.261,.129,.824,.018,.096)
   }
   for(let i=0;i<12;i++){
    const [y,q]=at(i/12),[Y,Q]=at((i+1)/12)
    beam(g,steel,[0,y,q-.012],[0,Y,Q+.012],.87,.071)
    for(const s of [-1,1]){
     beam(g,blue,[s*.467,y+.08,q],[s*.467,Y+.08,Q],.097,.231)
     beam(g,0x739ac3,[s*.467,y+.19,q],[s*.467,Y+.19,Q],.099,.047)
    }
   }
  }
 }
 // The canopy has no solid box. Keep the trusses above the posts and the eaves over the slab.
 const slab=!map.own&&map.boxes.find(b=>b.k==='slab'),ridge=5.75,eave=slab?slab.w/2:1,L=slab?slab.d:1,fall=2.51/eave
 if(slab){
 for(const s of [-1,1]){
  const tilt=-s*Math.atan(fall),run=Math.hypot(eave,eave*fall)
  for(let i=0;i<12;i++){
   const t=(i+.5)/12*(eave-.064)
   for(let j=0;j<6;j++)box(wood,[0x7d6750,0x705b46,0x8a735a,0x655240][(i*3+j+(s>0?1:0))%4],s*t,ridge-t*fall+.075,(j-2.5)*L/6,run/12,.104,L/6-.012,0,0,tilt)
  }
  for(const t of [-1,1]){
   // Rake boards close the open ends of the roof planks.
   box(wood,0x714529,s*(eave/2-.035),ridge-eave*fall/2,t*(L/2-.077),run-.08,.21,.15,0,0,tilt)
   for(let j=1;j<6;j++)box(paint,0x4c463d,s*j*.86,ridge-j*.86*fall,t*(L/2-.032),.064,.063,.064)
  }
  box(wood,0x774c32,s*(eave-.092),3.22,0,.181,.267,L)
  box(wood,0x865933,s*4.7,3.16,0,.32,.32,L-.1)
  for(let i=-3;i<=3;i++)beam(wood,0x885731,[0,ridge-.1,i*1.28],[s*5.04,3.22,i*1.28],.152,.178)
 }
 box(wood,0x69412d,0,ridge+.045,0,.264,.207,L)
 for(const z of [-3.4,0,3.4]){
  box(wood,0x957146,0,3.121,z,9.68,.242,.228)
  box(wood,0x957146,0,4.4,z,.214,2.421,.212)
  for(const s of [-1,1]){
   beam(wood,0x96603c,[s*.07,3.23,z],[s*2.56,4.378,z],.142)
   beam(wood,0x744931,[s*2.56,4.378,z],[s*2.56,3.17,z],.13)
   box(paint,0x424844,s*4.7,3.137,z,.366,.237,.362)
   for(const t of [-1,1])box(paint,0xb5aa92,s*4.7,3.137,z+t*.183,.066,.069,.026)
  }
 }
 // Two caged bulbs high between the rafters, clear of the paths below.
 const bulbs=group(root)
 for(const z of [-1.68,1.68]){
  cyl(paint,0x433b34,0,5.125,z,.043,1.12)
  for(const y of [4.08,4.57])cyl(paint,0x493e32,0,y,z,.48,.083)
  cyl(bulbs,0xffdda0,0,4.32,z,.347,.46)
  for(const s of [-1,1])for(const t of [-1,1])box(paint,0x4d4233,s*.14,4.32,z+t*.14,.036,.48,.036)
  spill(root,0xffbd67,0,z,3.8,.74)
 }
 batch(bulbs,false,false,{basic:true})
 }
 // Treehouse around the big tree, with a ladder to the ground.
 for(const big1 of map.boxes.filter(b=>b.k==='bigtree')){
 const t=group(wood,big1.x,5.6,big1.z),red=[0x8a3a28,0x7a3222,0x984530]
 for(let i=0;i<11;i++)box(t,i%2?0x8a5b39:0x9a6843,(i-5)*.42,0,0,.39,.12,4.4);for(const s of [-1,1])for(const q of [-1,1])beam(t,0x6e4b31,[s*.5,-2,q*.5],[s*1.95,-.08,q*1.9],.17)
 for(let i=0;i<4;i++){const f=group(t);f.rotation.y=i*Math.PI/2;for(let j=0;j<9;j++){if(i===0&&(j===4||j===5))continue;box(f,red[(i+j)%3],(j-4)*.4,1.3,1.78,.385,2.5,.09)}if(i!==0){box(f,0x3b2018,0,1.6,1.8,1.05,.85,.1);for(const s of [-1,1]){box(f,0xe5b48a,s*.56,1.6,1.84,.1,1.02,.08);box(f,0xe5b48a,0,1.6+s*.48,1.84,1.2,.1,.08)}}box(f,0xe5b48a,0,.98-1.0,2.1,4.5,.1,.08);for(let j=-5;j<=5;j++)box(f,0x9a6843,j*.42,.42,2.14,.07,.85,.07);box(f,0x8a5b39,0,.88,2.14,4.4,.09,.11)}
 // Timber shutters, muntins and a sill under each treehouse window.
 for(let i=1;i<4;i++){
  const f=group(t);f.rotation.y=i*Math.PI/2
  box(f,0xba905d,0,1.6,1.862,.048,.86,.068)
  box(f,0xba905d,0,1.6,1.862,1.04,.048,.068)
  box(f,0x87572f,0,1.082,1.94,1.34,.086,.296)
  for(const s of [-1,1]){
   box(f,0x622e20,s*.887,1.6,1.869,.494,.995,.077)
   for(let j=-3;j<=3;j++)box(f,j%2?0x96452f:0x873620,s*.887,1.6+j*.119,1.927,.391,.098,.061,.26)
  }
 }
 for(const s of [-1,1])for(let i=0;i<6;i++){const m=box(t,i%2?0x7e3422:0x91402a,s*(.2+i*.38),3.68-i*.27,0,.46,.08,4.3);m.rotation.z=-s*.62}
 for(const s of [-1,1])beam(wood,0xa57a4c,[big1.x+s*.32,0,big1.z+2.75],[big1.x+s*.32,6.7,big1.z+2.2],.09);for(let i=0;i<15;i++)box(wood,0xb98a59,big1.x,.35+i*.42,big1.z+2.72-i*.036,.62,.06,.09)
 }
 if(!map.own){
 // Rope bridges over the sites, tied to platforms on the trees.
 const deck=(x,z,y)=>{for(let i=0;i<7;i++)box(wood,i%2?0x9a6843:0xa87450,x+(i-3)*.36,y,z,.33,.11,2.5);for(const s of [-1,1])for(const q of [-1,1])beam(wood,0x6e4b31,[x+s*.3,y-1.2,z+q*.3],[x+s*1,y-.08,z+q*1],.12)}
 deck(15.6,-1.6,6.4);deck(14,-15.6,6.1);deck(25.6,-19,6.6);deck(-14,-15.6,6.2)
 bridge(wood,wood,[15.4,6.45,-2.8],[14.1,6.15,-14.4],1.15);bridge(wood,wood,[15.2,6.15,-15.9],[24.4,6.65,-18.7],.95);bridge(wood,wood,[-20.6,5.7,-7.1],[-14.9,6.25,-14.6],.9);bridge(wood,wood,[-12.8,6.25,-15.5],[12.8,6.15,-15.5],2)
 }
 siteMarks(paint,map.sites,0xe0632f);contacts(root,map.boxes.filter(b=>!['mound','slab','tree','bigtree'].includes(b.k)))
 rock.mesh(root,surfaced(),true,{kind:'rock',size:1/.3,smooth:.35});bark.mesh(root,surfaced(),true,{kind:'bark',size:1.6});earth.mesh(root,surfaced(),false,{kind:'soil'})
 const floor=land.mesh(root,surfaced(),false,{kind:'soil'})
 // The live event remeshes the floor with the same colours on individual slabs.
 if(!map.own)root.userData.soil={floor,tint}
 leaf.mesh(root,foliage(tufts));blade.mesh(root,foliage(reed),false)
 batch(wood);batch(stone,true,false,{kind:'stone'});batch(paint,true,false,{kind:'metal'})
 // Leaves drift down through the light.
 const count=70,spots=new Float32Array(count*3),kin=Array.from({length:count},()=>[(rand()-.5)*50,rand()*9,(rand()-.5)*54,rand()*6,.35+rand()*.4]),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(spots,3))
 const moving=new T.Points(g,new T.PointsMaterial({color:0xa9b356,size:.075}));moving.frustumCulled=false;root.add(moving)
 const light={sky:0xe4ecdf,ground:0x8d8660,fill:1.95,sun:0xfff0cf,power:2.7,at:[-20,36,16]};lights(root,true,light)
 return {base:'day',roof:slab?[eave,L/2,ridge,fall]:null,fog:[0xb9c8bf,.0092],light,moving,tick(t){kin.forEach(([x,y,z,p,v],i)=>{spots[i*3]=x+Math.sin(t*.9+p)*.7;spots[i*3+1]=9-(9-y+t*v)%9;spots[i*3+2]=z+Math.cos(t*.7+p)*.7});g.attributes.position.needsUpdate=true}}
}
