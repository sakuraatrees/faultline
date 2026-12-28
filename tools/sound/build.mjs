// Mixes every game sound from recordings and a little synthesis. See README.md here for how to run it.
import fs from 'node:fs'
import {RATE,SOUND,shots,noise,filter,fill,mixIn,clack,level} from './synth.mjs'
import {wav,pcm,resample,cut,peak,onsets,envelope,loudness,tone} from './dsp.mjs'
import {GUNS} from '../../public/weapons.mjs'
const SRC=process.argv[2].replace(/\\/g,'/').replace(/\/?$/,'/'),OUT=SRC+'mix/',only=process.argv[3]
const TAU=Math.PI*2,cache=new Map(),kept=(k,f)=>{if(!cache.has(k))cache.set(k,f());return cache.get(k)}
// ---- Guns. Two microphones per gun: close to the shooter, and further off with more of the echo.
const LIB=SRC+'x/guns/Prepared SFX Library/'
const FILE={ak:['AK-47/C_28P','AK-47/C_31P'],ar:['AR-15/D_32P','AR-15/D_24P'],sks:['SKS/U_14P','SKS/U_19P'],bo:['Savage 10 .300 Blackout/T_27P','Savage 10 .300 Blackout/T_17P'],m1917:['1917/B_24P','1917/B_16P'],ari:['Arisaka/E_25P','Arisaka/E_18P'],mosin:['Mosin Nagant/M_21P','Mosin Nagant/M_26P'],tikka:['Tikka/W_29P','Tikka/W_24P'],marlin:['Marlin 336/I_22P','Marlin 336/I_17P'],win:['Model 1894/L_23P','Model 1894/L_17P'],
 colt:['1911/A_42P','1911/A_34P'],ppq:['Walther PPQ/X_39P','Walther PPQ/X_31P'],bersa:['Bersa/F_47P','Bersa/F_41P'],sw:['Smith & Wesson 642/V_27P','Smith & Wesson 642/V_22P'],mk3:['Ruger Mark III/R_35P','Ruger Mark III/R_30P'],six:['Ruger Single Six/S_14P','Ruger Single Six/S_11P'],
 m45:['Carl Gustav M45/G_31P','Carl Gustav M45/G_20P'],ppsh:['PPSh/P_30P','PPSh/P_16P'],nova:['Nova/O_21P','Nova/O_17P'],mossberg:['Mossberg/N_30P','Mossberg/N_26P'],m12:['Model 12/K_22P','Model 12/K_17P'],cd:['CD/H_21P','CD/H_16P']}
// Field recordings from Freesound, one microphone each: [file, seconds of each clean shot, {gap, last}].
// In a burst the next shot comes after gap seconds, so each take is that much of one shot, joined to the tail of the last.
const FIELD={glock17:['34982',[7.22,10.14,19.17,23.58,28.81,33.78,37.67,40.97]],nine:['377787',[.52,6.23,11.68,16.25,20.72]],range:['731942',[3.72,5.59,8.19,9.39]],cobra:['223105',[53.68,59.95,64.28,69.48]],thirtytwo:['33450',[5.37,11.61,15.37,20.35,26.14,36.67]],m9:['151066',[0]],
 fifty:['231243',[1.06]],eagle:['19515',[4.34,7.4,10.37,13.97]],magnum:['49512',[.1,1.56,3.12,4.88,6.25,7.92]],snub:['683186',[.04]],rossi:['162432',[.92,5.31,13.38,18.09,24]],
 uzi:['162436',[.02,.11,.21,.3,.4,.5,.6,.7],{gap:.078,last:.8}],mp5:['201671',[.12,.29,.47,.64,.83,1],{gap:.07,last:1.71}],saw:['568010',[.09,5.76,5.85,9.01,10.1,11.87],{gap:.062,last:6.46}],m16:['187677',[1.75,3.23]],
 kalash:['136399',[4.63,10.16,14.77,19.65,24.12,26.33]],mossy:['159710',[.08]],rem:['43751',[.8]],esr:['855607',[.01]],bmg:['82459',[1.59,8.75]],fiftycal:['668071',[.02]],
 quiet9:['828790',[.02,.77,1.47]],can:['779237',[1.17,4.59]],muffled:['257364',[.28,.55,.82,1.08],{gap:.075,last:1.8}]}
