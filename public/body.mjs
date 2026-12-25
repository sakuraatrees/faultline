// Player models: a Raider in a rolled-up checked shirt, tan plate vest and knitted balaclava, and a Warden
// in navy with a gas mask, a loaded assault vest and a climbing harness. Clothes are smooth surfaces grown from simple volumes, gear is
// built with the weapon kit, and one skinned mesh per player bends with a small skeleton.
// Model space is metres with the feet at 0, facing -z. Side -1 is left, 1 is right.
import {T,V,as,shape,batch,rand,clamp,texture} from './kit.mjs'
import {Rig} from './rig.mjs'
import {GUNS} from './weapons.mjs'
import {distant,modelOf,wear,dress,transfer} from './guns.mjs'
import {cap,ell,block,blend,carve,both,surface} from './volume.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,len=(a,b,c)=>Math.sqrt(a*a+b*b+c*c)
const HIPS=0,CHEST=1,HEAD=2,ARM=s=>s<0?3:5,FORE=s=>s<0?4:6,THIGH=s=>s<0?7:10,SHIN=s=>s<0?8:11,FOOT=s=>s<0?9:12
// Joints of the resting pose the clothes are modelled in.
const J={hips:[0,.96,0],chest:[0,1.06,0],head:[0,1.5,.012],shoulder:[.202,1.418,.012],elbow:[.349,1.208,-.06],wrist:[.292,1.163,-.312],hip:[.101,.92,0],knee:[.119,.505,-.02],ankle:[.124,.095,.012]}
const at=(k,s=1)=>V(J[k][0]*s,J[k][1],J[k][2])
// Cloth folds. Loose cloth bulges between sharp creases, and the creases wander and fork.
const crease=(x,y,z,k)=>Math.sin(y*k+Math.sin(x*k*.6+z*k*.5)*1.6)*.5+Math.sin(y*k*1.9+x*k*1.2-z*k)*.3
const rumple=(u,x,y,z,k)=>{const w=Math.sin(x*13+y*7)*.9+Math.sin(z*17-y*9+1.3)*.8,a=Math.abs(Math.sin(u*k+w+Math.sin((x-z)*21)*.55)),b=Math.abs(Math.sin(u*k*1.73-w*1.4+(x+z)*11+.7));return a*.68+b*.42-.66}
const near=(y,at,w)=>Math.exp(-(((y-at)/w)**2))
// The larger of two distances with the edge between them rounded off.
const trim=(k,a,b)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4}
const LOOK=[
 {coat:0x978881,pants:0x3e3f30,boot:0x4a3823,gear:0x7b7258,strap:0x1c1d1b,mask:0x3a412b,skin:0xa27a62,pouch:0x665d45,camo:[.45,.5]},
 {coat:0x1f2430,pants:0x1b1e26,boot:0x17181a,gear:0x413f36,strap:0x1b1c1b,mask:0x1d2026,skin:0xcf9d7b,pouch:0x4b483c,camo:[.5,.5]}
]
export function volumes(team){
 const S=J.shoulder,E=J.elbow,W=J.wrist,torso=blend(.075,ell(0,.985,.01,.2,.118,.15),ell(0,1.11,.0,.196,.17,.149),ell(0,1.275,.004,.214,.185,.15),cap([-.156,1.408,.014],[.156,1.408,.014],.073),cap([0,1.42,.016],[0,1.5,.008],.083,.075),
  // Chest, shoulder blades, the broad back muscles and the slope from neck to shoulder.
  both(ell(.084,1.322,-.068,.1,.082,.072)),both(ell(.098,1.33,.07,.105,.12,.067)),both(ell(.142,1.24,.034,.08,.135,.088)),both(cap([.045,1.486,.02],[.176,1.43,.014],.054,.052)))
 const mid=[S[0]+(E[0]-S[0])*.45+.004,S[1]+(E[1]-S[1])*.45,S[2]+(E[2]-S[2])*.45-.013],belly=[E[0]+(W[0]-E[0])*.26,E[1]+(W[1]-E[1])*.26,E[2]+(W[2]-E[2])*.26]
 const arm=both(blend(.045,ell(.217,1.402,.012,.084,.092,.09),cap(S,E,.075,.061),ell(...mid,.073,.09,.077),ell(mid[0]+.004,mid[1]-.004,mid[2]+.03,.064,.085,.062),cap(E,W,.063,.043),ell(...belly,.067,.065,.086)))
 // How far along the forearm a point is. A Raider's sleeves stop just below the elbow.
 const F=[W[0]-E[0],W[1]-E[1],W[2]-E[2]],n=len(...F),past=(x,y,z)=>Math.min(((x-E[0])*F[0]+(y-E[1])*F[1]+(z-E[2])*F[2])/n,(len(x-E[0],y-E[1],z-E[2])<.3?1:-1)),U=[E[0]-S[0],E[1]-S[1],E[2]-S[2]],m=len(...U),along=(x,y,z)=>((x-E[0])*U[0]+(y-E[1])*U[1]+(z-E[2])*U[2])/m
 const coat=(x,y,z)=>{
  const a=arm(x,y,z),b=torso(x,y,z);if(Math.min(a,b)>.06)return Math.min(a,b)-.02
  const h=Math.max(.05-Math.abs(a-b),0)/.05,ax=Math.abs(x),bend=Math.exp(-((len(ax-E[0],y-E[1],z-E[2])/.095)**2)),top=Math.exp(-((len(ax-S[0]-.01,y-S[1]+.075,z-S[2])/.075)**2))
  const roll=team?-1:past(ax,y,z)-.072,q=past(ax,y,z),u=q>0?q:along(ax,y,z),hem=smooth((1.09-y)/.1)
  // Sleeves stack up round the elbow and pull into the armpit. The hem blouses over the belt.
  const folds=a<b?(.0042+.0078*bend+.0045*top)*rumple(u,ax,y,z,46):(.0022+.0062*hem)*rumple(hem>.2?Math.atan2(x,-z)*.17:y,x,y*.6,z,38)
  return Math.max(roll,Math.min(a,b)-h*h*.0125-folds-(b<a?.015*hem:0)-.003+.04*smooth((1.018-y)/.034),.922+.006*Math.sin(x*21+z*9)-y)
 }
 // Thigh, kneecap and calf, with cargo pockets and the hems gathered over the boots.
 const leg=both(blend(.05,cap([.113,.92,.002],[.127,.505,-.018],.118,.093),cap([.122,.84,-.03],[.127,.6,-.036],.097,.077),ell(.137,.73,.03,.092,.17,.09),cap([.127,.505,-.018],[.13,.095,.012],.088,.07),ell(.132,.375,.034,.083,.13,.088),ell(.133,.225,.012,.083,.052,.088)))
 const seat=blend(.05,ell(0,.95,.008,.196,.11,.148),both(ell(.09,.9,.05,.106,.12,.102))),pocket=both(blend(.01,block(.217,.632,.004,.026,.07,.064,.018),block(.223,.686,.004,.026,.022,.068,.01)))
 const trousers=blend(.05,leg,seat),cargo=blend(.012,trousers,pocket),pants=(x,y,z)=>{const d=cargo(x,y,z);if(d>.05)return d-.015
  // Heavy cloth: it stacks above the boots, bunches behind the knees and pulls from the crotch.
  const ax=Math.abs(x),knee=near(y,.5,.085)*(.45+.75*smooth((z+.05)/.09)),stack=near(y,.215,.075),pull=near(y,.85,.07)*smooth((.17-ax)/.1+.2),fold=(.0026+.0082*knee+.0105*stack+.0055*pull)*rumple(y+(.35*ax-.12*z)*(pull+.3),x,y,z,36+14*stack)
  // The waist ends under the belt, so it never shows over the coat.
  return Math.max(y-.992,d-(team?.002:.007+.006*near(y,.33,.13)+.003*near(y,.66,.1))-fold-.012*near(y,.2,.035)+.0025*near(z,.004,.004)*smooth((ax-.12)/.05))}
 const foot=blend(.028,cap([.127,.27,.02],[.125,.1,.014],.066,.06),ell(.125,.06,.03,.054,.064,.06),cap([.126,.094,-.014],[.13,.06,-.112],.054,.045),ell(.132,.052,-.142,.057,.047,.068))
 const boots=both((x,y,z)=>{
  const d=foot(x,y,z)
  return Math.max(d+.0022*Math.sin(y*150+Math.sin(x*60)*.6)*near(y,.15,.05)-.0025*near(z,-.118,.006)*smooth((.1-y)/.03),.02-y)
 })
 // The rubber sole follows the boot's outline, a little wider, with a raised heel.
 const sole=both((x,y,z)=>trim(.007,Math.min(foot(x,.05,z),foot(x,.036,z))-.0075,Math.max(y-.034,.011*near(z,-.018,.022)-y)))
 const skull=blend(.026,ell(0,1.662,.014,.076,.093,.096),ell(0,1.618,-.03,.057,.07,.06),both(cap([.046,1.592,-.012],[.017,1.56,-.066],.021,.019)),both(ell(.077,1.628,.014,.01,.028,.019)),cap([0,1.46,.018],[0,1.57,.018],.076,.068),both(cap([.03,1.47,-.02],[.058,1.59,.03],.03,.024)))
 const face=both(carve(.02,blend(.014,skull,cap([0,1.645,-.088],[0,1.606,-.104],.0085,.0135),cap([.012,1.664,-.084],[.045,1.66,-.074],.0095,.007),ell(.045,1.608,-.058,.022,.018,.02)),ell(.0315,1.6425,-.095,.0165,.011,.013)))
 return {seat,past,along,torso,arm,coat,pants,boots,sole,trousers,skull,face}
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
   if(abs(vSurf.z-.45)<.02){vec3 P=vec3(abs(vAt.x)-.202,vAt.y-1.418,vAt.z-.012);float sleeve=step(.45,vSurf.z),turn=atan(dot(P,vec3(.806,.563,-.186)),dot(P,vec3(-.119,.462,.879)));
    vec2 q=mix(vec2(atan(vAt.x,-vAt.z)*.1738,vAt.y),vec2(turn*.0735,dot(P,vec3(.560,-.800,-.274))),sleeve)/.042;diffuseColor.rgb*=1.-.4*smoothstep(.003,.0,abs(vSurf.z-.45));vec2 a=smoothstep(.3,.36,abs(fract(q)-.5)),b=smoothstep(.42,.46,abs(fract(q*2.+.25)-.5));diffuseColor.rgb*=mix(vec3(1.12,1.08,1.06),vec3(.62,.5,.5),.5*(a.x+a.y))*(1.-.18*(b.x+b.y));}
   float knit=step(abs(vSurf.z-.52),.01),wale=atan(vAt.x,-vAt.z+.02)*40.,soft=knit*(1.-smoothstep(.5,1.5,fwidth(wale)))*smoothstep(1.77,1.72,vAt.y);
   if(knit>.5)diffuseColor.rgb*=mix(.98,(.72+.42*abs(sin(wale)))*(.86+.18*abs(sin(vAt.y*560.+abs(sin(wale))*1.5))),soft);
   if(vSurf.z>.03&&vSurf.z<.1){diffuseColor.rgb*=mix(vec3(1.06,.94,.9),vec3(.94,1.,1.),wide.r)*mix(.9,1.06,thread);}
   // Dust on boots and lower legs, and cloth faded where it rubs.
   float low=smoothstep(.62,.02,vAt.y);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.165,.12),low*low*smoothstep(.35,.8,wide.r)*.42*step(vSurf.x,.1));
   vec3 fz=texture2D(folds,vAt.zy*2.6).rgb,fy=texture2D(folds,vAt.xz*2.6).rgb,fx=texture2D(folds,vAt.xy*2.6).rgb;
   // Cloth gathers at the joints and lies flatter between them.
   vec4 joint=vec4(vAt.y-.49,vAt.y-.22,vAt.y-.86,length(vec3(abs(vAt.x)-.335,vAt.y-1.21,vAt.z+.07)))/vec4(.11,.07,.08,.12);joint=exp(-joint*joint);vec3 cz=texture2D(folds,vAt.zy*8.3+.37).rgb,cy=texture2D(folds,vAt.xz*8.3+.37).rgb,cx=texture2D(folds,vAt.xy*8.3+.37).rgb;float bunch=.55+.6*max(max(joint.x,joint.y),max(joint.z,joint.w));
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
 const c=LOOK[team],{seat,past,torso,arm,coat,pants,boots,sole,trousers,skull,face}=volumes(team),k=coarse?1.62:.84,out={p:[],n:[],c:[],s:[],b:[],w:[],i:[]},C=new T.Color()
 const all=(x,y,z)=>Math.min(coat(x,y,z),pants(x,y,z),boots(x,y,z),skull(x,y,z)-.01)
 // Creases and undersides darken by how close other surfaces are.
 const add=(m,color,surf,bones,ao=true)=>{
  const base=out.p.length/3
  for(let i=0;i<m.p.length;i+=3){
   const [x,y,z]=[m.p[i],m.p[i+1],m.p[i+2]],[a,b,d]=[m.n[i],m.n[i+1],m.n[i+2]],list=typeof bones==='function'?bones(x,y,z):[[bones,1]]
   C.set(typeof color==='function'?color(x,y,z):color);let q=1;if(ao)q=.45+.55*clamp((all(x+a*.055,y+b*.055,z+d*.055)+.012)/.055,0,1)
   out.p.push(x,y,z);out.n.push(a,b,d);out.c.push(C.r*q,C.g*q,C.b*q);out.s.push(...typeof surf==='function'?surf(x,y,z):surf)
   for(let j=0;j<4;j++){out.b.push(list[j]?.[0]||0);out.w.push(list[j]?.[1]||0)}
  }
  for(const i of m.idx)out.i.push(base+i)
 }
 // Drops the part of the shirt nobody can see under a vest.
 const under=(end,f)=>{const seen=[],P=out.p,far=i=>f(P[i*3],P[i*3+1],P[i*3+2])<-.014;for(let i=0;i<end;i+=3)if(!far(out.i[i])||!far(out.i[i+1])||!far(out.i[i+2]))seen.push(out.i[i],out.i[i+1],out.i[i+2]);out.i=seen.concat(out.i.slice(end))}
 const upper=(x,y,z)=>{const h=smooth((y-.99)/.14);return [[HIPS,1-h],[CHEST,h]]}
 const lower=(x,y)=>{const s=smooth((x+.022)/.044),t=1-smooth((y-.83)/.13),f=1-smooth((y-.45)/.11);return [[HIPS,1-t],[THIGH(-1),t*(1-s)*(1-f)],[THIGH(1),t*s*(1-f)],...(f>.001?[[SHIN(x<0?-1:1),t*f]]:[])]}
 const S=J.shoulder,E=J.elbow,W=J.wrist,one=cap(S,E,.075,.058),two=cap(E,W,.06,.043)
 add(surface(coat,[-.46,.46,.9,1.54,-.38,.22],.0198*k),c.coat,team?[0,.95,c.camo[0]]:(x,y,z)=>[0,.95,arm(x,y,z)<torso(x,y,z)?.46:.44],(x,y,z)=>{
  const s=x<0?-1:1,ax=Math.abs(x),w=smooth((torso(x,y,z)-arm(x,y,z))/.075+.42),f=smooth((one(ax,y,z)-two(ax,y,z))/.06+.5),[h,q]=upper(x,y,z)
  if(y<.965&&ax<.25){const k=.42*smooth((.965-y)/.045),t=smooth((x+.05)/.1);return [[HIPS,1-k],[THIGH(-1),k*(1-t)],[THIGH(1),k*t]]}
  return w<.01?[h,q]:[[CHEST,1-w],[ARM(s),w*(1-f)],[FORE(s),w*f]]
 })
 const shirt=out.i.length
 add(surface(pants,[-.3,.3,.13,1.05,-.22,.24],.0205*k),c.pants,[0,.95,c.camo[1]],lower)
 const tread=(x,y)=>{const s=x<0?-1:1,f=1-smooth((y-.085)/.06);return [[SHIN(s),1-f],[FOOT(s),f]]}
 // Leather with a darker toe cap and ankle panel.
 add(surface(boots,[-.24,.24,-.01,.3,-.25,.14],coarse?.028:.0138),(x,y,z)=>new T.Color(c.boot).multiplyScalar(z<-.12||y<.05&&z>.02?.62:y>.1&&z>-.012?.82:1),[0,.58,.12],tread)
 add(surface(sole,[-.24,.24,-.012,.05,-.25,.14],coarse?.021:.0102),0x141516,[0,.92,0],tread)
 // Knee pads wrap the leg, with a hard cap and two straps.
 const cup=(a,b,d,grow)=>both((x,y,z)=>{const e=trousers(x,y,z)-grow,f=block(.127,.507,-.118,a,b,d,a*.55)(x,y,z)+.05*Math.max(0,Math.abs(x-.127)-a*.6),h=Math.max(.012-Math.abs(e-f),0)/.012;return Math.max(e,f)+h*h*.003}),band=both((x,y,z)=>trim(.008,Math.min(trousers(x,y,z)-.013,pants(x,y,z)-.004),Math.min(Math.abs(y-.555),Math.abs(y-.458))-.015))
 const knee=x=>SHIN(x<0?-1:1)
 if(team){add(surface(cup(.08,.098,.095,.027),[-.26,.26,.38,.63,-.26,.05],.0165*(coarse?k:1)),0x3a382e,[0,.86,.3],x=>[[knee(x),1]]);add(surface((x,y,z)=>cup(.058,.07,.088,.038)(x,y,z)+.004*near(Math.abs(y-.507),.024,.005),[-.23,.23,.42,.6,-.26,.0],.0135*(coarse?k:1)),0x5d594b,[0,.62,0],x=>[[knee(x),1]])}
 if(team&&!coarse)add(surface(band,[-.26,.26,.42,.6,-.17,.15],.0108),c.strap,[0,.85,.3],lower)
 // Head: skin shows only where the mask leaves the eyes free.
 const slot=team?()=>1:both(blend(.004,ell(.032,1.6435,-.09,.0225,.0135,.08),ell(.012,1.584,-.1,.02,.0085,.06))),mask=team
  // A Warden's cloth hood, open at the front for the gas mask and gathered at the neck.
  ?carve(.012,(()=>{const d=blend(.04,ell(0,1.666,.02,.094,.107,.113),ell(0,1.6,.022,.086,.08,.096),cap([0,1.45,.016],[0,1.56,.02],.097,.086));return (x,y,z)=>d(x,y,z)-(.0022+.006*near(y,1.52,.05))*rumple(y+.25*z,x,y,z,52)+.0022*near(x,0,.0035)*smooth((y-1.6)/.05)})(),ell(0,1.622,-.09,.071,.086,.092))
  :carve(.004,(x,y,z)=>Math.min(skull(x,y,z),face(x,y,z))-.0088-.0008*crease(x,y,z,60)-.0055*near(y,1.505,.045)*(.6+Math.abs(Math.sin(y*95+Math.sin(x*22+z*16)*.8))),slot)
 const neck=(x,y)=>{const h=smooth((y-1.47)/.07);return [[CHEST,1-h],[HEAD,h]]}
 if(!team)add(surface(face,[-.082,.082,1.565,1.678,-.14,.0],coarse?.012:.006),(x,y)=>y<1.596?0x7d5447:c.skin,[0,.52,.06],HEAD,false)
 add(surface(mask,[-.125,.125,1.42,1.8,-.15,.155],coarse?.021:.0104),c.mask,team?[0,.94,.4]:[0,.96,.52],neck)
 // Gear shares the torso's shape, so it always lies on the jacket.
 const r=new Rig(),low=coarse;r.low=low;Rig.low=low
 const on=b=>{r.on(String(b));return r}
 const front=(x,y,f=torso,dir=-1)=>{let z=.3*dir;for(let i=0;i<40;i++){const d=f(x,y,z);if(d<.001)break;z-=dir*d}return z}
 const side=(y,z,f)=>{let x=.32;for(let i=0;i<40;i++){const d=f(x,y,z);if(d<.001)break;x-=d}return x*100}
 const pouch=(x,y,w,h,d,color,lift,f=torso,dir=-1)=>{const z=front(x/100,y/100,f,dir)*100+dir*lift,u=-z,o={x,r:1.1,b:.75},a=dir<0?u:u-d,b=dir<0?u+d:u;r.poly('cloth',color,w,[a,y-h/2,b-.3,y-h/2,b,y-h/2+.6,b,y+h/2-2.4,b-.2,y+h/2-2,a,y+h/2],o);r.rect('poly',c.strap,dir<0?b-.5:a-.12,dir<0?b+.12:a+.5,y+h/2-3.4,y+h/2-1.1,w+.25,{x,r:.2});if(!low)r.rect('metal',0x0d0f10,dir<0?b-.2:a-.3,dir<0?b+.3:a+.2,y+h/2-3.6,y+h/2-3,1.6,{x,r:.1,b:.05})}
 try{
  if(team){
   // Assault vest with thick plates, a cummerbund and shoulder straps.
   const plates=(x,y,z)=>{const d=torso(x,y,z)-.05,cut=Math.max(Math.abs(x)-.188+.55*Math.max(0,y-1.33),1.05-y,y-1.432,.024-Math.abs(z-.004)),h=Math.max(.018-Math.abs(d-cut),0)/.018;return Math.max(d,cut)+h*h*.0045}
   const belt=(x,y,z)=>trim(.012,torso(x,y,z)-.036,Math.abs(y-1.135)-.074),straps=both((x,y,z)=>trim(.014,torso(x,y,z)-.036,Math.max(Math.abs(x-.113)-.041,1.36-y)))
   add(surface((x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)),[-.31,.31,1.02,1.6,-.28,.28],coarse?.029:.0142),c.gear,[0,.88,.62],CHEST);under(shirt,(x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)))
   const collar=(x,y,z)=>{const n=cap([0,1.4,.018],[0,1.5,.014],.106,.1)(x,y,z)-.004*Math.sin(y*110+x*9);return trim(.008,Math.max(n,-n-.013),Math.max(y-1.5-.18*z,1.43-y))};add(surface(collar,[-.14,.14,1.42,1.55,-.14,.15],coarse?.022:.011),c.coat,[0,.95,.3],CHEST)
   const vest=(x,y,z)=>torso(x,y,z)-.05
   on(CHEST);for(const x of [-10,0,10])pouch(x,112.5,9,15,5,c.pouch,.1,vest);pouch(8.4,131,8.6,10,3.8,c.pouch,.1,vest);pouch(0,122,23,27,5.6,c.pouch,.1,vest,1);if(!low){pouch(0,115,17,11,2.4,c.pouch,5.5,vest,1);
    // Pouches on the flanks.
    for(const s of [-1,1]){const x=side(1.135,.02,belt);r.poly('cloth',c.pouch,3.6,[-7,106,-7,119,4,119,4,106],{x:s*(x+1.6),r:1.2,b:.8}).rect('poly',c.strap,-2.6,-.4,105.6,119.3,3.9,{x:s*(x+1.6),r:.2})}}
   // A radio in its holder, a coiled lead and a tan sling hook.
   const z=-front(-.082,1.325,vest)*100;r.rect('rubber',0x3a3a30,z-.2,z+3,125,133.5,6.4,{x:-8.4,r:.6,b:.4}).rect('rubber',0x0d0e10,z+.4,z+2.4,133,138,4.2,{x:-8.4,r:.4}).limb('rubber',0x0a0b0c,[z+1.2,137,-9.8],[z-.2,151,-10.8],.35).sweep('rubber',0x0b0c0e,[[z+1,136,-7],[z-.4,143,-7.8],[z-6.6,150,-8.6]],[.5,.5,.45],{n:6})
   const m=-front(.012,1.28,vest)*100;r.rect('rubber',0xa07c42,m-.3,m+.6,121,136.5,2.6,{x:.6,r:.3}).rect('metal',0x6b6f72,m+.4,m+.95,126,128.6,3.2,{x:.6,r:.3})
   // The gas mask: a rubber face, two round windows, a voice port and a filter to one side.
   const facepiece=(x,y,z)=>{const d=Math.min(skull(x,y,z),face(x,y,z))-.018-.004*near(Math.abs(x),.05,.02)*near(y,1.6,.03),n=ell(0,1.622,-.05,.082,.094,.115)(x,y,z),h=Math.max(.012-Math.abs(d-n),0)/.012;return Math.max(d,n)+h*h*.003}
   add(surface(facepiece,[-.11,.11,1.51,1.74,-.18,.03],coarse?.02:.0094),(x,y,z)=>z>-.034?0x0e1012:0x23272a,[0,.5,0],HEAD)
   on(HEAD)
   for(const s of [-1,1]){
    r.tube('rubber',0x17191b,8.2,10.9,165,3.05,{x:s*3.7,n:22,r2:2.9}).tube('metal',0x3d4246,10.7,11.3,165,2.75,{x:s*3.7,n:22}).ball('glass',0x2b3a42,10.75,165,s*3.7,1.05,2.35,2.35)
    // Straps run back over the hood.
    if(!low)for(const [y0,y1,y2] of [[1.672,1.7,1.712],[1.604,1.612,1.63]]){const wrap=(a,y)=>{let d=.2;for(let i=0;i<30;i++)d-=mask(Math.sin(a)*d,y,.02-Math.cos(a)*d)*.8;d+=.001;return [Math.cos(a)*d*100-2,y*100,s*Math.sin(a)*d*100]};r.sweep('rubber',0x2a2d30,[wrap(.85,y0),wrap(1.3,(y0+y1)/2),wrap(1.8,y1),wrap(2.4,(y1+y2)/2),wrap(3.1,y2)],[.5,.62,.62,.62,.62],{n:6})}
   }
   r.tube('rubber',0x1b1d1f,9.4,14.4,157.8,3.5,{n:22,r2:2.9}).tube('metal',0x32363a,14.2,15.4,157.8,2.75,{n:22}).tube('metal',0x0c0d0e,15.3,15.5,157.8,2,{n:18})
   if(!low)for(let i=0;i<5;i++)r.rect('metal',0x4a4f53,15.4,15.62,156.35+i*.65,156.6+i*.65,3.4-Math.abs(i-2)*.7,{b:0})
   r.limb('rubber',0x17191b,[9.6,157.6,-3],[12,155.6,-7],2.2,2.5).limb('metal',0x34382f,[11.4,155.9,-6.4],[13.6,154,-9.8],3.6,3.6)
  }else{
   // Smooth plate vest with a wide waistband and shoulder straps.
   const plates=(x,y,z)=>{const d=torso(x,y,z)-.042,cut=Math.max(Math.abs(x)-.186+.66*Math.max(0,y-1.32),1.08-y,y-1.41+.25*Math.max(0,.07-Math.abs(x)),.022-Math.abs(z-.004)),h=Math.max(.02-Math.abs(d-cut),0)/.02;return Math.max(d,cut)+h*h*.005+.0022*near(Math.abs(x),.115,.004)*smooth((1.36-y)/.04)-.0018*rumple(y*.7+x*.3,x,y,z,26)},belt=(x,y,z)=>trim(.012,torso(x,y,z)-.033,Math.abs(y-1.165)-.072)-.0015*rumple(y,x,y,z,40),straps=both((x,y,z)=>trim(.014,torso(x,y,z)-.033,Math.max(Math.abs(x-.117)-.041,1.34-y)))
   const sewn=y=>Math.abs(y-1.242)<.0065||Math.abs(y-1.098)<.007
   add(surface((x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)),[-.3,.3,1.06,1.6,-.27,.27],coarse?.0275:.0138),(x,y)=>new T.Color(c.gear).multiplyScalar(sewn(y)?.6:y<1.235?.9:1),[0,.92,.34],CHEST);under(shirt,(x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)))
   // The shirt's collar stands open over a dark undershirt.
   const collar=(x,y,z)=>{const n=cap([0,1.41,.018],[0,1.5,.014],.106,.097)(x,y,z)-.012*smooth((1.475-y)/.05);return trim(.008,Math.max(n,-n-.013),Math.max(y-1.5+.36*Math.max(0,-z-.02),1.42-y,z<-.03?.024-Math.abs(x):-1))};add(surface(collar,[-.15,.15,1.4,1.53,-.15,.16],coarse?.022:.0095),c.coat,[0,.95,.44],CHEST)
   const vest=(x,y,z)=>torso(x,y,z)-.042
   // Three open pouches with rifle magazines standing in them.
   on(CHEST);for(const x of [-9.4,0,9.4]){const z=-front(x/100,1.15,vest)*100;for(const e of low?[0]:[-1.65,1.65])r.poly('poly',0x1c1d1e,low?5:2.7,[z+.6,112,z+.5,122.4,z+3.2,123.4,z+3.5,112],{x:x+e,r:.5,b:.3});r.poly('cloth',c.pouch,8.2,[z-.4,108.4,z+3,108.4,z+4,109.4,z+3.9,118.4,z-.2,119.4],{x,r:1,b:.7}).rect('poly',c.strap,z+3.7,z+4.12,109,119.4,1.8,{x,r:.1})}
   pouch(-8.8,131,6.6,8,2.2,c.pouch,.1,vest);if(!low){pouch(0,122,20,24,2.6,c.pouch,.1,vest,1);pouch(0,117,15,9,1.4,c.pouch,2.5,vest,1);const u=-front(.05,1.33,vest)*100;r.rect('rubber',0x5f5842,u-.2,u+.45,131.8,134.6,7.6,{x:6,r:.3})}
   // Bare forearms below the rolled cuffs.
   const inner=both((x,y,z)=>Math.max(arm(x,y,z)+.0055+.0012*Math.sin(past(x,y,z)*40),.045-past(x,y,z),past(x,y,z)-.218))
   add(surface(inner,[-.45,.45,1.06,1.31,-.38,.04],coarse?.026:.0125),c.skin,[0,.52,.06],(x,y,z)=>[[FORE(x<0?-1:1),1]])
   const cuff=both((x,y,z)=>{const t=past(x,y,z);return Math.max(Math.abs(arm(x,y,z)-.006)-.0105,Math.abs(t-.064)-.026)+.0034*Math.sin(t*200+Math.sin(x*40+z*30))});add(surface(cuff,[-.48,.48,1.07,1.33,-.26,.08],coarse?.022:.0105),c.coat,[0,.95,.46],x=>[[FORE(x<0?-1:1),1]])
  }
  // Eyes, brows and lids.
  if(!team)for(const s of [-1,1]){on(HEAD)
   r.ball('glass',0xd9d5cc,7.62,164.2,s*3.15,1.2,1.2,1.25).ball('glass',team?0x3f6a86:0x5b3b22,8.72,164.2,s*3.1,.24,.5,.5).ball('glass',0x050505,8.92,164.2,s*3.1,.1,.28,.28)
   if(!low)r.sweep('glove',team?0x4a3323:0x1d1511,[[8.75,165.95,s*1.5],[8.9,166.25,s*3],[7.6,165.8,s*4.9]],[.2,.26,.14],{n:6}).sweep('glove',team?0xa97c60:0x96684c,[[8,164.55,s*1.75],[8.75,164.92,s*3.1],[7.6,164.45,s*4.5]],[.42,.52,.38],{n:7}).sweep('glove',team?0xb98a6d:0xa67657,[[8.05,163.75,s*1.9],[8.5,163.45,s*3.1],[7.6,163.7,s*4.4]],[.3,.36,.26],{n:6})
  }
  // Belt, holster and thigh pocket, each strapped round the leg.
  if(!low&&team)add(surface((x,y,z)=>Math.max(.01-x,trim(.008,Math.min(trousers(x,y,z)-.013,pants(x,y,z)-.004),Math.min(Math.abs(y-.765),Math.abs(y-.69))-.0145)),[-.01,.28,.655,.81,-.2,.2],.0108),c.strap,[0,.85,.3],lower)
  // A green climbing harness: a loop round each thigh, held up from the belt.
  if(team&&!coarse)add(surface(both((x,y,z)=>trim(.008,Math.min(trousers(x,y,z)-.0135,pants(x,y,z)-.005),Math.min(Math.abs(y-.815-.6*(x-.1))-.0195,Math.max(Math.abs(x-.095-.1*(.98-y))-.017,.8-y,y-.99)))),[-.28,.28,.69,1,-.22,.24],.0125),0x3a4529,[0,.9,.34],lower)
  const waist=(x,y,z)=>torso(x,y,z)-.016
  // The belt hugs the jacket hem.
  const hem=(x,y,z)=>Math.min(torso(x,y,z)-.013,seat(x,y,z)-.016)-.006,belted=(x,y,z)=>trim(.01,hem(x,y,z),Math.abs(y-.985)-.024)
  add(surface(belted,[-.29,.29,.94,1.03,-.23,.24],coarse?.024:.0118),c.strap,[0,.8,.3],HIPS)
  on(HIPS);const buckle=-front(0,.985,hem)*100;r.rect('metal',0x6b6f72,buckle-1.3,buckle+.25,96.6,100.4,5,{r:.3})
  const hip=side(.75,0,trousers);
  for(const s of [-1,1]){on(THIGH(s));if(s>0&&team){
    // A holster with a pistol in it, hung from the belt.
    r.poly('poly',0x33342b,3.4,[-4.6,82,-3.4,68,1.6,67,4.4,71,5.4,82,3,83.4],{x:hip+2.2,r:.9,b:.7}).poly('rubber',c.strap,2.2,[-2.4,81,-2,97,1.6,97,2.4,81],{x:hip+1.4,r:.5,b:.2}).poly('poly',0x101214,2.5,[-4.2,82,-7.6,90.4,-4,91.6,-.6,85.6,3.6,85.2,3.6,82],{x:hip+2.4,r:.6,b:.5})
    if(!low)r.rect('metal',0x3a3e41,-1,1.2,76,78,.5,{x:hip+4.1,r:.3})
   }else{
    // A pocket with a buttoned flap.
    const q=team?c.pouch:0x37382a,h=team?0:-13.5,x=s*(team?hip+1.2:side(.59,0,pants)+.7);r.poly('cloth',q,team?4:3.2,[-5.6,66.5+h,-6,79.5+h,6,79.5+h,5.6,66.5+h,4,65.4+h,-4,65.4+h],{x,r:.9,b:.9}).poly('cloth',q,.9,[-6.3,75.6+h,-6.4,80.4+h,6.4,80.4+h,6.3,75.6+h,0,74.4+h],{x:x+s*(team?2.2:1.8),r:.5,b:.3})
    if(!low)r.ball('metal',0x15171a,0,75.8+h,x+s*(team?2.9:2.4),.55,.55,.25)
   }
   // Crossed laces up the front of each boot, and a pull tab at the back.
   if(!low){const lace=v=>-front(s*.1265,v/100,boots)*100+.16
    for(let i=0;i<7;i++){const a=8.6+i*1.55,b=a+1.35;on(a>10.5?SHIN(s):FOOT(s));for(const d of [-1,1])r.sweep('rubber',0x0b0c0d,[[lace(a)-.25,a,s*12.55+d*1.75],[lace(b)-.25,b,s*12.55-d*1.75]],[.26,.26],{n:5})}
   }}
  // A pale patch on a Warden's shoulders.
  const down=(x,y,z)=>((x-S[0])*(E[0]-S[0])+(y-S[1])*(E[1]-S[1])+(z-S[2])*(E[2]-S[2]))/L.arm
  if(team){
   const patchAt=(ax,y,z)=>Math.max(Math.abs(down(ax,y,z)-.115)-.031,Math.abs(z+.012)-.034)
   add(surface((x,y,z)=>{const ax=Math.abs(x);return Math.max(both(arm)(x,y,z)-.0085,patchAt(ax,y,z),.262-ax+(1.335-y)*.5)},[-.42,.42,1.22,1.45,-.12,.11],coarse?.021:.0092),(x,y,z)=>patchAt(Math.abs(x),y,z)>-.007?0x747f88:0x22334a,[0,.9,.3],x=>[[ARM(x<0?-1:1),1]])
  }
  // Elbow pads for Wardens.
  if(team)for(const s of [-1,1])on(FORE(s)).ball('rubber',0x15181b,-E[2]*100-5.2,E[1]*100-2.4,s*(E[0]*100+2.6),3.6,5.4,4.6)
  // Cuffs where the sleeves meet the gloves.
  for(const s of [-1,1]){const w=J.wrist,e=J.elbow,q=k=>[-(w[2]+(e[2]-w[2])*k)*100,(w[1]+(e[1]-w[1])*k)*100,s*(w[0]+(e[0]-w[0])*k)*100];on(FORE(s)).sweep('cloth',team?new T.Color(c.coat).multiplyScalar(.8).getHex():0x24272a,[q(.02),q(team?.14:.3)],[team?4.9:4.25,5.3],{n:18})}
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
const REST=[at('hips'),at('chest'),at('head'),...[-1,1].flatMap(s=>[at('shoulder',s),at('elbow',s)]),...[-1,1].flatMap(s=>[at('hip',s),at('knee',s),at('ankle',s)])]
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),ZERO=V(0,0,0),TAU=Math.PI*2,run=(a,b,s)=>at(b,s).sub(at(a,s)),L={arm:run('shoulder','elbow',1).length(),fore:run('elbow','wrist',1).length(),thigh:run('hip','knee',1).length(),shin:run('knee','ankle',1).length()}
const q1=new T.Quaternion(),q2=new T.Quaternion(),turned=(...a)=>{const q=new T.Quaternion();for(let i=0;i<a.length;i+=2)q.multiply(q1.setFromAxisAngle(a[i],a[i+1]));return q},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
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
 constructor(scene,team,blob){
  this.team=team;this.root=new T.Group();scene.add(this.root)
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
  const g=this.gun=this.guns[key]??=distant(q.gun,modelOf(q.skin));this.held=key;this.weapon.add(g.root,g.hand);this.busy=0;this.drawn=0
  const {meta,back}=g.info,gun=GUNS[q.gun],long=gun.slot===1
  this.kind=long?'long':['knife','nade','empty'].includes(meta.kind)?meta.kind:'pistol'
  // Stocks sit in the shoulder. Short weapons are held out, so the elbow always has room to bend.
  this.at=long?V(.108,.078,Math.min(-.012-back,-.23+meta.grip[0]/100)):this.kind==='pistol'?V(meta.twin?.1:.03,.085,-.41):this.kind==='knife'?V(.17,-.13,-.34):V(.19,-.08,-.3)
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
 // Sets the spine and returns a function that carries points of the resting torso along with it.
 trunk(hip,qh,qc,ql){
  const B=this.bones,rest=REST[HIPS],spine=at('chest').sub(rest).applyQuaternion(qh).add(hip),place=p=>p.clone().sub(REST[CHEST]).applyQuaternion(qc).add(spine)
  B[HIPS].position.copy(hip);B[HIPS].quaternion.copy(qh);B[CHEST].position.copy(spine);B[CHEST].quaternion.copy(qc);B[HEAD].position.copy(place(REST[HEAD]));B[HEAD].quaternion.copy(ql);return place
 }
 leg(s,a,foot,pole,qh,qf){
  const [K,F]=this.reach(a,foot,L.thigh,L.shin,pole);this.limb(THIGH(s),a,K,F,run('hip','knee',s),run('knee','ankle',s),qh);const toe=this.bones[FOOT(s)];toe.position.copy(F);toe.quaternion.copy(qf)
 }
 sight(q,range){this.take(q);wear(this.gun,q.skin);if(this.gun.dress!==(q.gloves||'')){this.gun.dress=q.gloves||'';dress(this.gun.right,q.gloves);dress(this.gun.hand,q.gloves)}this.mesh.geometry=bodies(this.team)[range>8?1:0]}
 pose(q,dt,clock,fresh,range){
  this.sight(q,range)
  const ease=(k,to,rate)=>this[k]+=(to-this[k])*(fresh?1:1-Math.exp(-rate*dt)),root=this.root,kind=this.kind,long=kind==='long',bare=kind==='empty',{meta,rightWrist,leftWrist,mag,feed,gripWrist}=this.gun.info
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
  const hip=V(.012*Math.sin(clock*.6+(q.id||0))*(1-on),mix(bare?.945:.928,.45,c)-.03*fast+bob+.03*air-dip-.012*Math.abs(this.lag),mix(.015,.15,c)+Math.max(0,lean)*.09)
  const qh=turned(Y,turn*.35-this.lag*.8+.13*Math.cos(beat+Math.PI)*on*(back?-1:1)*(1-c*.6),Z,.045*Math.sin(beat-TAU*plant*.5)*on*(1-c),X,-lean*.35)
  const qc=turned(Y,turn-(bare?.12*Math.cos(beat+Math.PI)*on:0)-this.lag*.12,Z,-this.move.x*.011-.05*this.flinch,X,-lean-.006*breath)
  const place=this.trunk(hip,qh,qc,turned(Y,long?-.05:0,X,aim*.8-(long?.13:kind==='pistol'?.06:0)*(1-this.busy)-.14*this.flinch-.3*dip,Z,long?-.2*(1-this.busy*.6):0))
  // Weapon, held relative to the shoulders and always pointing where the player looks.
  const w=this.weapon,hand=this.gun.hand,rise=V(0,.0045*breath,0),SL=place(at('shoulder',-1)).add(rise),SR=place(at('shoulder',1)).add(rise);let left,right
  hand.position.set(0,0,0);hand.quaternion.identity()
  if(bare){
   // Arms hang and swing against the legs, bending as the pace picks up.
   const arms=[-1,1].map(s=>{const f=Math.cos(beat+(s>0?0:Math.PI))*on*(back?-.6:1);return V(s*(.095+.02*fast),-.485+.15*fast+.05*c+.05*Math.max(0,f)*(1+fast),-.05-.14*fast-f*(.1+.15*fast)-.12*c).applyAxisAngle(Y,-this.lag*.3).add(s<0?SL:SR)})
   w.quaternion.copy(turned(X,-1.32+.62*fast+.2*c));right=arms[1];left=arms[0];w.position.copy(right).sub(rightWrist.clone().applyQuaternion(w.quaternion));hand.position.copy(left.clone().sub(w.position).applyQuaternion(q2.copy(w.quaternion).invert()).sub(leftWrist))
  }else{
   const qa=turned(X,aim),spot=this.at.clone(),tilt=new T.Quaternion(),t=q.reload?1-q.reload/GUNS[q.gun].reload:0,b=this.busy
   spot.y+=.0055*breath+bob*.35-dip*.3;spot.x+=.006*Math.sin(beat)*on;spot.z+=.035*this.kick
   tilt.setFromEuler(new T.Euler(.32*b+.05*this.kick,.22*b,-.42*b));spot.add(V(-.02,-.05,.02).multiplyScalar(b))
   // A weapon just taken out comes up from the hip.
   const low=1-smooth(this.drawn/.32);if(low){spot.add(V(.02,-.2,.07).multiplyScalar(low));tilt.multiply(q1.setFromAxisAngle(X,-.6*low))}
   if(kind==='knife'){const s=this.swing<.4?Math.sin(this.swing/.4*Math.PI):0;spot.add(V(-.16*s,.12*s,-.16*s));tilt.setFromEuler(new T.Euler(-.75-.5*s,.3*s,.35+.9*s))}
   if(kind==='nade'){
    // Pull the pin at the chest, wind up beside the head, then follow through.
    const up=smooth((this.pull-.2)/.25),go=this.hurl<.5?this.hurl/.5:1
    if(go<1)spot.copy(track(go,q.low?[[0,V(.24,-.34,-.1)],[.35,V(.16,-.1,-.5)],[1,this.at]]:[[0,V(.24,.2,.02)],[.3,V(.1,.1,-.5)],[.6,V(-.02,-.25,-.36)],[1,this.at]]))
    else if(this.pull)spot.lerp(q.low?V(.24,-.34,-.1):V(.24,.2,.02),up).add(V(-.1,0,.02).multiplyScalar(smooth(this.pull/.14)*(1-up)))
    tilt.setFromEuler(new T.Euler(q.low?-.4*up:.5*up,0,.1));this.gun.root.children[0].visible=q.bag?.[5]?.ammo!==0
   }
   w.position.copy(place(V(0,1.43,0))).add(spot.applyQuaternion(qa))
   // Looking down brings the stock into the vest, so the weapon moves out to clear it.
   if(long){const down=Math.max(0,-aim);w.position.add(V(.01,.04*down,-.02-.12*down))}
   w.quaternion.copy(qa).multiply(tilt)
   // Hands go where the weapon's own hands are. The left one also works the magazine.
   const world=p=>p.clone().applyQuaternion(w.quaternion).add(w.position);right=world(rightWrist)
   const move=feed&&t>0?transfer(feed,t,GUNS[q.gun].reload):null
   this.gun.load?.(move)
   const carrying=move&&!meta.twin&&move.k>.5
   if(meta.twin)hand.position.x=-.2
   else if(!meta.hold){
    const free=kind==='nade'&&this.pull&&this.pull<.5?track(this.pull,[[0,V(-.02,.02,-.02)],[.12,V(0,.05,0)],[.2,V(0,.05,0)],[.5,V(-.3,-.05,-.05)]]):V(-.27,-.02,.02).add(kind==='nade'&&(this.pull>.4)?V(-.02,.2,-.14):ZERO)
    hand.position.copy(free.applyQuaternion(q2.copy(tilt).invert()))
   }else if(move){
    hand.position.copy(move.hand)
    if(carrying)hand.quaternion.copy(move.rotation)
    else hand.position.sub(feed.home)
   }else if(b>.01&&t>0){
    const m=mag?V((mag[2]||0)/100-.02,mag[1]/100+.02,-mag[0]/100):V(-.02,-.1,-.05),h=V(meta.hold[2]==='wrap'?-.02:0,meta.hold[1]/100,-meta.hold[0]/100),belt=V(-.14,-.34,.02)
    hand.position.copy(track(t,[[0,ZERO],[.15,m.clone().sub(h)],[.22,m.clone().sub(h).add(V(-.02,-.09,0))],[.38,belt],[.46,belt],[.6,m.clone().sub(h)],[.78,ZERO]]))
   }
   left=world((carrying?gripWrist.clone().applyQuaternion(hand.quaternion):leftWrist.clone()).add(hand.position))
   // Slide a far support hand back along the weapon if the arm would come up short.
   const span=SL.distanceTo.bind(SL),full=L.arm+L.fore;for(let i=0;!carrying&&i<14&&span(left)>(long&&i<7?full*.93:full-.006);i++){hand.position.z+=.012;left=world(leftWrist.clone().add(hand.position))}
  }
  for(const [s,S,W,i] of [[-1,SL,left,ARM(-1)],[1,SR,right,ARM(1)]]){
   const pole=bare?V(s*.35,-.25,1):s<0?V(-.4,-.95,.12):V(kind==='nade'&&this.pull>.3&&!q.low?.9:.46,-.9,.26),[E,H]=this.reach(S,W,L.arm,L.fore,pole)
   this.limb(i,S,E,H,run('shoulder','elbow',s),run('elbow','wrist',s),qc)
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
  const S=[-1,1].map(s=>place(at('shoulder',s))),hang=s=>V(s*.16,-.42,-.16),ends=[-1,1].map((s,i)=>{const o=V(s*(s>0?.4:.33),0,d*(s>0?.16:-.2)).applyQuaternion(face).add(S[i]);o.y=.05;return hang(s).add(S[i]).lerp(o,n)}),{rightWrist,leftWrist}=this.gun.info,w=this.weapon,hand=this.gun.hand
  ends.forEach(e=>{e.y=Math.max(.045,e.y)})
  const [EL,HL]=this.reach(S[0],ends[0],L.arm,L.fore,V(-.6,.2*n,.5)),[ER,HR]=this.reach(S[1],ends[1],L.arm,L.fore,V(.6,.2*n,.5))
  this.limb(ARM(-1),S[0],EL,HL,run('shoulder','elbow',-1),run('elbow','wrist',-1),qc);this.limb(ARM(1),S[1],ER,HR,run('shoulder','elbow',1),run('elbow','wrist',1),qc)
  // The weapon ends up on its side, still in the open hand.
  w.quaternion.copy(turned(Y,-.7*n+this.twist*n,X,-.9*k*(1-n),Z,-1.45*n));w.position.copy(HR).sub(rightWrist.clone().applyQuaternion(w.quaternion));if(n>.5)w.position.y=Math.max(w.position.y,mix(w.position.y,.045,(n-.5)*2))
  hand.position.copy(HL.clone().sub(w.position).applyQuaternion(q2.copy(w.quaternion).invert()).sub(leftWrist))
 }
}
