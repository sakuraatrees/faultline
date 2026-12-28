// Cutscene-only rendering. The depth buffer drives focus, a quarter-sized
// highlight buffer supplies the soft spill of the laser and atmospheric glare.
import {T} from './kit.mjs'
const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}'
const bright=`varying vec2 v;uniform sampler2D image;uniform vec2 pixel;
 void main(){
  vec3 c=vec3(0.);
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec3 a=texture2D(image,v+vec2(float(i),float(j))*pixel*1.45).rgb;
   c+=a*smoothstep(.5,1.,max(max(a.r,a.g),a.b));
  }
  gl_FragColor=vec4(c/9.,1.);
 }`
const grade=`varying vec2 v;
uniform sampler2D image,depth,glow;
uniform float time,focus,aperture,heat,shock,nearPlane,farPlane;
uniform vec2 pixel;
void main(){
 vec2 xy=v-.5;
 float g=fract(52.982*fract(dot(gl_FragCoord.xy+time*32.,vec2(.06711056,.00583715))));
 vec2 uv=v;
 float r=length(xy*vec2(1.77,1.));
 float wave=shock>0.?exp(-pow(abs(r-shock*1.8)*20.,2.))*(1.-shock):0.;
 uv-=xy*wave*.063;
 vec3 flare=texture2D(glow,uv).rgb;
 float hot=heat*clamp(flare.r-flare.b,0.,1.);
 uv.x+=hot*.003*sin(uv.y*148.+time*43.+sin(uv.x*56.+time*17.)*4.);
 float z=texture2D(depth,uv).x;
 float d=nearPlane*farPlane/(farPlane-z*(farPlane-nearPlane));
 float radius=min(10.,abs(1.-focus/d)*aperture);
 vec2 a=vec2(cos(6.28*g),sin(6.28*g));
 vec3 col=texture2D(image,uv).rgb,halo=vec3(0.);
 for(int i=0;i<12;i++){
  a=mat2(-.73737,.67549,-.67549,-.73737)*a;
  float k=(float(i)+.5)/12.;
  vec2 offset=a*pixel;
  if(radius>.35)col+=texture2D(image,uv+offset*sqrt(k)*radius).rgb;
  halo+=texture2D(glow,uv+offset*(4.+k*k*48.)).rgb;
 }
 if(radius>.35)col/=13.;
 col+=.026*halo+.07*flare;
 if(heat>0.){
  for(int i=1;i<=8;i++){
   vec2 stepX=vec2(.0017*float(i*i),0.);
   col+=heat*.028*(texture2D(glow,uv+stepX).rgb+texture2D(glow,uv-stepX).rgb);
  }
 }
 col=pow(max(col,vec3(0.)),vec3(.4545));
 float l=dot(col,vec3(.23,.7,.07));
 col=mix(vec3(l),col,1.11);
 col=(col-.32)*1.11+.31+mix(vec3(-.01,.008,.035),vec3(.036,.008,-.021),smoothstep(.13,.81,l));
 col*=1.046-.34*r*r;
 gl_FragColor=vec4(col+.018*(g-.5)+wave*.21,1.);
}`
export class Lens{
 constructor(){
  this.target=new T.WebGLRenderTarget(1,1,{colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1)})
  this.light=new T.WebGLRenderTarget(1,1,{depthBuffer:false})
  const u=this.u={image:{value:this.target.texture},depth:{value:this.target.depthTexture},glow:{value:this.light.texture},pixel:{value:new T.Vector2()}}
  for(const k of ['time','focus','aperture','heat','shock','nearPlane','farPlane'])u[k]={value:0}
  const geo=new T.PlaneGeometry(2,2)
  const pass=fragmentShader=>{
   const m=new T.Mesh(geo,new T.ShaderMaterial({depthWrite:false,depthTest:false,uniforms:u,vertexShader,fragmentShader}))
   m.frustumCulled=false;return m
  }
  this.threshold=pass(bright);this.finish=pass(grade)
 }
 draw({renderer,scene,cam,set_},t,focus,aperture,heat,shock){
  const {width,height}=renderer.domElement,scale=Math.min(1,(set_?.detail==='low'?960:1920)/width)
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale))
  this.target.setSize(w,h);this.light.setSize(Math.ceil(w/4),Math.ceil(h/4))
  const u=this.u
  u.pixel.value.set(1/w,1/h);u.time.value=t;u.focus.value=focus;u.aperture.value=aperture*w/1600
  u.heat.value=heat;u.shock.value=shock;u.nearPlane.value=cam.near;u.farPlane.value=cam.far
  const old=renderer.getRenderTarget()
  try{
   renderer.setRenderTarget(this.target);renderer.clear();renderer.render(scene,cam)
   renderer.setRenderTarget(this.light);renderer.render(this.threshold,cam)
  }finally{renderer.setRenderTarget(old)}
  renderer.render(this.finish,cam)
 }
 dispose(){
  this.threshold.geometry.dispose();this.threshold.material.dispose();this.finish.material.dispose()
  this.target.dispose();this.light.dispose()
 }
}

// A planet lit from one side, with separate layers of cloud, rock, ocean and air.
export function planet(){
 const m=new T.Mesh(new T.SphereGeometry(39,96,64),new T.ShaderMaterial({
  vertexShader:`varying vec3 local,N,eye;
   void main(){
    local=normal;N=mat3(modelMatrix)*normal;eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec3 local,N,eye;
   float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
   float noise(vec3 x){
    vec3 i=floor(x),u=fract(x);u=u*u*(3.-2.*u);
    vec3 a=vec3(1,0,0),b=a.yxz,c=a.yzx;
    return mix(mix(mix(hash(i),hash(i+a),u.x),mix(hash(i+b),hash(i+a+b),u.x),u.y),
     mix(mix(hash(i+c),hash(i+c+a),u.x),mix(hash(i+c+b),hash(i+1.),u.x),u.y),u.z);
   }
   float fbm(vec3 p){
    float v=0.,a=.5;
    for(int i=0;i<7;i++){v+=a*noise(p);p=p.yzx*2.09+17.;a*=.51;}
    return v;
   }
   void main(){
    vec3 n=normalize(N),p=normalize(local),sun=normalize(vec3(.8,.48,-.18)),view=normalize(eye);
    float h=fbm(p*3.4+9.),land=smoothstep(.483,.5,h),light=dot(n,sun);
    float dust=fbm(p*32.);
    float clouds=smoothstep(.46,.72,fbm(p*8.+dust*.8+h*4.));
    vec3 surface=mix(vec3(.008,.087,.29),mix(vec3(.06,.18,.12),vec3(.43,.35,.22),dust),land);
    surface=mix(surface,vec3(.85,.94,1.),max(clouds,smoothstep(.76,.92,abs(p.y)+.1*h)));
    float rim=1.-max(0.,dot(n,view));
    vec3 col=surface*(.035+1.6*max(0.,light))+vec3(.009,.014,.048);
    col+=vec3(.022,.24,.79)*pow(rim,2.4)*smoothstep(-.6,.1,light);
    col+=vec3(.48,.79,1.)*pow(rim,10.)*(.25+smoothstep(-.2,.25,light));
    col+=vec3(1.,.46,.085)*smoothstep(.72,.8,noise(p*320.))*land*step(h,.54)*(1.-smoothstep(-.2,.1,light))*.37;
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 }))
 m.position.set(-49,4,-103);return m
}
