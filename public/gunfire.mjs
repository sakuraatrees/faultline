// Every gun's own sound, made here from what a real shot is: the pressure blast, the crack of the bullet,
// the ring of the barrel and body, the action working, and the echo coming back off the walls.
import {GUNS} from './weapons.mjs'
export const RATE=44100
const TAU=Math.PI*2
// len: seconds. blast: [milliseconds, amount], longer is deeper. boom: [from Hz, to Hz, seconds, amount].
// body: [Hz, sharpness, amount] tones the noise. fade: how fast the body dies, quick part then slow part.
// crack: [Hz, amount, seconds]. tail: [amount, seconds, Hz]. drive: grit. vol: loudness.
// act: [seconds, amount, Hz, seconds of ring] for each part of the action you hear. hush: silenced.
const SOUND={
 // Pistols
 glock:{len:.62,blast:[1.1,1],boom:[190,88,.05,.5],body:[[640,1.1,1],[1750,1.4,.8],[3600,1.2,.4]],fade:[.016,.06],crack:[4200,.62,.007],tail:[.17,.13,2100],drive:2.1,vol:.66,act:[[.031,.16,2900,.014],[.058,.2,2150,.018]]},
 usp:{len:.42,hush:true,blast:[.8,.3],boom:[150,95,.035,.35],body:[[420,.8,.8],[1150,.9,.7],[2700,1,.3]],fade:[.021,.05],crack:[5200,.14,.012],tail:[.05,.08,1300],drive:1.1,vol:.3,act:[[.022,.36,3300,.02],[.05,.42,2450,.026]]},
 p2000:{len:.6,blast:[1.3,1],boom:[170,80,.055,.6],body:[[520,1.2,1],[1400,1.2,.75],[3000,1.2,.3]],fade:[.018,.065],crack:[3700,.5,.008],tail:[.17,.13,1800],drive:2,vol:.67,act:[[.035,.15,2500,.016],[.063,.17,1900,.02]]},
 elite:{len:.7,blast:[1.2,1],boom:[205,96,.05,.5],body:[[760,1.5,1],[1950,2,.85],[4100,1.4,.35]],fade:[.017,.075],crack:[4000,.55,.008],tail:[.2,.16,2300],drive:2.2,vol:.68,act:[[.028,.24,3500,.05],[.055,.2,2700,.045]]},
 p250:{len:.6,blast:[1,1.1],boom:[215,92,.045,.55],body:[[830,1.2,1],[2300,1.3,.95],[4700,1.2,.5]],fade:[.014,.055],crack:[4800,.85,.007],tail:[.18,.12,2500],drive:2.6,vol:.72,act:[[.03,.13,2700,.013],[.055,.15,2050,.016]]},
 tec9:{len:.58,blast:[.9,.95],boom:[180,100,.04,.4],body:[[980,2,1.1],[2100,2.4,1],[3300,1.6,.5]],fade:[.019,.05],crack:[3500,.55,.01],tail:[.15,.11,2600],drive:3.4,vol:.7,act:[[.026,.3,1650,.03],[.052,.32,1250,.035]]},
 fiveseven:{len:.54,blast:[.75,.9],boom:[240,120,.035,.35],body:[[1050,1.2,.9],[2800,1.4,1],[5400,1.3,.6]],fade:[.012,.045],crack:[5800,.95,.008],tail:[.15,.1,3100],drive:2,vol:.64,act:[[.027,.14,3700,.011],[.049,.16,3000,.014]]},
 cz75:{len:.5,blast:[1,1],boom:[200,104,.04,.45],body:[[690,1.6,1],[1600,1.8,1],[3900,1.3,.35]],fade:[.013,.042],crack:[4400,.6,.006],tail:[.12,.1,2000],drive:2.8,vol:.68,act:[[.027,.26,2350,.024],[.053,.22,1750,.02]]},
 deagle:{len:1.15,blast:[2.9,1.35],boom:[128,46,.12,1.25],body:[[330,1,1.1],[920,1.1,.95],[2500,1.1,.5]],fade:[.03,.12],crack:[3300,.9,.012],tail:[.34,.3,1500],drive:3.4,vol:1,act:[[.052,.2,1700,.034],[.1,.24,1250,.04]]},
 r8:{len:1.2,blast:[2.5,1.45],boom:[142,55,.1,1.05],body:[[450,1.4,1.1],[1300,1.8,1],[3400,1.5,.65]],fade:[.024,.13],crack:[4100,1.1,.01],tail:[.38,.34,1900],drive:3,vol:1,act:[[.012,.16,3900,.09]]},
 // Submachine guns
 mac10:{len:.42,blast:[1.7,1],boom:[142,72,.05,.85],body:[[370,1.2,1.1],[1050,1.7,.9],[2300,1.4,.35]],fade:[.017,.038],crack:[3000,.35,.007],tail:[.1,.09,1300],drive:2.9,vol:.62,act:[[.021,.34,1350,.022],[.046,.36,960,.026]]},
 mp9:{len:.4,blast:[.85,.95],boom:[205,110,.035,.4],body:[[880,1.3,1],[2250,1.6,.9],[4400,1.3,.4]],fade:[.012,.034],crack:[4700,.55,.005],tail:[.1,.08,2400],drive:2.1,vol:.58,act:[[.022,.2,3100,.012],[.044,.2,2400,.014]]},
 mp7:{len:.42,blast:[.7,.85],boom:[225,125,.03,.3],body:[[1200,1.5,.9],[3100,1.6,1],[6000,1.4,.5]],fade:[.01,.036],crack:[6200,.72,.007],tail:[.1,.08,3200],drive:1.8,vol:.56,act:[[.024,.2,4100,.011],[.05,.2,3300,.013]]},
 mp5sd:{len:.36,hush:true,blast:[.6,.2],boom:[165,110,.028,.28],body:[[560,.9,.8],[1500,1,.55],[3400,1,.2]],fade:[.017,.034],crack:[4600,.08,.01],tail:[.035,.06,1200],drive:1,vol:.27,act:[[.019,.44,2050,.018],[.047,.5,1550,.022]]},
 ump45:{len:.5,blast:[2.1,1.05],boom:[118,58,.065,1.05],body:[[290,1.1,1.1],[790,1.3,.95],[1900,1.2,.35]],fade:[.021,.048],crack:[2700,.32,.008],tail:[.13,.11,1000],drive:2.3,vol:.66,act:[[.029,.22,1500,.02],[.062,.26,1120,.024]]},
 p90:{len:.4,blast:[.8,.95],boom:[235,130,.03,.35],body:[[730,1.7,1],[1850,2,1.05],[4900,1.4,.5]],fade:[.0105,.036],crack:[5400,.7,.006],tail:[.11,.08,2700],drive:2.5,vol:.6,act:[[.02,.17,2600,.009],[.041,.16,2050,.01]]},
 bizon:{len:.44,blast:[1.1,.95],boom:[172,90,.04,.5],body:[[590,1.8,1],[1300,2.2,1],[2900,1.5,.45]],fade:[.014,.04],crack:[3700,.4,.006],tail:[.11,.09,1700],drive:2.6,vol:.6,act:[[.024,.36,1850,.034],[.052,.34,1450,.038]]},
 // Shotguns
 nova:{len:1.25,blast:[3.6,1.4],boom:[108,42,.14,1.35],body:[[240,.9,1.15],[680,.9,1],[1900,.8,.55]],fade:[.04,.13],crack:[2500,.65,.02],tail:[.36,.32,1200],drive:3.2,vol:1,act:[]},
 xm1014:{len:1.05,blast:[3.1,1.3],boom:[118,48,.11,1.2],body:[[290,1,1.1],[840,1,1],[2200,.9,.5]],fade:[.034,.1],crack:[2900,.6,.016],tail:[.28,.25,1400],drive:3,vol:.95,act:[[.05,.28,1500,.03],[.105,.32,1050,.036]]},
 sawedoff:{len:1.4,blast:[4.4,1.5],boom:[92,34,.18,1.5],body:[[190,.8,1.2],[520,.8,1.05],[1500,.7,.7]],fade:[.055,.16],crack:[2100,.8,.03],tail:[.44,.38,1050],drive:4.4,vol:1.05,act:[]},
 mag7:{len:1,blast:[2.8,1.4],boom:[126,54,.1,1.15],body:[[370,1.5,1.15],[1080,1.7,1.05],[2600,1.2,.6]],fade:[.028,.09],crack:[3200,.75,.014],tail:[.3,.24,1700],drive:3.6,vol:1,act:[[.02,.14,900,.06]]},
 // Machine guns
 m249:{len:.7,blast:[1.9,1.2],boom:[132,60,.06,.95],body:[[410,1.1,1.1],[1150,1.2,1],[3000,1.1,.55]],fade:[.02,.06],crack:[3900,.75,.01],tail:[.22,.19,1700],drive:3,vol:.84,act:[[.022,.3,1200,.03],[.041,.2,3600,.02],[.063,.28,880,.03]]},
 negev:{len:.6,blast:[1.5,1.2],boom:[150,70,.05,.8],body:[[560,1.4,1.1],[1550,1.7,1.1],[3700,1.3,.65]],fade:[.016,.05],crack:[4500,.9,.008],tail:[.2,.16,2100],drive:3.8,vol:.84,act:[[.019,.34,1650,.024],[.036,.24,4300,.016],[.056,.3,1300,.026]]},
 // Rifles
 galil:{len:.85,blast:[1.6,1.15],boom:[150,66,.06,.8],body:[[480,1.4,1.1],[1250,1.9,1.1],[3200,1.5,.55]],fade:[.02,.07],crack:[4100,.85,.01],tail:[.25,.22,1900],drive:3.1,vol:.84,act:[[.036,.26,2250,.032],[.071,.24,1700,.036]]},
 famas:{len:.75,blast:[1.2,1.1],boom:[178,82,.05,.6],body:[[720,1.3,1],[2050,1.6,1.1],[4600,1.4,.7]],fade:[.015,.058],crack:[5300,1.1,.009],tail:[.23,.19,2600],drive:2.5,vol:.82,act:[[.028,.18,2800,.015],[.056,.18,2200,.018]]},
 ak47:{len:1,blast:[2.3,1.3],boom:[122,50,.085,1.15],body:[[340,1.2,1.2],[860,1.4,1.15],[2350,1.2,.6]],fade:[.026,.085],crack:[3500,.95,.012],tail:[.32,.28,1500],drive:3.7,vol:.93,act:[[.042,.28,1420,.036],[.083,.3,1020,.042]]},
 m4a4:{len:.85,blast:[1.4,1.15],boom:[160,72,.055,.7],body:[[590,1.1,1],[1650,1.2,1],[4000,1.2,.7]],fade:[.018,.066],crack:[4900,1.1,.011],tail:[.26,.23,2300],drive:2.6,vol:.85,act:[[.034,.16,2600,.02],[.066,.2,1950,.06]]},
 m4a1s:{len:.5,hush:true,blast:[1.1,.45],boom:[140,78,.045,.5],body:[[360,.8,.95],[980,.9,.75],[2300,.9,.35]],fade:[.026,.06],crack:[5600,.26,.018],tail:[.08,.11,1500],drive:1.4,vol:.4,act:[[.032,.32,2500,.02],[.064,.36,1880,.05]]},
 sg553:{len:.88,blast:[1.7,1.2],boom:[145,62,.065,.85],body:[[430,1.7,1.1],[1420,1.5,1.05],[3500,1.3,.6]],fade:[.019,.074],crack:[4400,1,.01],tail:[.29,.24,1800],drive:2.8,vol:.87,act:[[.04,.2,1950,.024],[.076,.2,1480,.026]]},
 aug:{len:.8,blast:[1.5,1.1],boom:[156,74,.055,.75],body:[[510,2.2,1.15],[1850,1.4,.9],[3800,1.3,.55]],fade:[.017,.062],crack:[4700,.9,.009],tail:[.24,.2,2100],drive:2.3,vol:.83,act:[[.031,.16,1750,.013],[.062,.18,1330,.015]]},
 // Sniper rifles
 ssg08:{len:1.35,blast:[2.2,1.25],boom:[138,56,.09,.95],body:[[500,1,1],[1500,1.1,.95],[4300,1.1,.8]],fade:[.022,.12],crack:[5000,1.5,.014],tail:[.4,.42,2400],drive:2.5,vol:.96,act:[]},
 awp:{len:1.9,blast:[4.8,1.6],boom:[86,31,.22,1.6],body:[[210,.9,1.2],[620,1,1.1],[2000,.9,.75]],fade:[.045,.2],crack:[3600,1.5,.022],tail:[.52,.6,1450],drive:4,vol:1.12,act:[]},
 g3sg1:{len:1.15,blast:[2.6,1.35],boom:[112,46,.1,1.2],body:[[310,1.5,1.15],[1000,1.7,1.1],[2700,1.3,.65]],fade:[.027,.1],crack:[3800,1.15,.013],tail:[.36,.34,1600],drive:3.4,vol:.96,act:[[.05,.3,1600,.044],[.1,.28,1180,.046]]},
 scar20:{len:1.1,blast:[2.4,1.3],boom:[124,52,.09,1.05],body:[[390,1,1.05],[1220,1.1,1],[3300,1.2,.7]],fade:[.024,.092],crack:[4300,1.2,.012],tail:[.34,.32,1950],drive:2.7,vol:.94,act:[[.043,.18,2200,.018],[.086,.2,1620,.022]]},
 zeus:{len:.75,zap:true,vol:.62}
}
export const shots=Object.keys(SOUND)
function noise(seed){let s=seed*2654435761>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/2147483648-1}}
// A standard two-pole filter, run over a whole buffer.
function filter(a,type,f,q=.7){
 const w=TAU*Math.min(f,RATE*.45)/RATE,c=Math.cos(w),k=Math.sin(w)/(2*q),n=1+k
 const [b0,b1,b2]=type==='low'?[(1-c)/2,1-c,(1-c)/2]:type==='high'?[(1+c)/2,-1-c,(1+c)/2]:[k,0,-k],out=new Float32Array(a.length);let x1=0,x2=0,y1=0,y2=0
 for(let i=0;i<a.length;i++){const x=a[i],y=(b0*x+b1*x1+b2*x2+2*c*y1-(1-k)*y2)/n;x2=x1;x1=x;y2=y1;y1=y;out[i]=y}
 return out
}
const fill=(n,f)=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i/RATE,i);return a}
const mixIn=(out,a,k,at=0)=>{for(let i=0,j=at*RATE|0;i<a.length&&j<out.length;i++,j++)out[j]+=a[i]*k}
// One metal part striking another: a tick, then a few tones that don't line up, as steel rings.
function clack(hz,ring,rnd,weight=1){
 const n=Math.ceil((ring*5+.012)*RATE),tones=[1,1.52,2.31,3.17].map((m,i)=>[TAU*hz*m*(1+rnd()*.025),1/(1+i*.8),ring/(1+i*.55),rnd()*3])
 const tick=filter(fill(n,t=>rnd()*Math.exp(-t/.0016)),'band',hz*1.5,.8),thud=filter(fill(n,t=>rnd()*Math.exp(-t/.007)),'low',hz*.45)
 return fill(n,(t,i)=>{let v=tick[i]*2.4+thud[i]*1.6*weight;for(const [w,a,d,p] of tones)v+=Math.sin(w*t+p)*a*.3*Math.exp(-t/d);return v*Math.min(1,t*4000)})
}
// Brings the loudest 50 ms to one level, as ears weigh it, so vol alone decides how loud a sound is, then rounds off the peaks.
function level(sides,vol){
 const ear=filter(sides[0],'high',240,.6),w=Math.min(ear.length,RATE*.05|0);let sum=0,most=1e-9
 for(let i=0;i<ear.length;i++){sum+=ear[i]**2;if(i>=w)sum-=ear[i-w]**2;most=Math.max(most,sum)}
 const k=.22*vol/Math.sqrt(most/w)
 for(const a of sides)for(let i=0;i<a.length;i++){const v=a[i]*k,m=Math.abs(v);a[i]=(m>.7?Math.sign(v)*(.7+.28*Math.tanh((m-.7)/.28)):v)*Math.min(1,(a.length-i)/400)}
 return sides
}
function zap(s,rnd){
 const n=s.len*RATE|0,out=[0,1].map(()=>new Float32Array(n))
 for(let t=0,i=0;t<.5;i++){const c=clack(2600+rnd()*1500,.0016,rnd,.3),k=(i?.45+.3*rnd():1.3)*Math.exp(-t*3);mixIn(out[0],c,k*(1+rnd()*.4),t);mixIn(out[1],c,k*(1+rnd()*.4),t);t+=.009+.006*Math.abs(rnd())+t*.02}
 const hiss=filter(fill(n,t=>rnd()*Math.exp(-t/.13)*(.55+.45*Math.sign(Math.sin(TAU*92*t)))),'high',3200),hum=fill(n,t=>Math.tanh(4*Math.sin(TAU*92*t))*Math.exp(-t/.1)),pop=fill(n,t=>(1-t/.0012)*Math.exp(-t/.0012))
 for(const a of out){mixIn(a,hiss,.6);mixIn(a,filter(hum,'low',900),.16);mixIn(a,pop,1.1)}
 return level(out,s.vol)
}
// The sound of one shot, left and right. take varies the noise, so a burst doesn't sound copied.
export function shot(id,take=0){
 const s=SOUND[id],rnd=noise(shots.indexOf(id)*31+take*7+3);if(s.zap)return zap(s,rnd)
 const n=s.len*RATE|0,[ms,push]=s.blast,T=ms/1000,[from,to,fall,low]=s.boom,[quick,slow]=s.fade,[hz,snap,bite]=s.crack
 let dry=new Float32Array(n),turn=0
 // Pressure jumps, then drops below normal before it settles. Silencers round the jump off.
 const rise=s.hush?.0009:.00004;mixIn(dry,fill(n,t=>(1-t/T)*Math.exp(-t/T)*Math.min(1,t/rise)),push*.9)
 const hiss=fill(n,t=>rnd()*(Math.exp(-t/quick)+.22*Math.exp(-t/slow))*Math.min(1,t/(s.hush?.0022:.0003)))
 for(const [f,q,a] of s.body)mixIn(dry,filter(hiss,'band',f,q),a*3.1)
 mixIn(dry,filter(hiss,'band',s.body[0][0]*.5,.8),2.4)
 mixIn(dry,filter(fill(n,t=>rnd()*Math.exp(-t/bite)),'high',hz),snap*1.2)
 mixIn(dry,fill(n,t=>{turn+=TAU*(to+(from-to)*Math.exp(-t/(fall*.4)))/RATE;return Math.sin(turn)*Math.exp(-t/fall)*Math.min(1,t/.0012)}),low*.34)
 for(let i=0;i<n;i++)dry[i]=Math.tanh(dry[i]*s.drive*.6)
 // Rumble too low to hear only eats loudness. The first crack goes back on top, so it still snaps.
 dry=filter(dry,'high',58)
 if(!s.hush){mixIn(dry,fill(n,t=>(1-t/(T*.4))*Math.exp(-t/(T*.4))),.55);mixIn(dry,filter(fill(n,t=>rnd()*Math.exp(-t/(bite*.5))),'high',hz*.7),snap*.75)}
 if(s.hush)dry=filter(dry,'low',5200,.6)
 for(const [at,a,f,ring] of s.act)mixIn(dry,clack(f,ring,rnd),a*.8,at*(1+rnd()*.03))
 // Echo: a few clear bounces, then a wash that loses its highs first.
 const [wet,time,tone]=s.tail,dull=filter(dry,'low',tone*1.3)
 return level([0,1].map(side=>{
  const out=Float32Array.from(dry),far=fill(n,t=>rnd()*Math.exp(-t/time)*Math.min(1,t/.012)),near=fill(n,t=>rnd()*Math.exp(-t/(time*.45))*Math.min(1,t/.006))
  for(let i=0;i<5;i++)mixIn(out,dull,wet*[.62,.5,.4,.27,.18][i],[.013,.023,.039,.061,.094][i]*(1+side*.17+rnd()*.06)*(.7+time*1.6))
  mixIn(out,filter(far,'low',tone*.6),wet*2.1);mixIn(out,filter(near,'band',tone,.6),wet*1.1);return out
 }),s.vol)
}
// Handling: a magazine coming out and going in, the bolt pulled back and let go, a shell pushed in.
export const MOVES=['out','in','back','home','shell']
export function handle(id,move){
 const s=SOUND[id],g=GUNS[id],i=MOVES.indexOf(move),rnd=noise(shots.indexOf(id)*17+i*5+901),heft=g.slot===2?.8:g.type==='Machine gun'||g.type==='Sniper rifle'?1.45:g.type==='Submachine gun'?1:1.2
 // Each gun's parts are tuned from its own action, or from its body when nothing cycles by itself.
 const hz=(s.act?.[0]?.[2]||s.body?.[1][0]*1.7||2600)/(move==='in'||move==='shell'?1.7:1.15),n=.26*RATE|0,a=new Float32Array(n)
 const scrape=(at,len,f,k)=>mixIn(a,filter(fill(len*RATE|0,t=>rnd()*Math.sin(Math.PI*t/len)**1.5),'band',f,1.1),k,at)
 if(move==='out'){mixIn(a,clack(hz*1.4,.006,rnd,.4),.5);scrape(.012,.11,hz*.9,.5);mixIn(a,clack(hz*.8,.012,rnd),.4,.085)}
 if(move==='in'){scrape(0,.05,hz*.8,.35);mixIn(a,clack(hz*.7,.012*heft,rnd,1.7),1,.04);mixIn(a,clack(hz*1.7,.012,rnd,.5),.55,.062)}
 if(move==='back'){scrape(0,.075,hz*1.2,.5);mixIn(a,clack(hz,.016*heft,rnd),.9,.062)}
 if(move==='home'){scrape(0,.022,hz*1.1,.4);mixIn(a,clack(hz*.85,.02*heft,rnd,1.5),1.1,.017);mixIn(a,clack(hz*1.45,.015,rnd,.5),.4,.03)}
 if(move==='shell'){mixIn(a,clack(hz*1.1,.007,rnd,.6),.6);scrape(.01,.07,hz*.7,.4);mixIn(a,clack(hz*.75,.013,rnd,1.4),.9,.075)}
 return level([a,Float32Array.from(a)],.45)
}
export const make=(id,part)=>MOVES.includes(part)?handle(id,part):shot(id,+part)
// Run as a worker, this makes every sound away from the game, the common guns first.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=()=>{
 for(const part of ['0',...MOVES,'1'])for(const id of shots){const sides=make(id,part);self.postMessage({name:id+':'+part,sides},sides.map(a=>a.buffer))}
 self.close()
}
