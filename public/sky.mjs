// Time of day and weather: one sky dome, the light, rain and snow, lightning, and wet or snowy ground.
import {T,V,clamp} from './kit.mjs'
import {MAPS} from './maps.mjs'
const hex=n=>new T.Color(n)
// Light and colour for each time of day. at is where the light comes from, disc where the sun or moon is seen.
const TIME={
 day:{low:0xffeed6,high:0x82bcdc,deep:0x4a82b5,glow:0xffd9a4,cloud:0xffffff,sky:0xddeeff,ground:0xe4d3bd,fill:2.03,sun:0xffddaa,power:2.88,at:[-27,36,-18],disc:[-.63,.8,-.41],stars:0,fog:0xbdd0dc,peak:[1,1,1],smoke:[1,1,1],hand:1},
 dawn:{low:0xffc79a,high:0x9fb2d6,deep:0x5672a8,glow:0xffb37a,cloud:0xffd9c4,sky:0xe6d8e2,ground:0xb59c8b,fill:1.95,sun:0xffc394,power:2.5,at:[30,33,-14],disc:[.86,.26,-.42],stars:0,fog:0xdcc3b4,peak:[1,.82,.76],smoke:[.98,.9,.86],hand:.95},
 dusk:{low:0xff9458,high:0x6a5a96,deep:0x2c2f63,glow:0xff8a4c,cloud:0xc97a78,sky:0xd9b9c8,ground:0x97776c,fill:1.98,sun:0xffa468,power:2.35,at:[-32,31,14],disc:[-.9,.2,.38],stars:.35,fog:0xb98d88,peak:[.92,.62,.58],smoke:[.86,.72,.72],hand:.88},
 night:{low:0x2b3d5f,high:0x0d1530,deep:0x060a1a,glow:0xcfdcff,cloud:0x27324c,sky:0xa3b8ea,ground:0x59617a,fill:2.1,sun:0xb9caff,power:1.45,at:[22,36,20],disc:[.5,.55,-.67],stars:1,fog:0x263350,peak:[.3,.36,.54],smoke:[.36,.42,.56],hand:.74}
}
// cover is cloud amount, over a closed ceiling, dim the direct light left, thick the fog.
const SKY={
 clear:{cover:.55,over:0,dim:1,fill:1,thick:1,wind:.25},
 cloudy:{cover:1,over:.75,dim:.45,fill:1.04,thick:1.15,wind:.5},
 rain:{cover:1,over:1,dim:.35,fill:1.04,thick:1.5,wind:.6,wet:1,fall:1500},
 storm:{cover:1,over:1,dim:.3,fill:.98,thick:1.6,wind:1,wet:1,fall:2200,bolts:true},
 snow:{cover:1,over:.9,dim:.5,fill:1.06,thick:1.7,wind:.3,snow:1,fall:1500},
 fog:{cover:1,over:1,dim:.4,fill:1,thick:2.6,wind:.1}
}
// Shared by every material on a map: rain darkens and shines it, snow settles on top, and burst breaks it up.
export const ground={wet:{value:0},snow:{value:0},laid:{value:0},burst:{value:0},shine:{value:hex(0x8fa3b8)},shade:{value:null},bounce:{value:null},strength:{value:1},blaze:{value:new T.Vector4()}}
// How closed in each spot on a map is, seen from above: red is how much stands near it, green how tall that is.
// Made from the collision boxes, so every map gets soft corners without extra lights.
const shades={}
// Frees the pictures and shapes made for a map that is no longer needed.
export function scrap(st){
 shades[st.id]?.dispose();delete shades[st.id];st.bounce?.dispose();st.root.removeFromParent()
 // Anything still shared with another map is simply sent to the graphics card again when it is next drawn.
 st.root.traverse(o=>{for(const m of [o.material].flat())if(m){if(m.map?.isCanvasTexture)m.map.dispose();m.dispose()}o.geometry?.dispose()});st.root.userData.lit?.sun.shadow.map?.dispose()
}
function shadeOf(id){
 if(shades[id])return shades[id]
 const n=256,at=v=>(v+32)/64*n,a=new Float32Array(n*n),b=new Float32Array(n*n)
 for(const q of MAPS[id].boxes)if(q.h>.5)for(let j=Math.max(0,Math.round(at(q.t)));j<Math.min(n,at(q.b));j++)for(let i=Math.max(0,Math.round(at(q.l)));i<Math.min(n,at(q.r));i++){a[j*n+i]=1;b[j*n+i]=Math.max(b[j*n+i],Math.min(1,q.h/10))}
 const blur=(s,r)=>{for(const [d,e] of [[1,n],[n,1]]){const c=s.slice();for(let j=0;j<n;j++)for(let i=0;i<n;i++){let t=0;for(let k=-r;k<=r;k++)t+=c[j*e+clamp(i+k,0,n-1)*d];s[j*e+i*d]=t/(2*r+1)}}}
 const edge=a.slice()
 blur(edge,1)
 for(const s of [a,b]){blur(s,4);blur(s,3)}
 const d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){d[i*4]=a[i]*255;d[i*4+1]=b[i]*255;d[i*4+2]=edge[i]*255;d[i*4+3]=255}
 const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;return shades[id]=t
}
// Soft coloured light on nearby surfaces. Bake once per stage, in the same
// horizontal coordinates as shadeOf. No new shadow passes or live lights.
function bounceOf(st){
 if(st.bounce)return st.bounce
 const n=256,d=new Uint8Array(n*n*4)
 for(const [x,z,c,r,k] of st.root.userData.spill||[]){
  const u=(x+32)*4-.5,v=(z+32)*4-.5,R=r*4
  for(let j=Math.max(0,Math.ceil(v-R));j<=Math.min(n-1,v+R);j++)for(let i=Math.max(0,Math.ceil(u-R));i<=Math.min(n-1,u+R);i++){
   const f=Math.max(0,1-((i-u)**2+(j-v)**2)/(R*R))**3*k*170,a=(j*n+i)*4
   d[a]=Math.min(255,d[a]+c.r*f);d[a+1]=Math.min(255,d[a+1]+c.g*f);d[a+2]=Math.min(255,d[a+2]+c.b*f)
  }
 }
 const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true
 return st.bounce=t
}
// Some materials are shared between maps, so each is patched only once.
const done=new WeakSet()
export function weathered(root){
 root.traverse(o=>{const m=o.material;if(!m||done.has(m)||!(m.isMeshLambertMaterial||m.isMeshPhongMaterial||m.isMeshBasicMaterial))return;done.add(m)
  const before=m.onBeforeCompile,plain=before===T.Material.prototype.onBeforeCompile,lit=!m.isMeshBasicMaterial
  m.onBeforeCompile=(s,r)=>{
   if(!plain)before.call(m,s,r)
   Object.assign(s.uniforms,{wet:ground.wet,snow:ground.snow,laid:ground.laid,burst:ground.burst,shine:ground.shine,shade:ground.shade,bounce:ground.bounce,strength:ground.strength,blaze:ground.blaze})
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 cell;uniform float burst;varying vec3 vSpot;vec3 toss(vec3 p){return fract(sin(vec3(dot(p,vec3(12.1,31.7,7.3)),dot(p,vec3(26.9,18.3,41.1)),dot(p,vec3(5.7,61.3,17.9))))*4375.85)*2.-1.;}')
    .replace('#include <begin_vertex>',`#include <begin_vertex>
    if(burst>0.&&dot(cell,cell)>0.){
     vec3 h=toss(cell),k=normalize(h+.001),w=transformed-cell;float a=burst*(.05+.07*abs(h.y)),c=cos(a),n=sin(a);
     w=w*c+cross(k,w)*n+k*dot(k,w)*(1.-c);
     transformed=cell+w+(normalize(cell-vec3(0.,-26.,0.))*(1.+.8*h.x)+h*.35)*burst;
    }
    vSpot=(modelMatrix*vec4(transformed,1.)).xyz;`)
   if(lit)s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform float wet,snow,laid,strength;uniform vec3 shine;uniform vec4 blaze;uniform sampler2D shade,bounce;varying vec3 vSpot;\nfloat grit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 h=fract(sin(vec4(dot(i,vec2(12.7,31.1)),dot(i+vec2(1,0),vec2(12.7,31.1)),dot(i+vec2(0,1),vec2(12.7,31.1)),dot(i+1.,vec2(12.7,31.1))))*4375.5);return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}\n// The same noise with its slope, so snow gets its bumps from one look-up per size. x is the height, yz the slope.\nvec3 mound(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.),d=30.*f*f*(f*(f-2.)+1.);vec4 h=fract(sin(vec4(dot(i,vec2(12.7,31.1)),dot(i+vec2(1,0),vec2(12.7,31.1)),dot(i+vec2(0,1),vec2(12.7,31.1)),dot(i+1.,vec2(12.7,31.1))))*4375.5);float a=h.y-h.x,b=h.z-h.x,c=h.x-h.y-h.z+h.w;return vec3(h.x+a*u.x+b*u.y+c*u.x*u.y,d*vec2(a+c*u.y,b+c*u.x));}\n// Boot prints: trails that wander across the ground, left and right foot in turn. p.y runs along the trail.\nvec3 trail(vec2 p,float seed){\n float lane=floor(p.x/5.),h=fract(sin(lane*31.7+seed)*4375.5),part=fract(sin(lane*17.3+floor((p.y+h*9.)/11.)*7.7+seed)*4375.5);if(part<.2)return vec3(0.);\n float turn=p.y*.31+h*40.,mid=(lane+.3+.4*h)*5.+sin(turn)*.9,step1=floor(p.y/.37),foot=mod(step1,2.)*2.-1.,j=fract(sin(step1*12.9+lane*3.1+seed)*4375.5)-.5;\n vec2 d=vec2(p.x-mid-foot*.12-j*.05,(fract(p.y/.37)-.5)*.37-j*.04);d.x-=d.y*.28*cos(turn);\n vec2 e=d/vec2(.062-.014*smoothstep(-.02,.06,-d.y),.142);float r=length(e);if(r>1.4)return vec3(0.);\n float wall=smoothstep(.55,.85,r)*(1.-smoothstep(1.,1.25,r));\n return vec3(.25*smoothstep(.9,1.1,r)*(1.-smoothstep(1.1,1.4,r))-(1.-smoothstep(.6,1.05,r)),wall*normalize(e+.0001));\n}')
    .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    float up=dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz);
    vec3 facing=normalize((vec4(normal,0.)*viewMatrix).xyz);
    vec2 floorUV=(vSpot.xz+32.)/64.;
    vec3 near=texture2D(shade,floorUV+facing.xz*.01172).rgb;
    float inside=step(abs(vSpot.x),31.)*step(abs(vSpot.z),31.),tall=near.g/max(near.r,.02)*10.;
    float closed=near.r*clamp((tall-vSpot.y)/2.2,0.,1.)*inside*(1.-.55*smoothstep(.5,3.5,vSpot.y));
    // Broad stains, and streaks that run down walls and gather at the foot.
    vec2 flat2=abs(facing.y)>.6?vSpot.xz:vec2(abs(facing.x)>.6?vSpot.z:vSpot.x,vSpot.y*.22);
    float stain=grit(flat2*.8)*.6+grit(flat2*3.1+7.)*.4,foot=(1.-smoothstep(0.,.9,vSpot.y))*(1.-step(.6,abs(facing.y)));
    diffuseColor.rgb*=(.84+.3*stain)*(1.-.2*foot*(.5+stain));
    diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.46,.54),clamp(closed*1.25,0.,1.));
    // A narrow contact band is strongest where stone or timber meets the ground.
    float contact=near.b*inside*(1.-smoothstep(.03,.53,vSpot.y));
    diffuseColor.rgb*=1.-.36*contact;
    float film=wet*smoothstep(.52,.93,up)*smoothstep(.21,.76,stain);
    diffuseColor.rgb*=1.-wet*.115-film*.27;
    float frost=0.;
    #ifndef BARE
    // Lying snow. It rests on whatever faces up, banks against walls, and is thin where people walk.
    if(snow>0.){
     float flat3=dot(nonPerturbedNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz),px=max(length(dFdx(vSpot)),length(dFdy(vSpot))),low=1.-smoothstep(.04,.2,abs(vSpot.y));
     vec3 A=mound(vSpot.xz*.42+3.),B=mound(vSpot.xz*1.7+11.),C=mound(vSpot.xz*7.3)*(1.-smoothstep(.03,.11,px)),D=mound(vSpot.xz*31.)*(1.-smoothstep(.008,.026,px));
     float bank=clamp(near.r*1.3+contact,0.,1.)*inside,walked=low*(1.-bank)*smoothstep(.42,.74,A.x*.6+B.x*.4);
     float lying=smoothstep(.5,.72,flat3+(B.x-.5)*.3+(C.x-.5)*.16);
     // Drifts reach a little way up anything that stands on the ground.
     float drift=(1.-smoothstep(-.03,.03,vSpot.y-.075-.17*A.x*B.x-.05*C.x))*step(-.2,flat3)*(1.-step(.6,flat3));
     frost=snow*max(lying*(1.-walked*(.05+.42*(1.-laid)*smoothstep(.56,.74,C.x*.45+B.x*.4+D.x*.15)))*mix(1.,.9,laid*low),drift*.94);
     vec3 P=low>0.&&px<.05?(trail(vSpot.xz,1.)+trail(vSpot.zx,5.).xzy)*low*lying*(1.-smoothstep(.02,.05,px))*(1.-bank):vec3(0.);
     float deep=A.x*.42+B.x*.36+C.x*.14+D.x*.08+P.x*.5;
     vec3 white=mix(vec3(.7,.77,.88),vec3(.97,.98,1.),smoothstep(.05,.6,deep));
     white*=mix(1.,.86,walked*.7)*(1.-.4*clamp(closed,0.,1.));
     diffuseColor.rgb=mix(diffuseColor.rgb,white,frost*.96);
     // Tilt the surface so light rakes over the bumps. A drift on a wall turns to face the sky.
     vec2 slope=A.yz*.13+B.yz*.17+C.yz*.06+D.yz*.05-P.yz*.6;
     vec3 calm=normalize((vec4(nonPerturbedNormal,0.)*viewMatrix).xyz),lean=normalize(mix(calm,vec3(calm.x,0.,calm.z)*.7*smoothstep(.03,.12,vSpot.y)+vec3(0.,1.,0.),drift)-vec3(slope.x,0.,slope.y)*frost);
     normal=normalize(mix(normal,(viewMatrix*vec4(lean,0.)).xyz,frost));
    }
    #endif`)
    .replace('#include <opaque_fragment>',`if(blaze.w>.001){
     // Firelight from the charge going off.
     vec3 away=blaze.xyz-vSpot;outgoingLight+=(diffuseColor.rgb+.02)*vec3(1.,.56,.24)*blaze.w*(.22+.78*max(0.,dot(facing,normalize(away))))/(1.+dot(away,away)*.045);
    }
    #ifndef USE_ALPHATEST
    #ifndef BARE
    if(frost>.3){
     // Single crystals catch the light as you move past them.
     float fine=1.-smoothstep(.004,.014,max(length(dFdx(vSpot)),length(dFdy(vSpot))));
     if(fine>0.){
      vec3 g=floor(vSpot*85.),e=normalize(cameraPosition-vSpot);float k=fract(sin(dot(g,vec3(12.98,78.23,37.71)))*4375.5);
      outgoingLight+=vec3(.9,.95,1.)*step(.985,k)*pow(max(0.,sin(k*900.+dot(e,vec3(37.,23.,31.)))),14.)*fine*frost*(.12+.75*dot(outgoingLight,vec3(.33)));
     }
    }
    #endif
    vec3 pool=texture2D(bounce,floorUV).rgb*inside*strength;
    outgoingLight+=pool*(.042+diffuseColor.rgb*.53)*(1.-smoothstep(1.3,4.6,vSpot.y));
    if(wet>0.){
     vec3 eye=normalize(cameraPosition-vSpot);
     float rim=pow(1.-clamp(dot(eye,facing),0.,1.),3.);
     vec2 offset=eye.xz*(.8+1.4*stain)/64.;
     vec3 glow=texture2D(bounce,floorUV-offset).rgb*inside*strength;
     outgoingLight+=film*(shine*.38*rim+glow*(.06+.46*rim));
    }
    #endif
    #include <opaque_fragment>`)
  }
  m.customProgramCacheKey=()=>'weather'+lit+(plain?'':before.toString());m.needsUpdate=true
 })
}
export class Sky{
 constructor(scene,hand){
  this.scene=scene;this.hand=hand;this.turn=new T.Quaternion();this.flash=0;this.next=9;this.key='';this.wind=.2
  const u=this.u={};for(const k of ['low','high','deep','glow','cloud'])u[k]={value:hex(0xffffff)}
  Object.assign(u,{at:{value:V(0,1,0)},cover:{value:.5},over:{value:0},stars:{value:0},moon:{value:0},flash:{value:0},space:{value:0},time:{value:0}})
  const dome=this.dome=new T.Mesh(new T.SphereGeometry(165,40,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:u,
   vertexShader:'varying vec3 v; void main(){v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`varying vec3 v;uniform vec3 low,high,deep,glow,cloud,at;uniform float cover,over,stars,moon,flash,space,time;
   float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
   float soft(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
   float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*soft(p);p=p*2.03+7.1;a*=.5;}return s;}
   vec3 heaven(vec3 a){
    float h=max(0.,a.y),m=max(0.,dot(a,at));
    vec3 c=mix(mix(low,high,smoothstep(0.,.5,h)),deep,pow(h,1.7));
    vec2 g=a.xz/(h+.35)*120.,q=floor(g);float b=hash(q);c+=stars*step(.9965,b)*smoothstep(.3,.05,length(fract(g)-.5))*(.35+.65*hash(q+7.))*smoothstep(.1,.45,h);
    vec3 sun=glow*(.5*pow(m,10.)+4.5*pow(m,1700.)),night=glow*(.3*pow(m,9.)+.45*pow(m,160.)+1.35*smoothstep(.99885,.9991,m)*(.55+.6*fbm(a.xz*62.)));
    c+=mix(sun,night,moon);
    float n=fbm(a.xz/(h+.24)*1.5+vec2(time*.012,3.)),f=smoothstep(.42,.82,n)*cover*smoothstep(.0,.16,h);
    f=mix(f,smoothstep(-.02,.12,h)*.97,over);
    return mix(c,cloud*mix(1.,.72+.5*n,over)+glow*.35*pow(m,6.)*(1.-over),f)*(1.+min(flash,0.))+max(flash,0.)*vec3(.55,.62,.8)*(.4+.6*n);
   }
   vec3 beyond(vec3 a){
    vec3 b=abs(a);vec2 p=b.y>b.x&&b.y>b.z?a.xz/b.y:b.x>b.z?a.zy/b.x+9.:a.xy/b.z+19.;
    vec2 g=p*70.,i=floor(g);float r=hash(i),d=length(fract(g)-.2-.6*vec2(hash(i+3.),hash(i+9.)));
    vec3 c=vec3(.004,.006,.016)+step(.955,r)*smoothstep(.13,.0,d)*mix(vec3(.7,.8,1.),vec3(1.,.8,.6),hash(i+5.))*(1.+3.*step(.992,r));
    float n=fbm(a.xy*2.2+a.z*1.7+4.),q=fbm(a.yz*3.1+a.x*2.+11.),band=exp(-pow((a.y*.8+a.x*.45-.1)*2.6,2.));
    return c+band*(pow(n,3.)*vec3(.62,.2,.75)+pow(q,3.)*vec3(.1,.42,.75))*.75+band*.02*vec3(.5,.45,.8);
   }
   void main(){
    vec3 a=normalize(v),c=space<1.?heaven(a):vec3(0.);
    if(space>0.)c=mix(c,beyond(a),space);
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`
  }));dome.frustumCulled=false;dome.renderOrder=2;scene.add(dome)
  // Rain and snow share one mesh of small cards that wraps around the camera.
  const g=new T.InstancedBufferGeometry(),n=2200,seeds=new Float32Array(n*3).map(()=>Math.random());g.setAttribute('position',new T.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3))
  const d=this.d={eye:{value:V(0,0,0)},wind:{value:V(0,0,0)},time:{value:0},flake:{value:0},tint:{value:hex(0xffffff)},power:{value:.3},roof:{value:new T.Vector4()}}
  const drops=this.drops=new T.Mesh(g,new T.ShaderMaterial({uniforms:d,transparent:true,depthWrite:false,side:T.DoubleSide,
   vertexShader:`attribute vec3 seed;uniform vec3 eye,wind;uniform float time,flake;uniform vec4 roof;varying vec2 c;varying float k;
   void main(){
    vec3 size=vec3(30.,17.,30.),p=seed*size,r=fract(seed.zxy*vec3(37.,71.,13.));
    float fall=mix(17.+7.*r.x,1.3+.8*r.x,flake);
    p+=vec3(wind.x,-1.,wind.z)*fall*time;p.xz+=flake*vec2(sin(time*(.6+r.y)+r.z*6.3),cos(time*(.5+r.x)+r.y*6.3))*.55;
    p=mod(p-eye+size*.5,size)+eye-size*.5;
    vec3 look=normalize(cameraPosition-p),dir=normalize(vec3(wind.x,-1.,wind.z)),side=normalize(cross(dir,look));
    if(flake>.5){side=normalize(cross(vec3(0.,1.,0.),look));dir=cross(look,side);}
    float s=.018+.02*r.y,far=distance(p,cameraPosition);
    c=position.xy;k=smoothstep(.5,2.,far)*(1.-smoothstep(10.,15.,far));
    if(p.y<.02||abs(p.x)<roof.x&&abs(p.z)<roof.y&&p.y<roof.z-abs(p.x)*roof.w)k=0.;
    p+=side*position.x*mix(.0045+.0006*far,s,flake)+dir*position.y*mix(.32+.2*r.y,s,flake);
    gl_Position=k>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.);
   }`,
   fragmentShader:`uniform vec3 tint;uniform float power,flake;varying vec2 c;varying float k;
   void main(){float a=mix(1.-c.y*c.y,smoothstep(1.,.3,length(c)),flake);gl_FragColor=vec4(tint,a*k*power);
   #include <colorspace_fragment>
   }`}));drops.frustumCulled=false;drops.visible=false;drops.renderOrder=3;scene.add(drops)
 }
 // How much of the rain and snow is drawn.
 density(share=1){this.share=share;this.drops.geometry.instanceCount=Math.round((this.fall||0)*share)}
 // Sets the sky, fog and lights for a map. st is what buildStage returned.
 set(st,air){
  const key=st.id+air.time+air.weather;if(this.key===key)return;this.key=key;this.st=st;this.air=air
  const base=st.base,own=air.time===base,t={...TIME[air.time],...(own?{...st.light,...st.dome}:{})},w=SKY[air.weather],u=this.u,{hemi,sun}=st.root.userData.lit
  // Dark maps were built with stronger fill. Other times there keep part of that.
  const lift=own?1:Math.sqrt((st.light.fill??TIME[base].fill)/TIME[base].fill)
  for(const k of ['low','high','deep','glow','cloud'])u[k].value.set(t[k]??t.high)
  const gray=V(.33,.4,.27),dull=(c,k)=>{const l=c.r*gray.x+c.g*gray.y+c.b*gray.z;return c.lerp(new T.Color(l,l*1.02,l*1.08),k)}
  const fog=hex(own?st.fog[0]:t.fog);if(w.over)for(const c of [fog,u.low.value,u.high.value])dull(c,.55*w.over)
  // A closed ceiling takes its colour from the horizon, so land and sky meet.
  if(w.over){u.cloud.value.copy(fog).multiplyScalar(air.weather==='storm'?.62:air.weather==='rain'?.85:1);u.low.value.lerp(fog,w.over*.8)}
  u.cover.value=w.cover*(own&&t.cover||1);u.over.value=w.over;u.stars.value=t.stars;u.moon.value=air.time==='night'?1:0
  this.fog=fog;this.thick=st.fog[1]*w.thick;this.scene.fog=new T.FogExp2(fog.clone(),this.thick);this.scene.background=fog.clone()
  hemi.color.set(t.sky);hemi.groundColor.set(t.ground)
  // Cool skylight and a much softer reflection from the ground.
  hemi.color.lerp(hex(0xc8e1ff),w.over?.09:.15)
  hemi.groundColor.multiplyScalar(w.over?.9:.75);if(w.snow)hemi.groundColor.lerp(hex(0xdfe8f2),.5)
  hemi.intensity=this.fill=(t.fill??TIME[air.time].fill)*w.fill*lift*(w.over?.92:.74);sun.color.set(t.sun);if(w.over)dull(sun.color,.6*w.over);sun.intensity=this.power=(t.power??TIME[air.time].power)*w.dim*(own?1:Math.min(1.3,lift))*(w.over?1.1:1.32)
  sun.position.set(...(t.at||TIME.day.at));sun.shadow.needsUpdate=true
  // Keep cast shadows on the opposite side from the visible sun or moon.
  const slope=t.disc[1]/Math.hypot(t.disc[0],t.disc[2])
  u.at.value.copy(sun.position).setY(slope*Math.hypot(sun.position.x,sun.position.z)).normalize()
  if(st.root.userData.peaks){const a=TIME[air.time].peak,b=TIME[base].peak,k=w.over?.8:1;st.root.userData.peaks.material.color.setRGB(...a.map((n,i)=>n/b[i]*k))}
  ground.bounce.value=bounceOf(st);ground.strength.value=air.time==='night'?1:air.time==='day'?.37:.72
  ground.shade.value=shadeOf(st.id);ground.wet.value=w.wet||0;ground.snow.value=w.snow||st.snowy||0;ground.laid.value=st.snowy||0;ground.shine.value.copy(fog)
  const f=this.hand,k=this.lit=TIME[air.time].hand*(w.over?.92:1);this.smoke=TIME[air.time].smoke.map(n=>n*(w.over?.94:1));f.hemi.color.copy(hemi.color);f.hemi.groundColor.copy(hemi.groundColor);f.sun.color.copy(sun.color);f.hemi.intensity=1.5*k;f.sun.intensity=Math.max(1.75,t.power??2.88)*k*(w.over?.62:1);if(f.hemi.parent)f.hemi.parent.environmentIntensity=.5*k*k
  this.wind=w.wind;this.bolts=!!w.bolts;this.next=4+Math.random()*6;this.flash=0
  const d=this.d;this.drops.visible=!!w.fall;this.fall=w.fall||0;this.density(this.share);d.flake.value=w.snow?1:0;d.wind.value.set(w.snow?.35:.12+.2*w.wind,0,w.snow?.2:.08+.1*w.wind);d.tint.value.copy(w.snow?hex(0xffffff):fog.clone().lerp(hex(0xe8f1ff),.6));if(air.time==='night'&&w.snow)d.tint.value.set(0xb9c6e4);d.power.value=w.snow?.9:.34
  d.roof.value.set(...(st.roof||[0,0,0,0]))
  // Leaves drift by day, fireflies come out after dark.
  if(st.moving?.isPoints){const lit=['night','dusk'].includes(air.time)&&!w.over;st.moving.material.color.set(lit?0xe9ff7c:0xa9b356);st.moving.material.size=lit?.1:.075;st.moving.material.fog=!lit;st.moving.material.needsUpdate=true}
 }
 // onbolt(delay) is called when lightning strikes, with the seconds until its thunder.
 tick(cam,dt,clock,onbolt){
  // The weapon camera stays still. Turn both lights into its coordinate system.
  this.turn.copy(cam.quaternion).invert()
  this.hand.sun.position.copy(this.st.root.userData.lit.sun.position).applyQuaternion(this.turn)
  this.hand.hemi.position.set(0,1,0).applyQuaternion(this.turn)
  this.u.time.value=clock%2000;this.dome.position.copy(cam.position).setY(0)
  if(this.drops.visible){this.d.time.value=clock%600;this.d.eye.value.copy(cam.position)}
  if(this.bolts){
   this.next-=dt;if(this.next<0){this.next=7+Math.random()*15;this.flash=1;this.again=.13;onbolt?.(.5+Math.random()*2.4)}
   if(this.again>0&&(this.again-=dt)<=0)this.flash=.8
  }
  if(this.flash>.004||this.lightning){
   this.flash*=Math.exp(-7*dt);const f=this.lightning=this.flash>.004?this.flash:0,{hemi}=this.st.root.userData.lit;this.u.flash.value=f;hemi.intensity=this.fill*(1+f*1.1);this.hand.hemi.intensity=1.5*this.lit*(1+f*.8)
  }
 }
}
