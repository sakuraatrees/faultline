// How smoke and fire look. Where they are comes from clouds.mjs. Each cloud or fire is one draw call.
import {T,rand} from './kit.mjs'
import {Cloud,flames} from './clouds.mjs'
const MOST=200
// A batch of squares that always face you. fields are the numbers each square carries.
function squares(count,fields){
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3])
 for(const [name,size] of fields)g.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(count*size),size).setUsage(T.DynamicDrawUsage))
 g.instanceCount=0;return g
}
const END='#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
const smokeMat=map=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:map},light:{value:new T.Color(1,1,1)}},
 vertexShader:'attribute vec4 spot;attribute vec3 look;varying vec2 vUv;varying vec2 vLook;void main(){float c=cos(look.x),s=sin(look.x);vUv=position.xy+.5;vLook=look.yz;vec4 p=viewMatrix*vec4(spot.xyz,1.);p.xy+=mat2(c,s,-s,c)*position.xy*spot.w;gl_Position=projectionMatrix*p;}',
 fragmentShader:'uniform sampler2D map;uniform vec3 light;varying vec2 vUv;varying vec2 vLook;void main(){vec4 t=texture2D(map,vUv);float a=smoothstep(.04,.62,t.a)*vLook.x;if(a<.01)discard;gl_FragColor=vec4(vec3(.46,.49,.51)*(t.r*.55+.5)*vLook.y*light,a);\n'+END})
const fireMat=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{time:{value:0}},
 vertexShader:'attribute vec4 spot;attribute vec2 look;varying vec2 vUv;varying vec2 vLook;void main(){vUv=position.xy+.5;vLook=look;vec4 p=viewMatrix*vec4(spot.xyz+vec3(0.,vUv.y*spot.w*1.45,0.),1.);p.x+=position.x*spot.w;gl_Position=projectionMatrix*p;}',
 fragmentShader:`uniform float time;varying vec2 vUv;varying vec2 vLook;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float y=vUv.y,t=time*2.6+vLook.x*17.;float w=n(vec2(vUv.x*3.+vLook.x*9.,y*2.4-t))*.65+n(vec2(vUv.x*7.,y*5.-t*1.7))*.35;
float x=abs(vUv.x-.5+(w-.5)*.34*y)*2.;float a=smoothstep(1.,.2,x+y*.75)*smoothstep(.12,.55,w+(1.-y)*.45)*smoothstep(0.,.08,y)*smoothstep(1.,.55,y)*vLook.y;if(a<.01)discard;
vec3 c=mix(vec3(.75,.07,.005),mix(vec3(1.,.28,.03),vec3(1.,.66,.2),smoothstep(.55,.95,a*(1.1-y))),smoothstep(.1,.6,a));gl_FragColor=vec4(c*a,a*.72);\n`+END})
// What you see from inside a smoke: solid, with slow shading so it doesn't look like a flat sheet.
const veilMat=()=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{light:{value:new T.Color(1,1,1)},time:{value:0},turn:{value:new T.Vector2()}},
 vertexShader:'varying vec2 vUv;void main(){vUv=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`uniform vec3 light;uniform float time;uniform vec2 turn;varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vUv*vec2(1.7,1.)+turn;float w=n(p*1.3+time*.11)*.6+n(p*2.7-time*.16)*.4;gl_FragColor=vec4(vec3(.46,.49,.51)*(.72+w*.2)*light,1.);\n`+END})
