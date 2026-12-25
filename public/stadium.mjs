// Art for Stadium: a football field at half size inside a full bowl, with a crowd, a canopy, live video boards and jets.
import {as,T,V,rand,group,shape,box,ball,cyl,beam,batch,texture,plane,sign} from './kit.mjs'
const BLUE=0x1d4b9a,DEEP=0x14305f,RED=0xb8282e,WHITE=0xe9ecef,TURF=0x3d6b33,ALU=0x9aa2a8,BLACK=0x1b1e21,ORANGE=0xd9722a
// The field: half its width and length, the goal lines, and one yard in metres.
const F={x:11.5,z:26,goal:21.667,yard:.43333}
// Shared by everything that moves with the crowd. cheer runs from 0 to 1.
export const mood={time:{value:0},cheer:{value:0},lit:{value:1}}
// Collects shapes with a colour for every point, for curved things that need more than one.
class Soup{
 constructor(){this.p=[];this.c=[];this.x=[];this.uv=[]}
 add(g,geo,color,x=0,y=0,z=0,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0){
  g.updateWorldMatrix(true,false);const m=g.matrixWorld.clone().multiply(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),V(sx,sy,sz))),P=geo.attributes.position,base=this.p.length/3,v=V(0,0,0),c=new T.Color()
  for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);c.set(typeof color==='function'?color(v.x,v.y,v.z):color);v.applyMatrix4(m);this.p.push(v.x,v.y,v.z);this.c.push(c.r,c.g,c.b);this.uv.push(0,0)}
  const flip=m.determinant()<0,I=geo.index,n=I?I.count:P.count;for(let i=0;i<n;i+=3){const t=[0,1,2].map(k=>base+(I?I.getX(i+k):i+k));if(flip)t.reverse();this.x.push(...t)}
 }
 mesh(root,mat,shadow=true){
  if(!this.x.length)return
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.x);g.computeVertexNormals()
  const o=new T.Mesh(g,mat);o.userData.merged=true;o.castShadow=shadow;o.receiveShadow=true;root.add(o);return o
 }
}
// A surface from a function of u and v, both 0 to 1.
function sheet(nu,nv,at){
 const p=[],x=[],q=V(0,0,0);for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){at(i/nu,j/nv,q);p.push(q.x,q.y,q.z)}
 for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;x.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(x);return g
}
const tubeAlong=(pts,r,n=8,seg=24)=>new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>V(...p))),seg,r,n)
// ---- The field, painted once into a picture. Fine blades are added close up by the shader.
function paint(){
 return texture(2048,2184,(c,W,H)=>{
  const X=x=>(x+30)/60*W,Z=z=>(z+32)/64*H,k=W/60,R=(x,z,w,d)=>c.fillRect(X(x),Z(z),w*k,d*H/64)
  c.fillStyle='#4a5258';c.fillRect(0,0,W,H)
  // Rubber paving round the outside, then dark turf, then the field itself in mown bands.
  for(let i=0;i<9000;i++){const v=60+rand()*40|0;c.fillStyle=`rgba(${v},${v+8},${v+14},.35)`;c.fillRect(rand()*W,rand()*H,2,2)}
  // Cast slabs with joints, tyre tracks, cable covers and drains along the sidelines.
  c.strokeStyle='rgba(20,24,28,.55)';c.lineWidth=1.5;for(let x=-27;x<=27;x+=3){c.beginPath();c.moveTo(X(x),0);c.lineTo(X(x),H);c.stroke()}for(let z=-30;z<=30;z+=3){c.beginPath();c.moveTo(0,Z(z));c.lineTo(W,Z(z));c.stroke()}
  for(let i=-9;i<9;i++)for(let j=-10;j<10;j++){c.fillStyle=rand()<.5?`rgba(255,255,255,${rand()*.05})`:`rgba(0,0,0,${rand()*.09})`;R(i*3,j*3,3,3)}
  for(const s of [-1,1]){
   for(const [x,a] of [[18.2,.16],[19.9,.16],[23.2,.1],[24.8,.1]]){c.strokeStyle=`rgba(12,14,16,${a})`;c.lineWidth=.24*k;c.beginPath();for(let z=-29;z<=29;z++)c.lineTo(X(s*(x+.35*Math.sin(z*.16+x))),Z(z));c.stroke()}
   c.fillStyle='#22272b';R(s*26.3-.14,-29,.28,58);c.fillStyle='#6d767d';for(let z=-29;z<29;z+=.24)R(s*26.3-.12,z,.24,.09)
   c.fillStyle=s<0?'rgba(29,75,154,.85)':'rgba(217,114,42,.85)';R(s*17.35-.22,-29,.44,58);c.fillStyle='rgba(240,241,236,.85)';R(s*17.72-.05,-29,.1,58)
   for(const z of [6.6,-21.5+4.4]){c.save();c.translate(X(s*22.4),Z(z));c.rotate(s>0?-Math.PI/2:Math.PI/2);c.fillStyle='rgba(240,241,236,.7)';c.font='800 '+1.15*k+'px Cond,Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(s<0?'HOME':'VISITORS',0,0);c.restore()}
  }
  c.fillStyle='#2c4f29';R(-F.x-4.4,-29,F.x*2+8.8,58)
  for(let i=-6;i<6;i++){c.fillStyle=i&1?'#416f35':'#37632e';R(-F.x,i*F.yard*10,F.x*2,F.yard*10);for(const s of [0,1]){c.fillStyle='rgba(255,255,220,.035)';if(s)R(-F.x,i*F.yard*10+F.yard*5,F.x*2,F.yard*5)}}
  // End zones.
  for(const s of [-1,1]){
   c.fillStyle=s>0?'#a3521f':'#1b4488';R(-F.x,s>0?F.goal:-F.z,F.x*2,F.z-F.goal)
   c.save();c.translate(X(0),Z(s*(F.goal+F.z)/2));if(s>0)c.rotate(Math.PI);c.textAlign='center';c.textBaseline='middle';c.font='900 '+3.5*k+'px Cond,Impact,Arial';c.lineWidth=.3*k;c.strokeStyle=s>0?'#4a2410':'#0c2146';c.fillStyle='#f3f1ea';const w=s>0?'RAIDERS':'WARDENS';c.letterSpacing=.7*k+'px';c.strokeText(w,0,.14*k);c.fillText(w,0,.14*k);c.restore()
  }
  c.fillStyle='#f0f1ec'
  // Sidelines are broad and white, with a dashed line behind them for the coaches.
  for(const s of [-1,1]){R(s>0?F.x:-F.x-.8,-F.z-.8,.8,F.z*2+1.6);R(-F.x-.8,s>0?F.z:-F.z-.8,F.x*2+1.6,.8)}
  for(let z=-F.z;z<F.z;z+=1.1)for(const s of [-1,1])R(s*(F.x+2.3)-.05,z,.1,.6)
  for(let y=-50;y<=50;y+=5){const z=y*F.yard,w=Math.abs(y)===50?.2:.11;R(-F.x,z-w/2,F.x*2,w)}
  for(let y=-50;y<50;y++)if(y%5)for(const x of [-F.x+.2,-2.1,1.8,F.x-.5])R(x,y*F.yard-.035,.3,.07)
  // Numbers read from the nearer sideline, with an arrow towards the closer goal line.
  for(let y=-40;y<=40;y+=10)for(const s of [-1,1]){
   c.save();c.translate(X(s*7.7),Z(y*F.yard));c.rotate(s>0?-Math.PI/2:Math.PI/2);c.font='900 '+1.75*k+'px Cond,Impact,Arial';c.textAlign='center';c.textBaseline='middle';const n=String(50-Math.abs(y));c.fillText(n[0],-.72*k,.08*k);c.fillText(n[1],.72*k,.08*k)
   if(y){const d=Math.sign(y)*(s>0?-1:1);c.beginPath();c.moveTo(d*1.75*k,-.22*k);c.lineTo(d*1.75*k,.22*k);c.lineTo(d*2.2*k,0);c.fill()}
   c.restore()
  }
  // The mark at midfield.
  c.save();c.translate(X(0),Z(0));c.scale(k*3.9,k*3.9);c.fillStyle='#f0f1ec';c.beginPath();c.arc(0,0,1.04,0,7);c.fill();c.fillStyle='#1b4488';c.beginPath();c.arc(0,0,.97,0,7);c.fill();c.fillStyle='#d9722a';c.beginPath();c.moveTo(-.5,-.55);c.lineTo(.72,-.55);c.lineTo(.6,-.25);c.lineTo(-.16,-.25);c.lineTo(-.24,-.05);c.lineTo(.42,-.05);c.lineTo(.3,.25);c.lineTo(-.36,.25);c.lineTo(-.52,.68);c.lineTo(-.86,.68);c.fill();c.restore()
  // Wear down the middle, where the play is.
  for(let i=0;i<2600;i++){const z=(rand()+rand()-1)*20,x=(rand()+rand()+rand()-1.5)*4.6,r=(.1+rand()*.4)*k;c.fillStyle=rand()<.5?'rgba(96,92,52,.05)':'rgba(24,44,20,.06)';c.beginPath();c.ellipse(X(x),Z(z),r,r*.5,rand()*3,0,7);c.fill()}
 })
}
function field(root){
 const map=paint();map.anisotropy=8;const m=new T.MeshLambertMaterial({map})
 m.onBeforeCompile=s=>{
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vTurf;').replace('#include <begin_vertex>','#include <begin_vertex>\nvTurf=(modelMatrix*vec4(position,1.)).xz;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vTurf;float th(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}\nfloat blades(vec2 p,float lean){p=vec2(p.x+p.y*lean,p.y*.24);vec2 i=floor(p),f=fract(p);float h=th(i);return h*smoothstep(.5,.08,abs(f.x-.5))*(.45+.55*f.y);}').replace('#include <map_fragment>',`#include <map_fragment>
   {float grass=step(abs(vTurf.x),15.9),near=1.-smoothstep(.004,.03,max(fwidth(vTurf.x),fwidth(vTurf.y)));
   if(near>0.){
    float b=max(blades(vTurf*90.,.35),max(blades(vTurf*76.+13.,-.5),blades(vTurf.yx*84.+5.,.2)));
    float r=th(floor(vTurf*160.));
    diffuseColor.rgb*=mix(1.,mix(.86+.22*r,.5+.95*b,grass),near);
    // Crumbs of rubber between the blades.
    diffuseColor.rgb*=1.-near*grass*.5*step(.965,th(floor(vTurf*230.)));
   }}`)
 }
 const o=new T.Mesh(new T.PlaneGeometry(60,64),m);o.rotation.x=-Math.PI/2;o.receiveShadow=true;o.userData.merged=true;root.add(o)
}
// ---- The bowl. Everything follows one line round the field, a rectangle with round corners.
const RING=(()=>{
 const hx=29,hz=31,r=7,out=[],edge=(x0,z0,x1,z1,nx,nz,n)=>{for(let i=0;i<n;i++){const t=i/n;out.push({x:x0+(x1-x0)*t,z:z0+(z1-z0)*t,nx,nz})}},arc=(cx,cz,a)=>{for(let i=0;i<9;i++){const t=a+i/9*Math.PI/2;out.push({x:cx+Math.cos(t)*r,z:cz+Math.sin(t)*r,nx:Math.cos(t),nz:Math.sin(t)})}}
 edge(hx,-hz+r,hx,hz-r,1,0,8);arc(hx-r,hz-r,0);edge(hx-r,hz,-hx+r,hz,0,1,8);arc(-hx+r,hz-r,Math.PI/2);edge(-hx,hz-r,-hx,-hz+r,-1,0,8);arc(-hx+r,-hz+r,Math.PI);edge(-hx+r,-hz,hx-r,-hz,0,-1,8);arc(hx-r,-hz+r,Math.PI*1.5)
 out.push({...out[0]});return out
})()
const at=(q,o)=>[q.x+q.nx*o,q.z+q.nz*o]
// The roof stands high over the sidelines and dips towards the end zones.
const dip=q=>-7*Math.min(1,Math.max(0,(Math.abs(q.z)-14)/17))
// Sweeps a line of [offset, height] points round the ring. bend moves the height by place. s is metres along, for textures.
function sweep(pts,{bend=0,flip=false,tile=1}={}){
 const p=[],uv=[],x=[],n=pts.length;let s=0
 RING.forEach((q,i)=>{
  if(i){const [ax,az]=at(RING[i-1],pts[0][0]),[bx,bz]=at(q,pts[0][0]);s+=Math.hypot(bx-ax,bz-az)}
  let v=0;pts.forEach(([o,y],j)=>{const [a,b]=at(q,o);if(j)v+=Math.hypot(o-pts[j-1][0],y-pts[j-1][1]);p.push(a,y+bend*dip(q),b);uv.push(s/tile,v)})
  if(i)for(let j=0;j<n-1;j++){const a=(i-1)*n+j,b=a+1,c=i*n+j,d=c+1;x.push(...(flip?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
 })
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(x);g.computeVertexNormals();return g
}
const LOWER={rows:24,o:.5,y:4.5,do:.86,dy:.5},UPPER={rows:27,o:19.6,y:23,do:.82,dy:.6}
// One upright strip per row. The shader draws the people, so the whole crowd is one draw call.
function crowd(root){
 const p=[],n=[],seat=[],x=[];let row=0
 for(const d of [LOWER,UPPER])for(let r=0;r<d.rows;r++,row++){
  const o=d.o+r*d.do,y=d.y+r*d.dy;let s=row*3.7
  RING.forEach((q,i)=>{
   if(i){const [ax,az]=at(RING[i-1],o),[bx,bz]=at(q,o);s+=Math.hypot(bx-ax,bz-az)}
   const [a,b]=at(q,o);for(const h of [0,1.55]){p.push(a,y+h,b);n.push(-q.nx*.82,.57,-q.nz*.82);seat.push(s,row,h)}
   if(i){const k=p.length/3-4;x.push(k,k+1,k+2,k+1,k+3,k+2)}
  })
 }
 const g=new T.BufferGeometry();for(const [k,a] of [['position',p],['normal',n],['seat',seat]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));g.setIndex(x)
 const m=new T.MeshLambertMaterial({side:T.DoubleSide,color:0xffffff});m.defines={BARE:1}
 m.onBeforeCompile=s=>{
  s.uniforms.moodTime=mood.time;s.uniforms.cheer=mood.cheer
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 seat;varying vec3 vSeat;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSeat=seat;')
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
   varying vec3 vSeat;uniform float moodTime,cheer;float ch(vec2 p){return fract(sin(dot(p,vec2(17.13,71.7)))*43758.5);}
   vec3 coat(float k){return k<.34?vec3(.035,.1,.36):k<.5?vec3(.42,.035,.045):k<.63?vec3(.62,.64,.66):k<.74?vec3(.5,.16,.03):k<.87?vec3(.035,.04,.05):vec3(.13,.15,.18);}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   {
    float u=vSeat.x/.56,id=floor(u),px=fwidth(u);vec2 q=vec2((u-id-.5)*.56,vSeat.z);
    float a=ch(vec2(id,vSeat.y)),b=ch(vec2(id+3.3,vSeat.y*1.7)),c=ch(vec2(id*1.9,vSeat.y+9.1));
    // Stairs every fourteen metres, and a few empty seats.
    if(mod(vSeat.x-vSeat.y*3.7,14.)<1.25||c>.95)discard;
    float hype=clamp(cheer*1.4-b*.4,0.,1.),stand=step(b,.42+hype);
    // A wave goes round now and then.
    float wave=smoothstep(.93,1.,sin(vSeat.x*.028-moodTime*1.1))*step(.72,sin(moodTime*.09+1.));stand=max(stand,wave);hype=max(hype,wave);
    q.x+=.025*sin(moodTime*(1.3+a)+b*30.);q.y+=(1.-stand)*.3-hype*.13*abs(sin(moodTime*(5.5+2.5*a)+c*20.));
    float w=.2+.035*c,side=q.x/w;
    float body=step(abs(q.x),w*(1.-.42*smoothstep(.98,1.16,q.y)))*step(q.y,1.13),head=step(length((q-vec2(.0,1.27))*vec2(1.,.82)),.105);
    float raise=step(1.-b,.1+hype*.75),arm=raise*step(abs(abs(q.x)-.2-.05*sin(moodTime*6.+a*9.)*hype),.045)*step(1.,q.y)*step(q.y,1.46+.08*a);
    vec3 cloth=coat(a),skin=mix(vec3(.62,.36,.25),vec3(.2,.09,.05),step(.72,c)*b);
    vec3 col=cloth*(.55+.6*sqrt(max(0.,1.-side*side)))*(.45+.6*smoothstep(.2,1.1,q.y));
    col=mix(col,coat(fract(a*7.3+.2))*1.1,step(abs(q.y-1.1),.05)*step(.5,b)*body);
    float hat=step(1.29,q.y);col=mix(col,mix(skin,coat(fract(c*5.1))*1.15,hat*step(.25,a)),head*(1.-body*step(q.y,1.12)));
    col=mix(col,mix(cloth,skin,step(1.36,q.y)),arm*(1.-head));
    // Far away single people are smaller than a pixel, so fade to their average and never flicker.
    float far=smoothstep(.45,1.1,px);if(far<.5&&body+head+arm<.5)discard;if(far>=.5&&vSeat.z>1.12)discard;
    vec3 mass=mix(vec3(.13,.14,.2),coat(ch(vec2(floor(u/3.),vSeat.y))),.45)*(.6+.35*smoothstep(.3,1.1,vSeat.z));
    diffuseColor.rgb=mix(col,mass,far);
   }`)
 }
 const o=new T.Mesh(g,m);o.userData.merged=true;root.add(o)
}
const ribbonText=['MAKE SOME NOISE','WELCOME TO BUFFALO','DEFENSE','RAIDERS  VS  WARDENS','THIS IS OUR HOUSE','STAY OFF THE LINE WHEN THE JETS COME IN']
const ribbon=()=>{const t=texture(4096,64,(c,W,H)=>{c.fillStyle='#07132e';c.fillRect(0,0,W,H);c.textBaseline='middle';c.textAlign='center';ribbonText.forEach((s,i)=>{const w=W/ribbonText.length,x=w*i;if(i%2){c.fillStyle='#8f2b12';c.fillRect(x,0,w,H)}c.fillStyle='#ffffff';c.font='800 46px Cond,Arial';c.fillText(s,x+w/2,H/2+3,w*.86);c.fillStyle='#ffb23e';for(let j=0;j<3;j++)c.fillRect(x+4+j*9,8,5,H-16)})});t.wrapS=T.RepeatWrapping;t.anisotropy=8;return t}
function bowl(root,moving){
 const lit=(geo,color,o={})=>{const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide,...o}));m.userData.merged=true;m.receiveShadow=false;root.add(m);return m},glow=(geo,color)=>{const m=new T.Mesh(geo,new T.MeshBasicMaterial({color,side:T.DoubleSide}));m.userData.merged=true;root.add(m);return m}
 // Concrete steps under each deck, drawn as real steps so the stairs between sections show.
 const steps=d=>{const l=[[d.o-.55,d.y-.05]];for(let r=0;r<d.rows;r++){const o=d.o-.55+r*d.do,y=d.y-.05+r*d.dy;l.push([o,y+.02],[o+d.do,y+.02]);if(r<d.rows-1)l.push([o+d.do,y+d.dy])}return l}
 lit(sweep(steps(LOWER)),0x7d848b);lit(sweep(steps(UPPER)),0x79818a)
 const lo=LOWER.o+LOWER.rows*LOWER.do,ly=LOWER.y+LOWER.rows*LOWER.dy,uo=UPPER.o+UPPER.rows*UPPER.do,uy=UPPER.y+UPPER.rows*UPPER.dy
 // Rail in front of the first row, and the wall behind the lower deck.
 lit(sweep([[-.05,4.15],[-.05,5.05],[.1,5.05],[.1,4.2]]),0x31404f);lit(sweep([[lo-.4,ly-.4],[lo-.4,ly+2.2]]),0x59636c)
 // Two rings of suites, lit from inside, under the upper deck.
 const glass=texture(1024,128,(c,W,H)=>{c.fillStyle='#10161c';c.fillRect(0,0,W,H);for(let i=0;i<16;i++){const x=i*64,on=rand();const g=c.createLinearGradient(0,8,0,112);g.addColorStop(0,on<.86?'#ffe3ae':'#3b4a58');g.addColorStop(.35,on<.86?'#c98f4d':'#26323c');g.addColorStop(1,'#33241a');c.fillStyle=g;c.fillRect(x+3,8,58,104);c.fillStyle='rgba(20,16,14,.85)';for(let j=0;j<5;j++){const u=x+8+rand()*46,h=26+rand()*16;c.beginPath();c.arc(u,112-h,4.5,0,7);c.fill();c.fillRect(u-6,112-h+5,12,h)}c.fillStyle='rgba(180,215,240,.16)';c.beginPath();c.moveTo(x+3,112);c.lineTo(x+30,8);c.lineTo(x+44,8);c.lineTo(x+17,112);c.fill()}c.fillStyle='#8d99a3';for(let i=0;i<=32;i++)c.fillRect(i*32-1,4,i%2?1:4,112)});glass.wrapS=T.RepeatWrapping
 const suites=(o,y,h)=>{const g=sweep([[o,y],[o,y+h]],{tile:26});const U=g.attributes.uv;for(let i=0;i<U.count;i++)U.setY(i,U.getY(i)/h);const m=glow(g,0xffffff);m.material.map=glass;m.material.color.setScalar(.92)}
 suites(lo-.3,ly+1.9,2.9);lit(sweep([[lo-.35,ly+1.9],[lo-1.5,ly+1.9],[lo-1.5,ly+1.3]]),0xb9c2ca);lit(sweep([[lo-.3,ly+4.8],[UPPER.o-1,ly+4.8]]),0x2f3a44)
 // The front of the upper deck carries a ribbon board, and so does the field wall.
 const map=ribbon(),band=new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false}),strip=(o,y,h,n)=>{const g=sweep([[o,y],[o,y+h]],{flip:true}),U=g.attributes.uv,all=U.getX(U.count-1);for(let i=0;i<U.count;i++)U.setXY(i,U.getX(i)/all*n,U.getY(i)/h);const m=new T.Mesh(g,band);m.userData.merged=true;root.add(m)}
 strip(UPPER.o-1.12,UPPER.y-1.75,1.5,4);lit(sweep([[UPPER.o-1,UPPER.y-1.95],[UPPER.o-1.1,UPPER.y-1.95],[UPPER.o-1.1,UPPER.y+.75],[UPPER.o-.8,UPPER.y+.75]]),0x3c4853)
 // Back wall of the upper deck: perforated steel, with the evening sky showing through a slot.
 lit(sweep([[uo-.3,uy-.6],[uo-.3,uy+2.4]]),0x454f59)
 // The canopy: a white underside on steel arms, a bright edge, and its own lights.
 const inner=30,outer=52,edge=46,back=44.5
 lit(sweep([[inner,edge],[inner+7,edge-.4],[outer,back]],{bend:1}),0xe6ecf2,{emissive:0x5a636e});lit(sweep([[inner,edge+1.1],[inner+8,edge+1.6],[outer,back+1.6]],{bend:1}),0xb7c1ca);lit(sweep([[inner,edge],[inner-.35,edge+.55],[inner,edge+1.1]],{bend:1}),0xf4f7f9)
 lit(sweep([[outer,back+1.6],[outer,14]],{bend:1}),0x56616b)
 const far=group(root),glows=group(root);as('metal')
 RING.forEach((q,i)=>{
  if(i===RING.length-1)return
  const d=dip(q),P=(o,y)=>{const [a,b]=at(q,o);return [a,y,b]}
  if(i%2===0){beam(far,0xc8d0d6,P(inner+.6,edge+d-.35),P(outer-1,back+d-.9),.34,.7);beam(far,0x9fa9b2,P(inner+9,edge+d-.6),P(uo-.5,uy+1),.26);beam(far,0x9fa9b2,P(inner+15,back+d-.2),P(uo-.5,uy+1),.26);beam(far,0x87919a,P(uo,uy-1),P(uo,back+d),.42)}
  // Floodlights along the front edge, and a second row further back.
  const yaw=Math.atan2(-q.nx,-q.nz)
  for(const [o,y,w] of [[inner+.9,edge+d-.42,3.2],[inner+8,edge+d-.95,2.2]]){const [a,b]=at(q,o),g=group(far,a,y,b),l=group(glows,a,y,b);g.rotation.y=l.rotation.y=yaw;box(g,0x252b30,0,0,0,w,.34,.8,.5);for(let k=-3;k<=3;k++)box(l,0xfaffff,k*w/7.4,-.2,.14,w/9.4,.06,.52,.5)}
 })
 // Handrails up the stairs, and the mouths of the tunnels between the sections.
 for(let i=2;i<RING.length-1;i+=5){const q=RING[i],yaw=Math.atan2(-q.nx,-q.nz),r=9,[a,b]=at(q,LOWER.o+r*LOWER.do),y=LOWER.y+r*LOWER.dy,g=group(far,a,y,b),l=group(glows,a,y,b);g.rotation.y=l.rotation.y=yaw;box(g,0x8b949c,0,1.3,-.9,3.6,3,2.4);box(g,0x15191d,0,1.1,.34,2.4,2.3,.1);box(l,0xffd89a,0,2.35,.42,1.2,.12,.05);box(g,BLUE,0,2.72,.36,3.2,.34,.08)}
 batch(far,false,false,{kind:'plain'});batch(glows,false,false,{basic:true})
 crowd(root)
 // Video boards hang over both end zones.
 const face=new T.CanvasTexture(Object.assign(document.createElement('canvas'),{width:1024,height:400}));face.colorSpace=T.SRGBColorSpace;face.anisotropy=8;face.generateMipmaps=true
 const shown=new T.MeshBasicMaterial({map:face,toneMapped:false,fog:false}),frames=group(root);as('metal')
 for(const s of [-1,1]){const g=group(moving,0,31.2,s*47.5);g.rotation.y=s>0?Math.PI:0;plane(g,shown,0,0,.72,35,13.67);const f=group(frames,0,31.2,s*47.5);f.rotation.y=g.rotation.y;box(f,0x1e242a,0,0,0,36.4,14.9,1.3);box(f,0x9aa5ae,0,7.6,0,37,.35,1.7);box(f,0x9aa5ae,0,-7.6,0,37,.35,1.7);for(const u of [-13,-4.5,4.5,13])beam(f,0x87919a,[u,7.4,-.4],[u*1.05,6.6,-13.4],.3)}
 batch(frames,false,false,{kind:'plain'})
 return {map,face,band}
}
// What the boards show: the score, the clock, who is left, and news as it happens.
function board(c,W,H,r,news){
 const text=(s,x,y,size,color,align='center',most)=>{c.fillStyle=color;c.font='800 '+size+'px Cond,Arial';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y,most)}
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0a1838');g.addColorStop(1,'#050b1b');c.fillStyle=g;c.fillRect(0,0,W,H)
 if(news){c.fillStyle=news.bg;c.fillRect(0,0,W,H);c.fillStyle='rgba(255,255,255,.07)';for(let i=-2;i<12;i++){c.beginPath();c.moveTo(i*110,H);c.lineTo(i*110+160,0);c.lineTo(i*110+205,0);c.lineTo(i*110+45,H);c.fill()}text(news.top,W/2,H*.41,170,'#ffffff','center',W*.92);text(news.sub,W/2,H*.76,58,'#ffffff','center',W*.9);return}
 for(const [t,x,col,name] of [[0,0,'#b8571c','RAIDERS'],[1,W-330,'#1f56ad','WARDENS']]){
  c.fillStyle=col;c.fillRect(x,0,330,H);c.fillStyle='rgba(0,0,0,.22)';c.fillRect(x,0,330,86);text(name,x+165,46,64,'#fff','center',300);text(String(r?.score?.[t]??0),x+165,212,210,'#fff')
  const n=r?.alive?.[t];if(n!=null)for(let i=0;i<Math.min(5,n[1]);i++){c.fillStyle=i<n[0]?'#fff':'rgba(255,255,255,.22)';c.beginPath();c.arc(x+165+(i-(Math.min(5,n[1])-1)/2)*44,348,14,0,7);c.fill()}
 }
 text(r?.title||'FAULTLINE',W/2,62,58,'#ffc04a','center',320);text(r?.clock||'GAME DAY',W/2,196,r?.clock?178:92,r?.hot?'#ff5a44':'#fff','center',320);text(r?.note||'BUFFALO, NEW YORK',W/2,336,44,'#a9c1ec','center',320)
}
// ---- What stands on the field and round it. x, z, w, d and h come from the collision box.
const LOOK=[[0x3a4249,0x59646e],[0x20406e,0x7fb0d8],[0xd4d9dd,0x9fa8b0]]
let sides_,spill_,club=0
const CLUBS=['END ZONE CLUB','THE 50','BLUE LINE','FIELD SUITES','PRESS','LOCKER ROOM','NORTH CLUB','TOUCHLINE']
let punched
const perforated=()=>punched||(punched=new T.MeshLambertMaterial({map:texture(512,512,(c,W,H)=>{c.fillStyle='#4c565f';c.fillRect(0,0,W,H);for(let y=0;y<16;y++)for(let x=0;x<16;x++){const s=6+9*Math.abs(Math.sin(x*.37+y*.21)*Math.cos(y*.31-x*.11)),a=x*32+16,b=y*32+16,f=(x+y)%2?1:-1;c.fillStyle='#14181c';c.beginPath();c.moveTo(a-s,b+f*s*.8);c.lineTo(a+s,b+f*s*.8);c.lineTo(a,b-f*s*.8);c.fill();c.fillStyle='rgba(190,205,220,.35)';c.fillRect(a-s,b+s*.8,s*2,1.4)}c.strokeStyle='#23292e';c.lineWidth=5;c.strokeRect(0,0,W,H);c.strokeStyle='#76828c';c.lineWidth=1.5;c.strokeRect(5,5,W-10,H-10)})}),punched.map.wrapS=punched.map.wrapT=T.RepeatWrapping,punched)
const shells=[]
const mullion=[0x1b2126,0x2a3540,0x7c868e]
function suite(k,b){
 const {x,z,w,d,h,v}=b,{solid,trim,glow}=k,[wall,edge]=LOOK[v]
 as('concrete');box(solid,0x9a9c9b,x,.45,z,w+.06,.9,d+.06);as('metal');box(solid,wall,x,h/2+.4,z,w-.04,h-.8,d-.04)
 // A roof with a deep white edge, a parapet rail and plant.
 box(solid,0xdfe3e6,x,h-.2,z,w+.34,.42,d+.34);box(trim,edge,x,h+.03,z,w+.1,.06,d+.1);box(solid,0x88929a,x-w*.18,h+.42,z,1.5,.8,1.3);for(let i=0;i<5;i++)box(trim,0x59636c,x-w*.18,h+.2+i*.13,z+.67,1.3,.05,.05)
 cyl(trim,0x9aa3aa,x+w*.24,h+.4,z-d*.2,.5,.8)
 sides_(trim,b,(f,W,dep,i)=>{
  const l=group(glow,x,0,z);l.rotation.y=f.rotation.y
  const name=W>4.6&&i%2===(w>=d?0:1),n=Math.max(2,Math.round(W/1.45)),step=(W-.3)/n;as('metal')
  for(const s of [-1,1])box(f,edge,s*(W/2-.09),h/2,dep+.03,.2,h-.5,.1)
  if(v===0){
   // Folded steel panels with a pattern of holes, as on the real stadium's outside.
   const pw=W-.44,ph=h-1.95;const o=plane(f,perforated(),0,.95+ph/2,dep+.05,pw,ph),U=o.geometry.attributes.uv;for(let j=0;j<U.count;j++)U.setXY(j,U.getX(j)*Math.max(1,Math.round(pw/1.7)),U.getY(j)*Math.max(1,Math.round(ph/1.7)))
   for(let j=1;j<n;j++)box(f,0x6b7781,(j/n-.5)*(W-.3),.95+ph/2,dep+.07,.05,ph,.07)
   if(name){box(f,0x2a3036,0,1.18,dep+.1,1.7,2.36,.12);for(const s of [-1,1]){box(l,0xffd9a0,s*.39,1.2,dep+.165,.64,2,.01);box(f,0x3a434b,s*.39,1.2,dep+.18,.05,2,.02);box(f,0xc9d0d5,s*.1,1.12,dep+.2,.04,.5,.05)}box(f,edge,0,2.52,dep+.45,2.3,.1,.8);box(l,0xfff1d6,0,2.46,dep+.45,1.8,.02,.5);spill_(l,0xffd9a0,0,dep+1.1,2.6,.55)}
  }else{
   // A glass front with lit rooms behind it.
   for(let j=0;j<n;j++){
    const u=(j+.5-n/2)*step,on=v===2||rand()<.75,y0=.95,y1=h-1.02,H=y1-y0,m=(y0+y1)/2
    box(on?l:f,on?(v===2?0xbcd9f2:0xf2c98d):0x1a2a3a,u,m,dep+.03,step-.06,H,.02)
    if(on){box(l,v===2?0xe9f5ff:0xfff0d0,u,y1-.22,dep+.045,step*.7,.09,.01);box(f,v===2?0x33475c:0x5a3f28,u,y0+.28,dep+.045,step-.08,.56,.012);// Televisions and lamps, but nobody: a shape in a window would look like an enemy.
     const p=rand();if(p<.4){box(f,0x14181c,u,y1-.72,dep+.048,step*.62,.46,.012);box(l,p<.2?0x4d8f4a:0x4a76c4,u,y1-.72,dep+.056,step*.56,.4,.004)}else if(p<.7)box(l,0xffffff,u,y0+.72,dep+.046,.2,.24,.01)}
    // Sky caught in the glass.
    box(f,v===2?0xdcebf6:0x9dbdd8,u-step*.22,m,dep+.052,.05,H,.004,0,0,.16);box(f,v===2?0xdcebf6:0x9dbdd8,u-step*.12,m,dep+.052,.02,H,.004,0,0,.16)
   }
   for(let j=0;j<=n;j++)box(f,mullion[v],(j/n-.5)*(W-.3),h/2-.03,dep+.07,.07,h-1.96,.1);for(const y of [.95,2.35,h-1.02])box(f,mullion[v],0,y,dep+.07,W-.3,.07,.1)
   if(i%2===0||W>5)spill_(l,v===2?0xbcd9f2:0xffd09a,0,dep+1.1,3,.4)
  }
  if(name){const s=CLUBS[club++%CLUBS.length];sign(f,s,'#0d1c38','#f4f6fa',0,h-.66,dep+.12,Math.min(W-.5,3.6),.56);box(l,0xff9a3c,0,h-.98,dep+.12,Math.min(W-.5,3.6),.05,.03)}
  else for(let j=0;j<n*2;j++)box(f,0x59646d,(j+.5-n)*step/2,h-.66,dep+.02,.05,.5,.06)
 })
}
function case_(k,b){
 const {x,z,w,d,h,v}=b,g=group(k.trim,x,0,z),n=h>1.9?2:1,H=(h-.14)/n,skin=[0x20242a,0x848d95,0x1f3f73][v]
 for(let i=0;i<n;i++){
  const y=.14+H*i+H/2;as('wood');box(k.solid,skin,x,y,z,w-.07,H-.05,d-.07);as('metal')
  for(const s of [-1,1]){for(const t of [-1,1]){box(g,ALU,s*(w/2-.045),y,t*(d/2-.045),.09,H-.03,.09);ball(g,0xc3cad0,s*(w/2-.03),y+H/2-.05,t*(d/2-.03),.13,.13,.13);ball(g,0xc3cad0,s*(w/2-.03),y-H/2+.05,t*(d/2-.03),.13,.13,.13)}for(const e of [-1,1]){box(g,ALU,0,y+e*(H/2-.035),s*(d/2-.035),w-.1,.07,.07);box(g,ALU,s*(w/2-.035),y+e*(H/2-.035),0,.07,.07,d-.1)}}
  sides_(g,{...b,x:0,z:0},(f,W,dep)=>{box(f,ALU,0,y+H*.22,dep-.015,W-.12,.05,.05);for(const u of W>1.8?[-.28,.28]:[0]){box(f,0xb9c1c8,u*W,y+H*.2,dep,.2,.2,.05);box(f,0x3a4046,u*W,y+H*.2,dep+.025,.09,.12,.03)}for(const u of W>1.8?[-.3,.3]:[0]){box(f,0x101316,u*W,y-H*.14,dep-.02,.34,.22,.05);box(f,0x9aa2a8,u*W,y-H*.1,dep+.02,.26,.035,.05)}})
 }
 for(const s of [-1,1])for(const t of [-1,1]){cyl(g,0x16181a,s*(w/2-.22),.075,t*(d/2-.22),.15,.06,0,Math.PI/2);box(g,0x7d868d,s*(w/2-.22),.13,t*(d/2-.22),.14,.05,.14)}
 sign(g,v===1?'BROADCAST':v?'WARDENS':'STAGE','#0c0f12','#e8ebee',0,.14+H*.36,d/2-.025,Math.min(w*.4,.9),.17)
}
const lump=(x,y,z)=>.5+.5*Math.sin(x*3.1+Math.sin(z*2.3)*1.4)*Math.cos(z*2.7+Math.sin(y*3.7+x)*1.2)
function heap(k,b){
 const {x,z,w,d,h}=b,s=x*3.7+z*1.9,geo=sheet(40,16,(u,v,q)=>{const a=-u*Math.PI*2,t=v*Math.PI/2,r=Math.cos(t)**.62,c=Math.cos(a),n=Math.sin(a),e=1/Math.max(.001,(Math.abs(c)**3.2+Math.abs(n)**3.2)**(1/3.2)),X=c*e*r,Z=n*e*r,Y=Math.sin(t)**.8,m=lump(X*1.5+s,Y*1.4,Z*1.5-s)*.15+lump(X*3.4+s,Y*3,Z*3.4)*.035;q.set(X*(w/2)*(1.02-m*.8),Y*h*(1.02-m*.9)-.02,Z*(d/2)*(1.02-m*.8))})
 k.snow.add(k.trim,geo,(X,Y,Z)=>{const t=lump(X*4+s,Y*3,Z*4);return new T.Color(0xfafcff).lerp(new T.Color(0xc3cfde),.5*(1-Math.min(1,Y/h*1.3))*(.5+t))},x,0,z)
 for(let i=0;i<14;i++){const a=rand()*6.3,r=.52+rand()*.12;k.snow.add(k.trim,new T.IcosahedronGeometry(.5,1),rand()<.5?0xe3eaf3:0xc9d4e2,x+Math.cos(a)*w*r,.07,z+Math.sin(a)*d*r,.2+rand()*.24,.16+rand()*.14,.2+rand()*.24,rand()*3,rand()*3)}
}
// A cab and body in profile, extruded across the width. pts are [forward, up].
const hull=(pts,w,r=.07)=>{const s=new T.Shape();pts.forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b));s.closePath();const g=new T.ExtrudeGeometry(s,{depth:w-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelOffset:-r,bevelSegments:3});g.translate(0,0,-(w-2*r)/2);g.rotateY(-Math.PI/2);return g}
function wheel(k,g,x,z,r=.42){
 const tyre=new T.LatheGeometry([[.21,-.12],[.36,-.135],[.42,-.1],[.425,0],[.42,.1],[.36,.135],[.21,.12]].map(([a,b])=>new T.Vector2(a*r/.42,b)),26);k.paint.add(g,tyre,0x15171a,x,r,z,1,1,1,0,0,Math.PI/2)
 const s=Math.sign(x);cyl(g,0xaab2b8,x+s*.07,r,z,r*1.04,.1,0,Math.PI/2);cyl(g,0x3c4349,x+s*.115,r,z,r*.44,.04,0,Math.PI/2);for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl(g,0x5d666d,x+s*.13,r+Math.sin(a)*r*.33,z+Math.cos(a)*r*.33,.05,.03,0,Math.PI/2)}
}
function truck(k,b){
 const {x,z,w,d,h,v}=b,g=group(k.trim,x,0,z),l=group(k.glow,x,0,z),L=d/2,W=w-.1,P=(geo,c,...m)=>k.paint.add(g,geo,c,...m);as('metal')
 if(v===0){
  // Ambulance. It faces up the field.
  P(hull([[-L,.42],[L-.12,.42],[L,.62],[L-.02,1.16],[L-.95,1.32],[L-1.62,2.02],[L-1.75,2.12],[-L,2.12]],W-.14),(X,Y)=>Y<.62?0x8a1f24:0xe6eaed);P(hull([[-L,.6],[L-1.72,.6],[L-1.72,h-.32],[L-1.95,h-.14],[-L,h-.14]],W),0xeceff1)
  for(const s of [-1,1]){
   box(g,RED,s*(W/2+.004),1.14,-L*.32,.012,.26,d*.62);box(g,0xf2a23a,s*(W/2+.006),.94,-L*.32,.012,.07,d*.62);box(g,0x1a222a,s*(W/2-.052),1.62,L-1.62,.02,.56,.72);box(g,0x20303c,s*(W/2+.004),2.02,-L*.5,.014,.44,.9)
   const f=group(g,s*(W/2+.012),0,-L*.32);f.rotation.y=s*Math.PI/2;sign(f,'AMBULANCE','#eceff1','#8a1f24',0,1.62,.002,2.1,.34);for(const u of [-.06,.06])box(f,0xaeb6bc,s*u-1.25,1.4,.002,.015,1.5,.01)
   box(g,0x24292e,s*(W/2+.1),1.52,L-1.35,.2,.3,.12);box(l,0xff4a3a,s*(W/2-.2),h-.2,-L-.004,.26,.14,.02);box(l,0xff3a30,s*(W/2-.13),.86,-L-.01,.14,.3,.02);box(l,0xfff6de,s*(W/2-.26),.94,L+.0,.34,.2,.03)
  }
  P(new T.PlaneGeometry(W-.42,.92),0x141c24,0,1.68,L-1.265,1,1,1,-.765);box(g,0x23292e,0,.86,L-.005,W-.86,.3,.04);for(let i=0;i<5;i++)box(g,0x8c959c,0,.75+i*.055,L+.018,W-.9,.014,.02);box(g,0x3c444b,0,.5,L-.02,W-.05,.2,.16);box(g,0x3c444b,0,.48,-L+.02,W,.18,.14)
  for(const u of [-.42,.42]){box(g,0xd9dee2,u,1.5,-L-.02,.8,1.7,.04);box(g,0x20303c,u,1.95,-L-.045,.54,.5,.02)}box(g,0xa9b1b7,.06,1.3,-L-.06,.04,.34,.05)
  box(g,0x1d2226,0,h-.11,L-2.05,W-.3,.08,.3);for(let i=0;i<6;i++)box(l,i%2?0x3f7dff:0xff3a30,(i-2.5)*.32,h-.035,L-2.05,.27,.07,.24);spill_(l,0xff4a3a,0,L+1.2,2.4,.35)
 }else{
  // Snow plough: a flatbed with a salt hopper, and the blade up front.
  const c=0xd98a1f,F=L-.62;P(hull([[-L+.1,.56],[F,.56],[F,1.24],[F-1.05,1.42],[F-1.42,2.2],[F-2.35,2.24],[F-2.42,.9],[-L+.1,.9]],W-.2),(X,Y)=>Y<.7?0x24282c:c)
  P(new T.PlaneGeometry(W-.5,.82),0x141c24,0,1.8,F-1.2,1,1,1,-.44);for(const s of [-1,1]){box(g,0x1a222a,s*(W/2-.095),1.78,F-1.86,.02,.56,.74);box(l,0xfff6de,s*(W/2-.36),1.02,F+.005,.36,.2,.03);box(g,0x24292e,s*(W/2+.02),1.7,F-1.42,.22,.32,.1);box(g,0x1c2024,s*(W/2-.24),.56,-.35,.3,.2,1.9)}
  box(g,0x23292e,0,1,F+.01,W-1.15,.32,.03);box(g,0x33393f,0,.84,-L+1.55,W-.12,.12,2.7);const bin=new T.CylinderGeometry(.5,.24,1,4,1);bin.rotateY(Math.PI/4);P(bin,0x8d979e,0,1.42,-L+1.55,(W-.2)*1.41,1.05,2.4*1.41);P(new T.SphereGeometry(.5,20,8,0,7,0,1.57),0xdfe6ee,0,1.92,-L+1.55,W-.35,.7,2.2);for(const s of [-1,1])for(const u of [-.9,0,.9])beam(g,0x5a646c,[s*(W/2-.12),.9,-L+1.55+u],[s*(W/2-.08),1.95,-L+1.55+u],.08)
  const blade=sheet(24,8,(u,t,q)=>{const a=-.55+t*1.5;q.set((u-.5)*(w+.0),.5+Math.sin(a)*.5,-Math.cos(a)*.42+.42)});for(const s of [0,1])P(blade,s?0x7f3a12:0xb8bfc5,0,0,L-.44-s*.03,s?-1:1,1,1);for(let i=0;i<4;i++)beam(g,0x7f3a12,[(i-1.5)*.6,.2,L-.5],[(i-1.5)*.6,.94,L-.36],.07);for(const s of [-1,1])beam(g,0x33393f,[s*.4,.55,F-.1],[s*.75,.5,L-.45],.1)
  cyl(l,0xffab2e,0,2.36,F-1.9,.24,.18);box(g,0x24282c,0,2.26,F-1.9,.5,.05,.2);spill_(l,0xffab2e,0,F-1.9,3,.3)
 }
 for(const s of [-1,1])for(const t of [L-1.05-(v?.5:0),-L+1.15])wheel(k,g,s*(W/2-.12),t)
}
// The inflatable helmets. Everything inside the shell's outline is one curved sheet, open at the face.
function helmet(k,b){
 const {x,z,w,d,h,v}=b,g=group(k.trim,x,0,z);if(v)g.rotation.y=Math.PI
 const main=v?0x17407f:0x23262b,line=v?0xe9ecef:ORANGE,mask=v?0xd7dce0:0xb9c0c6,shell=v?DEEP:0x17191c,W=w/2-.06,D=d/2-.05
 // It looks along -z here. a turns round the crown, t climbs from the hem to the top.
 const form=(a,t,q,o=0)=>{const c=Math.cos(t),y=Math.sin(t),s=Math.sin(a),f=Math.cos(a),e=.9+.1*Math.abs(Math.sin(a*2)),r=(c**.72)*e;q.set(s*r*(W+o),1.05+(h-1.13+o)*y**.92,-f*r*(D+o)*(f>0?.98:1)+.0);return q}
 const open=a=>{const q=Math.abs(a);return q<.98?.74-.12*Math.cos(q*3):q<1.42?.74-(q-.98)/.44*.9:-.16}
 shellOf(sheet(96,44,(u,t,q)=>{const a=(u-.5)*Math.PI*2*-1,lo=open(a);form(a,Math.max(0,lo)+(Math.PI/2-Math.max(0,lo))*t,q);if(lo<0&&t===0)q.y=.32;else if(lo<0&&t<.09){q.y=.32+(q.y-.32)*t/.09}}))
 function P(geo,c,...m){k.gloss.add(g,geo,c,...m)}
 // The stripes come from a picture, so their edges stay sharp.
 function shellOf(geo){
  const p=geo.attributes.position,uv=[];for(let i=0;i<p.count;i++)uv.push(p.getX(i)/w+.5,.5);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals()
  const css=c=>'#'+c.toString(16).padStart(6,'0'),mat=shells[v]??=new T.MeshPhongMaterial({side:T.DoubleSide,specular:0x8d96a0,shininess:80,map:texture(2048,4,(c,A,H)=>{const S=(r,q)=>{c.fillStyle=css(q);c.fillRect(A/2-r/w*A,0,r*2/w*A,H)};c.fillStyle=css(main);c.fillRect(0,0,A,H);S(.5,shell);S(.47,v?RED:WHITE);S(.33,line)})})
  const o=new T.Mesh(geo,mat);o.userData.merged=true;o.castShadow=o.receiveShadow=true;k.solid.updateWorldMatrix(true,false);g.updateWorldMatrix(true,false);o.applyMatrix4(k.home.matrixWorld.clone().invert().multiply(g.matrixWorld));k.home.add(o)
 }
 // Ribbed air tubes along the hem and round the face, the dark inside, and the padding.
 const rim=[];for(let i=0;i<=60;i++){const a=(i/60-.5)*2*1.42,q=V(0,0,0);form(a,Math.max(0,open(a)),q,.02);if(open(a)<0)q.y=.32;rim.push([q.x,q.y,q.z])}P(tubeAlong(rim,.13,10,120),shell)
 const hem=[];for(let i=0;i<=40;i++){const a=1.42+(i/40)*(Math.PI*2-2.84),q=V(0,0,0);form(a,0,q);hem.push([q.x,.2,q.z])}P(tubeAlong(hem,.19,10,80),shell)
 P(sheet(48,20,(u,t,q)=>{const a=(u-.5)*Math.PI*2;form(a,Math.PI/2*t,q,-.34);if(t===0)q.y=.05}),(X,Y,Z)=>Z<-D*.55?0x0d0f12:0x2a2f35);P(new T.PlaneGeometry(W*1.72,3.2),0x0b0d10,0,1.62,-D*.62,1,1,1,0,Math.PI)
 // The mask: bars that wrap round the front.
 for(const [y,a0,out] of [[.62,1.16,.1],[1.18,1.26,.12],[1.74,1.3,.1],[2.32,1.24,.05]])P(tubeAlong(Array.from({length:17},(_,i)=>{const a=(i/16*2-1)*a0;return [Math.sin(a)*(W+.02),y+.06*Math.cos(a*2),-Math.cos(a)*(D+out)*(1-.03)]}),.085,10,60),mask)
 for(const u of [-.62,0,.62])P(tubeAlong([[u*W*.62,.62,-D*(1.0-.12*Math.abs(u))],[u*W*.64,1.4,-D*(1.02-.12*Math.abs(u))],[u*W*.6,2.36,-D*(.99-.12*Math.abs(u))]],.085,10,20),mask)
 for(const s of [-1,1]){
  // Ear hole, clip, and the badge on each side.
  const q=V(0,0,0);form(s*1.72,.14,q,.02);P(new T.TorusGeometry(.3,.09,10,28),shell,q.x,q.y+.12,q.z,1,1,1,0,s*1.62);P(new T.CircleGeometry(.3,24),0x08090b,q.x+s*.02,q.y+.12,q.z,1,1,1,0,s*1.62)
  const badge=v?[[0,.95],[.72,.7],[.7,-.15],[.42,-.68],[0,-1],[-.42,-.68],[-.7,-.15],[-.72,.7]]:[[-.95,.55],[.95,.72],[.75,.28],[-.1,.2],[-.2,-.06],[.52,-.02],[.36,-.4],[-.36,-.42],[-.62,-.98],[-1.05,-.98]]
  const S=new T.Shape(badge.map(([a,c])=>new T.Vector2(a,c)));for(const [size,col,off] of [[.98,v?0xe9ecef:0xf1e7d6,.03],[.82,v?RED:ORANGE,.05]]){const G=new T.ShapeGeometry(S,4),B=V(0,0,0);let geo=G.toNonIndexed();for(let r=0;r<3;r++)geo=split(geo);const R=geo.attributes.position;for(let i=0;i<R.count;i++){const X=R.getX(i)*size*.55,Y=R.getY(i)*size*.62;form(s*(1.95-s*X*.62),.62+Y*.42,B,off);R.setXYZ(i,B.x,B.y,B.z)}P(geo,col)}
  // Guy ropes and sandbags.
  for(const t of [-1,1]){beam(g,0xd9dde0,[s*W*.86,2.2,t*D*.62],[s*(W-.05),.08,t*(D-.05)],.025);box(g,0x4a4f45,s*(W-.2),.1,t*(D-.2),.42,.2,.3)}
 }
}
// Each triangle into four, for flat cut-outs that must follow a curve.
function split(g){const a=g.attributes.position.array,o=[];for(let i=0;i<a.length;i+=9){const [A,B,C]=[0,3,6].map(k=>[a[i+k],a[i+k+1],a[i+k+2]]),m=(p,q)=>p.map((v,k)=>(v+q[k])/2),D=m(A,B),E=m(B,C),F_=m(C,A);for(const t of [[A,D,F_],[D,B,E],[F_,E,C],[D,E,F_]])o.push(...t.flat())}const n=new T.BufferGeometry();n.setAttribute('position',new T.Float32BufferAttribute(o,3));return n}
const TRUSS=0xb4bcc3
function truss(g,a,b,s=.32){const A=V(...a),B=V(...b),d=B.clone().sub(A),n=d.length(),up=Math.abs(d.y)>n*.7,X=up?V(1,0,0):V(0,1,0),Z=d.clone().normalize().cross(X).normalize(),c=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>X.clone().multiplyScalar(i*s/2).add(Z.clone().multiplyScalar(j*s/2))),k=Math.max(2,Math.round(n/.55)),at=(i,t)=>A.clone().addScaledVector(d,t).add(c[i%4]).toArray();for(let i=0;i<4;i++){beam(g,TRUSS,at(i,0),at(i,1),.05);for(let j=0;j<k;j++)beam(g,TRUSS,at(i+(j&1),j/k),at(i+1-(j&1),(j+1)/k),.026)}}
const MAKE={suite,case:case_,heap,truck,helmet,
 wall(k,b){
  const {solid,trim,glow}=k,long=b.w>b.d,L=long?b.w-2:b.d,s=Math.sign(long?b.z:b.x),g=group(trim,long?0:s*27,0,long?s*29:0),l=group(glow,g.position.x,0,g.position.z);g.rotation.y=l.rotation.y=long?(s>0?Math.PI:0):-s*Math.PI/2
  as('concrete');box(solid,0x8f959a,b.x,2.1,b.z,b.w,4.2,b.d);as('plaster')
  const own=long?(s>0?[0x8f4517,0x23262b]:[BLUE,DEEP]):[BLUE,DEEP],n=Math.round(L/1.9)
  for(let i=0;i<n;i++){const u=(i+.5-n/2)*L/n;box(g,own[i%6===5?1:0],u,1.22,.09,L/n-.03,2.3,.2);box(g,0xe9ecef,u,2.44,.09,L/n-.03,.14,.21)}
  as('metal');box(g,0x4d565e,0,3.92,.06,L,.1,.2);box(g,0x2b3238,0,3.02,.03,L,1.02,.1);const o=plane(g,k.band,0,3.02,.095,L,.9),U=o.geometry.attributes.uv;o.receiveShadow=false;for(let i=0;i<4;i++)U.setX(i,U.getX(i)*L/86+(long?.5:0))
  // The way in from the locker rooms, at both corners of the end walls.
  if(long)for(const u of [-17,17]){as('concrete');box(g,0xb4babf,u,1.75,.2,5,3.5,.3);box(g,0x101418,u,1.5,.37,3.9,3,.04);for(let i=0;i<4;i++){box(l,[0x6b5a3c,0x8c744a,0xa98a56,0xcda566][i],u,1.42-.02*i,.4+.004*i,2.9-.62*i,2.5-.5*i,.004)}box(g,own[0],u,3.28,.38,4.6,.44,.06);sign(g,'TUNNEL','#101c33','#f4f6fa',u,3.28,.42,1.7,.36);spill_(l,0xffcf8e,u,1.3,3.2,.6)}
 },
 // A padded base, the gooseneck, and the bar over the end line.
 upright(k,b){
  const {x,z}=b,s=Math.sign(z)||1,y=0xf0c419,g=group(k.trim,x,0,z),P=(p,r,n=24)=>k.paint.add(g,tubeAlong(p,r,14,n),y);as('plaster');shape(g,new T.CylinderGeometry(.33,.36,1.9,20),b.v?BLUE:0x8f4517,0,.95,0,1,1,1);as('metal')
  P([[0,1.8,0],[0,2.2,0],[0,2.75,-s*.25],[0,3.1,-s*.95],[0,3.15,-s*1.7]],.1);cyl(g,y,0,3.2,-s*1.7,.13,4.6,0,Math.PI/2)
  for(const u of [-1,1]){cyl(g,y,u*2.28,6.7,-s*1.7,.1,7,0,0);ball(g,y,u*2.28,10.2,-s*1.7,.12,.12,.12);box(g,0xff7a2a,u*2.28,10.02,-s*1.55,.05,.12,.34)}
 },
 deck(k,b){
  const {x,z,w,d,h}=b;as('metal');box(k.solid,0x23272b,x,h/2,z,w-.06,h-.03,d-.06);const n=Math.max(2,Math.round(w/1.4)),m=Math.max(2,Math.round(d/1.4));for(let i=0;i<n;i++)for(let j=0;j<m;j++)box(k.trim,(i+j)%2?0x2f3439:0x2a2f34,x+(i+.5-n/2)*w/n,h-.02,z+(j+.5-m/2)*d/m,w/n-.015,.04,d/m-.015)
  sides_(k.trim,b,(f,W,dep)=>{const l=group(k.glow,x,0,z);l.rotation.y=f.rotation.y;box(l,0x49a8ff,0,h-.075,dep+.004,W,.035,.02);box(f,0x13161a,0,h/2-.03,dep-.01,W,h-.14,.03);spill_(l,0x49a8ff,0,dep+.7,2,.3)})
 },
 screen(k,b){
  const {x,z,w,d,h}=b;as('metal');box(k.solid,0x15181b,x,h/2,z,w-.1,h-.06,d-.34);const g=group(k.trim,x,0,z),turn=w<d
  for(const s of [-1,1]){const f=group(g),S=turn?d:w,D=turn?w:d;f.rotation.y=(turn?Math.PI/2:0)+(s<0?Math.PI:0);const o=plane(f,k.show,0,h/2+.12,D/2-.13,S-.5,h-.75);o.receiveShadow=false;const U=o.geometry.attributes.uv,r=(S-.5)/(h-.75)/2;for(let i=0;i<U.count;i++)U.setX(i,(U.getX(i)-.5)*r+.5)
   for(let i=1;i<S/1;i++)box(f,0x0c0e10,(i-S/2)*1,h/2+.12,D/2-.127,.012,h-.75,.004);for(const e of [-1,1]){box(f,0x2b3035,0,h/2+.12+e*(h/2-.33),D/2-.12,S-.36,.1,.12);truss(f,[e*(S/2-.17),.02,D/2-.17],[e*(S/2-.17),h-.02,D/2-.17],.3)}
   const l=group(k.glow,x,0,z);l.rotation.y=f.rotation.y;spill_(l,0x6fa4ff,0,D/2+1.6,4,.5)}
  truss(g,turn?[0,h-.17,-d/2+.2]:[-w/2+.2,h-.17,0],turn?[0,h-.17,d/2-.2]:[w/2-.2,h-.17,0],.3)
 },
 amp(k,b){
  const {x,z,w,d,h}=b,g=group(k.trim,x,0,z),n=Math.max(3,Math.round((h-.1)/.62)),s=(h-.08)/n;as('plain')
  for(let i=0;i<n;i++){const y=.05+s*(i+.5),sub=i<2;box(k.solid,0x1c1f22,x,y,z,w-.06,s-.03,d-.06);sides_(g,{...b,x:0,z:0},(f,W,dep,j)=>{if(j%2){box(f,0x0d0f11,0,y,dep-.02,.34,.14,.03);box(f,0x8b949b,0,y+.03,dep,.26,.03,.03);return}box(f,0x33393e,0,y,dep-.025,W-.16,s-.13,.02);for(let q=0;q<9;q++)box(f,0x15181a,0,y+(q/8-.5)*(s-.2),dep-.012,W-.2,.018,.01);for(const u of sub?[-.36,.36]:[-.5,0,.5])cyl(f,0x0f1113,u,y,dep-.008,s*(sub?.72:.5),.01,Math.PI/2);box(f,0xc9ced2,W*.36,y-s*.32,dep-.004,.2,.05,.01)});for(const u of [-1,1])for(const t of [-1,1])box(g,0x7f8990,u*(w/2-.05),y,t*(d/2-.05),.08,s-.04,.08)}
  box(g,0x8b949b,0,h-.02,0,w-.02,.04,d-.02)
 },
 sled(k,b){
  const {x,z,w,d,h,v}=b,g=group(k.trim,x,0,z),c=v?BLUE:RED;as('metal');for(const u of [-1,1]){beam(g,0xc7a11e,[u*(w/2-.2),.08,-d/2+.05],[u*(w/2-.2),.08,d/2-.1],.12,.1);beam(g,0xc7a11e,[u*(w/2-.2),.1,-d/2+.25],[u*(w/2-.2),h*.72,d/2-.45],.08)}for(const [y,t] of [[.12,-d/2+.3],[.42,.06],[.98,d/2-.52]])beam(g,0xc7a11e,[-w/2+.15,y,t],[w/2-.15,y,t],.09)
  // Three padded figures, taped and scuffed.
  const pad=new T.CapsuleGeometry(.5,.9,8,18);for(let i=0;i<3;i++){const u=(i-1)*(w/3);k.paint.add(g,pad,(X,Y)=>Math.abs(Y+.32)<.1?0xe9ecef:Y>.62?0xdfe3e6:c,u,h/2+.03,d/2-.26,w/3-.12,(h-.08)/1.9,.44);box(g,0x22262a,u,h*.5,d/2-.5,.3,.7,.06)}
  box(k.solid,0x3b4147,x,.16,z-d*.1,w-.2,.2,d*.6);sign(g,'50','#23282d','#f1f3f5',0,.17,-d/2+.12,.4,.16,Math.PI)
 },
 // The rolled cover for the whole field, on its drum.
 tarp(k,b){
  const {x,z,h,d}=b,g=group(k.trim,x,0,z),r=h/2;k.snow.add(g,sheet(64,18,(u,t,q)=>{const a=u*Math.PI*2,k2=r*(.965+.018*Math.sin(u*9+t*26)+.012*Math.sin(t*61));q.set(Math.cos(a)*k2,r+Math.sin(a)*k2,(.5-t)*(d-.34))}),(X,Y)=>(Math.atan2(Y-r,X)+9)%.5<.035?0x6b7f92:0xb4c4d3)
  as('metal');for(const s of [-1,1]){shape(g,new T.CylinderGeometry(r,r,.07,40),0x33507c,0,r,s*(d/2-.06),1,1,1,Math.PI/2);shape(g,new T.TorusGeometry(r-.05,.05,8,40),0xc7ced4,0,r,s*(d/2-.03),1,1,1);for(let i=0;i<6;i++){const a=i*Math.PI/3;beam(g,0xc7ced4,[0,r,s*(d/2-.015)],[Math.cos(a)*(r-.07),r+Math.sin(a)*(r-.07),s*(d/2-.015)],.05,.02)}cyl(g,0x22262a,0,r,s*(d/2-.01),.2,.05,Math.PI/2)}
  for(let i=0;i<Math.max(2,d/1.6|0);i++){const t=(i+.5)/Math.max(2,d/1.6|0)-.5;shape(g,new T.TorusGeometry(r*.99,.022,6,40),0xc9542a,0,r,t*(d-.9),1,1,1.8)}
 },
 // A heated bench: a white moulded seat with a back and vents, the length of the box.
 seats(k,b){
  const {x,z,w,d,h}=b,s=x>0?-1:1,g=group(k.trim,x,0,z),l=group(k.glow,x,0,z);as('plastic');as('plain');box(k.solid,0xe3e7ea,x-s*(w/2-.17),h/2,z,.32,h-.02,d-.04);box(k.solid,0xe3e7ea,x+s*.14,.27,z,w-.34,.5,d-.08);box(g,0xf2f4f5,s*.12,.54,0,w-.42,.07,d-.1);box(g,BLUE,-s*(w/2-.17),h-.1,0,.36,.2,d);box(g,BLUE,s*(w/2-.03),.27,0,.03,.34,d-.3)
  const n=Math.round(d/.62);for(let i=0;i<n;i++){const u=(i+.5-n/2)*(d-.2)/n;box(g,0x30363b,-s*(w/2-.34),.86,u,.02,.05,.34);box(g,0x30363b,-s*(w/2-.34),.76,u,.02,.03,.34);box(l,0xff8a3c,s*(w/2-.4),.16,u,.012,.05,.2)}
  // What players leave lying about: helmets, bottles and towels.
  for(let i=0;i<Math.round(d/1.3);i++){const u=(i+.5)/Math.round(d/1.3)*d-d/2+rand()*.4-.2,c=x<0?0x23262b:0x17407f;k.gloss.add(g,new T.SphereGeometry(.5,18,12),(X)=>Math.abs(X)<.07?(x<0?ORANGE:WHITE):c,s*.16,.72,u,.25,.28,.32,0,rand()*6);cyl(g,i%2?0x3c8f4c:ORANGE,s*.3,.67,u+.36,.08,.2);box(g,0xf4f5f6,-s*(w/2-.33),h*.72,u+.5,.03,.5,.3)}
 },
 tent(k,b){
  const {x,z,w,d,h,v}=b,g=group(k.trim,x,0,z),c=v?0xa3272c:0x1f55a5,D=v?0x7c1c21:0x173f7c;const cloth=(u,t)=>.03*Math.sin(u*31)*Math.sin(t*3.1)+.018*Math.sin(u*57+t*5)
  for(let i=0;i<4;i++){const f=group(g);f.rotation.y=i*Math.PI/2;k.paint.add(f,sheet(26,10,(u,t,q)=>q.set((u-.5)*(w-.06),t*(h-.62)+.04,d/2-.06+cloth(u+i,t))),(X,Y)=>Y>h-.95?0xe9ecef:Math.abs(X)<.02&&i===0?D:c);k.paint.add(f,sheet(16,8,(u,t,q)=>{const r=1-t;q.set((u-.5)*w*r,h-.6+.58*t**.8-.05*Math.sin(t*3.14),d/2*r)}),D)
   box(g,0xc3cad0,(i%2?1:-1)*(w/2-.05),(h-.6)/2,(i>1?1:-1)*(d/2-.05),.07,h-.6,.07);const m=group(f,0,1.25,d/2+.0);box(m,0xf4f6f7,0,0,0,.24,.72,.03);box(m,0xf4f6f7,0,0,0,.72,.24,.03)}
  box(k.solid,D,x,(h-.62)/2,z,w-.34,h-.7,d-.34);ball(g,0xe9ecef,0,h-.02,0,.14,.14,.14)
 },
 tower(k,b){
  const {x,z,w,d,h}=b,g=group(k.trim,x,0,z),r=w/2-.07;as('metal')
  for(const s of [-1,1])for(const t of [-1,1])cyl(g,0xc3cad0,s*r,h/2-.45,t*r,.07,h-.9);for(const y of [2.05,3.05,h-1.1])for(const s of [-1,1]){cyl(g,0xaeb7be,0,y,s*r,.05,r*2,0,Math.PI/2);cyl(g,0xaeb7be,s*r,y,0,.05,r*2,Math.PI/2)}
  for(let i=0;i<4;i++){const f=group(g);f.rotation.y=i*Math.PI/2;beam(f,0xaeb7be,[-r,2.05,r],[r,3.05,r],.04);beam(f,0xaeb7be,[r,3.05,r],[-r,h-1.1,r],.04)}
  // Boards round the foot keep it solid. The deck on top has a camera on it.
  box(k.solid,0x1b2f55,x,1,z,w-.08,1.98,d-.08);sides_(g,{...b,x:0,z:0},(f,W,dep,i)=>{sign(f,i%2?'GAME DAY':'CAMERA '+(1+Math.abs(x|0)%4),'#14305f','#f4f6fa',0,1.15,dep-.03,W-.24,.62);box(f,ORANGE,0,.68,dep-.035,W-.2,.08,.02);box(f,0xc3cad0,0,1.96,dep-.03,W,.07,.06)})
  box(g,0x59636c,0,h-1.05,0,w,.09,d);for(const s of [-1,1]){for(const y of [h-.55,h-.12]){box(g,0xf0c419,0,y,s*r,w,.05,.05);box(g,0xf0c419,s*r,y,0,.05,.05,d)}for(const t of [-1,1])box(g,0xf0c419,s*r,h-.55,t*r,.06,.95,.06)}
  const c=group(g,0,h-.62,0);c.rotation.y=Math.atan2(-x,-z)+Math.PI;cyl(c,0x22262a,0,-.1,0,.1,.7);box(c,0x24292e,0,.36,0,.3,.34,.6);box(c,0x16191c,0,.38,-.5,.24,.26,.46);cyl(c,0x4a6f9c,0,.38,-.74,.2,.02,Math.PI/2);box(c,0x3a4147,0,.6,.1,.08,.12,.4);box(c,0xc33,0,.55,-.2,.05,.04,.05)
  box(g,0x2b3440,.45,h-.4,.5,.4,.75,.26)
 }}
