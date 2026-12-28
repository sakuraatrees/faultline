// Every weapon model. See rig.mjs for the drawing units.
// meta drives the animation: grip and hold place the hands [u,v,...], mag.at is where a hand takes the magazine,
// mag.out is the way it leaves [u,v,x], rack is the handle worked after an empty reload, port is where brass exits.
import {Rig} from './rig.mjs'
import {hand,frame,relaxed} from './gloves.mjs'
import {GUNS} from './weapons.mjs'
// K parkerized steel, F polymer furniture, B barrel steel, L bare moving parts.
const K=0x2a2d31,F=0x212325,B=0x33363a,L=0x74797d,D=0x0c0d0f,GR=0x3a3c3e,S=0x8d9296,TAN=0x9a8260,W=0x5a3017,BR=0xb98a3e
// A trigger guard bent from one strip of metal, or moulded thicker in polymer.
const guard=(r,u0,u1,t,b,cls='metal',c=K,w=1.05)=>r.poly(cls,c,w,[u0-.1,t,u1,t,u1-.1,b+1.3,u1-1.2,b+.05,u0+1.4,b,u0+.1,b+1],{r:.75,hr:.8,b:.14,holes:[[u0+.42,t-.1,u0+.5,b+1.25,u0+1.55,b+.42,u1-1.35,b+.46,u1-.52,b+1.4,u1-.44,t-.1]]})
const trigger=(r,u,v,c=K)=>r.on('trigger').poly('metal',c,.7,[u-.45,v+.1,u+.75,v+.1,u+.42,v-1,u+.5,v-1.9,u+1,v-2.65,u+.62,v-2.8,u+.02,v-2.1,u-.12,v-1.1],{r:.25,b:.14}).on('body')
const bore=(r,u,v=0,k=.42)=>r.tube('metal',0x040405,u-.6,u+.03,v,k)
// A rifle pistol grip: oval in section, with a finger shelf, a flared foot and checkered sides.
function argrip(r,cls='poly*',c=F,w=3){
 r.poly(cls,c,w,[-2.2,-2.8,3.9,-2.8,3.5,-4.6,2.7,-5.3,2.5,-6.9,2.95,-7.6,2.35,-8.4,1.75,-11.9,1.15,-12.6,-3,-12.9,-3.4,-12.2,-2.8,-8.6,-2.5,-5.6,-3.1,-4],{r:.6,b:.65,bt:1.1})
 return r.poly('grip',0x1d1f21,w+.1,[-1.8,-5.6,1.7,-5.8,1.9,-7.4,1.2,-11.6,-2.6,-11.8,-2,-8.4],{r:.45,b:.05}).rect('poly',D,-2.5,1,-13.05,-12.75,1.9)
}
function flash(r,u,v=0,c=D,k=1.28){
 r.tube('metal',B,u-1.3,u-.5,v,k*.92,{n:6}).tube('metal',c,u-.5,u+3.6,v,k)
 for(let i=0;i<6;i++){const a=i*Math.PI/3;r.rect('metal',0x040405,u+.6,u+3.1,v+Math.sin(a)*k*.93-.12,v+Math.sin(a)*k*.93+.12,.24,{x:Math.cos(a)*k*.93,b:0})}
 r.ring('metal',c,u+3.55,v,k*.86,.14);bore(r,u+3.6,v,.5)
}
// A stepped barrel: [end, radius] for each length of it.
function barrel(r,u,v,...steps){for(const [e,n,c=B] of steps){const k=n*1.24;r.tube('steel',c,u,e,v,k,{n:18}).tube('steel',c,e-.25,e+.25,v,k,{r2:k*.86,n:18});u=e}return r}
const rear=(r,u,v,h,c=K)=>{r.poly('metal',c,2,[u-1.2,v,u+1.3,v,u+1.1,v+.6,u-1,v+.75],{r:.12});for(const x of [-.66,.66])r.poly('metal',c,.3,[u-.6,v+.5,u+.8,v+.5,u+.4,v+h,u-.35,v+h],{x,r:.2});r.rect('metal',c,u-.35,u+.35,v+.5,v+h-1,1.1);r.pin('metal',c,u-.7,v+1.1,.42,1,1.1);return r}
function scope(r,u0,u1,v,o={}){
 const {k=1.55,bell=2.7,eye=2.15,c=K}=o,m=(u0+u1)/2
 r.tube('metal',c,u0+6,u1-7,v,k,{n:28}).tube('metal',c,u1-8.5,u1-5,v,k,{r2:bell,n:28}).tube('metal',c,u1-5,u1,v,bell,{n:28})
 r.tube('metal',c,u0+4,u0+6.5,v,eye,{r2:k,n:28}).tube('rubber',D,u0,u0+4.2,v,eye,{n:28})
 for(let i=0;i<4;i++)r.tube('rubber',0x15171a,u0+4.6+i*.42,u0+4.8+i*.42,v,eye*.99,{n:28})
 r.tube('glass',0x23456e,u1-.2,u1+.05,v,bell*.9,{n:28}).tube('glass',0x16324a,u0-.05,u0+.2,v,eye*.88,{n:28}).ring('metal',c,u1,v,bell*.95,.16).ring('rubber',D,u0,v,eye*.95,.18)
 // Turrets with coin slots, knurled caps and a white index line.
 r.tube('metal',c,m-1.5,m+1.5,v,k+.16,{n:28}).post('metal',c,m,v+k-.2,v+k+1.5,1.05,{n:20}).pin('metal',c,m,v,1.02,k*2+2.8,0,20).ring('metal',S,m+4.6,v,k+.02,.05)
 for(let i=0;i<14;i++){const a=i*Math.PI/7;r.post('metal',D,m+Math.cos(a),v+k+.3,v+k+1.4,.1,{x:Math.sin(a),n:5})}
 r.rect('metal',D,m-.8,m+.8,v+k+1.46,v+k+1.52,.18,{b:0,r:0}).rect('glow',0xb9c0c4,m-1.12,m-1.04,v+k+.1,v+k+.5,.07,{b:0,r:0})
 for(const u of [m-4.6,m+4]){
  r.tube('metal',c,u-.8,u+.8,v,k+.34,{n:24}).poly('metal',c,1.9,[u-1,o.base??v-k-1.6,u+1,o.base??v-k-1.6,u+.8,v-k+.5,u-.8,v-k+.5],{r:.15})
  for(const x of [-1,1])r.rect('metal',c,u-.75,u+.75,v-.42,v+.42,.7,{x:x*(k+.5)}).screw(u-.35,v,.1,x*(k+.86),.2).screw(u+.35,v,.1,x*(k+.86),.2)
  r.pin('metal',c,u,(o.base??v-k-1.6)+.5,.5,2.9,0,6)
 }
 return r
}
function brass(r,n,u,v,x=0){for(let i=0;i<n;i++)r.tube('steel',BR,u,u+2.6,v-i*.9,.42,{x:x+(i%2?.2:-.2),n:10}).tube('steel',0xa3603a,u+2.6,u+3.6,v-i*.9,.38,{r2:.12,x:x+(i%2?.2:-.2),n:10});return r}
// Small controls: a pivot pin, a lever [u,v] outline on one side, and a round button.
const pins=(r,w,...at)=>{for(const [u,v,k=.26] of at)r.pin('steel',0x565b5f,u,v,k,w);return r}
const lever2=(r,x,pts,c=GR)=>r.poly('metal',c,.26,pts,{x,r:.18,b:.07})