const read=(id,far)=>kept(id+far,()=>{
 if(FIELD[id]){const [n,want,o={}]=FIELD[id],p=pcm(SRC+'pcm/fs'+n+'.f32'),all=[0,...onsets(p[0],.15,.02)],near=t=>all.reduce((a,b)=>Math.abs(b-t)<Math.abs(a-t)?b:a);return {data:p.length>1?p:[p[0],p[0]],at:want.map(near),gap:o.gap,last:o.last&&near(o.last),field:true}}
 const w=wav(LIB+FILE[id][far]+'.wav'),data=w.data.map(a=>resample(filterAt(a,w.sr),w.sr/RATE));const all=onsets(data[0],.25,.03),last=all.filter((t,i)=>!(all[i+1]-t<.6));return {data,at:last.length?last:all}})
// The part of a recording that starts at t. A shot from a burst is joined to the last one's tail.
function piece(s,a,t,len){
 const o=cut(a,Math.max(0,t),len);if(!s.gap)return o
 const from=s.gap*RATE|0,m=.012*RATE|0,tail=cut(a,s.last-.0012,len);for(let i=from-m;i<o.length;i++){const k=Math.min(1,(i-from+m)/m);o[i]=o[i]*Math.sqrt(1-k)*(i<from?1:0)+tail[i]*Math.sqrt(k)}return o
}
// Lifts the echo towards the crack, as a recorder's limiter would, so a shot has a body and not only a snap.
function lift(a,k){const m=peak(a)||1;let e=0;for(let i=0;i<a.length;i++){const v=Math.abs(a[i])/m;e=v>e?v:e*Math.exp(-1/(RATE*.05));a[i]*=Math.min(5,Math.max(e,.02)**-k)}return a}
// A gentle low-pass before halving the rate, so nothing folds back.
function filterAt(a,sr){const o=new Float32Array(a.length);let x=0,y=0;const k=1-Math.exp(-TAU*21000/sr);for(let i=0;i<a.length;i++){x+=(a[i]-x)*k;y+=(x-y)*k;o[i]=y}return o}
// One recorded shot, pitched, both sides lined up on the crack.
function take(id,far,n,rate,len){
 return kept([id,far,n,rate,len].join(),()=>{const s=read(id,far),t=s.at[n%s.at.length];let shift=0
  if(!far&&!s.field){const a=cut(s.data[0],t,.03),b=cut(s.data[1],t-.004,.04);let best=0;for(let k=0;k<384;k++){let c=0;for(let i=0;i<900;i++)c+=a[i]*b[i+k];if(Math.abs(c)>best){best=Math.abs(c);shift=(k-192)/RATE}}}
  const sides=s.data.map((a,c)=>resample(piece(s,a,t+(c?shift:0)-.0012,len*rate+.05),rate)),m=Math.max(...sides.map(peak))||1;for(const a of sides)for(let i=0;i<a.length;i++)a[i]/=m;return sides})
}
// near and far: [recording, pitch, amount] layers, all of them real shots. low: weight, from the same shot an octave
// down and dulled. eq: [Hz, sharpness, amount] added on top. len, hold, fall: length, then when and how fast it fades.
// drive: grit. act: how much of the action you hear, from recordings of real guns being worked.
const R=(near,far,o)=>({near,far,len:1,hold:.16,fall:.2,drive:1.3,act:.5,low:.4,eq:[],...o})
const GUN={
 glock:R([['nine',1.04,.8],['glock17',.96,.55]],['ppq',1.04],{len:.8,hold:.11,fall:.13,low:.3}),
 p2000:R([['range',.94,1],['ppq',.9,.4]],['bersa',.92],{len:.85,hold:.12,fall:.14,low:.45}),
 elite:R([['m9',1,.6],['bersa',1.06,.8]],['bersa',1.05],{len:.85,hold:.12,fall:.14,low:.3,eq:[[1900,1.2,.3]],act:.8}),
 p250:R([['cobra',1.06,1],['sw',1.1,.35]],['sw',1.08],{len:.85,hold:.1,fall:.13,low:.4,eq:[[3000,1,.4]],drive:1.7}),
 tec9:R([['uzi',1.1,.7],['m45',1.12,.7]],['m45',1.08],{len:.7,hold:.09,fall:.1,low:.3,drive:1.9,act:.9}),
 fiveseven:R([['thirtytwo',1.16,1],['mk3',.8,.3]],['mk3',.72],{len:.75,hold:.09,fall:.11,low:.15,eq:[[4400,1,.6]]}),
 cz75:R([['ppq',1.02,.9],['range',1.12,.5]],['bersa',.88],{len:.7,hold:.09,fall:.1,low:.35,eq:[[1500,1.4,.35]],drive:1.7,act:.75}),
 deagle:R([['eagle',.86,.7],['fifty',.96,.8],['colt',.76,.5]],['colt',.76],{len:1.5,hold:.24,fall:.3,low:.9,drive:2,act:.5}),
 r8:R([['magnum',.94,1],['snub',.88,.4]],['sw',.82],{len:1.5,hold:.22,fall:.3,low:.7,drive:1.8,act:.3}),
 mac10:R([['uzi',.92,1],['colt',1.05,.35]],['colt',1.08],{len:.7,hold:.08,fall:.1,low:.6,drive:1.7,act:.9}),
 mp9:R([['mp5',1.14,1],['ppq',1.2,.35]],['ppq',1.16],{len:.65,hold:.08,fall:.09,low:.3,eq:[[3000,1.2,.6]],act:.6}),
 mp7:R([['ppsh',1.32,.8],['thirtytwo',1.3,.5]],['ppsh',1.28],{len:.6,hold:.07,fall:.085,low:.12,eq:[[4800,1.1,.7]],act:.55}),
 ump45:R([['colt',.96,1],['m45',.84,.4]],['colt',.95],{len:.75,hold:.1,fall:.11,low:.8,act:.7}),
 p90:R([['ppsh',1.16,.9],['m16',1.32,.35]],['ppsh',1.14],{len:.6,hold:.07,fall:.085,low:.2,eq:[[2000,1.4,.4]],drive:1.6,act:.5}),
 bizon:R([['ppsh',.92,1],['mp5',.9,.35]],['ppsh',.93],{len:.68,hold:.08,fall:.1,low:.5,eq:[[1000,1.6,.4]],drive:1.6,act:.95}),
 nova:R([['nova',.96,1]],['nova',.95],{len:1.7,hold:.27,fall:.33,low:1,drive:1.8,act:0}),
 xm1014:R([['mossberg',1.02,1]],['mossberg',1],{len:1.4,hold:.22,fall:.26,low:.8,eq:[[850,1,.25]],drive:1.7,act:.8}),
 sawedoff:R([['m12',.86,1],['cd',.8,.6]],['m12',.84],{len:1.9,hold:.32,fall:.4,low:1.3,eq:[[180,.8,.4]],drive:2.5,act:0}),
 mag7:R([['mossy',1.06,.9],['cd',1.1,.7]],['cd',1.08],{len:1.4,hold:.2,fall:.25,low:.8,eq:[[1500,1.2,.35]],drive:2,act:.3}),
 m249:R([['saw',1,1],['ar',.86,.45]],['ar',.82],{len:1,hold:.13,fall:.17,low:.9,drive:1.7,act:.9}),
 negev:R([['saw',1.22,.9],['ar',1.1,.6]],['ak',1.1],{len:.9,hold:.1,fall:.14,low:.5,eq:[[2600,1.3,.7]],drive:2,act:1}),
 galil:R([['ak',1.1,.8],['kalash',1.14,.7]],['ak',1.08],{len:1.1,hold:.16,fall:.19,low:.6,eq:[[1250,1.5,.4]],drive:1.6,act:.7}),
 famas:R([['m16',1.1,.8],['ar',1.14,.6]],['ar',1.1],{len:1,hold:.14,fall:.17,low:.35,eq:[[2200,1.2,.5]],act:.5}),
 ak47:R([['ak',.97,1],['kalash',.98,.6]],['ak',.97],{len:1.35,hold:.2,fall:.24,low:.9,drive:1.7,act:.7}),
 m4a4:R([['ar',1,1],['m16',1,.45]],['ar',1],{len:1.2,hold:.17,fall:.2,low:.5,eq:[[3800,1,.25]],act:.45}),
 sg553:R([['sks',1.04,.8],['ar',.94,.6]],['sks',1.03],{len:1.15,hold:.16,fall:.2,low:.7,eq:[[640,1.4,.35]],drive:1.5,act:.55}),
 aug:R([['sks',1.2,.7],['bo',1.14,.6]],['bo',1.1],{len:1.1,hold:.15,fall:.18,low:.4,eq:[[820,2,.6]],act:.4}),
 ssg08:R([['tikka',1.16,.9],['esr',1.12,.5]],['tikka',1.14],{len:1.7,hold:.2,fall:.3,low:.5,eq:[[3400,1,.4]],act:0}),
 awp:R([['bmg',.92,.8],['fiftycal',.82,.5],['mosin',.82,.6]],['mosin',.8],{len:2.6,hold:.42,fall:.58,low:1.4,eq:[[210,.9,.4]],drive:2.2,act:0}),
 g3sg1:R([['rem',.98,.7],['ari',1,.7]],['ari',.98],{len:1.5,hold:.22,fall:.28,low:.9,eq:[[900,1.4,.35]],drive:1.8,act:.75}),
 scar20:R([['m1917',.98,1],['esr',.9,.4]],['m1917',.97],{len:1.55,hold:.26,fall:.31,low:.8,eq:[[1900,1.2,.3]],drive:1.6,act:.5}),
 // Silenced: recordings of silenced guns, so the action is most of what you hear.
 usp:R([['quiet9',1,1]],['mk3',.6],{hush:9000,len:.5,hold:.07,fall:.07,low:.2,act:.7}),
 mp5sd:R([['can',.86,.7],['muffled',1.3,.16]],['mk3',.68],{hush:6500,len:.42,hold:.045,fall:.05,low:.15,act:.9}),
 m4a1s:R([['bo',1.04,.8],['quiet9',.84,.45]],['bo',1.05],{hush:3600,len:.62,hold:.08,fall:.09,low:.45,act:.7})
}
const clips={}
const pcms=n=>kept('p'+n,()=>pcm(SRC+'pcm/'+n+'.f32')),bit=(n,at,len,rate=1,c=0)=>{const a=resample(cut(pcms(n)[c]??pcms(n)[0],at,len*rate),rate),m=peak(a)||1;for(let i=0;i<a.length;i++)a[i]/=m;return a}
// Pieces of real handling: [recording, start, length]. OWN swaps in a closer match for single guns.
const KIT={
 pistol:{out:['handgunreload',.055,.2],in:['handgunreload',.555,.24],back:['handgunreload',.985,.13],home:['handgunreload',1.165,.3]},
 rifle:{out:['assaultriflereload1',.11,.36],in:['assaultriflereload1',1.03,.15],back:['1991',.22,.24],home:['assaultriflereload1',1.18,.32]},
 smg:{out:['gunreload1',.02,.3],in:['gunreload1',.66,.26],back:['1988',.2,.2],home:['gunreload1',1.235,.3]},
 heavy:{out:['assaultriflereload1',.11,.36],in:['1989',.3,.4],back:['Rack',.63,.22],home:['Rack',.86,.26]},
 shell:{out:['First_Shell',.34,.3],in:['First_Shell',.34,.6],back:['Rack',.62,.24],home:['Rack',.86,.26],shell:['Subsequent_Shells',.66,.62]}
}
const slide={back:['fs442560',.92,.22],home:['fs442560',1.21,.24]},bolt={back:['fs542716',5.87,.3],home:['fs542716',6.25,.34]},kalash={back:['fs543597',.19,.22],home:['fs543597',.51,.34]},bersa={back:['fs337732',2.72,.15],home:['fs337732',2.89,.26]}
const OWN={deagle:{back:slide.back,home:['fs151070',.06,.22]},p250:slide,cz75:slide,elite:bersa,p2000:bersa,awp:bolt,ssg08:bolt,ak47:kalash,galil:kalash,bizon:kalash}
const family=id=>{const g=GUNS[id];return g.shells||g.type==='Shotgun'?'shell':g.slot===2?'pistol':g.type==='Submachine gun'?'smg':g.type==='Machine gun'||g.type==='Sniper rifle'?'heavy':'rifle'}
const worked=(id,move)=>OWN[id]?.[move]||KIT[family(id)][move]||KIT[family(id)].in
function part(id,move){
 const g=GUNS[id],[n,at,len]=worked(id,move),rate=.9+.2*((shots.indexOf(id)*.618)%1),a=new Float32Array((len/rate+.03)*RATE|0)
 mixIn(a,bit(n,at,len,rate),1);if(g.slot===1&&(move==='in'||move==='home'))mixIn(a,filter(bit(n,at,len,rate*.72),'low',900),.55)
 return level([envelope(a,.0015,len*.8,.05)],.45)
}
function gun(id,n){
 const g=GUN[id],s=SOUND[id],N=g.len*RATE|0,out=[new Float32Array(N),new Float32Array(N)],rnd=noise(shots.indexOf(id)*31+n*7+3)
 g.near.forEach(([src,rate,k],j)=>take(src,0,n+j,rate*(1+rnd()*.008),g.len+.1).forEach((a,c)=>mixIn(out[c],a,k)))
 // A little of the far microphone fills out the tail.
 const back=take(g.far[0],1,n,g.far[1],g.len+.1);out.forEach((a,c)=>mixIn(a,filter(back[c],'low',3800),g.hush?0:.32,.004));if(!g.hush)out.forEach(a=>lift(a,.34))
 if(g.hush)for(let c=0;c<2;c++)out[c]=filter(out[c],'low',g.hush,.6)
 // Weight: the same shot at half speed, with only its lowest part kept.
 const push=take(g.near.at(-1)[0],0,n,.5*g.near.at(-1)[1],Math.min(.5,g.len)),move=['back','home'].map(m=>worked(id,m))
 out.forEach((a,c)=>{
  const raw=Float32Array.from(a);for(const [f,q,k] of g.eq)mixIn(a,filter(raw,'band',f,q),k)
  // Grit thickens the body, while the untouched crack stays on top.
  const m=peak(a)||1;for(let i=0;i<N;i++){const x=a[i]/m;a[i]=.45*Math.tanh(x*g.drive*3)+.7*x}
  const deep=filter(filter(push[c],'low',150),'high',50),d=peak(deep)||1;mixIn(a,deep.map((v,i)=>v/d*Math.min(1,i/60)),g.low*.8)
  if(g.act)s.act.forEach(([at,k,f],i)=>{const [src,from,len]=move[i%2];mixIn(a,envelope(bit(src,from,Math.min(.12,len),Math.min(1.35,Math.max(.75,f/2100))),.0005,.03,.025),k*g.act*(g.hush?.75:.5),at*(1+rnd()*.03))})
  a.set(envelope(filter(a,'high',45),.0002,g.hold,g.fall))
 })
 return level(out,s.vol)
}
// Heard from across the map: the second microphone, duller, with the echo left in.
function distant(id,n=0){
 const g=GUN[id],len=Math.min(2.8,g.len*1.5+.35),N=len*RATE|0,[src,rate]=g.far,s=take(src,1,n,rate,len),a=new Float32Array(N);mixIn(a,s[0],1);if(g.near[1]&&!g.hush)mixIn(a,take(g.near[1][0],1,0,g.near[1][1],len)[0],.45)
 mixIn(a,filter(take(src,1,n,rate*.55,Math.min(1,len))[0],'low',170),g.low*.5)
 const raw=Float32Array.from(a);for(const [f,q,k] of g.eq)mixIn(a,filter(raw,'band',f,q),k*1.2)
 let o=filter(a,'low',g.hush?1500:5200,.6);const m=peak(o);for(let i=0;i<N;i++)o[i]=Math.tanh(o[i]/m*2.2);return level([envelope(filter(o,'high',50),.0006,g.hold*1.6,g.fall*1.9)],SOUND[id].vol)
}
// A real stun gun, close up, over a recorded arc.
function zeus(n){return level([0,1].map(c=>{const o=new Float32Array(.75*RATE|0);mixIn(o,bit('fs265247',[.23,1.31,2.23][n],.5,1,c),1);mixIn(o,bit('0134',.8,.7),.35);mixIn(o,bit('0952',2.75+c*.18,.5),.25);return envelope(o,.0002,.35,.12)}),SOUND.zeus.vol)}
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
 // Planting: the pack coming off, a rubber key with its chirp, the arming button, and the charge put down. Then the
 // moment it goes live, for everyone: a latch thrown home and three rising tones over a low hit.
 'charge:open':[.62,.5,a=>{mixIn(a,bit('sfx100v2_items_02',0,.5,.82),.8);mixIn(a,bit('sfx100v2_lock_open_01',.02,.2,.9),.6,.34)}],
 'charge:key':[.13,.42,(a,n)=>{mixIn(a,bit('sfx100v2_switch_02',0,.1,1.35),.8);chirp(a,n,2093,.012,.055,.42)}],
 'charge:arm':[.42,.5,(a,n)=>{mixIn(a,bit('sfx100v2_switch_01',0,.2,.95),.9);chirp(a,n,2093,.03,.08,.4);chirp(a,n,2794,.16,.17,.45)}],
 'charge:set':[.5,.62,(a,n)=>{mixIn(a,filter(bit('sfx100v2_hit_01',0,.4,.8),'low',1500),1);mixIn(a,bit('sfx100v2_metal_05',0,.4,.8),.5,.02);mixIn(a,heel(70,.05,n),.6)}],
 plant:[1.7,.8,(a,n)=>{mixIn(a,bit('sfx100v2_door_01',0,.4,.72),.9);mixIn(a,bit('sfx100v2_lock_open_01',.3,.3,.8),.45,.07);mixIn(a,fill(n,t=>Math.sin(TAU*(46*t+3.2*(1-Math.exp(-t/.05))))*Math.exp(-t/.3)*Math.min(1,t/.004)),.7);[[1397,.3],[1760,.5],[2349,.7]].forEach(([f,at],i)=>chirp(a,n,f,at,i<2?.11:.42,.34))},1.3],
 // Defusing: a panel coming off, small tools at work, a wire being cut, and the charge dying.
 'defuse:open':[.7,.55,a=>{mixIn(a,bit('sfx100v2_lock_open_01',0,.62,.92),1);mixIn(a,bit('sfx100v2_metal_01',0,.4,1.1),.3,.3)}],
 'defuse:work:0':[.34,.42,a=>{mixIn(a,bit('sfx100v2_lock_open_01',.1,.2,1.25),.9);mixIn(a,bit('sfx100v2_metal_06',0,.2,1.3),.25,.12)}],
 'defuse:work:1':[.36,.42,a=>{mixIn(a,bit('sfx100v2_metal_02',.05,.26,1.25),.6);mixIn(a,bit('sfx100v2_switch_02',0,.1,.8),.7,.13)}],
 'defuse:snip':[.24,.55,(a,n,r)=>{mixIn(a,bit('sfx100v2_switch_01',0,.12,1.5),1);mixIn(a,clack(3300,.012,r,.5),.6,.004);mixIn(a,bit('sfx100v2_metal_04',.03,.18,1.6),.2,.02)}],
 defuse:[1.8,.75,(a,n,r)=>{mixIn(a,bit('sfx100v2_switch_01',0,.14,1.4),1);mixIn(a,clack(3300,.012,r,.5),.6,.004);let w=0;mixIn(a,fill(n,t=>{const s=t-.09;if(s<0)return 0;w+=TAU*(70+820*Math.exp(-s/.2))/RATE;return (Math.sin(w)+.35*Math.sin(2*w))*Math.min(1,s/.01)*Math.exp(-s/.3)}),.4);mixIn(a,bit('sfx100v2_door_01',0,.4,.8),.6,.5);chirp(a,n,1175,.78,.1,.3);chirp(a,n,1760,.93,.4,.34)},1.4],
 click:[.09,.3,a=>mixIn(a,filter(bit('0321',.285,.08,1.15),'low',6000),1)],
 tick:[.05,.3,a=>mixIn(a,filter(bit('0321',1.275,.045,1.5),'low',7000),1)],
 equip:[.32,.42,a=>{mixIn(a,bit('handgunreload',.555,.24),1)}],
 reveal:[1.3,.42,(a,n)=>{for(const [f,at,k] of [[392,0,.8],[587.3,.05,.7],[784,.1,.8],[1174.7,.15,.35]])mixIn(a,fill(n,t=>Math.sin(TAU*f*t+.6*Math.sin(TAU*f*2*t)*Math.exp(-t/.1))*Math.min(1,t/.004)*Math.exp(-t/.34)),k,at);mixIn(a,bit('sfx100v2_metal_hit_01',.02,.5,1.4),.2)},.9],
 // Ends of rounds: two low notes up, or down.
 won:[1.7,.34,(a,n)=>{for(const [f,at] of [[146.8,0],[220,.17],[293.7,.34]])for(const [m,k] of [[1,1],[2,.45],[3,.2],[4.01,.08]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.008)*Math.exp(-t*(1.6+m*.9))),k,at)},1.2],
 lost:[1.7,.34,(a,n)=>{for(const [f,at] of [[174.6,0],[146.8,.2],[110,.42]])for(const [m,k] of [[1,1],[2,.4],[3,.16]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.012)*Math.exp(-t*(1.4+m*.9))),k,at)},1.2],
 go:[.7,.34,(a,n)=>{for(const [f,at] of [[293.7,0],[440,.11]])for(const [m,k] of [[1,1],[2,.4],[3,.15]])mixIn(a,fill(n,t=>Math.sin(TAU*f*m*t)*Math.min(1,t/.005)*Math.exp(-t*(5+m*2))),k,at)}]
}
// A small piezo buzzer, a little hard at the edges.
function chirp(a,n,f,at,len,k){mixIn(a,fill(n,t=>{const s=t-at;if(s<0||s>len)return 0;const w=TAU*f*s;return (Math.sin(w)+.24*Math.sin(3*w)+.08*Math.sin(5*w))*Math.min(1,s/.002)*Math.min(1,(len-s)/Math.min(.03,len*.4))*(1-.35*s/len)}),k)}
function effect(name){const [len,vol,make,hold]=EFFECT[name],n=len*RATE|0,a=new Float32Array(n);make(a,n,noise(Object.keys(EFFECT).indexOf(name)*53+1701));return level([envelope(filter(a,'high',30),.0002,hold??len*.7,len*.12)],vol)}
// ---- Far-off sounds now and then: thunder, birds, an owl, a passing car. Longer, so they are set by plain level.
const FAR={'thunder:0':['3113',.4,4.5],'thunder:1':['3180',0,10],'thunder:2':['3182',.5,11],'thunder:3':['3184',13.5,11],'thunder:4':['3116',2.8,12],'crash:0':['3115',1.4,11],'crash:1':['3179',.2,10],
 'bird:0':['3474',.4,2.6],'bird:1':['3476',.75,2.7],'bird:2':['3486',.25,4.4],'bird:3':['3503',.55,2.6],'bird:4':['1670',.35,2.7],'owl:0':['1763',.15,6.2],'owl:1':['1764',.1,4.5],'car:0':['2987',1.5,11],'toll:0':['0135',1.95,2.05],'jingle:0':['fs478601',1.4,3.2],'jingle:1':['fs478601',6.2,4]}
