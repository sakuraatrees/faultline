// A temporary replacement for the clearing. Each piece of soil has a jagged rim,
// rock sides and an underside. The scenery above it travels with the same plate.
import {T,V,clamp,KIND,span} from './kit.mjs'

const hash=(i,j)=>{const v=Math.sin(i*217.7+j*37.1)*43758.5453;return v-Math.floor(v)}
const smooth=x=>clamp(x,0,1)**2*(3-2*clamp(x,0,1))
export const sweep=6.6
const track=z=>6.57+.54*Math.sin(z*.48)-5.95*smooth((z-4)/6)
export function strike(i,seconds){
 const z=-19+29*clamp(seconds/sweep,0,1)
 return V((i?1:-1)*track(z),.12,z)
}

// Clip against the perpendicular bisector of each nearby seed pair.
function clip(poly,a,b){
 const x=b.x-a.x,z=b.z-a.z,dist=p=>(p.x-(a.x+b.x)/2)*x+(p.z-(a.z+b.z)/2)*z,out=[]
 for(let j=0;j<poly.length;j++){
  const p=poly[j],q=poly[(j+1)%poly.length],d=dist(p),e=dist(q)
  if(d<=0)out.push(p)
  if((d>0)!==(e>0))out.push(p.clone().lerp(q,d/(d-e)))
 }
 return out
}
const nx=15,nz=16
export function plates(){
 const seeds=[]
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=-28+4*i+3.1*(hash(i+3,j)-.5),z=-30+4*j+3.1*(hash(j+9,i)-.5)
  seeds.push(V(x,0,z))
 }
 for(const p of seeds){
  p.poly=[V(-30,0,-32),V(-30,0,32),V(30,0,32),V(30,0,-32)]
  for(const q of seeds)if(q!==p&&p.distanceToSquared(q)<225)p.poly=clip(p.poly,p,q)
 }
 return seeds
}
function nearest(seeds,x,z){
 const i=clamp(Math.floor((x+30)/4),0,nx-1),j=clamp(Math.floor((z+32)/4),0,nz-1)
 let best=Infinity,at
 for(let a=Math.max(0,j-2);a<=Math.min(nz-1,j+2);a++)for(let b=Math.max(0,i-2);b<=Math.min(nx-1,i+2);b++){
  const q=seeds[a*nx+b],d=(q.x-x)**2+(q.z-z)**2
  if(d<best){best=d;at=q}
 }
 return at
}
function crust(seeds,tint){
 const pos=[],nor=[],col=[],cells=[],uv=[],lay=[],edges=[],stone=new T.Color(0x493434)
 const tri=(o,a,b,c,top=false)=>{
  const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize()
  for(const p of [a,b,c]){
   const color=top?tint(p.x,p.z):stone,kind=top?'soil':'rock'
   pos.push(p.x,p.y,p.z);nor.push(normal.x,normal.y,normal.z);col.push(color.r,color.g,color.b)
   cells.push(o.x,0,o.z);edges.push(top?(p===o?1:0):-1)
   uv.push(p.x,p.z);lay.push((top?p.x:p.x+p.z)/span(kind),(top?p.z:p.y)/span(kind),KIND[kind])
  }
 }
 for(const o of seeds){
  const depth=1.3+hash(o.x,o.z)*1.8,bottom=V(o.x,-depth-.45,o.z)
  const under=p=>p.clone().lerp(o,.135).setY(-depth+.28*Math.sin(3*p.x+p.z))
  o.poly.forEach((a,j)=>{
   const b=o.poly[(j+1)%o.poly.length],len=a.distanceTo(b),steps=Math.max(1,Math.round(len/.55))
   let p=a
   for(let n=1;n<=steps;n++){
    // Use the same world-space displacement from either side of this edge.
    const q=a.clone().lerp(b,n/steps),amp=.13*Math.sin(Math.PI*n/steps)
    q.x+=amp*Math.sin(q.x*13+q.z*6);q.z+=amp*Math.cos(q.z*12-q.x*5)
    const r=under(p),s=under(q)
    tri(o,o,p,q,true);tri(o,q,p,r);tri(o,q,r,s);tri(o,bottom,s,r)
    p=q
   }
  })
 }
 const g=new T.BufferGeometry()
 for(const [k,v,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['cell',cells,3],['lay',lay,3],['uv',uv,2],['edge',edges,1]])g.setAttribute(k,new T.Float32BufferAttribute(v,n))
 return g
}
// Age zero is the instant a beam reaches this part of the ground. Heat
// spreads outwards from both paths, then the entire clearing gives way.
const heat=`
uniform float elapsed,launch;
float track(float z){return 6.57+.54*sin(z*.48)-5.95*smoothstep(4.,10.,z);}
float arrival(vec2 p){
 float z=clamp(p.y,-19.,10.);
 float direct=(z+19.)*(6.6/29.)+length(vec2(abs(p.x)-track(z),p.y-z))*.147;
 return min(direct,5.45+length(p)*.062);
}`
const motion=`
attribute vec3 cell;
vec3 tumble(vec3 p){
 vec3 rnd=fract(sin(vec3(dot(p.xz,vec2(17.3,7.1)),dot(p.xz,vec2(9.4,23.5)),dot(p.xz,vec2(32.5,8.3))))*4375.85);
 return rnd*2.-1.;
}
vec3 splitEarth(vec3 p){
 float age=elapsed-arrival(cell.xz);
 if(age<0.)return p;
 vec3 h=tumble(cell),off=p-cell;
 float lift=smoothstep(.1,2.4,age),late=smoothstep(4.9,8.,elapsed),open=lift*(.36+.64*late);
 vec3 axis=normalize(h+.001);
 float angle=open*h.x*.29+launch*(.04+.044*abs(h.z)),c=cos(angle),s=sin(angle);
 off.xz*=1.-open*(.13+.062*h.y);
 off=off*c+cross(axis,off)*s+axis*dot(off,axis)*(1.-c);
 vec3 slip=vec3(h.x*.25,(h.y+.33)*1.65,h.z*.25)*open;
 // The shock front first bucks the slabs up, then sends them out of orbit.
 slip.y+=smoothstep(6.45,8.25,elapsed)*(1.+h.z)*2.;
 vec3 push=normalize(vec3(cell.x,13.,cell.z-4.))*(1.1+.48*h.x)+h*.26;
 return cell+off+slip+push*launch;
}`
const cracks=`
float age=elapsed-arrival(vSoil.xz),hot=smoothstep(-.08,.21,age)*(1.-smoothstep(4.,18.,launch));
if(hot>0.){
 vec2 p=vSoil.xz;
 float rough=grit(p*2.8)*.6+grit(p*12.)*.3+grit(p*40.)*.1;
 float band=abs(abs(p.x)-track(p.y)+.72*(rough-.5));
 float trail=(1.-smoothstep(.08,.68,band))*smoothstep(-20.,-19.,p.y)*(1.-smoothstep(10.,11.,p.y));
 float side=1.-step(-.5,vSoil.w),rim=abs(vSoil.w);
 float lip=1.-smoothstep(0.,.13+rough*.19,rim);
 float ridge=abs(grit(p*1.55+rough*.37)-.49);
 float vein=(1.-smoothstep(.004,.036,ridge))*(1.-smoothstep(.03,.59,rim));
 float coal=max(max(lip,vein),trail);
 coal=mix(coal,smoothstep(.06,1.2,-vSoil.y+.65*rough),side);
 float flare=exp(-max(0.,age)*1.8);
 float power=hot*(.65+.5*rough+.12*sin(10.*elapsed+rough*21.)+.65*flare);
 outgoingLight*=1.-hot*.79*(.3+.7*max(coal,side));
 outgoingLight+=power*vec3(1.,.085,.004)*(coal+.14*lip);
 outgoingLight+=power*vec3(1.,.55,.067)*pow(coal,4.)*(.26+rough+.36*flare);
}`
function broken(material,ground,uniforms){
 // Keep the game's textures, snow and lighting. Only the event material
 // gets the motion shader. Swapping it back restores the cached stage.
 const m=material.clone()
 m.customProgramCacheKey=()=>material.customProgramCacheKey()+'-rift-'+ground
 m.onBeforeCompile=(s,r)=>{
  material.onBeforeCompile(s,r)
  Object.assign(s.uniforms,uniforms)
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+heat+motion+(ground?'attribute float edge;varying vec4 vSoil;':''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=splitEarth(position);'+(ground?'vSoil=vec4(position,edge);':''))
  if(ground)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+heat+'varying vec4 vSoil;')
   .replace('#include <opaque_fragment>',cracks+'\n#include <opaque_fragment>')
 }
 return m
}
export class Fracture{
 constructor(stage){
  this.seeds=plates();this.uniforms={elapsed:{value:-1},launch:{value:0}}
  this.original=[];this.soil=stage.root.userData.soil
  this.pending=[]
  stage.root.traverse(o=>{if(o.isMesh&&o!==stage.root.userData.peaks)this.pending.push(o)})
 }
 prepare(){
  const o=this.pending.pop()
  if(!o)return
  const floor=o===this.soil.floor,src=o.geometry
  const g=floor?crust(this.seeds,this.soil.tint):src.index?src.toNonIndexed():src.clone()
  if(!floor){
   const p=g.attributes.position,c=new Float32Array(p.count*3),v=V()
   for(let i=0;i<c.length;i+=9){
    for(let k=0;k<3;k++)v.setComponent(k,(p.array[i+k]+p.array[i+3+k]+p.array[i+6+k])/3)
    v.applyMatrix4(o.matrixWorld)
    const q=nearest(this.seeds,v.x,v.z)
    for(let j=i;j<i+9;j+=3){c[j]=q.x;c[j+2]=q.z}
   }
   g.setAttribute('cell',new T.BufferAttribute(c,3))
  }
  this.original.push([o,src,o.material,o.frustumCulled])
  o.geometry=g;o.material=broken(o.material,floor,this.uniforms);o.frustumCulled=false
 }
 tick(elapsed,launch){
  if(this.pending.length)this.prepare()
  if(elapsed>=0)while(this.pending.length)this.prepare()
  this.uniforms.elapsed.value=elapsed;this.uniforms.launch.value=launch
 }
 restore(){
  for(const [o,g,m,c] of this.original){
   o.geometry.dispose();o.material.dispose()
   o.geometry=g;o.material=m;o.frustumCulled=c
  }
  this.original.length=this.pending.length=0
 }
}