// guard and hole shape the trigger guard, tex colours the grip texture, pad draws the magazine's foot and more adds
// a gun's own details.
// Pistols share a slide, frame, grip and magazine, each with its own proportions and controls.
function pistol(o){
 const r=new Rig(),{L:l=17,top=1.7,bot=-1.15,w=2.6,c=K,cf=F,S0='metal*',F:fr='poly*',g=-11.6,rake=1.6,front=0,flare=0,cut=.7,sq=false,hump=0,groove=0}=o,x1=w/2
 const face=o.face||[l,bot+.2,l,top-.6,l-.35,top]
 r.on('slide').poly(S0,c,w,[-1.7,bot,...face,-1.45,top,-1.75,top-.45],{r:.12,b:o.round??.3,bt:o.deep??.55})
 r.slots('metal',D,-1.2,2.3,bot+.2,top-.5,o.serr||7,w+.03,{fill:.36,slant:o.slant||0})
 if(front)r.slots('metal',D,l-4.6,l-1.6,bot+.25,top-.55,6,w+.03,{fill:.36,slant:o.slant||0})
 // Ejection port: a dark outline with the barrel hood sitting in it, and the extractor behind.
 if(!o.open)r.rect('metal',0x070809,5.4,9.6,.3,top+.012,w*.66,{x:x1-w*.33+.012,r:.1,b:0}).rect('steel',o.hood||0x6a6f73,5.62,9.36,.42,top+.03,w*.6,{x:x1-w*.3+.026,b:.12}).rect('steel',0x4c5054,2.6,5.3,.42,.78,.1,{x:x1+.01,b:.02})
 // The back of the slide faces the player: a cover plate, its catch and the notch of the sight.
 r.rect('metal',D,-1.86,-1.72,bot+.25,top-.7,w*.56,{b:.05}).pin('metal',0x050506,-1.8,bot+.8,.24,.3).rect('metal',GR,-1.9,-1.8,bot+.95,bot+1.35,w*.3,{b:.02})
 const h=top+(o.sight||.62)
 r.poly('metal',D,w*.76,[-1.2,top-.06,.7,top-.06,.1,h-.44,-1.2,h-.4],{r:.1,b:.08});for(const x of [-.62,.62])r.poly('metal',D,.62,[-1.2,top,.35,top,-.1,h,-1.2,h],{x,r:.08,b:.05})
 r.poly('metal',D,.42,[l-1.9,top-.05,l-.7,top-.05,l-.85,h,l-1.2,h],{r:.06,b:.04})
 for(const x of [-.62,.62])r.ball('glow',0xb9ffce,-1.21,h-.27,x,.03,.1,.1)
 r.ball('glow',0xb9ffce,l-1.36,h-.27,0,.05,.1,.1)
 r.on('body').tube('steel',o.bc||0x63686c,4,l+(o.poke||.12),0,.72,{n:18});bore(r,l+(o.poke||.12),0,.48);if(!o.fixed)r.tube('steel',0x4c5054,l-1.2,l-.12,bot+.32,.34)
 // Frame: dust cover, guard and grip in one flowing outline.
 r.poly(fr,cf,w-.08,[-1.4,bot+.12,l-cut,bot+.05,l-cut-.15,-2.05,l-cut-.6,-2.35,10.6,-2.72,9.4,-3,3.6,-3.1,2.6,-2.3,-1.2,-2.2],{r:.25,b:.24,bt:.42})
 const q=sq?[3,-2.4,10.5,-2.5,10.55,-5.1,10,-6.15,5.1,-6.2,3.4,-5.3]:[3,-2.4,10.2,-2.5,10,-4.6,9.1,-5.9,7.4,-6.25,5,-6.15,3.4,-5.2]
 r.poly(fr,cf,o.gw||1.05,o.guard||q,{r:o.gr||.6,hr:.7,b:.2,bt:.3,holes:[o.hole||[4,-2.95,9.5,-2.98,9.35,-4.6,8.6,-5.35,7.2,-5.6,5.3,-5.55,4.05,-4.8]]})
 const back=v=>-2.35-rake*.95*(-v-3)/8.4-hump*Math.sin(Math.PI*Math.min(1,Math.max(0,(-v-4)/7))),fore=v=>3.35-rake*1.05*(-v-3)/8.4-.32*Math.sin(Math.PI*Math.min(1,(-v-3)/7)),wave=[],spine=[]
 for(let i=1;i<=9;i++){const v=-3+(g+3)*i/9.6;wave.push(fore(v)-groove*Math.cos(i*Math.PI*2/3),v);spine.unshift(back(v),v)}
 r.poly(fr,cf,w+flare+.1,[-2.9,bot+.12,-3.7,bot-.25,-3.45,bot-.8,-2.45,-2.5,...spine.reduce((p,_,i,a)=>i%2?p:[a[i],a[i+1],...p],[]),back(g),g-.3,fore(g)+.15,g,...wave.reduce((p,_,i,a)=>i%2?p:[a[i],a[i+1],...p],[]),3.6,-3,3.9,-2.3,3.9,bot+.1],{r:.3,b:.62,bt:(w+flare)*.36})
 // Checkered side panels, kept inside the flat of the grip.
 const lo=g+.75,panel=[back(-4.8)+.95,-4.8,fore(-4.8)-.85,-4.9,fore(-8)-.8,-8,fore(lo)-.8,lo,back(lo)+.9,lo-.1,back(-8)+.9,-8]
 if(!o.plates)r.poly('grip',o.tex||0x1d1f21,w+flare+.16,panel,{r:.35,b:.04});else r.poly(...o.plates,w+flare+.34,panel.map((n,i)=>i%2?n+(i<4?o.tall||0:0):n+(i%6<4&&i>1&&i<8?.25:-.25)*(o.tall?2.4:1)),{r:.55,b:.22,bt:.3}).screw(back(-5.6)+1.9,-5.8,w+flare+.38,0,.27).screw(back(lo)+2,lo+1,w+flare+.38,0,.27)
 if(o.rail)r.slots('metal',D,l-cut-4.8,l-cut-.6,-2.75,-2,4,w-.3,{fill:.42})
 lever2(r,-x1-.04,[1.3,-1.3,4.9,-1.42,5.2,-1.72,5,-2,3.4,-1.8,1.5,-1.82]).rect('metal',GR,7,8.1,-1.82,-1.42,w+.06,{b:.04}).pin('metal',D,3,-3.35,.4,w+.12,0,14)
 pins(r,w-.02,[-.5,-1.75,.2],[4.5,-2.3,.22])
 if(o.safety)lever2(r,-x1-.06,[-1.7,-1.25,1,-1.3,1.1,-1.75,-.8,-1.85,-1.9,-1.7]).pin('metal',GR,-.3,-1.5,.36,w+.24)
 if(o.hammer!==false)r.on('hammer').poly('metal',GR,.72,[-2,-.9,-1.2,-.6,-1.45,.9,-2.2,1.75,-3.05,1.6,-3.1,1.05,-2.5,.5],{r:.28,b:.12}).slots('metal',D,-3.1,-2.2,1.2,1.68,4,.74,{fill:.4}).on('body')
 trigger(r,6.1,-2.9,o.tc||K)
 r.on('mag').poly('metal',GR,w-.7,[-1.2,-3.4,2.6,-3.4,1.9-rake,g+.1,-2.4-rake,g-.2],{r:.2});if(o.pad)o.pad(r);else r.poly('poly',D,w+flare*.6,[-2.9-rake,g-.35,2.3-rake,g-.05,2.75-rake,g-.45,2.55-rake,g-.95,-2.9-rake,g-1.2],{r:.25,b:.2})
 brass(r,2,-.6,-2.6);r.on('body');o.more?.(r,{fore,back,h,x1})
 r.meta={grip:[.5-rake*.25,-6.9,.12+rake*.06],hold:[.9,-7.3,'wrap'],muzzle:[l+.6,0],port:[7.5,1.2,1.2],sight:h,mag:{at:[-1-rake,g-3.4],out:[-.28*rake/1.6,-1,0],free:true},rack:{part:'slide',at:[.2,1,0],travel:o.travel||4.2},kind:'pistol',...o.meta}
 return r
}
// A compact Glock: black slide, tan frame with textured panels and finger grooves, and a long black magazine foot.
function glock(){
 const t=0x7d6954,k=0x5f4f3f
 return pistol({L:16.6,top:1.75,w:2.7,c:0x25282b,cf:t,serr:7,hammer:false,rake:2.1,groove:.24,round:.2,deep:.3,flare:.15,tex:k,face:[16.4,-1.1,16.6,-.7,16.6,1.2,16.1,1.75],
  guard:[3,-2.3,11,-2.4,11.3,-3,11,-5.5,10.6,-6.35,5.2,-6.4,3.4,-5.4],hole:[4,-2.95,9.7,-2.98,9.6,-4.9,9,-5.5,5.4,-5.62,4.05,-4.8],gr:.45,gw:1.3,
  pad:r=>r.poly('poly',0x1a1c1e,2.86,[-5.15,-11.75,.45,-11.55,1.55,-11.9,1.75,-13.1,1.2,-13.55,-4.9,-13.65,-5.3,-13.1],{r:.35,b:.3,bt:.5}).rows('poly',D,-4.7,1.1,-13.2,-12.2,4,2.9,{fill:.4}),
  more(r,{fore}){
   // Ribs on the hooked guard, a moulded shelf along the dust cover, the thumb rest and small steel controls.
   r.rows('poly',k,10.6,11.14,-5.3,-3.1,8,1,{fill:.5,lean:.2}).poly('poly*',t,2.74,[4.2,-1.35,15.4,-1.35,15.2,-1.75,4.4,-1.8],{r:.12,b:.08})
   r.rect('metal',D,9.3,10.6,-2.35,-1.5,2.72,{r:.3,b:.05}).pin('metal',GR,9.95,-1.92,.2,2.8)
   r.rect('poly',0x1b1d1f,2.35,3.35,-4.25,-3.35,2.98,{r:.2,b:.1}).pin('steel',0x565b5f,7.4,-2.05,.24,2.7)
   for(let i=0;i<3;i++)r.rect('grip',k,fore(-5.2-i*2.3)-.5,fore(-5.2-i*2.3)+.13,-5.75-i*2.3,-4.65-i*2.3,1.5,{r:.2,b:.05})
   // The end of the recoil spring rod under the muzzle.
   r.ring('steel',0x7b8084,16.63,0,.74,.07).on('slide').ring('metal',0x5c6165,16.6,-.83,.32,.07).on('body')
  }})
}
// A USP with stepped slide, tall target sights, a ribbed grip and a long three-piece silencer.
function usp(){
 const c=0x2b2e31,f=0x26282b,r=pistol({L:17.8,top:1.85,w:2.85,c,cf:f,serr:9,rake:1.6,sq:true,hump:.16,safety:true,deep:.5,round:.32,flare:.1,sight:1.05,gw:1.3,gr:.4,groove:0,face:[17.8,-1,17.8,.7,17.1,1.85],
  guard:[3,-2.4,11.2,-2.4,11.3,-3.2,10.9,-5.7,10.4,-6.35,5.1,-6.4,3.4,-5.4],hole:[4,-2.95,9.8,-2.98,9.65,-5,9,-5.55,5.4,-5.62,4.05,-4.8],
  pad:r=>r.poly('poly',0x1b1d1f,2.95,[-4.7,-11.9,.75,-11.7,1.5,-12.1,1.35,-13,.8,-13.25,-4.7,-13.35,-5,-12.8],{r:.3,b:.28,bt:.45}),
  more(r,{fore,back}){
   // The slide steps out along its lower edge, and the dust cover carries a mounting groove.
   r.on('slide').poly('metal*',c,3.02,[5.2,-1.12,17.6,-1.12,17.6,-.42,16.9,-.2,5.6,-.2],{r:.15,b:.12}).rect('metal',GR,-1.1,.6,1.8,2.35,2.3,{b:.1}).pin('metal',0x565b5f,-.2,2.12,.2,2.4).on('body')
   r.rect('metal',D,11.4,16.6,-2,-1.72,2.84,{b:0}).rows('poly',D,10.6,11.1,-5.4,-3.3,8,1,{fill:.45,lean:.25})
   for(let i=0;i<11;i++){const v=-4.3-i*.62;r.rect('poly',0x1b1d1f,fore(v)-.4,fore(v)+.1,v-.17,v+.17,1.7,{r:.05,b:.04}).rect('poly',0x1b1d1f,back(v)-.1,back(v)+.4,v-.17,v+.17,1.7,{r:.05,b:.04})}
   lever2(r,-1.55,[-1.5,-1.1,.6,-1.2,3,-1.35,3.2,-1.7,.8,-1.85,-1.2,-1.75],0x33373a)
  }})
 suppressor(r,19.2,38.4,0,1.72,0x2a2d2f)
 // Joints between the silencer's sections, with shallow wrench holes round each.
 r.tube('metal',0x3a3e41,18.2,19.4,0,1.5,{n:28})
 for(const u of [25.4,31.8]){r.tube('metal',D,u,u+.14,0,1.735,{n:28}).ring('metal',GR,u+.35,0,1.71,.05);for(let i=0;i<5;i++){const a=i*1.257+.35;r.ball('metal',0x0b0c0d,u-1.1,Math.sin(a)*1.66,Math.cos(a)*1.66,.3,.14,.14)}}
 r.meta.muzzle=[39,0];return r
}
// A dark steel Desert Eagle: a heavy sloped barrel with a rail beneath, a scooped slide and wide rubber grips.
function deagle(){
 const c=0x43484c,e=0x60666a,r=pistol({L:24.6,top:2.6,bot:-1.3,w:3.35,c,cf:e,F:'steel*',S0:'steel*',serr:12,g:-12.6,rake:2.2,flare:.3,face:[15.4,-1.3,15.2,-.35,13.4,-.1,12.5,.6,12.1,1.5,12.1,2.6],sight:.8,hood:0x6b6f72,bc:0x54595d,cut:1,travel:4.2,round:.4,deep:.85,fixed:true,hump:.2,gw:1.25,gr:.5,plates:['grip',0x191b1d],tall:1.2,
  guard:[3,-2.4,11.2,-2.5,11.3,-3.3,10.8,-5.6,10.1,-6.4,5.2,-6.5,3.4,-5.4],hole:[4,-2.98,9.9,-3,9.7,-4.8,9,-5.6,5.4,-5.75,4.05,-4.9],
  pad:r=>r.poly('metal',0x191b1d,3.35,[-5.25,-12.95,.35,-12.7,1.1,-13.05,.9,-13.5,-5.1,-13.7,-5.4,-13.35],{r:.2,b:.18}),
  more(r,{fore,back}){
   r.rail(c,11.8,23.4,-2.2,{down:true,w:2.3,cls:'metal'})
   // The round safety with its thumb lever, on both sides of the slide.
   r.on('slide').pin('steel',0x8d9296,.1,.65,.85,3.72,0,20).pin('metal',D,.1,.65,.42,3.78,0,14)
   for(const s of [-1,1])r.poly('steel',0x8d9296,.34,[-.3,1.3,.7,1.35,2.6,1.05,2.7,.5,.8,.1,-.2,.2],{x:s*1.84,r:.2,b:.1})
   r.on('body')
   lever2(r,-1.8,[1.2,-1.1,5.4,-1.2,6.6,-1.35,6.7,-1.95,4.6,-1.95,1.5,-1.75],0x6d7276).slots('metal',D,5.2,6.5,-1.85,-1.45,4,.3,{x:-1.85,fill:.4})
   // A long tang over the hand, and a round badge on each grip panel.
   r.poly('steel*',e,2.3,[-1.4,-1.25,-4,-1.35,-5,-1.95,-4.4,-2.25,-3.1,-2.4,-2.2,-3.2],{r:.25,b:.3,bt:.5})
   const u=(fore(-6.4)+back(-6.4))/2+.2;r.pin('rubber',0x2b2e30,u,-6.4,.95,4.06,0,20).pin('grip',0x141618,u,-6.4,.78,4.1,0,20)
  }})
 // The barrel is a fixed block with sloping sides, a flat rib on top and a cut-back nose.
 r.poly('steel*',c,3.2,[11.6,-1.2,23.7,-1.2,24.6,-.5,24.6,1.2,23.9,2.6,11.6,2.6],{r:.25,b:.7,bt:1.2}).rect('steel*',c,12.3,23.9,2.4,2.72,1.35,{b:.06}).slots('metal',0x2c3033,13,22.4,2.5,2.77,16,1.2,{fill:.4}).poly('metal',D,.42,[21.9,2.65,23.8,2.65,23.4,3.4,22.9,3.4],{r:.08,b:.05})
 r.tube('steel',0x8b9094,24.3,24.72,.2,1.02,{n:24});bore(r,24.8,.2,.76);r.meta.sight=3.4;return r
}
function suppressor(r,u0,u1,v,k,c=K,cls='metal*'){
 r.tube(cls,c,u0,u1-.4,v,k,{n:28}).tube('metal',c,u1-.4,u1,v,k,{r2:k*.86,n:28}).tube('metal',D,u0-.7,u0,v,k*.72,{r2:k*.96,n:24})
 for(let i=0;i<9;i++)r.ring('metal',D,u0+.8+i*.3,v,k*.985,.06)
 r.ring('metal',D,u1-2.2,v,k,.05).ring('metal',GR,u1,v,k*.62,.2);bore(r,u1,v,.55)
}
function ar(silenced){
 const r=new Rig(),P='metal*',c=K
 // Upper receiver, then the lower with its sloped buffer tower and a flared magazine well.
 r.poly(P,c,2.75,[-5.3,-.95,-5.3,1.3,-4.5,2,16.4,2,16.8,1.7,16.8,-1.2],{r:.3,b:.5,bt:.7})
 r.poly(P,c,2.5,[-5.7,1,-6.2,.4,-6,-1.7,-4.4,-3.2,-1.4,-3.65,9.4,-3.65,9.6,-1.1,-4.4,-1],{r:.4,b:.25})
 r.poly(P,c,2.98,[9.35,-1.2,16.75,-1.2,16.9,-5.4,17.35,-6.7,9,-7.1,9.35,-5],{r:.3,b:.32}).poly('metal',D,3.02,[10.4,-2.4,15.8,-2.4,16,-5.6,10.2,-5.9],{r:.4,b:0,holes:[[10.5,-2.5,15.7,-2.5,15.9,-5.5,10.3,-5.8]],hr:.35})
 r.seam(-5,16.6,-1.08,2.76).rail(c,-4.8,16.4,1.95)
 r.port(c,7.3,13.3,-.6,1.15,1.38).poly('metal',c,.24,[7.2,-1.55,13.4,-1.55,13.4,-.78,7.2,-.78],{x:1.46,r:.1}).tube('metal',c,7.4,13.2,-.78,.13,{x:1.5})
 r.poly('metal*',c,.7,[4.6,-.5,6.6,-.9,6.7,1.2,5.4,1.1],{x:1.5,r:.3,b:.3}).tube('metal',c,1.6,4.6,.5,.62,{x:1.62,n:14}).tube('metal',D,1.2,1.75,.5,.5,{x:1.62,n:10})
 pins(r,2.62,[-3.6,-2,.34],[3.4,-2.6],[6.8,-2.9],[15,-1.95,.34]);const o=silenced?-1:1
 r.pin('metal',D,1.4,-1.95,.62,.3,-1.3);lever2(r,-1.5,[1.1,-2.15,3.1,-2.2,3.2,-1.8,1.4,-1.65]).pin('metal',GR,12.2,-2.5,.55,.5,1.4,16).poly('metal',GR,.3,[8.4,-1.5,10.6,-1.4,10.7,-2.2,9.7,-2.4,9.5,-3.5,8.6,-3.5],{x:-1.42,r:.2,b:.08})
 guard(r,3.5,9.35,-3.4,-6.35,'metal',c);argrip(r);trigger(r,6.2,-3.4)
 r.on('bolt').rect('steel',L,7.5,13.1,-.5,1.05,.14,{x:1.42}).slots('metal',D,8,10.4,-.3,.8,4,.16,{x:1.42,fill:.3}).on('charge').poly('metal',c,1.2,[-6.4,1.15,2,1.15,2,1.8,-6.4,1.8],{r:.1}).poly('metal',c,4.7,[-6.7,1.05,-5.3,1.05,-5,1.9,-6.4,2],{r:.25,b:.2}).slots('metal',D,-6.5,-5.4,1.2,1.85,3,4.74,{fill:.4}).on('body')
 // Buffer tube with its castle nut and sling plate.
 r.tube('metal',c,-24,-6,.2,1.42,{n:24}).tube('metal',c,-7.4,-6.4,.2,1.72,{n:18}).poly('metal',c,2.9,[-6.4,1.7,-6,1.7,-5.9,-2.6,-6.5,-2.2],{r:.15});for(let i=0;i<4;i++)r.rect('metal',D,-7.45,-6.9,.2+Math.sin(i*1.57+.8)*1.62-.2,.2+Math.sin(i*1.57+.8)*1.62+.2,.4,{x:Math.cos(i*1.57+.8)*1.62,b:0})
 if(silenced){
  r.poly('poly*',F,3.6,[-11,1.9,-12,2.35,-28.2,2.35,-29.1,1.4,-29.1,-9.6,-28.2,-10.5,-26.4,-10.1,-24.6,-7.6,-17.4,-3.2,-13,-2.5,-11,-1.6],{r:.8,b:.7,bt:1.15}).poly('poly',D,3.64,[-26.4,-1.9,-26.6,-6.2,-18.6,-2],{r:.7,b:.05}).seam(-28.4,-12,.9,3.3)
 }else{
  r.poly('poly*',F,3.7,[-11.4,2.2,-28,2.35,-28.6,1.6,-28.6,-2.9,-26,-3.4,-14,-3.3,-11.4,-1.8],{r:.6,b:.65,bt:1.15}).poly('poly*',F,2.5,[-28.6,1,-28.6,-10.6,-27.6,-11.4,-26.2,-10.7,-18.2,-3,-18.6,-2],{r:.6,b:.4,bt:.6,hr:.8,holes:[[-27.1,-3.9,-27.1,-8.8,-21.6,-3.9]]}).poly('poly*',F,1.5,[-13.8,-3,-22.4,-3,-22.4,-4.2,-17.8,-4.5,-16.2,-5.7,-14.8,-5.6],{r:.4,b:.25}).seam(-28,-12,-1.6,3.7).slots('poly',D,-26.6,-13.6,1.1,1.7,7,3.5,{fill:.5})
 }
 r.poly('rubber',D,3.4,[-28.4,2.2,-29.9,1.9,-30.3,.4,-30.1,-9.8,-29.4,-11.4,-28.3,-11],{r:.45,b:.35}).rows('rubber',0x17181a,-30.32,-29.4,-10,1.4,14,2.9,{fill:.4})
 r.on('mag').clip('metal*',GR,{u:13.1,v:-4.4,len:14.6,depth:5.7,w:2.3,lean:.03,bend:.15,ribs:[-.52,.02,.56],bands:[.93]});brass(r,2,11.2,-3.9);r.on('body')
 if(silenced){
  barrel(r,16,0,[37,.86],[39,.7]);r.tube('poly*',F,17,34.6,.1,2.35,{r2:2.2,n:28}).tube('metal',c,16.2,17.6,.1,2.7,{n:28}).tube('metal',c,34.4,35.2,.1,2.28,{r2:1.7,n:28})
  for(let i=0;i<7;i++)for(const a of [-.95,.55])for(const x of [-1,1])r.rect('metal',0x070809,18.7+i*2.2,20.1+i*2.2,.1+a-.32,.1+a+.32,.3,{x:x*Math.sqrt(2.28**2-a*a)-x*.1,r:.28,b:0})
  r.rail(c,17.4,34,2.3);suppressor(r,39.6,57,0,1.72,c)
 }else{
  barrel(r,16,0,[36,.95],[42,.78],[46.6,.84]);r.poly('poly*',F,4.1,[17.7,-2.1,34.4,-2.1,34.4,2.1,17.7,2.1],{r:.7,b:.8,bt:.9}).tube('metal*',c,16.2,17.9,0,2.75,{r2:2.45,n:28})
  for(let i=0;i<9;i++)r.ring('metal',c,16.45+i*.15,0,2.73-i*.03,.045)
  r.rail(c,18,34.2,2).rail(c,18,34.2,-2,{down:true}).sideRail(c,18,34.2,0,-2.05).sideRail(c,18,34.2,0,2.05).tube('metal',c,34.2,35.2,0,2.3,{r2:1.7,n:24})
  for(const x of [-1.45,1.45])for(const v of [-1.45,1.45])r.slots('metal',0x070809,19.4,33.4,v-.22,v+.22,6,.3,{x:x*1.2,fill:.45})
  flash(r,47)
 }
 // The front sight tower doubles as the gas block.
 r.poly('metal',c,1.15,[36.7,-.6,41.5,-.6,41.3,1.5,40,5.4,38.8,5.4,37,1.4],{r:.3,hr:.35,b:.12,holes:[[38.1,1.25,40.5,1.25,39.6,3.7,38.85,3.7]]}).tube('metal',c,36.5,38,0,1.2,{n:18}).tube('metal',c,40.2,41.7,0,1.2,{n:18}).post('steel',S,39.35,5.2,5.95,.14).tube('steel',B,31,37.4,1.25,.3).rect('metal',c,38,40.2,-1.9,-1,.6,{r:.3})
 for(const x of [-.55,.55])r.poly('metal',c,.24,[38.7,5,40,5,39.85,6.7,38.9,6.7],{x,r:.2})
 rear(r,.6,2.65,3.65,c)
 r.meta={grip:[.3,-7.6,.2],hold:[silenced?26:27,0,'cup',2.6],muzzle:[silenced?57.5:51,0],port:[10,.6,1.7],sight:5.95,mag:{at:[13.4,-14.5],out:[.16,-1,0]},rack:{part:'charge',at:[-6,1.5,-1.4],travel:6},cycle:['bolt',4.5],kind:'mag'}
 return r
}
// Stamped receiver, ribbed cover, controls and front end shared by the Kalashnikov family.
function kalash(r,c,cover=true){
 r.poly('metal*',c,3,[-5.6,-3.55,-5.6,.35,19.2,.35,19.2,-3,10,-3.55],{r:.25,b:.14}).poly('metal*',c,2.86,[-5.5,.2,-5.5,1.35,-4.9,2.1,-3.6,2.5,15.4,2.65,16.7,2.1,16.7,.2],{r:.5,b:.8,bt:1.15})
 if(cover)for(let i=0;i<5;i++){const u=-1.5+i*3.1;r.sweep('metal*',c,[[u,.6,-1.42],[u,1.5,-1.4],[u,2.15,-1.12],[u,2.5,-.55],[u,2.52,0],[u,2.5,.55],[u,2.15,1.12],[u,1.5,1.4],[u,.6,1.42]],Array(9).fill(.19),{n:6})}
 // Magazine dimple, rivets, the long selector and its notch line.
 r.poly('metal',D,3.04,[11,-1.05,14.6,-1.05,14.6,-2.5,11,-2.5],{r:.35,b:.03,hr:.3,holes:[[11.12,-1.17,14.48,-1.17,14.48,-2.38,11.12,-2.38]]}).seam(-5.3,17,.3,3)
 for(const [u,v,k] of [[-4.6,-.7,.24],[-4.6,-2.6,.24],[1.6,-1.7,.26],[4.9,-1.9,.26],[8.8,-3,.2],[17.8,-.9,.28],[17.8,-2.2,.28],[16.4,-.5,.2]])r.ball('steel',0x4d5256,u,v,1.5,k,k,.1).ball('steel',0x4d5256,u,v,-1.5,k,k,.1)
 r.port(c,8.4,15.4,.35,1.55,1.4,.12).poly('metal',GR,.2,[-1.2,-1.35,-.2,-1.5,8.2,-.35,8.7,.05,8.2,.25,-1,-.5],{x:1.62,r:.2}).pin('metal',GR,-.6,-.95,.62,.34,1.62,16).rect('metal',GR,7.6,8.5,-.5,.05,.5,{x:1.8})
 r.rect('metal',c,-6.2,-5.4,.6,1.7,1.1,{r:.2})
}
function ak(o={}){
 const r=new Rig(),g=o.galil,wood=g?'poly*':'wood*',wc=g?F:W,c=g?K:0x2b2b2c
 kalash(r,c);guard(r,3,9.5,-3.4,-6.25,'metal',c);trigger(r,6,-3.4);r.poly('metal',c,1.1,[9.2,-3.3,10.4,-3.3,10.3,-5.2,9.7,-5.6,9.3,-4.6],{r:.2})
 if(g)argrip(r);else r.poly('wood*',W,2.9,[-2.4,-3.4,3,-3.4,2.6,-5,1.9,-7.4,1.7,-11.6,1,-12.6,-3.2,-13,-3.7,-12.2,-3,-8],{r:.7,b:.75,bt:1.15}).poly('grip',0x3b1e0e,3,[-2,-6,1,-6,.9,-11.4,-2.8,-11.7,-2.4,-8.4],{r:.5,b:.04}).screw(-1,-12.9,.8,0,.4)
 if(g){
  for(const x of [-.95,.95])r.sweep('metal',c,[[-5.4,-.6,x],[-26.6,-.9,x]],[.55,.55])
  r.poly('poly*',F,3.2,[-22,.6,-28.4,.4,-28.9,-.2,-28.9,-10.4,-27.6,-11.2,-25.9,-10.4,-22.4,-3.2],{r:.7,b:.55,bt:1,hr:.6,holes:[[-24.6,-2.2,-27.1,-2.6,-27.2,-8]]}).sweep('metal',c,[[-5.6,-2.7,0],[-15,-4,0],[-26,-9.6,0]],[.5,.5,.5]).poly('rubber',D,3.3,[-28.6,.3,-30,0,-30.3,-1,-30.2,-10,-29.4,-11.2,-28.6,-11],{r:.45,b:.35}).poly('metal',c,2.7,[-5.3,.2,-7,.2,-7,-3.3,-5.3,-3.4],{r:.2})
 }else r.poly('wood*',W,3.7,[-5.5,.1,-8,.2,-12,-.1,-29.4,-1.7,-30.2,-2.3,-29.5,-13.2,-28.3,-13.7,-20,-9.3,-11.6,-5.1,-8,-3.7,-5.5,-3.3],{r:.9,b:.95,bt:1.5}).poly('metal',GR,3.4,[-29.5,-1.8,-30.4,-2.1,-29.6,-13.7,-28.7,-13.7],{r:.2}).screw(-29.95,-5,.5,0,.34).poly('metal',c,2.6,[-5.4,.15,-8.6,.35,-8.6,-.1,-5.4,-.2],{r:.05}).pin('metal',GR,-24,-7.6,.7,3.72,0,16).pin('metal',D,-24,-7.6,.42,3.76,0,12)
 r.on('mag').clip(g?'poly*':'metal*',g?0x2b2e31:0x35342f,{u:13.2,v:-3,len:g?18.6:18.8,depth:6.1,w:2.35,lean:.06,bend:g?.46:.66,ribs:[-.62,.62],bands:g?[.34,.56,.78]:[.3,.4,.5,.6,.7,.8],rib:g?0x17191b:0x2a2926});brass(r,2,11,-2.6);r.on('body')
 // Fore-end with a palm swell and vents, the gas tube above it, and the barrel group.
 r.poly(wood,wc,4.2,[19.6,-2.6,21,-3.1,26,-3.35,31.4,-2.7,32,-2,32,.35,19.6,.35],{r:.7,b:.9,bt:1.4}).poly(wood,wc,3.1,[20.4,1,31.6,1,31.6,2.7,30.6,3.3,21.4,3.6,20.4,3.2],{r:.6,b:.9,bt:1.2}).slots('metal',0x080605,22.4,30.6,.42,.95,3,3.6,{fill:.7})
 r.rows('metal',0x0a0807,22.4,30.4,-1.7,-.5,2,4.23,{fill:.22}).rect('metal',c,31.8,33.4,-2.6,.6,3,{r:.4,b:.3}).rect('metal',c,31.6,32.6,.6,3.2,2.5,{r:.4,b:.3}).rect('metal',c,18.7,20.2,-2.6,3.6,3.05,{r:.3,b:.3})
 barrel(r,19,0,[37,.9],[46.5,.76]);r.tube('metal',c,32.4,38,2.2,.82,{n:18}).ring('metal',D,33.6,2.2,.8,.07).poly('metal',c,1.7,[37.2,-1,40.4,-1,40.6,1.1,39.9,2.9,39,3.15,37.2,3.15],{r:.4,b:.3}).tube('steel',S,21,46,-1.72,.26).tube('steel',S,45.6,46.4,-1.72,.4)
 r.poly('metal',c,1.25,[43.3,-2,46.9,-2,46.9,.8,46,4.1,44.4,4.1,43.4,1.2],{r:.35,hr:.3,b:.16,holes:[[44.5,1.4,45.8,1.4,45.5,3,44.7,3]]}).post('steel',S,45.2,4,5.2,.14);for(const x of [-.55,.55])r.poly('metal',c,.24,[44.5,3.9,45.9,3.9,45.8,5.1,45.5,5.6,44.9,5.6,44.6,5.1],{x,r:.2})
 // Rear sight: a sloped leaf with a slider on its block.
 r.poly('metal',c,1.9,[16.8,2.2,22.6,2.6,22.6,3.4,17.2,4],{r:.2}).poly('metal',GR,1.15,[16.9,4,22.4,3.45,22.4,3.75,16.9,4.35],{r:.05,b:.05}).rect('metal',D,19.2,20.2,3.5,4.2,1.75,{b:.08}).rect('metal',c,16.8,17.4,3.9,5.1,1.4,{b:.05}).rect('metal',0x050506,16.75,17.45,4.75,5.14,.3,{b:0})
 if(g)flash(r,48.4,0,D);else{r.tube('metal',c,46.6,48.6,0,1.02).poly('metal',c,2.1,[48.4,-1.05,53.2,-1.05,52.6,-.6,50.9,.9,50.4,1.05,48.4,1.05],{r:.1,b:.55,bt:.75});bore(r,51.8,-.15,.5)}
 r.on('charge').rect('steel',L,8.9,15.2,.42,1.5,.14,{x:1.42}).tube('steel',L,13.9,15.2,.85,.4,{x:1.9}).sweep('steel',L,[[14.6,.85,1.5],[14.5,.9,2.8],[14.1,1.05,3.8]],[.4,.34,.42]).on('body')
 r.meta={grip:[-.1,-8,.18],hold:[25.6,-.3,'cup',2.6],muzzle:[g?52.6:53,0],port:[12,.9,1.7],sight:5.2,mag:{at:[16.4,-16.4],out:[-.1,-1,0],swing:.5},rack:{part:'charge',at:[14.7,.8,3.4],travel:7},cycle:['charge',6],kind:'mag'}
 return r
}
function bullpup(aug){
 const r=new Rig(),c=aug?0x4d5540:0x34383a
 if(aug){
  r.poly('poly*',c,4.1,[-31.6,1.8,-30.6,3,-24,3.35,-9,3.2,-4,2.4,13,2.2,14.6,1.4,14.6,-1.2,12.4,-2.6,3.8,-3.2,-1.4,-3.2,-5,-4.5,-8,-5,-17,-5,-19.6,-6.8,-28.4,-10.4,-30.8,-10.6,-31.6,-9.6],{r:1,b:1.05,bt:1.7})
  // One moulding: the grip and the full-hand guard that runs down to it.
  r.poly('poly*',c,2.9,[-2,-2.8,3.5,-2.8,3,-5.4,2.4,-8,2.2,-11.6,1.4,-12.6,-2.6,-12.8,-3.1,-11.8,-2.5,-7.2],{r:.7,b:.65,bt:1.1}).poly('poly*',c,1.35,[1.4,-10.9,1.8,-12.5,3.4,-12.3,10.6,-7,13,-3.4,13,-2.2,11.4,-2.3,10.6,-4.6,9,-6.4],{r:.7,b:.35,bt:.5}).poly('grip',0x23271c,3,[-1.7,-5.6,1.6,-5.6,1.5,-11.4,-2.2,-11.6,-1.8,-8],{r:.5,b:.04})
  r.seam(-31,-17.4,-1.2,4.12).seam(-9.4,12,-1.6,4.05).port(0x3b4231,-16.4,-10.4,-.5,1.7,2.05).poly('poly',0x3b4231,4.14,[-30.4,.6,-22,.6,-22,-.2,-30.4,-.2],{r:.2,b:.03}).poly('rubber',D,3.7,[-31.2,2.2,-32.6,1.6,-33,0,-32.8,-9.2,-32,-10.6,-31.1,-10.4],{r:.6,b:.45}).pin('metal',K,5.2,-1.1,.55,4.3).pin('metal',D,-27.6,-7.6,.6,3.7,0,14).pin('metal',D,-27.6,-7.6,.36,4.2)
  r.poly('metal*',K,2.5,[12.6,-1.5,29,-1.5,29.6,-.9,29.6,2.2,12.6,2.9],{r:.4,b:.5,bt:.75});barrel(r,29.4,0,[33,1.05],[44.2,.8]);r.tube('metal',K,20,30.4,2.1,.62).tube('metal',D,30.2,31,2.1,.72)
  for(let i=0;i<5;i++)r.rect('metal',0x070809,17.2+i*2.3,18.4+i*2.3,.1,1.3,2.54,{r:.3,b:0})
  r.post('metal',K,22,-3.2,-1.2,1.15,{n:16}).rect('metal',K,20.4,23.6,-1.9,-1.3,2,{r:.2}).sweep('poly*',c,[[22,-1.9,0],[22.1,-4.4,0],[22,-7.4,0],[21.9,-10.4,0]],[1.35,1.55,1.4,1.5],{n:16});for(let i=0;i<5;i++)r.post('poly',0x23271c,22,-9.4+i*1.35,-9.15+i*1.35,1.6,{n:16})
  r.poly('metal',K,1.7,[-2,2.2,16,2.2,14.8,3.7,12.2,4.5,10.8,5.7,3.6,5.7,2.2,4.3,-1,3.7],{r:.4,b:.3});r.tube('metal*',K,-.4,15.4,7,1.85,{n:28}).tube('metal',K,15.4,18,7,1.85,{r2:2.15,n:28}).tube('rubber',D,-2.6,-.4,7,2.05,{n:28}).ring('metal',K,18,7,2,.16).ring('metal',D,1.4,7,1.86,.08).ring('metal',D,12.8,7,1.86,.08).tube('glass',0x1b4e74,17.8,18.02,7,1.9,{n:26}).tube('glass',0x16324a,-2.62,-2.45,7,1.8,{n:26}).pin('metal',K,8,7,.85,4.4,0,18).post('metal',K,8,8.6,9.6,.85,{n:18}).rect('metal',D,7.4,8.6,9.55,9.65,.16,{b:0,r:0}).tube('metal',K,1.5,11,8.9,.3).post('metal',K,2,8.7,9.7,.14).post('metal',K,10.8,8.7,9.7,.14)
  flash(r,43.8,0,D,1.15)
  r.on('mag').clip('poly',0x646a4f,{u:-13.1,v:-3.6,len:15.4,depth:5.9,w:2.5,lean:0,bend:.3,bands:[.2,.36,.52,.68,.84],rib:0x474c37,plate:.8});r.on('body')
  r.on('charge').pin('metal',K,18.4,1.7,.5,2.4,-2.2).sweep('metal',K,[[18.4,1.7,-3.1],[19.2,1.2,-3.9]],[.62,.75]).on('bolt').rect('steel',L,-16.2,-10.6,-.3,1.5,.14,{x:2.06}).on('body')
  r.meta={grip:[.1,-7.4,.18],hold:[22,-6.2,'post',1.6],muzzle:[47.6,0],port:[-13,.7,2.2],sight:7,lens:[-2.62,2.05],mag:{at:[-12,-14],out:[.14,-1,0]},rack:{part:'charge',at:[18.4,1.6,-3],travel:6},cycle:['bolt',3],kind:'mag'}
 }else{
  r.poly('poly*',c,4.1,[-29.6,2.2,-28.6,3.4,-8,3.7,-3,2.7,9,2.3,30.4,1.8,31,1.3,31,-2.2,30.2,-2.7,14,-3.1,3.8,-3.2,-1.4,-3.2,-5,-4.3,-19,-5,-22.4,-7,-28.4,-8.8,-29.6,-8],{r:.8,b:.9,bt:1.5})
  // Carrying handle: a hollow bridge with the sights sunk into it.
  r.poly('metal*',K,2.2,[-10.6,3.2,-7.8,8.6,-6.6,9.2,20.4,9.2,21.4,8.6,25.2,3.4,25,2,21.6,2.2,18.2,6.6,17.2,7.2,-3.8,7.2,-4.8,6.6,-6.6,3.2],{r:.7,b:.45,bt:.8}).slots('metal',0x070809,-4,17,7.75,8.55,8,2.23,{fill:.5}).rail(K,-2,16,9.1,{w:1.6})
  argrip(r,'poly*',c);r.poly('poly*',c,1.35,[1.6,-11.2,1.9,-12.8,3.4,-12.6,14.2,-5.6,16.2,-3,14.6,-2.6,12.2,-5.2],{r:.7,b:.35,bt:.5}).poly('rubber',D,3.8,[-29.3,2.4,-30.8,1.9,-31.4,.6,-31.3,-7.2,-30.4,-8.7,-29.3,-8.5],{r:.6,b:.45})
  r.seam(-28.6,-20,-1.2,4.12).seam(-8,30,-1,4.1).port(c,-16.8,-11.2,-.7,1.5,2.05).slots('metal',0x070809,13,29.4,.05,1,8,4.13,{fill:.5})
  barrel(r,30,0,[34,1],[43,.82]);r.rail(K,25.8,31,1.8);for(let i=0;i<4;i++)r.ring('steel',B,36.4+i*.7,0,.84,.13);flash(r,42.8,0,D,1.15);for(const x of [-1.9,1.9])r.sweep('metal',K,[[29,2.7,x],[16,2.9,x*1.1],[2,3.1,x*1.2]],[.42,.36,.42]).pin('metal',K,29,2.6,.6,.7,x)
  r.on('mag').clip('metal*',GR,{u:-13.4,v:-3.6,len:13.8,depth:5.6,w:2.3,lean:-.02,bend:.1,ribs:[-.5,.5],bands:[.92]}).on('body')
  r.on('charge').poly('metal',K,1.3,[6,3.8,8.6,3.8,8.3,6.2,7.7,6.6,6.7,6.4],{r:.3,b:.25}).on('bolt').rect('steel',L,-16.6,-11.4,-.6,1.4,.14,{x:2.06}).on('body')
  r.meta={grip:[.2,-7.6,.2],hold:[21,-.6,'cup',2.5],muzzle:[46.8,0],port:[-14,.6,2.2],sight:10,mag:{at:[-12.8,-13],out:[.06,-1,0]},rack:{part:'charge',at:[7.2,5.2,-.6],travel:7},cycle:['bolt',3],kind:'mag'};r.poly('metal',K,.4,[19.8,9,21.2,9,20.8,10.1,20.3,10.1],{r:.1});for(const x of [-.75,.75])r.poly('metal',K,.3,[19.4,9,21.4,9,21,10.5,20,10.5],{x,r:.2});for(const x of [-.6,.6])r.rect('metal',K,-6,-5,8.9,10.3,.4,{x});r.rect('metal',K,-6.4,-4.4,8.9,9.5,1.7)
 }
 trigger(r,6.2,-3)
 return r
}
function sg553(){
 const r=new Rig(),c=0x3b4043
 r.poly('metal*',c,3.05,[-6,-1.2,-6,1.7,-5.2,2.5,18,2.5,18.4,2.1,18.4,-1.2],{r:.35,b:.55,bt:.8}).poly('metal*',c,2.8,[-6,-1.1,-6,-3.1,-2,-3.5,9.6,-3.5,9.8,-1.1],{r:.3,b:.25}).poly('metal*',c,3.15,[9.5,-1.1,17.9,-1.1,17.6,-5.2,9.3,-5.8],{r:.3,b:.3}).seam(-5.8,18.2,-1.12,3.06)
 r.port(c,5.8,13.2,0,1.5,1.52);pins(r,2.86,[-4.4,-2.2,.36],[3.2,-2.4],[7,-2.8]);r.pin('metal',D,1.4,-2,.62,3.2);lever2(r,-1.62,[1,-2.2,3.2,-2.3,3.3,-1.9,1.2,-1.7]);lever2(r,1.62,[1,-2.2,3.2,-2.3,3.3,-1.9,1.2,-1.7])
 argrip(r,'poly*',0x25292b);guard(r,3.6,9.6,-3.3,-6.3,'metal',c);trigger(r,6.2,-3.2)
 // Folding skeleton stock on a hinge.
 r.poly('metal',c,2.7,[-5.9,1.7,-8.2,1.7,-8.2,-2.4,-5.9,-2.8],{r:.3,b:.25}).pin('metal',D,-7.1,-.4,.5,2.8).poly('poly*',0x25292b,3,[-8,1.7,-27.8,2,-28.6,1.3,-28.6,-9.2,-27.6,-10,-26,-9.4,-19.6,-4.4,-9.4,-2.6,-8,-2.3],{r:.8,b:.55,bt:1,hr:.7,holes:[[-25.8,.1,-26.2,-6.6,-19.8,-2.5,-11.4,-1,-11.2,.3]]}).poly('rubber',D,3.2,[-28.4,1.9,-29.8,1.5,-30.2,.2,-30.1,-8.6,-29.3,-9.9,-28.4,-9.7],{r:.45,b:.35})
 r.poly('poly*',0x25292b,4.3,[18.4,-2.4,20,-2.9,31.6,-2.5,32.6,-1.6,32.6,1.8,31.8,2.3,18.4,2.4],{r:.7,b:.9,bt:1.5}).slots('metal',0x070809,20.4,31.4,.4,1.5,5,4.05,{fill:.6}).rows('poly',D,20.4,31,-1.9,-.3,3,4.33,{fill:.28});barrel(r,32,0,[36,1],[42,.86]);r.poly('metal',c,1.5,[33,-1,36.2,-1,36.2,3,35.4,3.8,33.6,3.8],{r:.4,b:.25}).tube('metal',c,32,35,2.2,.8);flash(r,42,0,D,1.15)
 r.rail(K,-3,17,2.4);scope(r,-3,16.5,6.4,{k:1.5,bell:2.15,eye:1.9,base:3})
 r.on('mag').clip('poly',0x5a5f5a,{u:13.3,v:-3.2,len:15.6,depth:6.1,w:2.45,lean:.02,bend:.32,bands:[.24,.5,.76],rib:0x3f4340,plate:.8});for(const s of [-1,1])for(const k of [-6.6,-14])r.pin('poly',0x4b4f4a,k<-9?14.7:13.6,k,.42,2.75);brass(r,2,11.6,-3.4);r.on('charge').rect('steel',L,6,13,.15,1.4,.13,{x:1.53}).sweep('metal',K,[[12,.9,1.6],[12,.95,3],[11.7,1.1,4]],[.44,.4,.6]).on('body')
 r.meta={grip:[.3,-7.6,.2],hold:[25.4,0,'cup',2.5],muzzle:[46,0],port:[9.6,.9,1.8],sight:6.4,lens:[-3,1.9],mag:{at:[14,-13.6],out:[.1,-1,0]},rack:{part:'charge',at:[12,1,3.4],travel:6},cycle:['charge',5],kind:'mag'}
 return r
}
// A turned-down bolt: body, shroud, and a handle ending in a ball.
const bolt=(r,v,k,ball,c)=>r.on('bolt').tube('steel',S,-5,9,v,k,{n:18}).tube('steel',S,-1.6,.2,v,k*1.32,{n:18}).tube('metal',D,-5.3,-4.8,v,k*.7).sweep('steel',S,[[-.7,v-.2,.9],[-1,v-1.1,2.4],[ball[0],ball[1]+.5,ball[2]-.7]],[.42,.36,.36]).ball(c?'steel':'poly',c||D,...ball,.95).on('body')
function sniper(id){
 const r=new Rig()
 if(id==='awp'){
  const c=0x4b5439
  // Two-piece thumbhole chassis: an open loop behind the grip, and a deep fore-end.
  r.poly('poly*',c,4.4,[-32,1.4,-31.2,2.5,-15,2.4,-11.6,1.5,-8,.9,-5,1,34,1,35.4,.2,35.4,-2.4,34,-3.3,18,-4.4,9.8,-4.3,3.6,-3.7,3,-5.6,1.7,-8,1.2,-11.4,.3,-12.3,-3.6,-12.4,-4.5,-11.4,-5,-9.6,-8.4,-8.6,-14,-8.6,-24,-10.6,-30.6,-11.6,-32,-10.6],{r:1,b:.85,bt:1.35,hr:1.3,holes:[[-13.2,-1.7,-7.2,-1.5,-4.5,-3,-4.7,-5.8,-7.6,-6.1,-12.8,-6.1]]})
  r.poly('grip',0x23281a,4.45,[-2.9,-5.4,1.3,-5.8,.4,-11,-3.2,-11.2,-3.6,-8],{r:.6,b:.04}).seam(-30.8,34,-.35,4.41).poly('poly*',c,3.4,[-15,2.2,-27,2.2,-26.6,3.7,-25.6,4.1,-16.6,4,-15.4,3.4],{r:.5,b:.5,bt:.9}).pin('metal',D,-24.2,1.1,.42,4.46)
  for(const [u,v] of [[-28,-4.4],[-17.4,-7.2],[1,-2.4],[12,-2],[20,-2.6],[31,-1.8]])r.screw(u,v,4.46,0,.42)
  r.poly('rubber',D,4.1,[-31.7,2,-33.4,1.5,-34.1,-.2,-34,-9.4,-33.2,-11.1,-31.7,-11.2],{r:.6,b:.5});for(let i=0;i<2;i++)r.rect('metal',D,-32-i*.35,-31.8-i*.35,-10.8,1.6,4.14,{b:.02})
  r.poly('metal*',K,3.4,[-6,.7,20,.7,20.4,1.3,20,2.5,-6,2.5],{r:.4,b:.75,bt:1.1}).tube('metal',K,-9.4,-6,1.5,1.4,{n:22}).tube('metal',D,-10,-9.3,1.5,1.1,{n:18}).port(K,3.6,11,1,2.3,1.68).slots('poly',0x23281a,20.6,33,-2.6,-1.2,6,4.43,{fill:.4}).pin('metal',D,-2.4,1,.45,3.6)
  guard(r,3.4,9.9,-3.8,-7,'metal',K);trigger(r,6.3,-3.8)
  barrel(r,19.5,1.4,[25,1.5],[44,1.22],[61.6,1.05]);r.tube('metal',K,61.4,69,1.4,1.75,{n:24}).tube('metal',K,60.6,61.6,1.4,1.3,{r2:1.7,n:24});for(let i=0;i<3;i++)for(const x of [-1.45,1.45])r.rect('metal',0x040405,62.8+i*2,64+i*2,.75,2.05,.7,{x,r:.3,b:0});bore(r,69,1.4,.7)
  // Folded bipod under the nose of the stock.
  r.rect('metal',K,31.4,34.6,-4.2,-2.8,1.8,{r:.3});for(const x of [-1.1,1.1])r.sweep('metal',K,[[33,-4,x],[20.6,-5.2,x*1.25]],[.42,.36]).sweep('rubber',D,[[20.8,-5.2,x*1.25],[19.4,-5.3,x*1.3]],[.55,.5])
  r.rail(K,-3,18,2.4);scope(r,-7,27,6.6,{k:1.7,bell:3.4,eye:2.4,base:3});r.on('mag').poly('metal*',K,3,[10.4,-3.4,17.6,-3.4,17.6,-8.7,10.4,-8.3],{r:.3,b:.2}).rows('metal',D,11,17,-7.8,-5,3,3.04,{fill:.14}).poly('poly',D,3.25,[10.1,-8.1,17.9,-8.5,18,-9,17.6,-9.4,10.2,-9],{r:.25,b:.15}).on('body')
  bolt(r,1.5,.85,[-1.6,-1.2,4.3])
  r.meta={grip:[-.9,-8,.14],hold:[24,-1.4,'cup',2.3],muzzle:[69.6,1.4],port:[7,1.8,1.9],sight:6.6,mag:{at:[14,-9.6],out:[0,-1,0]},rack:{part:'bolt',at:[-1.6,-1.2,4.3],travel:8,turn:[1.5,-1.1]},kind:'mag'}
 }else if(id==='ssg08'){
  const c=0x5a5f63
  r.poly('poly*',c,3.9,[-30,.8,-29.2,1.8,-15,1.9,-11.4,1,-8,.2,-5,.4,18,.9,33,.8,34.4,.1,34.4,-1.8,33,-2.7,17,-3.5,9.6,-3.6,3.4,-3.5,2,-5.4,.4,-8.4,-.2,-10.8,-1.2,-11.8,-4.2,-11.8,-5.2,-10.6,-5.4,-8.2,-7.4,-6.6,-11,-6.2,-28.4,-10.6,-30,-9.8],{r:1,b:.95,bt:1.5}).poly('grip',0x2b2e30,3.95,[-4,-4.8,.6,-5.4,-1.3,-10.6,-4.2,-10.8,-4.4,-8],{r:.6,b:.04}).poly('rubber',D,3.7,[-29.7,1.4,-31.2,1,-32,-.4,-31.9,-8.4,-31.2,-9.9,-29.7,-10.1],{r:.6,b:.5}).slots('poly',0x2b2e30,20,32,-2.2,-.9,7,3.93,{fill:.35})
  for(let i=0;i<3;i++)r.rect('poly',D,-29.8-i*.4,-29.55-i*.4,-9.8,1.1,3.86,{b:.02});r.screw(-24,-5,3.94,0,.4).screw(13,-1.6,3.94,0,.34).screw(1,-1.6,3.94,0,.34)
  r.poly('metal*',K,3,[-6,.5,18,.5,18.4,1.2,18,2.3,-6,2.3],{r:.4,b:.65,bt:1}).tube('metal',K,-8,-6,1.4,1.1,{n:18}).port(K,4,11,.95,2.1,1.48).rail(K,-4,16,2.2);guard(r,3.4,9.6,-3.4,-6.4,'poly*',c);trigger(r,6.2,-3.4)
  barrel(r,17,1.3,[21,1.25],[40,1.02],[61.4,.84]);r.tube('metal',K,61,66,1.3,1.25,{n:20});for(let i=0;i<2;i++)for(const x of [-1,1])r.rect('metal',0x040405,62.2+i*1.7,63.2+i*1.7,.85,1.75,.6,{x,r:.2,b:0});bore(r,66,1.3,.6)
  scope(r,-6,25,6.1,{k:1.55,bell:2.8,eye:2.2,base:2.8});r.on('mag').poly('poly*',K,2.9,[10.4,-3,17,-3,17,-7.2,16.4,-7.8,10.8,-7.6,10.4,-7],{r:.35,b:.25}).slots('poly',D,11.4,16,-7,-4.2,4,2.94,{fill:.3}).on('body')
  bolt(r,1.4,.75,[-1.5,-1.3,4],K)
  r.meta={grip:[-1.9,-7.9,.2],hold:[24,-1.2,'cup',2.1],muzzle:[66.5,1.3],port:[7,1.7,1.7],sight:6.1,mag:{at:[13.8,-8.4],out:[0,-1,0]},rack:{part:'bolt',at:[-1.5,-1.3,4],travel:8,turn:[1.4,-1.1]},kind:'mag'}
 }else if(id==='g3sg1'){
  const c=0x2f3330
  // Stamped receiver with its long pressed grooves and the cocking tube above the barrel.
  r.poly('metal*',c,3.2,[-7,-1.7,-7,1.7,-6.2,2.5,-5,2.7,20,2.7,20,-1.6,9.6,-1.9],{r:.4,b:.75,bt:1}).poly('metal*',c,3,[9.6,-1.6,17.8,-1.6,17.7,-4.6,9.5,-5.2],{r:.2}).port(c,5.8,12.2,.1,1.7,1.58);for(const v of [-.9,.9])r.rect('metal',0x121412,v>0?-5.4:-5.4,v>0?4.8:18,v-.14,v+.14,3.23,{r:.1,b:.02})
  r.poly('poly*',c,3.1,[-6.8,-1.5,9.5,-1.6,9.4,-3.3,-5,-3.5],{r:.3,b:.3});argrip(r,'poly*',c);guard(r,3.6,9.6,-3,-6.2,'poly*',c);trigger(r,6.2,-3);lever2(r,-1.68,[.8,-2.3,3.4,-2.7,3.5,-2.3,1.6,-1.7]);pins(r,3.14,[-5.6,-2.4,.36],[8.6,-2.6,.3])
  r.poly('poly*',c,3.9,[-7,2,-14,2.3,-29.6,2.3,-30.8,1.5,-31.2,-9.2,-30.2,-10.2,-28.6,-10,-14,-3.6,-7,-2.8],{r:.9,b:.9,bt:1.5}).poly('rubber',D,3.7,[-30.8,2.1,-32.2,1.6,-32.8,.2,-32.7,-8.6,-31.9,-10,-30.8,-10],{r:.55,b:.45}).poly('poly*',c,2.9,[-14,2.1,-27.6,2.1,-26.8,4.5,-25.8,5,-16.4,4.6,-15,3.8],{r:.7,b:.6,bt:1}).screw(-20,-1.4,3.94,0,.4)
  r.poly('poly*',c,4.4,[20,-2.2,21.6,-2.9,39,-2.5,40.6,-1.6,40.6,1.9,20,2.3],{r:.8,b:.95,bt:1.5}).slots('metal',0x070809,22,39,-.5,.9,8,4.43,{fill:.5});barrel(r,40,0,[44,1.1],[56,.94]);r.tube('metal',c,20,42,2.3,.92,{n:18}).tube('metal',D,41.8,42.6,2.3,.98).poly('metal',c,1.5,[41,-1,44.4,-1,44.2,3.2,43.2,4.8,42,4.8,41,3.4],{r:.3,b:.3});flash(r,56,0,D,1.2)
  r.rail(K,-5,17,2.6);scope(r,-8,22,7.2,{k:1.6,bell:2.6,eye:2.2,base:3.2});r.on('mag').clip('metal*',GR,{u:13.7,v:-3,len:12.8,depth:6.6,w:2.6,lean:.04,bend:.06,ribs:[-.45,.05,.55],bands:[.9]}).on('body')
  r.on('charge').tube('metal',K,26,27.6,2.3,.5,{x:-1.1}).sweep('metal',K,[[27,2.3,-1.2],[27.4,2.7,-2.4],[28,3,-3.3]],[.4,.34,.5]).on('bolt').rect('steel',L,5.8,12.2,.15,1.65,.13,{x:1.6}).on('body')
  r.meta={grip:[.3,-7.6,.2],hold:[29,0,'cup',2.6],muzzle:[60,0],port:[9,.9,1.8],sight:7.2,mag:{at:[14.4,-11.6],out:[.08,-1,0]},rack:{part:'charge',at:[28,3,-3],travel:7},cycle:['bolt',4],kind:'mag'}
 }else{
  const c=TAN
  // One long extruded upper with stepped sides over a polymer lower.
  r.poly('metal*',c,3.4,[-7,-.7,-7,2.4,36,2.4,36,-1.5,18.4,-1.5,18,-.8],{r:.35,b:.5,bt:.75}).poly('metal*',c,3.62,[-5,-.1,19,-.1,20,.3,20,1.2,-5,1.2],{r:.2,b:.2}).poly('poly*',0x8f7855,3,[-6,-3.4,-6.4,-.7,18.2,-.9,17.9,-5.6,9.4,-6,9.2,-3.5],{r:.35,b:.3}).seam(-6.8,18,-.78,3.42).port(0x5c4f38,6.8,13.6,-.1,1.5,1.78)
  argrip(r,'poly*',F);guard(r,3.6,9.4,-3.3,-6.4,'metal',K);trigger(r,6.2,-3.2);r.rail(K,-6.4,35.6,2.3).sideRail(K,21,35,.1,-1.7).sideRail(K,21,35,.1,1.7).rail(K,20,35.6,-1.4,{down:true});for(let i=0;i<4;i++)for(const x of [-1.72,1.72])r.screw(-3+i*5.5,1.8,.08,x,.22)
  pins(r,3.08,[-4.8,-2.2,.36],[3.4,-2.6],[16.6,-1.8,.36]);for(const x of [-1.62,1.62])lever2(r,x,[1,-2.2,3.2,-2.3,3.3,-1.9,1.2,-1.7]);r.pin('metal',GR,11.8,-2.6,.5,3.3)
  r.poly('poly*',c,3.8,[-7.2,2,-9,2.3,-27,2.5,-29,1.8,-29.6,.8,-29.6,-9.2,-28.6,-10.2,-26.8,-9.8,-19,-5.4,-14.6,-2.9,-7.2,-2.3],{r:.8,b:.75,bt:1.3,hr:.9,holes:[[-18,-1,-26.4,-1.2,-26.8,-7,-20.4,-3.9]]}).poly('poly*',c,3.2,[-12,2.2,-25,2.3,-24.4,3.8,-23.4,4.2,-13.6,3.9],{r:.5,b:.5,bt:.8}).pin('metal',K,-8.4,-.2,.7,3.5).poly('rubber',D,3.7,[-29.3,2,-30.9,1.5,-31.6,.2,-31.5,-8.4,-30.7,-9.9,-29.3,-10],{r:.55,b:.45})
  barrel(r,36,0,[41,1.12],[57.4,.98]);r.poly('metal',K,1.7,[37,-1.1,40.4,-1.1,40.4,1.8,39.6,2.7,37.6,2.7,37,2],{r:.35,b:.3});flash(r,57.6,0,D,1.35)
  scope(r,-6,25,7,{k:1.65,bell:2.9,eye:2.3,base:3});r.on('mag').clip('metal*',GR,{u:13.8,v:-4.6,len:12,depth:7.1,w:2.7,bend:.05,lean:.02,ribs:[-.5,0,.5],bands:[.9]}).on('body')
  r.on('charge').pin('metal',K,17,1.2,.5,1.6,-2.3).sweep('metal',K,[[17,1.2,-2.7],[17.2,1.3,-3.8]],[.52,.6]).on('bolt').rect('steel',L,7,13.4,0,1.45,.13,{x:1.8}).on('body')
  r.meta={grip:[.3,-7.6,.2],hold:[27,-.6,'cup',2.5],muzzle:[62,0],port:[10,.8,1.9],sight:7,mag:{at:[14.2,-12.6],out:[.03,-1,0]},rack:{part:'charge',at:[17,1.2,-3.4],travel:6},cycle:['bolt',4],kind:'mag'}
 }
 return r
}
// An upright box magazine that feeds through the grip.
const stick=(r,u,v,len,depth,w,lean,cls='metal',c=GR)=>r.clip(cls,c,{u,v,len,depth,w,lean,ribs:[0],bands:[.95],plate:.9})
const smgs={
 mac10(){
  const r=new Rig(),c=0x454a4e
  // Folded sheet steel: square, welded and plain, with the bolt knob on top.
  r.poly('metal*',c,3.8,[-6,-1.2,-6,2.9,16,2.9,16,-1.2],{r:.25,b:.34,bt:.4}).poly('metal*',c,3.5,[-6,-3,-6,-1.1,15.4,-1.1,15.4,-2.5,9.6,-3.1],{r:.25,b:.25}).seam(-5.8,15.8,-1.15,3.82).port(c,3.8,9.2,.2,2,1.88).rect('metal',0x070809,2.6,12.4,2.88,2.94,.8,{r:.2,b:0});pins(r,3.56,[-4.6,-2,.32],[12.6,-1.9,.36],[2,-2.2],[7.4,-2.4]);r.rect('metal',c,-6.25,-5.9,-.8,2.6,3,{b:.1})
  r.poly('metal*',c,3.1,[-1.7,-2.9,4,-2.9,4,-11.7,3.7,-12.3,-1.6,-12.3,-1.9,-11.7],{r:.35,b:.5,bt:.7}).poly('grip',0x1d1f21,3.18,[-1.1,-4.8,3.3,-4.8,3.3,-11.4,-1.2,-11.4],{r:.4,b:.04}).pin('metal',D,1.2,-12,.3,3.14);guard(r,3.8,9.7,-2.9,-6.2,'metal',c);trigger(r,6.4,-2.9);lever2(r,1.8,[7.4,-1.6,9.6,-1.7,9.6,-2.1,7.4,-2])
  barrel(r,16,.6,[21,1]);r.tube('metal',D,16,18,.6,1.3,{n:18});for(let i=0;i<4;i++)r.ring('metal',c,18.6+i*.5,.6,1,.09);bore(r,21,.6,.6);r.poly('metal',c,1.8,[-6.2,2.6,-5.4,2.6,-5.4,5,-6.2,5],{r:.3}).rect('metal',0x050506,-6.3,-5.3,4,4.5,.35,{b:0}).poly('metal',c,.5,[14.2,2.8,15.6,2.8,15.2,4.8,14.8,4.8],{r:.1})
  for(const x of [-1.4,1.4])r.sweep('metal',GR,[[-5.8,-.6,x],[-12,.4,x],[-17,1.5,x]],[.32,.3,.32]);r.poly('metal',GR,3.3,[-17.4,2.2,-16.6,2.2,-16.7,-3.6,-17.2,-4.2],{r:.3,b:.2})
  r.poly('cloth',0x8a886c,1,[13,-1.6,15.4,-1.6,15.4,-8.7,14.6,-9.2,13.6,-8.8],{r:.4,b:.2})
  r.on('mag');stick(r,1.15,-4,16.2,4.1,2.4,0);r.on('charge').rect('steel',L,4.2,9,.3,1.9,.13,{x:1.9}).post('metal',D,8,2.8,3.3,.6).post('metal',GR,8,3.3,4.4,.95,{n:16}).rect('metal',0x050506,7,9,4.05,4.45,.3,{b:0}).on('body')
  r.meta={grip:[1,-7.4,.02],hold:[14.4,-6.4,'post',1],muzzle:[21.6,.6],port:[6.6,1,2],sight:4.8,mag:{at:[1.2,-17],out:[0,-1,0]},rack:{part:'charge',at:[8,3.8,0],travel:5},cycle:['charge',4],kind:'mag'};return r
 },
 mp9(){
  const r=new Rig(),c=0x2d3134
  r.poly('poly*',c,3.8,[-6.4,-1.2,-6.4,1.9,-5.6,2.9,17,2.9,18.4,2,18.4,-1.2],{r:.5,b:.65,bt:1}).poly('poly*',c,3.5,[-6.2,-1.1,-5.6,-2.7,-1.6,-3,12,-3,17,-2.2,18.2,-1.1],{r:.5,b:.4,bt:.6}).seam(-6.2,18.2,-1.15,3.72).rail(K,-4.6,16.6,2.85).port(c,4.8,10,.15,1.9,1.9).slots('metal',0x070809,11.2,17,-.4,.9,4,3.84,{fill:.4,slant:.5});pins(r,3.55,[-4.6,-1.9,.32],[4.6,-2],[13.4,-1.8,.36])
  r.poly('poly*',c,3,[-2.2,-2.8,4,-2.8,3.7,-5.4,3.1,-7.4,2.8,-12,-2.8,-12.4,-3.1,-11.6,-2.5,-7],{r:.5,b:.65,bt:1.05}).poly('grip',0x1d1f21,3.08,[-1.6,-5,2.6,-5,2,-11.3,-2.3,-11.4,-1.9,-7.6],{r:.45,b:.04});guard(r,3.8,10.4,-2.9,-6.5,'poly*',c,1.3);trigger(r,6.4,-2.9);lever2(r,-1.92,[1,-1.7,3,-1.8,3,-2.2,1.2,-2.1])
  r.poly('poly*',c,2.4,[13.2,-2.4,17.6,-1.9,17.1,-5,17.2,-8.2,16.4,-9.1,13.9,-9.1,13.3,-8.2,13.7,-5],{r:.6,b:.6,bt:.9}).rows('poly',D,13.9,16.7,-8.4,-4,6,2.44,{fill:.35});barrel(r,18,.4,[23,.86]);r.tube('metal',D,18,19.6,.4,1.4,{n:18}).tube('metal',c,19.4,20.2,.4,1.1);bore(r,23,.4,.55)
  r.poly('poly*',c,1.3,[-6.2,1.5,-21.6,1.7,-23.2,1,-23.6,-.2,-23.6,-7.6,-22.8,-8.2,-21.8,-7.6,-21.2,-2.4,-20.2,-.9,-6.2,-.5],{r:.6,b:.3,bt:.5}).pin('metal',D,-6.6,.5,.6,2).poly('rubber',D,2.5,[-22.8,1.4,-24,.8,-24.4,-.4,-24.3,-7.8,-23.4,-8.6,-22.7,-8.3],{r:.4,b:.3});rear(r,-2.6,3.55,2.05,c);r.poly('metal',K,.4,[14.4,3.4,15.7,3.4,15.3,5.6,14.9,5.6],{r:.1});for(const x of [-.6,.6])r.poly('metal',K,.24,[14.3,3.4,15.8,3.4,15.4,5.7,14.7,5.7],{x,r:.2})
  r.on('mag').clip('poly',0x43484a,{u:.9,v:-3.6,len:17.5,depth:4.2,w:2.3,lean:-.09,bands:[.55,.65,.75,.85],plate:.8}).on('charge').rect('steel',L,5,9.8,.3,1.75,.13,{x:1.92}).poly('metal',K,3,[-7.8,1.4,-6,1.4,-6,2.6,-7.2,2.7],{r:.25,b:.2}).on('body')
  r.meta={grip:[.5,-7.5,.13],hold:[15.4,-5.4,'post',1.3],muzzle:[23.6,.4],port:[7.4,1,2],sight:5.5,mag:{at:[-.8,-17.6],out:[-.09,-1,0]},rack:{part:'charge',at:[-6.8,2.2,-.6],travel:5},cycle:['charge',4],kind:'mag'};return r
 },
 mp7(){
  const r=new Rig(),c=0x2e3236
  r.poly('poly*',c,3.9,[-7,-.9,-7,2,-6.2,2.9,20,2.9,21,2,21,-1.6,20,-2.2,13.6,-2.9,-1.6,-3,-5.8,-1.9],{r:.5,b:.7,bt:1.05}).seam(-6.8,20.8,-.95,3.88).rail(K,-6,19.6,2.85).port(c,5.2,10.2,.15,2,1.95).sideRail(K,13.4,20,.2,-2).sideRail(K,13.4,20,.2,2);pins(r,3.94,[-4.8,-.2,.34],[11.8,-1.9,.34],[3.6,-2.2]);for(const x of [-1.98,1.98])lever2(r,x,[1,-1.5,3.2,-1.6,3.3,-2,1.2,-2])
  r.poly('poly*',c,3.1,[-2.2,-2.8,4.2,-2.8,3.9,-5.4,3.4,-7.4,3.2,-12.1,-2.7,-12.6,-3,-11.8,-2.4,-7],{r:.5,b:.65,bt:1.1}).poly('grip',0x1d1f21,3.18,[-1.5,-5,2.8,-5,2.5,-11.5,-2.1,-11.6,-1.8,-7.6],{r:.45,b:.04});guard(r,4,10.6,-2.9,-6.5,'poly*',c,1.3);trigger(r,6.6,-2.9)
  r.poly('poly*',c,2.3,[14.4,-2.6,18.7,-2.3,18.2,-5.4,18.2,-9.4,17.4,-10.4,14.8,-10.5,14.2,-9.6,14.7,-5.6],{r:.6,b:.6,bt:.9}).rows('poly',D,14.9,17.7,-9.6,-4.4,7,2.34,{fill:.35});barrel(r,20,.3,[24.2,.85]);flash(r,24.6,.3,D,1.05)
  for(const x of [-1.1,1.1])r.tube('steel',0x565b5f,-22,-6,1.2,.42,{x,n:14}).slots('metal',D,-20,-9,1.56,1.66,4,.3,{x,fill:.12});r.poly('poly*',c,3.2,[-21.4,2,-22.6,2,-22.6,-7.4,-21.6,-7.2],{r:.3,b:.2}).poly('rubber',D,3.4,[-22.4,2.1,-23.6,1.7,-24.1,.6,-24,-6.6,-23.4,-7.9,-22.4,-7.7],{r:.45,b:.35});rear(r,-3.4,3.55,2.45,c);r.poly('metal',K,.36,[16.6,3.4,18.2,3.4,17.7,6,17.2,6],{r:.1});for(const x of [-.6,.6])r.poly('metal',K,.24,[16.6,3.4,18.2,3.4,17.9,6.2,17,6.2],{x,r:.25})
  r.on('mag');stick(r,1,-3.6,16.2,4.6,2.2,-.045);r.on('charge').poly('metal',K,3.4,[-8.4,2,-6.6,2,-6.6,2.9,-8.1,3],{r:.25,b:.2}).on('bolt').rect('steel',L,5.4,10,.3,1.85,.13,{x:1.97}).on('body')
  r.meta={grip:[.6,-7.5,.11],hold:[16.2,-6,'post',1.3],muzzle:[28.6,.3],port:[7.6,1.1,2],sight:5.9,mag:{at:[.2,-16.6],out:[-.05,-1,0]},rack:{part:'charge',at:[-7.6,2.4,-.6],travel:5},cycle:['bolt',3.4],kind:'mag'};return r
 },
 mp5sd(){
  const r=new Rig(),c=0x2b2f33
  // Pressed receiver with a groove down each side, cocking tube above, and a ribbed fore-end.
  r.poly('metal*',c,3,[-7,-1.5,-7,1.5,-6.2,2.3,-5,2.5,17,2.5,17,-1.5],{r:.4,b:.75,bt:1.05}).port(c,4.6,10.2,.1,1.6,1.48);for(const [a,b,v] of [[-5.6,3.8,.75],[-5.6,16,-.75],[11,16.4,.75]])r.rect('metal',0x121416,a,b,v-.13,v+.13,3.03,{r:.1,b:.02})
  r.poly('metal*',c,2.8,[9.6,-1.4,15.6,-1.4,15.3,-4.6,9.7,-5],{r:.2}).poly('poly*',c,2.9,[-6.8,-1.4,9.6,-1.5,9.5,-2.9,-4.6,-3.2],{r:.3,b:.3});argrip(r);guard(r,3.6,9.7,-2.7,-6,'poly*',c,1.2);trigger(r,6.3,-2.7);for(const x of [-1.55,1.55])lever2(r,x,[1,-2.1,3.4,-2.6,3.5,-2.2,1.7,-1.6]);pins(r,2.95,[-5.6,-2.2,.36],[8.8,-2.2,.3])
  r.poly('metal',c,2.8,[-6.9,2,-8.2,2,-8.2,-2.4,-6.9,-2.6],{r:.25,b:.25}).poly('poly*',F,3.4,[-8,1.7,-13,1.9,-27.8,1.6,-29,.8,-29,-9,-28.2,-9.9,-26.8,-9.6,-19,-4.8,-14,-2.9,-8,-2.3],{r:.8,b:.8,bt:1.35}).poly('rubber',D,3.4,[-28.7,1.5,-30.2,1.1,-30.7,-.2,-30.6,-8.4,-29.9,-9.8,-28.7,-9.8],{r:.5,b:.4}).screw(-22,-1.6,3.44,0,.34)
  r.tube('poly*',F,17,31.6,0,2.35,{r2:2.25,n:28});for(let i=0;i<11;i++)r.ring('poly',0x121315,18.2+i*1.18,0,2.31,.14);r.tube('metal',c,31.2,32.4,0,2.2,{r2:1.9,n:24});suppressor(r,32.6,50,0,2,c);r.tube('metal',c,17,30.6,2.75,.78,{n:18}).tube('metal',D,30.4,31.2,2.75,.84).ring('metal',c,30,4.5,1,.18).post('metal',c,30,3.3,4.6,.14)
  r.poly('metal',c,1.7,[-5,2.3,-1.8,2.3,-2.2,3.4,-4.6,3.4],{r:.2}).pin('metal',c,-3.4,4.2,1,1.3,0,18).pin('metal',0x050506,-3.4,4.2,.3,1.34);for(let i=0;i<3;i++)r.pin('metal',0x050506,-3.4+Math.cos(i*2.1)*.6,4.2+Math.sin(i*2.1)*.6,.16,1.34)
  r.on('mag').clip('metal*',GR,{u:12.5,v:-3,len:18,depth:4.3,w:2,lean:.03,bend:.55,ribs:[-.45,.1,.6],bands:[.93],plate:.8});r.on('charge').tube('metal',K,24.6,26,2.75,.45,{x:-.8}).sweep('metal',K,[[25.4,2.8,-.9],[25.7,3.1,-2],[26.2,3.4,-3]],[.36,.32,.5]).on('bolt').rect('steel',L,4.6,10.2,.15,1.55,.13,{x:1.5}).on('body')
  r.meta={grip:[.2,-7.4,.2],hold:[24.6,0,'cup',2.3],muzzle:[50.6,0],port:[7.4,.9,1.7],sight:4.6,mag:{at:[14,-15.6],out:[-.06,-1,0]},rack:{part:'charge',at:[26.2,3.4,-2.8],travel:6},cycle:['bolt',3.6],kind:'mag'};return r
 },
 ump45(){
  const r=new Rig(),c=0x33373b
  r.poly('poly*',c,4,[-7,-1.1,-7,1.6,-5.8,2.6,31,2.6,32,1.8,32,-1,31,-1.6,16.4,-1.8],{r:.5,b:.75,bt:1.15}).poly('poly*',c,3.5,[-6.8,-1,-5.6,-2.8,-2,-3.2,9.6,-3.3,9.6,-1.2],{r:.4,b:.4,bt:.6}).seam(-6.8,16.4,-1.12,3.9).rail(K,-4,8,2.55).rail(K,19,31,2.55).port(c,5.4,11.2,-.3,1.7,2).slots('metal',0x070809,18.6,30,-.7,.8,6,4.03,{fill:.42,slant:.5}).poly('poly*',c,3.4,[9.5,-1.4,16.6,-1.4,16.4,-5.8,9.5,-6.2],{r:.3,b:.35}).rows('poly',D,10.4,15.6,-5.2,-2.4,4,3.44,{fill:.2})
  argrip(r,'poly*',c);guard(r,3.6,9.7,-3.1,-6.4,'poly*',c,1.3);trigger(r,6.2,-3);for(const x of [-1.8,1.8])lever2(r,x,[1,-2.1,3.4,-2.5,3.5,-2.1,1.6,-1.6]);pins(r,3.55,[-5,-2,.36],[4.4,-2.4],[8.4,-2.4,.3]);r.pin('metal',D,13,-1.1,.4,4.02)
  r.poly('metal',c,2.7,[-6.9,1.6,-8.4,1.6,-8.4,-1.8,-6.9,-2.2],{r:.3,b:.25}).pin('metal',D,-7.7,0,.5,2.9).poly('poly*',c,2.8,[-8.2,1.5,-26.8,1.6,-28.4,.8,-28.4,-9.2,-27.6,-10,-26.4,-9.6,-23.4,-3.6,-8.2,-1.7],{r:.7,b:.45,bt:.8,hr:.45,holes:[[-10,.35,-10,-.7,-22.6,-1.9,-24.2,.4]]}).poly('rubber',D,3.2,[-28.1,1.3,-29.6,.9,-30.1,-.3,-30,-8.2,-29.3,-9.7,-28.1,-9.8],{r:.5,b:.4})
  barrel(r,31.6,.2,[38,1.02]);r.tube('metal',D,31.6,33.2,.2,1.5,{n:20}).ring('metal',c,37.6,.2,1.02,.12);for(const x of [-1,1])r.rect('metal',c,34.2,35,-.1,.5,.4,{x});bore(r,38,.2,.7);rear(r,-2,3.25,2.15,c);r.poly('metal',K,.4,[28,3.2,29.6,3.2,29.1,5.4,28.6,5.4],{r:.1});for(const x of [-.6,.6])r.poly('metal',K,.24,[28,3.2,29.6,3.2,29.3,5.6,28.4,5.6],{x,r:.2})
  r.on('mag').clip('poly*',0x3f4447,{u:12.9,v:-3.4,len:18.8,depth:5.4,w:2.7,ribs:[],bands:[.32,.44,.56,.68,.8],plate:1}).rect('poly',0x8d8a6a,12.6,13.2,-20,-9,2.74,{r:.2,b:.02}).on('charge').tube('metal',K,20.4,21.8,1.8,.45,{x:-1.9}).sweep('metal',K,[[21,1.8,-2.1],[21.2,1.9,-3.3]],[.5,.62]).on('bolt').rect('steel',L,5.4,11.2,-.2,1.6,.13,{x:2.02}).on('body')
  r.meta={grip:[.2,-7.6,.2],hold:[24.4,0,'cup',2.5],muzzle:[38.6,.2],port:[8.4,.7,2.1],sight:5.4,mag:{at:[13,-18],out:[0,-1,0]},rack:{part:'charge',at:[21,1.8,-3],travel:6},cycle:['bolt',4],kind:'mag'};return r
 },
 p90(){
  const r=new Rig(),c=0x2e3336
  // One moulded shell: a scooped front grip, a thumbhole behind the main one, and the magazine lying on top.
  r.poly('poly*',c,4.5,[-25,1.2,-24.2,2.8,9.4,2.8,19.4,2.4,21,1.5,21,-1.4,19.4,-2.4,18.2,-3.4,17.8,-6.2,16,-8.4,13.6,-9.2,10.4,-9,9,-7.8,8.6,-5.4,7.6,-3.8,4.2,-3.2,3.4,-4.4,3,-7,1.6,-9.6,-.6,-10.4,-3.6,-10.2,-5.8,-8.8,-8.6,-6.8,-16,-6.8,-23.6,-7.4,-25,-6.2],{r:1.1,b:.95,bt:1.6,hr:1.2,holes:[[-8.6,-1.6,-3.4,-1.7,-1.8,-3.2,-2.4,-6.6,-4,-7.6,-6,-6.4,-8.8,-4.6]]}).seam(-24.4,20.4,-.75,4.4).poly('grip',0x1d1f21,4.55,[-1,-4,2.2,-4.4,1.4,-8.4,-.8,-9.4,-1.6,-7.4],{r:.6,b:.04})
  r.poly('rubber',D,4.1,[-24.7,2,-26.2,1.5,-26.8,.4,-26.7,-5.4,-26,-7,-24.7,-7],{r:.55,b:.45});trigger(r,6.6,-3.2);barrel(r,20.6,0,[24.4,.85]);flash(r,24.6,0,D,1.1);r.pin('metal',D,-18.4,-3.6,.6,4.54,0,16).pin('metal',D,8.4,-.1,.42,4.54).pin('metal',GR,6.4,-4.6,.9,1.6,0,18).rect('metal',0x070809,-14,-7,-6.95,-6.75,2)
  r.poly('metal*',K,1.8,[4.6,2.7,16.4,2.7,15.6,4.6,14.4,6.2,12,6.9,8,6.9,6.2,6],{r:.5,b:.35}).rail(K,5.6,14.6,6.3,{w:1.7}).tube('metal*',K,5.6,14.4,8,1.4,{n:24}).ring('metal',K,14.4,8,1.3,.15).ring('metal',K,5.6,8,1.25,.15).tube('glass',0x1b4e74,14.2,14.42,8,1.2,{n:20}).tube('glass',0x16324a,5.55,5.75,8,1.15,{n:20}).post('metal',K,10,9.2,10,.6,{n:14}).pin('metal',K,10,8,.6,3.4,0,14).sideRail(K,7,15,4.7,-1.2).sideRail(K,7,15,4.7,1.2)
  r.on('mag').poly('poly',0x666c5e,3.5,[-22.8,2.75,8,2.75,8,4.6,-19.6,4.9,-22,4.8,-22.8,4],{r:.45,b:.45,bt:.6});for(let i=0;i<22;i++)r.pin('steel',BR,-18.6+i*1.16,3.75,.4,3.53,0,8);r.rows('poly',0x4a4f43,-22,7.4,2.9,4.8,2,3.56,{fill:.12}).rect('poly',D,7,8.5,2.9,4.4,2.6,{r:.3}).on('charge').poly('metal',K,5.2,[13.8,.5,16.2,.7,16.2,1.7,14.2,1.9],{r:.3,b:.3}).slots('metal',D,14.2,16,.7,1.7,3,5.24,{fill:.4}).on('body')
  r.meta={grip:[.1,-6.5,.12],hold:[13.6,-5.6,'post',1.5],muzzle:[28.2,0],port:[-10,-6.6,0],sight:8,mag:{at:[5,3.4,-4],out:[.25,.35,-1]},rack:{part:'charge',at:[15,1.2,-2.6],travel:4},kind:'mag',top:true};return r
 },
 bizon(){
  const r=new Rig(),c=0x2b2c2d
  kalash(r,c);guard(r,3,9.5,-3.4,-6.2,'metal',c);trigger(r,6,-3.3);argrip(r)
  for(const v of [0,-3])r.sweep('metal',K,[[-5.4,v,0],[-27,v-1.4,0]],[.52,.5]);r.poly('metal',K,2.6,[-5.3,.3,-7,.3,-7,-3.5,-5.3,-3.5],{r:.2}).poly('metal',K,2.4,[-26.6,-.4,-27.8,-.4,-28.4,-1,-28.4,-10.4,-27.8,-11.2,-26.6,-11],{r:.45,b:.3}).rows('rubber',D,-28.5,-27.6,-10.4,-1,9,2.2,{fill:.4}).sweep('metal',K,[[-27.4,-10.4,0],[-16,-3.6,0]],[.45,.45]).pin('metal',D,-6.2,-1.6,.5,2.8)
  r.poly('poly*',F,3.9,[19,-1.2,31,-1.2,31.6,-.6,31.6,2.8,30.8,3.4,19,3.7],{r:.6,b:.9,bt:1.4}).slots('metal',0x070809,21,30.4,1.4,2.4,4,3.7,{fill:.6}).rect('metal',c,18.6,20,-2.4,3.7,3.05,{r:.3,b:.3});barrel(r,31,0,[38,.84]);r.poly('metal',c,1.2,[33.2,-1,36.2,-1,36.1,.8,35.5,3.9,34,3.9],{r:.3,b:.16}).post('steel',S,34.8,3.8,5,.14);for(const x of [-.5,.5])r.poly('metal',c,.22,[34.1,3.7,35.5,3.7,35.3,5.3,34.3,5.3],{x,r:.2})
  r.poly('metal',c,1.8,[15.6,2.4,20.6,2.7,20.6,3.4,16,3.9],{r:.2}).rect('metal',c,15.8,16.5,3.6,4.9,1.4,{b:.05}).rect('metal',0x050506,15.75,16.55,4.55,4.94,.3,{b:0});flash(r,38,0,D)
  // The helical drum hangs under the barrel and doubles as the fore-end.
  r.on('mag').tube('metal*',GR,12.6,34.4,-4.2,2.5,{n:28}).tube('metal',D,11.4,12.8,-4.2,2,{r2:2.45,n:24}).tube('metal',D,34.2,35.6,-4.2,2.5,{r2:1.8,n:24}).tube('metal',GR,35.4,36,-4.2,.8,{n:14});for(let i=0;i<9;i++)r.ring('metal',0x1b1d1f,14.4+i*2.2,-4.2,2.5,.1);r.rect('metal',D,12.6,16,-2.2,-1.2,1.8).rect('metal',GR,17,33,-1.95,-1.6,.9);for(let i=0;i<5;i++)r.pin('steel',BR,18+i*3.4,-4.2,.3,5.02)
  r.on('charge').rect('steel',L,8.9,15.2,.42,1.5,.13,{x:1.42}).sweep('steel',L,[[13.4,.85,1.5],[13.4,.9,2.8],[13,1.05,3.8]],[.4,.34,.42]).on('body')
  r.meta={grip:[.2,-7.6,.2],hold:[24,-4.2,'cup',2.6],muzzle:[42,0],port:[11,.9,1.7],sight:5.1,mag:{at:[23,-6.6],out:[.5,-1,0]},rack:{part:'charge',at:[13.4,.8,3.4],travel:6},cycle:['charge',5],kind:'mag'};return r
 }
}
function shotgun(id){
 const r=new Rig(),c=K
 const shell=()=>{r.on('shell').tube('poly',0xa3221c,0,4.6,0,1,{n:16}).tube('steel',BR,-1.4,0,0,1.06,{n:16}).on('body')}
 if(id==='mag7'){
  const m=0x373c41
  r.poly('metal*',m,3.8,[-6,-2,-6,1.9,-5.2,2.7,18,2.7,18,-1.8],{r:.35,b:.55,bt:.75}).poly('metal*',m,3.5,[-5.8,-1.8,-5.4,-3,17,-3,17.8,-1.7],{r:.3,b:.3}).seam(-5.8,17.8,-1.9,3.7).port(m,6.8,14.2,.3,2,1.9);pins(r,3.56,[-4.4,-2.4,.3],[5.4,-2.4,.3],[15.6,-2.4,.3]);lever2(r,-1.84,[2,-2.1,4.4,-2.3,4.4,-2.7,2.2,-2.6])
  r.poly('metal*',m,3.4,[-2.6,-2.8,5.2,-2.8,5,-5,4.6,-12.2,4,-12.9,-3.4,-12.9,-3.8,-12.2,-3,-7],{r:.5,b:.7,bt:1.15}).poly('grip',0x1d1f21,3.48,[-2,-5,4.1,-5,3.8,-11.7,-2.9,-11.7,-2.4,-7.6],{r:.5,b:.04});guard(r,5,11.2,-2.9,-6.4,'metal',c);trigger(r,7.6,-2.9)
  r.tube('metal*',c,18,41,1.2,1.4,{n:24}).tube('metal',c,18,38,-1.4,.7,{n:16}).tube('metal',c,39.4,41,1.2,1.52,{n:24}).rect('metal',c,36.4,37.6,-1.6,1.2,1.7,{r:.4});bore(r,41,1.2,1);r.poly('metal',c,.5,[38,2.4,39.8,2.4,39.4,4.2,38.9,4.2],{r:.1});rear(r,-3.4,2.6,1.9,c)
  r.poly('metal*',c,2.4,[-5.8,2.6,-8,3.7,-8.9,3.5,-9.2,2.6,-8.7,-5.4,-8,-6.2,-6.8,-5.8,-6.1,-1],{r:.5,b:.5,bt:.8})
  r.on('pump').poly('poly*',F,4.4,[22,-2.6,23.2,-3.2,32.4,-3.2,33.6,-2.4,33.6,1.4,32.6,2.1,22.6,2.1,21.6,1.4],{r:.7,b:.95,bt:1.5}).slots('poly',D,23.6,32.2,-2.3,.6,8,4.44,{fill:.35}).on('mag');stick(r,.9,-4,13.4,6,2.7,-.05);r.on('body')
  r.meta={grip:[1,-7.6,.08],hold:[27.4,-.6,'cup',2.4],muzzle:[41.6,1.2],port:[10.4,1.2,2],sight:4.1,mag:{at:[.5,-15],out:[-.05,-1,0]},rack:{part:'pump',at:[27.4,-.6,0],travel:8,pump:true},kind:'mag'}
  return r
 }
 const short=id==='sawedoff',semi=id==='xm1014',end=short?31:semi?54:58,tube=short?28:semi?46:50
 r.poly('metal*',c,3.3,[-6,-1.6,-6,1.2,-5.2,2.3,-3.6,2.7,17.4,2.7,18.4,2,18.4,-2.6,17.6,-3,9.6,-3.3,2,-3.3,-4,-2.6],{r:.5,b:.75,bt:1.1}).port(c,5.8,13.6,-.1,1.8,1.62).rect('metal',0x070809,5.4,14.2,-3.4,-3,1.9,{r:.4,b:0}).rect('steel',0x5b6064,5.8,13.6,-3.2,-2.9,1.5,{b:.05})
 pins(r,3.34,[-2.6,-1.4,.34],[3.4,-2.2,.3],[15.6,-1.8,.34]);r.seam(-5.4,17.6,-2.3,3.2);guard(r,2.8,9.4,-3.1,-6.4,short?'metal':'poly*',short?c:F,1.25);trigger(r,6,-3.2);r.pin('metal',GR,8.8,-3.9,.36,1.5)
 const wd=short?'wood*':'poly*',wc=short?W:F
 // The sawed-off keeps a stub of its stock, cut and rounded into a pistol grip.
 if(short)r.poly('wood*',W,3.1,[-5.4,1.3,-7.6,.7,-8.4,-1.2,-7.4,-3.6,-5.6,-6.2,-5.3,-9,-6.4,-12,-5.7,-13.7,-3.4,-14.2,-.8,-13.6,.5,-11.8,.7,-9,1.7,-5.8,3,-3.4,-3.4,-2.4],{r:.9,b:.9,bt:1.3}).poly('grip',0x3b1e0e,3.2,[-4,-6.6,.2,-6.4,-.4,-9.4,-.7,-12,-4.4,-12.4,-4.3,-9.4],{r:.6,b:.04}).screw(-6.6,-.4,2.4,0,.3)
 else if(semi){argrip(r);r.tube('metal',K,-24,-6,.4,1.3,{n:22}).tube('metal',K,-7.4,-6.2,.4,1.62,{n:18}).poly('poly*',F,3.2,[-13,1.9,-27.6,2,-28.8,1.2,-29,-9.4,-28.2,-10.4,-26.6,-10,-20.6,-3.4,-14,-1.6],{r:.8,b:.75,bt:1.2}).poly('poly',D,3.24,[-20,-.5,-26.4,-.5,-26.6,-6.4],{r:.6,b:.03}).poly('rubber',D,3.2,[-28.6,1.7,-30,1.3,-30.6,.1,-30.5,-8.8,-29.8,-10.2,-28.7,-10.3],{r:.5,b:.4})}
 // One moulding from receiver to butt, with the grip growing out of its wrist.
 else r.poly('poly*',F,3.7,[-5.4,1.3,-9,.6,-13,-.3,-29.8,-.9,-31,-1.7,-31,-12,-30,-13,-28.4,-12.7,-18,-8.6,-11.4,-5.6,-7.6,-5,-5.6,-6.6,-5.2,-9.4,-6,-12.2,-5,-13.4,-2,-13.4,-.2,-12.2,.4,-9.4,1.6,-6,3,-3.3,-3.4,-2.4],{r:1,b:.95,bt:1.5}).poly('grip',0x1d1f21,3.76,[-4,-6.6,-.2,-6.2,-.8,-9.4,-1.4,-12.2,-4.4,-12.4,-4,-9.4],{r:.6,b:.04}).poly('rubber',D,3.6,[-30.7,-1.2,-32.2,-1.7,-32.8,-3,-32.6,-11.2,-31.8,-12.9,-30.7,-12.9],{r:.55,b:.45}).seam(-30.4,-13,-3,3.6)
 r.tube('metal*',c,17.8,end,1.2,1.3,{n:24}).ring('metal',c,end-.1,1.2,1.18,.13).tube('metal',c,17.8,tube,-1.5,1.22,{n:22}).tube('metal',D,tube,tube+1.8,-1.5,1.38,{n:22}).poly('metal',c,1.9,[tube-3,-1.6,tube-1.4,-1.6,tube-1.4,1.3,tube-3,1.3],{r:.35,b:.3}).screw(tube-2.2,-.15,2);for(let i=0;i<4;i++)r.ring('metal',GR,tube+.4+i*.35,-1.5,1.36,.06)
 bore(r,end,1.2,1.05)
 if(short)r.ball('steel',BR,end-1,2.6,0,.28);else{r.rail(K,-3,15,2.55);r.poly('metal',c,.5,[end-3.6,2.3,end-1.6,2.3,end-2.1,4.4,end-2.7,4.4],{r:.1});rear(r,-1,3.25,1.75,c)}
 const f=short?28.6:36
 r.on(semi?'fore':'pump').poly(wd,wc,4.4,[20.4,-2.9,21.6,-3.8,f-1.2,-3.8,f,-3,f,.6,f-1,1.3,21.2,1.3,20.4,.6],{r:.8,b:1,bt:1.6}).slots(short?'wood':'poly',short?0x3b1e0e:D,22.2,f-1.6,-3.2,.2,short?6:11,4.43,{fill:.32}).on('body')
 if(semi)r.on('charge').rect('steel',L,5.8,13.6,-.05,1.75,.13,{x:1.64}).sweep('steel',L,[[12.4,.9,1.6],[12.4,.95,2.8],[12,1.05,3.6]],[.42,.36,.5]).on('body')
 r.on('charge');if(!semi)r.rect('steel',L,5.8,13.6,-.05,1.75,.13,{x:1.64});r.on('body');shell()
 r.meta={grip:semi?[.2,-7.6,.2]:short?[-2.1,-8.4,.16]:[-2,-8.4,.2],hold:[short?24.6:28,-1.2,'cup',2.4],muzzle:[end+.6,1.2],port:[9.6,.9,1.8],sight:short?2.9:4.6,shell:[9,-3.6],rack:semi?{part:'charge',at:[12.4,.9,2.8],travel:6}:{part:'pump',at:[24.6,-1.2,0],travel:short?6:8,pump:true},cycle:semi?['charge',6]:null,kind:'shell'}
 return r
}
function machinegun(neg){
 const r=new Rig(),c=neg?0x363a37:K
 r.poly('metal*',c,4,[-7,-2.8,-7,1.4,20,1.4,20,-3,9.6,-3.6],{r:.35,b:.3}).poly('metal*',c,4.16,[-5,-.4,9,-.4,9,.7,-5,.7],{r:.3,b:.08}).port(c,2.6,8.4,-2.1,-.7,2.02);pins(r,4.06,[-5.4,-1.8,.4],[4.4,-3,.28],[17.6,-1.6,.4]);for(const [u,v] of [[-3,-1.4],[12,-.2],[16.4,.4],[18.8,-2.4]])r.ball('steel',0x4d5256,u,v,2,.24,.24,.1).ball('steel',0x4d5256,u,v,-2,.24,.24,.1)
 argrip(r,'poly*',neg?c:F);guard(r,3.6,9.8,-3.5,-6.8,'metal',c);trigger(r,6.2,-3.6);r.pin('metal',GR,1.2,-2.4,.4,4.5)
 if(neg)r.poly('poly*',c,4,[-7,1.2,-12,1.5,-28.6,1.5,-30,.6,-30.2,-10,-29.2,-10.9,-27.4,-10.6,-17,-5,-7,-2.6],{r:.9,b:.85,bt:1.4}).seam(-29,-9,-.8,4)
 else r.poly('poly*',F,4,[-7,1.2,-12,1.5,-28.6,1.5,-30,.6,-30.2,-10,-29.2,-10.9,-27.4,-10.6,-17,-5,-7,-2.6],{r:.9,b:.75,bt:1.3,hr:.9,holes:[[-13.4,-.6,-26.8,-.6,-27.2,-7.6,-18.6,-3.3]]})
 r.poly('rubber',D,3.7,[-29.7,1.3,-31.2,.9,-31.8,-.4,-31.7,-9.2,-31,-10.7,-29.8,-10.8],{r:.55,b:.45})
 r.on('lid').poly('metal*',c,3.8,[-4,1.3,18.6,1.3,18.8,2.4,17.2,3.5,-2,3.6,-4,2.9],{r:.35,b:.55,bt:.75}).rail(K,-1,16,3.5).rect('metal',c,-4.5,-3.5,1.7,2.6,2.6,{r:.3}).seam(-3.6,18.2,1.45,3.82).on('body');rear(r,-5.6,1.4,4.2,c)
 // Quick-change barrel over the gas tube, with a heat shield, carrying handle and folded bipod.
 r.poly('poly*',neg?c:F,4.8,[20,-2.8,21.4,-3.5,36,-3.1,37.6,-2.2,37.6,.5,36.8,1.1,20,1.2],{r:.7,b:.95,bt:1.5}).slots('metal',0x070809,22,36,-2,-.4,7,4.83,{fill:.45});barrel(r,20,1.4,[30,1.35],[48,1.12],[57.6,.96]);r.tube('metal',c,30,46,-1,.85,{n:18}).tube('metal',D,45.8,46.8,-1,.95,{n:18}).poly('metal',c,1.5,[43.8,-1.9,47,-1.9,46.8,1.9,46,2.4,44.4,1.8],{r:.3,b:.25})
 for(let i=0;i<6;i++)for(const x of [-.9,.9])r.rect('metal',0x070809,21.4+i*1.5,22.3+i*1.5,2.1,2.4,.5,{x,r:.12,b:0});flash(r,57.6,1.4,D,1.35)
 r.poly('metal',c,.6,[48.4,1.6,50.6,1.6,50,6.6,49.1,6.6],{r:.2});for(const x of [-.65,.65])r.poly('metal',c,.24,[48.6,2,50.4,2,50.3,6.2,49.8,7,49.2,7,48.8,6.2],{x,r:.3})
 r.sweep('metal',c,[[30,2.4,0],[29.2,4.6,0],[28,6.5,0]],[.5,.45,.5]).sweep('poly',D,[[28.4,6.7,0],[24,6.95,0],[19,6.9,0]],[.9,1.05,.9]);for(let i=0;i<7;i++)r.ring('poly',0x1a1c1e,20.4+i*1.1,6.92,.98,.09)
 r.rect('metal',K,46,48,-2.8,-1.6,2.2,{r:.3});for(const x of [-1,1])r.sweep('metal',K,[[47,-2.3,x*.9],[31,-3.9,x*1.5]],[.42,.36]).sweep('rubber',D,[[31.4,-3.9,x*1.5],[29.4,-4,x*1.7]],[.6,.5])
 r.on('mag').poly(neg?'cloth':'poly*',neg?0x8b9172:0x3f4633,9.4,[8.4,-4.4,17.8,-4.4,18.2,-13.8,17.2,-15.3,9,-15.3,8,-13.8],{r:.8,b:.8,bt:1.2,x:-1.6});if(neg)r.rect('metal',D,8.6,17.6,-5.6,-4.6,9.5,{x:-1.6}).rect('metal',GR,12.4,13.8,-9,-6.4,9.6,{x:-1.6,r:.2});else r.rows('poly',0x2a2f22,9.4,16.8,-13.6,-6.4,4,9.44,{fill:.14,x:-1.6}).rect('poly',0x2a2f22,8.2,18,-5.9,-5.4,9.5,{x:-1.6})
 for(let i=0;i<9;i++){const a=i/8,x=-5.4+a*5,v=-4.4+Math.sin(a*1.6)*5.3;r.tube('steel',BR,9.6,13.6,v,.5,{x,n:10}).tube('steel',0xa3603a,13.6,15.4,v,.44,{r2:.12,x,n:10}).tube('metal',D,10.6,12,v,.58,{x,n:10})}
 r.on('charge').rect('metal',K,10,12.4,-.6,.4,.8,{x:2.2}).sweep('metal',K,[[11.2,-.1,2.2],[11.2,-.1,4]],[.45,.4]).ball('poly',D,11.2,-.1,4.5,.7).on('body')
 r.meta={grip:[.3,-8,.2],hold:[29,-1,'cup',2.7],muzzle:[62,1.4],port:[6,-1,2.2],sight:5.9,lid:[-4,1.4],mag:{at:[13,-13.4],out:[0,-1,-.4]},rack:{part:'charge',at:[11.2,-.1,4],travel:8},kind:'belt'}
 return r
}
function revolver(){
 const r=new Rig(),c=0x383c41
 r.poly('metal*',c,2.5,[-2.6,-1.4,-2.7,1.1,-1.4,2.4,-.4,2.6,17.6,2.6,17.6,.9,11.4,.9,11.4,-2.6,17,-2.6,17,-3.4,4,-3.6,-1,-3.2],{r:.4,b:.4,bt:.55,hr:.2,holes:[[3.6,-2.3,3.6,1.5,10.6,1.5,10.6,-2.3]]}).poly('metal*',c,2.2,[11,2.6,28.8,2.6,29.4,2.1,29.4,-1.5,28.2,-2.8,11,-2.8],{r:.4,b:.55,bt:.8}).slots('metal',0x070809,13,27,1.35,2.1,5,2.24,{fill:.7}).slots('metal',0x101214,14,27,-2.2,-1.6,3,2.24,{fill:.8}).rail(K,1,12,2.5,{w:1.4})
 r.tube('steel',0x6d7276,28.6,29.6,0,.85,{n:18});bore(r,29.6,0,.55);r.poly('metal',D,.4,[26,2.5,28,2.5,27.6,3.6,27.1,3.6],{r:.1}).poly('metal',D,1.5,[-1.5,2.4,.2,2.4,-.4,3.5,-1.3,3.5],{r:.1}).rect('metal',0x050506,-1.55,-1.2,3.05,3.55,.32,{b:0}).screw(0,-1.2,2.54,0,.26).screw(12.6,-1.8,2.54,0,.26).screw(3,-2.9,2.54,0,.22);lever2(r,-1.3,[.6,-.5,2.8,-.4,2.9,.3,.8,.4])
 guard(r,3.4,9.9,-3.2,-6.8,'metal*',c);trigger(r,6.4,-3.3);r.poly('rubber',0x1e2123,3,[-2.9,-1.2,-3.6,-2,-2.6,-4.4,-2.9,-6.8,-4.2,-9.6,-4.6,-12.2,-3.9,-13.2,.9,-13.1,1.9,-12.2,1.9,-9.4,2.1,-7.8,2.9,-6.2,3.3,-4.8,3.9,-3.4,-.6,-2.6],{r:.8,b:.85,bt:1.25}).poly('grip',0x1d1f21,3.08,[-1.8,-4.8,2.2,-5,1.2,-8.4,1.1,-12,-3.6,-12.2,-2.8,-8.4],{r:.6,b:.04})
 r.on('hammer').poly('metal',GR,.8,[-2.6,-.6,-1.4,-.4,-1.6,1.2,-2.8,2.2,-3.9,2.8,-4.3,2.3,-3.3,1.4],{r:.3,b:.12}).slots('metal',D,-4.2,-3,2,2.6,4,.82,{fill:.4}).on('mag').tube('steel',0x7d8286,3.8,10.4,-.4,2.15,{n:28});for(let i=0;i<8;i++){const a=i*Math.PI/4;r.tube('metal',0x17191b,5.4,10.45,-.4+Math.sin(a)*2.12,.36,{x:Math.cos(a)*2.12,n:10}).tube('steel',BR,3.4,3.85,-.4+Math.sin(a+.39)*1.35,.42,{x:Math.cos(a+.39)*1.35,n:10})}
 r.on('body')
 r.meta={grip:[-.5,-7.6,.2],hold:[.6,-7.8,'wrap'],muzzle:[30.2,0],port:null,sight:3.5,mag:{at:[7,-3.4],out:[0,-.2,-1]},rack:null,kind:'revolver'}
 return r
}
const twin=r=>{r.meta.twin=true;return r}
// The charge, lying flat with its keypad up and its screen away from you: three wrapped blocks, tape, and the electronics.
function charge(){
 const r=new Rig()
 r.rect('poly',0x3f4236,-8.6,8.6,0,1,14.2,{r:.7,b:.25})
 for(const x of [-4.4,0,4.4]){r.rect('poly',0xb3a071,-8.1,8.1,.7,3.6,4.1,{x,r:.5,b:.42}).rect('poly',0x6b5c37,-3,3,1.5,2.7,4.14,{x,r:.1,b:0});for(const u of [-8.05,8.05])r.rect('poly',0x8d7c52,u-.12,u+.12,1.2,3.1,3,{x,r:.2,b:.05})}
 for(const u of [-6.5,6.5])r.rect('poly',0x17191a,u-.95,u+.95,-.08,3.82,14.4,{r:.35,b:.2})
 r.rect('poly',0x2f3336,-4.9,4.9,3.4,5.2,8.6,{r:.4,b:.32}).rect('metal',0x565b5f,1.75,4.2,5.12,5.38,7.2,{r:.2,b:.1}).rect('glow',0x0a160c,2.1,3.75,5.3,5.42,5.7,{r:.1,b:0})
 for(let c=0;c<3;c++)for(let k=0;k<4;k++)r.rect('poly',c===2&&k===3?0x9c2f24:0xc9c4b3,.62-k*1.12-.4,.62-k*1.12+.4,5.1,5.62,1.55,{x:(c-1)*1.95,r:.14,b:.12})
 r.ball('glow',0xff3a24,3,5.32,3.95,.24).ball('metal',0x565b5f,3,5.2,3.95,.36,.1,.36)
 for(const [x,u] of [[-3.7,4.3],[3.7,4.3],[-3.7,-4.3],[3.7,-4.3]])r.post('steel',0x7d8286,u,5.1,5.3,.3,{x})
 for(const [c,x,u] of [[0xa82a20,-5.2,2.2],[0xc7a32c,-5.6,0],[0x2f5c9a,-5.1,-2.2],[0xa82a20,5.4,1],[0x2c7a45,5.1,-1.4]])r.sweep('poly',c,[[u,4.5,x*.8],[u+.5,5,x*.98],[u+1.2,4.6,x*1.13],[u+1.7,3.5,x*1.14]],[.17,.17,.17,.17],{n:7})
 r.post('rubber',0x17191a,-3.9,5.1,5.9,.42,{x:-3}).sweep('rubber',0x17191a,[[-3.9,5.8,-3],[-6,7.2,-3.4],[-8.6,7.6,-4]],[.2,.16,.12],{n:7})
 r.meta={grip:[0,0],kind:'tool'};return r
}
// Side cutters, seen from above: jaws forward, two sprung handles towards you.
function pliers(){
 const r=new Rig()
 for(const [name,s] of [['left',-1],['right',1]]){
  r.on(name).sweep('steel',0x8d9296,[[4.6,0,s*.12],[3.4,0,s*.55],[1.4,0,s*.8],[0,0,s*.2]],[.16,.5,.62,.6]).sweep('poly',0xa5281f,[[-.4,0,-s*.5],[-2.6,0,-s*1.15],[-7,0,-s*1.35],[-12.5,0,-s*.8]],[.5,.66,.72,.6],{n:12})
 }
 r.on('body').post('steel',0x5b6064,0,-.75,.75,.62,{n:18}).post('metal',0x17191a,0,.74,.8,.24)
 r.meta={grip:[0,0],kind:'tool'};return r
}
const builders={
 charge,pliers,
 glock,
 usp,
 p2000:()=>pistol({L:16.2,top:1.8,c:0x3c4145,cf:0x282b2d,serr:8,rail:true,rake:1.7,flare:.2,slant:.35,hump:.28,deep:.75,round:.42}),
 p250:()=>pistol({L:16.8,top:1.8,c:0x44474b,cf:0x303235,serr:9,rail:true,rake:1.8,flare:.1,front:1,round:.5,deep:.85,hump:.2}),
 fiveseven:()=>pistol({L:19.4,top:1.9,S0:'poly*',c:0x343736,cf:0x3e413e,serr:6,hammer:false,rail:true,rake:1.7,sq:true,slant:.5,face:[19.4,-.9,19.4,.7,18,1.9],round:.4,deep:.7}),
 cz75(){const r=pistol({L:18.2,top:1.6,c:0x5c6064,cf:0x5c6064,F:'metal*',serr:8,rake:1.8,face:[18.2,-.7,18.2,1,17.7,1.6],bot:-.85,hump:.32,safety:true,deep:.7,round:.4,plates:['poly',0x1b1d20]});r.on('spare').poly('metal',GR,1.8,[11.2,-2.6,15.4,-2.6,15.4,-12.4,11.2,-12.4],{r:.2}).rect('poly',D,10.9,15.7,-13.2,-12.3,2.2);for(let i=0;i<5;i++)r.pin('metal',D,13.3,-4.4-i*1.6,.2,1.84);r.on('body');return r},
 deagle,
 elite(){const r=pistol({L:19.6,top:1.55,bot:-.7,c:0xa5a9ab,cf:0xa5a9ab,F:'metal*',S0:'steel*',serr:8,rake:1.7,poke:.8,bc:0x6d7276,hood:0x55595d,flare:.2,hump:.25,open:true,safety:true,deep:.6,round:.4,plates:['wood',0x4a2814]});r.on('slide').rect('metal',0x0a0b0c,6.2,16.6,.5,1.58,2.05,{b:.03,r:.3}).on('body').tube('steel',0x6d7276,6,19,.62,.7,{n:18}).rect('steel',0x55595d,6.2,8.4,.4,1.5,1.6,{b:.12});return twin(r)},
 tec9(){
  const r=new Rig(),c=0x34383c
  r.tube('metal*',c,-7,15,.6,1.85,{n:28}).tube('metal',D,-7.9,-7,.6,1.7,{n:24}).ring('metal',GR,-7.9,.6,1.5,.2).poly('metal*',c,2.8,[-4,-2.9,-4,0,15.4,0,15.4,-2.9],{r:.3,b:.3}).tube('metal*',c,15,24,.6,1.5,{n:24}).ring('metal',c,24,.6,1.38,.14);for(let i=0;i<4;i++)for(let j=0;j<6;j++){const a=j*Math.PI/3+(i%2?.5:0);r.ball('metal',0x040405,16.6+i*2,.6+Math.sin(a)*1.42,Math.cos(a)*1.42,.5,.28,.28)}
  bore(r,24.4,.6,.7);r.poly('poly*',F,2.9,[-2,-2.7,4,-2.7,3.6,-5.2,3,-7.4,2.6,-11.9,2,-12.4,-2.8,-12.6,-3.2,-11.8,-2.5,-7],{r:.5,b:.65,bt:1.05}).poly('grip',0x1d1f21,2.98,[-1.4,-5,2.5,-5,1.9,-11.3,-2.3,-11.5,-1.8,-7.6],{r:.45,b:.04});guard(r,3.6,9.8,-2.8,-6.2,'metal',c);trigger(r,6.4,-2.9);pins(r,2.84,[-2.6,-1.4,.34],[4.4,-2],[14.2,-1,.3])
  r.port(c,6,10.6,.7,1.9,1.78,.12).poly('metal',c,1.2,[-6,2.1,-4.8,2.1,-5,3.7,-5.8,3.7],{r:.15}).rect('metal',0x050506,-6.1,-4.7,3.2,3.75,.3,{b:0}).poly('metal',c,.4,[22.2,2,23.4,2,23,3.6,22.6,3.6],{r:.1}).poly('metal*',c,2.6,[10.4,-2.8,15.6,-2.8,15.4,-4.6,10.5,-4.6],{r:.2}).ring('metal',GR,-6.4,-1.4,.7,.14)
  r.on('mag').clip('metal*',GR,{u:12.9,v:-2.6,len:14.8,depth:4.2,w:2.2,ribs:[0],bands:[.94],plate:.9}).on('charge').rect('steel',L,6,10.6,.8,1.8,.3,{x:1.66}).sweep('steel',L,[[9.4,1.4,-1.5],[9.4,1.45,-3.1]],[.4,.46]).on('body')
  r.meta={grip:[.5,-7.4,.15],hold:[1,-7.8,'wrap'],muzzle:[25,.6],port:[8,1.4,1.9],sight:3.6,mag:{at:[13,-14],out:[0,-1,0]},rack:{part:'charge',at:[9.4,1.4,-2.8],travel:5},cycle:['charge',4],kind:'mag'};return r},
 r8:revolver,...smgs,nova:()=>shotgun('nova'),xm1014:()=>shotgun('xm1014'),sawedoff:()=>shotgun('sawedoff'),mag7:()=>shotgun('mag7'),m249:()=>machinegun(false),negev:()=>machinegun(true),
 galil:()=>ak({galil:true}),famas:()=>bullpup(false),ak47:()=>ak(),m4a4:()=>ar(false),m4a1s:()=>ar(true),sg553,aug:()=>bullpup(true),
 ssg08:()=>sniper('ssg08'),awp:()=>sniper('awp'),g3sg1:()=>sniper('g3sg1'),scar20:()=>sniper('scar20'),
 zeus(){
  const r=new Rig(),y=0xe0b51c
  r.poly('poly*',y,3.4,[-3,-1.8,-3,1.4,-2,2.6,12.6,2.6,15,1.7,15,-1.5,13,-2.5,4,-2.9],{r:.7,b:.75,bt:1.15}).poly('poly',F,3.2,[-2.4,-1.8,4,-2.5,3.5,-5,2.8,-7.4,2.2,-11.6,1.6,-12.3,-3.4,-12.6,-4,-11.8,-3.2,-7],{r:.7,b:.7,bt:1.15}).poly('grip',0x1d1f21,3.28,[-2.2,-5,2.4,-5,1.4,-11.3,-3,-11.5,-2.5,-7.6],{r:.5,b:.04}).slots('poly',F,3,9,-.8,1.6,4,3.44,{fill:.5,slant:.8}).seam(-2.8,14.8,-1.35,3.3,.09).screw(-1.4,.9,3.42,0,.3).screw(11.4,-1.9,3.2,0,.3)
  guard(r,3.4,9.9,-2.6,-6,'poly',F,1.3);trigger(r,6.2,-2.7);r.poly('poly',F,3.5,[12.8,-2.2,17.2,-1.9,17.5,-1.4,17.5,1.5,17.1,2,12.8,2.4],{r:.3,b:.4,bt:.5}).seam(12.9,17.3,.05,3.5,.1);for(const x of [-.8,.8])r.rect('steel',BR,17.2,18.1,-.3,.5,.4,{x}).ball('glow',0x9fe6ff,18.2,.1,x,.14)
  for(const x of [-1.76,1.76])lever2(r,x,[-1.6,-.9,.8,-.9,.9,-.4,-1.4,-.3],F);r.rect('glow',0x7be08a,-3.06,-2.98,.1,.5,.9,{b:0,r:0})
  r.meta={grip:[.1,-6.9,.2],hold:[.9,-7.3,'wrap'],muzzle:[18.4,0],port:null,sight:3,mag:null,rack:null,kind:'none'};return r}
}
// Grenades stand upright too, with the lever along the front.
const lever=(r,top,out,c)=>r.on('lever').poly('metal',c,1.3,[-.9,top+.7,1.1,top+.8,out-.2,top-.6,out+.35,top-2.6,out+.35,-3,out,-3,out,top-2.7,out-.7,top-1,.9,top+.35,-.9,top+.3],{r:.25,b:.08}).on('body')
const ring=(r,v)=>r.on('pin').ring('steel',S,-2.2,v-.3,1.15,.15).limb('steel',S,[-1.3,v,0],[1.2,v,0],.14).on('body')
Object.assign(builders,{
 frag(){const r=new Rig();r.ball('poly',0x4d5a34,0,0,0,3,3.35,3).tube('poly',0x3f4b2b,-.1,.1,0,3.02,{n:24}).ring('poly',0x3a4527,0,0,2.95,.13).post('metal',GR,0,2.9,4.3,1.35).post('metal',0x6b7075,0,4.2,5.3,.95).rect('poly',0xd9b63a,-1.2,1.2,-1,-.4,6.02);lever(r,4.9,2.95,0x6f7a48);ring(r,4.7);r.meta={grip:[0,-.2],kind:'nade'};return r},
 flash(){const r=new Rig();r.post('metal',0x24282c,0,-4.7,4,2.05,{n:18});for(const v of [-5.2,3.6])r.post('metal',0x3b4147,0,v,v+1.1,2.45,{n:6});for(let j=0;j<3;j++)for(let i=0;i<7;i++){const a=i*.9+j*.45;r.ball('metal',0x050506,Math.cos(a)*2,-2.6+j*2.3,Math.sin(a)*2,.62)}r.post('steel',S,0,4.6,6,.95);lever(r,5.6,2.45,0x8d9296);ring(r,5.4);r.meta={grip:[0,-.4],kind:'nade'};return r},
 // A bottle with a rag in its neck. The cap stands in for the pin.
 molotov(){const r=new Rig();r.post('steel',0x7a4212,0,-6.4,1.6,2.75,{n:22}).post('steel',0x7a4212,0,1.6,3.6,2.75,{n:22,r2:1.05}).post('steel',0x7a4212,0,3.6,6.4,1.02,{n:16}).post('metal',0xb9a98a,0,-4.6,.4,2.8,{n:22}).post('metal',0x8c2f22,0,-2.9,-1.2,2.84,{n:22}).post('rubber',0xcabf9f,0,6,7.4,.82,{n:9}).poly('rubber',0xd8cfb4,1.5,[-.7,7,.7,7,1.5,8.4,1.9,10,.9,9.5,.2,10.4,-.5,8.8],{r:.3,b:.3}).poly('rubber',0xc3b792,.9,[.7,6.6,1.5,6.2,1.9,3.9,1.3,3.7,1.1,5.6],{r:.2,b:.2});r.on('pin').post('metal',S,0,6.3,6.9,1.16,{n:16}).on('body');r.meta={grip:[0,-.8],kind:'nade'};return r},
 incendiary(){const r=new Rig();r.post('metal',0x59636b,0,-5.8,5,2.6,{n:22}).post('metal',0xd9632b,0,1.7,3.2,2.65,{n:22}).post('metal',0xd9632b,0,-3.9,-3.3,2.65,{n:22}).post('metal',0x2f363b,0,-6.1,-5.4,2.7,{n:22}).post('metal',0x2f363b,0,4.6,5.3,2.7,{n:22}).post('steel',S,0,5.2,6.5,1);lever(r,6.1,2.75,0x8d9296);ring(r,5.9);r.meta={grip:[0,-.4],kind:'nade'};return r},
 smoke(){const r=new Rig();r.post('metal',0x6d7a72,0,-5.8,5,2.6,{n:22}).post('metal',0xdfe3dd,0,1.4,2.6,2.64,{n:22}).post('metal',0x3f4a44,0,-6.1,-5.4,2.7,{n:22}).post('metal',0x3f4a44,0,4.6,5.3,2.7,{n:22}).post('steel',S,0,5.2,6.5,1);lever(r,6.1,2.75,0x8d9296);ring(r,5.9);r.meta={grip:[0,-.4],kind:'nade'};return r}
})
// Knives stand upright in the fist: v runs up the blade, u is the edge side.
const knives={
 classic(r){r.poly('steel*',0x9aa0a4,.42,[-1.5,1.4,1.6,1.4,1.9,3,1.7,14.6,-.6,19.4,-1.5,17.6],{r:.2,b:.16}).slots('metal',D,-1.35,-.55,4,11,1,.44,{}).poly('metal',K,1.1,[-2.6,.2,2.9,.2,2.7,1.4,-2.4,1.4],{r:.3}).poly('poly',K,2.3,[-1.7,.3,1.7,.3,1.4,-4,1.8,-10.6,-1.8,-10.6,-1.4,-4],{r:.6,b:.6}).rows('rubber',D,-1.5,1.5,-9.6,-.6,9,2.34,{fill:.4}).poly('metal',GR,2,[-1.9,-10.5,1.9,-10.5,1.6,-11.8,-1.6,-11.8],{r:.4})},
 bayonet(r){r.poly('steel*',0xb2b7ba,.5,[-1.7,1.6,1.8,1.6,1.8,16.6,.4,19.8,-1.1,22.6,-1.2,18.6,-1.7,17.6],{r:.12,b:.2}).poly('metal',D,.54,[-1,3,-.3,3,-.3,15,-1,15],{r:.3,b:.02});for(let i=0;i<7;i++)r.poly('metal',D,.54,[-1.75,10+i*.9,-1.2,10.4+i*.9,-1.75,10.8+i*.9],{r:0,b:0});r.poly('metal*',GR,1.5,[-2.4,.3,3.9,.3,3.9,1.7,-2.4,1.7],{r:.4}).ring('metal',GR,3,1,.62,.2).poly('poly*',0x3a3f33,2.6,[-1.9,.4,1.9,.4,1.6,-5,1.9,-11,-1.9,-11,-1.6,-5],{r:.7,b:.8}).rows('poly',D,-1.7,1.7,-10,-.6,11,2.64,{fill:.35}).poly('metal*',GR,2.3,[-2,-10.9,2,-10.9,1.8,-12.8,-1.8,-12.8],{r:.4,b:.4})},
 karambit(r){r.poly('steel*',0xaeb3b6,.46,[-1.6,1,1.5,1,3,4,3.8,7.4,6.4,10.6,10.2,12.2,5.6,12.4,1.6,10.6,-.6,7.6,-1.6,4],{r:.35,b:.18}).poly('metal',D,.5,[-.2,3.4,1,3.2,2,6.4,1.2,7],{r:.3,b:.02}).poly('poly*',0x23262a,2,[-1.7,1.2,1.5,1.2,1.7,-2,2.4,-5,2.2,-8,.2,-8.6,-1.2,-5.4,-1.8,-2],{r:.7,b:.6}).screw(0,-1,2.05).screw(.8,-5.6,2.05);const g=2.1;r.poly('metal*',GR,1,[-.8,-7.6,1.2-g*1.1,-9.4,1.2-g,-11.6,1.2,-12.8,1.2+g,-11.6,1.2+g*1.1,-9.4,2.6,-7.6],{r:1,b:.25,hr:1,holes:[[0,-9,-.4,-10.8,1.2,-11.8,2.8,-10.8,2.4,-9]]})},
 // Held by one handle. The blade swings on it, and the other handle swings on the blade.
 butterfly(r){
  const handle=s=>{r.poly('metal*',0x7f8488,1.5,[s*.12,1.4,s*2,1.2,s*2.1,-10.8,s*1.2,-11.6,s*.12,-11.4],{r:.3,b:.3});for(let i=0;i<5;i++)r.pin('metal',0x060607,s*1.1,-.8-i*2.2,.62,1.54);r.screw(s*1.1,.6,1.6,0,.42)}
  handle(1);r.limb('metal',GR,[1.3,-11.8,0],[2.3,-12.2,0],.26).on('swing');handle(-1)
  r.on('blade').poly('steel*',0xb7bcbf,.42,[-1.4,1.2,1.4,1.2,1.7,3,1.6,12,-.2,17.2,-1.3,14.6],{r:.2,b:.16}).rect('metal',D,-.9,-.3,4,11,.46,{r:.25}).on('body')
 }
}
// Gloves lying side by side for the menus, or a single empty one to hold up.
function mitts(model){
 const kind=Rig.low?'low':'glove',lie=(u,v,x)=>({...frame([1,0,0],[0,1,0]),at:[u-6.1,v,x],q:relaxed(.8)}),parts=model?{body:hand(lie(0,0,0),1,kind)}:{body:hand(lie(6,2.5,2.4),-1,kind),other:hand(lie(-6,-2.5,2.4),1,kind)}
 return {build:()=>({parts,meta:{grip:[0,0],kind:'empty',model},box:[-12,12,-6,6],sheet:{front:12.24,span:24.48,top:6.12}})}
}
const cache={},WIDE=1.13
// model is a knife shape for skins that change it. low is the light version, sharing the full one's skin sheet.
export function weapon(id,model='',low=false){
 const key=id+model+(low?'~':'')
 if(cache[key])return cache[key]
 const box=low&&weapon(id,model).box,slim=['hands','knife','charge','pliers'].includes(id)||GUNS[id].nade
 let r
 Rig.low=low;Rig.wide=slim?1:WIDE;Rig.lift=slim?0:1.9
 try{
  if(id==='hands')r=mitts(model)
  else if(id==='knife'){r=new Rig();knives[model||'classic'](r);r.meta={grip:[0,-5,0],kind:'knife',model:model||'classic'}}
  else{
   r=builders[id]();const {rack,port}=r.meta
   if(!slim)for(const p of [rack?.at,port])if(p)p[2]*=WIDE
  }
 }finally{Rig.low=false;Rig.wide=1;Rig.lift=0}
 if(box)r.box=box
 return cache[key]=r.build()
}
