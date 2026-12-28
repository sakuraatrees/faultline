// Turns the models from arsenal.mjs into meshes: materials, skins, hands, and the menu renderer.
import {T,texture,grain,rand,clamp} from './kit.mjs'
import {SKINS,skinArt} from './skins.mjs'
import {weapon} from './arsenal.mjs'
import {GUNS} from './weapons.mjs'
import {Rig} from './rig.mjs'
import {facing,hand,flex,swayer,wrist,frame,place,close,reach,upright,relaxed,gather,GLOVE,PALM,SKIN} from './gloves.mjs'
export const modelOf=skin=>SKINS[skin]?.model||''
let mats
function wood(){
 const t=texture(256,256,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  for(let i=0;i<150;i++){
   const y=rand()*h,b=rand()*9;c.strokeStyle='rgba(40,16,4,'+(.05+rand()*.28)+')';c.lineWidth=.5+rand()*2.4
   c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+b,w*.6,y-b,w,y);c.stroke()
  }
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;return t
}
function weave(){
 const t=texture(64,64,(c,w,h)=>{
  c.fillStyle='#e2e2e2';c.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=4)for(let x=0;x<w;x+=4){c.fillStyle=(x+y)%8?'#ebebeb':'#d2d2d2';c.fillRect(x,y,3,3)}
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(9,9);return t
}
// Seamless wear: red is soft grime, green breaks up worn edges, blue is fine scratches.
function scuffs(){
 const n=256,c=document.createElement('canvas');c.width=c.height=n
 const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,n,n);x.lineCap='round'
 for(let i=0;i<46;i++){
  const u=rand()*n,v=rand()*n,a=rand()*.7-.35+(rand()>.8?1.5:0),l=8+rand()*rand()*70
  x.strokeStyle='rgba(255,255,255,'+(.12+rand()*.6)+')';x.lineWidth=.5+rand()*.5
  for(const du of [-n,0,n])for(const dv of [-n,0,n]){x.beginPath();x.moveTo(u+du,v+dv);x.lineTo(u+du+Math.cos(a)*l,v+dv+Math.sin(a)*l);x.stroke()}
 }
 const d=x.getImageData(0,0,n,n),layer=k=>{const g=Array.from({length:k*k},()=>rand());return (u,v)=>{
  u*=k/n;v*=k/n;const i=u|0,j=v|0,a=u-i,b=v-j,p=a*a*(3-2*a),q=b*b*(3-2*b),at=(m,o)=>g[(o%k)*k+m%k]
  return (at(i,j)*(1-p)+at(i+1,j)*p)*(1-q)+(at(i,j+1)*(1-p)+at(i+1,j+1)*p)*q
 }},soft=[4,9,21].map(layer),fine=[26,57,111].map(layer),mix=(l,u,v)=>l[0](u,v)*.5+l[1](u,v)*.32+l[2](u,v)*.18
 for(let v=0;v<n;v++)for(let u=0;u<n;u++){const i=(v*n+u)*4;d.data[i+2]=d.data[i];d.data[i]=clamp((mix(soft,u,v)-.5)*1.9+.5,0,1)*255;d.data[i+1]=clamp((mix(fine,u,v)-.5)*2+.5,0,1)*255}
 x.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
let scuffTex
// Soft shadow where parts meet. The weapon's surface is drawn into a small 3D picture and blurred, narrow in red and
// wide in green, and each point then looks at what lies just in front of it.
const CELL=.0045,cave={map:{value:null},from:{value:new T.Vector3()},size:{value:new T.Vector3(1,1,1)}}
// Baking takes tens of milliseconds, so in a match it is done a slice at a time by dig, and the shadows appear when it is ready.
const digs=[],blank=new T.Data3DTexture(new Uint8Array(2),1,1,1);blank.format=T.RGFormat;blank.unpackAlignment=1;blank.needsUpdate=true
function hollow(w){
 if(!w.cave){w.cave={map:blank,from:new T.Vector3(),size:new T.Vector3(1,1,1)};w.dig=carve(w);digs.push(w)}
 return w.cave
}
// Works for up to ms on the shadows still to be baked, or on one weapon until it is finished.
export function dig(ms,only=null){
 if(!digs.length)return
 const end=performance.now()+ms
 while(digs.length){
  const w=only||digs[0];if(!w.dig)return
  if(w.dig.next().done){w.dig=null;digs.splice(digs.indexOf(w),1);if(only)return}
  if(performance.now()>end)return
 }
}
function *carve(w){
 const geos=Object.entries(w.parts).filter(([k])=>k!=='shell').flatMap(([,l])=>l.map(e=>e.geo)),box=new T.Box3();for(const g of geos){g.computeBoundingBox();box.union(g.boundingBox)}
 box.expandByScalar(CELL*5);const span=box.getSize(new T.Vector3()),[X,Y,Z]=['x','y','z'].map(k=>Math.ceil(span[k]/CELL)),n=X*Y*Z,full=new Float32Array(n),{x:x0,y:y0,z:z0}=box.min
 for(const g of geos){
  const p=g.attributes.position.array,index=g.index.array
  for(let i=0;i<index.length;i+=3){
   if(i%3000===2997)yield
   const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2]
   const long=Math.sqrt(Math.max(ux*ux+uy*uy+uz*uz,vx*vx+vy*vy+vz*vz,(ux-vx)**2+(uy-vy)**2+(uz-vz)**2)),m=Math.max(1,Math.ceil(long/CELL*1.2))
   for(let s=0;s<=m;s++)for(let t=0;t<=m-s;t++){const j=s/m,k=t/m;full[((p[a]+ux*j+vx*k-x0)/CELL|0)+X*(((p[a+1]+uy*j+vy*k-y0)/CELL|0)+Y*((p[a+2]+uz*j+vz*k-z0)/CELL|0))]=1}
  }
 }
 const line=new Float32Array(Math.max(X,Y,Z)),blur=function*(o,r){
  for(const [len,step,A,sa,B,sb] of [[X,1,Y,X,Z,X*Y],[Y,X,X,1,Z,X*Y],[Z,X*Y,X,1,Y,X]]){
   for(let j=0;j<B;j++)for(let i=0;i<A;i++){
    const base=i*sa+j*sb;let sum=0;for(let k=0;k<len;k++)line[k]=o[base+k*step];for(let k=0;k<r;k++)sum+=line[k]
    for(let k=0;k<len;k++){sum+=(k+r<len?line[k+r]:0)-(k-r>0?line[k-r-1]:0);o[base+k*step]=sum/(2*r+1)}
   }
   yield
  }
 },near=full.slice(),data=new Uint8Array(n*2)
 yield* blur(near,1);yield* blur(near,1);yield* blur(full,2);yield* blur(full,3)
 for(let i=0;i<n;i++){data[i*2]=Math.min(255,near[i]*640);data[i*2+1]=Math.min(255,full[i]*900)}
 const map=new T.Data3DTexture(data,X,Y,Z);map.format=T.RGFormat;map.minFilter=map.magFilter=T.LinearFilter;map.unpackAlignment=1;map.needsUpdate=true
 Object.assign(w.cave,{map,from:box.min.clone(),size:new T.Vector3(X,Y,Z).multiplyScalar(CELL)})
}
// Only one weapon is drawn at a time, so they can share the setting.
const shade=c=>()=>{for(const k in cave)cave[k].value=c[k]}
// Adds light use to a material: bare metal on rubbed edges, faint scratches, and uneven shine.
// With mixed on, metalness and roughness come from the model, so one material covers most of a weapon.
function used(mat,amount,mixed=false,deep=false){
 const worn={value:amount},map={value:scuffTex??=scuffs()}
 if(mixed)mat.defines={...mat.defines,MIXED:''}
 if(deep)mat.defines={...mat.defines,DEEP:''}
 mat.onBeforeCompile=o=>{
  o.uniforms.scuffAmount=worn;o.uniforms.scuffMap=map;if(deep)Object.assign(o.uniforms,{caveMap:cave.map,caveFrom:cave.from,caveSize:cave.size})
  o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 surf;varying vec3 vSurf,vAt,vFace;').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=surf;vAt=position;vFace=normal;')
  o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D scuffMap;uniform float scuffAmount;varying vec3 vSurf,vAt,vFace;\n#ifdef DEEP\nuniform highp sampler3D caveMap;uniform vec3 caveFrom,caveSize;float cave(float d){return texture(caveMap,(vAt+normalize(vFace)*d-caveFrom)/caveSize).r;}float caveWide(float d){return texture(caveMap,(vAt+normalize(vFace)*d-caveFrom)/caveSize).g;}\n#endif')
   .replace('#include <aomap_fragment>',`
   #ifdef DEEP
    float open=1.-min(1.,cave(.0105)*1.1+max(0.,caveWide(.02)-.12)*.9);
    reflectedLight.indirectDiffuse*=mix(.2,1.,open);reflectedLight.indirectSpecular*=mix(.08,1.,open*open);reflectedLight.directDiffuse*=mix(.45,1.,open);reflectedLight.directSpecular*=mix(.25,1.,open);
   #endif`)
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 face=abs(vFace);
   vec3 scuff=texture2D(scuffMap,(face.x>.7?vAt.zy:face.y>.7?vAt.zx:vAt.xy)*6.).rgb;
   float solidMetal=step(.3,vSurf.x),lens=step(vSurf.y,.1);
   float rub=smoothstep(.52,.74,vSurf.z*(.3+.62*scuff.g))*scuffAmount*(1.-lens);
   float line=scuff.b*scuffAmount*.22*(1.-lens);
   #ifdef MIXED
    // Checkering: a diamond grid cut into grips, faded out before it can shimmer.
    vec2 cut=vec2(vAt.z+vAt.y*.62,vAt.z-vAt.y*.62)*330.;vec2 wide=fwidth(cut);vec2 cell=abs(fract(cut)-.5);
    float checker=step(.785,vSurf.y)*step(vSurf.y,.815)*step(vSurf.x,.01)*(1.-smoothstep(.25,.9,max(wide.x,wide.y)));
    float peak=1.-smoothstep(.1,.44,max(cell.x,cell.y));diffuseColor.rgb*=mix(1.,.5+1.05*peak,checker);
    // Knitted cloth on gloves. It follows the model's own coordinates, so it stays put as fingers bend.
    vec2 knit=vMapUv*62.;vec2 span=fwidth(knit);float yarn=step(.735,vSurf.y)*step(vSurf.y,.745)*step(vSurf.x,.01)*(1.-smoothstep(.3,.8,max(span.x,span.y)));
    diffuseColor.rgb*=mix(1.,.86+.26*abs(fract(knit.x+.5*step(.5,fract(knit.y*.5)))-.5)*2.,yarn);
   #endif
   diffuseColor.rgb*=mix(1.,mix(.8,1.08,scuff.r),(1.-lens)*min(1.,scuffAmount*1.3));
   diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*1.7+.015,vec3(.3,.3,.31),solidMetal),clamp(rub*.8+line,0.,1.));`)
   .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   #ifdef MIXED
    metalnessFactor=vSurf.x;roughnessFactor=vSurf.y;
   #endif
   metalnessFactor=mix(metalnessFactor,.92,rub*solidMetal);
   roughnessFactor=clamp(mix(roughnessFactor+((scuff.r-.5)*.36+(scuff.g-.5)*.14)*(1.-lens),.34,rub*solidMetal*.8),.04,1.);`)
   // Cloth, leather and rubber scatter light instead of mirroring it, so black gloves stay black.
   .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
   #ifdef MIXED
    material.specularColor*=mix(1.,.4,step(.7,vSurf.y)*step(vSurf.x,.01)*(1.-step(.785,vSurf.y)*step(vSurf.y,.815)));
   #endif`)
 }
 return mat
}
export function materials(){
 if(mats)return mats
 const map=grain(true),make=(o,amount,mixed,deep)=>used(new T.MeshStandardMaterial({vertexColors:true,map,...o}),amount,mixed,deep)
 mats={
  solid:make({bumpMap:map,bumpScale:.35},.5,true),gun:make({bumpMap:map,bumpScale:.35},.5,true,true),wood:make({metalness:0,roughness:.44,map:wood()},.6,false,true),
  glow:new T.MeshBasicMaterial({vertexColors:true}),cloth:new T.MeshLambertMaterial({vertexColors:true,map:weave()}),
  skin:new T.MeshStandardMaterial({vertexColors:true,roughness:.54,map,bumpMap:map,bumpScale:.22}),far:new T.MeshLambertMaterial({vertexColors:true})
 }
 return mats
}
// A small photo studio to reflect in metal and lenses. One per renderer.
export function surroundings(renderer){
 const s=new T.Scene(),cube=new T.BoxGeometry(),wall=(c,x,y,z,w,h,d,k=1)=>{const m=new T.Mesh(cube,new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(k),side:T.DoubleSide}));m.position.set(x,y,z);m.scale.set(w,h,d);s.add(m)}
 wall(0x565d66,0,0,0,14,9,14);wall(0x37322c,0,-4.4,0,14,.1,14)
 wall(0xfff4e2,0,4.3,0,5,.1,8,9);wall(0xdcebff,-6.9,1.4,-1,.1,3.4,6,5);wall(0xffe9cf,6.9,1.8,1,.1,2.4,5,5);wall(0xffffff,0,1.4,6.9,7,1.2,.1,4);wall(0xffffff,0,2,-6.9,3,2.6,.1,3)
 const gen=new T.PMREMGenerator(renderer),t=gen.fromScene(s,.03).texture;gen.dispose();return t
}
const coats=new Map()
function sheet(id){
 const skin=SKINS[id],n=skin.size||1024,map=texture(n,n,(c,w,h)=>skinArt(c,w,h,skin,weapon(skin.gun,modelOf(id)).sheet))
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping;map.anisotropy=8;return map
}
// near is the full finish in your hands, far a plain one for other players. Both share the art.
export function coat(id){
 if(coats.has(id))return coats.get(id)
 const skin=SKINS[id],map=sheet(id),near=used(new T.MeshStandardMaterial({map,vertexColors:skin.gun==='hands',metalness:skin.metal?.82:.12,roughness:skin.gun==='hands'?.66:skin.metal?.3:.42}),skin.gun==='hands'?.3:.5,false,skin.gun!=='hands'),far=new T.MeshLambertMaterial({map})
 if(skin.glow)for(const m of [near,far]){m.emissive.set(0xffffff);m.emissiveMap=map;m.emissiveIntensity=skin.glow*(skin.gun==='hands'?.35:1)}
 const c={near,far};coats.set(id,c);return c
}
// Frees a finish that was only needed for a picture. Its art is large.
function forget(id){const c=coats.get(id);if(!c)return;coats.delete(id);c.near.map.dispose();c.near.dispose();c.far.dispose()}
// A weapon with its moving parts as named groups.
export function assemble(id,model=''){
 const w=weapon(id,model),m=materials(),root=new T.Group(),parts={},pairs=[],size=new T.Box3(),plain=['hands','charge','pliers'].includes(id),before=plain?null:shade(hollow(w)),add=(g,geo,mat)=>{const o=new T.Mesh(geo,mat);if(before)o.onBeforeRender=before;g.add(o);return o}
 for(const [name,list] of Object.entries(w.parts)){
  const g=parts[name]=new T.Group();root.add(g)
  for(const e of list){
   if(name!=='shell'){e.geo.computeBoundingBox();size.union(e.geo.boundingBox)}
   const stock=add(g,e.geo,m[e.cls==='solid'&&!plain?'gun':e.cls])
   if(e.paint){const painted=add(g,e.paint,m.solid);painted.visible=false;pairs.push({stock,painted})}
  }
 }
 if(parts.shell)parts.shell.visible=false
 if(parts.swing)parts.blade.add(parts.swing)
 return {id,root,parts,pairs,meta:w.meta,skin:'',middle:size.getCenter(new T.Vector3())}
}
export function wear(a,id){
 if(a.skin===id)return
 a.skin=id
 const on=SKINS[id]?.gun===a.id&&!SKINS[id].plain
 for(const {stock,painted} of a.pairs){if(on)painted.material=coat(id)[a.far?'far':'near'];painted.visible=on;stock.visible=!on}
}
// A thing that is never held as a weapon, in few draw calls.
export function prop(id,low=false){const g=new T.Group(),m=materials();for(const l of Object.values(weapon(id,'',low).parts))for(const e of l){const o=new T.Mesh(e.geo,e.cls==='glow'?m.glow:m.far);o.castShadow=true;g.add(o)}return g}
// Puts gloves on a hand, or the plain ones back.
export function dress(hand,id=''){
 const on=SKINS[id]?.gun==='hands'
 if(hand.isMesh){hand.material=on?coat(id).far:materials().far;return}
 for(const m of hand.children){const g=m.geometry;if(g.worn&&on)m.geometry=g.worn;else if(g.plain&&!on)m.geometry=g.plain;if(m.geometry.worn||m.geometry.plain)m.material=on?coat(id).near:materials().solid}
}
// The light version of a weapon for other players, with the right hand already on it.
// The left hand is a mesh of its own, so it can leave to reload. Wrists tell the arms where to end.
const far=new Map(),ends=(r,l)=>({rightWrist:r.wrist,leftWrist:l.wrist,rightAxis:r.axis,leftAxis:l.axis,rightBack:r.back,leftBack:l.back,ends:[r,l]})
function lightHand(make,at,tilt=0){
 const {o,side}=make,m=new T.Matrix4().makeRotationX(tilt).setPosition(0,at[1]/100,-at[0]/100)
 const way=v=>new T.Vector3(v[2]*side,v[1],-v[0]).transformDirection(m)
 return {make,m,geos:hand(o,side,'low').map(e=>(e.geo.setAttribute('uv',e.paint.attributes.uv),e.geo.applyMatrix4(m))),wrist:wrist(o,side).applyMatrix4(m),axis:way(o.f),back:way(o.b)}
}
export function distant(id,model=''){
 const key=id+model
 if(!far.has(key)){
  const join=list=>{
   const g=new T.BufferGeometry(),idx=[];let base=0
   for(const e of list){for(const i of e.index.array)idx.push(base+i);base+=e.attributes.position.count}
   for(const [k,n] of [['position',3],['normal',3],['color',3],['uv',2]]){
    const out=new Float32Array(base*n);let at=0
    for(const e of list){out.set(e.attributes[k].array,at);at+=e.attributes[k].array.length}
    g.setAttribute(k,new T.BufferAttribute(out,n))
   }
   g.setIndex(idx);return g
  }
  if(id==='hands'){const [right,left]=[1,-1].map(s=>lightHand(shapes.rest(s),[0,0]));far.set(key,{meta:weapon(id).meta,back:0,...ends(right,left),right:join(right.geos),left:join(left.geos)})}
  else{
  const parts=weapon(id,model,true).parts,{meta}=weapon(id,model),size=fit(id,model),grip=meta.grip,h=meta.hold,tilt=meta.kind==='knife'?0:grip[2]||0,box=new T.Box3()
  const all=Object.entries(parts).filter(([k])=>k!=='shell').flatMap(([,l])=>l)
  const feed=size.feed,clips=new Set(feed?parts.mag:[])
  for(const e of all){e.geo.computeBoundingBox();box.union(e.geo.boundingBox)}
  const right=lightHand(shapes.grasp(1,size.right),grip,tilt),cup=h?.[2]==='cup'
  const left=meta.twin?lightHand(shapes.grasp(-1,size.right),grip,tilt):h?lightHand(cup?shapes.support(-1,size.left):shapes.grasp(-1,size.left),[h[0],cup?size.left.bottom:h[1]],h[2]==='wrap'?tilt:0):lightHand(shapes.rest(-1,1.25),[0,0])
  if(meta.twin)for(const e of [...all]){const b={...e,geo:e.geo.clone().translate(-.2,0,0)};if(e.paint)b.paint=e.paint.clone().translate(-.2,0,0);if(clips.has(e))clips.add(b);all.push(b)}
  // Keep a single draw at rest. During the reload only, split the index
  // range for the magazine. All three ranges share the same GPU buffers.
  const ranges=[]
  if(feed)all.sort((a,b)=>Number(clips.has(a))-Number(clips.has(b)))
  const part=(skin,paint=false)=>{
   const list=all.filter(e=>!!e.paint===skin),geo=join(list.map(e=>paint?e.paint:e.geo))
   const n=list.reduce((sum,e)=>sum+(clips.has(e)?e.geo.index.count:0),0)
   if(n){
    const range=(start,count)=>{
     const g=new T.BufferGeometry()
     for(const [name,a] of Object.entries(geo.attributes))g.setAttribute(name,a)
     g.setIndex(geo.index);g.setDrawRange(start,count);return g
    }
    const stop=geo.index.count-n
    ranges.push({geo,fixed:range(0,stop),moving:range(stop,n)})
   }
   return geo
  }
  const carry=feed&&!meta.twin&&lightHand(shapes[feed.palm?'support':'grasp'](-1,feed.size),[0,0])
  far.set(key,{meta,ranges,feed,carry:carry&&join(carry.geos),gripWrist:carry?.wrist,bare:meta.kind==='nade'&&join(all.map(e=>e.geo)),back:box.max.z,...ends(right,left),left:join(left.geos),mag:meta.mag?.at,right:join(right.geos),plain:part(false),stock:part(true),paint:part(true,true)})
  }
 }
 const f=far.get(key),m=materials().far,root=new T.Group(),mesh=g=>{const o=new T.Mesh(g,m);o.castShadow=true;root.add(o);return o}
 const hand=new T.Mesh(f.left,m)
 if(!f.plain)return {id,root,hand,right:mesh(f.right),info:f,pairs:[],skin:'',far:true}
 mesh(f.plain);const right=mesh(f.right),stock=mesh(f.stock),painted=mesh(f.paint);painted.visible=false
 const gun={id,root,hand,right,info:f,pairs:[{stock,painted}],skin:'',far:true}
 if(f.feed){
  const mag=new T.Group(),pieces=f.ranges.map(({geo,fixed,moving})=>{
   const original=root.children.find(o=>o.geometry===geo),piece=new T.Mesh(moving,m)
   piece.castShadow=true;mag.add(piece)
   return {original,piece,geo,fixed}
  })
  root.add(mag);mag.visible=false
  gun.load=move=>{
   if(!mag.visible&&!move)return
   mag.visible=!!move
   for(const {original,piece,geo,fixed} of pieces){
    original.geometry=move?fixed:geo
    piece.visible=original.visible;piece.material=original.material
   }
   if(move){mag.position.copy(move.offset);mag.quaternion.copy(move.twist)}
   hand.geometry=f.carry&&move?.k>.5?f.carry:f.left
  }
 }
 return gun
}
// The same weapon and hands in full detail, for the player on the main menu. relax(k) opens the left hand's fingers.
export function display(id,model=''){
 const {info}=distant(id,model),root=new T.Group(),pairs=[],[right,left]=info.ends.map(({make:{o,side},m})=>{const pieces=hand(o,side),g=group(pieces);g.matrixAutoUpdate=false;g.matrix.copy(m);return {g,pieces,o,side}})
 if(id!=='hands')for(const x of info.meta.twin?[0,-.2]:[0]){const a=assemble(id,model);a.root.position.x=x;root.add(a.root);pairs.push(...a.pairs)}
 root.add(right.g);const hold=new T.Group();hold.add(left.g);let at=0,sway
 return {id,root,hand:hold,right:right.g,info,pairs,skin:'',palm:left.g,relax(k){if(Math.abs(k-at)<.004)return;at=k;sway??=swayer(left.pieces,[left.o,{...left.o,q:relaxed(1.2)},left.o],left.side);sway([k,0])}}
}
function group(pieces){const g=new T.Group(),m=materials();for(const e of pieces){if(e.paint){e.geo.worn=e.paint;e.paint.plain=e.geo}g.add(new T.Mesh(e.geo,m[e.cls]))}return g}
// One empty glove. Mirror it with scale.x for the left hand.
export const looseGlove=()=>group(weapon('hands','one').parts.body)
// Where a flat cut meets the model, in cm. along 'u' gives [x,v] points, along 'v' gives [u,x].
function slice(w,along,at,names){
 const out=[],k=along==='u'?2:1,level=along==='u'?-at/100:at/100
 for(const [name,list] of Object.entries(w.parts))if(!names||names.includes(name))for(const {geo} of list){
  const p=geo.attributes.position.array,x=geo.index.array
  for(let i=0;i<x.length;i+=3)for(let j=0;j<3;j++){
   const a=x[i+j]*3,b=x[i+(j+1)%3]*3,A=p[a+k]-level,B=p[b+k]-level
   if(A<0===B<0)continue
   const t=A/(A-B),q=n=>(p[a+n]+(p[b+n]-p[a+n])*t)*100;out.push(along==='u'?[q(0),q(1)]:[-q(2),q(0)])
  }
 }
 return out
}
// Front, back and half width of whatever upright part passes through [u,v].
function around(w,u,v,names,x=0,most=2.5){
 const p=[-.8,0,.8].flatMap(d=>slice(w,'v',v+d,names)).filter(q=>Math.abs(q[0]-u)<5&&Math.abs(q[1]-x)<4)
 if(p.length<4)return {F:1.6,B:1.6,W:1.2}
 return {F:clamp(Math.max(...p.map(q=>q[0]))-u,1.2,3.6),B:clamp(u-Math.min(...p.map(q=>q[0])),1.2,3.6),W:clamp(Math.max(...p.map(q=>Math.abs(q[1]-x))),.7,most)}
}
// The true outline of a grip at each height, in the leaning frame the hand is in, so fingers rest on it instead of in it.
// at is the hand's origin, tilt its lean. Each level holds the front, back and half width. A trigger guard doesn't count.
function outline(w,at,tilt,names,most=2.6){
 const c=Math.cos(tilt),s=Math.sin(tilt),ox=(at[2]||0),rows=[],low=-6.5,step=.5
 for(let n=0;n<20;n++)rows.push([])
 for(const [name,list] of Object.entries(w.parts))if(names.includes(name))for(const {geo} of list){
  const p=geo.attributes.position.array,x=geo.index.array,q=new Float32Array(p.length)
  for(let i=0;i<p.length;i+=3){const u=-p[i+2]*100-at[0],v=p[i+1]*100-at[1];q[i]=u*c+v*s;q[i+1]=v*c-u*s;q[i+2]=p[i]*100-ox}
  for(let i=0;i<x.length;i+=3){
   const t=[x[i]*3,x[i+1]*3,x[i+2]*3],a=Math.min(q[t[0]+1],q[t[1]+1],q[t[2]+1]),b=Math.max(q[t[0]+1],q[t[1]+1],q[t[2]+1])
   for(let n=Math.max(0,Math.ceil((a-low)/step));n<20&&low+n*step<b;n++){
    const h=low+n*step,cut=[];for(let j=0;j<3;j++){const A=t[j],B=t[(j+1)%3],d=q[A+1]-h,e=q[B+1]-h;if(d<0!==e<0){const k=d/(d-e);cut.push([q[A]+(q[B]-q[A])*k,q[A+2]+(q[B+2]-q[A+2])*k])}}
    if(cut.length===2&&cut.every(([u,x])=>Math.abs(u)<6&&Math.abs(x)<4))rows[n].push(cut)
   }
  }
 }
 const found=rows.map(cuts=>{
  // Only what is joined to the middle counts, seen from the side.
  const runs=[];for(const [a,b] of cuts.map(([p,q])=>[Math.min(p[0],q[0]),Math.max(p[0],q[0])]).sort((p,q)=>p[0]-q[0])){const l=runs.at(-1);if(l&&a<l[1]+.12)l[1]=Math.max(l[1],b);else runs.push([a,b])}
  const run=runs.find(([a,b])=>a<.4&&b>-.4&&b-a>1);if(!run)return null
  return {F:run[1],B:-run[0],W:Math.max(...cuts.flat().filter(([u])=>u>=run[0]&&u<=run[1]&&Math.abs(u-(run[0]+run[1])/2)<(run[1]-run[0])*.4).map(q=>Math.abs(q[1])),.5)}
 })
 // The guard joins the grip for a level or two, and the frame flares out above it. Neither is where fingers go.
 const mid=k=>{const l=found.slice(4,14).filter(Boolean).map(f=>f[k]).sort((a,b)=>a-b);return l[l.length>>1]},M={F:mid('F'),B:mid('B'),W:mid('W')};if(M.F===undefined)return null
 // The first level where the outline jumps forward is the bottom of the trigger guard.
 const g=found.findIndex((f,n)=>n>8&&f&&f.F>M.F+1.1),guard=g<0?9:low+g*step
 let last=null;const full=found.map((f,n)=>f&&{F:clamp(f.F,.6,M.F+.45),B:clamp(f.B,.4,M.B+1),W:Math.min(f.W,n>13?most:M.W+.6)});for(const n of [...full.keys()])full[n]??=last,last=full[n]??last;for(let n=19;n>=0;n--)full[n]??=full[n+1]
 const read=(v,k)=>{const n=clamp((v-low)/step,0,18.999),i=n|0;return full[i][k]+(full[i+1][k]-full[i][k])*(n-i)}
 return {...M,guard,wide:v=>read(v,'W'),hit:([u,v,x])=>{const F=read(v,'F'),B=read(v,'B'),W=read(v,'W'),c=Math.min(.7,W*.6),a=Math.abs(u-(F-B)/2)-(F+B)/2+c,b=Math.abs(x)-W+c;return Math.sqrt(Math.max(a,0)**2+Math.max(b,0)**2)+Math.min(Math.max(a,b),0)-c}}
}
// The same for a handguard, sliced along its length. Heights count up from its underside at the hand.
function rail(w,u0,bottom,names){
 const rows=[];for(let d=-4;d<=8;d+=1){
  const p=slice(w,'u',u0+d,names).filter(q=>Math.abs(q[1]-bottom)<9);if(p.length<4){rows.push(null);continue}
  const lo=Math.min(...p.map(q=>q[1]))-bottom,near=p.filter(q=>q[1]-bottom<lo+3.4)
  rows.push({lo,W:Math.max(...near.map(q=>Math.abs(q[0]))),hi:Math.max(...p.filter(q=>Math.abs(q[0])>.9).map(q=>q[1]),bottom+lo+1)-bottom})
 }
 const mid=rows[4]||rows.find(Boolean);if(!mid)return null;for(let i=5;i<rows.length;i++)rows[i]??=rows[i-1];for(let i=3;i>=0;i--)rows[i]??=rows[i+1]
 const read=(u,k)=>{const n=clamp(u+4,0,rows.length-1.001),i=n|0;return (rows[i]||mid)[k]+((rows[i+1]||mid)[k]-(rows[i]||mid)[k])*(n-i)}
 return ([u,v,x])=>{const W=clamp(read(u,'W'),.7,3),lo=Math.max(read(u,'lo'),-.6),hi=read(u,'hi'),c=Math.min(.7,W*.5,(hi-lo)*.4),a=Math.abs(x)-W+c,b=Math.abs(v-(lo+hi)/2)-(hi-lo)/2+c;return Math.sqrt(Math.max(a,0)**2+Math.max(b,0)**2)+Math.min(Math.max(a,b),0)-c}
}
const fits=new Map()
// Measures a weapon where the hands go, so gloves close around its surface instead of cutting into it.
export function fit(id,model=''){
 const key=id+model;if(fits.has(key))return fits.get(key)
 const w=weapon(id,model),{meta}=w,o={right:around(w,meta.grip?.[0]||0,meta.grip?.[1]??-5,['body','mag','lever'],0,meta.kind==='nade'?3.3:2.5)},h=meta.hold
 if(meta.kind==='knife')o.right.W=Math.min(o.right.W,1.4)
 else if(meta.grip&&meta.kind!=='nade'){const found=outline(w,meta.grip,meta.grip[2]||0,['body','mag','lever']);if(found){Object.assign(o.right,found);o.right.long=GUNS[id].slot===1;o.right.key=key+'R'}}
 const lever=w.parts.trigger
 if(lever){
  const b=new T.Box3();for(const e of lever){e.geo.computeBoundingBox();b.union(e.geo.boundingBox)}
  const c=b.getCenter(new T.Vector3()).multiplyScalar(100);c.y-=meta.grip[1];c.z+=meta.grip[0];c.applyAxisAngle(new T.Vector3(1,0,0),-(meta.grip[2]||0));o.right.trigger=[-c.z,c.y];o.right.pistol=(meta.grip[2]||0)<.5
 }
 if(h?.[2]==='cup'){
  const cut=d=>slice(w,'u',h[0]+d,['body','pump','fore',...(id==='bizon'?['mag']:[])])
  const cuts=[-3,-1,1,3].map(cut).filter(p=>p.length)
  const bottom=Math.min(...cuts.flat().map(q=>q[1]))
  const width=p=>Math.max(0,...p.filter(q=>q[1]<bottom+3.6).map(q=>Math.abs(q[0])))
  const W=clamp(width(cuts.flat()),1.3,3)
  // Stop the thumb before the front edge of a short pump or a tapered stock.
  const thumb=[4.3,3.4,2.6].find(d=>width(cut(d))>=W*.85)??2
  o.left={bottom,W,thumb,hit:rail(w,h[0],bottom,['body','pump','fore',...(id==='bizon'?['mag']:[])]),key:key+'L'}
 }else if(h?.[2]==='wrap'){const inner=o.right.hit;o.left={F:o.right.F+1.18,B:o.right.B+.4,W:o.right.W+1.24,over:true,pistol:true,key:key+'L',lift:o.right.trigger?Math.min(clamp(o.right.trigger[1]-.95,-.3,1.5),Math.max(o.right.trigger[1]-2.3,(o.right.guard??9)-1.4)):0};if(inner)o.left.hit=p=>inner(p)-1.15}
 // On a front grip the hand comes in from the left, so the arm shows beside the gun.
 else if(h){const found=outline(w,h,0,['body','fore','pump','grip'],2.4);o.left={...around(w,h[0],h[1]),...found,yaw:-.42,key:key+'L'}}
 if(meta.kind==='nade')o.right.nade=true
 if(meta.mag&&meta.kind!=='revolver')o.feed=magazine(w,o.left)
 else if(meta.mag)o.mag=around(w,meta.mag.at[0],meta.mag.at[1],['mag'],meta.mag.at[2]||0)
 fits.set(key,o);return o
}
// Pick the part of the magazine the glove actually touches. Small flush magazines
// and belt boxes rest on the palm. A long box is held around its lower third.
function magazine(w,left){
 const {meta:m}=w,{mag,hold}=m,top=!!m.top,free=!!mag.free,box=new T.Box3()
 for(const {geo} of w.parts.mag){geo.computeBoundingBox();box.union(geo.boundingBox)}
 const height=100*(box.max.y-box.min.y),tube=m.hold[2]==='cup'&&mag.at[0]===hold[0]&&height<8
 const palm=free||top||tube||height<8||m.kind==='belt'||Math.abs(mag.at[0]-m.grip[0])<5
 const base=box.min.y*100,level=base+Math.min(4.5,height*.32)
 const section=v=>{
  const points=slice(w,'v',v,['mag']),u=points.map(q=>q[0]),x=points.map(q=>q[1])
  const lo=Math.min(...u),hi=Math.max(...u),l=Math.min(...x),r=Math.max(...x)
  return points.length?{u:(lo+hi)/2,x:(l+r)/2,F:(hi-lo)/2,W:(r-l)/2}:null
 }
 const s=section(level)||section(base+.45)
 const cap=section(base+.36)||s,above=section(level+1.7),below=section(level-1.7)
 const angle=top?Math.PI:palm?0:above&&below?clamp(Math.atan2(below.u-above.u,3.4),-.4,.57):0
 const at=top?new T.Vector3(0,box.max.y,.077):palm?new T.Vector3(cap.x/100,box.min.y,-cap.u/100):new T.Vector3(s.x/100,level/100,-s.u/100)
 const width=clamp(Math.max(s.W,cap.W),.85,4.75)
 const size=palm?{W:width,thumb:2.1,flat:free||top||height<6||!tube&&width<2}:{F:s.F+.07,B:s.F+.07,W:width}
 const [u,v,x=0]=mag.out,exit=new T.Vector3(x,v,-u).normalize()
 const home=new T.Vector3(0,(left.bottom??hold[1])/100,-hold[0]/100)
 const pivot=new T.Vector3(0,-.035,-mag.at[0]/100)
 return {at,home,exit,size,angle,palm,top,free,pivot,twin:m.twin,swing:mag.swing||0,wrap:hold[2]==='wrap'?m.grip[2]:0,
  travel:free?.128:Math.abs(at.z)<.055?.145:.086}
}
const smooth=(t,a,b)=>{const k=clamp((t-a)/(b-a),0,1);return k*k*(3-2*k)}
// All positions are in weapon space. Move the grip point, then solve the
// translation of the magazine from it, including the tilt of a curved magazine.
export function transfer(f,t,seconds,brace=false){
 const {at,home,exit,free,top}=f
 const out=smooth(t,.17,.24)-smooth(t,.56,.615)
 const away=smooth(t,.24,free?.33:.36)-smooth(t,.45,.56)
 const pocket=new T.Vector3(-.168,-.395,-.012)
 const goal=at.clone().addScaledVector(exit,out*f.travel)
 // Lift clear of the top rail before sweeping the long magazine sideways.
 if(top)goal.set(at.x-.18*out*out,at.y+.088*(2-out)*out,at.z-.024*out*out)
 // Rock the bottom forward around the catch before lowering a curved magazine.
 const rock=f.swing*out
 if(rock)goal.sub(f.pivot).applyAxisAngle(axisX,rock).add(f.pivot)
 goal.lerp(pocket,away)
 goal.x-=.042*Math.sin(Math.PI*away)
 const twist=new T.Quaternion().setFromEuler(new T.Euler(rock*(1-away)+.19*away,-.28*away,.22*away))
 if(f.twin){
  goal.copy(at).addScaledVector(exit,.18*(1-smooth(t,.455,.615)))
  twist.identity()
 }
 const offset=goal.clone().sub(at.clone().applyQuaternion(twist)),held=twist.clone()
 if(free&&t<.33){
  const dt=Math.max(0,t-.1)*seconds
  offset.copy(exit).multiplyScalar(2.6*dt*dt+.02*smooth(t,.08,.12))
  twist.identity()
 }
 const reach=free?smooth(t,.04,.303):smooth(t,.025,.163),back=smooth(t,.628,brace?.716:.854)
 const contact=free?smooth(t,.304,.33):smooth(t,.105,.17)
 const close=contact*(1-smooth(t,.621,brace?.655:.707))
 const target=free&&t<.33?pocket:goal
 const k=Math.max(close,reach-back),arc=4*k*(1-k)
 const hand=home.clone().lerp(target,k)
 hand.x-=arc*(top?.17:.107)
 hand.y-=arc*(top?-.026:.094)
 if(!f.palm)hand.z-=arc*.041
 hand.addScaledVector(exit,.018*(smooth(t,.619,.645)-smooth(t,.645,.675)))
 const rotation=new T.Quaternion().setFromAxisAngle(axisX,f.wrap)
 rotation.slerp(held.multiply(new T.Quaternion().setFromAxisAngle(axisX,f.angle)),k)
 // A hand on its way hangs from the wrist a little, and turns over as it reaches.
 rotation.multiply(new T.Quaternion().setFromEuler(new T.Euler(-.2*arc,.12*arc,-.26*arc)))
 const curl=top?close*smooth(out,0,.48):free?close*(1-smooth(t,.554,.597)):close
 return {offset,twist,hand,rotation,close,curl,k}
}
const axisX=new T.Vector3(1,0,0)
const cached=new Map()
function glove(key,make,bare){
 if(bare)key+='bare'
 if(!cached.has(key)){const {o,side}=make();cached.set(key,{r:group(hand(o,side,bare?'bare':'glove')),wrist:wrist(o,side),face:facing(o,side)})}
 const c=cached.get(key),g=c.r.clone();g.userData.wrist=c.wrist;g.userData.face=c.face;g.userData.bare=!!bare;return g
}
// A hand of its own whose fingers can move. flexed(g,pose) bends it.
export function live(o,side,bare){const p=hand(o,side,bare?'bare':'glove'),g=group(p);Object.assign(g.userData,{pieces:p,side,wrist:wrist(o,side),face:facing(o,side),bare:!!bare});return g}
export function flexed(g,o){const u=g.userData;flex(u.pieces,o,u.side);u.wrist=wrist(o,u.side);u.face=facing(o,u.side)}
// A live hand that only drifts between the first pose and two others. g.userData.sway(shares) moves it.
export function drifting(poses,side){const g=live(poses[0],side);g.userData.sway=swayer(g.userData.pieces,poses,side);return g}
// Bake the three poses once. The wrist follows the same blend as the mesh.
export function loader(meta,size){
 const f=size.feed,hold=shapes[meta.hold[2]==='cup'?'support':'grasp'](-1,size.left).o
 // Flatten the fingers at the rail or pistol grip. Curl around the box
 // once there is space on both sides.
 const flat=f.free||f.top
 const tight=flat?shapes.support(-1,{...f.size,flat:false}).o:shapes[f.palm?'support':'grasp'](-1,f.size).o
 const open=flat?shapes.support(-1,f.size).o:{...tight,q:relaxed(.66)};gather(open,.9)
 const poses=[hold,open,tight],g=drifting(poses,-1)
 const wrists=poses.map(o=>wrist(o,-1)),faces=poses.map(o=>facing(o,-1)),u=g.userData;u.face={turn:faces[0].turn.clone(),mid:faces[0].mid.clone()}
 g.blend=(k,c)=>{
  if(u.k===k&&u.c===c)return
  u.k=k;u.c=c
  u.sway([k-c,c])
  u.wrist.copy(wrists[0]).multiplyScalar(1-k).addScaledVector(wrists[1],k-c).addScaledVector(wrists[2],c)
  // The palm stays a fixed way from the wrist, however the hand is turned.
  u.face.turn.copy(faces[0].turn).slerp(faces[2].turn,k);u.face.mid.set(0,0,-.076).applyQuaternion(u.face.turn).add(u.wrist)
 }
 return g
}
export const poseOf=(name,...a)=>shapes[name](1,...a).o
const tag=o=>o.key||Object.values(o).flat().map(n=>typeof n==='number'?n.toFixed(1):n).join()
// A hand closed around something upright, with the palm on its own side. side is 1 for right, -1 for left.
// F, B and W are the front, back and half width being held. trigger [u,v] gives the first finger a job.
// over wraps the other hand on a pistol, thumb pointing forward.
// Each gives a pose for the right hand, mirrored for the left. See gloves.mjs.
const shapes={
 grasp:(side,{F=1.6,B=1.6,W=1.2,trigger,over,pistol,yaw:turn,nade,hit:shape,lift=0,guard=9,wide,long=false}={})=>{
  // The palm runs from behind the grip along its side, and the fingers close around the front.
  // A pistol sits deeper, with the web of the hand behind it and the wrist in line with the barrel.
  // Where the trigger is far off, the whole hand sits further forward.
  const back=pistol?F-(over?2.86:3.04):Math.max(F-3.25,-B-1.5),knuckle=back+(long&&trigger?clamp(trigger[0]-back-8.4,0,2):0),deep=!pistol&&back-3>-B-.5,yaw=turn??(pistol?over?-.23:.29:deep?.05:.24),hit=shape||upright(F,B,W),{f,r,b}=frame([Math.cos(yaw),pistol&&!long?over?-.16:-.13:.14,Math.sin(yaw)],[0,1,trigger&&!deep?-.15:0]),side3=wide?Math.max(W,wide(3.1)):W,x=(wide&&!over?Math.max(...[-2,-1,0,1,2].map(wide)):W)+(deep?1.78:pistol?1.2:1.36),v=trigger?Math.min(pistol?clamp(trigger[1]-.95,-.3,1.5):clamp(trigger[1]-1.66,-.52,.54),Math.max(-1.6,trigger[1]-(long?1.75:2.3),guard-(pistol?1.4:1.7))):pistol&&over?lift-.95:-.25
  const o={f,r,b,at:[knuckle-9.1*f[0],v-9.1*f[1],x-9.1*f[2]],q:relaxed()};gather(o,1.35)
  close(o,hit,{from:trigger?1:0,limit:[1.45,1.8,1.25]});const top=trigger?3:3.5
  if(over)reach(o,4,pistol?[F+1.42,3.76,W+.49]:[F-1.6,2.9,W+.9],pistol?[F-1,3.8,W+.7]:[F-4,2.7,W+1.2]);else if(nade)reach(o,4,[F*.15,1.7,-W-.85],[-B*.9,2.5,-W*.7-.9],hit);else reach(o,4,pistol?[F+.83,3.1,-side3-.91]:[F+.05,top-1.5,-W-.72],pistol?[F-1.6,3.4,-side3-1.1]:[-B*.3,top-.25,-side3-.85],pistol?upright(F,B-1.6,side3-.1):hit)
  if(trigger)reach(o,0,[trigger[0]+.52,trigger[1],-.36],[trigger[0]+.48,trigger[1]+.14,1.36],p=>hit([p[0],0,p[2]])+Math.max(0,p[1]-2.2)*.8)
  return {o,side}
 },
 // A hand under a handguard: palm below, thumb along its own side, fingertips up the far side.
 // The origin sits on the underside of the gun.
 support:(side,{W=2,thumb=4.3,flat=false,hit:shape}={})=>{
  // Roll the palm around the lower edge. The knuckles cross the centre line
  // on slim fore-ends so even the index finger can curl up the opposite face.
  const {f,r,b}=frame([.65,.13,-.75],[.75,.34,.65]),c=Math.min(.9,W*.6),hit=!flat&&shape||(([,v,x])=>{const p=Math.abs(x)-W+c,q=-v+c;return Math.hypot(Math.max(p,0),Math.max(q,0))+Math.min(Math.max(p,q),0)-c}),m=[-1.25,-1.81,W*.29-1.54]
  const o={f,r,b,at:m.map((n,i)=>n-9.1*f[i]),q:relaxed()};gather(o,1.4);close(o,hit,{limit:[1.32,1.53,1.02]})
  if(flat){
   // Keep the fingers below the pistol hand as the floorplate meets the grip.
   close(o,hit,{limit:[.22,.27,.21],least:[-.12,.02,.02]})
   reach(o,4,[thumb,.04,W+1],[thumb-2.4,-.5,W+1.36],hit)
  }else reach(o,4,[thumb,1.87,W+.63],[thumb-2.6,1.56,W+.92],hit)
  return {o,side}
 },
 // Hanging loose, with nothing in it.
 rest:(side,k=1)=>({o:{...frame([1,0,0],[0,1,0]),at:[-6.1,0,0],q:relaxed(k)},side}),
 // An open palm facing up, for a weapon that is in the air above it.
 open:side=>({o:{...frame([1,.08,0],[0,0,1]),at:[-7,-2.6,0],q:[[.03,.16,.3,.16],[0,.2,.34,.18],[-.02,.26,.4,.2],[-.05,.34,.46,.24],[.1,.1,.1,.15]]},side}),
 // First finger out sideways, for spinning a ring on it. The origin is on the finger.
 point:side=>{
  const o={...frame([.28,.1,-1],[0,1,0]),at:[0,0,0],q:[[0,.08,.12,.05],[0,1.15,1.5,.8],[0,1.25,1.55,.85],[0,1.3,1.55,.85],[-.6,.9,.5,.5]]};o.at=place(o,[12.2,3.1,.1]).map(n=>-n);return {o,side}
 },
 // First finger out and down with its tip at the origin, for pressing keys. The rest are tucked in.
 press:side=>{
  const o={...frame([.8,-.36,-.42],[-.25,.3,-.92]),at:[0,0,0],q:[[0,.2,.3,.16],[0,.95,1.3,.7],[0,1.1,1.4,.75],[0,1.2,1.45,.8],[-.35,.75,.45,.4]]};o.at=place(o,[17.3,3.1,-3.1]).map(n=>-n);return {o,side}
 },
 // Fingertips and thumb meeting at the origin, from behind.
 pinch:side=>{
  const o={...frame([1,.1,-.12],[0,1,0]),at:[-10.4,-2.6,3.4],q:relaxed()};reach(o,0,[.7,.8,.85],[-.6,1.2,2.4]);reach(o,1,[.8,-.7,.9],[-.5,-.5,2.7]);reach(o,2,[.2,-2.3,1.2],[-1,-2.2,3]);reach(o,3,[-.6,-3.8,1.6],[-1.7,-3.8,3.1]);reach(o,4,[.7,.2,-.85],[-1.7,.9,-1]);return {o,side}
 },
 // A knife handle lying across the fingers under the thumb. shut wraps the fingers, lift takes the thumb away.
 handle:(side,{shut=1,lift=0,F=2,W=.8}={})=>{
  const yaw=-.5,{f,r,b}=frame([Math.cos(yaw),.12,Math.sin(yaw)],[0,1,0]),m=[-1.1,-.2,W+1.5],o={f,r,b,at:m.map((n,i)=>n-9.1*f[i]),q:relaxed()},hit=upright(F,.3,W)
  if(shut)close(o,hit);else o.q=[[0,.32,.12,.06],[0,.34,.14,.08],[0,.36,.18,.1],[0,.4,.22,.12],[0,0,0,0]]
  if(lift)o.q[4]=[.35,-.15,.05,.05];else reach(o,4,[1.1,2.2,-W-.8],[-1.2,2.9,-W-.4],hit);return {o,side}
 }
}
export const grasp=(side,o={})=>glove('grasp'+side+tag({F:1.6,B:1.6,W:1.2,...o,trigger:o.trigger||0,over:0})+!!o.over,()=>shapes.grasp(side,o))
export const support=(side,o={})=>glove('support'+side+tag({W:2,...o}),()=>shapes.support(side,o))
// A hand for a short job, such as pulling a slide. Its fingers open out of a fist, and close again before it goes.
export function helper(name,side){const {o}=shapes[name](side),q=[.72,.8,.88,.96].map((n,i)=>[(i-1.5)*.05,n,n*1.35,n*.7]);q.push([-.2,.62,.45,.4]);const g=drifting([o,{...o,q},o],side);g.userData.job=true;return g}
export const pose=(name,side,bare=false)=>glove(name+side,()=>shapes[name](side),bare)
// The dyed stripes of a checked shirt.
const PLAIN=[1,1,1],RED=[.72,.42,.34],GREY=[.62,.58,.54],sleeves=new Map()
// Forearm pointing along +z from the wrist, with creased cloth. x points out of the back of a right hand and y to its thumb.
// rolled leaves the arm bare up to a turned-back shirt cuff. side -1 mirrors it for the left arm.
const hump=(x,at,w)=>Math.exp(-(((x-at)/w)**2)),lobe=(a,at)=>Math.max(0,Math.cos(a-at)),turnOf=(a,at)=>Math.atan2(Math.sin(a-at),Math.cos(a-at))
// How far the surface is from the bone, d cm up from the wrist: flat at the wrist, then filling out into two muscles.
const limb=(d,a)=>{
 const k=clamp(d/15,0,1),full=k*k*(3-2*k),flat=1-clamp(d/10,0,1)
 return (2.02+1.78*full)*(1+.27*flat*Math.sin(a)**2)+.46*hump(d,14,6)*lobe(a,.95)**2+.38*hump(d,11.5,5)*lobe(a,3.9)**2+.2*hump(d,1.4,1.1)*lobe(a,-.85)**6
  +.1*hump(d,4,4)*(hump(turnOf(a,3),0,.13)+.7*hump(turnOf(a,3.42),0,.12))-.1*hump(d,9,6)*hump(turnOf(a,2.2),0,.3)+.035*vein(d,a)
}
const vein=(d,a)=>Math.max(hump(turnOf(a,1.75+.3*Math.sin(d*.42)),0,.1)*hump(d,9,7),.8*hump(turnOf(a,.35-.05*d+.2*Math.sin(d*.7)),0,.09)*hump(d,6,5))
// Cloth hangs in sharp folds that run round the arm at a slant.
const pleat=x=>(1-Math.abs(Math.sin(x)))**2,folds=(d,a)=>.3*pleat(d*.46+1.15*Math.cos(a-1)+.45*Math.cos(2*a+.6))+.2*pleat(d*.83-1.35*Math.cos(a+.7)+1)+.06*Math.sin(d*.5+2*a)
export function forearm(color,bare=false,rolled=false,side=1){
 const key=color+(bare?'bare':'')+(rolled?'rolled':'')
 if(!sleeves.has(key)){
  const r=new Rig(),us=[];for(let u=-2.4;u>-40;u-=u>-20?.5:2.2)us.push(u)
  if(rolled){
   const up=[1.4,.6];for(let u=-.2;u>-22;u-=u>-3?.6:.95)up.push(u)
   r.lathe('skin',0x8f6c58,up,(u,a)=>u>.5?1.5:limb(Math.max(0,-u-1),a),46).lathe('cloth',0x25282b,[.9,.6,-.2,-1.5,-1.9,-2.1],(u,a)=>(u>.7||u<-2?2.1:2.62)+.03*Math.cos(9*a)+.16*Math.sin(a)**2,24)
   const us=[-16.4,-16.5];for(let u=-16.8;u>-20.6;u-=.5)us.push(u);us.push(-20.7,-21);for(let u=-21.7;u>-40;u-=.8)us.push(u)
   // Two turns of the cuff, a little uneven, then the loose sleeve above it.
   r.lathe('cloth',color,us,(u,a)=>{const d=-u-16.4;return d<.05?4:d<4.2?4.72+.1*hump(d,.5,.5)-.13*hump(d,2.1+.25*Math.cos(a+.5),.22)+.12*Math.sin(2*a+d*.4)+.3*folds(d+4,a):4.45+Math.min(d,14)*.03+1.15*folds(d,a)},34)
  }
  if(bare&&!rolled)r.lathe('skin',SKIN,[1.2,.8,0,-1.6,-3.6,-6],(u,a)=>(u>1?.8:u>.5?1.4:1.75-u*.1)*(1+.2*Math.sin(a)**2),18)
  if(!bare&&!rolled){
   // Gather the fabric under the glove and stitch two welts around the cuff.
   r.lathe('cloth',color,[-.38,-.78,-1.4,-2.6,-3.4,-3.72],(u,a)=>(u>-.6?2.38:u<-3.5?2.92:3.24)+.05*Math.cos(8*a)+.12*Math.sin(a)**2,28)
   r.lathe('cloth',new T.Color(color).multiplyScalar(.72).getHex(),[-1.5,-1.62,-2.7,-2.82],(u,a)=>(u>-1.55||u<-2.8?3.16:3.34)+.04*Math.cos(8*a)+.12*Math.sin(a)**2,28).rect('cloth',new T.Color(color).multiplyScalar(.55).getHex(),-2.6,-1.72,-1.1,1.1,.3,{x:3.36,r:.2,b:.08})
  }
  if(!rolled)r.lathe('cloth',color,bare?us:[1.7,1.3,.6,-.4,-1.4,...us],(u,a)=>{const d=-u-2.4;return u>1.5?.6:u>1?1.5:u>0?2.2:(d<.1?2.5:d<1?3.02:3.14)+Math.min(d,17)*.082+(d>.8?clamp(d/3,.35,1)*folds(d,a)*1.05:0)},34)
  const parts=r.build().parts.body
  // Folds are darker in their valleys. Skin is paler underneath, ruddier over muscle, with faint veins.
  for(const {cls,geo} of parts){
   const p=geo.attributes.position.array,c=geo.attributes.color.array
   for(let i=0;i<p.length;i+=3){
    const z=p[i+2]*100,a=Math.atan2(p[i+1],p[i])
    if(cls==='skin'){
     if(z<0)continue
     const d=Math.max(0,z-1),v=vein(d,a),red=.5+.5*Math.sin(d*.9+2*Math.sin(a*2+d*.21))*Math.sin(a*3-d*.37),under=lobe(a,3.6),k=[1.03+.05*red+.08*under-.16*v,.98-.045*red+.1*under-.09*v,.97-.05*red+.11*under-.03*v]
     for(let n=0;n<3;n++)c[i+n]=Math.min(1,c[i+n]*k[n]*(z>14.6?clamp((17.2-z)/2.6,.35,1):1))
     continue
    }
    if(cls!=='cloth')continue
    const d=z-2.4;if(d<1.6||rolled&&d<14)continue
    const e=rolled?z-16.4:d,check=rolled?[Math.cos(a*9),Math.cos(d*2.1)].map(v=>v>.5?RED:v<-.82?GREY:PLAIN):[PLAIN,PLAIN],f=clamp(.74+1.25*folds(e,a),.6,1.22)*(rolled&&e>4&&e<4.9?.62:1)
    for(let k=0;k<3;k++)c[i+k]=Math.min(1,c[i+k]*f*check[0][k]*check[1][k])
   }
  }
  sleeves.set(key,group(parts))
 }
 const g=sleeves.get(key).clone();g.scale.x=side;return g
}
// Renders weapons for the menus into ordinary 2D canvases, muzzle to the left.
export class Studio{
 constructor(){
  this.renderer=new T.WebGLRenderer({antialias:true,alpha:true});this.renderer.setPixelRatio(1)
  this.renderer.toneMapping=T.NeutralToneMapping;this.renderer.toneMappingExposure=1
  this.scene=new T.Scene();this.scene.environment=surroundings(this.renderer);this.scene.environmentIntensity=1.15
  this.cam=new T.PerspectiveCamera(22,2,.05,20);this.guns={};this.cache=new Map()
  for(const [color,power,x,y,z] of [[0xfff2dc,1.5,-3,4,-1.5],[0x8fc0ff,.7,-1,-1,3],[0xffffff,1.2,3,3,1]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);this.scene.add(l)}
 }
 gun(id,model=''){
  const key=id+model
  if(this.guns[key])return this.guns[key]
  const a=assemble(id,model),spin=new T.Group()
  this.scene.add(spin);spin.add(a.root)
  if(id==='knife')a.root.rotation.x=1.12
  if(id==='hands')a.root.rotation.x=.32
  a.root.updateMatrixWorld(true)
  const b=new T.Box3().setFromObject(a.root),size=b.getSize(new T.Vector3());a.root.position.sub(b.getCenter(new T.Vector3()))
  return this.guns[key]={spin,a,size}
 }
 render(c,id,skin,yaw=0,tilt=0){
  const {width:w,height:h}=c.canvas,g=this.gun(id,modelOf(skin)),cam=this.cam,made=weapon(id,modelOf(skin));if(made.dig)dig(Infinity,made)
  const k=Math.tan(cam.fov*Math.PI/360)
  this.renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()
  cam.position.set(-Math.max(g.size.z/2/(k*cam.aspect),g.size.y/2/k)*1.13-.05,0,0);cam.lookAt(0,0,0)
  for(const q of Object.values(this.guns))q.spin.visible=q===g
  g.spin.rotation.set(0,yaw,tilt);wear(g.a,skin||'')
  this.renderer.render(this.scene,cam);c.clearRect(0,0,w,h);c.drawImage(this.renderer.domElement,0,0)
 }
 thumb(id,skin=''){
  const key=id+skin
  if(!this.cache.has(key)){
   const a=document.createElement('canvas'),kept=!skin||coats.has(skin);a.width=360;a.height=180
   this.render(a.getContext('2d'),id,skin,-.12,-.08);this.cache.set(key,a);if(!kept)forget(skin)
  }
  return this.cache.get(key)
 }
}
