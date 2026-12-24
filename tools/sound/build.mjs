// Mixes every game sound from recordings and a little synthesis. See README.md here for how to run it.
import fs from 'node:fs'
import {RATE,SOUND,shots,shot as synth,handle,noise,filter,fill,mixIn,clack,level} from './synth.mjs'
import {wav,pcm,resample,cut,peak,onsets,envelope,loudness,tone} from './dsp.mjs'
import {GUNS} from '../../public/weapons.mjs'
const SRC=process.argv[2].replace(/\\/g,'/').replace(/\/?$/,'/'),OUT=SRC+'mix/',only=process.argv[3]
const TAU=Math.PI*2,cache=new Map(),kept=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)}
// ---- Guns. Two microphones per gun: close to the shooter, and further off with more of the echo.
const LIB=SRC+'x/guns/Prepared SFX Library/'
const FILE={ak:['AK-47/C_28P','AK-47/C_31P'],ar:['AR-15/D_32P','AR-15/D_24P'],sks:['SKS/U_14P','SKS/U_19P'],bo:['Savage 10 .300 Blackout/T_27P','Savage 10 .300 Blackout/T_17P'],m1917:['1917/B_24P','1917/B_16P'],ari:['Arisaka/E_25P','Arisaka/E_18P'],mosin:['Mosin Nagant/M_21P','Mosin Nagant/M_26P'],tikka:['Tikka/W_29P','Tikka/W_24P'],marlin:['Marlin 336/I_22P','Marlin 336/I_17P'],win:['Model 1894/L_23P','Model 1894/L_17P'],
 colt:['1911/A_42P','1911/A_34P'],ppq:['Walther PPQ/X_39P','Walther PPQ/X_31P'],bersa:['Bersa/F_47P','Bersa/F_41P'],sw:['Smith & Wesson 642/V_27P','Smith & Wesson 642/V_22P'],mk3:['Ruger Mark III/R_35P','Ruger Mark III/R_30P'],six:['Ruger Single Six/S_14P','Ruger Single Six/S_11P'],
 m45:['Carl Gustav M45/G_31P','Carl Gustav M45/G_20P'],ppsh:['PPSh/P_30P','PPSh/P_16P'],nova:['Nova/O_21P','Nova/O_17P'],mossberg:['Mossberg/N_30P','Mossberg/N_26P'],m12:['Model 12/K_22P','Model 12/K_17P'],cd:['CD/H_21P','CD/H_16P']}
