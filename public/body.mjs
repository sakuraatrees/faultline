// Player models: a Raider in a rolled-up checked shirt, tan plate vest and knitted balaclava, and a Warden
// in navy with a gas mask, a loaded assault vest and a climbing harness. Clothes are smooth surfaces grown from simple volumes, gear is
// built with the weapon kit, and one skinned mesh per player bends with a small skeleton.
// Model space is metres with the feet at 0, facing -z. Side -1 is left, 1 is right.
import {T,V,as,shape,batch,rand,clamp,texture} from './kit.mjs'
import {Rig} from './rig.mjs'
import {GUNS} from './weapons.mjs'
import {distant,modelOf,wear,dress,transfer} from './guns.mjs'
import {cap,ell,block,blend,carve,both,surface} from './volume.mjs'
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,len=Math.hypot
const HIPS=0,CHEST=1,HEAD=2,ARM=s=>s<0?3:5,FORE=s=>s<0?4:6,THIGH=s=>s<0?7:10,SHIN=s=>s<0?8:11,FOOT=s=>s<0?9:12
// Joints of the resting pose the clothes are modelled in.
const J={hips:[0,.96,0],chest:[0,1.06,0],head:[0,1.5,.012],shoulder:[.182,1.415,.012],elbow:[.325,1.205,-.06],wrist:[.268,1.16,-.312],hip:[.092,.92,0],knee:[.108,.505,-.02],ankle:[.112,.095,.012]}
const at=(k,s=1)=>V(J[k][0]*s,J[k][1],J[k][2])
// Cloth folds: soft creases that bunch up around the joints.
const crease=(x,y,z,k)=>Math.sin(y*k+Math.sin(x*k*.6+z*k*.5)*1.6)*.5+Math.sin(y*k*1.9+x*k*1.2-z*k)*.3
const near=(y,at,w)=>Math.exp(-(((y-at)/w)**2))
const LOOK=[
 {coat:0x978881,pants:0x3e3f30,boot:0x4a3823,gear:0x787159,strap:0x1c1d1b,mask:0x343a28,skin:0xb98260,pouch:0x69634e,camo:[.45,.5]},
 {coat:0x1f2430,pants:0x1b1e26,boot:0x17181a,gear:0x413f36,strap:0x1b1c1b,mask:0x15171a,skin:0xcf9d7b,pouch:0x4b483c,camo:[.5,.5]}
]
export function volumes(team){
 const S=J.shoulder,E=J.elbow,W=J.wrist,torso=blend(.075,ell(0,.985,.008,.186,.115,.137),ell(0,1.11,.002,.176,.17,.133),ell(0,1.275,.004,.189,.18,.134),cap([-.138,1.402,.014],[.138,1.402,.014],.066),cap([0,1.42,.014],[0,1.49,.004],.07,.063),
  // Chest, shoulder blades and the slope from neck to shoulder.
  both(ell(.078,1.325,-.056,.09,.075,.066)),both(ell(.088,1.325,.064,.096,.115,.06)),both(cap([.045,1.468,.018],[.165,1.42,.014],.047,.045)))
 const mid=[S[0]+(E[0]-S[0])*.45+.003,S[1]+(E[1]-S[1])*.45,S[2]+(E[2]-S[2])*.45-.012],belly=[E[0]+(W[0]-E[0])*.24,E[1]+(W[1]-E[1])*.24,E[2]+(W[2]-E[2])*.24]
 const arm=both(blend(.045,ell(.194,1.4,.012,.073,.081,.078),cap(S,E,.065,.054),ell(...mid,.062,.08,.065),cap(E,W,.057,.041),ell(...belly,.059,.058,.074)))
 // How far along the forearm a point is. A Raider's sleeves stop just below the elbow.
 const F=[W[0]-E[0],W[1]-E[1],W[2]-E[2]],n=len(...F),past=(x,y,z)=>Math.min(((x-E[0])*F[0]+(y-E[1])*F[1]+(z-E[2])*F[2])/n,(len(x-E[0],y-E[1],z-E[2])<.3?1:-1))
 const coat=(x,y,z)=>{
  const a=arm(x,y,z),b=torso(x,y,z),h=Math.max(.05-Math.abs(a-b),0)/.05,ax=Math.abs(x),bend=Math.exp(-((len(ax-E[0],y-E[1],z-E[2])/.09)**2))
  const roll=team?-1:past(ax,y,z)-.072
  return Math.max(roll,Math.min(a,b)-h*h*.0125+.0028*crease(ax,y,z,34)*(a<b?.35+bend:.3+near(y,1.05,.07))-(b<a?.011*smooth((1.09-y)/.1):0),.922+.006*Math.sin(x*21+z*9)-y)
 }
 // Thigh, kneecap and calf, with cargo pockets and the hems gathered over the boots.
 const leg=both(blend(.045,cap([.102,.92,.002],[.115,.505,-.018],.103,.082),cap([.108,.83,-.022],[.115,.6,-.03],.084,.068),cap([.115,.505,-.018],[.118,.095,.012],.079,.064),ell(.12,.375,.026,.074,.125,.078),ell(.121,.232,.014,.074,.048,.079)))
 const seat=blend(.05,ell(0,.95,.006,.182,.105,.134),both(ell(.084,.9,.04,.096,.112,.094))),pocket=both(blend(.01,block(.196,.625,.004,.02,.062,.056,.016),block(.2,.674,.004,.02,.02,.06,.009)))
 const trousers=blend(.05,leg,seat),cargo=blend(.012,trousers,pocket),pants=(x,y,z)=>{const d=cargo(x,y,z);
  // The waist ends under the belt, so it never shows over the coat.
  return Math.max(y-.992,d-(team?0:.006+.007*near(y,.33,.13)+.004*near(y,.66,.1))+.003*crease(Math.abs(x),y,z,32)*(.25+near(y,.5,.09)+1.1*near(y,.22,.06)+.5*near(y,.86,.05))-.006*near(y,.215,.03))}
 const foot=blend(.028,cap([.115,.25,.02],[.113,.1,.014],.06,.054),ell(.113,.056,.028,.048,.058,.054),cap([.114,.088,-.012],[.118,.054,-.105],.048,.039),ell(.12,.048,-.132,.051,.042,.064))
 const boots=both((x,y,z)=>{
  const d=foot(x,y,z)
  return Math.max(d+.0016*Math.sin(y*150)*near(y,.15,.05),.02-y)
 })
 // The rubber sole follows the boot's outline, a little wider, with a raised heel.
 const sole=both((x,y,z)=>Math.max(Math.min(foot(x,.05,z),foot(x,.034,z))-.0065,y-.031,(z>-.035&&z<.0?.011:0)-y))
 const skull=blend(.026,ell(0,1.662,.014,.076,.093,.096),ell(0,1.618,-.03,.057,.07,.06),both(cap([.046,1.592,-.012],[.017,1.56,-.066],.021,.019)),both(ell(.077,1.628,.014,.01,.028,.019)),cap([0,1.46,.016],[0,1.57,.014],.065,.061))
 const face=both(carve(.02,blend(.014,skull,cap([0,1.645,-.088],[0,1.606,-.104],.0085,.0135),cap([.012,1.664,-.084],[.045,1.66,-.074],.0095,.007),ell(.045,1.608,-.058,.022,.018,.02)),ell(.0315,1.6425,-.095,.0165,.011,.013)))
 return {past,torso,arm,coat,pants,boots,sole,trousers,skull,face}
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
   if(abs(vSurf.z-.45)<.02){vec2 q=vec2(vAt.x+vAt.z*.7,vAt.y)/.042;vec2 a=smoothstep(.3,.36,abs(fract(q)-.5)),b=smoothstep(.42,.46,abs(fract(q*2.+.25)-.5));diffuseColor.rgb*=mix(vec3(1.12,1.08,1.06),vec3(.62,.5,.5),.5*(a.x+a.y))*(1.-.18*(b.x+b.y));}
   if(abs(vSurf.z-.52)<.01)diffuseColor.rgb*=.74+.4*abs(sin(vAt.y*620.))*(.7+.3*abs(sin((vAt.x+vAt.z)*520.)));
   vec3 fz=texture2D(folds,vAt.zy*2.6).rgb,fy=texture2D(folds,vAt.xz*2.6).rgb,fx=texture2D(folds,vAt.xy*2.6).rgb;
   // Cloth gathers at the joints and lies flatter between them.
   vec4 joint=vec4(vAt.y-.49,vAt.y-.24,vAt.y-.87,length(vec3(abs(vAt.x)-.31,vAt.y-1.21,vAt.z+.07)))/vec4(.11,.07,.08,.12);joint=exp(-joint*joint);float bunch=.6+.75*max(max(joint.x,joint.y),max(joint.z,joint.w));
   float deep=fz.b*side.x+fy.b*side.y+fx.b*side.z;
   diffuseColor.rgb*=mix(1.,mix(1.-.16*bunch,1.07,deep),woven);
   // Rows of webbing sewn onto vests and rigs.
   float web=step(.55,vSurf.z)*step(vSurf.z,.7),row=abs(fract(vAt.y/.034)-.5),stitch=abs(fract((vAt.x+vAt.z*.6)/.036)-.5);
   diffuseColor.rgb*=mix(1.,mix(.55,1.16,smoothstep(.1,.17,row))*mix(1.,.72,smoothstep(.455,.475,stitch)),web);
   if(vSurf.z>.75)diffuseColor.rgb*=wide.b>.6?vec3(.5,.52,.58):wide.b>.49?vec3(.78):wide.b<.36?vec3(1.32,1.28,1.2):vec3(1.);`)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
   {vec3 tilt=vec3(0.,fz.g-.5,fz.r-.5)*side.x+vec3(fy.r-.5,0.,fy.g-.5)*side.y+vec3(fx.r-.5,fx.g-.5,0.)*side.z;
   tilt*=woven*(web>.5?.25:.65*bunch);normal=normalize(normal-vTurn*tilt*(gl_FrontFacing?1.:-1.));}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=vSurf.y;').replace('#include <metalnessmap_fragment>','float metalnessFactor=vSurf.x;')
 }
 return paint
}
// Builds one team's geometry. coarse makes the light version used at a distance.
function build(team,coarse){
 const c=LOOK[team],{past,torso,arm,coat,pants,boots,sole,trousers,skull,face}=volumes(team),k=coarse?1.98:team?1.5:1.36,out={p:[],n:[],c:[],s:[],b:[],w:[],i:[]},C=new T.Color()
 const all=(x,y,z)=>Math.min(coat(x,y,z),pants(x,y,z),boots(x,y,z),skull(x,y,z)-.01)
 // Creases and undersides darken by how close other surfaces are.
 const add=(m,color,surf,bones,ao=true)=>{
  const base=out.p.length/3
  for(let i=0;i<m.p.length;i+=3){
   const [x,y,z]=[m.p[i],m.p[i+1],m.p[i+2]],[a,b,d]=[m.n[i],m.n[i+1],m.n[i+2]],list=typeof bones==='function'?bones(x,y,z):[[bones,1]]
   C.set(typeof color==='function'?color(x,y,z):color);let q=1;if(ao)q=.45+.55*clamp((all(x+a*.055,y+b*.055,z+d*.055)+.012)/.055,0,1)
   out.p.push(x,y,z);out.n.push(a,b,d);out.c.push(C.r*q,C.g*q,C.b*q);out.s.push(...surf)
   for(let j=0;j<4;j++){out.b.push(list[j]?.[0]||0);out.w.push(list[j]?.[1]||0)}
  }
  for(const i of m.idx)out.i.push(base+i)
 }
 const upper=(x,y,z)=>{const h=smooth((y-.99)/.14);return [[HIPS,1-h],[CHEST,h]]}
 const lower=(x,y)=>{const s=smooth((x+.022)/.044),t=1-smooth((y-.83)/.13),f=1-smooth((y-.45)/.11);return [[HIPS,1-t],[THIGH(-1),t*(1-s)*(1-f)],[THIGH(1),t*s*(1-f)],...(f>.001?[[SHIN(x<0?-1:1),t*f]]:[])]}
 const S=J.shoulder,E=J.elbow,W=J.wrist,one=cap(S,E,.066,.05),two=cap(E,W,.052,.038)
 add(surface(coat,[-.42,.42,.9,1.52,-.38,.2],.0198*k),c.coat,[0,.95,c.camo[0]],(x,y,z)=>{
  const s=x<0?-1:1,ax=Math.abs(x),w=smooth((torso(x,y,z)-arm(x,y,z))/.075+.42),f=smooth((one(ax,y,z)-two(ax,y,z))/.06+.5),[h,q]=upper(x,y,z)
  if(y<.965&&ax<.235){const k=.42*smooth((.965-y)/.045),t=smooth((x+.05)/.1);return [[HIPS,1-k],[THIGH(-1),k*(1-t)],[THIGH(1),k*t]]}
  return w<.01?[h,q]:[[CHEST,1-w],[ARM(s),w*(1-f)],[FORE(s),w*f]]
 })
 add(surface(pants,[-.27,.27,.15,1.05,-.2,.21],.0205*k),c.pants,[0,.95,c.camo[1]],lower)
 const tread=(x,y)=>{const s=x<0?-1:1,f=1-smooth((y-.085)/.06);return [[SHIN(s),1-f],[FOOT(s),f]]}
 // Leather with a darker toe cap and ankle panel.
 add(surface(boots,[-.21,.21,-.01,.27,-.23,.13],coarse?.031:.0148),(x,y,z)=>new T.Color(c.boot).multiplyScalar(z<-.118||y<.05&&z>.02?.62:y>.1&&z>-.012?.82:1),[0,.58,.12],tread)
 add(surface(sole,[-.21,.21,-.012,.05,-.23,.13],coarse?.021:.0128),0x141516,[0,.92,0],tread)
 // Knee pads wrap the leg, with a hard cap and two straps.
 const cup=(a,b,d,grow)=>both((x,y,z)=>{const e=trousers(x,y,z)-grow,f=ell(.115,.507,-.108,a,b,d)(x,y,z),h=Math.max(.012-Math.abs(e-f),0)/.012;return Math.max(e,f)+h*h*.003}),band=both((x,y,z)=>Math.max(pants(x,y,z)-.0075,Math.min(Math.abs(y-.549),Math.abs(y-.464))-.0125))
 const knee=x=>SHIN(x<0?-1:1)
 if(team){add(surface(cup(.078,.088,.088,.02),[-.23,.23,.4,.615,-.22,.05],.0165*k),0x3a382e,[0,.86,.3],x=>[[knee(x),1]]);add(surface(cup(.056,.06,.078,.029),[-.2,.2,.43,.59,-.22,.0],.0135*k),0x5d594b,[0,.62,0],x=>[[knee(x),1]])}
 if(team&&!coarse)add(surface(band,[-.23,.23,.44,.575,-.15,.13],.0175),c.strap,[0,.85,.3],lower)
 // Head: skin shows only where the mask leaves the eyes free.
 const slot=team?()=>1:both(blend(.004,ell(.032,1.6435,-.09,.0225,.0135,.08),ell(.012,1.584,-.1,.02,.0085,.06))),mask=carve(.004,(x,y,z)=>Math.min(skull(x,y,z),face(x,y,z))-.0085-.0008*crease(x,y,z,60),slot)
 const neck=(x,y)=>{const h=smooth((y-1.47)/.07);return [[CHEST,1-h],[HEAD,h]]}
 if(!team)add(surface(face,[-.082,.082,1.565,1.678,-.14,.0],coarse?.012:.0084),(x,y)=>y<1.596?0x8d5a4c:c.skin,[0,.55,0],HEAD,false)
 add(surface(mask,[-.114,.114,1.44,1.78,-.15,.13],coarse?.0225:.0112),c.mask,team?[0,.52,0]:[0,.96,.52],neck)
 // Gear shares the torso's shape, so it always lies on the jacket.
 const r=new Rig(),low=coarse;r.low=low;Rig.low=low
 const on=b=>{r.on(String(b));return r}
 const front=(x,y,f=torso,dir=-1)=>{let z=.3*dir;for(let i=0;i<40;i++){const d=f(x,y,z);if(d<.001)break;z-=dir*d}return z}
 const pouch=(x,y,w,h,d,color,lift,f=torso,dir=-1)=>{const z=front(x/100,y/100,f,dir)*100+dir*lift,u=-z,o={x,r:.7,b:.35},a=dir<0?u:u-d,b=dir<0?u+d:u;r.poly('rubber',color,w,[a,y-h/2,b-.3,y-h/2,b,y-h/2+.6,b,y+h/2-2.4,b-.2,y+h/2-2,a,y+h/2],o);r.rect('poly',c.strap,dir<0?b-.5:a-.12,dir<0?b+.12:a+.5,y+h/2-3.4,y+h/2-1.1,w+.25,{x,r:.2});if(!low)r.rect('metal',0x0d0f10,dir<0?b-.2:a-.3,dir<0?b+.3:a+.2,y+h/2-3.6,y+h/2-3,1.6,{x,r:.1,b:.05})}
 try{
  if(team){
   // Assault vest with thick plates, a cummerbund and shoulder straps.
   const plates=(x,y,z)=>{const d=torso(x,y,z)-.041,cut=Math.max(Math.abs(x)-.166+.5*Math.max(0,y-1.33),1.055-y,y-1.425,.024-Math.abs(z-.004));return Math.max(d,cut)}
   const belt=(x,y,z)=>Math.max(torso(x,y,z)-.027,Math.abs(y-1.135)-.066),straps=both((x,y,z)=>Math.max(torso(x,y,z)-.028,Math.abs(x-.1)-.034,1.36-y))
   add(surface((x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)),[-.27,.27,1.03,1.52,-.24,.24],.0182*k),c.gear,[0,.88,.62],CHEST)
   const collar=(x,y,z)=>{const n=cap([0,1.4,.016],[0,1.5,.008],.075,.072)(x,y,z);return Math.max(n,-n-.011,y-1.495-.18*z,1.43-y)};add(surface(collar,[-.11,.11,1.42,1.54,-.11,.11],coarse?.022:.013),c.coat,[0,.95,.3],CHEST)
   const vest=(x,y,z)=>torso(x,y,z)-.041
   on(CHEST);for(const x of [-9,0,9])pouch(x,112.5,8.2,14.5,4.4,c.pouch,.1,vest);pouch(7.4,131,8,9.6,3.4,c.pouch,.1,vest);pouch(0,121,19,24,4.4,c.pouch,.1,vest,1);if(!low)pouch(0,115,14,10,2,c.pouch,4.4,vest,1)
   // A radio in its holder, a coiled lead and a tan sling hook.
   const z=-front(-.07,1.325,vest)*100;r.rect('rubber',0x3a3a30,z-.2,z+3,125,133.5,6,{x:-7.6,r:.6,b:.4}).rect('rubber',0x0d0e10,z+.4,z+2.4,133,138,4,{x:-7.6,r:.4}).limb('rubber',0x0a0b0c,[z+1.2,137,-9],[z-.2,150,-9.8],.35).sweep('rubber',0x0b0c0e,[[z+1,136,-6.4],[z-.4,143,-7],[z-6,149,-7.6]],[.5,.5,.45],{n:6})
   const m=-front(.012,1.28,vest)*100;r.rect('rubber',0xa07c42,m-.3,m+.6,121,136.5,2.6,{x:.6,r:.3}).rect('metal',0x6b6f72,m+.4,m+.95,126,128.6,3.2,{x:.6,r:.3})
   // The gas mask: a rubber face, two round windows, a voice port and a filter to one side.
   const facepiece=(x,y,z)=>{const d=Math.min(skull(x,y,z),face(x,y,z))-.0165,n=ell(0,1.622,-.05,.079,.092,.11)(x,y,z),h=Math.max(.012-Math.abs(d-n),0)/.012;return Math.max(d,n)+h*h*.003}
   add(surface(facepiece,[-.1,.1,1.51,1.73,-.17,.03],coarse?.021:.0118),(x,y,z)=>z>-.028?0x101214:0x1f2224,[0,.48,0],HEAD)
   on(HEAD)
   for(const s of [-1,1]){
    r.tube('rubber',0x17191b,8.2,10.9,165,3.05,{x:s*3.7,n:22,r2:2.9}).tube('metal',0x3d4246,10.7,11.3,165,2.75,{x:s*3.7,n:22}).ball('glass',0x2b3a42,10.75,165,s*3.7,1.05,2.35,2.35)
    // Straps run back over the hood.
    if(!low)r.sweep('rubber',0x2a2d30,[[6.4,168.4,s*7.4],[-1,170.5,s*8.9],[-7.4,168,s*6.8]],[.55,.6,.55],{n:5}).sweep('rubber',0x2a2d30,[[6,159.5,s*7],[-1,161.6,s*8.2],[-7.2,163,s*6]],[.55,.6,.55],{n:5})
   }
   r.tube('rubber',0x1b1d1f,9.4,14.4,157.8,3.5,{n:22,r2:2.9}).tube('metal',0x32363a,14.2,15.4,157.8,2.75,{n:22}).tube('metal',0x0c0d0e,15.3,15.5,157.8,2,{n:18})
   if(!low)for(let i=0;i<5;i++)r.rect('metal',0x4a4f53,15.4,15.62,156.35+i*.65,156.6+i*.65,3.4-Math.abs(i-2)*.7,{b:0})
   r.limb('rubber',0x17191b,[9.6,157.6,-3],[12,155.6,-7],2.2,2.5).limb('metal',0x34382f,[11.4,155.9,-6.4],[13.6,154,-9.8],3.6,3.6)
  }else{
   // Smooth plate vest with a wide waistband and shoulder straps.
   const plates=(x,y,z)=>Math.max(torso(x,y,z)-.031,Math.abs(x)-.164+.62*Math.max(0,y-1.32),1.085-y,y-1.405+.25*Math.max(0,.07-Math.abs(x)),.022-Math.abs(z-.004)),belt=(x,y,z)=>Math.max(torso(x,y,z)-.023,Math.abs(y-1.165)-.066),straps=both((x,y,z)=>Math.max(torso(x,y,z)-.022,Math.abs(x-.103)-.033,1.34-y))
   const sewn=y=>Math.abs(y-1.242)<.0065||Math.abs(y-1.098)<.007
   add(surface((x,y,z)=>Math.min(plates(x,y,z),belt(x,y,z),straps(x,y,z)),[-.26,.26,1.07,1.52,-.23,.23],.0158*k),(x,y)=>new T.Color(c.gear).multiplyScalar(sewn(y)?.6:y<1.235?.9:1),[0,.92,.34],CHEST)
   // The shirt's collar stands open over a dark undershirt.
   const collar=(x,y,z)=>{const n=cap([0,1.41,.016],[0,1.49,.01],.083,.075)(x,y,z);return Math.max(n,-n-.01,y-1.482+.32*Math.max(0,-z-.02),1.42-y,z<-.03?.02-Math.abs(x):-1)};add(surface(collar,[-.12,.12,1.4,1.51,-.12,.12],coarse?.022:.0125),c.coat,[0,.95,.45],CHEST)
   const vest=(x,y,z)=>torso(x,y,z)-.031
   on(CHEST);pouch(0,115.8,20,11.5,1.5,c.pouch,.1,vest);pouch(-8.2,130.5,6,7.4,1.6,c.pouch,.1,vest);if(!low){pouch(0,121,17,20,1.3,c.pouch,.1,vest,1);const u=-front(.05,1.33,vest)*100;r.rect('rubber',0x5f5842,u-.2,u+.45,131.8,134.6,7.6,{x:5,r:.3})}
   // Bare forearms below the rolled cuffs.
   const inner=both((x,y,z)=>Math.max(arm(x,y,z)+.0055+.0012*Math.sin(past(x,y,z)*40),.045-past(x,y,z)))
   add(surface(inner,[-.41,.41,1.06,1.29,-.38,.04],.0166*k),c.skin,[0,.55,0],(x,y,z)=>[[FORE(x<0?-1:1),1]])
   const cuff=both((x,y,z)=>{const t=past(x,y,z);return Math.max(Math.abs(arm(x,y,z)-.004)-.0085,Math.abs(t-.066)-.021)+.0022*Math.sin(t*230)});add(surface(cuff,[-.43,.43,1.08,1.31,-.24,.06],.0138*k),c.coat,[0,.95,.45],x=>[[FORE(x<0?-1:1),1]])
  }
  // Eyes, brows and lids.
  if(!team)for(const s of [-1,1]){on(HEAD)
   r.ball('glass',0xd9d5cc,7.62,164.2,s*3.15,1.2,1.2,1.25).ball('glass',team?0x3f6a86:0x5b3b22,8.72,164.2,s*3.1,.24,.5,.5).ball('glass',0x050505,8.92,164.2,s*3.1,.1,.28,.28)
   if(!low)r.sweep('glove',team?0x4a3323:0x1d1511,[[8.75,165.95,s*1.5],[8.9,166.25,s*3],[7.6,165.8,s*4.9]],[.2,.26,.14],{n:6}).sweep('glove',team?0xa97c60:0x96684c,[[8,164.55,s*1.75],[8.75,164.92,s*3.1],[7.6,164.45,s*4.5]],[.42,.52,.38],{n:7}).sweep('glove',team?0xb98a6d:0xa67657,[[8.05,163.75,s*1.9],[8.5,163.45,s*3.1],[7.6,163.7,s*4.4]],[.3,.36,.26],{n:6})
  }
  // Belt, holster and thigh pocket, each strapped round the leg.
  if(!low&&team)add(surface((x,y,z)=>Math.max(pants(x,y,z)-.0075,.01-x,Math.min(Math.abs(y-.765),Math.abs(y-.69))-.0125),[-.01,.25,.665,.8,-.17,.17],.0215),c.strap,[0,.85,.3],lower)
  // A green climbing harness: a loop round each thigh, held up from the belt.
  if(team&&!coarse)add(surface(both((x,y,z)=>Math.max(trousers(x,y,z)-.0125,Math.min(Math.abs(y-.815-.75*(x-.1))-.016,Math.max(Math.abs(x-.085-.12*(.98-y))-.0145,.8-y,y-.99)))),[-.25,.25,.71,1,-.2,.21],.0208),0x3a4529,[0,.9,.34],lower)
  const waist=(x,y,z)=>torso(x,y,z)-.016
  // The belt hugs the jacket hem.
  const hem=(x,y,z)=>Math.min(coat(x,y,z),pants(x,y,z))-.007,belted=(x,y,z)=>Math.max(hem(x,y,z),Math.abs(y-.985)-.021,Math.abs(x)-.235)
  add(surface(belted,[-.26,.26,.94,1.03,-.2,.21],.0145*k),c.strap,[0,.8,.3],HIPS)
  on(HIPS);const buckle=-front(0,.985,hem)*100;r.rect('metal',0x6b6f72,buckle-1.3,buckle+.25,96.6,100.4,5,{r:.3})
  for(const s of [-1,1]){on(THIGH(s));if(s>0&&team){
    // A holster with a pistol in it, hung from the belt.
    r.poly('poly',0x33342b,3.4,[-4.6,82,-3.4,68,1.6,67,4.4,71,5.4,82,3,83.4],{x:21.4,r:.9,b:.7}).poly('rubber',c.strap,2.2,[-2.4,81,-2,97,1.6,97,2.4,81],{x:20.6,r:.5,b:.2}).poly('poly',0x101214,2.5,[-4.2,82,-7.6,90.4,-4,91.6,-.6,85.6,3.6,85.2,3.6,82],{x:21.6,r:.6,b:.5})
    if(!low)r.rect('metal',0x3a3e41,-1,1.2,76,78,.5,{x:23.3,r:.3})
   }else{
    // A pocket with a buttoned flap.
    const q=team?c.pouch:0x37382a,h=team?0:-13.5,x=s*(team?20.4:20.6);r.poly('rubber',q,team?3.4:2.8,[-5.6,66.5+h,-6,79.5+h,6,79.5+h,5.6,66.5+h,4,65.4+h,-4,65.4+h],{x,r:.9,b:.9}).poly('rubber',q,.9,[-6.3,75.6+h,-6.4,80.4+h,6.4,80.4+h,6.3,75.6+h,0,74.4+h],{x:x+s*(team?1.9:1.6),r:.5,b:.3})
    if(!low)r.ball('metal',0x15171a,0,75.8+h,x+s*(team?2.6:2.2),.55,.55,.25)
   }
   // Crossed laces up the front of each boot, and a pull tab at the back.
   if(!low){const lace=v=>-front(s*.1145,v/100,boots)*100+.05
    for(let i=0;i<7;i++){const a=8.6+i*1.55,b=a+1.35;on(a>10.5?SHIN(s):FOOT(s));for(const d of [-1,1])r.sweep('rubber',0x0b0c0d,[[lace(a)-.25,a,s*11.35+d*1.75],[lace(b)-.25,b,s*11.35-d*1.75]],[.17,.17],{n:4})}
   }}
  // A pale patch on a Warden's shoulders.
  const along=(x,y,z)=>((x-S[0])*(E[0]-S[0])+(y-S[1])*(E[1]-S[1])+(z-S[2])*(E[2]-S[2]))/L.arm
  if(team){
   const patchAt=(ax,y,z)=>Math.max(Math.abs(along(ax,y,z)-.115)-.031,Math.abs(z+.012)-.034)
   add(surface((x,y,z)=>{const ax=Math.abs(x);return Math.max(both(arm)(x,y,z)-.0065,patchAt(ax,y,z),.24-ax+(1.335-y)*.5)},[-.39,.39,1.24,1.43,-.1,.09],.0125*k),(x,y,z)=>patchAt(Math.abs(x),y,z)>-.007?0x8a959e:0x22334a,[0,.9,.3],x=>[[ARM(x<0?-1:1),1]])
  }
  // Elbow pads for Wardens.
  if(team)for(const s of [-1,1])on(FORE(s)).ball('rubber',0x15181b,-E[2]*100-5.2,E[1]*100-2.2,s*(E[0]*100+1.9),3,4.8,4)
  // Cuffs where the sleeves meet the gloves.
  for(const s of [-1,1]){const w=J.wrist,e=J.elbow,q=k=>[-(w[2]+(e[2]-w[2])*k)*100,(w[1]+(e[1]-w[1])*k)*100,s*(w[0]+(e[0]-w[0])*k)*100];on(FORE(s)).limb('cloth',team?new T.Color(c.coat).multiplyScalar(.8).getHex():0x24272a,q(.02),q(team?.14:.09),team?4.6:4.1,team?4.8:4.4)}
 }finally{Rig.low=false}
 for(const [b,list] of Object.entries(r.build().parts))for(const {geo} of list){
  const g=geo.attributes,base=out.p.length/3;for(const [k,a] of [['p',g.position],['n',g.normal],['c',g.color]])for(const v of a.array)out[k].push(v)
  for(let i=0;i<g.position.count;i++){out.s.push(g.surf.getX(i),g.surf.getY(i),0);out.b.push(+b,0,0,0);out.w.push(1,0,0,0)}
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
