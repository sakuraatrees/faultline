// Art for Winterfest: a Christmas market in a snowed-in town square.
import {as,surfaced,T,V,rand,group,shape,box,ball,cyl,beam,batch,sign} from './kit.mjs'
import {Pile} from './forest.mjs'
const SNOW=0xe9eff7,SHADE=0xc4d0e2,OAK=0x4a3325,FIR=[0x1f4a33,0x28573b,0x1a3f2e,0x2f6344],BULB=[0xff4a3a,0xffc84a,0x46d67a,0x58a8ff],RED=0xb3262b,GOLD=0xd9a53a
// Small round things are drawn with few faces. bough is a twig, tier a ring of pointed branches.
const bulb=new T.OctahedronGeometry(.5,0),pea=new T.IcosahedronGeometry(.5,0),spike=new T.ConeGeometry(.5,1,4,1,true),bough=new T.ConeGeometry(.5,1,5),skirt=new T.ConeGeometry(.5,1,11),cone7=new T.ConeGeometry(.5,1,6,1,true)
const tier=(()=>{const p=[],n=15,at=i=>{const a=i/n/2*Math.PI*2,r=i%2?.33:.5;return [Math.cos(a)*r,i%2?.17:0,Math.sin(a)*r]};for(let i=0;i<n*2;i++)p.push(0,1,0,...at(i+1),...at(i));const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.length/3*2).fill(0),2));g.computeVertexNormals();return g})()
// The triangle of wall under a roof's ends, one metre wide, high and deep.
const drift=new T.SphereGeometry(.5,8,3,0,Math.PI*2,0,Math.PI/2)
const gable=(()=>{
 const p=[],tri=(...l)=>l.forEach(v=>p.push(...v)),a=[-.5,0,.5],b=[.5,0,.5],c=[0,1,.5],A=[-.5,0,-.5],B=[.5,0,-.5],C=[0,1,-.5]
 tri(a,b,c);tri(B,A,C);tri(A,B,b);tri(A,b,a);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Array(p.length/3*2).fill(0),2));g.computeVertexNormals();return g
})()
const soft=(x,z)=>.5+.25*Math.sin(x*.31+Math.sin(z*.23)*2)+.25*Math.sin(z*.37+Math.sin(x*.19)*2.3)
// Trodden paths show grey through the snow: along the lanes, round the tree and across to both sites.
function trodden(x,z){
 const lane=(d,w)=>Math.exp(-((d/w)**2)),side=lane(Math.abs(x)-14.6,1.7),mid=lane(Math.abs(x)-4.4,1.5)*(Math.abs(z)<27?1:0),across=lane(z-6.6,1.4)*(Math.abs(x)<26?1:0)+lane(z+6.2,1.5)+lane(Math.abs(z)-24.4,1.7),ring=lane(Math.hypot(x,z-1.2)-4,1.2)
 return Math.min(1,Math.max(side,mid,across,ring)*(.45+.75*soft(x*2.1,z*2.3)))
}
function field(root){
 const land=new Pile(),W=60,D=64,nx=96,nz=102,clean=new T.Color(SNOW),worn=new T.Color(0x8f97a8),deep=new T.Color(SHADE)
 const at=(i,j)=>[(i/nx-.5)*W,0,(j/nz-.5)*D],tint=([x,,z])=>clean.clone().lerp(deep,.55*soft(x*1.7+4,z*1.9)).lerp(worn,.72*trodden(x,z)),col=[]
 for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++)col.push(tint(at(i,j)))
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++)for(const l of [[[i,j+1],[i+1,j+1],[i+1,j]],[[i,j+1],[i+1,j],[i,j]]])for(const [a,b] of l){const p=at(a,b),c=col[b*(nx+1)+a];land.p.push(...p);land.n.push(0,1,0);land.uv.push(p[0],p[2]);land.c.push(c.r,c.g,c.b)}
 land.mesh(root,surfaced(),false,{kind:'plaster'})
}
// Fairy lights from a to b, sagging in the middle. Every other bulb goes to the second set, which twinkles.
function string(k,a,b,sag=.25,gap=.5,size=.085,wire=true){
 const n=Math.max(2,Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/gap)),at=u=>[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u-sag*4*u*(1-u),a[2]+(b[2]-a[2])*u]
 for(let i=0;i<=n;i++){const [x,y,z]=at(i/n);shape(k.sets[i%2],bulb,BULB[(i>>1)%4],x,y-.05,z,size,size*1.35,size);if(wire&&i<n)beam(k.trim,0x1b2a22,at(i/n),at((i+1)/n),.018)}
}
function wreath(k,f,l,x,y,z,s=.34){
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;shape(f,bough,FIR[i%4],x+Math.cos(a)*s,y+Math.sin(a)*s,z,.17,.3,.15,0,0,a);if(i%3===0)shape(l,bulb,BULB[i%4],x+Math.cos(a)*s,y+Math.sin(a)*s,z+.09,.06,.06,.06)}
 for(const t of [-1,1]){box(f,RED,x+t*.1,y-s-.02,z+.08,.17,.11,.06,0,0,t*.45);box(f,RED,x+t*.06,y-s-.17,z+.07,.07,.24,.03,0,0,-t*.25)}
}
const WALL=[0xcdbb9b,0x9a4437,0x6c8a78,0x7f95ad],TRIM=[0x35543f,0xe5dccb,0x8c2f2b,0xe5dccb],SHOPS=['BAKERY','TOYS','CANDLES','COCOA','WOOLLENS','GINGERBREAD','CHOCOLATE','CLOCKS']
let shopAt=0
function cottage(k,b){
 const {x,z,w,d,h,v}=b,{solid,glow,sides,spill}=k,long=w>=d,wall=WALL[v],trim=TRIM[v]
 as('plaster');box(solid,wall,x,h/2,z,w,h,d);as('stone');box(solid,0x77787c,x,.36,z,w+.12,.72,d+.12)
 as('wood');box(solid,OAK,x,.76,z,w+.1,.14,d+.1);box(solid,OAK,x,2.86,z,w+.14,.2,d+.14);box(solid,OAK,x,h-.12,z,w+.1,.24,d+.1)
 let doors=0
 sides(k.trim,b,(f,W,dep,i)=>{
  const l=group(glow,x,0,z),K={...k,solid:f,trim:f,sets:k.sets.map(s=>{const g=group(s,x,0,z);g.rotation.y=f.rotation.y;return g})};l.rotation.y=f.rotation.y
  const n=Math.max(2,Math.round(W/1.55)),step=W/n;as('wood')
  // Timber frame, with braces upstairs.
  for(let j=0;j<=n;j++){const u=(j/n-.5)*(W-.16);box(f,OAK,u,h/2+.4,dep+.03,.17,h-.8,.1);if(j<n&&(j===0||j===n-1)&&h-3>1.3)beam(f,OAK,[u+(j?step-.1:.1),2.98,dep+.035],[u+(j?.1:step-.1),h-.26,dep+.035],.12,.08)}
  // Windows with a warm room behind, and one door on each long side.
  const door=(i%2===0)===long&&doors++<2?(n>>1):-1
  for(let j=0;j<n;j++){
   const u=(j+.5-n/2)*step*(W-.16)/W,up=h-3>1.35&&j%2===(i&1)
   if(j===door){
    box(f,trim,u,1.12,dep+.06,1.06,2.24,.1);box(f,v%2?0x7c2622:0x2f4b3a,u,1.08,dep+.1,.88,2.1,.08);for(const y of [.62,1.5])for(const s of [-1,1])box(f,v%2?0x631d1a:0x243b2d,u+s*.2,y,dep+.15,.28,.62,.03)
    shape(f,pea,GOLD,u+.34,1.05,dep+.17,.07,.07,.07);wreath(k,f,l,u,1.72,dep+.17,.2);box(f,0x8a8b90,u,.05,dep+.28,1.3,.1,.42);box(f,SNOW,u,2.34,dep+.24,1.34,.1,.5);box(f,trim,u,2.26,dep+.22,1.26,.09,.44);continue
   }
   for(const [y,H,on] of [[1.72,1.12,j%4!==3||W<5],...(up?[[(h+2.95)/2,.98,rand()<.7]]:[])]){
    box(f,trim,u,y,dep+.05,.98,H+.16,.08);shape(on?l:f,new T.PlaneGeometry(),on?0xffbf66:0x26303f,u,y,dep+.095,.8,H,1)
    if(on){shape(l,new T.PlaneGeometry(),0xffe0a0,u,y-H*.16,dep+.097,.52,H*.4,1);if(y<2)spill(l,0xffb45c,u,dep+.6,2.3,.62)}
    box(f,trim,u,y,dep+.11,.045,H,.03);box(f,trim,u,y+H*.12,dep+.11,.8,.045,.03)
    for(const s of [-1,1]){box(f,v===1?0x35543f:0x7c2622,u+s*.62,y,dep+.075,.2,H+.08,.05);for(const q of [-.25,.25])box(f,v===1?0x274031:0x5f1c19,u+s*.62,y+q*H,dep+.103,.13,H*.36,.012)}
    // A box of fir and berries under each, with snow on it.
    box(f,OAK,u,y-H/2-.17,dep+.2,.94,.17,.24);for(let q=0;q<6;q++){shape(f,bough,FIR[q%4],u-.38+q*.152,y-H/2-.04,dep+.2,.17,.2,.18);if(q%2)shape(f,pea,RED,u-.38+q*.152,y-H/2-.02,dep+.31,.06,.06,.06)}
    box(f,SNOW,u,y+H/2+.13,dep+.11,1.02,.07,.2)
   }
  }
  // A shop front: striped awning and a sign.
  if((i%2===0)===long&&W>5.5){
   const name=SHOPS[shopAt++%SHOPS.length],e=W-1.2,m=Math.round(e/.42);as('')
   for(let j=0;j<m;j++)box(f,j%2?0xe9e2d6:RED,(j+.5-m/2)*e/m,2.62,dep+.44,e/m,.05,.92,.42)
   for(let j=0;j<m;j++)box(f,j%2?0xe9e2d6:RED,(j+.5-m/2)*e/m,2.36,dep+.86,e/m,.16,.035)
   box(f,SNOW,0,2.75,dep+.3,e-.1,.07,.5,.42);if(h>4.3){box(f,OAK,0,3.24,dep+.12,Math.min(e,3.5),.6,.07);sign(f,name,'#2c1c13','#ffdf9a',0,3.24,dep+.162,Math.min(e,3.4)-.1,.48)}
  }
  string(K,[-W/2-.1,h-.1,dep+.34],[W/2+.1,h-.1,dep+.34],.12,.46,.095,false)
  // Icicles hang from the eaves.
  for(let j=0,m=W/.34|0;j<m;j++)if(rand()<.62){const s=.12+rand()*rand()*.42;shape(f,spike,0xc9dff2,(j+.5+rand()*.5)/m*W-W/2,h+.02-s/2,dep+.42,.05+s*.07,s,.05+s*.07,Math.PI)}
 })
 // A steep roof under thick snow, with a chimney.
 const span=long?d:w,run=long?w:d,rise=span*.46,g=group(solid,x,h,z),tilt=Math.atan2(rise,span/2),slope=Math.hypot(rise,span/2)+.45;if(!long)g.rotation.y=Math.PI/2
 as('plaster');shape(g,gable,wall,0,0,0,span,rise,run-.04,0,Math.PI/2);as('wood')
 for(const s of [-1,1]){
  const cz=s*(span/4+.12),cy=rise/2-.12,r=s*tilt
  box(g,0x54382a,0,cy+.02,cz,run+.8,.14,slope,r);as('plaster');box(g,SNOW,0,cy+.19,cz+s*.02,run+.86,.24,slope+.04,r);as('wood')
  for(const e of [-1,1]){beam(g,OAK,[e*(run/2+.02),0,s*span/2],[e*(run/2+.02),rise-.06,0],.16,.1);box(g,trim,e*(run/2+.38),cy,cz,.08,.22,slope,r)}
 }
 as('plaster');box(g,SNOW,0,rise+.13,0,run+.88,.26,.5);as('wood');for(const e of [-1,1]){box(g,OAK,e*(run/2+.02),rise*.3,0,.1,.13,span*.62);box(g,OAK,e*(run/2+.02),rise*.46,0,.1,rise*.85,.13)}
 as('brick');const c=run*.27*(v%2?1:-1);box(g,0x8a4a3a,c,rise*.72,span*.2,.72,rise+.7,.72);as('stone');box(g,0x77787c,c,rise*1.22+.36,span*.2,.86,.14,.86);as('plaster');box(g,SNOW,c,rise*1.22+.48,span*.2,.8,.13,.8);as('')
}
// Rings of pointed branches, each a little smaller than the one below, with snow on the upper side.
function evergreen(g,x,z,from,to,wide,rings){
 const step=(to-from)/(rings+.6)
 for(let r=0;r<rings;r++){
  const t=r/rings,y=from+step*r,R=wide*(1-t*.9),H=step*1.5+R*1.15,turn=r*1.9
  shape(g,tier,FIR[r%4],x,y,z,R*2,H,R*2,0,turn);shape(g,tier,FIR[(r+2)%4],x,y+step*.36,z,R*1.72,H*.9,R*1.72,0,turn+.21);shape(g,tier,SNOW,x,y+step*.5+.05,z,R*1.36,H*.82,R*1.36,0,turn+.42);shape(g,tier,FIR[1],x,y+step*.62+.06,z,R*1.14,H*.8,R*1.14,0,turn)
 }
}
function tree(k,b){
 const {x,z,w}=b,{solid,glow,spill}=k,from=1.25,to=11.4,wide=2.3
 // A stone tub with a bench round it.
 as('stone');box(solid,0x85868b,x,.45,z,w,.9,w);as('plaster');box(solid,SNOW,x,.95,z,w-.16,.16,w-.16);as('wood');for(const s of [-1,1]){box(solid,0x7d5638,x,.5,z+s*(w/2-.03),w-.5,.09,.14);box(solid,0x7d5638,x+s*(w/2-.03),.5,z,.14,.09,w-.5)}
 as('bark');cyl(solid,0x5a4333,x,1.3,z,.62,1.2);as('')
 evergreen(solid,x,z,from,to,2.55,13)
 const at=(t,a,o=0)=>{const R=wide*(1-t*.94)+.06+o;return [x+Math.cos(a)*R,from+(to-from)*t-.02,z+Math.sin(a)*R]}
 // Bulbs wind up the tree, with a gold garland between them.
 for(let i=0;i<190;i++){const t=i/190,a=i*.52,[X,Y,Z]=at(t,a);shape(k.sets[i%2],bulb,BULB[i%4],X,Y,Z,.13,.16,.13)}
 for(let i=0;i<150;i++){const a=i*.42+1,t=i/150;beam(solid,GOLD,at(t,a),at((i+1)/150,a+.42),.045)}
 for(let i=0;i<64;i++){const t=.02+i/68,[X,Y,Z]=at(t,i*2.4,.03),s=.27-t*.12;shape(solid,new T.IcosahedronGeometry(.5,1),[RED,GOLD,0x2f63a8,0xd8dde4][i%4],X,Y-.13,Z,s,s,s)}
 for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]])spill(glow,0xffc070,x+dx*3.4,z+dz*3.4,3,.6)
}
function fir(k,b){as('bark');cyl(k.solid,0x57402f,b.x,2,b.z,b.w*.92,4);as('plaster');shape(k.solid,skirt,SNOW,b.x,.12,b.z,b.w*1.5,.3,b.w*1.5);as('');evergreen(k.solid,b.x,b.z,2.3,b.h+1.2,1.7,7)}
const WRAP=[[RED,0xf1e3c0],[0x2c6b45,RED],[0x2f5a94,0xdfe6ee]]
function gift(k,b){
 const {x,z,w,d,h,v}=b,{solid,sides}=k,[paper,ribbon]=WRAP[v%3],lid=Math.min(.34,h*.2);as('')
 box(solid,paper,x,(h-lid)/2,z,w-.1,h-lid,d-.1);box(solid,paper,x,h-lid/2,z,w,lid,d)
 sides(k.trim,b,(f,W,dep,i)=>{
  // Paper with stars, dots or stripes.
  const n=Math.round(W/.42),m=Math.round((h-lid)/.42)
  for(let r=0;r<m;r++)for(let j=0;j<n;j++){const u=(j+.5+(r%2)*.5-n/2)*W/n*.94,y=(r+.5)*(h-lid)/m;if(Math.abs(u)>W/2-.12||Math.abs(u)<W*.1)continue
   if(v===2)for(const a of [0,1.047,2.094])box(f,0xbfd3ea,u,y,dep-.046,.17,.022,.012,0,0,a);else if(v)box(f,GOLD,u,y,dep-.046,.09,.09,.012,0,0,.785);else shape(f,pea,0xf1e3c0,u,y,dep-.05,.1,.1,.02)}
  box(f,ribbon,0,(h-lid)/2,dep-.03,W*.15,h-lid,.05);box(f,ribbon,0,h-lid/2,dep+.01,W*.15,lid,.03)
 })
 box(solid,ribbon,x,h+.005,z,w*.15,.03,d);box(solid,ribbon,x,h+.005,z,w,.03,d*.15)
 for(let i=0;i<6;i++){const a=i*1.047+.3,g=group(solid,x,h+.06,z);g.rotation.y=a;box(g,ribbon,w*.12,.03,0,w*.22,.05,w*.12,0,0,.5);box(g,ribbon,w*.16,.09,0,w*.13,.04,w*.1,0,0,-.5)}
}
function stall(k,b){
 const {x,z,w,d,h,v}=b,{solid,glow,sides,spill}=k,top=h-.42,stripe=[RED,0x2c6b45,0x2f5a94][v];as('wood')
 box(solid,0x5d412c,x,top/2,z,w-.7,top,d-.7);box(solid,0x7a573a,x,.5,z,w-.16,1,d-.16)
 for(const s of [-1,1])for(const t of [-1,1])box(solid,OAK,x+s*(w/2-.08),h/2,z+t*(d/2-.08),.14,h,.14)
 sides(k.trim,b,(f,W,dep,i)=>{
  const l=group(glow,x,0,z);l.rotation.y=f.rotation.y;const n=Math.round(W/.3);as('wood')
  for(let j=0;j<n;j++)box(f,[0x8d6747,0x7c593c,0x99724f][j%3],(j+.5-n/2)*(W-.24)/n,.48,dep-.05,(W-.24)/n-.012,.9,.05)
  box(f,0xa67c52,0,1.02,dep-.16,W-.06,.08,.42);box(f,SNOW,0,1.065,dep-.0,W-.1,.035,.08);as('')
  // Goods on the counter and two shelves: bread, jars, wooden toys and candles.
  for(const [y,q,s] of [[1.07,dep-.2,1],[1.46,dep-.31,.8],[1.84,dep-.31,.7]]){
   if(y>1.2)box(f,0x6d4c33,0,y-.03,dep-.27,W-.5,.045,.22)
   for(let u=-W/2+.34;u<W/2-.3;u+=.2+rand()*.14){const t=rand(),c=[0xc98a45,0xa8322d,0x2f6b48,0xe0b85a,0xd9d2c4,0x3d64a0][rand()*6|0]
    if(t<.3)shape(f,pea,0xb9773a,u,y+.05*s,q,.2*s,.13*s,.16*s);else if(t<.6){cyl(f,c,u,y+.09*s,q,.13*s,.18*s);cyl(f,0x5d412c,u,y+.19*s,q,.14*s,.03)}else if(t<.8)box(f,c,u,y+.08*s,q,.16*s,.16*s,.14*s);else{cyl(f,0xefe4cf,u,y+.09*s,q,.07*s,.18*s);shape(l,bulb,0xffd27a,u,y+.23*s,q,.045,.08,.045)}}
  }
  box(l,0xffd592,0,top-.1,dep-.3,W-.8,.05,.05);spill(l,0xffb860,0,dep+.5,3,.9)
  // Scalloped edge of the canopy.
  const m=Math.round(W/.4);for(let j=0;j<m;j++)box(f,j%2?0xece5d9:stripe,(j+.5-m/2)*(W+.3)/m,h-.36,dep+.18,(W+.3)/m,.24,.035)
  string({...k,solid:f,trim:f,sets:k.sets.map(s=>{const g=group(s,x,0,z);g.rotation.y=f.rotation.y;return g})},[-W/2-.12,h-.5,dep+.2],[W/2+.12,h-.5,dep+.2],.06,.34,.08,false)
 })
 const long=w>=d,span=long?d:w,run=(long?w:d)+.3,rise=.72,g=group(solid,x,h-.28,z),tilt=Math.atan2(rise,span/2),slope=Math.hypot(rise,span/2)+.24,m=Math.round(run/.4);if(!long)g.rotation.y=Math.PI/2
 for(const s of [-1,1]){for(let j=0;j<m;j++)box(g,j%2?0xece5d9:stripe,(j+.5-m/2)*run/m,rise/2-.03,s*(span/4+.05),run/m,.06,slope,s*tilt);box(g,SNOW,0,rise*.66,s*span*.16,run-.3,.1,slope*.55,s*tilt)}
 shape(g,gable,stripe,0,0,0,span,rise-.04,run-.2,0,Math.PI/2);box(g,SNOW,0,rise+.03,0,run+.02,.14,.34)
}
function sleigh(k,b){
 const {x,z,w,d,h}=b,g=group(k.solid,x,0,z);as('metal')
 for(const s of [-1,1]){
  const Z=s*(d/2-.3);beam(g,GOLD,[-w/2+.3,.09,Z],[w/2-.75,.09,Z],.1);for(let i=0;i<6;i++){const a=i/6*2.3,q=(i+1)/6*2.3,R=.4,at=t=>[w/2-.75+Math.sin(t)*R,.09+R-Math.cos(t)*R,Z];beam(g,GOLD,at(a),at(q),.09)}
  for(const u of [-1.3,-.2,.9])beam(g,GOLD,[u,.1,Z],[u+.12,.44,Z*.82],.07)
 }
 as('')
 // The body: a tall curled back, low doors and a curved dash.
 box(g,RED,-.15,.55,0,w-1.1,.34,d-.36);for(const s of [-1,1]){const Z=s*(d/2-.13);box(g,RED,-.2,.74,Z,w-1.2,.42,.12);box(g,0x8c1b20,-.2,.72,Z+s*.065,w-1.7,.24,.02);box(g,GOLD,-.2,.96,Z,w-1.16,.06,.15);box(g,RED,-w/2+.62,1.04,Z,.72,.66,.12,0,0,.12);box(g,GOLD,-w/2+.55,h-.03,Z,.84,.06,.15,0,0,.12);for(let i=0;i<5;i++)ball(g,GOLD,-1.2+i*.55,.72,Z+s*.08,.1,.1,.04)}
 box(g,RED,-w/2+.28,.98,0,.16,h-.34,d-.2,0,0,.16);box(g,RED,w/2-.58,.8,0,.14,.62,d-.24,0,0,-.42);box(g,GOLD,w/2-.44,1.08,0,.2,.08,d-.2,0,0,-.42)
 box(g,0x5b1518,-.05,.86,0,.62,.24,d-.5);box(g,0x5b1518,-.4,1.1,0,.18,.5,d-.5,0,0,.18)
 // The sack, with presents spilling out.
 ball(g,0x6d5136,-1.35,1,0,1.25,.9,1.3);for(const [u,y,q,s,c] of [[-1.55,1.22,.3,.4,1],[-1.15,1.2,-.32,.36,2],[-1.6,1.18,-.3,.3,0],[1,.86,.3,.42,1],[1,.84,-.35,.36,2]]){const [p,r]=WRAP[c];box(g,p,u,y,q,s,s,s,0,q*2);box(g,r,u,y,q,s*1.02,s*1.02,s*.16,0,q*2);box(g,r,u,y,q,s*.16,s*1.02,s*1.02,0,q*2)}
 for(const s of [-1,1]){const l=group(k.glow,x+w/2-.35,1.2,z+s*(d/2-.2));shape(l,bulb,0xffdf9a,0,0,0,.18,.24,.18)}
 k.spill(k.glow,0xffc37a,x+1.6,z,3.2,.7)
}
function stand(k,b){
 const {x,z,w,d,h}=b,{solid,sides}=k;as('wood');box(solid,0x6b4a31,x,h/2,z,w-.1,h-.02,d-.1);const n=18
 for(let i=0;i<n;i++)box(solid,[0x9a7048,0x8a6340,0xa67b52][i%3],x+(i+.5-n/2)*w/n,h-.03,z,w/n-.012,.06,d)
 as('');sides(k.trim,b,(f,W,dep)=>{const m=13;for(let i=0;i<m;i++)box(f,i%2?0xe9e2d6:RED,(i+.5-m/2)*W/m,h/2-.03,dep-.03,W/m,h-.08,.05);box(f,GOLD,0,h-.05,dep-.005,W,.05,.03)})
 string({...k,solid},[x-w/2,h-.06,z+d/2+.04],[x+w/2,h-.06,z+d/2+.04],0,.36,.07,false);string(k,[x-w/2,h-.06,z-d/2-.04],[x+w/2,h-.06,z-d/2-.04],0,.36,.07,false)
}
function organ(k,b){
 const {x,z,w,d,h}=b,g=group(k.solid,x,0,z);as('wood');box(g,0x7c2622,0,.42,0,w,.84,d);box(g,0x5f1c19,0,.84,0,w+.06,.08,d+.06);box(g,0x7c2622,0,h/2+.2,0,w-.3,h-.4,d*.4);as('metal')
 for(const s of [-1,1]){for(let i=-7;i<=7;i++){const H=.5-Math.abs(i)*.025;cyl(g,GOLD,i*.155,.88+H/2,s*(d*.2+.06),.12,H);box(g,0x3b2a14,i*.155,.98,s*(d*.2+.122),.05,.05,.01)}for(const u of [-.8,0,.8]){box(g,GOLD,u,.42,s*(d/2+.005),.6,.5,.02);box(g,0x2c6b45,u,.42,s*(d/2+.016),.52,.42,.02);ball(g,GOLD,u,.42,s*(d/2+.02),.2,.2,.05)}}
 as('')
}
function snowman(k,b){
 const {x,z}=b,g=group(k.solid,x,0,z);g.rotation.y=x>20?-2.2:-1.1;as('plaster');ball(g,SNOW,0,.42,0,1.3,1.02,1.3);ball(g,SNOW,0,1.02,0,.92,.8,.92);ball(g,SNOW,0,1.47,0,.6,.54,.6);as('')
 for(const s of [-1,1]){ball(g,0x15171a,s*.1,1.53,.27,.06,.07,.05);beam(g,0x4b3526,[s*.4,1.1,0],[s*.64,1.32,.12],.04)}
 for(let i=-2;i<=2;i++)ball(g,0x15171a,i*.055,1.38+Math.abs(i)*.016,.275,.032,.032,.03);for(const y of [.84,1.02,1.2])ball(g,0x15171a,0,y,.44-Math.abs(y-1.02)*.2,.06,.06,.04)
 shape(g,bough,0xe07a2a,0,1.46,.42,.08,.32,.08,Math.PI/2);cyl(g,RED,0,1.27,0,.62,.12);box(g,RED,.16,1.08,.42,.13,.36,.05,.1,0,.1);cyl(g,0x1c1d22,0,1.69,0,.62,.04);cyl(g,0x1c1d22,0,1.86,0,.4,.32);cyl(g,RED,0,1.74,0,.41,.07)
}
function wall(k,b){
 const {solid,glow}=k,across=b.w>b.d,s=Math.sign(across?-b.z:-b.x),edge=(across?b.d:b.w)/2,turn=across?(s>0?0:Math.PI):s*Math.PI/2
 as('stone');box(solid,0x868a94,b.x,b.h/2,b.z,b.w,b.h,b.d);as('plaster');box(solid,SNOW,b.x,b.h+.12,b.z,b.w+.3,.34,b.d+.3)
 const f=group(k.trim,b.x,0,b.z),l=group(glow,b.x,0,b.z),K={...k,solid:f,trim:f,sets:k.sets.map(q=>{const g=group(q,b.x,0,b.z);g.rotation.y=turn;return g})};f.rotation.y=l.rotation.y=turn
 box(f,SNOW,0,.16,edge+.16,56,.34,.5,.5)
 for(let j=-26;j<=26;j+=5.2){as('stone');box(f,0x74777f,j,b.h/2-.1,edge+.08,.8,b.h-.2,.3);as('plaster');box(f,SNOW,j,b.h-.12,edge+.12,.94,.18,.42);as('metal');box(f,0x20242a,j,3.5,edge+.34,.07,.07,.36);box(f,0x20242a,j,3.32,edge+.46,.26,.05,.26);box(l,0xffc874,j,3.12,edge+.46,.18,.32,.18);box(f,0x20242a,j,2.94,edge+.46,.24,.05,.24);k.spill(l,0xffb65e,j,edge+.9,2.6,.5);as('')
  if(j<26){string(K,[j+.3,4.75,edge+.26],[j+4.9,4.75,edge+.26],.55,.42,.1);wreath(k,f,l,j+2.6,3.3,edge+.1,.5)}}
}
// Santa's sleigh and four pairs of reindeer, far up, lit only by the moon and one red nose.
function santa(){
 const g=new T.Group(),dark=0x2a2438;as('');box(g,0x7a2430,0,0,0,2.4,.8,1.1);box(g,0x7a2430,-1,.7,0,.35,1.1,1.1);box(g,dark,.1,-.62,0,3.1,.1,.9);ball(g,0x9c2a34,.1,.95,0,.9,1.1,.9);ball(g,0xd9c5b8,.15,1.6,0,.42,.45,.42);shape(g,bough,0x9c2a34,.02,1.95,0,.42,.6,.42);ball(g,0x57402f,-.65,.9,0,1,1.1,1)
 for(let i=0;i<4;i++)for(const s of [-1,1]){const x=3.4+i*2.1,z=s*.55,y=.25+Math.sin(i*1.3+s)*.12;ball(g,0x5b4636,x,y,z,1.25,.56,.46);beam(g,0x5b4636,[x+.5,y+.1,z],[x+.82,y+.66,z],.2);ball(g,0x5b4636,x+.96,y+.72,z,.42,.26,.24);for(const t of [-1,1]){beam(g,dark,[x+.82,y+.8,z],[x+.68,y+1.28,z+t*.26],.05);beam(g,dark,[x+.74,y+1.05,z+t*.13],[x+.96,y+1.24,z+t*.24],.045);beam(g,0x5b4636,[x+t*.4,y-.1,z],[x+t*.72,y-.72,z],.1)}}
 beam(g,dark,[1.2,.1,0],[10.2,.3,0],.05);batch(g,false,false,{basic:true});const nose=new T.Mesh(bulb,new T.MeshBasicMaterial({color:0xff3a2a}));nose.position.set(10.95,1,.55);nose.scale.setScalar(.3);g.add(nose);return g
}
const MAKE={cottage,gift,stall,sleigh,stand,organ,snowman,wall,fir,xmas:tree}
export function winterfest(root,map,{turned,gaps,siteMarks,contacts,lights,lamp,spill,sides,sky}){
 const solid=group(root),glow=group(root),far=group(root),farGlow=group(root),moving=group(root),sets=[group(moving),group(moving)],trim=group(root),k={solid,trim,glow,sets,sides,spill}
 sky(root);field(root);shopAt=0
 for(const b of map.boxes){const [q,solid,trim,glow,s0,s1]=turned(b,k.solid,k.trim,k.glow,...sets);MAKE[q.k](q===b?k:{...k,solid,trim,glow,sets:[s0,s1]},q)}
 siteMarks(glow,map.sites,0x9c2c2a);contacts(root,map.boxes)
 // Snow drifts against the houses. They are too low to matter to feet.
 as('plaster');for(const b of map.boxes)if(['cottage','stall','sleigh'].includes(b.k))for(let i=0;i<4;i++){const L=i%2?b.d:b.w,o=(i%2?b.w:b.d)/2,a=i*Math.PI/2;for(let j=0,n=L/1.1|0;j<n;j++){const u=(j+.5+rand()*.4)/n*L-L/2;shape(solid,drift,rand()<.5?SNOW:0xdde6f2,b.x+u*Math.cos(a)+o*Math.sin(a),0,b.z-u*Math.sin(a)+o*Math.cos(a),1+rand()*.9,.22+rand()*.2,.55+rand()*.35,0,a)}}
 as('')
 // Lights cross the lanes from roof to roof.
 for(const [a,b,y] of map.own?gaps(map,'cottage'):[[[-5,12],[5.2,12.4],4.9],[[-5,17],[5.2,16.6],4.8],[[-13.7,13],[-18.4,15.6],4.2],[[13.3,13],[18,15.8],4.4],[[-7,.6],[-1.4,1],5.2],[[6.6,-.6],[1.4,1],5.2],[[-6.2,-10.6],[6.4,-10.2],5],[[-6.2,-15],[6.4,-15],4.8],[[-13.4,1.6],[-18.6,3.4],4.4],[[13.4,.6],[18.8,2.6],4.4],[[-12.6,-13.6],[-15.6,-19.6],4.7],[[12.4,-13.6],[15.6,-19.4],4.7]])string(k,[a[0],y,a[1]],[b[0],y,b[1]],.55,.44,.11)
 // Candy canes mark the way into the market.
 for(const s of [-1,1])for(const z of [21.5,-21.5]){if(map.own&&map.boxes.some(b=>s*5.6>b.l-1&&s*5.6<b.r+1&&z>b.t-1&&z<b.b+1))continue;const g=group(solid,s*5.6,0,z);for(let i=0;i<10;i++)cyl(g,i%2?0xf0ebe2:RED,0,.1+i*.2,0,.13,.2);for(let i=0;i<8;i++){const a=i/8*3.3,q=(i+1)/8*3.3,at=t=>[s*-(.3-Math.cos(t)*.3),2.1+Math.sin(t)*.3,0];beam(g,i%2?0xf0ebe2:RED,at(a),at(q),.13)}}
 // The wood and the village climb the hills beyond the wall.
 for(let i=0;i<150;i++){const a=i/150*Math.PI*2+rand()*.05,r=40+rand()*20,x=Math.cos(a)*r,z=Math.sin(a)*r*1.05,h=7+rand()*8,y=(r-38)*.22;for(let j=0;j<3;j++){const t=j/3,w=h*.42*(1-t*.8);shape(far,cone7,FIR[(i+j)%4],x,y+h*(.2+t*.72),z,w,h*.36,w,0,j);shape(far,cone7,SHADE,x,y+h*(.245+t*.72),z,w*.8,h*.29,w*.8,0,j)}}
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2+.2,r=37+(i*7%5)*2.2,x=Math.cos(a)*r,z=Math.sin(a)*r*1.06,y=(r-36)*.3,g=group(far,x,y,z),l=group(farGlow,x,y,z);g.rotation.y=l.rotation.y=Math.atan2(-x,-z);box(g,WALL[i%4],0,3,0,6,9,5);shape(g,gable,WALL[i%4],0,7.5,0,6,3.4,5);for(const s of [-1,1])box(g,SNOW,s*1.75,9.2,0,4.9,.4,5.8,0,0,-s*.85);for(let u=-1;u<=1;u++)for(const v of [4.4,6.2])if((u+v*2+i|0)%4)box(l,0xffbe68,u*1.8,v,2.53,.8,1.1,.05)}
 // A church on the hill.
 {const g=group(far,-9,3,-47),l=group(farGlow,-9,3,-47);box(g,0x8d8f98,0,6,0,6,18,6);shape(g,new T.ConeGeometry(.5,1,4),0x3b4a5c,0,21,0,8,13,8,0,Math.PI/4);box(g,GOLD,0,28.4,0,.18,2,.18);box(g,GOLD,0,28.7,0,1,.18,.18);for(const y of [4,9])box(l,0xffbe68,0,y,3.03,1,2.4,.1);cyl(l,0xfff0c8,0,13,3.05,2.6,.12,Math.PI/2);box(g,0x20242a,0,13.4,3.2,.12,1,.05);box(g,0x20242a,.32,13,3.2,.7,.12,.05)}
 batch(solid);batch(trim,false);batch(glow,false,false,{basic:true});batch(far,false,false,{kind:'plain'});batch(farGlow,false,false,{basic:true});const bulbs=sets.map(g=>batch(g,false,false,{basic:true}).material)
 // The star on the big tree.
 const big=map.boxes.find(b=>b.k==='xmas'),star=group(moving,big?.x||0,11.85,big?.z||0);star.visible=!!big;for(let i=0;i<5;i++){const a=i/5*Math.PI*2;shape(star,new T.ConeGeometry(.5,1,4),0xffe08a,Math.sin(a)*.3,Math.cos(a)*.3,0,.36,.75,.2,0,0,-a)}ball(star,0xfff3c4,0,0,0,.42,.42,.24);batch(star,false,false,{basic:true})
 const ride=santa();moving.add(ride);ride.visible=false
 if(map.own){map.posts.forEach(p=>lamp(root,0xffb060,p.x,3.8,p.z,60));lamp(root,0xffb765,0,4,20,55)}
 else{lamp(root,0xffb765,0,4.6,6,70,17);lamp(root,0xffb765,0,4.2,-6.6,60,15);lamp(root,0xffa95a,-19,3.6,-8.4,62);lamp(root,0xffb05e,19,3.8,-7,62);lamp(root,0xffb468,0,3.9,17.5,46);lamp(root,0xffa95a,15.4,3.6,10,40)}
 const light={sky:0xb3c3ee,ground:0x9aa6c6,fill:2.5,sun:0xc6d6ff,power:1.75,at:[-24,36,-22]}
 lights(root,true,light)
 return {base:'night',snowy:1,dome:{low:0x3f4d7c,high:0x0e1838,deep:0x070c20,glow:0xdfe8ff,cloud:0x36405f,cover:.6,disc:[-.5,.5,-.7]},fog:[0x33406a,.0088],light,moving,tick(t){
  for(const [i,m] of bulbs.entries())m.color.setScalar(.82+.3*Math.sin(t*1.7+i*Math.PI));star.rotation.y=t*.6
  // Santa passes over about once a minute.
  const u=(t%64)/17;ride.visible=u<1;if(u<1){ride.position.set(-95+190*u,34+13*Math.sin(u*Math.PI)+Math.sin(t*2)*.5,-62);ride.rotation.z=.3*Math.cos(u*Math.PI)}
 }}
}