const read=(id,far)=>kept(id+far,()=>{const w=wav(LIB+FILE[id][far]+'.wav'),data=w.data.map(a=>resample(filterAt(a,w.sr),w.sr/RATE));const all=onsets(data[0],.25,.03),last=all.filter((t,i)=>!(all[i+1]-t<.6));return {data,at:last.length?last:all}})
// Lifts the echo towards the crack, as a recorder's limiter would, so a shot has a body and not only a snap.
function lift(a,k){const m=peak(a)||1;let e=0;for(let i=0;i<a.length;i++){const v=Math.abs(a[i])/m;e=v>e?v:e*Math.exp(-1/(RATE*.05));a[i]*=Math.min(5,Math.max(e,.02)**-k)}return a}
// A gentle low-pass before halving the rate, so nothing folds back.
function filterAt(a,sr){const o=new Float32Array(a.length);let x=0,y=0;const k=1-Math.exp(-TAU*21000/sr);for(let i=0;i<a.length;i++){x+=(a[i]-x)*k;y+=(x-y)*k;o[i]=y}return o}
// One recorded shot, pitched, both sides lined up on the crack.
function take(id,far,n,rate,len){
 return kept([id,far,n,rate,len].join(),()=>{const s=read(id,far),t=s.at[n%s.at.length];let shift=0
  if(!far){const a=cut(s.data[0],t,.03),b=cut(s.data[1],t-.004,.04);let best=0;for(let k=0;k<384;k++){let c=0;for(let i=0;i<900;i++)c+=a[i]*b[i+k];if(Math.abs(c)>best){best=Math.abs(c);shift=(k-192)/RATE}}}
  const sides=s.data.map((a,c)=>resample(cut(a,Math.max(0,t+(c?shift:0)-.0012),len*rate+.05),rate)),m=Math.max(...sides.map(peak))||1;for(const a of sides)for(let i=0;i<a.length;i++)a[i]/=m;return sides})
}
// near and far: [recording, pitch, amount] layers. thump: [from Hz, to Hz, seconds, amount]. eq: [Hz, sharpness, amount] added on top.
// len, hold, fall: length, then when and how fast it fades. drive: grit. act: amount of the action working.
const R=(near,far,o)=>({near,far,len:1,hold:.16,fall:.2,drive:1.6,act:.5,eq:[],...o})
const GUN={
 glock:R([['ppq',1.06,1]],['ppq',1.04],{len:.8,hold:.1,fall:.12,thump:[170,82,.045,.35],eq:[[2600,1,.35]]}),
 p2000:R([['ppq',.93,.8],['bersa',.96,.5]],['bersa',.92],{len:.8,hold:.1,fall:.13,thump:[155,72,.05,.45],eq:[[900,1,.35]]}),
 elite:R([['bersa',1.06,1],['ppq',1.12,.35]],['bersa',1.05],{len:.85,hold:.11,fall:.14,thump:[185,90,.045,.3],eq:[[1900,1.4,.5]],act:.8}),
 p250:R([['sw',1.12,.9],['ppq',1.2,.5]],['sw',1.08],{len:.85,hold:.1,fall:.13,thump:[200,84,.045,.45],eq:[[3600,1,.5]],drive:2}),
 tec9:R([['m45',1.1,1],['bersa',.86,.45]],['m45',1.08],{len:.7,hold:.08,fall:.1,thump:[165,92,.04,.35],eq:[[1200,1.8,.7]],drive:2.4,act:.9}),
 fiveseven:R([['mk3',.74,.7],['ppsh',1.24,.7]],['mk3',.72],{len:.75,hold:.08,fall:.11,thump:[215,112,.035,.25],eq:[[4400,1,.6]]}),
 cz75:R([['bersa',.9,1],['m45',1.22,.4]],['bersa',.88],{len:.7,hold:.08,fall:.1,thump:[185,96,.04,.4],eq:[[1500,1.6,.45]],drive:2.1,act:.75}),
 deagle:R([['colt',.78,1],['sw',.8,.7],['marlin',1.1,.35]],['colt',.76],{len:1.5,hold:.2,fall:.27,thump:[130,44,.11,1],eq:[[420,.9,.4]],drive:2.4,act:.6}),
 r8:R([['sw',.84,1],['win',1.12,.5]],['sw',.82],{len:1.5,hold:.2,fall:.28,thump:[145,52,.1,.8],eq:[[1300,1.3,.45]],drive:2.2,act:.35}),
 mac10:R([['colt',1.12,.9],['m45',.94,.5]],['colt',1.08],{len:.65,hold:.07,fall:.09,thump:[140,68,.05,.75],eq:[[700,1.2,.5]],drive:2.2,act:.9}),
 mp9:R([['ppq',1.2,.8],['m45',1.26,.5]],['ppq',1.16],{len:.62,hold:.07,fall:.085,thump:[195,104,.035,.35],eq:[[3000,1.2,.5]],act:.6}),
 mp7:R([['ppsh',1.32,.9],['mk3',.86,.4]],['ppsh',1.28],{len:.6,hold:.06,fall:.085,thump:[220,122,.03,.25],eq:[[4800,1.1,.7]],act:.55}),
 ump45:R([['colt',.96,1]],['colt',.95],{len:.75,hold:.09,fall:.11,thump:[118,56,.06,.95],eq:[[340,1,.4]],act:.7}),
 p90:R([['ppsh',1.16,.8],['ar',1.3,.4]],['ppsh',1.14],{len:.6,hold:.065,fall:.085,thump:[225,126,.03,.3],eq:[[2000,1.6,.5]],drive:1.9,act:.5}),
 bizon:R([['ppsh',.94,1],['m45',1.02,.35]],['ppsh',.93],{len:.65,hold:.075,fall:.095,thump:[165,86,.04,.5],eq:[[1050,1.9,.6]],drive:2,act:.95}),
 nova:R([['nova',.96,1]],['nova',.95],{len:1.7,hold:.25,fall:.32,thump:[105,40,.13,1.1],eq:[[260,.9,.4]],drive:2.2,act:0}),
 xm1014:R([['mossberg',1.02,1]],['mossberg',1],{len:1.4,hold:.2,fall:.25,thump:[116,46,.11,1],eq:[[850,1,.35]],drive:2.1,act:.8}),
 sawedoff:R([['m12',.86,1],['cd',.8,.6]],['m12',.84],{len:1.9,hold:.3,fall:.38,thump:[90,33,.17,1.35],eq:[[180,.8,.5]],drive:3,act:0}),
 mag7:R([['cd',1.1,1],['nova',1.22,.35]],['cd',1.08],{len:1.4,hold:.18,fall:.24,thump:[126,52,.1,.95],eq:[[1500,1.3,.5]],drive:2.5,act:.3}),
 m249:R([['ar',.82,1],['bo',.8,.5]],['ar',.82],{len:1,hold:.11,fall:.16,thump:[118,50,.075,1.15],eq:[[300,1.1,.6]],drive:2.1,act:1}),
 negev:R([['ar',1.06,.8],['ak',1.12,.6]],['ak',1.1],{len:.9,hold:.09,fall:.13,thump:[148,68,.05,.75],eq:[[1550,1.6,.5]],drive:2.6,act:1.05}),
 galil:R([['ak',1.1,.9],['ar',.96,.5]],['ak',1.08],{len:1.1,hold:.15,fall:.18,thump:[150,64,.06,.75],eq:[[1250,1.7,.5]],drive:2,act:.7}),
 famas:R([['ar',1.12,1],['tikka',1.3,.25]],['ar',1.1],{len:1,hold:.13,fall:.16,thump:[178,80,.05,.55],eq:[[2200,1.4,.55]],act:.5}),
 ak47:R([['ak',.97,1]],['ak',.97],{len:1.3,hold:.18,fall:.22,thump:[120,48,.085,1.05],eq:[[360,1,.35]],drive:2.1,act:.75}),
 m4a4:R([['ar',1,1]],['ar',1],{len:1.15,hold:.16,fall:.19,thump:[158,70,.055,.65],eq:[[3800,1,.3]],act:.5}),
 sg553:R([['sks',1.04,.7],['ar',.94,.7]],['sks',1.03],{len:1.15,hold:.15,fall:.19,thump:[143,60,.065,.8],eq:[[640,1.5,.45]],drive:1.8,act:.55}),
 aug:R([['sks',1.2,.8],['bo',1.14,.5]],['bo',1.1],{len:1.1,hold:.14,fall:.18,thump:[162,76,.05,.55],eq:[[820,2.2,.8]],act:.4}),
 ssg08:R([['tikka',1.18,1]],['tikka',1.14],{len:1.6,hold:.17,fall:.27,thump:[152,64,.07,.6],eq:[[3400,1,.6]],act:0}),
 awp:R([['mosin',.82,1],['tikka',.78,.7]],['mosin',.8],{len:2.6,hold:.4,fall:.55,thump:[84,30,.2,1.5],eq:[[210,.9,.6]],drive:2.7,act:0}),
 g3sg1:R([['ari',1,1],['sks',.9,.5]],['ari',.98],{len:1.5,hold:.2,fall:.27,thump:[112,44,.1,1.1],eq:[[900,1.5,.45]],drive:2.2,act:.75}),
 scar20:R([['m1917',.98,1],['ak',.86,.6]],['m1917',.97],{len:1.55,hold:.25,fall:.3,thump:[122,50,.09,.95],eq:[[1900,1.2,.35]],drive:1.9,act:.5}),
 // Silenced: the blast is choked to a soft push of gas, so the action is what you hear.
 usp:R([['mk3',.62,.8]],['mk3',.6],{hush:1900,len:.5,hold:.05,fall:.06,thump:[150,92,.035,.4],act:1.5}),
 mp5sd:R([['mk3',.7,.7]],['mk3',.68],{hush:1500,len:.42,hold:.035,fall:.045,thump:[165,108,.028,.3],act:1.7}),
 m4a1s:R([['bo',1.1,.9]],['bo',1.05],{hush:2600,len:.62,hold:.06,fall:.08,thump:[142,78,.045,.55],act:1.2})
}
const clips={}
const pcms=n=>kept('p'+n,()=>pcm(SRC+'pcm/'+n+'.f32')),bit=(n,at,len,rate=1,c=0)=>{const a=resample(cut(pcms(n)[c]??pcms(n)[0],at,len*rate),rate),m=peak(a)||1;for(let i=0;i<a.length;i++)a[i]/=m;return a}
// Pieces of real handling: [recording, start, length].
const KIT={
 pistol:{out:['handgunreload',.055,.2],in:['handgunreload',.555,.24],back:['handgunreload',.985,.13],home:['handgunreload',1.165,.3]},
 rifle:{out:['assaultriflereload1',.11,.36],in:['assaultriflereload1',1.03,.15],back:['1991',.22,.24],home:['assaultriflereload1',1.18,.32]},
 smg:{out:['gunreload1',.02,.3],in:['gunreload1',.66,.26],back:['1988',.2,.2],home:['gunreload1',1.235,.3]},
 heavy:{out:['assaultriflereload1',.11,.36],in:['1989',.3,.4],back:['Rack',.63,.22],home:['Rack',.86,.26]},
 shell:{out:['First_Shell',.34,.3],in:['First_Shell',.34,.6],back:['Rack',.62,.24],home:['Rack',.86,.26],shell:['Subsequent_Shells',.66,.62]}
}
const family=id=>{const g=GUNS[id];return g.shells||g.type==='Shotgun'?'shell':g.slot===2?'pistol':g.type==='Submachine gun'?'smg':g.type==='Machine gun'||g.type==='Sniper rifle'?'heavy':'rifle'}
function part(id,move){
 const g=GUNS[id],own=handle(id,move)[0],k=KIT[family(id)],[n,at,len]=k[move]||k.in,rate=.9+.2*((shots.indexOf(id)*.618)%1),a=new Float32Array(Math.max(own.length,(len/rate+.03)*RATE|0))
 mixIn(a,bit(n,at,len,rate),1);const m=peak(own)||1;mixIn(a,own,.28/m,.01);if(g.slot===1&&(move==='in'||move==='home'))mixIn(a,filter(bit(n,at,len,rate*.72),'low',900),.55)
 return level([envelope(a,.0015,len*.8,.05)],.45)
}
function gun(id,n){
 const g=GUN[id],s=SOUND[id],N=g.len*RATE|0,out=[new Float32Array(N),new Float32Array(N)],rnd=noise(shots.indexOf(id)*31+n*7+3)
 g.near.forEach(([src,rate,k],j)=>take(src,0,n+j,rate*(1+rnd()*.008),g.len+.1).forEach((a,c)=>mixIn(out[c],a,k)))
 // A little of the far microphone fills out the tail.
 const back=take(g.far[0],1,n,g.far[1],g.len+.1);out.forEach((a,c)=>mixIn(a,filter(back[c],'low',3800),g.hush?0:.32,.004));if(!g.hush)out.forEach(a=>lift(a,.34))
 if(g.hush){const soft=synth(id,n);for(let c=0;c<2;c++){let a=filter(filter(out[c],'low',g.hush,.6),'low',g.hush*1.5,.6);const m=peak(a)||1;a=a.map((v,i)=>v/m*Math.min(1,i/(RATE*.0014)));out[c]=new Float32Array(N);mixIn(out[c],a,.8);mixIn(out[c],soft[c],.75/peak(soft[c]))}}
 let turn=0;const [from,to,fall,low]=g.thump,push=fill(N,t=>{turn+=TAU*(to+(from-to)*Math.exp(-t/(fall*.4)))/RATE;return Math.sin(turn)*Math.exp(-t/fall)*Math.min(1,t/.0015)})
 out.forEach((a,c)=>{
  const raw=Float32Array.from(a);for(const [f,q,k] of g.eq)mixIn(a,filter(raw,'band',f,q),k)
  // Grit thickens the body, while the untouched crack stays on top.
  const m=peak(a)||1;for(let i=0;i<N;i++){const x=a[i]/m;a[i]=.55*Math.tanh(x*g.drive*3)+.6*x}
  mixIn(a,push,low*.5)
  if(g.act)for(const [at,k,f,ring] of s.act)mixIn(a,clack(f,ring,noise(shots.indexOf(id)*9+n*5+c+1)),k*g.act*(g.hush?.6:.42),at*(1+rnd()*.03))
  a.set(envelope(filter(a,'high',45),.0002,g.hold,g.fall))
 })
 return level(out,s.vol)
}
// Heard from across the map: the second microphone, duller, with the echo left in.
function distant(id,n=0){
 const g=GUN[id],len=Math.min(2.8,g.len*1.5+.35),N=len*RATE|0,[src,rate]=g.far,s=take(src,1,n,rate,len),a=new Float32Array(N);mixIn(a,s[0],1);if(g.near[1]&&!g.hush)mixIn(a,take(g.near[1][0],1,0,g.near[1][1],len)[0],.45)
 let turn=0;const [from,to,fall,low]=g.thump;mixIn(a,fill(N,t=>{turn+=TAU*(to+(from-to)*Math.exp(-t/(fall*.5)))/RATE;return Math.sin(turn)*Math.exp(-t/(fall*1.4))*Math.min(1,t/.003)}),low*.3)
 const raw=Float32Array.from(a);for(const [f,q,k] of g.eq)mixIn(a,filter(raw,'band',f,q),k*1.2)
 let o=filter(a,'low',g.hush?1500:5200,.6);const m=peak(o);for(let i=0;i<N;i++)o[i]=Math.tanh(o[i]/m*2.2);return level([envelope(filter(o,'high',50),.0006,g.hold*1.6,g.fall*1.9)],SOUND[id].vol)
}
function zeus(n){const s=synth('zeus',n),N=s[0].length,z=bit('0134',.8,.7);return level(s.map((a,c)=>{const o=Float32Array.from(a);mixIn(o,z,.5);mixIn(o,bit('0952',2.75+c*.18,.5),.45);return envelope(o,.0002,.35,.12)}),SOUND.zeus.vol)}
// ---- Footsteps. The cleanest steps in each recording are picked by themselves.
const TAKES=6
const STEP={road:{from:'1318',low:.5},stone:{from:'0606',low:.45},wood:{from:'0165',low:.55,body:[[190,2.5,.5]]},metal:{from:'0606',low:.35,ring:1},soil:{from:'0854',low:.7},snow:{from:'3363',low:.3},wet:{from:'0690',low:.4,also:['1318',.45]}}
const LAND={road:['1835',.99],stone:['1836',.41],wood:['1842',.62],metal:['1836',.41],soil:['1838',.86],snow:['1840',.92],wet:['1835',.99]}
function best(n,count,len){
 const a=pcms(n)[0],energy=(t,l)=>{let s=0;const i=t*RATE|0,m=l*RATE|0;for(let j=0;j<m;j++)s+=(a[i+j]??0)**2;return s/m}
 const all=onsets(a,.1,.2).filter(t=>t>.1&&t+len<a.length/RATE).map(t=>({t,e:energy(t,.12),q:energy(t,.12)/(energy(t-.08,.06)+energy(t+len-.06,.06)+1e-9)}))
 const mid=all.map(o=>o.e).sort((x,y)=>x-y)[all.length>>1];return all.filter(o=>o.e>mid*.3).sort((x,y)=>y.q-x.q).slice(0,count).map(o=>o.t)
}
const heel=(hz,fall,n)=>fill(n,t=>Math.sin(TAU*hz*t*(1+.7*Math.exp(-t/.01)))*Math.exp(-t/fall)*Math.min(1,t/.002))
function step(kind,i){
 const s=STEP[kind],len=kind==='snow'||kind==='soil'?.34:.3,ts=kept('b'+s.from,()=>best(s.from,TAKES,len)),n=len*RATE|0,a=new Float32Array(n),t=ts[i%ts.length]
 mixIn(a,filter(bit(s.from,t-.004,len),'high',55),1);if(s.also)mixIn(a,bit(s.also[0],kept('b'+s.also[0],()=>best(s.also[0],TAKES,len))[i],len),s.also[1])
 for(const [f,q,k] of s.body||[])mixIn(a,filter(a.slice(),'band',f,q),k)
 mixIn(a,heel(kind==='wood'?98:88,.028,n),s.low*.5)
 if(s.ring){const rnd=noise(i*7+11);mixIn(a,filter(bit(['sfx100v2_metal_hit_01','bfh1_metal_hit_03','1771'][i%3],i%3===2?.06:.03,.25,.62+.05*i),'low',2300),.42,.002);for(const [f,d,v] of [[331,.11,.2],[787,.08,.12],[1376,.05,.07]]){const w=TAU*f*(1+rnd()*.04);mixIn(a,fill(n,x=>Math.sin(w*x)*Math.exp(-x/d)*Math.min(1,x/.0008)),v)}}
 return level([envelope(a,.002,len*.62,.05)],.62)
}
function land(kind){const [n,at]=LAND[kind],len=.45,N=len*RATE|0,a=new Float32Array(N);mixIn(a,bit(n,at-.005,len),1);mixIn(a,step(kind,1)[0],.7,.02);mixIn(a,heel(66,.06,N),.6);return level([envelope(a,.002,.28,.06)],.62)}
// ---- Everything else. Each entry: [seconds, loudness, how to build it].
const air=(n,r,at,len,from,to,q)=>{const o=new Float32Array(n),parts=14;for(let i=0;i<parts;i++){const k=i/(parts-1),m=len/parts*2;mixIn(o,filter(fill(m*RATE|0,t=>r()*Math.sin(Math.PI*t/m)**2),'band',from*(to/from)**k,q),Math.sin(Math.PI*(k*.86+.07)),at+k*(len-m))}return o}
const EFFECT={
 slash:[.32,.42,(a,n,r)=>{mixIn(a,bit('1799',.06,.3,1.05),1);mixIn(a,air(n,r,0,.17,1100,3600,1.3),.5)}],
 stab:[.4,.5,(a,n,r)=>{mixIn(a,bit('1796',.12,.4,.95),1);mixIn(a,air(n,r,.05,.14,300,700,.9),.7)}],
 cut:[.32,.7,(a,n,r)=>{mixIn(a,bit('bfh1_hit_03',0,.3,.8),.9);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.02)),'band',380,.6),3);mixIn(a,air(n,r,.004,.09,2600,1300,1),.6)}],
 scrape:[.6,.6,(a,n,r)=>{mixIn(a,bit('2580',.33,.55),1);mixIn(a,clack(2350,.05,r,.5),.35)}],
 pin:[.34,.4,(a,n,r)=>{mixIn(a,bit('singlebullet1',.11,.18,1.25),.8);mixIn(a,clack(4700,.05,r,.1),.4,.07)}],
 throw:[.36,.42,(a,n,r)=>{mixIn(a,bit('1796',.14,.36,.8),.9);mixIn(a,air(n,r,0,.2,420,1500,.9),.5)}],
 bounce:[.4,.75,(a,n,r)=>{mixIn(a,bit('bfh1_metal_hit_01',.005,.23,.9),1);mixIn(a,clack(1180,.03,r,1.6),.4);mixIn(a,bit('bfh1_metal_hit_01',.005,.2,1.05),.3,.09)}],
 // A real blast up close, then one from far away for the roll.
 boom:[3.2,1.1,(a,n)=>{const g=take('m12',0,0,.52,1.6)[0];mixIn(a,g,.8);mixIn(a,bit('1808',0,.28,.5),.8);mixIn(a,filter(bit('1023',.02,3.1,.8),'low',2600),.9);let w=0;mixIn(a,fill(n,t=>{w+=TAU*(30+75*Math.exp(-t/.05))/RATE;return Math.sin(w)*Math.exp(-t/.2)*Math.min(1,t/.002)}),.9);const m=peak(a);for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]/m*2.6)},2],
 'boom-far':[3.6,.9,(a,n)=>{mixIn(a,filter(bit('1023',.02,3.5,.62),'low',900),1);mixIn(a,filter(take('m12',1,0,.55,2)[0],'low',700),.6)},1.6],
 blast:[5,1.2,(a,n)=>{mixIn(a,take('m12',0,1,.34,2.6)[0],.8);mixIn(a,take('mosin',1,0,.4,3)[0],.6,.01);mixIn(a,filter(bit('1023',.02,4.4,.5),'low',2200),1.1,.02);mixIn(a,bit('bfh1_rock_falling_02',0,1,.7),.12,.7);mixIn(a,bit('bfh1_rock_falling_05',0,1,.7),.1,1.3);let w=0;mixIn(a,fill(n,t=>{w+=TAU*(24+60*Math.exp(-t/.09))/RATE;return Math.sin(w)*Math.exp(-t/.5)*Math.min(1,t/.003)}),1);const m=peak(a);for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]/m*2.8)},3.6],
 flashbang:[1.7,1.1,(a,n)=>{mixIn(a,bit('1137',.035,1.5),1);mixIn(a,take('ppq',0,0,.7,1)[0],.6);mixIn(a,take('ari',1,0,1.1,1.6)[0],.3);const m=peak(a);for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]/m*2)}],
 // Ringing ears after a flash.
 ring:[3.2,.2,(a,n)=>{for(const [f,k] of [[5980,1],[6110,.6],[3140,.18]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t)*Math.min(1,t/.05)*Math.exp(-t/1.1)),k)},2.6],
 smoke:[3,.6,(a,n)=>{mixIn(a,bit('1138',.03,.3,.8),.35);const g=bit('1486',2,2.8);mixIn(a,g.map((v,i)=>{const t=i/RATE;return v*Math.min(1,t/.05)*(.3+Math.exp(-t/.5))*Math.exp(-t/1.2)}),1,.02)},2.4],
 ignite:[1.9,1,(a,n)=>{mixIn(a,bit('bfh1_glass_breaking_03',0,.8),.9);mixIn(a,bit('0148',.02,.7,1.15),.5);const f=bit('1341',.55,1.8,.85);mixIn(a,filter(f,'low',2600),1.4,.05)},1.3],
 douse:[1.4,.6,(a,n,r)=>{const g=bit('1486',6,1.4,.8);mixIn(a,g.map((v,i)=>v*Math.min(1,i/RATE/.03)*Math.exp(-i/RATE/.4)),1);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.12)),'low',500),.5)}],
 clatter:[.75,.6,a=>{mixIn(a,bit('bfh1_metal_falling_02',0,.7),1);mixIn(a,bit('bfh1_metal_hit_03',.03,.3,.7),.6)}],
 // Brass on the floor.
 'case:0':[.6,.3,a=>mixIn(a,bit('1361',.035,.6),1)],'case:1':[.6,.3,a=>mixIn(a,bit('1367',.065,.6),1)],'case:2':[.6,.3,a=>mixIn(a,bit('1355',.065,.6),1)],
 dry:[.2,.4,(a,n,r)=>{mixIn(a,bit('1992',.07,.16,1.25),1);mixIn(a,clack(2900,.006,r,.4),.25)}],
 draw:[.34,.3,a=>{mixIn(a,filter(bit('gunreload1',.02,.3,1.1),'high',500),1);mixIn(a,filter(bit('2452',.02,.1,1),'band',1500,.6),.4)}],
 // Bullets: one passing your head, and hitting something near you.
 'whiz:0':[.3,.6,(a,n,r)=>{mixIn(a,bit('1799',.1,.25,1.7),.7);mixIn(a,air(n,r,0,.16,5200,1500,2.2),1);mixIn(a,clack(4200,.002,r,.2),.5)}],
 'whiz:1':[.3,.6,(a,n,r)=>{mixIn(a,air(n,r,0,.2,4200,1100,2.6),1);mixIn(a,clack(3600,.002,r,.2),.6)}],
 'chip:stone':[.4,.5,a=>{mixIn(a,bit('bfh1_rock_hit_01',0,.3,1.3),1);mixIn(a,bit('sfx100v2_stones_01',0,.35,1.2),.4,.03)}],
 'chip:metal':[.4,.5,(a,n,r)=>{mixIn(a,bit('bfh1_metal_hit_05',0,.35,1.1),1);mixIn(a,clack(1850,.05,r,.6),.4)}],
 'chip:wood':[.35,.5,a=>{mixIn(a,bit('bfh1_wood_hit_02',0,.3,1.2),1)}],
 'chip:soil':[.3,.5,(a,n,r)=>{mixIn(a,bit('0085',.08,.25,.9),.8);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.02)),'low',420),3)}],
 // Your shot landing, on a body, on a helmet, or for a kill.
 hit:[.16,.42,(a,n,r)=>{mixIn(a,bit('bfh1_hit_07',0,.15,1.25),1);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.008)),'band',1700,1),1.6)}],
 dink:[.4,.5,(a,n,r)=>{for(const [f,d,v] of [[2310,.07,.7],[3480,.05,.5],[5170,.03,.3]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t)*Math.exp(-t/d)),v);mixIn(a,bit('bfh1_metal_hit_04',0,.2,1.5),.6);mixIn(a,clack(2300,.02,r,.6),.4)}],
 kill:[.34,.55,(a,n,r)=>{mixIn(a,bit('2452',.12,.32),1);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.014)),'band',900,.8),2.2);mixIn(a,heel(74,.05,n),.7)}],
 fall:[.9,.5,a=>{mixIn(a,bit('2452',.1,.85,.92),1)}],
 // Charge and menu.
 beep:[.12,.36,(a,n)=>{for(const [f,k] of [[1975,1],[3950,.22],[5925,.08]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t)*Math.min(1,t/.003)*Math.min(1,(.11-t)/.02)*(t<.11)),k)}],
 key:[.09,.3,(a,n)=>{for(const [f,k] of [[1480,1],[2960,.25]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t)*Math.min(1,t/.002)*Math.exp(-t/.022)),k);mixIn(a,bit('0321',.285,.06),.35)}],
 click:[.09,.3,a=>mixIn(a,filter(bit('0321',.285,.08,1.15),'low',6000),1)],
 tick:[.05,.3,a=>mixIn(a,filter(bit('0321',1.275,.045,1.5),'low',7000),1)],
 equip:[.32,.42,a=>{mixIn(a,bit('handgunreload',.555,.24),1)}],
 reveal:[1.3,.42,(a,n)=>{for(const [f,at,k] of [[392,0,.8],[587.3,.05,.7],[784,.1,.8],[1174.7,.15,.35]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t+.6*Math.sin(TAU*f*2*t)*Math.exp(-t/.1))*Math.min(1,t/.004)*Math.exp(-t/.34)),k,at);mixIn(a,bit('sfx100v2_metal_hit_01',.02,.5,1.4),.2)},.9],
 // Ends of rounds: two low notes up, or down.
 won:[1.7,.34,(a,n)=>{for(const [f,at] of [[146.8,0],[220,.17],[293.7,.34]])for(const [m,k] of [[1,1],[2,.45],[3,.2],[4.01,.08]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.008)*Math.exp(-t*(1.6+m*.9))),k,at)},1.2],
 lost:[1.7,.34,(a,n)=>{for(const [f,at] of [[174.6,0],[146.8,.2],[110,.42]])for(const [m,k] of [[1,1],[2,.4],[3,.16]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.012)*Math.exp(-t*(1.4+m*.9))),k,at)},1.2],
 go:[.7,.34,(a,n)=>{for(const [f,at] of [[293.7,0],[440,.11]])for(const [m,k] of [[1,1],[2,.4],[3,.15]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.005)*Math.exp(-t*(5+m*2))),k,at)}]
}
function effect(name){const [len,vol,make,hold]=EFFECT[name],n=len*RATE|0,a=new Float32Array(n);make(a,n,noise(Object.keys(EFFECT).indexOf(name)*53+1701));return level([envelope(filter(a,'high',30),.0002,hold??len*.7,len*.12)],vol)}
// ---- Far-off sounds now and then: thunder, birds, an owl, a passing car. Longer, so they are set by plain level.
const FAR={'thunder:0':['3113',.4,4.5],'thunder:1':['3180',0,10],'thunder:2':['3182',.5,11],'thunder:3':['3184',13.5,11],'thunder:4':['3116',2.8,12],'crash:0':['3115',1.4,11],'crash:1':['3179',.2,10],
 'bird:0':['3474',.4,2.6],'bird:1':['3476',.75,2.7],'bird:2':['3486',.25,4.4],'bird:3':['3503',.55,2.6],'bird:4':['1670',.35,2.7],'owl:0':['1763',.15,6.2],'owl:1':['1764',.1,4.5],'car:0':['2987',1.5,11],'toll:0':['0135',1.95,2.05]}
