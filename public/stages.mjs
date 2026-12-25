// Map art. buildStage makes the scenery for one map from its collision boxes.
import {as,T,V,cone,metal,dark,steel,gold,cream,panel,rand,group,shape,box,ball,cyl,beam,batch,texture,noise,plane,sign} from './kit.mjs'
import {MAPS} from './maps.mjs'
import {blockRay} from './sim.mjs'
import {forest} from './forest.mjs'
import {winterfest} from './noel.mjs'
import {stadium} from './stadium.mjs'
import {weathered} from './sky.mjs'
// A piece on a player map can be turned. Its art is drawn unturned inside groups that carry the turn.
function turned(b,...groups){
 if(!b.turn)return [b,...groups]
 const [w,d]=b.turn%2?[b.d,b.w]:[b.w,b.d];return [{...b,x:0,z:0,w,d,l:-w/2,r:w/2,t:-d/2,b:d/2},...groups.map(g=>{const o=group(g,b.x,0,b.z);o.rotation.y=b.turn*Math.PI/2;return o})]
}
// Pairs of buildings facing each other across a lane, for hanging lights between on player maps.
function gaps(map,k,most=9){
 const list=[],all=map.boxes.filter(b=>b.k===k)
 for(const a of all)for(const b of all){
  if(a===b||list.length>=most)continue
  for(const [lo,hi,t,e,flip] of [['l','r','t','b',0],['t','b','l','r',1]]){
   const gap=b[lo]-a[hi],from=Math.max(a[t],b[t]),to=Math.min(a[e],b[e]);if(gap<2||gap>12||to-from<1.5)continue
   const m=(from+to)/2,p=[a[hi],m],q=[b[lo],m],[A,B]=flip?[[m,p[0]],[m,q[0]]]:[p,q],y=Math.min(a.h,b.h,5.4)-.4
   if(blockRay(map,{x:A[0]+Math.sign(B[0]-A[0])*.1,y:3.6,z:A[1]+Math.sign(B[1]-A[1])*.1},{x:(B[0]-A[0])*.97,y:0,z:(B[1]-A[1])*.97},1)>=1&&list.length<most)list.push([A,B,y])
  }
 }
 return list
}
function siteMarks(map,sites,paint){
 for(let site of sites){
  let a=group(map,site.x,0,site.z)
  for(let s of [-1,1]){
   box(a,paint,0,.016,4.9*s,9.85,.015,.18)
   box(a,paint,4.9*s,.016,0,.18,.015,9.85)
   for(let i=0;i<14;i++)box(a,paint,i*.65-4.25,.012,4.55*s,.31,.012,.48,0,.44)
  }
 }
}
function contacts(scene,boxes){
 const contact=texture(128,128,(c,w,h)=>{
  for(let i=0;i<32;i++){
   c.fillStyle='rgba(14,21,31,'+.06*i/31+')';c.fillRect(i,i,w-i*2,h-i*2)
  }
 })
 let shadowMat=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false,opacity:.45})
 for(let b of boxes)if(b.k!=='wall'&&b.h>.5)plane(scene,shadowMat,b.x,.021,b.z,b.w+.97,b.d+.97,0,-Math.PI/2)
}
const plainSky=scene=>peaks(scene,0xfff6e5,0x758999,0x455563)
function peaks(scene,snow,rock,low){
 const P=[],C=[],I=[],nu=300,nv=20,dot=(i,j)=>{const s=Math.sin(i*127.1+j*311.7)*43758.5;return s-Math.floor(s)},s=k=>k*k*(3-2*k)
 const soft=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=s(x-i),v=s(y-j);return (dot(i,j)*(1-u)+dot(i+1,j)*u)*(1-v)+(dot(i,j+1)*(1-u)+dot(i+1,j+1)*u)*v}
 const crest=(x,z)=>{let h=0,a=.58,f=.019,k=1;for(let o=0;o<5;o++){const r=1-Math.abs(soft(x*f+o*17+40,z*f+o*31+40)*2-1);h+=a*r*r*k;k=Math.min(1,.35+r);a*=.46;f*=2.1}return h}
 for(let j=0;j<=nv;j++)for(let i=0;i<nu;i++){
  const a=i/nu*Math.PI*2,r=58+j/nv*56,x=Math.cos(a)*r,z=Math.sin(a)*r,up=s(Math.min(1,j/nv*1.35))
  P.push(x,-7+crest(x,z)*62*up*(j===nv?.7:1),z)
  if(j<nv){const e=(i+1)%nu,q=j*nu;I.push(q+i,q+nu+i,q+e,q+e,q+nu+i,q+nu+e)}
 }
 let g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals()
 const N=g.attributes.normal,sun=V(-.72,.57,-.42).normalize(),c=new T.Color(),d=new T.Color()
 for(let i=0;i<N.count;i++){
  const [x,y,z]=[P[i*3],P[i*3+1],P[i*3+2]],n=V(N.getX(i),N.getY(i),N.getZ(i)),grit=soft(x*.5,z*.5+y*.4),band=soft(y*.55+x*.03,z*.05)
  c.set(low).lerp(d.set(rock),s(Math.max(0,Math.min(1,(y-7+grit*7)/9)))).multiplyScalar(.78+.3*band+.16*grit)
  c.lerp(d.set(snow),s(Math.max(0,Math.min(1,(y-17+grit*9)/7)))*s(Math.max(0,Math.min(1,(n.y-.42+grit*.2)/.22))))
  c.multiplyScalar(.5+Math.max(0,n.dot(sun))*.74);C.push(c.r,c.g,c.b)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(C,3))
 const m=scene.userData.peaks=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}));m.userData.merged=true;scene.add(m)
}
function building(map,b){
 const {x,z,w,d,h,v}=b,roof=group(map,x,0,z)
 as(v===1?'sheet':'concrete');box(roof,v===1?0x8c9186:0xa6a297,0,h/2,0,w,h,d)
 as('concrete');box(roof,0x77766f,0,.41,0,w+.07,.82,d+.07)
 as('metal');box(roof,0x6f7672,0,h-.69,0,w+.04,1.34,d+.04)
 box(roof,metal,0,h,0,w+.38,.19,d+.38)
 box(roof,panel[v],0,h-1.48,0,w+.12,.5,d+.12)
 for(let i=0;i<4;i++){
  let face=group(roof);face.rotation.y=i*Math.PI/2
  let width=i%2?d:w,depth=(i%2?w:d)/2
  for(let j=-width/2+1.85;j<width/2-.4;j+=1.85){
   box(face,0x8b9192,j,h*.44,depth+.006,.021,h*.88,.014)
   for(let y of [1,2.92])for(let x of [-.12,.12])box(face,0x767e7f,j+x,y,depth+.026,.042,.038,.016)
  }
  // Frames that carry the wall, with a sloping foot, and pipes and fittings between them.
  for(let n=Math.max(2,Math.round(width/3)),j=1;j<n;j++){const x=(j/n-.5)*width;if(width>5&&!(i%2)&&x>-2.6&&x<width*.28+.9)continue;box(face,0x76848a,x,h/2,depth+.05,.2,h,.13);box(face,0x5a676d,x,.36,depth+.09,.34,.72,.2);box(face,0x5a676d,x,h-.42,depth+.09,.34,.5,.2)}
  drain(face,-width/2+.3,h,depth);if(width>4.5)wallLamp(face,i%2?width*.36:-.78,i%2?h-3.62:3.62,depth+.06)
  if(i===3&&width>6)ladder(face,width/2-.7,h,depth);if(i%2&&width>6)for(let y of [1.35,1.5])cyl(face,y>1.4?0xb56a38:0x59666d,-.4,y,depth+.1,.08,width-1.5,0,Math.PI/2)
  box(face,0x67747a,0,.8,depth+.032,width,.061,.075)
  box(face,0x54626a,0,h-1.76,depth+.039,width,.067,.078)
  for(let j=-width/2+.28;j<width/2-.12;j+=.4)box(face,0x546676,j,h-.62,depth+.034,.037,1.13,.054)
  for(let side of [-1,1])box(face,steel,side*(width/2-.08),h/2,depth+.03,.18,h,.12)
  if(i%2&&width>6){
   for(let j=-1;j<=1;j++){
    box(face,dark,j*1.49,h-2.6,depth+.035,1.38,1.14,.08)
    box(face,0x324b5d,j*1.49,h-2.6,depth+.08,1.24,.95,.05)
    // Reflected sky above the transom, with a darker band at the sill.
    box(face,0x7294a6,j*1.49,h-2.31,depth+.105,1.24,.32,.014)
    box(face,metal,j*1.49,h-2.5,depth+.121,1.26,.046,.028)
    for(const s of [-1,1])box(face,0x516974,j*1.49+s*.32,h-2.66,depth+.108,.52,.053,.016)
    box(face,steel,j*1.49,h-2.6,depth+.11,.05,.95,.05)
   }
   box(face,metal,0,h-3.22,depth+.09,4.7,.1,.23)
   for(const u of [-1.95,0,1.95])box(face,0x36454d,u,h-3.34,depth+.074,.115,.21,.134,.28)
   if(z===-12&&!b.own)sign(face,x<0?'A':'B',v===1?'#93502f':'#335c69','#fff6da',-3.45,2.6,depth+.14,2.1,3.45)
  }else if(width>5){
   box(face,metal,-.78,1.52,depth+.074,3.32,3.08,.13)
   box(face,steel,-.78,1.48,depth+.16,3.02,2.96,.074)
   for(let j=0;j<14;j++)box(face,0x35444c,-.78,.15+j*.212,depth+.204,3.02,.022,.025)
   box(face,metal,-.78,3.16,depth+.19,3.64,.13,.47)
   box(face,0xffe1a1,-.78,3.065,depth+.39,1.4,.068,.046)
   let label=b.own?'R':z<-17?(x<0?'A':'B'):z>10?(x<0?'01':'02'):'R'
   sign(face,label,v===1?'#93502f':'#335c69','#fff8e6',width*.28,1.98,depth+.1,1.53,2.13)
   box(face,panel[v],width*.28,.43,depth+.07,1.53,.82,.07)
  }else{
   for(let j=0;j<2;j++)cyl(face,j?panel[v]:steel,-width/2+.45+.23*j,h*.44,depth+.1,.16,h*.88)
   box(face,0x374651,.35,1.5,depth+.06,1.15,1.47,.2)
   for(let j=0;j<6;j++)box(face,metal,.35,1.12+j*.14,depth+.173,.98,.067,.045)
  }
 }
 as('concrete');parapet(roof,w,d,h,0x86857d,metal);as('metal')
 for(let s of [-1,1]){const x=s*(w/2-1.5);box(roof,0x5b676d,x,h+.25,d*.24,1.5,.5,1.2);box(roof,0x8fb4c4,x,h+.53,d*.24,1.3,.08,1);cyl(roof,0x8d989c,x,h+.62,-d*.26,.42,1.1);shape(roof,cone,metal,x,h+1.3,-d*.26,.72,.34,.72)}
 let unit=group(roof,.8,h,0)
 box(unit,0x929e9a,0,.49,0,2.46,1,1.8)
 for(let s of [-1,1]){
  for(let j=0;j<7;j++)box(unit,metal,0,.2+j*.1,s*.92,2,.055,.04)
  cyl(unit,dark,s*.65,1.04,0,.8,.09)
 }
 if(v===1){
   cyl(roof,steel,-1.7,h+1.8,0,.062,3.6)
   for(let i=0;i<4;i++)box(roof,metal,-1.7,h+2.2+i*.35,0,1.6-i*.2,.045,.055)
 }
}
// Building parts shared by the towns: a wall lamp, a drainpipe, a ladder and a roof edge.
// Record a pool of reflected light before batch removes its source.
function spill(g,color,x,z,r,strength){
 const p=g.localToWorld(V(x,0,z))
 while(g.parent&&!g.parent.isScene)g=g.parent
 const list=g.userData.spill??=[]
 list.push([p.x,p.z,new T.Color(color),r,strength])
}
function wallLamp(f,x,y,z,glow=0xffe1a1){
 spill(f,glow,x,z+.75,2.75,.42)
 box(f,metal,x,y,z+.05,.26,.12,.1);box(f,metal,x,y+.05,z+.2,.34,.06,.3);box(f,glow,x,y,z+.22,.24,.05,.2)}
