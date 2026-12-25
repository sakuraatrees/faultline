// The charge going off, drawn in the match itself: fireball, rolling smoke, dust racing along the ground, sparks and rubble.
// All of it is one draw call that the graphics card moves by itself, plus a thin shock wave.
import {T,rand} from './kit.mjs'
import {ground} from './sky.mjs'
// How many of each: fire, smoke, dust, sparks, rubble.
const MANY=[64,76,64,130,54],LAST=7.4
function cloud(){
 const n=MANY.reduce((a,b)=>a+b),seed=new Float32Array(n*4),kind=new Float32Array(n*2),list=MANY.flatMap((m,k)=>Array(m).fill(k))
 // Shuffled, so a lower detail setting can draw fewer of every kind.
 for(let i=n-1;i>0;i--){const j=rand()*(i+1)|0;[list[i],list[j]]=[list[j],list[i]]}
 list.forEach((k,i)=>{for(let j=0;j<4;j++)seed[i*4+j]=rand();kind[i*2]=k;kind[i*2+1]=rand()})
 const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array([-.5,-.5,0,.5,-.5,0,.5,.5,0,-.5,.5,0]),3));g.setIndex([0,1,2,0,2,3])
 g.setAttribute('seed',new T.InstancedBufferAttribute(seed,4));g.setAttribute('kind',new T.InstancedBufferAttribute(kind,2));g.instanceCount=n;g.userData.all=n;return g
}
const flying=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,premultipliedAlpha:true,uniforms:{time:{value:0},at:{value:new T.Vector3()},light:{value:new T.Color(1,1,1)}},
 vertexShader:`attribute vec4 seed;attribute vec2 kind;uniform float time;uniform vec3 at;varying vec2 vUv;varying vec4 vLook;varying vec3 vMore;
// Where a spark or a piece of rubble is after t seconds.
vec3 arc(float t,vec3 way,float speed,float drag,float down){vec3 p=way*speed*(1.-exp(-drag*t))/drag-vec3(0.,down*t*t,0.);p.y=max(p.y+.4,.04);return p;}
void main(){
 float k=kind.x,r=kind.y,turn=seed.x*6.2832,wait=0.,life=1.,size=1.,heat=0.,show=1.,spin=(seed.w-.5)*1.4;vec3 p=vec3(0.),back=vec3(0.),way=vec3(cos(turn),0.,sin(turn));
 if(k<.5){wait=r*.07;life=.55+seed.y*.75;}
 else if(k<1.5){wait=.04+r*.5;life=4.+seed.y*2.8;}
 else if(k<2.5){wait=r*.1;life=1.7+seed.y*1.5;}
 else if(k<3.5)life=.7+seed.y*1.5;
 else life=1.5+seed.y*1.3;
 float t=time-wait,u=t/life;
 if(u<0.||u>=1.){gl_Position=vec4(2.,2.,2.,1.);return;}
 if(k<.5){
  // The fireball bursts out, then rises as it cools.
  float out1=1.-exp(-7.*t);p=(way*(.35+seed.z)*4.4+vec3(0.,seed.w*5.2,0.))*out1+vec3(0.,.5+2.4*t*t,0.);size=2.3+4.2*out1+1.5*u;heat=pow(1.-u,1.3)*1.25;show=1.-smoothstep(.55,1.,u);
 }else if(k<1.5){
  // Smoke climbs into a column that leans and spreads at the top.
  float up=1.-exp(-.75*t),tall=seed.z*13.;p=way*(1.1+r*2.6)*(1.-exp(-3.*t))*(.75+seed.z*seed.z*1.5)+vec3(.55,0.,.3)*t*seed.z+vec3(0.,.6+tall*up,0.);size=2.4+5.2*(1.-exp(-1.1*t))+t*.35;heat=.95*exp(-2.6*t)*(1.-.5*seed.z);show=smoothstep(0.,.05,u)*(1.-smoothstep(.45,1.,u))*.92;
 }else if(k<2.5){
  // Dust is thrown out low along the ground.
  float out1=1.-exp(-2.5*t);p=way*(1.5+(10.+13.*seed.z)*out1)+vec3(0.,.35+seed.w*1.1+t*.5,0.);size=1.6+3.4*out1+t*.5;show=.5*(1.-smoothstep(.15,1.,u));heat=.35*exp(-9.*t);
 }else{
  // Sparks and rubble fall in an arc and stop on the ground.
  float hot=step(k,3.5),speed=mix(5.+9.*seed.z,8.+17.*seed.z,hot),drag=mix(.5,1.1,hot);way=way*sqrt(1.-seed.w*seed.w*.8)+vec3(0.,.25+seed.w*1.1,0.);p=arc(t,way,speed,drag,mix(8.,5.,hot));back=arc(max(0.,t-.045),way,speed,drag,mix(8.,5.,hot));size=mix(.07+.2*r,.07+.08*r,hot);heat=hot*(1.-u*u);show=1.-smoothstep(.75,1.,u);spin=mix(9.*r,0.,hot);
 }
 float c=cos(turn+spin*t),s=sin(turn+spin*t);vUv=position.xy+.5;
 vec4 v=viewMatrix*vec4(at+p,1.);
 // Big puffs fade right in front of your eyes, so they never fill the screen.
 if(k<2.5)show*=smoothstep(.8,4.5,-v.z);
 vec2 off=mat2(c,s,-s,c)*position.xy*size;
 // Sparks are drawn as streaks along the way they fly.
 if(k>2.5&&k<3.5){vec2 d=v.xy-(viewMatrix*vec4(at+back,1.)).xy;float l=length(d);d=l>.001?d/l:vec2(0.,1.);off=vec2(-d.y,d.x)*position.x*size-d*(.5-position.y)*(l+size);}
 v.xy+=off;vMore=vec3(k,p.y+at.y+off.x*viewMatrix[1][0]+off.y*viewMatrix[1][1],0.);vLook=vec4(heat,show,u,seed.y);gl_Position=projectionMatrix*v;
}`,
 fragmentShader:`uniform float time;uniform vec3 light;varying vec2 vUv;varying vec4 vLook;varying vec3 vMore;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float billow(vec2 p){return n1(p)*.52+n1(p*2.1+3.7)*.28+n1(p*4.3+9.1)*.2;}
vec3 burn(float h){return mix(mix(vec3(.22,.012,.002),vec3(.95,.2,.02),smoothstep(.08,.4,h)),mix(vec3(1.,.5,.1),vec3(1.,.88,.6),smoothstep(.85,1.3,h)),smoothstep(.36,.85,h));}
void main(){
 float k=vMore.x;vec2 q=vUv*2.-1.;
 if(k>3.5){
  // Broken lumps, lit from above.
  if(length(q)>.5+.5*n1(vec2(atan(q.y,q.x)*1.6+vLook.w*40.,vLook.w*9.)))discard;gl_FragColor=vec4(vec3(.13,.12,.11)*(.55+.55*q.y+.5*n1(q*3.+vLook.w*20.))*light,1.)*vLook.y;}
 else if(k>2.5){float g=max(0.,1.-abs(q.x))*max(0.,1.-q.y*q.y);gl_FragColor=vec4(burn(vLook.x*.9+.2)*g*g*4.5*vLook.y,0.);}
 else{
  // Each puff is a ball of churning noise, lit from above, with its edge eaten away as it ages.
  float r2=dot(q,q);if(r2>1.)discard;
  vec2 p=q*1.35+vLook.w*37.+vec2(0.,-time*.22);float w=billow(p+billow(p*1.7+5.)*.9),ball=1.-r2;
  float a=smoothstep(.16+.22*vLook.z,.62+.22*vLook.z,ball*.72+w*.62-.22)*vLook.y*smoothstep(0.,1.1,vMore.y);if(a<.006)discard;
  float h=vLook.x*(.12+1.5*w*w+.25*ball),hot=smoothstep(.1,.5,h),lit=.5+.38*q.y*(1.-.5*r2)+.75*(w-.5);
  vec3 soot=(k>1.5?vec3(.36,.32,.27):mix(vec3(.075,.07,.068),vec3(.21,.2,.19),vLook.w*.45+vLook.z*.55))*max(.12,lit)*1.25*light;
  gl_FragColor=vec4(mix(soot*a,burn(h)*a*1.12,hot),a*mix(1.,.72,hot));
 }
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`})
export class Blast{
 constructor(scene){
  this.scene=scene;this.age=99;this.root=new T.Group();this.root.visible=false;scene.add(this.root)
  this.bits=new T.Mesh(cloud(),flying());this.bits.frustumCulled=false;this.bits.renderOrder=3
  // The shock wave: a thin bubble of squeezed air, only visible at its rim.
  this.wave=new T.Mesh(new T.SphereGeometry(1,40,20),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{show:{value:0}},
   vertexShader:'varying float vRim;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vRim=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}',
   fragmentShader:'uniform float show;varying float vRim;void main(){gl_FragColor=vec4(vec3(1.,.93,.82)*pow(vRim,5.)*show,1.);}'}));this.wave.frustumCulled=false;this.wave.renderOrder=4
  this.root.add(this.bits,this.wave)
  // Scorched ground, which stays for the rest of the round.
  this.soot=new T.Mesh(new T.PlaneGeometry(9,9),new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-30,
   vertexShader:'varying vec2 vUv;void main(){vUv=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec2 vUv;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){float r=length(vUv),a=atan(vUv.y,vUv.x);vec2 d=vec2(cos(a),sin(a));float ray=n(d*5.+3.)*.6+n(d*13.+8.)*.4,w=n(vUv*7.)*.6+n(vUv*17.)*.4;gl_FragColor=vec4(vec3(.018,.016,.015),smoothstep(1.,.12,r/(.42+.58*ray)+(w-.5)*.35)*.86*smoothstep(1.,.85,r));}`}))
  this.soot.rotation.x=-Math.PI/2;this.soot.frustumCulled=false;this.soot.visible=false;scene.add(this.soot)
 }
 start(at){this.soot.position.copy(at).setY(at.y-.18);this.soot.visible=true;this.age=0;this.bits.material.uniforms.at.value.copy(at);this.wave.position.copy(at);ground.blaze.value.set(at.x,at.y+2.4,at.z,0)}
 stop(){this.soot.visible=false;this.rest()}
 rest(){this.age=99;this.root.visible=false;ground.blaze.value.w=0}
 tick(dt,light,share=1){
  // Drawn once, unseen, on the first frame of the first map. The graphics card has then built everything long before it is needed.
  if(!this.warm){this.warm=this.root.visible=this.soot.visible=true;this.bits.material.uniforms.time.value=99;this.soot.position.y=-9;return}
  if(this.age>=LAST){if(this.root.visible){this.rest();if(this.soot.position.y<-8)this.soot.visible=false}return}
  const t=this.age,u=this.bits.material.uniforms;this.root.visible=true;u.time.value=t;u.light.value.setRGB(...light);this.bits.geometry.instanceCount=this.bits.geometry.userData.all*(.4+.6*share)|0
  this.wave.scale.setScalar(1.5+62*t);this.wave.material.uniforms.show.value=t<.5?.55*(1-t/.5)**2:0
  // Firelight on the walls: a hard flash, then a flickering glow that dies down.
  ground.blaze.value.w=t>3?0:22*Math.exp(-11*t)+11*Math.exp(-1.9*t)*(.85+.15*Math.sin(t*31)*Math.sin(t*17+1))*(1-t/3)
  this.age+=dt
 }
}