// Streams of hot fragments. Each spark remembers the position of the
// moving impact at birth, so the shower trails the beam even at low FPS.
function shower(){
 const count=1850,g=new T.InstancedBufferGeometry(),seed=new Float32Array(count*4)
 for(let i=0;i<seed.length;i++)seed[i]=hash(i,17)
 g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3]);g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4))
 const o=new T.Mesh(g,new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,uniforms:{elapsed:{value:0}},
  vertexShader:heat+`
   attribute vec4 seed;varying float power,tip;
   vec3 arc(vec3 v,float t){return v*(1.-exp(-1.55*t))*.645-vec3(0.,8.4*t*t,0.);}
   void main(){
    float life=.48+seed.y*1.67,age=mod(elapsed+seed.w*life,life),birth=elapsed-age;
    float z=mix(-19.,10.,clamp(birth/6.6,0.,1.)),a=seed.x*6.283;
    vec3 at=vec3(sign(seed.w-.5)*track(z),.14,z);
    vec3 v=vec3(cos(a),.12+1.5*seed.z,sin(a))*(4.+14.*seed.y);
    vec4 cur=viewMatrix*vec4(at+arc(v,age),1.),prev=viewMatrix*vec4(at+arc(v,age-.037),1.);
    vec2 axis=normalize(cur.xy-prev.xy+.00001);
    cur.xy=mix(prev.xy,cur.xy,position.y)+vec2(-axis.y,axis.x)*position.x*(.008+.028*seed.x);
    power=step(0.,birth)*(1.-age/life)*step(0.,(at+arc(v,age)).y)*smoothstep(.5,2.,-cur.z);
    tip=position.y;
    gl_Position=power>.005?projectionMatrix*cur:vec4(2.,2.,2.,1.);
   }`,
  fragmentShader:`varying float power,tip;
  void main(){gl_FragColor=vec4(1.,.26+.62*power,.05+.25*power,power*(.16+.84*tip));
   #include <colorspace_fragment>
  }`
 }))
 o.frustumCulled=false;return o
}
export class Eruption{
 constructor(world){
  const root=this.root=new T.Group()
  this.emitters=[0,1].map(()=>{
   const ray=new T.Group(),eye=world.spark(),hit=world.spark(),glare=world.spark()
   for(const [r,color,opacity] of [[.14,0xffffdb,1],[.27,0xff9b30,.62],[.55,0xff4413,.22],[1,0xff2506,.072]]){
    const m=new T.Mesh(new T.CylinderGeometry(r*1.2,r,1,16,1,true).rotateX(Math.PI/2),
     new T.MeshBasicMaterial({color,transparent:true,opacity,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}))
    ray.add(m)
   }
   for(const o of [eye,hit,glare]){o.material.color.set(0xff772a);o.material.fog=false}
   const light=new T.PointLight(0xff6822,0,18,1.6)
   root.add(ray,eye,hit,glare,light)
   return {ray,eye,hit,glare,light}
  })
  this.shower=shower();root.add(this.shower)
  this.pool=new T.Mesh(new T.PlaneGeometry(74,74),new T.ShaderMaterial({
   uniforms:{elapsed:{value:-1}},
   vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 p;uniform float elapsed;
    void main(){
     float a=sin(p.x*2.6+sin(p.y*3.+elapsed))+sin(length(p)*3.-elapsed*4.);
     gl_FragColor=vec4(1.,.32+.105*a,.026+.01*a,1.);
     #include <colorspace_fragment>
    }`
  }))
  this.pool.rotation.x=-Math.PI/2;this.pool.position.y=-3.7;root.add(this.pool)
  this.rock=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial({flatShading:true}),360)
  this.rock.frustumCulled=false;root.add(this.rock)
  this.matrix=new T.Object3D()
  const col=new T.Color()
  for(let i=0;i<360;i++)this.rock.setColorAt(i,col.set(i%7?0x6c594c:0xc5683c).multiplyScalar(.35+hash(i,5)))
  this.smoke=Array.from({length:54},()=>{
   const m=new T.Sprite(new T.SpriteMaterial({map:world.puff_,transparent:true,depthWrite:false}))
   root.add(m);return m
  })
 }
 tick(dog,age,k,detail){
  const on=age>=0,phase=age+18
  this.pool.visible=this.shower.visible=on
  this.pool.material.uniforms.elapsed.value=this.shower.material.uniforms.elapsed.value=age
  this.shower.geometry.instanceCount=detail==='low'?640:1850
  dog.root.updateMatrixWorld(true)
  this.emitters.forEach(({ray,eye,hit,glare,light},i)=>{
   eye.visible=k>.01&&dog.eyes.length>i
   ray.visible=hit.visible=glare.visible=on&&eye.visible
   light.intensity=0
   if(!eye.visible)return
   const a=dog.eyes[i].getWorldPosition(V()),pulse=1+.065*Math.sin(age*39+i)
   eye.position.copy(a);eye.position.z+=.58;eye.scale.setScalar((on?7:5.6)*pulse*k)
   eye.material.opacity=k
   light.position.copy(a).add(V(0,.35,2.3));light.intensity=k*k*13
   if(!on)return
   const p=strike(i,age),q=a.clone().lerp(p,smooth(age/.125))
   ray.position.copy(a).lerp(q,.5);ray.lookAt(q)
   ray.scale.set(pulse,pulse,Math.max(.01,a.distanceTo(q)))
   hit.position.copy(q);hit.scale.setScalar(8*pulse)
   glare.position.copy(q);glare.position.y+=1;glare.scale.set(16*pulse,4,1)
   light.position.copy(q).setY(q.y+1.7);light.intensity=98*pulse
  })
  this.smoke.forEach((o,i)=>{
   const life=on?2.7:1.75,wait=on?0:5.06+(i%2)*.35,dt=on?age:phase-wait
   const t=on?(dt+hash(i,1)*life)%life:dt-hash(i,1)*.25
   o.visible=t>=0&&t<life&&dt>=t
   if(!o.visible)return
   const u=t/life,j=i%2,a=hash(i,31)*6.28
   o.position.copy(on?strike(j,dt-t):V(j?14:-14,30,-32))
   o.position.x+=Math.cos(a)*(1.5+3*u);o.position.z+=on?Math.sin(a)*2:2+t*3
   o.position.y+=on?.7+t*(1.3+hash(i,2)*2):3*t-4*t*t
   o.material.color.set(on?0x3d302d:0xa79883)
   if(on)o.material.color.lerp(hotColor,Math.exp(-t*2)*.88)
   o.scale.setScalar((on?1.4:3.6)+u*5);o.material.rotation=a+u
   o.material.opacity=.46*Math.sin(u*Math.PI)
  })
  const m=this.matrix
  let count=0
  for(let i=0;i<360;i++){
   const a=hash(i,5),b=hash(i,6),c=hash(i,7),sign=i%2?1:-1
   let size
   if(phase<9){
    const d=phase-5.05-(i%2)*.35-c*.38
    if(d<0||d>3)continue
    m.position.set(sign*14+(a-.5)*(10+4*d),30+9*b*d-12*d*d,-31+4*d+c*d*6)
    size=.06+c*c*.52
   }else{
    const x=(a-.5)*48,z=(b-.5)*49,dist=Math.abs(Math.abs(x)-track(z)),d=age-(z+19)*.2-.105*dist
    const lift=smooth((phase-13-c*3)/3)
    if(lift<=0)continue
    m.position.set(x,.1+lift*(.35+1.6*b+.33*Math.sin(phase*3+i)),z)
    m.position.y+=smooth(d)*(2+5*c)+smooth((age-5)/3)*(1+11*a)
    size=(.04+.14*c+.48*smooth(d)*c*c)*lift
   }
   m.rotation.set(i+phase*2*c,b*phase*3,phase*a);m.scale.set(size,size*(.45+b),size*.7);m.updateMatrix()
   this.rock.setMatrixAt(count++,m.matrix)
  }
  this.rock.count=count;this.rock.instanceMatrix.needsUpdate=true
 }
}
const hotColor=new T.Color(0xff682a)