export function stadium(root,map,{turned,siteMarks,contacts,lights,lamp,spill,sides}){
 sides_=sides;spill_=spill;club=0
 const solid=group(root),trim=group(root),glow=group(root),moving=group(root),snow=new Soup(),paint_=new Soup(),gloss=new Soup()
 // The stage's video wall: bars that jump and a beam that sweeps, worked out by the shader.
 const show=new T.MeshBasicMaterial({color:0xffffff,toneMapped:false});show.defines={USE_UV:''}
 show.onBeforeCompile=s=>{s.uniforms.moodTime=mood.time;s.uniforms.cheer=mood.cheer;s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float moodTime,cheer;').replace('#include <color_fragment>',`#include <color_fragment>
  {vec2 p=vUv;float t=moodTime,i=floor(p.x*36.),f=fract(p.x*36.);float h=.16+.34*abs(sin(i*.55+t*1.9)*sin(i*.21-t*1.3))+.14*abs(sin(t*4.1+i*1.7));
  float bar=step(.16,f)*step(p.y,h)*step(.22,fract(p.y*30.));vec3 a=mix(vec3(.02,.03,.1),vec3(.05,.015,.12),p.y);
  a+=vec3(.05,.2,.6)*pow(max(0.,1.-abs(p.y-.62-.12*sin(p.x*6.+t))*7.),2.)+vec3(.6,.16,.04)*pow(max(0.,1.-abs(p.y-.66-.1*sin(p.x*5.-t*1.3+2.))*8.),2.);
  a=mix(a,mix(vec3(1.,.42,.06),vec3(.12,.42,1.),smoothstep(0.,.6,p.y)),bar*.9);
  float ray=smoothstep(.05,.0,abs(fract(p.x*.9-p.y*.35-t*.16)-.5)-.02);a+=ray*vec3(.14,.17,.25);diffuseColor.rgb=a*(.85+.4*cheer);}`)}
 const k={home:root,solid,trim,glow,snow,paint:paint_,gloss,show}
 field(root);const lit=bowl(root,moving);k.band=lit.band
 for(const b of map.boxes){const [q,s,t,g]=turned(b,solid,trim,glow);MAKE[q.k](q===b?k:{...k,solid:s,trim:t,glow:g},q)}
 siteMarks(glow,map.sites,0xd9722a);contacts(root,map.boxes)
 as('');batch(solid);batch(trim);batch(glow,false,false,{basic:true})
 const rough=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),shine=(s,n)=>new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:s,shininess:n})
 snow.mesh(root,rough);paint_.mesh(root,shine(0x4a5158,46));gloss.mesh(root,shine(0x9aa3ad,90))
 // Lamps where people fight, so nobody hides in the dark.
 if(map.own)map.posts.forEach(p=>lamp(root,0xe8f0ff,p.x,4.2,p.z,40));else for(const [x,z] of [[-21,-8],[21,-8],[-21,11],[21,11]])lamp(root,0xeaf1ff,x,4.6,z,34,14)
 const light={sky:0xd3def2,ground:0x7f8f86,fill:2.35,sun:0xf4f8ff,power:2.5,at:[-16,40,-13]}
 lights(root,true,light)
 const c=lit.face.image,ctx=c.getContext('2d');board(ctx,c.width,c.height);let shown='',news=null,until=0,cheer=0,last=0
 return {base:'night',dome:{low:0x33406a,high:0x101a3a,deep:0x070c1e,glow:0xdfe8ff,cloud:0x313b57,cover:.6,disc:[-.38,.86,-.31]},fog:[0x2b3858,.0043],light,moving,
  tick(t){const dt=Math.min(.1,Math.max(0,t-last));last=t;mood.time.value=t%4000;cheer*=Math.exp(-dt*.42);mood.cheer.value+=(Math.min(1,cheer)-mood.cheer.value)*Math.min(1,dt*4);lit.map.offset.x=(t*.0045)%1},
  // The crowd reacts, and the boards can show a line of news for a few seconds.
  roar(v,line,clock=0,time=4){cheer=Math.max(cheer,v);if(line){news=line;until=clock+time}},
  boards(r,players,clock){
   if(news&&clock>until)news=null
   const n=Math.max(0,Math.ceil(r.left)),alive=[0,1].map(t=>{const a=players.filter(p=>p.team===t);return [a.filter(p=>p.alive).length,a.length]}),q={score:r.score,alive,title:r.free?'PRACTICE':r.phase==='buy'?'KICKOFF':r.phase==='armed'?'CHARGE ARMED':r.phase==='over'?'FINAL':'ROUND '+r.number,clock:r.free?'':r.phase==='armed'?'!!':r.phase==='wait'?'':Math.floor(n/60)+':'+String(n%60).padStart(2,'0'),hot:r.phase==='armed'||r.phase==='live'&&n<11,note:r.phase==='armed'?'SITE '+(r.bomb?.site||''):'BUFFALO, NEW YORK'}
   const key=news?news.top+news.sub:JSON.stringify(q);if(key===shown)return;shown=key;board(ctx,c.width,c.height,q,news);lit.face.needsUpdate=true
  }}
}
