// Shared Three.js building blocks for the maps, weapons and operators.
import * as T from './three.module.min.js'
import {clamp} from './sim.mjs'
import {surfaced,KIND,span} from './materials.mjs'
const V=(x,y,z)=>new T.Vector3(x,y,z),cube=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,12),sphere=new T.SphereGeometry(.5,12,9),cone=new T.ConeGeometry(.5,1,8)
const metal=0x2d3132,dark=0x15191b,steel=0x5c6261,gold=0xffb32f,sand=0x9e7951,cream=0xe4e3d5
const panel=[0x80898d,0x9a5836,0x436870],accent=[0xffffff,0xff823c,0x65d3ec]
let seed=12
const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function group(parent,x=0,y=0,z=0){let g=new T.Group();parent.add(g);g.position.set(x,y,z);return g}
// as('brick') makes every piece after it brick, until the next call. Steel colours are always metal.
let brush=''
const as=k=>{brush=k||''},METALS=new Set([metal,dark,steel])
function shape(g,geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0){
 const o=new T.Mesh(geo,color?.isMaterial?color:new T.MeshLambertMaterial({color}))
 o.scale.set(w,h,d);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.userData.k=METALS.has(color)?'metal':brush;g.add(o);return o
}
const box=(g,...params)=>shape(g,cube,...params),ball=(g,...p)=>shape(g,sphere,...p)
const cyl=(g,c,x,y,z,r,h,rx=0,rz=0)=>shape(g,tube,c,x,y,z,r,h,r,rx,0,rz)
function beam(g,c,a,b,r,w=r){
 let v=V(...a),q=V(...b),m=v.clone().lerp(q,.5)
 let mesh=box(g,c,m.x,m.y,m.z,r,w,v.distanceTo(q))
 mesh.quaternion.setFromUnitVectors(V(0,0,1),q.sub(v).normalize())
 return mesh
}
// Extra triangles that join the faces of a cube once they are pulled in from its edges. Corners share the
// faces' own points, so the light rolls smoothly over each edge.
const rounded=(()=>{
 const P=cube.attributes.position,N=cube.attributes.normal,out=[...cube.index.array],at=(n,s)=>{for(let i=0;i<24;i++)if([0,1,2].every(k=>Math.abs(N.getComponent(i,k)-n[k])<.1&&Math.sign(P.getComponent(i,k))===s[k]))return i},ax=k=>s=>[0,1,2].map(j=>j===k?s[j]:0)
 const tri=(a,b,c)=>{const v=[a,b,c].map(i=>V().fromBufferAttribute(P,i).multiplyScalar(2).add(V().fromBufferAttribute(N,i))),n=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));out.push(...(n.dot(v[0].clone().add(v[1]).add(v[2]))>0?[a,b,c]:[a,c,b]))}
 for(let k=0;k<3;k++)for(const s of [-1,1])for(const t of [-1,1]){const i=(k+1)%3,j=(k+2)%3,p=[],q=[];p[k]=-1;q[k]=1;p[i]=q[i]=s;p[j]=q[j]=t;const a=at(ax(i)(p),p),b=at(ax(j)(p),p),c=at(ax(i)(q),q),d=at(ax(j)(q),q);tri(a,b,c);tri(b,d,c)}
 for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1]){const s=[x,y,z];tri(...[0,1,2].map(k=>at(ax(k)(s),s)))}
 return out
})()
// Where a point of a piece falls on its surface texture, in repeats. Timber runs along the piece,
// round pieces are wrapped, and everything else is laid out in map space so neighbours line up.
function laid(geo,kind,S,a,i,world,normal,shift){
 const s=span(kind),tube=geo.type==='CylinderGeometry'&&Math.abs(a.normal.getY(i))<.7
 if(tube){const q=geo.parameters,u=a.uv.getX(i)*Math.max(1,Math.round(Math.PI*2*Math.max(q.radiusTop,q.radiusBottom)*S[0]/s)),v=a.uv.getY(i)*q.height*S[1]/s+shift;return kind==='wood'?[v,u]:[u,v]}
 if(kind==='wood'&&geo===cube){const n=['getX','getY','getZ'].map(k=>a.normal[k](i)),k=n.findIndex(v=>Math.abs(v)>.5),[p,q]=[0,1,2].filter(v=>v!==k),at=[a.position.getX(i),a.position.getY(i),a.position.getZ(i)],long=S[p]>=S[q]?[p,q]:[q,p];return [at[long[0]]*S[long[0]]/s+shift,at[long[1]]*S[long[1]]/s+shift*1.7]}
 return Math.abs(normal[1])>.7?[world[0]/s,world[2]/s]:Math.abs(normal[0])>Math.abs(normal[2])?[world[2]/s,world[1]/s]:[world[0]/s,world[1]/s]
}
// Collapse rigid pieces into a single vertex-colored mesh.
// opt.map and opt.scale set the texture and its repeats per metre. opt.basic is unlit.
// opt.paint takes only skinnable weapon parts, opt.span maps a skin along the weapon, opt.keep leaves the pieces.
function batch(g,shadows=true,phong=false,opt={}){
 g.updateWorldMatrix(true,true)
 const inv=g.matrixWorld.clone().invert(),p=[],n=[],c=[],uv=[],idx=[],remove=[],lay=[],real=!opt.basic&&!phong&&!opt.map&&!opt.span,at=V(),part=V(),turn=new T.Quaternion()
 g.traverse(o=>{
  if(!o.isMesh||o.userData.merged||o.material.map||o.material.isShaderMaterial||o.material.transparent||o.material.isMeshBasicMaterial)return
  if(opt.paint&&!o.userData.paint)return
  const geo=o.geometry,m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),norm=new T.Matrix3().getNormalMatrix(m)
  const small=Math.min(o.scale.x,o.scale.y,o.scale.z),soft=geo===cube&&shadows&&!phong&&!opt.basic&&small>.14?Math.min(.07,small*.2):0
  let S,kind,shift=0;if(real){m.decompose(at,turn,part);S=part.toArray().map(Math.abs);kind=o.userData.k||opt.kind||'plain';if((kind==='stone'||kind==='brick')&&Math.max(...S)<1.5&&geo===cube)kind='concrete';shift=Math.abs(Math.sin(at.x*12.9+at.y*7.1+at.z*4.7)*43.7)%1}
  let offset=p.length/3,a=geo.attributes,col=o.material.color,v=V()
  for(let i=0;i<a.position.count;i++){
    v.fromBufferAttribute(a.position,i);if(soft)for(const k of ['x','y','z'])if(Math.abs(a.normal['get'+k.toUpperCase()](i))<.5)v[k]-=Math.sign(v[k])*soft/o.scale[k]
    v.applyMatrix4(m);p.push(v.x,v.y,v.z)
    let ao=phong||opt.basic||opt.even?1:real?.78+.22*clamp(v.y/1.5,0,1):.48+.52*clamp(v.y/1.8,0,1)
    const px=v.x,py=v.y,pz=v.z
    v.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();n.push(v.x,v.y,v.z)
    if(real)lay.push(...laid(geo,kind,S,a,i,[px,py,pz],[v.x,v.y,v.z],shift),KIND[kind])
    if(opt.span)c.push(1,1,1)
    else c.push(col.r*ao,col.g*ao,col.b*ao)
    const axis=Math.abs(v.y)>.68
    if(opt.span)uv.push((Math.abs(v.z)>.72?px+.1:opt.back-pz)/opt.span,.62+(axis?px:py)*2/opt.span)
    else if(shadows||phong||opt.map){
     let scale=opt.scale||(phong?4:.25)
     uv.push((Math.abs(v.x)>.72?pz:px)*scale,(axis?pz:py)*scale)
    }else uv.push(0,0)
  }
  if(soft)for(const i of rounded)idx.push(offset+i)
  else for(let i=0;i<(geo.index?.count||a.position.count);i++)idx.push(offset+(geo.index?.getX(i)??i))
  remove.push(o)
 })
 if(!opt.keep)for(let o of remove){o.removeFromParent();o.material.dispose()}
 let geo=new T.BufferGeometry()
 for(let [k,val] of Object.entries({position:p,normal:n,color:c,uv}))geo.setAttribute(k,new T.Float32BufferAttribute(val,k==='uv'?2:3))
 geo.setIndex(idx);if(real)geo.setAttribute('lay',new T.Float32BufferAttribute(lay,3))
 let mat=real?surfaced():opt.basic?new T.MeshBasicMaterial({vertexColors:true}):phong?new T.MeshPhongMaterial({vertexColors:true,specular:0x363c42,shininess:26}):new T.MeshLambertMaterial({vertexColors:true})
 if(opt.map)mat.map=opt.map
 else if(phong)mat.map=grain(true)
 let m=new T.Mesh(geo,mat);m.userData.merged=true;m.receiveShadow=!opt.basic;m.castShadow=shadows;g.add(m);return m
}
function texture(w,h,paint){
 let a=document.createElement('canvas');a.width=w;a.height=h;paint(a.getContext('2d'),w,h)
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const grainMaps=new Map()
function grain(fine){
 if(grainMaps.has(fine))return grainMaps.get(fine)
 let t=texture(512,512,(c,w,h)=>{
  c.fillStyle='#fff';c.fillRect(0,0,w,h)
  for(let scale of [16,48,128,512]){
   let a=document.createElement('canvas');a.width=a.height=scale
   let ctx=a.getContext('2d'),data=ctx.createImageData(scale,scale)
   for(let i=0;i<data.data.length;i+=4){
    let k=rand()*255
    data.data.set([k,k,k,255],i)
   }
   ctx.putImageData(data,0,0)
   c.globalAlpha=(fine?.055:.088)*(scale===512?1.75:1);c.drawImage(a,0,0,w,h)
  }
  c.globalAlpha=1
  for(let i=0;i<1200;i++){
   c.fillStyle='rgba(29,29,29,'+rand()*.2+')';c.fillRect(rand()*w,rand()*h,rand()*2,rand()*(fine?2:8))
  }
  for(let i=0;i<220;i++){
   c.fillStyle='rgba(249,249,249,.44)';c.fillRect(rand()*w,rand()*h,rand()*6,rand()*1.9)
  }
 })
 t.wrapS=t.wrapT=T.RepeatWrapping;grainMaps.set(fine,t);return t
}
function noise(c,w,h,n,d){
 for(let i=0;i<n;i++){
  let l=rand()*230|0
  c.fillStyle='rgba('+l+','+l+','+l+','+rand()*.27+')'
  c.fillRect(rand()*w,rand()*h,rand()*d+1,rand()*d+1)
 }
}
function plane(g,mat,x,y,z,w,h,ry=0,rx=0){
 let o=shape(g,new T.PlaneGeometry(),mat,x,y,z,w,h,1,rx,ry)
 o.receiveShadow=true;return o
}
const signCache=new Map()
function sign(g,str,bg,fg,x,y,z,w,h,angle=0){
 let key=str+bg+fg+w+h
 if(!signCache.has(key)){
  let t=texture(Math.ceil(200*w/h),200,(c,W,H)=>{
   c.fillStyle=bg;c.fillRect(0,0,W,H)
   c.textAlign='center';c.fillStyle=fg;c.font='bold 148px Arial';c.fillText(str,W/2,152,W*.88)
   noise(c,W,H,2400,2)
  })
  signCache.set(key,new T.MeshLambertMaterial({map:t}))
 }
 plane(g,signCache.get(key),x,y,z,w,h,angle)
}
export {as,surfaced,span,KIND,T,V,clamp,cube,tube,sphere,cone,metal,dark,steel,gold,sand,cream,panel,accent,rand,group,shape,box,ball,cyl,beam,batch,texture,grain,noise,plane,sign}