function drain(f,x,h,z,color=0x59666d){cyl(f,color,x,h/2,z+.09,.13,h);for(let y=.7;y<h;y+=1.5)box(f,metal,x,y,z+.06,.22,.07,.14);box(f,color,x,h-.12,z+.1,.3,.26,.24)}
function ladder(f,x,h,z,color=steel){for(const s of [-1,1])cyl(f,color,x+s*.24,h/2+.5,z+.17,.055,h+.7);for(let y=.4;y<h;y+=.36)box(f,color,x,y,z+.17,.48,.045,.045);for(let y=1;y<h;y+=1.7)for(const s of [-1,1])box(f,color,x+s*.24,y,z+.08,.05,.05,.2)}
function parapet(g,w,d,h,color,cap){for(const s of [-1,1]){box(g,color,0,h+.28,s*(d/2-.08),w+.12,.56,.2);box(g,color,s*(w/2-.08),h+.28,0,.2,.56,d-.2);box(g,cap,0,h+.59,s*(d/2-.08),w+.26,.1,.34);box(g,cap,s*(w/2-.08),h+.59,0,.34,.1,d-.1)}}
// Small things on the ground against walls and rocks. All of it is too low to matter to feet or bullets.
const stoneGeo=new T.IcosahedronGeometry(.5,0)
function litter(root,map){
 const id=map.theme,g=group(root),tones={relay:[0x7c7a72,0x8d887c,0x69675f],afterglow:[0x2b2d38,0x3a3040,0x24303c],dreadhold:[0x7c8580,0x8d958f,0x656e69],gtforest:[0x6c6a70,0x7c7880,0x585660],winterfest:[0xe4ebf5,0xd3deec,0xc3cfe0],stadium:[0xe8eef6,0xd6dfea,0xbfcbd9]}[id]
 for(const b of map.boxes)if(b.h>1.2&&!['post','board','slide'].includes(b.k))for(let i=0;i<4;i++){
  const long=i%2?b.d:b.w,out=(i%2?b.w:b.d)/2,n=Math.min(9,Math.round(long*.55)),a=i*Math.PI/2
  for(let j=0;j<n;j++){
   const u=(rand()-.5)*(long-.3),v=out+.07+rand()*rand()*.5,x=b.x+u*Math.cos(a)+v*Math.sin(a),z=b.z-u*Math.sin(a)+v*Math.cos(a),s=.05+rand()*rand()*.2,k=rand()
   if(Math.abs(x)>26.8||Math.abs(z)>28.8)continue
   if(k<.62||id==='dreadhold'&&k<.85||id==='winterfest'||id==='stadium')shape(g,stoneGeo,tones[j%3],x,s*.28,z,s*1.3,s*.8,s,rand()*3,rand()*3,0)
   else if(id==='afterglow'){if(k<.82)box(g,[0xb9b2a4,0x9a5a6c,0x5c8794][j%3],x,.012,z,.16,.012,.22,0,rand()*3);else{cyl(g,[0xa5313f,0x3f8f9c,0xb89a3e][j%3],x,.045,z,.075,.16,Math.PI/2,rand()*3)}}
   else for(let q=0;q<4;q++){const c=rand()*6.3,t=.1+rand()*.2;shape(g,cone,id==='gtforest'?[0x55752f,0x6d8a38,0x43642c][q%3]:id==='dreadhold'?0x4c6b4c:[0x7a7f48,0x8c8850][q%2],x+Math.cos(c)*.06,t*.45,z+Math.sin(c)*.06,.035,t,.035,Math.sin(c)*.45,0,-Math.cos(c)*.45)}
  }
 }
 batch(g,false)
}
function cargo(g,b){
 const {x,z,w,d,h,k,v}=b,a=group(g,x,0,z)
 if(k==='container'){
  as('metal');const rib=v===1?0x8c4429:0x2d5360,rail=0x8f9591
  box(a,rib,0,h/2,0,w-.28,h-.16,d-.22)
  for(let i=0,n=Math.floor(w/.29);i<n;i++){
   const u=((i+.5)/n-.5)*(w-.4)
   box(a,panel[v],u,h-.07,0,.16,.12,d-.22)
   for(const s of [-1,1])box(a,panel[v],u,h/2,s*(d/2-.1),.16,h-.26,.11)
  }
  for(const s of [-1,1]){
   const f=group(a),end=group(a)
   f.rotation.y=s>0?0:Math.PI;end.rotation.y=s*Math.PI/2
   const side=d/2,face=w/2
   for(const y of [.09,h-.09]){
    box(f,steel,0,y,side-.09,w,.18,.18)
    box(end,steel,0,y,face-.09,d-.36,.18,.18)
    for(const j of [-1,1]){
     box(f,metal,j*(w/2-.12),y,side-.1,.24,.18,.2)
     box(f,dark,j*(w/2-.12),y,side-.012,.13,.062,.022)
    }
   }
   for(const j of [-1,1]){
    box(f,steel,j*(w/2-.1),h/2,side-.1,.2,h-.36,.18)
    box(f,dark,j*w*.23,.15,side-.028,.32,.14,.05)
    // Galvanised collars and scuffed paint around the fork pockets.
    for(const t of [-1,1])box(f,0x828781,j*w*.23+t*.171,.15,side-.021,.024,.146,.037)
    box(f,0x939894,j*w*.23,.228,side-.018,.363,.026,.033)
    for(const y of [.36,h-.36])for(const t of [-1,1])box(f,0x9da3a4,j*(w/2-.1)+t*.048,y,side-.012,.03,.033,.024)
    box(f,gold,j*w*.4,.09,side-.013,.22,.072,.024)
    const u=j*(d-.34)/4
    box(end,dark,u,h/2,face-.135,d/2-.16,h-.36,.08)
    box(end,panel[v],u,h/2,face-.11,d/2-.21,h-.42,.07)
    for(let r=1;r<=4;r++)box(end,rib,u,.22+(h-.44)*(r-.5)/4,face-.075,d/2-.35,.16,.025)
    for(const y of [.42,h/2,h-.42])box(end,steel,j*(side-.23),y,face-.055,.22,.105,.09)
    for(const t of [-1,1]){
     const bar=u+t*d*.098
     cyl(end,rail,bar,h/2,face-.04,.052,h-.28)
     for(const y of [.24,.79,h-.24])box(end,metal,bar,y,face-.036,.092,.084,.07)
     box(end,rail,bar-t*.085,.72,face-.018,.21,.038,.032)
    }
   }
   sign(f,'// RELAY',v===1?'#7c3b24':'#28495a','#fff4dc',0,h*.57,side-.033,w*.52,.7)
   box(f,gold,-w*.36,h*.78,side-.034,.47,.27,.03)
   for(let j=0;j<4;j++)box(f,metal,-w*.36+.103*(j-1.5),h*.78,side-.012,.048,.23,.018,0,0,-.38)
   for(let j=0;j<3;j++)box(f,cream,w*.36,h*.75-j*.106,side-.034,.49-.068*j,.038,.018)
  }
  return
 }
 as('wood')
 // Fork pockets below a slatted case. Straps wrap over the lid.
 box(a,0x60432d,0,h/2,0,w-.24,h-.34,d-.24)
 for(let i=0;i<8;i++)box(a,i%3?0xb48b59:0xc69b69,0,h-.086,(i-3.5)*d/8,w-.12,.11,d/8-.012)
 for(const j of [-1,0,1])for(const t of [-1,0,1])box(a,0x735134,j*(w/2-.16),.09,t*(d/2-.16),.27,.18,.27)
 sides(g,b,(f,W,dep,i)=>{
  const z=dep-.08
  for(let j=0;j<7;j++)box(f,[0xa47a4c,0xb89160,0xc69a63][(i+j*2)%3],(j-3)*(W-.2)/7,h/2,z-.04,(W-.2)/7-.013,h-.34,.09)
  for(const y of [.21,h-.1])box(f,0x896340,0,y,z,W,.16,.13)
  for(const s of [-1,1]){
   box(f,0x805c3b,s*(W/2-.09),h/2,z,.16,h-.32,.14)
   box(f,metal,s*W*.355,h/2+.065,z+.045,.08,h-.14,.048)
   if(i<2)box(f,metal,s*W*.355,h-.019,0,.08,.038,dep*2)
   for(const y of [.21,h-.1])box(f,0xa3a4a0,s*W*.355,y,z+.061,.13,.093,.036)
   box(f,0x936a40,s*W*.16,h*.5+.04,z+.005,.115,Math.hypot(W*.29,h-.53),.086,0,0,-s*Math.atan2(W*.29,h-.53))
  }
  // A pair of stencilled up arrows on the opposite side of the shipping label.
  for(const s of [-1,1]){
   const u=W*.195+s*.075
   box(f,0x3b2b1c,u,h*.69,z+.058,.033,.146,.018)
   for(const t of [-1,1])box(f,0x3b2b1c,u+t*.024,h*.69+.048,z+.058,.026,.076,.018,0,0,t*.71)
  }
  box(f,0x3b2b1c,W*.195,h*.69-.092,z+.058,.283,.027,.018)
  box(f,cream,-W*.19,h*.65,z+.058,.42,.28,.024)
  for(let j=0;j<9;j++)box(f,dark,-W*.19+(j-4)*.036,h*.67,z+.074,j%3?.013:.029,.113,.01)
  box(f,dark,-W*.19,h*.65-.088,z+.074,.32,.024,.01)
 })
}
function antenna(g,x,z,h,dish){
 as('metal')
 let a=group(g,x,0,z)
 for(let s of [-1,1])for(let t of [-1,1]){
  beam(a,steel,[s*1.45,0,t*1.45],[s*.68,h,t*.68],.17)
  for(let i=0;i<8;i++){
   let w=1.45-i*.09625,y=h*i/8
   beam(a,i%2?0xc45d3e:cream,[s*w,y,t*w],[-s*(w-.096),y+h/8,t*(w-.096)],.102)
   beam(a,i%2?0xc45d3e:cream,[s*w,y,t*w],[s*(w-.096),y+h/8,-t*(w-.096)],.102)
  }
 }
 box(a,metal,0,h,0,3.8,.21,3.8)
 if(!dish){
  cyl(a,0xc94625,0,h+3,0,.22,6)
  for(let i=0;i<3;i++)box(a,cream,0,h+1+i*1.55,0,3.6,.22,.25)
  ball(a,0xff5333,0,h+6,0,.36,.36,.36)
 }else{
  let bowl=group(a,0,h+2.4,0)
  bowl.rotation.order='YXZ';bowl.rotation.y=x<0?.65:-.62;bowl.rotation.x=z<0?-.63:-2.48
  cyl(a,steel,0,h+1.2,0,.8,2.4)
  for(let i=0;i<24;i++){
   let f=group(bowl);f.rotation.z=i*Math.PI/12
   for(let j=0;j<3;j++){
    let r=1.95*(j+.5),height=r*r*.06
    box(f,i%2?0xc8d2cf:0xd8ddd7,r,0,height,2.4,.53*(j+1),.21,0,-Math.atan(r*.12))
   }
   beam(f,steel,[0,0,-.34],[5.8,0,1.75],.12)
   if(i%8===0)beam(f,metal,[5.7,0,2],[0,0,5],.084)
  }
  cyl(bowl,metal,0,0,5,.56,1,Math.PI/2)
 }
}
function terrain(scene,{boxes,sites}){
 let map=group(scene)
 paving(scene,'asphalt',0x7d7c77)
 let paint=0xc79a45
 as('asphalt')
 for(let s of [-1,1]){
   for(let x of [3.78,16.98])box(map,paint,s*x,.006,10,.088,.009,29)
   for(let z=-26;z<27;z+=2.2)box(map,cream,24.85*s,.006,z,.11,.009,1.34)
   for(let j=0;j<9;j++)box(map,0xe4c692,s*(2+j*.55),.009,20.4,.27,.01,1.08,0,-.34)
   for(let i=0;i<2;i++){
    let f=group(map);f.rotation.y=(s<0?Math.PI:0)+i*Math.PI/2
    let z=i?27:29;as('concrete')
    for(let j=-26;j<27;j+=4){
     box(f,0x818b8f,j,2.55,z,.29,5.34,.45)
     box(f,0x34434b,j,5.55,z,.075,1.43,.08)
     if(j%12===-2||j%12===2){
      box(f,steel,j,6.2,z,.16,3.3,.16)
      box(f,metal,j,7.74,z-.38,.39,.17,.91)
      box(f,0xffebc4,j,7.64,z-.55,.34,.055,.55)
     }
    }
    for(let y of [5.2,5.62,6.04])box(f,metal,0,y,z,55,.035,.035)
    box(f,steel,0,.52,z,55,1.04,.2)
    box(f,0xb56a38,0,3.55,z,55,.3,.12)
    box(f,metal,0,4.96,z,56,.17,.26)
    if(i===1)sign(f,'RELAY   //   07','#384859','#f3ece2',0,2.37,z-.14,3.65,1.1,Math.PI)
   }
 }
 siteMarks(map,sites,paint)
 contacts(scene,boxes)
 for(let b of boxes){
  if(b.k==='wall'){as('concrete');box(map,0xa09e95,b.x,b.h/2,b.z,b.w,b.h,b.d)}
  else{const [q,g]=turned(b,map);(q.k==='base'?building:cargo)(g,q)}
 }
 let far=group(scene);as('plain')
 for(let i=0;i<110;i++){
   let a=rand()*Math.PI*2,r=44+rand()*17,x=r*Math.cos(a),z=r*Math.sin(a),h=5+rand()*10
   cyl(far,0x443e35,x,h*.32,z,.38,h*.64)
   for(let k=0;k<6;k++)shape(far,cone,k%2?0x2b3d33:0x24352d,x+(rand()-.5)*.2,h*(.36+.12*k),z+(rand()-.5)*.2,h*(.44-.062*k),h*.27,h*(.44-.062*k),(rand()-.5)*.12,rand()*3,(rand()-.5)*.12)
 }
 antenna(far,12,-36,11,true);antenna(far,-19,37,12,true)
 antenna(far,-26,-31,18,false);antenna(far,33,13,16,false);antenna(far,0,36,16,false)
 for(let i=0;i<4;i++){
  let x=i%2?32:-32,z=i>1?18:-16
  box(far,0x8c9da6,x,4,z,7,8,9)
  box(far,0x374850,x,7,z,7.2,1,9.2)
  for(let y=0;y<3;y++)box(far,0x486073,x,9+y*1.4,z,4-y,1.5,4-y)
 }
 for(let s of [-1,1])for(let j=0;j<2;j++){
  const cable=u=>[32*s,14-17*u*(1-u)+j*.33,u*54-27]
  for(let i=0;i<20;i++)beam(far,metal,cable(i/20),cable((i+1)/20),.046)
 }
 batch(far,false);batch(map)
}
function lights(scene,shadows,o={}){
 const {sky=0xddeeff,ground=0xe4d3bd,fill=2.03,sun:color=0xffddaa,power=2.88,at=[-27,36,-18]}=o
 let hemi=new T.HemisphereLight(sky,ground,fill);scene.add(hemi)
 let sun=new T.DirectionalLight(color,power);sun.position.set(...at)
 sun.castShadow=shadows
 if(shadows){
  sun.shadow.mapSize.set(4096,4096);sun.shadow.normalBias=.022;sun.shadow.bias=-.0002
  Object.assign(sun.shadow.camera,{left:-42,right:42,bottom:-40,top:40,near:.1,far:114})
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true
 }
 scene.add(sun);scene.userData.lit={hemi,sun}
 return {hemi,sun}
}
function paving(root,kind,color){const g=group(root);as(kind);shape(g,new T.PlaneGeometry(),color,0,0,0,60,64,1,-Math.PI/2);batch(g,false,false,{even:true});as('')}
function lamp(root,color,x,y,z,power,reach=15){
 const l=new T.PointLight(color,power,reach);l.position.set(x,y,z);root.add(l);return l
}
// Runs draw(face,width,depth,i) on all four sides of a box, with the face looking along +z.
function sides(g,b,draw){
 for(let i=0;i<4;i++){
  const f=group(g,b.x,0,b.z);f.rotation.y=i*Math.PI/2
  draw(f,i%2?b.d:b.w,(i%2?b.w:b.d)/2,i)
 }
}