function faraway(name){const [n,at,len]=FAR[name],a=filter(cut(pcms(n)[0],at,len),'high',/thunder|crash/.test(name)?32:/car/.test(name)?60:/owl|toll/.test(name)?180:900),N=a.length,m=peak(a);for(let i=0;i<N;i++){const t=i/RATE;a[i]*=.9/m*Math.min(1,t/(/thunder|car/.test(name)?.25:.02))*Math.min(1,(len-t)/(/thunder|crash|car/.test(name)?2.2:.25))}return [a]}
// ---- Loops. The end is blended into the start.
const BED={
 rain:{len:24,mix:[['4',2,1],['1289',4,.5]],high:180,low:9000},storm:{len:22,mix:[['3',3,1],['1290',6,.45]],high:110,low:9500},
 wind:{len:26,mix:[['0147',2,1]],high:70,low:3600},gale:{len:26,mix:[['1450',20,1],['0147',2,.35]],high:60,low:4200},trees:{len:26,mix:[['0904',44,1]],high:140,low:7000},
 birds:{len:26,mix:[['0222',21,1]],high:1300,low:12000},night:{len:22,mix:[['1020',8,.6],['crickets',.5,.9]],high:2400,low:11000},
 city:{len:26,mix:[['0608',14,.9],['0680',40,.5]],high:55,low:1500},fire:{len:24,mix:[['2855',1,1]],high:120,low:9000},hall:{len:22,mix:[['0147',44,1]],high:60,low:420},
 burn:{len:6,mix:[['0987',9,1],['1341',16,.7]],high:70,low:7000}
}
function bed(name){
 const b=BED[name],over=2,N=b.len*RATE,V=over*RATE
 const sides=[0,1].map(c=>{const a=new Float32Array(N+V);for(const [n,at,k] of b.mix){const s=pcms(n),one=s.length<2,x=cut(s[one?0:c],at+(one&&c?1.37:0),b.len+over);let e=0;for(const v of x)e+=v*v;mixIn(a,x,k*.1/Math.sqrt(e/x.length))}return filter(filter(filter(a,'high',b.high),'high',b.high*.7),'low',b.low)})
 return sides.map(a=>{const o=a.slice(0,N);for(let i=0;i<V;i++){const k=i/V;o[i]=a[i]*Math.sqrt(k)+a[N+i]*Math.sqrt(1-k)}let e=0;for(const v of o)e+=v*v;const g=.1/Math.sqrt(e/N);for(let i=0;i<N;i++){const v=o[i]*g;o[i]=Math.abs(v)>.5?Math.sign(v)*(.5+.45*Math.tanh((Math.abs(v)-.5)/.45)):v}return o})
}
// ---- Packs: many short sounds in one file, with a gap between them.
const names=['road','stone','wood','metal','soil','snow','wet'],moves=id=>GUNS[id].shells?['shell','back','home']:id==='zeus'?[]:['out','in','back','home']
const PACK={
 guns:{side:2,kbps:128,list:()=>shots.flatMap(id=>[0,1].map(n=>[id+':'+n,()=>id==='zeus'?zeus(n):gun(id,n)]))},
 far:{side:1,kbps:72,list:()=>shots.filter(id=>id!=='zeus').map(id=>[id+':far',()=>distant(id)])},
 gear:{side:1,kbps:80,list:()=>[...shots.flatMap(id=>moves(id).map(m=>[id+':'+m,()=>part(id,m)])),...Object.keys(EFFECT).map(n=>[n,()=>effect(n)])]},
 steps:{side:1,kbps:80,list:()=>names.flatMap(k=>[...Array.from({length:TAKES},(_,i)=>['step-'+k+':'+i,()=>step(k,i)]),['land-'+k,()=>land(k)]])},
 wild:{side:1,kbps:64,list:()=>Object.keys(FAR).map(n=>[n,()=>faraway(n)])}
}
// Writes the list of clips the game reads, and the measurements the tests read.
if(only==='index'){
 const packs=Object.keys(PACK),all=Object.fromEntries(packs.map(p=>[p,JSON.parse(fs.readFileSync(OUT+p+'.json'))])),root=new URL('../../',import.meta.url)
 fs.writeFileSync(new URL('public/sounds.mjs',root),'// Made by tools/sound/build.mjs. Don\'t edit. Each pack is one file, sound-<pack>.ogg, holding many clips: [start, length] in seconds.\nexport const PACKS={\n'+packs.map(p=>' '+p+':{'+Object.entries(all[p]).map(([k,v])=>"'"+k+"':["+v[0]+','+v[1]+']').join(',')+'}').join(',\n')+'\n}\n// Loops: seconds of each bed-<name>.ogg, which starts half a second into its file.\nexport const BEDS={'+Object.entries(BED).map(([k,b])=>k+':'+b.len).join(',')+'}\n')
 fs.writeFileSync(new URL('tools/sound/report.json',root),'{\n'+packs.map(p=>'"'+p+'":{\n'+Object.entries(all[p]).map(([k,v])=>' '+JSON.stringify(k)+':'+JSON.stringify({db:v[2],tone:v[3],peak:v[4],energy:v[5]})).join(',\n')+'\n}').join(',\n')+'\n}\n');process.exit()
}
fs.mkdirSync(OUT,{recursive:true})
const save=(name,sides,kbps)=>fs.writeFileSync(OUT+name+'.f32',Buffer.from(Float32Array.from([sides.length,kbps*1000]).buffer),{flag:'w'})||sides.forEach(a=>fs.appendFileSync(OUT+name+'.f32',Buffer.from(a.buffer,a.byteOffset,a.byteLength)))
const GAP=.06,round=v=>Math.round(v*1e4)/1e4
if(only==='beds'){for(const n in BED){const s=bed(n),PAD=.5*RATE,N=s[0].length;save('bed-'+n,s.map(a=>{const o=new Float32Array(N+2*PAD);o.set(a.subarray(N-PAD));o.set(a,PAD);o.set(a.subarray(0,PAD),PAD+N);return o}),64);console.log('bed',n,BED[n].len,tone(s[0]).join(' '))}}
else{
 const p=PACK[only],parts=[],index={};let at=GAP
 for(const [name,make] of p.list()){const s=make(),len=s[0].length/RATE;for(const a of s)for(const v of a)if(!Number.isFinite(v))throw Error(name);index[name]=[round(at),round(len),Math.round(loudness(s[0])*10)/10,tone(s[0]),round(peak(s[0])),round(Math.sqrt(s[0].reduce((x,v)=>x+v*v,0)))];parts.push([at,s]);at+=Math.ceil((len+GAP)*100)/100}
 const sides=Array.from({length:p.side},()=>new Float32Array(at*RATE|0));for(const [t,s] of parts)sides.forEach((o,c)=>o.set(s[c]??s[0],Math.round(t*RATE)));save('sound-'+only,sides,p.kbps);fs.writeFileSync(OUT+only+'.json',JSON.stringify(index));console.log(only,Object.keys(index).length,'clips',at.toFixed(1)+'s')
}