function faraway(name){const [n,at,len]=FAR[name],a=filter(cut(pcms(n)[0],at,len),'high',/thunder|crash/.test(name)?32:/car/.test(name)?60:/owl|toll/.test(name)?180:900),N=a.length,m=peak(a);for(let i=0;i<N;i++){const t=i/RATE;a[i]*=.9/m*Math.min(1,t/(/thunder|car/.test(name)?.25:.02))*Math.min(1,(len-t)/(/thunder|crash|car/.test(name)?2.2:.25))}return [a]}
// ---- The Stadium: jets passing, the cannon and the crowd. Each is [recording, start, length, lowest pitch kept].
const SHOW={'jet:0':['fs721250',.6,10,38],'jet:1':['fs324370',3.6,11,38],'jet:2':['fs437867',20.6,9,38],'jet:3':['fs343747',17.6,13,38],'jet:4':['fs135496',21.2,11,38],'cheer:0':['fs829453',7.05,5.6,110],'cheer:1':['fs829453',21.95,6.6,110],'cheer:2':['fs829453',14.7,5,110],'cheer:3':['fs675063',32.6,5.5,110]}
function show(name){
 if(name==='alarm'){const n=2.3*RATE|0,a=new Float32Array(n);let w=0;for(let i=0;i<n;i++){const t=i/RATE,f=310+330*Math.min(1,(t%1.15)/.8);w+=TAU*f/RATE;a[i]=Math.tanh(1.6*Math.sin(w)+.5*Math.sin(2*w)+.3*Math.sin(3*w))*.5*Math.min(1,t/.05)*Math.min(1,(2.3-t)/.35)}return [filter(filter(a,'low',2600),'high',200)]}
 // The recorded burst is longer than ours, so its middle is taken out.
 if(name==='cannon'){const s=pcms('fs611449')[0],at=1.38,end=3.02,mix=.05,len=3,o=new Float32Array(len*RATE|0);for(let i=0;i<o.length;i++){const t=i/RATE,k=Math.min(1,Math.max(0,(t-at)/mix));o[i]=(s[i]??0)*(1-k)+(s[i+(end-at)*RATE|0]??0)*k}const a=filter(o,'high',42),low=filter(o,'low',180);for(let i=0;i<a.length;i++)a[i]=Math.tanh((a[i]+low[i]*.7)*1.3);return level([envelope(a,.002,2,.5)],1.1)}
 const [n,at,len,high]=SHOW[name],s=pcms(n),x=cut(s[0],at,len);if(s[1]&&!name.startsWith('cheer')){const y=cut(s[1],at,len);for(let i=0;i<x.length;i++)x[i]=(x[i]+y[i])*.6}
 const a=filter(filter(x,'high',high),'low',13000),m=peak(a);for(let i=0;i<a.length;i++){const t=i/RATE,v=a[i]/m*1.5;a[i]=.92*Math.tanh(v)*Math.min(1,t/.35)*Math.min(1,(len-t)/2)**1.5}return [a]
}
// ---- Loops. The end is blended into the start.
const BED={
 rain:{len:24,mix:[['4',2,1],['1289',4,.5]],high:180,low:9000},storm:{len:22,mix:[['3',3,1],['1290',6,.45]],high:110,low:9500},
 wind:{len:26,mix:[['0147',2,1]],high:70,low:3600},gale:{len:26,mix:[['1450',20,1],['0147',2,.35]],high:60,low:4200},trees:{len:26,mix:[['0904',44,1]],high:140,low:7000},
 birds:{len:26,mix:[['0222',21,1]],high:1300,low:12000},night:{len:22,mix:[['1020',8,.6],['crickets',.5,.9]],high:2400,low:11000},
 city:{len:26,mix:[['0608',14,.9],['0680',40,.5]],high:55,low:1500},fire:{len:24,mix:[['2855',1,1]],high:120,low:9000},hall:{len:22,mix:[['0147',44,1]],high:60,low:420},
 crowd:{len:23,mix:[['fs675063',6,1]],high:120,low:6000},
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
 guns:{side:2,kbps:128,list:()=>shots.flatMap(id=>[0,1,2].map(n=>[id+':'+n,()=>id==='zeus'?zeus(n):gun(id,n)]))},
 far:{side:1,kbps:72,list:()=>shots.filter(id=>id!=='zeus').map(id=>[id+':far',()=>distant(id)])},
 gear:{side:1,kbps:80,list:()=>[...shots.flatMap(id=>moves(id).map(m=>[id+':'+m,()=>part(id,m)])),...Object.keys(EFFECT).map(n=>[n,()=>effect(n)])]},
 steps:{side:1,kbps:80,list:()=>names.flatMap(k=>[...Array.from({length:TAKES},(_,i)=>['step-'+k+':'+i,()=>step(k,i)]),['land-'+k,()=>land(k)]])},
 wild:{side:1,kbps:64,list:()=>Object.keys(FAR).map(n=>[n,()=>faraway(n)])},
 jets:{side:1,kbps:72,list:()=>['alarm','cannon',...Object.keys(SHOW)].map(n=>[n,()=>show(n)])}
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
