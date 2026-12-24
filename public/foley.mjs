// Everything you hear that isn't a gunshot: footsteps on each surface, knives and grenades. Made like the guns are.
import {RATE,MOVES,shots,make,noise,filter,fill,mixIn,clack,level} from './gunfire.mjs'
// What your boots are on. Boxes are named by kind; anything not listed counts as stone.
const TOPS={crate:'wood',table:'wood',log:'wood',stump:'wood',post:'wood',board:'wood',bigtree:'wood',tree:'wood',container:'metal',van:'metal',vend:'metal',kiosk:'metal',slide:'metal',coil:'metal',brazier:'metal',mound:'soil'}
const FLOOR={relay:'road',afterglow:'road',dreadhold:'stone',gtforest:'soil'}
export function footing(map,p,weather=''){
 const wet=weather==='rain'||weather==='storm',y=p.y||0,on=y>.05&&map.boxes.find(b=>Math.abs(b.h-y)<.06&&p.x>b.l-.36&&p.x<b.r+.36&&p.z>b.t-.36&&p.z<b.b+.36)
 if(on)return TOPS[on.k]||'stone'
 if(weather==='snow')return 'snow'
 let kind=FLOOR[map.id]||'road'
 // Afterglow's pavements run just over a metre out from each shop.
 if(map.id==='afterglow'&&map.boxes.some(b=>b.k==='shop'&&p.x>b.l-1.05&&p.x<b.r+1.05&&p.z>b.t-1.05&&p.z<b.b+1.05))kind='stone'
 return wet&&kind!=='soil'?'wet':kind
}
// heel: [Hz, seconds, amount] of the thud. grit: [Hz, seconds, amount, grains a second] of what crunches under it.
// ring: tones the surface adds, each [Hz, seconds, amount].
const STEP={
 road:{heel:[118,.03,1],grit:[2300,.05,.7,900],ring:[]},
 stone:{heel:[150,.022,.9],grit:[3100,.028,.5,700],ring:[[620,.016,.5],[1480,.01,.35]]},
 wood:{heel:[105,.04,1],grit:[1500,.03,.35,500],ring:[[168,.06,1],[291,.045,.7],[455,.03,.4]]},
 metal:{heel:[130,.03,.8],grit:[2700,.025,.35,500],ring:[[331,.13,.55],[787,.1,.4],[1376,.075,.3],[2240,.05,.16]]},
 soil:{heel:[82,.045,1],grit:[3400,.11,.55,420],ring:[]},
 snow:{heel:[92,.05,.7],grit:[2100,.13,1.1,1500],ring:[]},
 wet:{heel:[112,.03,.9],grit:[3900,.12,.8,650],ring:[]}
}
export const SURFACES=Object.keys(STEP),TAKES=3
function step(kind,take){
 const s=STEP[kind],rnd=noise(SURFACES.indexOf(kind)*41+take*13+5),n=.32*RATE|0,a=new Float32Array(n),[hz,fall,push]=s.heel,[tone,last,grit,rate]=s.grit
 // The heel lands, then the ball of the foot rolls down after it.
 for(const [at,k] of [[0,1],[.055+rnd()*.012,.55]]){
  mixIn(a,fill(n,t=>Math.sin(2*Math.PI*hz*t*(1+.7*Math.exp(-t/.01)))*Math.exp(-t/fall)*Math.min(1,t/.002)),push*.4*k,at)
  mixIn(a,filter(fill(n,t=>rnd()*Math.exp(-t/.012)*Math.min(1,t/.0015)),'band',hz*2.9,.7),3.2*push*k,at)
  mixIn(a,filter(fill(n,t=>rnd()*Math.exp(-t/.006)*Math.min(1,t/.001)),'band',hz*8,.8),1.3*k,at)
  for(const [f,d,v] of s.ring){const w=2*Math.PI*f*(1+rnd()*.03),p=rnd()*3;mixIn(a,fill(n,t=>Math.sin(w*t+p)*Math.exp(-t/d)*Math.min(1,t/.0008)),v*.5*k,at)}
 }
 let grain=0;const bits=fill(n,t=>{if(Math.abs(rnd())<rate/RATE)grain=.4+.6*Math.abs(rnd());grain*=.985;return rnd()*grain*Math.min(1,t/.004)*Math.exp(-t/last)})
 mixIn(a,filter(bits,'band',tone,.7),grit*4);if(kind==='wet')mixIn(a,filter(bits,'high',5200),1.4,.02)
 return level([a,Float32Array.from(a)],.62)
}
const burst=(n,rnd,at,len,from,to,q)=>{
 // Air moving past: noise through a band that slides. Done in short overlapping pieces.
 const out=new Float32Array(n),parts=14;for(let i=0;i<parts;i++){const k=i/(parts-1),m=len/parts*2;mixIn(out,filter(fill(m*RATE|0,t=>rnd()*Math.sin(Math.PI*t/m)**2),'band',from*(to/from)**k,q),Math.sin(Math.PI*(k*.86+.07)),at+k*(len-m))}return out
}
const EFFECT={
 // Knife: a quick slash, a heavier stab, hitting someone, and hitting a wall.
 slash:[.26,.42,(a,n,r)=>mixIn(a,burst(n,r,0,.17,1100,3600,1.3),1)],
 stab:[.34,.5,(a,n,r)=>{mixIn(a,burst(n,r,0,.24,600,2300,1.1),1);mixIn(a,burst(n,r,.05,.14,300,700,.9),.7)}],
 cut:[.24,.7,(a,n,r)=>{mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.02)),'band',380,.6),4);mixIn(a,fill(n,t=>Math.sin(2*Math.PI*110*t)*Math.exp(-t/.03)),.3);mixIn(a,burst(n,r,.004,.09,2600,1300,1),.7)}],
 scrape:[.5,.6,(a,n,r)=>{mixIn(a,clack(2350,.05,r,.5),1);mixIn(a,clack(3700,.08,r,.2),.5,.006);mixIn(a,burst(n,r,.01,.12,4800,3000,2),.5)}],
 // Grenades: pulling the pin, the throw, a bounce, a flashbang going off, and smoke pouring out.
 pin:[.3,.4,(a,n,r)=>{mixIn(a,clack(3300,.012,r,.3),.7);mixIn(a,clack(4700,.05,r,.1),.6,.07);mixIn(a,burst(n,r,.02,.06,2600,4200,2),.4)}],
 throw:[.3,.42,(a,n,r)=>{mixIn(a,burst(n,r,0,.2,420,1500,.9),1);mixIn(a,clack(3900,.03,r,.1),.2,.03)}],
 bounce:[.34,.75,(a,n,r)=>{mixIn(a,clack(1180,.035,r,1.6),1);mixIn(a,clack(2750,.05,r,.3),.45,.004);mixIn(a,clack(1240,.02,r,.8),.3,.07)}],
 flashbang:[1.3,1.1,(a,n,r)=>{
  mixIn(a,fill(n,t=>(1-t/.0011)*Math.exp(-t/.0011)),2.4);mixIn(a,filter(fill(n,t=>r()*(Math.exp(-t/.014)+.2*Math.exp(-t/.07))),'high',900),2.2);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.05)),'band',420,.8),2)
  for(let i=0;i<n;i++)a[i]=Math.tanh(a[i]*1.8);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.3)*Math.min(1,t/.02)),'low',1700),.32)
 }],
 // Fire: glass and a whoosh, two seconds of burning, and fire going out. Then a gun landing on the floor.
 ignite:[1.5,1,(a,n,r)=>{for(const [f,t] of [[3900,0],[5200,.012],[4500,.05],[6100,.09]])mixIn(a,clack(f,.05,r,.35),.5,t);mixIn(a,filter(fill(n,t=>r()*Math.min(1,t/.06)*Math.exp(-t/.28)),'low',700),2.4);mixIn(a,burst(n,r,.03,.5,300,1500,.7),1.2)}],
 burn:[2,.5,(a,n,r)=>{const edge=t=>Math.min(1,t/.35,(2-t)/.35);mixIn(a,filter(fill(n,t=>r()*edge(t)*(1+.35*Math.sin(t*19)*Math.sin(t*7.3))),'low',520),1.5);mixIn(a,filter(fill(n,t=>r()*edge(t)),'band',1500,.5),.22);let hot=0;mixIn(a,filter(fill(n,t=>{if(r()>.9985)hot=1;hot*=.985;return r()*hot*edge(t)}),'high',1700),1.6)}],
 douse:[1.1,.6,(a,n,r)=>{mixIn(a,filter(fill(n,t=>r()*Math.min(1,t/.03)*Math.exp(-t/.33)),'high',2100),1);mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.12)),'low',500),1)}],
 clatter:[.5,.6,(a,n,r)=>{mixIn(a,clack(820,.05,r,1.5),1);mixIn(a,clack(1950,.04,r,.6),.7,.012);mixIn(a,clack(640,.04,r,1.2),.55,.14);mixIn(a,clack(1500,.03,r,.6),.3,.2)}],
 smoke:[2.6,.6,(a,n,r)=>{mixIn(a,filter(fill(n,t=>r()*Math.exp(-t/.02)),'band',500,.7),3);const w=fill(n,t=>r()*Math.min(1,t/.05)*(.35+Math.exp(-t/.5))*Math.exp(-t/1.1)*(1+.2*Math.sin(t*39)));mixIn(a,filter(w,'band',3100,.6),1);mixIn(a,filter(w,'band',900,.8),.6)}]
}
export const EFFECTS=Object.keys(EFFECT)
// Names: 'slash' and the like, or 'step-wood:0' for a take of a footstep.
export const NOISES=[...SURFACES.flatMap(s=>Array.from({length:TAKES},(_,i)=>'step-'+s+':'+i)),...EFFECTS]
export function foley(name){
 const m=/^step-(\w+):(\d)$/.exec(name);if(m)return step(m[1],+m[2])
 const [len,vol,build]=EFFECT[name],n=len*RATE|0,a=new Float32Array(n);build(a,n,noise(EFFECTS.indexOf(name)*53+1701));return level([a,Float32Array.from(a)],vol)
}
// Run as a worker, this makes every sound away from the game: these first, then the guns.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope)self.onmessage=()=>{
 const post=(name,sides)=>self.postMessage({name,sides},sides.map(a=>a.buffer))
 for(const name of NOISES)post(name,foley(name))
 for(const part of ['0',...MOVES,'1'])for(const id of shots)post(id+':'+part,make(id,part))
 self.close()
}