export class Haze{
 constructor(scene,puff,glow){Object.assign(this,{scene,puff,glow,clouds:new Map(),fires:new Map(),spare:[],embers:[],now:0})}
 reset(){for(const m of [this.clouds,this.fires])for(const o of m.values())this.retire(o,m);}
 retire(o,from){o.mesh.removeFromParent();if(from===this.clouds)this.spare.push(o.mesh);else this.embers.push(o.mesh);from.delete(o.n)}
 // Bullets and explosions open the smoke, just as they do on the server.
 cut(o,e){for(const c of this.clouds.values())c.cloud.cut(o,e,this.now)}
 blow(at){for(const c of this.clouds.values())c.cloud.blow({x:at.x,y:at.y+.4,z:at.z},this.now)}
 // Whether a point, such as your eye, is in thick smoke.
 inside(p){for(const c of this.clouds.values())if(c.cloud.inside(p,this.now))return true;return false}
 // Covers the world, but is drawn before your hands and weapon.
 veil(renderer,cam,clock,light,yaw,pitch){
  if(!this.sheet){this.sheet=new T.Mesh(new T.PlaneGeometry(2,2),veilMat());this.sheet.frustumCulled=false}
  const u=this.sheet.material.uniforms;u.light.value.setRGB(...light);u.time.value=clock;u.turn.value.set(-yaw*1.6,pitch*1.6);renderer.render(this.sheet,cam)
 }
 draw(r,map,cam,clock,light){
  this.now=clock;const at=cam.position,ax=-cam.matrixWorld.elements[8],ay=-cam.matrixWorld.elements[9],az=-cam.matrixWorld.elements[10]
  for(const s of r.smokes||[]){
   let o=this.clouds.get(s.n)
   if(!o){
    const mesh=this.spare.pop()||new T.Mesh(squares(MOST,[['spot',4],['look',3]]),this.smoke??=smokeMat(this.puff));mesh.frustumCulled=false;mesh.renderOrder=2;this.scene.add(mesh)
    const cloud=new Cloud(map,s);o={n:s.n,cloud,mesh,seed:cloud.cells.map(()=>[rand()*6.28,rand(),1.9+rand()*.75])};this.clouds.set(s.n,o)
   }
   const age=Math.max(0,18-(s.end-r.t)),left=s.end-r.t,{cells}=o.cloud,n=cells.length,g=o.mesh.geometry,spot=g.attributes.spot.array,look=g.attributes.look.array,list=o.list??=[];list.length=0
   const inside=o.cloud.inside(at,clock);this.smoke.uniforms.light.value.setRGB(...light)
   for(let i=0;i<n;i++){
    const c=cells[i],born=i/n*.9;let a=Math.min(1,Math.max(0,(age-born)*3))*Math.min(1,left/1.6)*o.cloud.full(c,clock);c.a=a;if(a<.02)continue
    const deep=(c.x-at.x)*ax+(c.y-at.y)*ay+(c.z-at.z)*az;if(deep>-1.2)list.push([deep,i])
   }
   list.sort((a,b)=>b[0]-a[0]);let k=0
   // Only the outside is drawn. The middle can't be seen, unless a hole opens it.
   const full=(i,j,k)=>{const q=i<0||k<0||j<0||i>22||k>22||j>4?-1:o.cloud.at[o.cloud.index(i,j,k)];return j<0||q>=0&&cells[q].a>.95}
   if(!inside)for(const [,i] of list){
    const c=cells[i],[turn,shade,size]=o.seed[i];if(c.a>.95&&full(c.i+1,c.j,c.k)&&full(c.i-1,c.j,c.k)&&full(c.i,c.j+1,c.k)&&full(c.i,c.j-1,c.k)&&full(c.i,c.j,c.k+1)&&full(c.i,c.j,c.k-1))continue
    const drift=clock*.35+i;spot[k*4]=c.x+Math.sin(drift)*.09;spot[k*4+1]=c.y+Math.sin(drift*.7)*.06;spot[k*4+2]=c.z+Math.cos(drift*.9)*.09;spot[k*4+3]=size*(.45+.55*c.a)
    look[k*3]=turn+clock*(shade-.5)*.16;look[k*3+1]=c.a;look[k*3+2]=.74+c.y*.085+shade*.1;k++
   }
   g.instanceCount=k;g.attributes.spot.needsUpdate=g.attributes.look.needsUpdate=true
  }
  for(const o of [...this.clouds.values()])if(!r.smokes?.some(s=>s.n===o.n))this.retire(o,this.clouds)
  if(this.flame)this.flame.uniforms.time.value=clock
  for(const f of r.fires||[]){
   let o=this.fires.get(f.n)
   if(!o){
    const mesh=this.embers.pop()||new T.Mesh(squares(100,[['spot',4],['look',2]]),this.flame??=fireMat());mesh.frustumCulled=false;mesh.renderOrder=3;this.scene.add(mesh)
    if(!mesh.children.length){const l=new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:this.glow,color:0xff7a22,transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-20}));mesh.add(l)}
    const cells=flames(map,f,f.kind);o={n:f.n,mesh,cells,seed:cells.flatMap(c=>[0,1].map(j=>[c,rand(),(rand()-.5)*.6,(rand()-.5)*.6,.75+rand()*.6]))};this.fires.set(f.n,o);mesh.children[0].position.set(f.x,f.y+.03,f.z)
   }
   const age=r.t-f.start,left=f.end-r.t,g=o.mesh.geometry,spot=g.attributes.spot.array,look=g.attributes.look.array;let k=0
   for(const [c,seed,x,z,size] of o.seed){
    const a=Math.min(1,Math.max(0,(age-c.d/3.6)*4))*Math.min(1,left*1.4);if(a<.02||k>=100)continue
    spot.set([c.x+x,c.y-.04,c.z+z,size*(.5+.5*a)*(1.1-c.d*.06)],k*4);look.set([seed,a],k*2);k++
   }
   g.instanceCount=k;g.attributes.spot.needsUpdate=g.attributes.look.needsUpdate=true
   const l=o.mesh.children[0],w=Math.min(1,age*1.4)*Math.min(1,left*1.4);l.scale.setScalar(9.5*w+.01);l.material.opacity=(.42+.07*Math.sin(clock*23)+.05*Math.sin(clock*37))*w
  }
  for(const o of [...this.fires.values()])if(!r.fires?.some(f=>f.n===o.n))this.retire(o,this.fires)
 }
}
