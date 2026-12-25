// Player models: a Raider in a rolled-up checked shirt, tan plate vest and knitted balaclava, and a Warden
// in navy with a gas mask, a loaded assault vest and a climbing harness. Clothes are smooth surfaces grown from simple volumes, gear is
// built with the weapon kit, and one skinned mesh per player bends with a small skeleton.
// Model space is metres with the feet at 0, facing -z. Side -1 is left, 1 is right.
import {T,V,as,shape,batch,rand,clamp,texture} from './kit.mjs'
import {Rig} from './rig.mjs'
import {GUNS} from './weapons.mjs'
import {distant,display,modelOf,wear,dress,transfer} from './guns.mjs'
import {GLOVE} from './gloves.mjs'
import {cap,ell,block,blend,carve,both,join,surface} from './volume.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,len=(a,b,c)=>Math.sqrt(a*a+b*b+c*c)
const HIPS=0,CHEST=1,HEAD=2,ARM=s=>s<0?3:5,FORE=s=>s<0?4:6,THIGH=s=>s<0?7:10,SHIN=s=>s<0?8:11,FOOT=s=>s<0?9:12,PALM=s=>s<0?13:14
// Joints of the resting pose the clothes are modelled in.
const J={hips:[0,.96,0],chest:[0,1.06,0],head:[0,1.5,.012],shoulder:[.186,1.415,.012],elbow:[.316,1.172,-.046],wrist:[.25,1.208,-.306],hip:[.101,.92,0],knee:[.119,.505,-.02],ankle:[.124,.095,.012]}
const at=(k,s=1)=>V(J[k][0]*s,J[k][1],J[k][2])
// Cloth folds: narrow ridges with wide valleys between them. The ridges wander and fork.
const ridge=a=>{const q=1-Math.sqrt(a*a+.02);return q*q},drape=(u,x,y,z,k)=>{const w=Math.sin(x*13+y*7)*.9+Math.sin(z*17-y*9+1.3)*.8;return ridge(Math.sin(u*k+w+Math.sin((x-z)*21)*.55))+ridge(Math.sin(u*k*1.73-w*1.4+(x+z)*11+.7))*.6-.35}
const near=(y,at,w)=>Math.exp(-(((y-at)/w)**2))
// The larger of two distances with the edge between them rounded off.
const trim=(k,a,b)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4}
const LOOK=[
 {coat:0x978881,pants:0x3e3f30,boot:0x4a3823,gear:0x7b7258,strap:0x1c1d1b,mask:0x3a412b,skin:0xa27a62,pouch:0x665d45,camo:[.45,.5]},
 {coat:0x1f2430,pants:0x1b1e26,boot:0x17181a,gear:0x413f36,strap:0x1b1c1b,mask:0x1d2026,skin:0xcf9d7b,pouch:0x4b483c,camo:[.5,.5]}
]
export function volumes(team){
 const S=J.shoulder,E=J.elbow,W=J.wrist,on=(a,b,k,x=0,y=0,z=0)=>[a[0]+(b[0]-a[0])*k+x,a[1]+(b[1]-a[1])*k+y,a[2]+(b[2]-a[2])*k+z]
 // The body under the clothes: a deep ribcage on a narrow waist, with the muscles that show through cloth.
 const torso=blend(.06,ell(0,.972,.008,.152,.1,.106),ell(0,1.1,.004,.134,.15,.095),ell(0,1.275,.006,.16,.19,.11),cap([-.14,1.41,.014],[.14,1.41,.014],.052),cap([0,1.42,.02],[0,1.52,.012],.062,.056),
  both(ell(.074,1.335,-.055,.082,.07,.046)),both(ell(.082,1.345,.062,.085,.11,.044)),both(ell(.112,1.25,.03,.056,.14,.064)),both(cap([.024,1.5,.022],[.156,1.434,.014],.037,.038)))
 const limb=blend(.024,ell(.19,1.39,.012,.056,.078,.06),cap(on(S,E,.1),E,.047,.041),ell(...on(S,E,.52,-.002,.004,-.014),.041,.08,.038),ell(...on(S,E,.5,.005,0,.016),.039,.09,.039),cap(E,W,.041,.0285),ell(...on(E,W,.24,.009,.003),.041,.041,.08),ell(...on(E,W,.3,-.01,-.006),.037,.038,.085)),arm=both(limb)
 // How far along the forearm a point is. A Raider's sleeves stop just below the elbow.
 const F=[W[0]-E[0],W[1]-E[1],W[2]-E[2]],n=len(...F),U=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],m=len(...U),along=(x,y,z)=>((x-E[0])*U[0]+(y-E[1])*U[1]+(z-E[2])*U[2])/m,past=(x,y,z)=>((x-E[0])*F[0]+(y-E[1])*F[1]+(z-E[2])*F[2])/n-3*Math.max(0,-along(x,y,z)-.06)
 const coat=(x,y,z)=>{
  const a=arm(x,y,z),b=torso(x,y,z);if(Math.min(a,b)>.06)return Math.min(a,b)-.02
  const h=Math.max(.045-Math.abs(a-b),0)/.045,ax=Math.abs(x),q=past(ax,y,z),bend=Math.exp(-((len(ax-E[0],y-E[1],z-E[2])/.085)**2)),pit=Math.exp(-((len(ax-S[0]+.02,y-S[1]+.09,z-S[2])/.07)**2)),cuff=Math.exp(-(((q-.2)/.045)**2))
  // Folds pull across the upper arm, stack inside the elbow and gather above the glove.
  const u=q>0?q+.35*(y-E[1]):along(ax,y,z)+.45*(z-E[2]),hem=smooth((1.07-y)/.09)
  const folds=a<b?(.004+.0062*bend+.004*pit+.005*cuff*team)*drape(u,ax,y,z,40):(.003+.0065*hem)*drape(hem>.2?Math.atan2(x,-z)*.17:y+.3*ax,x,y*.6,z,34)
  return Math.max(team?-1:q-.07,q-.222,Math.min(a,b)-h*h*.0112-folds-(a<b?.0055:.004+.01*hem)+.04*smooth((1.018-y)/.034),.93+.006*Math.sin(x*21+z*9)-y)
 }
 // Quads, hamstrings and calves under loose cloth that is tucked into the boots.
 const leg=both(blend(.04,cap([.092,.92,.004],[.12,.505,-.012],.082,.054),ell(.108,.735,-.024,.07,.17,.06),ell(.104,.72,.034,.067,.17,.055),ell(.121,.51,-.024,.052,.055,.049),cap([.121,.505,-.01],[.127,.13,.014],.052,.041),ell(.127,.37,.034,.05,.11,.05)))
 const seat=blend(.05,ell(0,.95,.008,.15,.1,.107),both(ell(.074,.9,.042,.08,.1,.076))),bag=both(blend(.01,block(.172,.655,.006,.017,.07,.056,.014),block(.177,.71,.006,.016,.018,.06,.008)))
 const trousers=blend(.045,leg,seat),cargo=blend(.01,trousers,bag),pants=(x,y,z)=>{const d=cargo(x,y,z);if(d>.05)return d-.018
  const ax=Math.abs(x),knee=near(y,.5,.075)*(.35+.8*smooth((z+.04)/.08)),stack=near(y,.275,.07),pull=near(y,.84,.08)*smooth((.17-ax)/.1+.25),fold=(.0035+.0065*knee+.008*stack+.005*pull)*drape(y+(.5*ax-.25*z)*(pull+.4),x,y,z,30+12*stack)
  return Math.max(y-.992,.2+.004*Math.sin(x*70+z*50)-y,d-.006-fold-.0125*near(y,.245,.034)+.0022*near(z,.004,.004)*smooth((ax-.12)/.05))}
 const foot=blend(.024,cap([.127,.275,.02],[.126,.12,.016],.049,.047),ell(.126,.062,.036,.046,.062,.052),cap([.127,.115,-.012],[.131,.062,-.115],.05,.041),ell(.133,.05,-.142,.052,.044,.066))
 const boots=both((x,y,z)=>Math.max(foot(x,y,z)+.002*Math.sin(y*150+Math.sin(x*60)*.6)*near(y,.15,.05)-.0025*near(z,-.118,.006)*smooth((.1-y)/.03)-.003*near(y,.262,.008),.02-y,y-.278))
 // The rubber sole follows the boot's outline, a little wider, with a raised heel.
 const sole=both((x,y,z)=>trim(.007,Math.min(foot(x,.05,z),foot(x,.036,z))-.0075,Math.max(y-.034,.011*near(z,-.018,.022)-y)))
 // Brow, cheekbones, jaw and a thick neck.
 const skull=blend(.022,ell(0,1.665,.012,.077,.092,.097),ell(0,1.622,-.026,.061,.07,.063),both(cap([.055,1.598,-.004],[.016,1.556,-.068],.02,.02)),both(ell(.047,1.625,-.06,.02,.016,.019)),both(cap([.012,1.665,-.079],[.05,1.664,-.062],.0135,.011)),both(ell(.077,1.63,.014,.01,.028,.019)),cap([0,1.46,.02],[0,1.57,.018],.06,.056),both(cap([.022,1.46,-.018],[.052,1.59,.03],.022,.02)))
 const face=both(carve(.016,blend(.012,skull,cap([0,1.65,-.09],[0,1.607,-.107],.0085,.013),cap([.012,1.663,-.087],[.045,1.66,-.074],.0085,.007),cap([.008,1.585,-.094],[.02,1.584,-.086],.0075,.005)),ell(.0315,1.6425,-.096,.0165,.0105,.0125)))
 // Plate carriers: flat curved plates front and back, a waistband and shoulder straps, all laid over the chest.
 const slab=(z0,k,thick,wide)=>(x,y,z)=>{const ax=Math.abs(x);return trim(.012,Math.abs(z-z0-k*x*x)-thick,Math.max(ax-wide+.75*Math.max(0,y-1.355),y-1.42,(team?1.085:1.1)-y))}
 const front=slab(-.121,1.75,.0145,.132),back=slab(.124,-1.6,.0135,.134),lay=team?.0135:.011
 const carrier=(x,y,z)=>{const ax=Math.abs(x),t=torso(x,y,z);if(t>.09)return t-.05
  const vest=trim(.012,t-lay,Math.max(ax-.155+.62*Math.max(0,y-1.33),1.09-y,y-1.425)),band=trim(.01,t-lay-.004,Math.abs(y-1.15)-.058),strap=trim(.012,t-lay+.003,Math.max(Math.abs(ax-.1)-.025,1.36-y))
  return Math.min(join(join(vest,front(x,y,z),.014),back(x,y,z),.014),band,strap)-.0008*drape(y,x,y,z,44)}
 return {seat,past,along,torso,limb,arm,coat,pants,boots,sole,trousers,skull,face,carrier}
}
let cloth
function fabric(){
 // Red is wide soft shading, green a tight weave, blue the camouflage pattern.
 return cloth??=(()=>{
  const n=256,t=texture(n,n,c=>{
   const g=k=>{const a=Array.from({length:k*k},()=>rand());return (u,v)=>{u*=k/n;v*=k/n;const i=u|0,j=v|0,x=smooth(u-i),y=smooth(v-j),q=(a_,b_)=>a[(b_%k)*k+a_%k];return (q(i,j)*(1-x)+q(i+1,j)*x)*(1-y)+(q(i,j+1)*(1-x)+q(i+1,j+1)*x)*y}},soft=[5,13,37].map(g),spots=[7,17].map(g),d=c.createImageData(n,n)
   for(let v=0;v<n;v++)for(let u=0;u<n;u++){const i=(v*n+u)*4;d.data[i]=255*(soft[0](u,v)*.45+soft[1](u,v)*.35+soft[2](u,v)*.2);d.data[i+1]=(u%3===0?150:205)+(v%3===0?-40:20)+rand()*30;d.data[i+2]=255*(spots[0](u,v)*.68+spots[1](u,v)*.32);d.data[i+3]=255}
   c.putImageData(d,0,0)
  });t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
 })()
}
let folds
function foldMap(){
 return folds??=(()=>{
  const n=256,H=new Float32Array(n*n),g=(k,l=k)=>{const a=Array.from({length:k*l},()=>rand());return (u,v)=>{u=(u/n%1+1)%1*k;v=(v/n%1+1)%1*l;const i=u|0,j=v|0,x=smooth(u-i),y=smooth(v-j),q=(a_,b_)=>a[(b_%l)*k+a_%k];return (q(i,j)*(1-x)+q(i+1,j)*x)*(1-y)+(q(i,j+1)*(1-x)+q(i+1,j+1)*x)*y}},w1=g(4),w2=g(3),a=g(3,8),b=g(7,17),c=g(34)
  const ridge=q=>(1-(2*q-1)**2)**3
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){const x=u+40*w1(u,v),y=v+64*w2(u,v);H[v*n+u]=ridge(a(x,y))+ridge(b(x+9,y))*.34+c(u,v)*.06}
  const t=texture(n,n,x=>{const d=x.createImageData(n,n),at=(u,v)=>H[((v+n)%n)*n+(u+n)%n]
   for(let v=0;v<n;v++)for(let u=0;u<n;u++){const i=(v*n+u)*4;d.data[i]=clamp(128+(at(u+1,v)-at(u-1,v))*1150,0,255);d.data[i+1]=clamp(128-(at(u,v+1)-at(u,v-1))*1150,0,255);d.data[i+2]=clamp(at(u,v)*170,0,255);d.data[i+3]=255}
   x.putImageData(d,0,0)
  });t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t
 })()
}
let paint
function material(){
 if(paint)return paint
 paint=new T.MeshStandardMaterial({vertexColors:true})
 const map={value:fabric()},fold={value:foldMap()}
 paint.onBeforeCompile=o=>{
  o.uniforms.fabric=map;o.uniforms.folds=fold
  o.vertexShader=o.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 surf;varying vec3 vSurf,vAt,vFace;varying mat3 vTurn;').replace('#include <skinnormal_vertex>','#include <skinnormal_vertex>\n#ifdef USE_SKINNING\nvTurn=normalMatrix*mat3(skinMatrix);\n#else\nvTurn=normalMatrix;\n#endif').replace('#include <begin_vertex>','#include <begin_vertex>\nvSurf=surf;vAt=position;vFace=normal;')
  o.fragmentShader=o.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D fabric,folds;varying vec3 vSurf,vAt,vFace;varying mat3 vTurn;')
   .replace('#include <color_fragment>',`#include <color_fragment>
   vec3 side=pow(abs(normalize(vFace)),vec3(4.));side/=side.x+side.y+side.z;
   vec3 wide=texture2D(fabric,vAt.zy*1.7).rgb*side.x+texture2D(fabric,vAt.xz*1.7).rgb*side.y+texture2D(fabric,vAt.xy*1.7).rgb*side.z;
   float thread=texture2D(fabric,vAt.zy*7.).g*side.x+texture2D(fabric,vAt.xz*7.).g*side.y+texture2D(fabric,vAt.xy*7.).g*side.z;
   float woven=smoothstep(.2,.4,vSurf.z);
   diffuseColor.rgb*=mix(1.,mix(.82,1.16,wide.r)*mix(.88,1.07,thread),woven);
   // A woven check for shirts, and ribbed knitting for the balaclava.
   if(abs(vSurf.z-.45)<.02){vec3 P=vec3(abs(vAt.x)-${J.shoulder[0]},vAt.y-${J.shoulder[1]},vAt.z-${J.shoulder[2]});float sleeve=step(.45,vSurf.z),turn=atan(dot(P,vec3(.882,.471,0.)),dot(P,vec3(.093,-.174,.980)));
    vec2 q=mix(vec2(atan(vAt.x,-vAt.z)*mix(.1738,.09,smoothstep(1.4,1.47,vAt.y)),vAt.y),vec2(turn*.0735,dot(P,vec3(.462,-.864,-.206))),sleeve)/.042;diffuseColor.rgb*=1.-.4*smoothstep(.003,.0,abs(vSurf.z-.45));vec2 a=smoothstep(.3,.36,abs(fract(q)-.5)),b=smoothstep(.42,.46,abs(fract(q*2.+.25)-.5));diffuseColor.rgb*=mix(vec3(1.12,1.08,1.06),vec3(.62,.5,.5),.5*(a.x+a.y))*(1.-.18*(b.x+b.y));}
   float knit=step(abs(vSurf.z-.52),.01),wale=atan(vAt.x,-vAt.z+.02)*40.,soft=knit*(1.-smoothstep(.5,1.5,fwidth(wale)))*smoothstep(1.77,1.72,vAt.y);
   if(knit>.5)diffuseColor.rgb*=mix(.98,(.72+.42*abs(sin(wale)))*(.86+.18*abs(sin(vAt.y*560.+abs(sin(wale))*1.5))),soft);
   if(vSurf.z>.03&&vSurf.z<.1){diffuseColor.rgb*=mix(vec3(1.06,.94,.9),vec3(.94,1.,1.),wide.r)*mix(.9,1.06,thread);}
   // Dust on boots and lower legs, and cloth faded where it rubs.
   float low=smoothstep(.62,.02,vAt.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.12),low*low*smoothstep(.35,.8,wide.r)*.42*step(vSurf.x,.1));
   vec3 fz=texture2D(folds,vAt.zy*2.6).rgb,fy=texture2D(folds,vAt.xz*2.6).rgb,fx=texture2D(folds,vAt.xy*2.6).rgb;
   // Cloth gathers at the joints and lies flatter between them.
   vec4 joint=vec4(vAt.y-.49,vAt.y-.22,vAt.y-.86,length(vec3(abs(vAt.x)-.316,vAt.y-1.172,vAt.z+.046)))/vec4(.11,.07,.08,.12);joint=exp(-joint*joint);vec3 cz=texture2D(folds,vAt.zy*8.3+.37).rgb,cy=texture2D(folds,vAt.xz*8.3+.37).rgb,cx=texture2D(folds,vAt.xy*8.3+.37).rgb;float bunch=.55+.6*max(max(joint.x,joint.y),max(joint.z,joint.w));
   float deep=fz.b*side.x+fy.b*side.y+fx.b*side.z;
   diffuseColor.rgb*=mix(1.,mix(1.-.16*bunch,1.07,deep),woven);
   // Rows of webbing sewn onto vests and rigs.
   float web=step(.55,vSurf.z)*step(vSurf.z,.7),row=abs(fract(vAt.y/.034)-.5),stitch=abs(fract((vAt.x+vAt.z*.6)/.036)-.5);
   diffuseColor.rgb*=mix(1.,mix(.5,1.14,smoothstep(.1,.17,row))*mix(1.,.72,smoothstep(.455,.475,stitch)),web);
   if(vSurf.z>.75)diffuseColor.rgb*=wide.b>.6?vec3(.5,.52,.58):wide.b>.49?vec3(.78):wide.b<.36?vec3(1.32,1.28,1.2):vec3(1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 tilt=vec3(0.,fz.g-.5,fz.r-.5)*side.x+vec3(fy.r-.5,0.,fy.g-.5)*side.y+vec3(fx.r-.5,fx.g-.5,0.)*side.z;
   tilt+=(vec3(0.,cz.g-.5,cz.r-.5)*side.x+vec3(cy.r-.5,0.,cy.g-.5)*side.y+vec3(cx.r-.5,cx.g-.5,0.)*side.z)*.5;
   tilt*=woven*(web>.5?.4:.62*bunch);
   // Raised webbing, and the ribs of knitted wool.
   tilt.y+=web*sign(fract(vAt.y/.034)-.5)*exp(-pow((row-.135)/.035,2.))*.55;
   if(soft>0.)tilt+=normalize(vec3(-vAt.z,0.,vAt.x))*cos(wale)*sign(sin(wale))*.3*soft;normal=normalize(normal-vTurn*tilt*(gl_FrontFacing?1.:-1.));}`)
  .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   // Fibres catch light at the edges, and thin skin glows a little red.
   {float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);reflectedLight.directDiffuse*=1.+woven*rim*1.1;reflectedLight.indirectDiffuse*=1.+woven*rim*.8;
   if(vSurf.z>.03&&vSurf.z<.1){reflectedLight.directDiffuse*=vec3(1.04,.99,.97);}}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.x;')
 }
 return paint
}
// Builds one team's geometry. coarse makes the light version used at a distance.
function build(team,coarse){
 const c=LOOK[team],{seat,past,torso,limb,arm,coat,pants,boots,sole,trousers,skull,face,carrier}=volumes(team),k=coarse?1.75:.8,fine=(a,b)=>coarse?b:a,out={p:[],n:[],c:[],s:[],b:[],w:[],i:[]},C=new T.Color()
 const all=(x,y,z)=>Math.min(coat(x,y,z),pants(x,y,z),boots(x,y,z),skull(x,y,z)-.01)
 // Creases and undersides darken by how close other surfaces are.
 const add=(m,color,surf,bones,ao=true)=>{
  const base=out.p.length/3
  for(let i=0;i<m.p.length;i+=3){
   const [x,y,z]=[m.p[i],m.p[i+1],m.p[i+2]],[a,b,d]=[m.n[i],m.n[i+1],m.n[i+2]],list=typeof bones==='function'?bones(x,y,z):[[bones,1]]
   C.set(typeof color==='function'?color(x,y,z):color);let q=1;if(ao)q=.4+.6*clamp((all(x+a*.055,y+b*.055,z+d*.055)+.012)/.055,0,1)
   out.p.push(x,y,z);out.n.push(a,b,d);out.c.push(C.r*q,C.g*q,C.b*q);out.s.push(...typeof surf==='function'?surf(x,y,z):surf)
   for(let j=0;j<4;j++){out.b.push(list[j]?.[0]||0);out.w.push(list[j]?.[1]||0)}
  }
  for(const i of m.idx)out.i.push(base+i)
 }
 // Drops the part of the shirt nobody can see under a vest.
 const under=(end,f)=>{const seen=[],P=out.p,far=i=>Math.abs(P[i*3])<.13&&f(P[i*3],P[i*3+1],P[i*3+2])<-.012;for(let i=0;i<end;i+=3)if(!far(out.i[i])||!far(out.i[i+1])||!far(out.i[i+2]))seen.push(out.i[i],out.i[i+1],out.i[i+2]);out.i=seen.concat(out.i.slice(end))}
 const upper=(x,y,z)=>{const h=smooth((y-.99)/.14);return [[HIPS,1-h],[CHEST,h]]}
 const lower=(x,y)=>{const s=smooth((x+.022)/.044),t=1-smooth((y-.83)/.13),f=1-smooth((y-.45)/.11);return [[HIPS,1-t],[THIGH(-1),t*(1-s)*(1-f)],[THIGH(1),t*s*(1-f)],...(f>.001?[[SHIN(x<0?-1:1),t*f]]:[])]}
 const S=J.shoulder,E=J.elbow,W=J.wrist,one=cap(S,E,.056,.043),two=cap(E,W,.044,.03),fore=x=>[[FORE(x<0?-1:1),1]]
 add(surface(coat,[-.45,.45,.91,1.54,-.36,.22],.0198*k),c.coat,team?[0,.95,c.camo[0]]:(x,y,z)=>[0,.95,arm(x,y,z)<torso(x,y,z)?.46:.44],(x,y,z)=>{
  const s=x<0?-1:1,ax=Math.abs(x),w=smooth((torso(x,y,z)-arm(x,y,z))/.075+.42),f=smooth((one(ax,y,z)-two(ax,y,z))/.06+.5),[h,q]=upper(x,y,z)
  if(y<.965&&ax<.25){const k=.42*smooth((.965-y)/.045),t=smooth((x+.05)/.1);return [[HIPS,1-k],[THIGH(-1),k*(1-t)],[THIGH(1),k*t]]}
  return w<.01?[h,q]:[[CHEST,1-w],[ARM(s),w*(1-f)],[FORE(s),w*f]]
 })
 const shirt=out.i.length
 add(surface(pants,[-.27,.27,.17,1.05,-.2,.21],.0198*k),c.pants,[0,.95,c.camo[1]],lower)
 const tread=(x,y)=>{const s=x<0?-1:1,f=1-smooth((y-.085)/.06);return [[SHIN(s),1-f],[FOOT(s),f]]}
 // Leather with a darker toe cap and ankle panel.
 add(surface(boots,[-.22,.22,-.01,.3,-.25,.13],fine(.0128,.028)),(x,y,z)=>C.set(c.boot).multiplyScalar(z<-.12||y<.05&&z>.02?.62:y>.1&&z>-.012?.82:1).getHex(),[0,.58,.12],tread)
 add(surface(sole,[-.22,.22,-.012,.05,-.25,.13],fine(.0102,.021)),0x141516,[0,.92,0],tread)
 // Knee pads wrap the leg, with a hard cap and two straps.
 const knee=x=>[[SHIN(x<0?-1:1),1]],cup=(a,b,d,grow)=>both((x,y,z)=>trim(.012,trousers(x,y,z)-grow,block(.121,.51,-.086,a,b,d,a*.55)(x,y,z)+.12*Math.max(0,Math.abs(x-.121)-a*.55)))
 if(team){
  add(surface(cup(.054,.082,.08,.018),[-.22,.22,.39,.63,-.22,.02],fine(.0135,.027)),0x2f3032,[0,.86,.3],knee)
  add(surface((x,y,z)=>cup(.038,.056,.075,.027)(x,y,z)+.0045*near(Math.abs(y-.51),.022,.005),[-.2,.2,.42,.6,-.23,-.02],fine(.0112,.023)),0x55544a,[0,.6,0],knee)
  if(!coarse)add(surface(both((x,y,z)=>trim(.008,Math.min(trousers(x,y,z)-.015,pants(x,y,z)-.003),Math.min(Math.abs(y-.568),Math.abs(y-.452))-.0125)),[-.22,.22,.42,.6,-.14,.13],.0108),c.strap,[0,.85,.3],lower)
 }
 // Head: skin shows only where the mask leaves the eyes free.
 const slot=both(blend(.004,ell(.032,1.643,-.09,.023,.0122,.08),ell(.008,1.585,-.1,.019,.0068,.06))),mask=team
  // A Warden's cloth hood, open at the front for the gas mask and gathered at the neck.
  ?carve(.012,(()=>{const d=blend(.04,ell(0,1.668,.02,.092,.106,.112),ell(0,1.6,.022,.084,.08,.094),cap([0,1.45,.02],[0,1.56,.022],.077,.071));return (x,y,z)=>d(x,y,z)-(.0024+.008*near(y,1.515,.05))*drape(y+.3*z,x,y,z,44)+.0022*near(x,0,.0035)*smooth((y-1.6)/.05)})(),ell(0,1.622,-.09,.071,.086,.092))
  :carve(.004,(x,y,z)=>Math.min(skull(x,y,z),face(x,y,z))-.0078-.0075*near(y,1.5,.045)*(.4+drape(y,x,y,z,60)),slot)
 const neck=(x,y)=>{const h=smooth((y-1.47)/.07);return [[CHEST,1-h],[HEAD,h]]}
 if(!team)add(surface(face,[-.082,.082,1.565,1.678,-.14,.0],fine(.0052,.012)),(x,y,z)=>y<1.597?0x7a5446:C.set(c.skin).multiplyScalar(y<1.634||y>1.652?.86:1).getHex(),[0,.5,.06],HEAD,false)
 add(surface(mask,[-.125,.125,1.42,1.8,-.15,.155],fine(.0098,.021)),c.mask,team?[0,.94,.4]:[0,.96,.52],neck)
 // Vest and pouches.
 add(surface(carrier,[-.28,.28,1.05,1.56,-.2,.2],fine(.0125,.0275)),(x,y,z)=>C.set(c.gear).multiplyScalar(!team&&Math.abs(Math.abs(x)-.118)<.004&&y<1.36?.7:1).getHex(),(x,y,z)=>team&&y<1.36&&Math.abs(x)<.15?[0,.88,.62]:[0,.9,.34],CHEST);under(shirt,carrier)
 const r=new Rig(),low=coarse;r.low=low;Rig.low=low
 const on=b=>{r.on(String(b));return r},shade=(h,k)=>new T.Color(h).multiplyScalar(k).getHex()
 // Where a line towards the body meets a surface, in cm.
 const face1=(x,y,f=carrier,dir=-1)=>{let z=.3*dir;for(let i=0;i<40;i++){const d=f(x/100,y/100,z);if(d<.0008)break;z-=dir*d*.9}return -z*100},side=(y,z,f)=>{let x=.32;for(let i=0;i<40;i++){const d=f(x,y,z);if(d<.0008)break;x-=d*.9}return x*100}
 // A sewn pouch with a flap, a pull tab and binding down its edges.
 const pouch=(x,y,w,h,d,color,{dir=-1,flap=.34,lift=0}={})=>{
  const u=face1(x,y,carrier,dir)-dir*0+(dir<0?lift:-lift),g=dir<0?1:-1,q=(a,b)=>[u+g*a,y+b],pts=l=>l.flat(),o={x,r:.9,b:.6}
  r.poly('cloth',color,w,pts([q(-.8,-h/2),q(d-.4,-h/2),q(d,-h/2+.7),q(d*.92,h/2-.5),q(d*.7,h/2),q(-.8,h/2)]),o)
  if(flap){r.poly('cloth',shade(color,1.12),w+.35,pts([q(-.6,h/2+.35),q(d*.75,h/2+.35),q(d+.3,h/2-.5),q(d+.45,h/2-h*flap),q(d-.2,h/2-h*flap),q(d-.4,h/2-.9),q(-.6,h/2-.5)]),{x,r:.35,b:.2})
   if(!low)r.rect('poly',c.strap,Math.min(u+g*(d+.1),u+g*(d+.7)),Math.max(u+g*(d+.1),u+g*(d+.7)),y+h/2-h*flap-1.5,y+h/2-h*flap+1.6,1.9,{x,r:.2,b:.12})}
 }
 try{
  on(CHEST)
  if(team){
   for(const x of [-7.9,0,7.9])pouch(x,114,7.2,13.5,2.7,c.pouch)
   pouch(7.4,131,6.6,8.5,1.8,c.pouch);pouch(0,122,19,23,3,c.pouch,{dir:1,flap:.2});if(!low)pouch(0,117.5,14,9,1.4,c.pouch,{dir:1,lift:2.8,flap:.3})
   // Flank pouches, a radio with its aerial and lead, and a name tape.
   if(!low)for(const s of [-1,1]){const x=side(1.14,.02,carrier);r.poly('cloth',c.pouch,3,[-5.6,107.5,-5.6,120,3.6,120,3.6,107.5],{x:s*(x+.8),r:1,b:.7}).poly('cloth',shade(c.pouch,1.12),.8,[-5.9,115.6,-5.9,120.6,3.9,120.6,3.9,115.6],{x:s*(x+2.2),r:.4,b:.25})}
   const z=face1(-8.4,131);r.poly('cloth',c.pouch,6.6,[z-.8,125.5,z+2.7,125.5,z+2.9,131.5,z-.8,132.5],{x:-8.4,r:.6,b:.4}).rect('rubber',0x15171a,z-.1,z+2.3,128,137,5.2,{x:-8.4,r:.5,b:.35}).limb('rubber',0x0a0b0c,[z+1,136.5,-10.2],[z-.4,151,-11],.42,.3)
   if(!low){r.tube('rubber',0x24272a,z+.3,z+1.6,137.6,.8,{x:-7.2,n:10}).sweep('rubber',0x0b0c0e,[[z+1.2,136.4,-7],[z-.6,142.5,-7.4],[z-6,149,-8.4]],[.36,.36,.32],{n:6});const u=face1(0,137);r.rect('cloth',0x2b3038,u-.2,u+.28,134.6,137.4,8.6,{r:.2,b:.1}).rect('cloth',0x9aa3aa,u+.2,u+.36,135.5,136.5,6,{r:.1,b:.05})}
   // The gas mask: a rubber face, two round windows, a voice port and a filter to one side.
   const facepiece=(x,y,z)=>trim(.012,Math.min(skull(x,y,z),face(x,y,z))-.017-.004*near(Math.abs(x),.05,.02)*near(y,1.6,.03)-.0025*near(len(x,y-1.625,0),.074,.006),ell(0,1.622,-.05,.082,.094,.115)(x,y,z))
   add(surface(facepiece,[-.11,.11,1.51,1.74,-.18,.03],fine(.0082,.02)),(x,y,z)=>z>-.034?0x0c0e10:0x1d2023,[0,.46,0],HEAD)
   on(HEAD)
   for(const s of [-1,1]){
    r.tube('rubber',0x131517,8.2,10.7,165,3.1,{x:s*3.75,n:fine(26,12),r2:2.95}).tube('metal',0x3a3f43,10.5,11.15,165,2.8,{x:s*3.75,n:fine(26,12)}).ball('glass',0x33454f,10.7,165,s*3.75,.85,2.38,2.38)
    // Straps run back over the hood, with a buckle on each.
    if(!low)for(const [y0,y1,y2] of [[1.672,1.7,1.712],[1.604,1.612,1.63]]){const wrap=(a,y)=>{let d=.2;for(let i=0;i<30;i++)d-=mask(Math.sin(a)*d,y,.02-Math.cos(a)*d)*.8;d+=.001;return [Math.cos(a)*d*100-2,y*100,s*Math.sin(a)*d*100]};const m=wrap(1.3,(y0+y1)/2);r.sweep('rubber',0x25282b,[wrap(.85,y0),m,wrap(1.8,y1),wrap(2.4,(y1+y2)/2),wrap(3.1,y2)],[.5,.58,.58,.58,.58],{n:6}).ball('metal',0x585d61,...m,1,.85,.45)}
   }
   r.tube('rubber',0x17191b,9.4,13.6,157.6,3.3,{n:fine(24,12),r2:2.9}).tube('metal',0x32363a,13.4,14.5,157.6,2.75,{n:fine(24,12)}).tube('metal',0x0c0d0e,14.4,14.6,157.6,2.05,{n:18})
   if(!low)for(let i=0;i<5;i++)r.rect('metal',0x4a4f53,14.5,14.72,156.15+i*.65,156.4+i*.65,3.4-Math.abs(i-2)*.7,{b:0})
   // A screw-on canister, ribbed round the rim.
   r.limb('rubber',0x17191b,[9,157,-3.4],[9.8,155.4,-6.6],2.1,2.5).tube('rubber',0x17191b,8.6,10,155.2,2.9,{x:-7.4,n:18}).tube('metal',0x3b4034,9.6,14,155.2,3.75,{x:-7.4,n:fine(28,14)}).tube('metal',0x191b17,13.9,14.15,155.2,2.9,{x:-7.4,n:20})
   if(!low)for(const u of [10.4,11.3,12.2])r.tube('metal',0x23271f,u,u+.3,155.2,3.86,{x:-7.4,n:28})
  }else{
   // Open pouches with rifle magazines standing in them, held by elastic.
   for(const x of [-7.9,0,7.9]){const z=face1(x,114);for(const e of low?[0]:[-1.55,1.55])r.poly('poly',0x1a1b1c,low?5:2.6,[z+.2,110,z+.1,123.4,z+2.7,124.4,z+3,110],{x:x+e,r:.5,b:.3});pouch(x,113,7,11.5,2.9,c.pouch,{flap:0});if(!low)r.rect('poly',c.strap,z+2.6,z+3.08,107.8,118.4,1.7,{x,r:.1}).rect('cloth',shade(c.pouch,.7),z+2.5,z+2.95,116.6,117.8,7.1,{x,r:.2,b:.1})}
   pouch(-7.6,130.5,7,8.5,1.8,c.pouch);pouch(0,121.5,18,23,2.2,c.pouch,{dir:1,flap:.2})
   if(!low){pouch(0,116,14,9,1.5,c.pouch,{dir:1,lift:2.1});const u=face1(6.6,133);r.rect('cloth',0x4c4835,u-.2,u+.3,131.2,135,7.4,{x:6.6,r:.3,b:.12}).sweep('rubber',0x191a1b,[[face1(9,128)+.6,128,9.2],[face1(10.4,138)+.4,138,10.6]],[.45,.45],{n:7})}
   // The shirt's collar stands open over a dark undershirt.
   const collar=(x,y,z)=>{const n=cap([0,1.41,.022],[0,1.5,.018],.088,.079)(x,y,z)-.012*smooth((1.475-y)/.05);return trim(.008,Math.max(n,-n-.012),Math.max(y-1.5+.36*Math.max(0,-z-.02),1.42-y,z<-.03?.024-Math.abs(x):-1))};add(surface(collar,[-.15,.15,1.4,1.53,-.15,.16],fine(.0092,.022)),shade(c.coat,.8),[0,.95,.5],CHEST)
   // Bare forearms below the rolled cuffs, with the long muscles and tendons showing.
   const inner=both((x,y,z)=>{const t=past(x,y,z);return Math.max(limb(x,y,z)+.001,.04-t,t-.225)})
   add(surface(inner,[-.43,.43,1.09,1.29,-.34,.03],fine(.0112,.026)),c.skin,[0,.5,.06],fore)
   // Two turns of rolled cloth.
   const cuff=both((x,y,z)=>{const t=past(x,y,z),a=limb(x,y,z),roll=(at,w,lift)=>trim(.008,Math.abs(a-lift)-.0055,Math.abs(t-at)-w);return Math.min(roll(.062,.021,.0115),roll(.076,.017,.0085))-.0018*drape(t+.3*y,x,y,z,48)});add(surface(cuff,[-.45,.45,1.07,1.31,-.2,.06],fine(.0098,.022)),c.coat,[0,.95,.46],fore)
   on(HEAD);for(const s of [-1,1]){
    r.ball('glass',0xc9c4ba,7.72,164.2,s*3.15,1.2,1.2,1.25).ball('glass',0x5b3b22,8.8,164.2,s*3.05,.24,.6,.6).ball('glass',0x050505,9,164.2,s*3.1,.1,.29,.29)
    if(!low)r.sweep('glove',0x1d1511,[[9,165.75,s*1.5],[9.1,166,s*3],[7.9,165.5,s*4.9]],[.18,.24,.12],{n:6}).sweep('glove',0x8c6047,[[8.1,164.5,s*1.75],[8.85,164.82,s*3.1],[7.7,164.4,s*4.5]],[.42,.5,.36],{n:7}).sweep('glove',0x9c6f54,[[8.15,163.75,s*1.9],[8.6,163.5,s*3.1],[7.7,163.7,s*4.4]],[.3,.34,.26],{n:6})
   }
  }
  if(team){
   // Hard elbow caps on the outside of the bend, and a flash on each shoulder.
   const m=[0,1,2].map(i=>E[i]-(S[i]+W[i])/2),l=len(...m),o=m.map((n,i)=>E[i]+n/l*.034)
   add(surface(both((x,y,z)=>trim(.01,limb(x,y,z)-.0175,ell(...o,.04,.047,.047)(x,y,z))),[-.46,.46,1.05,1.29,-.15,.09],fine(.0112,.024)),0x17191b,[0,.7,0],fore)
   const down=(x,y,z)=>((x-S[0])*(E[0]-S[0])+(y-S[1])*(E[1]-S[1])+(z-S[2])*(E[2]-S[2]))/L.arm,patchAt=(ax,y,z)=>Math.max(Math.abs(down(ax,y,z)-.105)-.03,Math.abs(z+.012)-.03)
   add(surface((x,y,z)=>{const ax=Math.abs(x);return Math.max(arm(x,y,z)-.0125,patchAt(ax,y,z),.236-ax+(1.335-y)*.5)},[-.42,.42,1.22,1.45,-.12,.11],fine(.0092,.021)),(x,y,z)=>{const e=patchAt(Math.abs(x),y,z);return e>-.006?0x5d6770:Math.abs(down(Math.abs(x),y,z)-.105)<.007?0x8d979e:0x1d2a3a},[0,.9,.3],x=>[[ARM(x<0?-1:1),1]])
  }
  // Glove gauntlets carry on up the arm, bending with the wrist.
  const gauntlet=both((x,y,z)=>{const t=past(x,y,z);return trim(.007,Math.min(limb(x,y,z)-.0055,cap(E,W,.041,.031)(x,y,z)-.004)-.0035*near(t,.212,.007)-.002*near(t,.244,.006),.203-t)});add(surface(gauntlet,[-.37,.37,1.12,1.31,-.37,-.19],fine(.0082,.018)),(x,y,z)=>{const t=past(Math.abs(x),y,z);return Math.abs(t-.244)<.008?0x111315:t<.222?0x1b1e20:GLOVE},[0,.74,.3],(x,y,z)=>{const s=x<0?-1:1,f=smooth((past(Math.abs(x),y,z)-L.fore+.036)/.045);return [[FORE(s),1-f],[PALM(s),f]]})
  // Thigh straps, and a Warden's climbing harness.
  if(!low&&team)add(surface((x,y,z)=>Math.max(.01-x,trim(.008,Math.min(trousers(x,y,z)-.013,pants(x,y,z)-.004),Math.min(Math.abs(y-.765),Math.abs(y-.69))-.0145)),[-.01,.26,.655,.81,-.18,.18],.0108),c.strap,[0,.85,.3],lower)
  if(team&&!coarse)add(surface(both((x,y,z)=>trim(.008,Math.min(trousers(x,y,z)-.014,pants(x,y,z)-.005),Math.min(Math.abs(y-.825-.55*(x-.1))-.0165,Math.max(Math.abs(x-.095-.1*(.98-y))-.0145,.81-y,y-.99)))),[-.26,.26,.7,1,-.2,.22],.0118),0x303a26,[0,.9,.34],lower)
  // The belt hugs the jacket hem.
  const hem=(x,y,z)=>Math.min(torso(x,y,z)-.017,seat(x,y,z)-.018)-.006
  add(surface((x,y,z)=>trim(.008,hem(x,y,z),Math.abs(y-.985)-.023),[-.25,.25,.94,1.03,-.2,.2],fine(.0112,.024)),c.strap,[0,.8,.3],HIPS)
  on(HIPS);const buckle=face1(0,98.5,hem);r.rect('metal',0x55595c,buckle-1.3,buckle+.35,96.7,100.3,5,{r:.4}).rect('metal',0x222527,buckle+.2,buckle+.5,97.6,99.4,3,{r:.2})
  const hip=side(.75,0,trousers)
  for(const s of [-1,1]){on(THIGH(s));if(team&&s>0){
    // A holster with a pistol in it, hung from the belt.
    r.poly('poly',0x26282a,3.2,[-4.6,82,-3.4,68,1.6,67,4.4,71,5.4,82,3,83.4],{x:hip+2.4,r:.9,b:.7}).poly('rubber',c.strap,1.4,[-2.2,81,-1.8,95,1.6,95,2.2,81],{x:hip+1.7,r:.5,b:.2}).poly('poly',0x101214,2.5,[-4.2,82,-7.6,90.4,-4,91.6,-.6,85.6,3.6,85.2,3.6,82],{x:hip+2.6,r:.6,b:.5})
    if(!low)r.rect('metal',0x3a3e41,-1,1.2,76,78,.5,{x:hip+4.2,r:.3})
   }else if(team){const x=s*(hip+1.4);r.poly('cloth',c.pouch,3.6,[-5.2,66.5,-5.6,79.5,5.6,79.5,5.2,66.5],{x,r:.9,b:.9}).poly('cloth',shade(c.pouch,1.12),.9,[-5.9,75.4,-6,80.4,6,80.4,5.9,75.4],{x:x+s*1.9,r:.5,b:.3})}
   else if(!low)r.ball('metal',0x15171a,-.6,68.4,s*(side(.684,.006,pants)+.05),.55,.55,.25)
   // Crossed laces up the front of each boot.
   if(!low){const lace=v=>face1(s*12.65,v,boots)+.1
    for(let i=0;i<7;i++){const a=8.6+i*1.55,b=a+1.35;on(a>10.5?SHIN(s):FOOT(s));for(const d of [-1,1])r.sweep('rubber',0x0b0c0d,[[lace(a)-.2,a,s*12.65+d*1.7],[lace(b)-.2,b,s*12.65-d*1.7]],[.24,.24],{n:5})}
   }}
 }finally{Rig.low=false}
 for(const [b,list] of Object.entries(r.build().parts))for(const {geo} of list){
  const g=geo.attributes,base=out.p.length/3;for(const [k,a] of [['p',g.position],['n',g.normal],['c',g.color]])for(const v of a.array)out[k].push(v)
  for(let i=0;i<g.position.count;i++){out.s.push(g.surf.getX(i),g.surf.getY(i),g.surf.getY(i)>.94&&g.surf.getY(i)<.97?.3:0);out.b.push(+b,0,0,0);out.w.push(1,0,0,0)}
  for(const i of geo.index.array)out.i.push(base+i)
 }
 const g=new T.BufferGeometry();for(const [k,a,n] of [['position',out.p,3],['normal',out.n,3],['color',out.c,3],['surf',out.s,3],['skinWeight',out.w,4]])g.setAttribute(k,new T.Float32BufferAttribute(a,n))
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(out.b,4));g.setIndex(out.i);return g
}
const shapes={}
export const bodies=team=>shapes[team]??=[build(team,false),build(team,true)]
const REST=[at('hips'),at('chest'),at('head'),...[-1,1].flatMap(s=>[at('shoulder',s),at('elbow',s)]),...[-1,1].flatMap(s=>[at('hip',s),at('knee',s),at('ankle',s)]),at('wrist',-1),at('wrist',1)]
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),ZERO=V(0,0,0),TAU=Math.PI*2,run=(a,b,s)=>at(b,s).sub(at(a,s)),L={arm:run('shoulder','elbow',1).length(),fore:run('elbow','wrist',1).length(),thigh:run('hip','knee',1).length(),shin:run('knee','ankle',1).length()}
const q1=new T.Quaternion(),q2=new T.Quaternion(),turned=(...a)=>{const q=new T.Quaternion();for(let i=0;i<a.length;i+=2)q.multiply(q1.setFromAxisAngle(a[i],a[i+1]));return q},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// The turn that points a hand (axis along the fingers, back out of its back) along dir with its back facing want.
const basis=(a,b)=>{const y=b.clone().addScaledVector(a,-b.dot(a)).normalize();return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(a,y,a.clone().cross(y)))},align=(axis,back,dir,want)=>basis(dir.clone().normalize(),want).multiply(basis(axis,back).invert())
const track=(t,keys)=>{for(let i=1;i<keys.length;i++)if(t<keys[i][0])return keys[i-1][1].clone().lerp(keys[i][1],smooth((t-keys[i-1][0])/(keys[i][0]-keys[i-1][0])));return keys.at(-1)[1].clone()}
// Santa hats: red for Raiders, green for Wardens. The tip flops to one side.
const hats=[]
function hat(team){
 if(hats[team])return hats[team]
 const g=new T.Group(),line=[[0,1.705,.014,.103],[0,1.752,.018,.094],[.004,1.796,.03,.074],[.03,1.826,.058,.052],[.072,1.822,.088,.034],[.108,1.782,.108,.018]],n=14,p=[],uv=[],index=[]
 line.forEach(([x,y,z,r],i)=>{const a=V(...line[Math.max(0,i-1)].slice(0,3)),b=V(...line[Math.min(line.length-1,i+1)].slice(0,3)),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),b.sub(a).normalize());for(let j=0;j<=n;j++){const t=j/n*Math.PI*2,v=V(Math.cos(t)*r,0,Math.sin(t)*r*1.12).applyQuaternion(q);p.push(x+v.x,y+v.y,z+v.z);uv.push(0,0);if(i&&j<n){const k=i*(n+1)+j,l=k-n-1;index.push(l,k,l+1,k,k+1,l+1)}}})
 const cone=new T.BufferGeometry();cone.setAttribute('position',new T.Float32BufferAttribute(p,3));cone.setAttribute('uv',new T.Float32BufferAttribute(uv,2));cone.setIndex(index);cone.computeVertexNormals()
 const rim=new T.TorusGeometry(.104,.02,7,20);rim.rotateX(Math.PI/2);rim.scale(1,1.25,1.12)
 as('');shape(g,cone,team?0x1f6b43:0xb3202a,0,0,0,1,1,1);shape(g,rim,0xf1f0ea,0,1.71,.014,1,1,1);shape(g,new T.IcosahedronGeometry(.032,1),0xf1f0ea,.118,1.765,.114,1,1,1)
 return hats[team]=batch(g)
}
export class Body{
 // fine is for close-ups in the menu: the full weapon and hands instead of the light ones.
 constructor(scene,team,blob,fine=false){
  this.team=team;this.fine=fine;this.root=new T.Group();scene.add(this.root)
  const [near]=bodies(team);this.bones=REST.map(p=>{const b=new T.Bone();b.position.copy(p);return b})
  const mesh=this.mesh=new T.SkinnedMesh(near,material());mesh.boundingSphere=new T.Sphere(V(0,.9,0),1.6);for(const b of this.bones)mesh.add(b)
  this.root.add(mesh);this.root.updateMatrixWorld(true);mesh.bind(new T.Skeleton(this.bones,REST.map(p=>new T.Matrix4().makeTranslation(-p.x,-p.y,-p.z))),new T.Matrix4());mesh.bindMode='attached'
  this.weapon=new T.Group();this.root.add(this.weapon);this.guns={};this.held='';this.step=0;this.crouch=0;this.busy=0;this.move=V(0,0,0);this.pull=0;this.hurl=9;this.swing=9;this.air=0
  this.lag=0;this.shuffle=0;this.land=9;this.drawn=9;this.kick=0;this.flinch=0;this.dead=0;this.feet=[V(-.13,.095,-.1),V(.13,.095,.1)]
  if(blob){const s=new T.Mesh(new T.PlaneGeometry(1.3,1.3),blob);s.rotation.x=-Math.PI/2;s.position.y=.025;this.root.add(s)}
 }
 // Puts a Santa hat on, or takes it off.
 festive(on){
  if(on&&!this.hat){const h=hat(this.team);this.hat=new T.Mesh(h.geometry,h.material);this.hat.castShadow=true;const r=REST[HEAD];this.hat.position.set(-r.x,-r.y,-r.z);this.bones[HEAD].add(this.hat)}
  if(this.hat)this.hat.visible=on
 }
 take(q){
  const key=q.gun+modelOf(q.skin);if(this.held===key)return
  for(const g of Object.values(this.guns)){g.root.removeFromParent();g.hand.removeFromParent()}
  const g=this.gun=this.guns[key]??=(this.fine?display:distant)(q.gun,modelOf(q.skin));this.held=key;this.weapon.add(g.root,g.hand);this.busy=0;this.drawn=0
  const {meta,back}=g.info,gun=GUNS[q.gun],long=gun.slot===1
  this.kind=long?'long':['knife','nade','empty'].includes(meta.kind)?meta.kind:'pistol'
  // Stocks sit in the shoulder. Short weapons are held out, so the elbow always has room to bend.
  this.at=long?V(.108,.078,Math.min(-.012-back,-.23+meta.grip[0]/100)):this.kind==='pistol'?V(meta.twin?.1:.03,.08,-.47):this.kind==='knife'?V(.17,-.3,-.3):V(.19,-.14,-.3)
 }
 // Two-part limb from a to b, bending towards pole. Returns the middle joint.
 reach(a,b,l1,l2,pole){
  const d=b.clone().sub(a),n=clamp(d.length(),Math.abs(l1-l2)+.01,l1+l2-.002);d.normalize()
  const x=(l1*l1-l2*l2+n*n)/(2*n),h=Math.sqrt(Math.max(0,l1*l1-x*x)),p=pole.clone().addScaledVector(d,-pole.dot(d)).normalize()
  return [a.clone().addScaledVector(d,x).addScaledVector(p,h),a.clone().addScaledVector(d,n)]
 }
 limb(i,a,m,b,rest1,rest2,q){
  const A=this.bones[i],B=this.bones[i+1]
  A.position.copy(a);A.quaternion.setFromUnitVectors(rest1.clone().applyQuaternion(q).normalize(),m.clone().sub(a).normalize()).multiply(q)
  B.position.copy(m);B.quaternion.setFromUnitVectors(rest2.clone().applyQuaternion(A.quaternion).normalize(),b.clone().sub(m).normalize()).multiply(A.quaternion)
 }
 // Turns the wrist to follow the hand, so the glove bends instead of breaking away from the arm.
 wrist(s,at,axis){const B=this.bones[PALM(s)],F=this.bones[FORE(s)];B.position.copy(at);B.quaternion.setFromUnitVectors(run('elbow','wrist',s).applyQuaternion(F.quaternion).normalize(),axis).multiply(F.quaternion)}
 // Puts an empty hand at the end of an arm, in line with it.
 rest(s,elbow,at,want,k=1){
  const {info}=this.gun,w=this.weapon,left=s<0,axis=left?info.leftAxis:info.rightAxis,q=align(axis,left?info.leftBack:info.rightBack,at.clone().sub(elbow),want)
  if(left){const h=this.gun.hand,i=q2.copy(w.quaternion).invert();h.quaternion.slerp(q.premultiply(i),k);h.position.copy(at).sub(w.position).applyQuaternion(i).sub(info.leftWrist.clone().applyQuaternion(h.quaternion))}
  else{w.quaternion.copy(q);w.position.copy(at).sub(info.rightWrist.clone().applyQuaternion(q))}
 }
 // Sets the spine and returns a function that carries points of the resting torso along with it.
 trunk(hip,qh,qc,ql){
  const B=this.bones,rest=REST[HIPS],spine=at('chest').sub(rest).applyQuaternion(qh).add(hip),place=p=>p.clone().sub(REST[CHEST]).applyQuaternion(qc).add(spine)
  B[HIPS].position.copy(hip);B[HIPS].quaternion.copy(qh);B[CHEST].position.copy(spine);B[CHEST].quaternion.copy(qc);B[HEAD].position.copy(place(REST[HEAD]));B[HEAD].quaternion.copy(ql);return place
 }
 leg(s,a,foot,pole,qh,qf){
  const [K,F]=this.reach(a,foot,L.thigh,L.shin,pole);this.limb(THIGH(s),a,K,F,run('hip','knee',s),run('knee','ankle',s),qh);const toe=this.bones[FOOT(s)];toe.position.copy(F);toe.quaternion.copy(qf)
 }
 sight(q,range){this.take(q);wear(this.gun,q.skin);if(this.gun.dress!==(q.gloves||'')){this.gun.dress=q.gloves||'';dress(this.gun.right,q.gloves);dress(this.gun.palm||this.gun.hand,q.gloves)}this.mesh.geometry=bodies(this.team)[range>8?1:0]}
 pose(q,dt,clock,fresh,range){
  this.sight(q,range)
  const ease=(k,to,rate)=>this[k]+=(to-this[k])*(fresh?1:1-Math.exp(-rate*dt)),root=this.root,kind=this.kind,long=kind==='long',bare=kind==='empty',{meta,rightWrist,leftWrist,rightAxis,leftAxis,mag,feed,gripWrist}=this.gun.info,show=q.idle
  // Movement, seen from the player's own facing.
  const to=V(q.x,q.y,q.z),old=root.position.clone(),jump=fresh||to.distanceTo(old)>2;root.position.copy(to)
  const spun=fresh?0:wrap(q.yaw+root.rotation.y);root.rotation.y=-q.yaw
  if(fresh){this.lag=0;this.dead=0;this.move.set(0,0,0);this.hp=q.hp;this.drawn=9;this.flinch=this.kick=0;this.land=9}
  const going=jump?V(0,0,0):root.position.clone().sub(old).divideScalar(Math.max(dt,.004)).setY(0).applyAxisAngle(Y,q.yaw);this.move.lerp(going,1-Math.exp(-12*dt))
  const speed=Math.min(8.6,this.move.length()),dir=speed>.2?this.move.clone().normalize():V(0,0,-1),on=smooth(speed/1.1)
  if(this.air>.5&&q.ground)this.land=0
  ease('crouch',q.sit??(q.duck?1:0),q.sit===undefined?14:40);ease('busy',q.reload?1:0,10);ease('air',q.ground?0:1,q.ground?20:12);this.land+=dt;this.drawn+=dt
  this.pull=q.pin?this.pull+dt:0;this.hurl+=dt;this.swing+=dt;this.kick*=Math.exp(-15*dt);if(q.hp<this.hp)this.flinch=1;this.hp=q.hp;this.flinch*=Math.exp(-7*dt)
  const c=this.crouch,air=this.air,fast=clamp((speed-2.6)/4,0,1)*(1-c),aim=clamp(q.pitch,-1.3,1.3),breath=Math.sin(clock*1.75+(q.id||0)*1.7)
  // Steps: a foot stays put while the body passes over it, then swings to the front.
  const plant=mix(.62,.44,fast),span=Math.min(.8,.32+speed*.075)*(1-.3*c);if(speed>.15)this.step=(this.step+speed*plant/span*dt)%1
  // Hips turn towards travel, and backpedal instead of spinning round. Standing still, the feet stay
  // planted while you look around, then shuffle to catch up.
  let way=Math.atan2(dir.x,-dir.z);const back=Math.abs(way)>1.85;if(back)way=wrap(way+Math.PI)
  this.lag=wrap(this.lag-spun);if(speed>.35){this.lag+=(way*.5-this.lag)*(1-Math.exp(-10*dt));this.shuffle=0}
  else{if(Math.abs(this.lag)>.75)this.shuffle=1;if(this.shuffle){this.lag*=Math.exp(-7*dt);this.shuffle=Math.abs(this.lag)>.07?this.shuffle+dt*9:0}}
  this.lag=clamp(this.lag,-1.15,1.15)
  const beat=TAU*this.step,dip=this.land<.42?Math.sin(this.land/.42*Math.PI)*(1-this.land)*.13:0,bob=mix(.012,-.026,fast)*Math.cos(2*beat-TAU*plant)*on*(1-c*.6)
  // Hips and spine. A long weapon turns the body side-on so both arms reach it.
  const turn=long?-.64:kind==='pistol'?-.12:bare?0:-.3,lean=mix((bare?.03:.1)+.15*fast*(back?-.2:1),.46,c)-aim*(bare?.12:.3)+dip*1.2-.1*this.flinch-.05*this.kick
  const hip=V(.012*Math.sin(clock*.6+(q.id||0))*(1-on),mix(bare?.945:.928,.45,c)-.03*fast+bob+.03*air-dip-.012*Math.abs(this.lag),mix(.015,.15,c)+Math.max(0,lean)*.09);if(show)hip.x+=show.shift
  const qh=turned(Y,turn*.35-this.lag*.8+.13*Math.cos(beat+Math.PI)*on*(back?-1:1)*(1-c*.6),Z,.045*Math.sin(beat-TAU*plant*.5)*on*(1-c),X,-lean*.35)
  const qc=turned(Y,turn-(bare?.12*Math.cos(beat+Math.PI)*on:0)-this.lag*.12,Z,-this.move.x*.011-.05*this.flinch,X,-lean-.006*breath,...(show?[Y,show.turn,X,show.bow,Z,show.tip]:[]))
  const place=this.trunk(hip,qh,qc,turned(Y,long?-.05:0,X,aim*.8-(long?.13:kind==='pistol'?.06:0)*(1-this.busy)-.14*this.flinch-.3*dip,Z,long?-.2*(1-this.busy*.6):0));if(show)this.bones[HEAD].quaternion.copy(turned(Y,show.look[0],X,show.look[1],Z,show.look[2]))
  // Weapon, held relative to the shoulders and always pointing where the player looks.
  const w=this.weapon,hand=this.gun.hand,rise=V(0,.0045*breath+(show?.shrug||0),0),SL=place(at('shoulder',-1)).add(rise),SR=place(at('shoulder',1)).add(rise);let left,right
  hand.position.set(0,0,0);hand.quaternion.identity()
  if(bare){
   // Arms hang and swing against the legs, bending as the pace picks up.
   const arms=[-1,1].map(s=>{const f=Math.cos(beat+(s>0?0:Math.PI))*on*(back?-.6:1);return V(s*(.095+.02*fast),-.485+.15*fast+.05*c+.05*Math.max(0,f)*(1+fast),-.05-.14*fast-f*(.1+.15*fast)-.12*c).applyAxisAngle(Y,-this.lag*.3).add(s<0?SL:SR)})
   right=arms[1];left=arms[0]
  }else{
   const qa=turned(X,aim),spot=this.at.clone(),tilt=new T.Quaternion(),t=q.reload?1-q.reload/GUNS[q.gun].reload:0,b=this.busy
   if(show)spot.add(show.spot);spot.y+=.0055*breath+bob*.35-dip*.3;spot.x+=.006*Math.sin(beat)*on;spot.z+=.035*this.kick
   tilt.setFromEuler(new T.Euler(.32*b+.05*this.kick,.22*b,-.42*b));spot.add(V(-.02,-.05,.02).multiplyScalar(b))
   // A weapon just taken out comes up from the hip.
   const low=1-smooth(this.drawn/.32);if(low){spot.add(V(.02,-.2,.07).multiplyScalar(low));tilt.multiply(q1.setFromAxisAngle(X,-.6*low))}
   if(kind==='knife'){const s=this.swing<.4?Math.sin(this.swing/.4*Math.PI):0;spot.add(V(-.16*s,.12*s,-.16*s));tilt.setFromEuler(new T.Euler(-.42-.5*s,.12+.3*s,.12+.9*s))}
   if(kind==='nade'){
    // Pull the pin at the chest, wind up beside the head, then follow through.
    const up=smooth((this.pull-.2)/.25),go=this.hurl<.5?this.hurl/.5:1
    if(go<1)spot.copy(track(go,q.low?[[0,V(.24,-.34,-.1)],[.35,V(.16,-.1,-.5)],[1,this.at]]:[[0,V(.24,.2,.02)],[.3,V(.1,.1,-.5)],[.6,V(-.02,-.25,-.36)],[1,this.at]]))
    else if(this.pull)spot.lerp(q.low?V(.24,-.34,-.1):V(.24,.2,.02),up).add(V(-.1,0,.02).multiplyScalar(smooth(this.pull/.14)*(1-up)))
    tilt.setFromEuler(new T.Euler(q.low?-.4*up:.5*up,0,.1));this.gun.root.children[0].visible=q.bag?.[5]?.ammo!==0
   }
   if(show)tilt.premultiply(q1.setFromEuler(show.tilt))
   w.position.copy(place(V(0,1.43,0))).add(spot.applyQuaternion(qa))
   // Looking down brings the stock into the vest, so the weapon moves out to clear it.
   if(long){const down=Math.max(0,-aim);w.position.add(V(.01,.04*down,-.02-.2*down))}
   w.quaternion.copy(qa).multiply(tilt)
   // Hands go where the weapon's own hands are. The left one also works the magazine.
   const world=p=>p.clone().applyQuaternion(w.quaternion).add(w.position);right=world(rightWrist)
   const move=feed&&t>0?transfer(feed,t,GUNS[q.gun].reload):null
   this.gun.load?.(move)
   const carrying=move&&!meta.twin&&move.k>.5
   if(meta.twin)hand.position.x=-.2
   else if(!meta.hold){
    // The empty hand is held up in front, palm in. It pulls a grenade's pin, then points where the throw goes.
    const pin=kind==='nade'&&this.pull?smooth(this.pull/.12)*(1-smooth((this.pull-.2)/.3)):0,wind=kind==='nade'&&this.pull?smooth((this.pull-.3)/.3):0
    left=place(V(0,1.43,0)).add(V(kind==='nade'?-.17:-.15,-.2+.12*wind,-.31-.12*wind).add(rise)).lerp(world(leftWrist.clone().add(V(0,.05,0))),pin)
   }else if(move){
    hand.position.copy(move.hand)
    if(carrying)hand.quaternion.copy(move.rotation)
    else hand.position.sub(feed.home)
   }else if(b>.01&&t>0){
    const m=mag?V((mag[2]||0)/100-.02,mag[1]/100+.02,-mag[0]/100):V(-.02,-.1,-.05),h=V(meta.hold[2]==='wrap'?-.02:0,meta.hold[1]/100,-meta.hold[0]/100),belt=V(-.14,-.34,.02)
    hand.position.copy(track(t,[[0,ZERO],[.15,m.clone().sub(h)],[.22,m.clone().sub(h).add(V(-.02,-.09,0))],[.38,belt],[.46,belt],[.6,m.clone().sub(h)],[.78,ZERO]]))
   }
   if(meta.hold||meta.twin)left=world((carrying?gripWrist.clone().applyQuaternion(hand.quaternion):leftWrist.clone()).add(hand.position))
   // Slide a far support hand back along the weapon if the arm would come up short.
   const span=SL.distanceTo.bind(SL),full=L.arm+L.fore;for(let i=0;(meta.hold||meta.twin)&&!carrying&&i<14&&span(left)>(long&&i<7?full*.93:full-.006);i++){hand.position.z+=.012;left=world(leftWrist.clone().add(hand.position))}
   // On the menu the free hand can let go to do something else.
   if(show?.off>0){const k=show.off;left.lerp(place(show.hand.clone()),k).add(V(-.05,-.05,-.05).multiplyScalar(Math.sin(k*Math.PI)))}
  }
  this.gun.relax?.(show&&meta.hold?show.off:0)
  for(const [s,S,W,i] of [[-1,SL,left,ARM(-1)],[1,SR,right,ARM(1)]]){
   // Elbows swing to where the wrist stays straight, as long as that is somewhere an elbow can go.
   const free=bare||s<0&&!meta.hold&&!meta.twin,off=s<0?show?.off||0:0,axis=()=>s>0?rightAxis.clone().applyQuaternion(w.quaternion):leftAxis.clone().applyQuaternion(hand.quaternion).applyQuaternion(w.quaternion)
   const pole=bare?V(s*.35,-.25,1):s<0?V(-.4,-.95,.12):V(kind==='nade'&&this.pull>.3&&!q.low?.9:.46,-.9,.26);if(!free)pole.addScaledVector(axis(),-1.5*(1-off))
   const [E,H]=this.reach(S,W,L.arm,L.fore,pole);this.limb(i,S,E,H,run('shoulder','elbow',s),run('elbow','wrist',s),qc)
   if(free)this.rest(s,E,H,bare?V(s,.05,-.3):off?V(-.7,.35,-.6).lerp(show.palm,off):V(-.7,.35,-.6));else if(off)this.rest(s,E,H,show.palm,off)
   this.wrist(s,H,axis())
  }
  const twist=turned(Y,-this.lag),heading=back?-1:1
  for(const s of [-1,1]){
   const f=(this.step+(s>0?.5:0))%1,down=f<plant,u=down?f/plant:(f-plant)/(1-plant),a=REST[THIGH(s)].clone().sub(REST[HIPS]).applyQuaternion(qh).add(hip)
   const stand=V(s*mix(bare?.105:.128,.13,c),.095,long?s*.13:s*.06).applyQuaternion(twist),kneel=s<0?V(-.13,.095,-.2):V(.15,.13,.33),foot=stand.lerp(kneel,c*(1-on*.6))
   // Along the ground while planted, then up and forward. Heels strike first and toes leave last.
   const along=down?span*(.42-u):span*(-.58+smooth(u)),lift=down?.075*smooth((u-.66)/.34)*(1-c*.5):mix(mix(.085,.2,fast),.06,c)*Math.sin(Math.PI*u**.8)+.075*(1-smooth(u*2.2))*(1-c*.5)
   const g=dir.clone().multiplyScalar(along).add(V(s*mix(.095,.06,fast),.095+lift,.02));foot.lerp(V(mix(g.x,foot.x+g.x*.8,c),g.y,mix(g.z,foot.z*.4+g.z,c)),on)
   if(this.shuffle)foot.y+=.05*Math.max(0,Math.sin(this.shuffle+(s>0?Math.PI:0)))
   foot.lerp(V(s*.12,hip.y-.7+(s>0?.1:0),.08+s*.12),air)
   const roll=(down?.3*(1-smooth(u/.16))-.62*smooth((u-.62)/.38):mix(-.62,.3,smooth(u*1.15)))*on*heading*(1-c*.5)*(1-air)
   this.feet[s>0?1:0].copy(foot);this.leg(s,a,foot,V(s*mix(.14,.35,c),0,-1).applyQuaternion(twist),qh,turned(Y,-s*.17-this.lag+turn*.25*(1-on),X,roll-(s>0?1:0)*c*(1-on)*.85-.4*air))
  }
  return this
 }
 // A player who was just killed: the knees give way, then the body goes down and stays there.
 collapse(q,dt,range){
  if(!this.dead){this.way=(q.id*7+q.d*3)%5<2?-1:1;this.start=this.feet.map(f=>f.clone());this.twist=((q.id*5+q.d)%7/7-.5)*.9;const a=this.bones[HIPS];this.from=a.position.clone()}
  this.dead+=dt;this.sight(q,range);this.gun.load?.(null);this.gun.hand.quaternion.identity()
  if(this.dead>1.7&&this.rested===range>8)return
  this.rested=this.dead>1.7?range>8:null
  const t=this.dead,d=this.way,k=smooth(t/.38),n=smooth((t-.2)/.62),settle=t>.82?.02*Math.sin((t-.82)*17)*Math.exp(-(t-.82)*7):0
  this.root.position.y+=(q.y-this.root.position.y)*(1-Math.exp(-14*dt))
  const hip=V(this.from.x+.1*this.twist*n,mix(mix(this.from.y,.56,k),d>0?.14:.145,n)+settle,mix(this.from.z+.08*k,d*.3,n)),face=turned(Y,this.twist*n),flat=1.5*n
  const qh=turned(Y,this.twist*n,X,d*flat-.15*k*(1-n)),qc=turned(Y,this.twist*1.25*n,X,d*(1.53*n+.06)-.42*k*(1-n),Z,.08*n),place=this.trunk(hip,qh,qc,turned(Y,this.twist*1.2*n+.55*n,X,d*(d>0?1.45:1.2)*n-.35*k*(1-n)))
  for(const s of [-1,1]){
   const i=s>0?1:0,a=REST[THIGH(s)].clone().sub(REST[HIPS]).applyQuaternion(qh).add(hip),end=V(s*(.16+.05*s),d>0?.075:.1,-d*(s>0?.4:.3)).applyQuaternion(face)
   const foot=this.start[i].clone().setY(mix(this.start[i].y,.095,k)).lerp(end,n);this.leg(s,a,foot,V(s*(.25+.7*n),d>0?.9*n:-.2*n,-1).applyQuaternion(face),qh,turned(Y,this.twist*n-s*(.2+.35*n),X,d>0?.75*n:-1.35*n))
  }
  const S=[-1,1].map(s=>place(at('shoulder',s))),hang=s=>V(s*.16,-.42,-.16),ends=[-1,1].map((s,i)=>{const o=V(s*(s>0?.4:.33),0,d*(s>0?.16:-.2)).applyQuaternion(face).add(S[i]);o.y=.05;return hang(s).add(S[i]).lerp(o,n)}),{rightWrist,rightAxis,leftAxis}=this.gun.info,w=this.weapon
  ends.forEach(e=>{e.y=Math.max(.045,e.y)})
  const [EL,HL]=this.reach(S[0],ends[0],L.arm,L.fore,V(-.6,.2*n,.5)),[ER,HR]=this.reach(S[1],ends[1],L.arm,L.fore,V(.6,.2*n,.5))
  this.limb(ARM(-1),S[0],EL,HL,run('shoulder','elbow',-1),run('elbow','wrist',-1),qc);this.limb(ARM(1),S[1],ER,HR,run('shoulder','elbow',1),run('elbow','wrist',1),qc);const bare=this.kind==='empty'
  // The weapon ends up on its side, still in the open hand. Empty hands lie in line with the arms.
  if(bare)this.rest(1,ER,HR,V(.3,1,0));else{w.quaternion.copy(turned(Y,-.7*n+this.twist*n,X,-.9*k*(1-n),Z,-1.45*n));w.position.copy(HR).sub(rightWrist.clone().applyQuaternion(w.quaternion));if(n>.5)w.position.y=Math.max(w.position.y,mix(w.position.y,.045,(n-.5)*2))}
  this.rest(-1,EL,HL,V(-.3,1,0));this.wrist(1,HR,rightAxis.clone().applyQuaternion(w.quaternion));this.wrist(-1,HL,leftAxis.clone().applyQuaternion(this.gun.hand.quaternion).applyQuaternion(w.quaternion))
 }
}