const neon=[0xff2e88,0x19d9ff,0x9b5cff,0xffa62e],neonCss=['#ff4f9c','#4fe4ff','#b98aff','#ffbf5e']
const boards=new Map()
function neonSign(g,str,v,x,y,z,w,h){
 const key=str+v+w+h
 if(!boards.has(key)){
  const tall=h>w*1.4,t=texture(tall?128:Math.ceil(160*w/h),tall?Math.ceil(128*h/w):160,(c,W,H)=>{
   c.fillStyle='#0b0c16';c.fillRect(0,0,W,H)
   c.strokeStyle=c.shadowColor=neonCss[v];c.shadowBlur=14;c.lineWidth=5;c.strokeRect(9,9,W-18,H-18)
   c.textAlign='center';c.textBaseline='middle'
   const put=(s,a,b,size,max)=>{
    c.font='bold '+size+'px Arial';c.shadowBlur=22;c.fillStyle=neonCss[v];c.fillText(s,a,b,max)
    c.shadowBlur=6;c.fillStyle='#fffaf5';c.globalAlpha=.82;c.fillText(s,a,b,max);c.globalAlpha=1
   }
   if(tall){const step=(H-40)/str.length;[...str].forEach((s,i)=>put(s,W/2,24+step*(i+.5),Math.min(82,step*.92),W*.7))}
   else put(str,W/2,H/2+4,92,W*.84)
  })
  boards.set(key,new T.MeshBasicMaterial({map:t}))
 }
 shape(g,new T.PlaneGeometry(),boards.get(key),x,y,z,w,h,1)
}
const shopNames=['NOODLES','ARCADE','HOTEL','PAWN 24H','RAMEN','CLUB 9','KARAOKE','TATTOO','REPAIR','SUSHI','LOANS','DINER']
let shopAt=0
// What you see through a shop window: a lit room with shelves, goods, lamps and a counter, a little out of focus.
let rooms
function room(i){
 rooms??=[0,1,2].map(n=>new T.MeshBasicMaterial({map:texture(256,384,(c,w,h)=>{
  const wall=[['#6e4a2a','#d79a55'],['#3d4f55','#93b3b4'],['#5c4634','#c9a273']][n],g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,wall[1]);g.addColorStop(.35,wall[0]);g.addColorStop(1,'#1d1512');c.fillStyle=g;c.fillRect(0,0,w,h);c.filter='blur(1.6px)'
  for(let j=0;j<4;j++){const y=118+j*52;c.fillStyle='rgba(20,13,9,.75)';c.fillRect(10,y,w-20,6);for(let x=16;x<w-26;){const a=8+rand()*15,k=14+rand()*24;c.fillStyle=['#8c4b32','#b59a6a','#4c5f55','#a8a294','#6e3b3b','#38475a'][rand()*6|0];c.globalAlpha=.85;c.fillRect(x,y-k,a,k);c.fillStyle='#fff2d0';c.globalAlpha=.22;c.fillRect(x+1,y-k,2,k);x+=a+2+rand()*9}c.globalAlpha=1}
  c.fillStyle='#2a1c14';c.fillRect(0,318,w,66);c.fillStyle='#6d4b30';c.fillRect(0,312,w,9)
  // Someone stands at the counter in one of them.
  if(n!==1){const x=70+n*50;c.fillStyle='#17110f';c.beginPath();c.ellipse(x,214,17,21,0,0,7);c.fill();c.beginPath();c.ellipse(x,292,38,62,0,0,7);c.fill()}
  for(const x of [58,196]){const r=c.createRadialGradient(x,48,2,x,48,92);r.addColorStop(0,'#fff6dc');r.addColorStop(.12,'rgba(255,226,160,.75)');r.addColorStop(1,'rgba(255,200,120,0)');c.fillStyle=r;c.fillRect(0,0,w,170);c.fillStyle='#1c1512';c.fillRect(x-1,0,3,34)}
  c.filter='none';c.fillStyle='rgba(190,215,235,.1)';c.beginPath();c.moveTo(20,h);c.lineTo(120,0);c.lineTo(180,0);c.lineTo(80,h);c.fill()
 })}))
 return rooms[i%3]
}
function shop(solid,glow,root,b){
 const {x,z,w,d,h,v}=b,tone=[0x6b4a40,0x86827a,0x6d6f70,0x62514a][v]
 as(['brick','plaster','concrete','brick'][v]);box(solid,tone,x,h/2,z,w,h,d)
 as('concrete');box(solid,0x5a5852,x,h,z,w+.34,.3,d+.34);box(solid,0x4a4a48,x,.3,z,w+.1,.6,d+.1)
 box(solid,0x67645d,x,h-.46,z,w+.16,.14,d+.16);box(solid,0x67645d,x,3.42,z,w+.13,.13,d+.13);as('metal')
 sides(solid,b,(f,width,depth,i)=>{
  const lit=group(glow,x,0,z);lit.rotation.y=f.rotation.y
  for(let s of [-1,1])box(f,0x1c1f2a,s*(width/2-.1),h/2,depth+.03,.22,h,.1)
  // Street level: a lit window, a shutter or bare wall with pipes.
  const kind=width<5?2:Math.floor(rand()*2.4)
  if(kind===0){
   const n=Math.floor((width-1.4)/1.5)
   for(let j=0;j<n;j++){
    const a=(j-(n-1)/2)*1.5
    box(f,0x171a24,a,1.6,depth+.04,1.42,2.1,.08)
    const tint=j%3===1?0xa9c4c6:0xe8b070
    shape(f,new T.PlaneGeometry(),room(j+i+v),a,1.65,depth+.096,1.24,1.8,1)
    spill(lit,tint,a,depth+.52,2.48,.61)
    for(let k=0;k<2;k++)box(f,0x3a3432,a,2.5-k*.09,depth+.11,1.25,.049,.045,.31)
    box(f,0x171a24,a,1.9,depth+.1,1.24,.05,.05)
   }
   box(f,[0x6b2b30,0x2f4f55,0x47433f,0x7a5a34][v],0,2.95,depth+.34,width-1.1,.09,.66,.32)
   for(let j=0;j<(width-1.1)/.6-1;j+=2)box(f,0xd9d5da,-width/2+.86+j*.6,2.965,depth+.35,.3,.09,.66,.32)
  }else if(kind===1){
   box(f,0x171a24,0,1.5,depth+.05,3.4,3,.12)
   for(let j=0;j<15;j++)box(f,j%2?0x596072:0x474d5e,0,.14+j*.19,depth+.12,3.06,.17,.05)
   box(lit,neon[(v+2)%4],0,3.02,depth+.13,3.2,.06,.06)
   spill(lit,neon[(v+2)%4],0,depth+.66,3.36,.82)
   for(const s of [-1,1]){
    box(f,0x343545,s*1.565,1.5,depth+.13,.092,2.93,.094)
    box(f,0xb2a99b,s*.94,.49,depth+.154,.29,.058,.06)
   }
   box(f,0x8f3f60,.7,1.1,depth+.15,.9,.5,.012,0,0,.2);box(f,0x3f8797,-.6,1.4,depth+.15,1,.34,.012,0,0,-.16)
  }else{
   for(let j=0;j<3;j++)cyl(f,0x565d70,-width/2+.4+j*.22,h/2,depth+.08,.11,h-.5)
   box(f,0x2b3040,width*.2,1.3,depth+.07,.8,1.2,.2);box(lit,0x6dff9d,width*.2+.24,1.7,depth+.18,.08,.08,.02)
  }
  // Flats above, some with the lights on.
  for(let y=4.15;y<h-.8;y+=1.35)for(let j=-width/2+.95;j<width/2-.6;j+=1.42){
   box(f,0x1b1e29,j,y,depth+.03,.98,.94,.07)
   const on=rand()
   if(on<.42)box(lit,on<.3?0xb98a55:on<.36?0x8fa0a8:0x7d6a52,j,y,depth+.055,.82,.78,.05)
   else box(f,0x1d252e,j,y,depth+.055,.82,.78,.05)
   box(f,0x242632,j,y-.432,depth+.095,1.04,.07,.131)
   box(f,0x252535,j-.12,y,depth+.086,.04,.776,.032)
   if(rand()<.24){box(f,0x858b97,j,y-.72,depth+.25,.82,.42,.4);box(f,0x3a3f4b,j,y-.72,depth+.46,.6,.3,.02)
    for(let k=-2;k<=2;k++)box(f,0x818994,j,y-.72+k*.054,depth+.473,.566,.018,.016)
   }
  }
  // Floor bands, sills, drainpipes, and a fire escape on the taller sides.
  for(let y=4.75;y<h-.7;y+=1.35)box(f,0x2c3042,0,y+.07,depth+.05,width-.3,.09,.16)
  drain(f,-width/2+.32,h,depth,0x3b4052);wallLamp(f,width/2-1.1,2.75,depth+.04,0xffd08a)
  for(let j=-width/2+.5;j<width/2-.3;j+=.62)box(f,0x343848,j,h-.13,depth+.13,.16,.26,.22)
  if(i%2&&width>6&&h>6)for(let y of [4.35,5.7]){
   box(f,0x1b1e29,-.9,y,depth+.36,2.5,.06,.7);for(let j=0;j<9;j++)box(f,0x2f3444,-2.1+j*.3,y+.42,depth+.69,.035,.8,.035);box(f,0x3a4054,-.9,y+.84,depth+.69,2.5,.05,.05)
   for(const s of [-1,1]){beam(f,0x2f3444,[-.9+s*1.15,y-.5,depth+.03],[-.9+s*1.15,y,depth+.62],.05);box(f,0x3a4054,-.9+s*1.23,y+.84,depth+.36,.05,.05,.7)}
  }
  const name=shopNames[shopAt++%shopNames.length]
  if(i%2===0||width>7)neonSign(f,name,(v+i)%4,0,3.86,depth+.2,Math.min(width-1.6,name.length*.52),.8)
  if(i===0||i===3){
   const g=group(f,width/2-.62,0,depth+.12);box(g,0x171a24,0,3.35,0,.12,2,.1)
   neonSign(g,['BAR','OPEN','24H','LIVE'][v],(v+1)%4,0,3.35,.1,.62,1.9)
  }
 })
 {const top=group(solid,x,0,z);as('concrete');parapet(top,w,d,h+.1,0x5f5b55,0x3b3a38);as('wood')
  const X=w*.24,Z=d*.25;for(const s of [-1,1])for(const t of [-1,1])cyl(top,0x232734,X+s*.55,h+.65,Z+t*.55,.09,1.3);cyl(top,0x6b5144,X,h+1.95,Z,1.7,1.5);for(const y of [1.45,1.95,2.45])cyl(top,0x2b2f3c,X,h+y,Z,1.76,.07);shape(top,cone,0x3a3140,X,h+3,Z,1.95,.65,1.95)}
 as('metal');const unit=group(solid,x+w*.18,h,z-d*.16)
 box(unit,0x6a7080,0,.5,0,1.9,1,1.5);cyl(unit,0x2a2e3a,0,1.03,0,1.1,.12)
 cyl(solid,0x6a7080,x-w*.28,h+1.4,z,.07,2.8);box(glow,0xff3b4d,x-w*.28,h+2.85,z,.14,.14,.14)
}
function street(solid,glow,b){
 const {x,z,w,d,h,k,v}=b,long=d>w,g=group(solid,x,0,z),l=group(glow,x,0,z)
 const glass=0x101725,rubber=0x12131b,chrome=0x969faa
 if(k==='van'){
  as('metal');const paint=[0xa3a5a2,0x6e2b2b,0x35505c,0x8a8272][v],W=w/2,D=d/2,light=neon[(v+1)%4]
  box(g,rubber,0,.46,0,w-.28,.32,d-.18)
  box(g,paint,0,1.39,.45,w-.18,1.7,d-1.1)
  box(g,paint,0,.94,-D+.51,w-.21,.91,.84)
  box(g,paint,0,h-.095,.5,w-.27,.19,d-1.27)
  box(g,glass,0,1.78,-D+.81,w-.32,.89,.07,.42)
  box(g,paint,0,1.36,-D+.37,w-.26,.16,.55,-.12)
  for(let i=-2;i<=2;i++)box(g,steel,0,.96+i*.067,-D+.079,w*.48,.043,.064)
  for(const s of [-1,1]){
   box(g,metal,0,.56,s*(D-.09),w-.1,.25,.18)
   box(g,cream,0,.58,s*(D-.035),.43,.14,.064)
   box(g,paint,s*(W-.14),1.79,-D+.81,.12,.96,.11,.42)
   box(g,paint,s*(W-.148),1.55,-D+.856,.094,.42,.3,.42)
   box(g,rubber,s*.411,1.5,-D+.635,.624,.035,.031,.42,0,.124)
   box(g,glass,s*(W-.09),1.76,-D+1.34,.074,.68,.95)
   box(g,metal,s*(W-.06),1.54,-D+.82,.12,.22,.21)
   box(g,chrome,s*(W-.059),1.28,-D+1.65,.075,.06,.22)
   box(g,metal,s*(W-.08),1.41,-D+1.94,.05,1.48,.034)
   box(g,glass,s*(W-.08),1.76,.85,.059,.59,1.96)
   box(g,metal,s*(W-.08),.69,0,.09,.13,d-.4)
   for(const e of [-1,1]){
    const z=e*d*.31
    cyl(g,rubber,s*(W-.19),.42,z,.84,.29,0,Math.PI/2)
    cyl(g,chrome,s*(W-.05),.42,z,.48,.047,0,Math.PI/2)
    cyl(g,metal,s*(W-.026),.42,z,.32,.037,0,Math.PI/2)
    cyl(g,chrome,s*(W-.012),.42,z,.14,.021,0,Math.PI/2)
   }
   box(l,0xfff2cf,s*w*.33,1,-D+.062,.34,.18,.069)
   box(l,0xffad48,s*w*.33,.84,-D+.062,.33,.06,.07)
   box(g,glass,s*w*.198,1.71,D-.092,w*.33,.63,.085)
   box(l,0xff2a3c,s*(W-.2),1,D-.072,.14,.46,.074)
   box(g,chrome,s*.14,1.23,D-.067,.18,.05,.082)
  }
  box(g,metal,0,1.44,D-.09,.031,1.52,.051)
 }else if(k==='vend'){
  if(long)g.rotation.y=l.rotation.y=Math.PI/2
  const W=Math.max(w,d),D=Math.min(w,d)/2,n=Math.round(W/1.25),u=W/n
  for(let i=0;i<n;i++){
   const a=(i-(n-1)/2)*u,c=(v+i)%4
   for(const s of [-1,1])spill(l,neon[c],a,s*(D+.35),1.87,.84)
   box(g,[0xa02a5c,0x1f7690,0x5b3c9a,0xa86a24][c],a,h/2,0,u-.035,h,D*2-.18)
   for(const s of [-1,1]){
    const f=group(g,a,0,0),lamp=group(l,a,0,0)
    f.rotation.y=lamp.rotation.y=s>0?0:Math.PI
    box(f,glass,0,1.26,D-.094,u-.12,1.39,.078)
    box(lamp,0xb6d8ee,-u*.104,1.25,D-.066,u*.615,1.21,.024)
    box(lamp,neon[c],0,h-.14,D-.069,u-.18,.127,.05)
    for(let r=0;r<4;r++){
     const y=.676+r*.296
     box(f,metal,-u*.104,y,D-.03,u*.635,.048,.06)
     for(let j=0;j<4;j++){
      const X=(j*.15-.33)*u
      box(f,[0xd23a4b,0x2f9d62,0x2c6fd0,0xe0a52e][(j+r+i)%4],X,y+.132,D-.033,.104,.205,.055)
      box(f,cream,X,y+.156,D-.009,.099,.046,.016)
      box(f,chrome,X,y+.244,D-.033,.07,.022,.05)
     }
    }
    box(f,rubber,-.05,.33,D-.067,u*.64,.245,.119)
    box(f,steel,-.05,.43,D-.032,u*.65,.064,.06)
    box(lamp,neon[c],u*.32,1.49,D-.039,.16,.09,.032)
    for(let j=0;j<9;j++)box(f,chrome,u*.32+(j%3-1)*.05,1.34-Math.floor(j/3)*.052,D-.038,.036,.036,.054)
    for(let j=0;j<4;j++)box(f,metal,u*.36,.24+j*.057,D-.075,.16,.027,.051)
   }
  }
 }else{
  // Four recessed equalizer displays under a shared light box.
  box(g,glass,0,h/2,0,w-.32,h,d-.32)
  for(const y of [.12,h-.12])box(g,0x353b50,0,y,0,w,.24,d)
  box(g,0x2b3042,0,.54,0,w-.12,.62,d-.12)
  for(const y of [.27,.87,h-.28])box(l,neon[1],0,y,0,w-.1,.05,d-.1)
  sides(solid,b,(f,W,dep,i)=>{
   const lamp=group(glow,x,0,z);lamp.rotation.y=f.rotation.y
   for(const s of [-1,1]){
    box(f,steel,s*1.36,1.6,dep-.105,.17,1.46,.18)
    box(lamp,neon[i],s*1.36,1.6,dep-.03,.055,1.24,.055)
   }
   for(let j=-4;j<=4;j++){
    box(f,0x14182a,j*.26,.56,dep-.057,.19,.33,.071)
    for(let r=0;r<3+Math.round(2*Math.cos(j*1.44+i));r++)box(lamp,neon[(i+r)%4],j*.26,1.13+r*.19,dep-.126,.206,.134,.048)
   }
   box(f,metal,0,2.13,dep-.092,2.46,.23,.13)
   for(let j=-3;j<=3;j++)box(lamp,j?neon[i]:cream,j*.25,2.13,dep-.02,.19,.061,.034)
  })
 }
}
function afterglow(root,map){
 const solid=group(root),glow=group(root),far=group(root),farGlow=group(root)
 paving(root,'asphalt',0x5b5c60)
 // Pavements of worn slabs run round each building.
 {const g=group(root);as('flags');for(const b of map.boxes)if(b.k==='shop'){box(g,0x77767a,b.x,.012,b.z,b.w+2.1,.024,b.d+2.1)}batch(g,false,false,{even:true})}
 for(const b of map.boxes){
  if(b.k==='wall'){
   as('brick');box(solid,0x54443f,b.x,b.h/2,b.z,b.w,b.h,b.d);as('concrete')
   const across=b.w>b.d,s=Math.sign(across?-b.z:-b.x),edge=(across?b.d:b.w)/2
   const f=group(solid,b.x,0,b.z),l=group(glow,b.x,0,b.z);f.rotation.y=l.rotation.y=across?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2)
   for(let j=-26;j<=26;j+=4){box(f,0x4d4a46,j,b.h/2,edge+.06,.44,b.h,.2);if(j%8===2)wallLamp(f,j,4.3,edge+.14,0xffc684)}
   box(f,0x57544e,0,b.h-.2,edge+.05,56,.4,.3);box(f,0x3f3e3c,0,.25,edge+.05,56,.5,.16)
   neonSign(f,across?'SECTOR 9':'AFTERGLOW',across?1:0,across?0:8,3.7,edge+.2,6.4,1.5)
  }else{const [q,s,l,r]=turned(b,solid,glow,root);if(q.k==='shop')shop(s,l,r,q);else if(q.k==='crate'||q.k==='container')cargo(s,q);else street(s,l,q)}
 }
 siteMarks(glow,map.sites,0xc98a1e);contacts(root,map.boxes)
 for(let s of [-1,1]){
  for(let z=-26;z<27;z+=2.4)box(solid,0xb9bccb,s*26.2,.006,z,.12,.01,1.4)
  for(let j=0;j<8;j++)box(solid,0xc4c7d4,-3.2+j*.95,.008,s*21.6,.5,.01,2.6)
 }
 // Cables and lanterns over the lanes.
 for(const [a,b,y] of map.own?gaps(map,'shop'):[[[-13,11],[-18.5,13],4.4],[[-5,12],[4,12.5],4.9],[[-5,18],[4,17],5],[[-6.5,3],[5.5,3.5],5],[[-6.5,-9],[5.5,-10],4.8],[[13,15],[17.5,16],4.7],[[-12.5,-14],[-15,-19],5],[[13.5,.5],[18,1],4.6]]){
  const at=u=>[a[0]+(b[0]-a[0])*u,y-1.7*u*(1-u),a[1]+(b[1]-a[1])*u]
  for(let i=0;i<8;i++){
   beam(solid,0x14161f,at(i/8),at((i+1)/8),.03)
   if(i){const [x,Y,z]=at(i/8);ball(glow,i%2?0xff6a4d:0xffc56b,x,Y-.26,z,.32,.4,.32)}
  }
 }
 // Skyline.
 const windows=texture(256,256,(c,w,h)=>{
  c.fillStyle='#10132a';c.fillRect(0,0,w,h)
  for(let y=6;y<h;y+=16)for(let x=5;x<w;x+=12){const k=rand();if(k<.42){c.fillStyle=['#ffcf8a','#86d8ff','#ff9ad0','#fff3d6'][rand()*4|0];c.globalAlpha=.3+rand()*.7;c.fillRect(x,y,7,8)}}
  c.globalAlpha=1
 })
 windows.wrapS=windows.wrapT=T.RepeatWrapping
 for(let i=0;i<74;i++){
  const a=i/74*Math.PI*2+rand()*.06,r=39+rand()*42,h=12+rand()*24+(r>58?14:0),w=6+rand()*7,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(Math.abs(x)<34&&Math.abs(z)<36)continue
  box(far,[0xb9b4d8,0x9fb4d8,0xc8a8cc][i%3],x,h/2,z,w,h,w)
  if(i%4===0)box(farGlow,0xff4a3c,x,h+.5,z,.35,.35,.35)
  if(i%9===0)box(farGlow,neon[(i+1)%4],x*.985,h*.62,z*.985,w+.2,2.2,.4)
 }
 batch(solid);batch(glow,false,false,{basic:true});batch(far,false,false,{basic:true,map:windows,scale:.055});batch(farGlow,false,false,{basic:true})
 const holo=group(root,-.5,4.4,1.5),stand=map.boxes.find(b=>b.k==='kiosk'),film=new T.MeshBasicMaterial({color:0x35dcff,transparent:true,opacity:.42,wireframe:true,depthWrite:false})
 if(stand)holo.position.set(stand.x,4.4,stand.z);else holo.visible=false
 holo.add(new T.Mesh(new T.IcosahedronGeometry(1.15,1),film))
 const ring=new T.Mesh(new T.TorusGeometry(1.75,.045,6,40),new T.MeshBasicMaterial({color:0xff3f98}));ring.rotation.x=1.3;holo.add(ring)
 if(map.own){if(stand)lamp(root,0x34cfff,stand.x,4.2,stand.z,70,18);map.posts.forEach((p,i)=>lamp(root,[0xff3f98,0xa06bff,0x3fd4ff,0xff5a9e,0xffa04a][i],p.x,3.8,p.z,60));lamp(root,0xffa04a,0,4.2,20,45)}
 else{
  lamp(root,0x34cfff,-.5,4.2,1.5,70,18);lamp(root,0xff3f98,-15.8,3.6,-1,60);lamp(root,0xffa04a,-15.8,3.8,14,60)
  lamp(root,0xa06bff,15.8,3.8,6,60);lamp(root,0xff5a9e,14.6,3.8,-12.5,60);lamp(root,0x3fd4ff,0,4,-20,55);lamp(root,0xffa04a,0,4.2,14,45)
 }
 const sky={sky:0xbcc7e6,ground:0x7d7280,fill:3.5,sun:0xcdd8ff,power:1.8,at:[-30,34,-22]}
 lights(root,true,sky)
 return {base:'night',dome:{low:0x3a3142,high:0x090d1c,deep:0x070a16,glow:0xe8dcff,cloud:0x2b2938,cover:.75,disc:[-.55,.42,-.72]},fog:[0x262433,.0105],light:sky,moving:holo,tick(t){holo.rotation.y=t*.5;holo.position.y=4.4+Math.sin(t*1.3)*.12;ring.rotation.z=t}}
}

