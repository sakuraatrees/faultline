// Real surfaces for the maps. Every texture is a layer of one array, so a whole map still draws in a few calls.
// Red is brightness, green and blue the slope of the surface, alpha its shine. Colour comes from the vertices.
import * as T from './three.module.min.js'
const N=512,M=N-1
// Layer order, and how many metres one repeat covers.
export const KIND={plain:0,concrete:1,plaster:2,metal:3,sheet:4,brick:5,wood:6,stone:7,flags:8,rock:9,bark:10,asphalt:11,soil:12}
const SPAN=[2,4,3,1.6,2,1.8,1.5,2.6,3.2,4,1.6,3,3.4]
// How deep each surface looks.
const DEPTH=[1,.55,.6,1,.9,.6,.8,.75,.6,.42,.42,.3,.75]
// How far one repeat of a surface reaches, for laying it out in metres.
export const span=k=>SPAN[KIND[k]??0]
let seed=71
const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
// One octave of soft noise that repeats at the edges.
function octave(f,g=f){
 const a=Float32Array.from({length:f*g},rnd),out=new Float32Array(N*N),s=k=>k*k*(3-2*k)
 for(let y=0;y<N;y++){
  const v=y/N*g,j=v|0,q=s(v-j),r0=j*f,r1=(j+1)%g*f
  for(let x=0;x<N;x++){const u=x/N*f,i=u|0,p=s(u-i),e=(i+1)%f;out[y*N+x]=(a[r0+i]*(1-p)+a[r0+e]*p)*(1-q)+(a[r1+i]*(1-p)+a[r1+e]*p)*q}
 }
 return out
}
const sum=(...l)=>{const o=new Float32Array(N*N),t=l.reduce((a,[,w])=>a+w,0);for(const [n,w] of l)for(let i=0;i<o.length;i++)o[i]+=n[i]*w/t;return o}
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,edge=(a,b,v)=>{v=clamp((v-a)/(b-a));return v*v*(3-2*v)}
function paint(){
 const big=sum([octave(4),4],[octave(8),3],[octave(16),2],[octave(32),1.4]),mid=sum([octave(16),3],[octave(32),2.4],[octave(64),2],[octave(128),1.2]),fine=sum([octave(128),1],[octave(256),1.4]),dots=octave(170),grain=sum([octave(6,64),2],[octave(10,150),1.6],[octave(24,256),1]),ribs=sum([octave(22,5),2],[octave(48,11),1.3],[octave(110,30),.7]),cells=octave(23)
 const at=(n,x,y)=>n[(y&M)*N+(x&M)],hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5;return s-Math.floor(s)}
 const ridge=v=>1-Math.abs(v*2-1)
 // Thin cracks follow the middle of a wandering noise.
 const crack=(x,y,o=0)=>1-edge(.002,.014,Math.abs(at(big,x+o,y+o*3)-.5+(at(mid,x,y)-.5)*.16))
 // Rows of blocks: how far inside its joints a point lies, and which block it is.
 const blocks=(x,y,rows,cols,joint,wob=0)=>{
  const wx=x+(at(mid,x,y)-.5)*wob,wy=y+(at(mid,y+91,x)-.5)*wob,v=((wy+N)%N)/N*rows,r=v|0,shift=r%2*.5+(cols<5?(hash(r,3)-.5)*.24:0),u=(((wx+N)%N)/N*cols+shift)%cols,c=u|0
  return {id:hash(r+.5,c+2.5),e:Math.min((u-c)*N/cols,(1-u+c)*N/cols,(v-r)*N/rows,(1-v+r)*N/rows)/joint}
 }
 // Each returns height, brightness and shine.
 const make=[
  (x,y)=>[at(fine,x,y)*.5,.95+.1*at(mid,x,y),.12],
  // Cast concrete: boards of the mould, small air holes, drips and hairline cracks.
  (x,y)=>{const hole=edge(.8,.88,at(dots,x,y))*.8,seam=1-edge(.5,2.6,Math.abs((x&255)-128)),line=1-edge(.5,2.4,Math.abs((y&255)-128)),c=crack(x,y)*.7,k=Math.max(seam,line);return [at(mid,x,y)*1.5+at(fine,x,y)*.7-hole*1.8-k*2.4-c*1.6,.74+.34*at(big,x,y)+.2*at(fine,x,y)-.24*hole-.2*k-.24*c-.12*edge(.55,.8,at(grain,y,x)),.13]},
  (x,y)=>{const c=crack(x,y,77),chip=edge(.72,.76,at(big,x+200,y));return [at(mid,x,y)*1.8+at(fine,x,y)*1.5-c*2-chip*2.6,.8+.2*at(big,x,y)+.16*at(fine,x,y)-.28*c-.2*chip,.06]},
  // Painted steel, scratched and rusting where water sits.
  (x,y)=>{const scratch=edge(.79,.86,at(grain,x,y*2)),rust=edge(.6,.84,at(big,x+60,y+300)*.55+at(mid,x,y)*.25+at(fine,x,y)*.2)*.8;return [at(big,x,y)*.6+at(fine,x,y)*(.15+rust*1.8)-scratch*.4,.9+.14*at(big,x,y)+.12*scratch-.14*rust*at(fine,x,y),clamp(.62-.6*rust+.12*scratch)]},
  // Trapezoid steel sheet: eight ribs a repeat, lapped and screwed every two metres.
  (x,y)=>{const t=(x%64)/64,rib=edge(.1,.24,t)-edge(.56,.7,t),lap=1-edge(1,5,Math.abs(y-256)),screw=(x%64>20&&x%64<30&&Math.abs(y-268)<5)?1:0,rust=edge(.58,.82,at(big,x+60,y+300)*.5+at(mid,x,y)*.28+at(fine,x,y)*.22)*.8;return [rib*11+at(fine,x,y)*rust*1.6-lap*1.8+screw*3,.8+.16*rib+.12*at(big,x,y)-.18*lap-.12*edge(.55,.8,at(grain,y,x)),clamp(.55-.55*rust)]},
  (x,y)=>{const {id,e}=blocks(x,y,24,8,2.6,3),face=edge(.45,1.15,e);return [face*(4+id*1.2)+at(fine,x,y)*1.6+at(mid,x,y)*face,face?(.66+.42*id+.2*at(mid,x,y))*face+1.16*(1-face)*(.8+.3*at(fine,x,y)):1.05,.06]},
  // Timber: long grain with darker veins and the odd knot.
  (x,y)=>{const g=at(grain,x,y+at(big,x,y)*46),k=hash((x>>7)+5,(y>>7)+9)>.8?Math.hypot((x&127)-64,((y&127)-64)*2.2)/22:9,knot=1-edge(.5,1.1,k),vein=ridge(at(grain,x,y*2+120));return [g*2.6+at(fine,x,y)*.5-knot*.8,.66+.5*g-.12*edge(.8,.98,vein)-.3*knot+.07*at(fine,x,y),.1]},
  (x,y)=>{const {id,e}=blocks(x,y,5,3,4.4,9),face=edge(.35,1.7,e);return [face*(6+id*2)+at(mid,x,y)*4+at(fine,x,y)*1.6,(.7+.3*id+.3*at(mid,x,y))*(.52+.48*face)+.08*at(fine,x,y),.08]},
  (x,y)=>{const {id,e}=blocks(x,y,4,4,3.6,6),face=edge(.35,1.5,e),c=id>.8?crack(x,y,31):0;return [face*(3.4+id*1.4)+at(mid,x,y)*2.4+at(fine,x,y)-c*2,(.72+.26*id+.24*at(mid,x,y))*(.5+.5*face)-.2*c,.14]},
  // Split rock: broad shelves crossed by sharp cracks.
  (x,y)=>{const b=at(big,x,y),r=ridge(at(big,y+140,x+60));const m=at(mid,x,y),f=at(fine,x,y);const c=crack(x,y,120);return [b*26-edge(.95,.995,r)*4-c*5+m*9+f*6,.46+.46*m+.36*b+.36*f-.16*edge(.95,.995,r)-.22*c,.07]},
  // Bark splits into plates that run up the trunk.
  (x,y)=>{const r=ridge(at(ribs,x+at(mid,x,y)*14,y)),gap=edge(.76,.96,r);return [-gap*10+at(ribs,x,y)*5+at(mid,x,y)*3+at(fine,x,y)*1.4,.98-.52*gap+.24*(at(mid,x,y)-.5)+.12*(at(fine,x,y)-.5),.05]},
  // Rolled asphalt: pale stones in dark binder, cracks and mended patches.
  (x,y)=>{const s=at(fine,x,y),st=edge(.56,.7,s),c=crack(x,y,200),patch=edge(.63,.645,at(big,x+300,y+90));return [st*3.4+at(mid,x,y)*1.2-c*3+patch*1.2,.6+.42*st*(1-patch*.4)+.16*s+.24*at(big,x,y)-.3*c-.13*patch,.13+.06*patch]},
  // Earth with needles, twigs and small stones.
  (x,y)=>{const twig=edge(.8,.87,at(grain,x+at(big,x,y)*70,y))+edge(.8,.87,at(grain,y,x+at(big,y,x)*70)),st=edge(.8,.87,at(cells,x,y))*edge(.45,.6,at(mid,x,y));return [at(mid,x,y)*5+at(fine,x,y)*2+twig*1.6+st*4,.42+.6*at(mid,x,y)+.4*at(fine,x,y)+.26*twig+.24*st,.04]}
 ]
 const data=new Uint8Array(N*N*4*make.length),h=new Float32Array(N*N)
 make.forEach((f,l)=>{
  const o=l*N*N*4,scale=N/SPAN[l]/1000*63*DEPTH[l]
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x,[a,b,c]=f(x,y);h[i]=a;data[o+i*4]=clamp(b/1.6)*255;data[o+i*4+3]=clamp(c)*255}
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=y*N+x;data[o+i*4+1]=clamp(.5+(at(h,x-1,y)-at(h,x+1,y))*scale*.035)*255;data[o+i*4+2]=clamp(.5+(at(h,x,y-1)-at(h,x,y+1))*scale*.035)*255}
 })
 const t=new T.DataArrayTexture(data,N,N,make.length);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=filtering;t.needsUpdate=true
 return t
}
const sheet={value:null};let filtering=8
// Texture filtering for every map surface.
export function sharpen(n){filtering=n;if(sheet.value&&sheet.value.anisotropy!==n){sheet.value.anisotropy=n;sheet.value.needsUpdate=true}}
function dress(s){
 s.uniforms.surfaces=sheet
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 lay;varying vec2 vLay;flat varying float vKind;').replace('#include <begin_vertex>','#include <begin_vertex>\nvLay=lay.xy;vKind=lay.z;')
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nprecision highp sampler2DArray;uniform sampler2DArray surfaces;varying vec2 vLay;flat varying float vKind;vec4 skin;')
  .replace('#include <map_fragment>',`#include <map_fragment>
  skin=texture(surfaces,vec3(vLay,vKind));
  // A second, much wider look at the same surface hides the repeats.
  float broad=texture(surfaces,vec3(vLay.yx*.173+.31,vKind)).r;
  diffuseColor.rgb*=skin.r*1.6*(.72+.45*broad);
  if(vKind>2.5&&vKind<4.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.1,.055)*(.5+skin.r),smoothstep(.5,.06,skin.a)*.7);`)
  .replace('#include <normal_fragment_maps>',`{
   vec3 px=dFdx(vViewPosition),py=dFdy(vViewPosition);vec2 ux=dFdx(vLay),uy=dFdy(vLay);
   vec3 a=cross(py,normal),b=cross(normal,px),t=a*ux.x+b*uy.x,k=a*ux.y+b*uy.y;float size=inversesqrt(max(max(dot(t,t),dot(k,k)),1e-12));
   vec2 slope=(skin.gb-.5)*2.;normal=normalize(normal-(t*slope.x+k*slope.y)*size*-1.);
  }
  #include <normal_fragment_maps>`)
  .replace('#include <opaque_fragment>',`{
   // Sun and lamps glint on steel and wet stone. Shadows are already in the direct light.
   vec3 eye=normalize(vViewPosition);float rim=pow(1.-clamp(dot(normal,eye),0.,1.),4.);
   #if NUM_DIR_LIGHTS>0
   float hot=pow(max(0.,dot(normal,normalize(directionalLights[0].direction+eye))),mix(6.,70.,skin.a));
   outgoingLight+=reflectedLight.directDiffuse/(diffuseColor.rgb+.06)*hot*skin.a*.55;
   #endif
   #if NUM_HEMI_LIGHTS>0
   outgoingLight+=hemisphereLights[0].skyColor*skin.a*(.03+.2*rim);
   #endif
  }
  #include <opaque_fragment>`)
}
// A map material. Meshes that wear it need a lay attribute: texture u, v and the layer.
export function surfaced(o={}){
 sheet.value??=paint()
 const m=new T.MeshLambertMaterial({vertexColors:true,...o});m.onBeforeCompile=dress;return m
}
