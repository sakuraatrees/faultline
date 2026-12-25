// Loudness and timing of every gun, and the small audio tools the builder shares.
export const RATE=48000
const TAU=Math.PI*2
// vol: loudness. act: [seconds, amount, brightness in Hz] for each part of the action you hear after the shot.
export const SOUND={
 glock:{vol:.66,act:[[.031,.16,2900],[.058,.2,2150]]},
 usp:{vol:.3,act:[[.022,.36,3300],[.05,.42,2450]]},
 p2000:{vol:.67,act:[[.035,.15,2500],[.063,.17,1900]]},
 elite:{vol:.68,act:[[.028,.24,3500],[.055,.2,2700]]},
 p250:{vol:.72,act:[[.03,.13,2700],[.055,.15,2050]]},
 tec9:{vol:.7,act:[[.026,.3,1650],[.052,.32,1250]]},
 fiveseven:{vol:.64,act:[[.027,.14,3700],[.049,.16,3000]]},
 cz75:{vol:.68,act:[[.027,.26,2350],[.053,.22,1750]]},
 deagle:{vol:1,act:[[.052,.2,1700],[.1,.24,1250]]},
 r8:{vol:1,act:[[.012,.16,3900]]},
 mac10:{vol:.62,act:[[.021,.34,1350],[.046,.36,960]]},
 mp9:{vol:.58,act:[[.022,.2,3100],[.044,.2,2400]]},
 mp7:{vol:.56,act:[[.024,.2,4100],[.05,.2,3300]]},
 mp5sd:{vol:.27,act:[[.019,.44,2050],[.047,.5,1550]]},
 ump45:{vol:.66,act:[[.029,.22,1500],[.062,.26,1120]]},
 p90:{vol:.6,act:[[.02,.17,2600],[.041,.16,2050]]},
 bizon:{vol:.6,act:[[.024,.36,1850],[.052,.34,1450]]},
 nova:{vol:1,act:[]},
 xm1014:{vol:.95,act:[[.05,.28,1500],[.105,.32,1050]]},
 sawedoff:{vol:1.05,act:[]},
 mag7:{vol:1,act:[[.02,.14,900]]},
 m249:{vol:.84,act:[[.022,.3,1200],[.041,.2,3600],[.063,.28,880]]},
 negev:{vol:.84,act:[[.019,.34,1650],[.036,.24,4300],[.056,.3,1300]]},
 galil:{vol:.84,act:[[.036,.26,2250],[.071,.24,1700]]},
 famas:{vol:.82,act:[[.028,.18,2800],[.056,.18,2200]]},
 ak47:{vol:.93,act:[[.042,.28,1420],[.083,.3,1020]]},
 m4a4:{vol:.85,act:[[.034,.16,2600],[.066,.2,1950]]},
 m4a1s:{vol:.4,act:[[.032,.32,2500],[.064,.36,1880]]},
 sg553:{vol:.87,act:[[.04,.2,1950],[.076,.2,1480]]},
 aug:{vol:.83,act:[[.031,.16,1750],[.062,.18,1330]]},
 ssg08:{vol:.96,act:[]},
 awp:{vol:1.12,act:[]},
 g3sg1:{vol:.96,act:[[.05,.3,1600],[.1,.28,1180]]},
 scar20:{vol:.94,act:[[.043,.18,2200],[.086,.2,1620]]},
 zeus:{vol:.62}
}
export const shots=Object.keys(SOUND)
export function noise(seed){let s=seed*2654435761>>>0||1;return()=>{s^=s<<13;s^=s>>>17;s^=s<<5;s>>>=0;return s/2147483648-1}}
// A standard two-pole filter, run over a whole buffer.
export function filter(a,type,f,q=.7){
 const w=TAU*Math.min(f,RATE*.45)/RATE,c=Math.cos(w),k=Math.sin(w)/(2*q),n=1+k
 const [b0,b1,b2]=type==='low'?[(1-c)/2,1-c,(1-c)/2]:type==='high'?[(1+c)/2,-1-c,(1+c)/2]:[k,0,-k],out=new Float32Array(a.length);let x1=0,x2=0,y1=0,y2=0
 for(let i=0;i<a.length;i++){const x=a[i],y=(b0*x+b1*x1+b2*x2+2*c*y1-(1-k)*y2)/n;x2=x1;x1=x;y2=y1;y1=y;out[i]=y}
 return out
}
export const fill=(n,f)=>{const a=new Float32Array(n);for(let i=0;i<n;i++)a[i]=f(i/RATE,i);return a}
export const mixIn=(out,a,k,at=0)=>{for(let i=0,j=at*RATE|0;i<a.length&&j<out.length;i++,j++)out[j]+=a[i]*k}
// One metal part striking another: a tick, then a few tones that don't line up, as steel rings.
export function clack(hz,ring,rnd,weight=1){
 const n=Math.ceil((ring*5+.012)*RATE),tones=[1,1.52,2.31,3.17].map((m,i)=>[TAU*hz*m*(1+rnd()*.025),1/(1+i*.8),ring/(1+i*.55),rnd()*3])
 const tick=filter(fill(n,t=>rnd()*Math.exp(-t/.0016)),'band',hz*1.5,.8),thud=filter(fill(n,t=>rnd()*Math.exp(-t/.007)),'low',hz*.45)
 return fill(n,(t,i)=>{let v=tick[i]*2.4+thud[i]*1.6*weight;for(const [w,a,d,p] of tones)v+=Math.sin(w*t+p)*a*.3*Math.exp(-t/d);return v*Math.min(1,t*4000)})
}
// Brings the loudest 50 ms to one level, as ears weigh it, so vol alone decides how loud a sound is, then rounds off the peaks.
export function level(sides,vol){
 const ear=filter(sides[0],'high',240,.6),w=Math.min(ear.length,RATE*.05|0);let sum=0,most=1e-9
 for(let i=0;i<ear.length;i++){sum+=ear[i]**2;if(i>=w)sum-=ear[i-w]**2;most=Math.max(most,sum)}
 const k=.22*vol/Math.sqrt(most/w)
 for(const a of sides)for(let i=0;i<a.length;i++){const v=a[i]*k,m=Math.abs(v);a[i]=(m>.7?Math.sign(v)*(.7+.28*Math.tanh((m-.7)/.28)):v)*Math.min(1,(a.length-i)/400)}
 return sides
}