const stone=[0x8b877c,0x99948a,0x77736a],flameGreen=0x55ff9a
let banner
function drape(root,x,y,z,w,h,angle){
 banner??=new T.MeshLambertMaterial({side:T.DoubleSide,alphaTest:.5,map:texture(256,512,(c,W,H)=>{
  c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,H*.86);c.lineTo(W/2,H);c.lineTo(0,H*.86);c.closePath();c.clip()
  const g=c.createLinearGradient(0,0,W,0);['#0c4a2f','#17754a','#0d5234','#1a7d50','#0b452c'].forEach((q,i)=>g.addColorStop(i/4,q));c.fillStyle=g;c.fillRect(0,0,W,H)
  c.strokeStyle='#d8b254';c.lineWidth=13;c.beginPath();c.moveTo(12,0);c.lineTo(12,H*.845);c.lineTo(W/2,H*.975);c.lineTo(W-12,H*.845);c.lineTo(W-12,0);c.stroke()
  // The Iron Monarch's crest: a crowned faceplate.
  c.fillStyle='#e0bd62';c.beginPath();[[70,170],[64,96],[97,132],[128,82],[159,132],[192,96],[186,170]].forEach(p=>c.lineTo(...p));c.fill()
  c.beginPath();[[74,186],[182,186],[176,276],[152,322],[128,336],[104,322],[80,276]].forEach(p=>c.lineTo(...p));c.fill()
  c.fillStyle='#0c3a26';for(const s of [-1,1]){c.beginPath();[[14,222],[44,212],[42,236],[16,240]].forEach(([a,b])=>c.lineTo(128+s*a,b));c.fill();c.fillRect(128+s*21-3,276,6,34)}
  c.fillRect(125,276,6,38);c.fillRect(124,240,8,24)
  noise(c,W,H,1500,2)
 })})
 const o=shape(root,new T.PlaneGeometry(1,1,1,1),banner,x,y,z,w,h,1,0,angle);o.receiveShadow=true
}
function battlements(g,b,h,out=.16){
 const {x,z,w,d}=b
 box(g,stone[2],x,h-.32,z,w+out*2,.3,d+out*2);box(g,stone[0],x,h,z,w+out*2,.36,d+out*2)
 const run=(n,len,put)=>{for(let i=0;i<n;i++)put(((i+.5)/n-.5)*len)}
 for(let s of [-1,1]){
  run(Math.max(2,Math.round(w/1.2)),w+out*2,a=>box(g,stone[1],x+a,h+.55,z+s*(d/2+out-.18),.62,.8,.36))
  run(Math.max(1,Math.round(d/1.2)),d-.4,a=>box(g,stone[1],x+s*(w/2+out-.18),h+.55,z+a,.36,.8,.62))
 }
}
function flame(glow,x,y,z,s=1){
 spill(glow,flameGreen,x,z,2.8+s,.91*s)
 // A bright core with separate, wind-bent tongues around it.
 const f=group(glow,x,y,z);f.scale.setScalar(s)
 for(let j=0;j<6;j++){
  const a=j*2.4,r=j?.223:0,h=j?.43+.31*Math.sin(j*1.76)**2:1.02
  const g=new T.CylinderGeometry(.002,j?.127:.242,h,7,5),p=g.attributes.position
  for(let i=0;i<p.count;i++){
   const t=p.getY(i)/h+.5,k=1+.47*Math.sin(t*5.6)
   p.setXYZ(i,p.getX(i)*k+.137*t*t+.068*Math.sin(a+t*6),p.getY(i),p.getZ(i)*k+.077*Math.sin(t*5+a))
  }
  shape(f,g,j?j%2?0x2ced83:0x16bf74:0x87ffb8,r*Math.cos(a),h*.48,r*Math.sin(a),1,1,1)
  if(j%2)box(f,flameGreen,.19*Math.sin(a),.85+j*.097,.15*Math.cos(a),.035,.072,.035,0,0,-.33)
 }
 ball(f,0xdeffe1,0,.157,0,.72,.377,.72)
}
function keep(solid,trim,glow,root,b){
 as('stone');const {x,z,w,d,h,v}=b
 box(solid,stone[v],x,h/2,z,w,h,d);box(solid,stone[2],x,.45,z,w+.16,.9,d+.16);box(solid,stone[2],x,3.4,z,w+.1,.24,d+.1)
 battlements(solid,b,h)
 // Round turrets stand on brackets at each corner, above head height.
 for(const s of [-1,1])for(const t of [-1,1]){
  const X=x+s*w/2,Z=z+t*d/2;shape(solid,new T.CylinderGeometry(.62,.16,1.1,10),stone[2],X,h-1.55,Z,1,1,1);shape(solid,new T.CylinderGeometry(.62,.62,2.5,10),stone[1],X,h+.25,Z,1,1,1);shape(solid,new T.CylinderGeometry(.74,.66,.26,10),stone[0],X,h+1.5,Z,1,1,1)
  // Overlapping slate courses with a copper finial.
  for(let j=0;j<5;j++){
   const r=.86-j*.172
   shape(trim,new T.CylinderGeometry(Math.max(0,r-.195),r,.37,10),j%2?0x28533f:0x1b4235,X,h+1.78+j*.34,Z,1,1,1)
  }
  cyl(trim,0x9d8342,X,h+1.59,Z,1.47,.065)
  ball(trim,0xc9a24b,X,h+3.36,Z,.16,.22,.16)
  for(let a=0;a<4;a++)box(trim,0x1b2622,X+Math.sin(a*1.571+.785)*.61,h+.6,Z+Math.cos(a*1.571+.785)*.61,.14,.72,.05,0,a*1.571+.785)
 }
 sides(solid,b,(f,width,depth,i)=>{
  for(let j=-width/2+.6;j<width/2-.4;j+=.72)box(f,stone[0],j,h-.62,depth+.1,.26,.36,.26)
  if(width>5)for(const s of [-1,1]){box(f,stone[2],s*(width/2-.95),1.1,depth+.1,.5,2.2,.22);box(f,stone[0],s*(width/2-.95),2.3,depth+.06,.4,.5,.2,-.5)}
  const t=group(trim,x,0,z),l=group(glow,x,0,z);t.rotation.y=l.rotation.y=f.rotation.y
  for(let s of [-1,1])for(let j=0;j<h/.8-1;j++)box(f,stone[(j+1)%3],s*(width/2-.24+(j%2)*.09),.4+j*.8,depth+.04,.62-(j%2)*.18,.7,.12)
  if(i%2===v&&width>4.5){
   // Barred gate under a pointed arch.
   box(t,0x16201c,0,1.45,depth+.03,2.1,2.9,.06)
   for(let s of [-1,1]){box(f,stone[1],s*1.2,1.5,depth+.1,.36,3,.24);box(f,stone[1],s*.62,3.32,depth+.1,1.42,.34,.24,0,0,-s*.55)}
   box(t,0x16201c,0,2.95,depth+.03,1.15,1.15,.05,0,0,Math.PI/4)
   for(let j=0;j<6;j++)box(t,0x59645f,-.86+j*.345,1.55,depth+.09,.07,3,.06)
   for(let y of [.6,1.5,2.4])box(t,0x59645f,0,y,depth+.1,2,.09,.05)
   drape(root,...faceAt(b,i,-width*.36,3.6,depth+.2),1.1,2.5,i*Math.PI/2);drape(root,...faceAt(b,i,width*.36,3.6,depth+.2),1.1,2.5,i*Math.PI/2)
  }else{
   for(let j=-1;j<=1;j++){
    if(Math.abs(j)*1.7>width/2-.8)continue
    box(t,0x1b2622,j*1.7,h*.66,depth+.03,.5,1.6,.06);box(l,0xc99a55,j*1.7,h*.66,depth+.045,.26,1.34,.05)
    spill(l,0xe0a050,j*1.7,depth+.24,2.31,.46)
    for(const s of [-1,1]){
     box(f,stone[1],j*1.7+s*.277,h*.66,depth+.076,.114,1.63,.133)
     box(t,0x273631,j*1.7,h*.66+s*.406,depth+.08,.29,.045,.04)
    }
    box(f,stone[1],j*1.7,h*.66-.83,depth+.087,.73,.129,.172)
    box(t,0x59645f,j*1.7,h*.66,depth+.08,.3,.06,.04);box(f,stone[1],j*1.7,h*.66+.95,depth+.08,.72,.2,.18)
   }
   for(let s of [-1,1])box(f,stone[1],s*width*.32,1.5,depth+.1,.5,3,.22)
  }
 })
}
// World position of a point given in the local frame of side i of a box.
function faceAt(b,i,x,y,z){
 const a=i*Math.PI/2
 return [b.x+x*Math.cos(a)+z*Math.sin(a),y,b.z-x*Math.sin(a)+z*Math.cos(a)]
}
function monarch(solid,trim,glow,b){
 as('')
 // A colossal armored king seated on his throne, facing the hall.
 const g=group(trim,b.x,0,b.z),s0=group(solid,b.x,0,b.z),l=group(glow,b.x,0,b.z),iron=0x7d8a88,plate=0x5c6866,cloth=0x1c6b45,fold=0x14523a,gilt=0xc9a24b
 box(s0,stone[2],0,.75,0,3.4,.7,2);box(s0,stone[0],0,3.1,-.76,3.3,5.4,.48)
 for(let s of [-1,1]){
  box(s0,stone[1],s*1.48,1.7,.1,.44,1.5,1.7);box(s0,stone[1],s*1.5,3.9,-.76,.4,6.4,.56)
  shape(g,cone,gilt,s*1.5,7.5,-.76,.5,.9,.5);box(g,gilt,s*1.48,2.5,.12,.5,.12,1.76);ball(l,flameGreen,s*1.48,2.72,.86,.34,.34,.34)
 }
 for(let i=0;i<5;i++)shape(g,cone,gilt,(i-2)*.62,6.2-Math.abs(i-2)*.2,-.76,.34,1.5-Math.abs(i-2)*.22,.34)
 box(g,plate,0,2,.1,1.7,.5,1.3);box(g,iron,0,3.05,-.12,1.5,1.7,.85);box(g,plate,0,3.42,.31,1.16,.72,.16);box(g,gilt,0,2.3,.36,1.5,.18,.2);box(g,gilt,0,2.3,.47,.4,.34,.1)
 for(let s of [-1,1]){
  box(g,iron,s*.46,1.72,.72,.56,.5,.9);box(g,plate,s*.46,1.04,.98,.5,1.1,.44);ball(g,iron,s*.46,1.7,1.05,.58,.56,.4);box(g,cloth,s*.46,2,.62,.62,.12,.95)
  ball(g,iron,s*1.02,3.78,-.1,.92,.72,.9);ball(g,plate,s*1.02,3.98,-.1,.74,.5,.74)
  beam(g,iron,[s*1.1,3.6,-.05],[s*1.38,2.95,.1],.42);beam(g,plate,[s*1.38,2.95,.1],[s*1.42,2.64,.8],.38);box(g,iron,s*1.42,2.64,.9,.42,.3,.36)
  for(let j=0;j<4;j++)box(g,plate,s*1.42-.15+j*.1,2.58,1.1,.085,.2,.14)
  box(g,cloth,s*.98,3.1,-.46,.5,2.5,.3,0,0,s*.1);box(g,fold,s*1.22,2.6,-.44,.3,3,.24,0,0,s*.08);ball(g,gilt,s*.64,3.86,.3,.26,.26,.16)
  // Hood falls to both sides of the faceplate.
  box(g,cloth,s*.42,4.68,-.06,.2,1.16,.84,0,0,s*.16);box(g,fold,s*.5,4.2,-.02,.4,.5,.74,0,0,s*.5)
  box(l,0x9dffc4,s*.155,4.72,.352,.17,.06,.03,0,0,s*.22);box(g,0x26302d,s*.155,4.72,.33,.24,.13,.04,0,0,s*.22)
  box(g,plate,s*.19,4.86,.35,.26,.07,.06,0,0,s*.24);for(let y of [4.56,4.4])ball(g,0x3a4643,s*.265,y,.33,.05,.05,.04)
 }
 ball(g,cloth,0,5.04,-.12,1.06,.84,.98);shape(g,cone,cloth,0,5.36,-.22,.8,.6,.8,-.3)
 box(g,iron,0,4.62,.12,.6,.78,.4);box(g,iron,0,4.24,.14,.42,.22,.36);box(g,0x97a5a2,0,4.66,.34,.1,.3,.09)
 for(let j=-2;j<=2;j++)box(g,0x26302d,j*.075,4.38,.33,.034,.17,.03)
 for(let i=0;i<7;i++)shape(g,cone,gilt,Math.sin((i-3)*.42)*.52,5.52-Math.abs(i-3)*.02,-.08+Math.cos((i-3)*.42)*.36,.12,.52,.12)
 for(let i=0;i<9;i++)box(g,gilt,Math.sin((i-4)*.33)*.53,5.24,-.08+Math.cos((i-4)*.33)*.38,.2,.13,.08,0,(i-4)*.33)
}
function relic(solid,trim,glow,b){
 as('')
 const {x,z,w,d,h,k}=b
 if(k==='pillar'){
  box(solid,stone[2],x,.35,z,w,.7,w);box(solid,stone[0],x,.86,z,w*.94,.34,w*.94)
  box(solid,stone[1],x,h/2,z,w*.8,h,w*.8);box(solid,stone[0],x,h/2,z,w*.78,h,w*.78,0,Math.PI/4)
  for(let y of [h-.2,h-.62])box(solid,stone[2],x,y,z,w*(y>h-.4?1.16:1),.4,w*(y>h-.4?1.16:1))
  box(trim,0xc9a24b,x,h-.86,z,w*.98,.1,w*.98);box(trim,0xc9a24b,x,1.1,z,w*.98,.08,w*.98)
 }else if(k==='rampart'){
  box(solid,stone[1],x,h/2,z,w,h,d);box(solid,stone[2],x,.4,z,w+.12,.8,d+.12);battlements(solid,b,h,.1)
  const along=d>w,n=Math.max(1,Math.round((along?d:w)/2.6)),L=along?d:w,edge=(along?w:d)/2
  for(let s of [-1,1]){
   const f=group(solid,x,0,z),t=group(trim,x,0,z),l=group(glow,x,0,z);f.rotation.y=t.rotation.y=l.rotation.y=along?s*Math.PI/2:s>0?0:Math.PI
   for(let i=0;i<=n;i++)box(f,stone[0],(i/n-.5)*(L-.5),h/2,edge+.07,.46,h-.4,.16)
   for(let i=0;i<n;i++){
    const a=((i+.5)/n-.5)*(L-.5)
    box(t,0x25322d,a,2.5,edge+.03,.9,2.5,.05);box(t,0x25322d,a,3.75,edge+.03,.64,.64,.05,0,0,Math.PI/4)
    if(i%2===0){box(t,0x4b5652,a,2.2,edge+.16,.12,.5,.24);flame(l,a,2.42,edge+.28,.42)}
   }
  }
 }else if(k==='dais'){
  box(solid,0xa9aea2,x,h/2,z,w,h,d);box(trim,0xc9a24b,x,h-.05,z,w+.05,.06,d+.05);box(trim,0x1d6b45,x,h+.004,z+d*.2,3,.012,d*.6)
  for(let s of [-1,1])box(trim,0xc9a24b,x+s*1.42,h+.012,z+d*.2,.09,.012,d*.6)
 }else if(k==='brazier'){
  box(solid,stone[2],x,.12,z,w,.24,d);cyl(trim,0x3b4542,x,.6,z,.42,.9)
  shape(trim,new T.CylinderGeometry(.6,.3,.5,10),0x4c5753,x,h-.24,z,1,1,1);cyl(trim,0xc9a24b,x,h-.06,z,w*.96,.085)
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4,u=Math.cos(a),v=Math.sin(a)
   beam(trim,0x26372e,[x+u*.34,h-.45,z+v*.34],[x+u*.55,h+.085,z+v*.55],.065)
   ball(trim,0xc9a24b,x+u*.55,h+.085,z+v*.55,.089,.11,.089)
  }
  flame(glow,x,h-.12,z,1.1)
 }else if(k==='coil'){
  const copper=0xb87a3a
  spill(glow,flameGreen,x,z,3.08,.84)
  box(solid,stone[2],x,.24,z,w,.48,d)
  box(trim,0x485752,x,.53,z,w-.12,.14,d-.12)
  cyl(trim,0x263630,x,1.71,z,.68,2.35)
  for(let i=0;i<9;i++){
   const y=.76+i*.225,r=1.27-i*.058
   cyl(trim,0x673e23,x,y,z,r,.145)
   cyl(trim,copper,x,y+.046,z,r+.04,.061)
   cyl(glow,flameGreen,x,y+.114,z,r-.18,.044)
  }
  for(const s of [-1,1])for(const t of [-1,1]){
   const X=x+s*.622,Z=z+t*.622
   cyl(trim,0x42504d,X,1.35,Z,.127,1.53)
   for(const y of [.69,1.86,2.08])cyl(trim,copper,X,y,Z,.24,.095)
   let p=[X,2.13,Z]
   for(let j=1;j<=6;j++){
    const q=[X-s*.59*j/6+(rand()-.5)*.15,2.13+j*.16,Z-t*.59*j/6+(rand()-.5)*.15]
    beam(glow,0x7dffb0,p,q,.026);p=q
   }
  }
  ball(trim,0x9fb0ae,x,2.78,z,1.08,.4,1.08)
  cyl(trim,copper,x,2.95,z,.53,.1)
  ball(glow,0xb8ffd2,x,h-.23,z,.46,.46,.46)
 }else if(k==='bench'){
  box(solid,stone[2],x,.072,z,w,.144,d)
  box(trim,0x38443f,x,.443,z,w-.16,.62,d-.22)
  box(trim,0x77857f,x,.773,z,w,.105,d)
  for(const s of [-1,1]){
   for(let i=-1;i<=1;i++){
    const X=x+i*.855
    box(trim,0x1c2926,X,.43,z+s*.53,.776,.45,.08)
    for(let j=0;j<3;j++)box(trim,0x56635d,X,.32+.085*j,z+s*.582,.54,.038,.042)
    box(glow,i?flameGreen:0xffb648,X,.58,z+s*.583,.17,.05,.046)
   }
   box(trim,0xc9a24b,x,.739,z+s*.624,w-.14,.034,.045)
   for(let i=0;i<4;i++){
    const X=x+s*(.48+i*.223)
    cyl(trim,0x212f2b,X,.867,z,.2,.09)
    cyl(i===2?trim:glow,i===2?0xb87a3a:flameGreen,X,.997,z,.143,.208)
    cyl(trim,0xc9a24b,X,1.112,z,.1,.016)
   }
  }
  ball(glow,0x95ffcd,x,.99,z,.38,.36,.38)
  cyl(trim,0x394946,x,.88,z,.58,.13)
 }else if(k==='tomb'){
  const a=group(solid,x,0,z),t=group(trim,x,0,z),W=Math.max(w,d),D=Math.min(w,d)
  if(d>w)a.rotation.y=t.rotation.y=Math.PI/2
  box(a,stone[2],0,.1,0,W,.2,D)
  box(a,stone[0],0,.55,0,W-.32,.72,D-.32)
  box(a,stone[1],0,.967,0,W,.17,D)
  box(a,stone[0],0,1.104,0,W-.24,.108,D-.24)
  box(t,0xc9a24b,0,1.175,0,1.95,.04,.094)
  box(t,0xc9a24b,-.39,1.175,0,.096,.04,.83)
  sides(solid,b,(f,W,dep,i)=>{
   const e=group(trim,x,0,z);e.rotation.y=f.rotation.y
   for(const y of [.246,.817])box(f,stone[1],0,y,dep-.095,W-.12,.086,.148)
   for(const s of [-1,1])box(f,stone[2],s*(W/2-.178),.54,dep-.107,.18,.58,.15)
   for(let j=0,n=W>2?3:1;j<n;j++){
    const u=(j-(n-1)/2)*.72
    box(e,0x35413b,u,.536,dep-.146,.565,.45,.069)
    box(e,0x65736a,u,.536,dep-.111,.28,.28,.064,0,0,.785)
    box(e,0xc9a24b,u,.536,dep-.07,.062,.31,.036)
    box(e,0xc9a24b,u,.58,dep-.07,.21,.052,.04)
   }
  })
 }else if(k==='crypt'){
  box(solid,stone[0],x,1.64,z,w-.72,3.28,d-.72)
  box(solid,stone[2],x,.16,z,w,.32,d)
  for(let i=0;i<4;i++)box(solid,stone[(i+1)%3],x,h-.63+i*.18,z,w-i*.38,.18,d-i*.61)
  sides(solid,b,(f,W,dep,i)=>{
   const t=group(trim,x,0,z),l=group(glow,x,0,z)
   t.rotation.y=l.rotation.y=f.rotation.y
   for(const s of [-1,1]){
    for(const u of [s*(W/2-.27),s*1.02]){
     cyl(f,stone[1],u,1.72,dep-.244,.35,2.79)
     for(const y of [.47,2.92])box(f,stone[2],u,y,dep-.234,.46,.29,.46)
     for(const y of [.65,2.74])cyl(t,0xc9a24b,u,y,dep-.232,.409,.068)
    }
    for(let j=0;j<5;j++)box(f,stone[j%2],s*.83,.469+j*.297,dep-.269,.22,.277,.205)
    box(t,0x475249,s*.35,1.07,dep-.276,.65,1.46,.134)
   }
   // Wedge stones and a fan of green glass above the iron doors.
   cyl(t,0x173429,0,1.8,dep-.331,1.5,.089,Math.PI/2)
   for(let j=0;j<11;j++){
    const a=(j+.5)*Math.PI/11,u=Math.cos(a),v=Math.sin(a)
    box(f,stone[j%2],u*.834,1.8+v*.834,dep-.189,.279,.221,.207,0,0,a)
    beam(l,0x47d58b,[0,1.8,dep-.249],[u*.69,1.8+v*.69,dep-.249],.038)
   }
   for(const y of [.61,1.44,1.79])box(t,0x192722,0,y,dep-.188,1.46,.085,.085)
   box(l,flameGreen,0,1.06,dep-.24,.047,1.46,.061)
   box(t,0xc9a24b,0,1.1,dep-.138,.24,.24,.065,0,0,.785)
   box(l,flameGreen,0,1.1,dep-.094,.133,.133,.047,0,0,.785)
  })
 }
}
function dreadhold(root,map){
 const solid=group(root),trim=group(root),glow=group(root),far=group(root),farGlow=group(root)
 peaks(root,0x9fc4b0,0x2f4a42,0x1a2b27)
 paving(root,'flags',0x84817a)
 as('')
 for(const b of map.boxes){
  if(b.k==='wall'){
   box(solid,stone[0],b.x,b.h/2,b.z,b.w,b.h,b.d);battlements(solid,b,b.h,.12)
   const across=b.w>b.d,s=Math.sign(across?-b.z:-b.x),edge=(across?b.d:b.w)/2,turn=across?(s>0?0:Math.PI):(s>0?Math.PI/2:-Math.PI/2)
   const f=group(solid,b.x,0,b.z),l=group(glow,b.x,0,b.z),t=group(trim,b.x,0,b.z);f.rotation.y=l.rotation.y=t.rotation.y=turn
   for(let j=-26;j<=26;j+=5.2){box(f,stone[1],j,b.h/2-.5,edge+.06,.9,b.h-1,.26);box(f,stone[2],j,.5,edge+.1,1.2,1,.34)}
   for(let j=-23.4,n=0;j<=24;j+=5.2,n++){
    if(n%2){box(t,0x4b5652,j,3.1,edge+.16,.14,.6,.32);flame(l,j,3.36,edge+.34,.55)}
    else drape(root,b.x+(across?j*s:edge*s+.12*s),4.7,b.z+(across?edge*s+.12*s:-j*s),1.7,4,turn)
   }
  }else{const [q,s,t,l,r]=turned(b,solid,trim,glow,root);if(q.k==='keep')keep(s,t,l,r,q);else if(q.k==='throne')monarch(s,t,l,q);else relic(s,t,l,q)}
 }
 siteMarks(trim,map.sites,0xc9a24b);contacts(root,map.boxes)
 // Carpet from the gate to the throne.
 if(!map.own){box(trim,0x1d6b45,0,.006,4.4,3,.01,22.8);for(let s of [-1,1])box(trim,0xc9a24b,s*1.42,.012,4.4,.1,.008,22.8)
 for(let s of [-1,1])for(const [x,z] of [[10.93,-10],[10.93,3]])drape(root,s*(x-2.05),3.6,z,1.5,3.2,-s*Math.PI/2)}
 // The rest of the castle rises beyond the walls.
 for(const [x,z,r,h] of [[-13,-40,4,25],[13,-40,4,25],[0,-46,7,34],[-25,-38,3,18],[25,-38,3,18],[-38,-16,4,21],[38,-14,4,23],[-39,16,3.6,18],[39,18,3.6,19],[-18,40,3.6,19],[18,40,3.6,19],[0,43,4.6,23]]){
  shape(far,new T.CylinderGeometry(r,r*1.12,h,12),0x55645e,x,h/2,z,1,1,1);shape(far,new T.CylinderGeometry(r*1.22,r*1.05,1.6,12),0x66756e,x,h,z,1,1,1)
  shape(far,new T.ConeGeometry(r*1.25,h*.42,12),0x1f4a37,x,h+.8+h*.21,z,1,1,1);cyl(far,0xc9a24b,x,h*1.42+1.6,z,.12,2.6)
  const a=Math.atan2(-x,-z)
  for(let j=0;j<4;j++)for(let i=-1;i<=1;i++)box(farGlow,(i+j)%3?0x55e892:0xffc873,x+Math.sin(a+i*.5)*r*1.05,h*(.5+j*.12),z+Math.cos(a+i*.5)*r*1.05,.5,1.4,.3,0,a+i*.5)
 }
 box(far,0x4b5a54,0,9,-39,26,18,4);for(let i=0;i<13;i++)box(far,0x5b6a63,-12+i*2,18.6,-37.4,1.1,1.4,.8)
 batch(solid,true,false,{kind:'stone'});batch(trim);batch(glow,false,false,{basic:true});batch(far,false,false,{kind:'stone'});batch(farGlow,false,false,{basic:true})
 const fires=(map.own?[...map.boxes.filter(b=>b.k==='brazier').slice(0,4).map(b=>[b.x,2.1,b.z,46]),...map.posts.map(p=>[p.x,3.2,p.z,44])].slice(0,6):[[-6.4,2.1,-3.8,46],[6.4,2.1,-3.8,46],[-14.2,2.2,-.8,52],[19,3.6,-4.6,60],[0,4.4,14.6,38],[-19,3.2,-10,34]]).map(([x,y,z,p],i)=>[lamp(root,i===4&&!map.own?0xffb266:flameGreen,x,y,z,p),p,i])
 const sky={sky:0xc9e8d6,ground:0x58705f,fill:2.15,sun:0xd6ffe6,power:1.75,at:[14,36,-30]}
 lights(root,true,sky)
 return {base:'night',dome:{low:0x24513f,high:0x07140f,deep:0x07140f,glow:0xc8ffd9,cloud:0x18352a,cover:.95,disc:[.32,.46,-.83]},fog:[0x1b3a2e,.0098],light:sky,tick(t){for(const [l,p,i] of fires)l.intensity=p*(.92+.08*Math.sin(t*7+i*2)+.05*Math.sin(t*13+i))}}
}
// Joins still pieces that share a material, such as signs, banners and contact shadows, into one draw each.
function pack(root,moving){
 root.updateWorldMatrix(true,true)
 const sets=new Map(),skip=new Set();moving?.traverse(o=>skip.add(o))
 root.traverse(o=>{
  if(!o.isMesh||skip.has(o))return
  if(!o.userData.merged)sets.has(o.material)?sets.get(o.material).push(o):sets.set(o.material,[o])
 })
 for(const [mat,list] of sets){
  if(list.length<2)continue
  const p=[],n=[],uv=[],idx=[],v=V(0,0,0),norm=new T.Matrix3()
  for(const o of list){
   const {position:P,normal:N,uv:U}=o.geometry.attributes,x=o.geometry.index,base=p.length/3;norm.getNormalMatrix(o.matrixWorld)
   for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);p.push(v.x,v.y,v.z);v.fromBufferAttribute(N,i).applyMatrix3(norm).normalize();n.push(v.x,v.y,v.z);uv.push(U.getX(i),U.getY(i))}
   for(let i=0;i<(x?x.count:P.count);i++)idx.push(base+(x?x.getX(i):i))
   o.removeFromParent()
  }
  const g=new T.BufferGeometry();for(const [k,a,s] of [['position',p,3],['normal',n,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,s))
  g.setIndex(idx);const m=new T.Mesh(g,mat);m.receiveShadow=list[0].receiveShadow;root.add(m)
 }
 const empty=o=>{for(const c of [...o.children])empty(c);if(o.type==='Group'&&!o.children.length&&o!==root)o.removeFromParent()}
 empty(root);root.traverse(o=>{if(!skip.has(o)){o.updateMatrix();o.matrixAutoUpdate=false}})
}
export function buildStage(scene,id){
 as('');const st={id,...stage(scene,id)};as('concrete');litter(st.root,MAPS[id]);pack(st.root,st.moving);weathered(st.root);return st
}
function stage(scene,id){
 const root=group(scene),map=MAPS[id],theme=map.theme
 if(theme==='afterglow')return {root,...afterglow(root,map)}
 if(theme==='dreadhold')return {root,...dreadhold(root,map)}
 if(theme==='gtforest')return {root,...forest(root,map,{turned,siteMarks,contacts,lights,spill,sky:plainSky})}
 if(theme==='winterfest')return {root,...winterfest(root,map,{turned,gaps,siteMarks,contacts,lights,lamp,spill,sides,sky:plainSky})}
 if(theme==='stadium')return {root,...stadium(root,map,{turned,siteMarks,contacts,lights,lamp,spill,sides})}
 plainSky(root);terrain(root,map);lights(root,true)
 return {root,base:'day',fog:[0xbdd0dc,.0097],light:{}}
}
export {lights}
