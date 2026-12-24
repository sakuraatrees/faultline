// Background sound, made in the browser: wind, rain, thunder, birds, crickets, fires and the city, plus the live event.
const rnd=(a,b)=>a+Math.random()*(b-a)
// How loud each layer is on a map before the weather is added. Kept low, so footsteps stay easy to hear.
const PLACE={relay:{wind:.2},afterglow:{wind:.06,city:.065},dreadhold:{wind:.12,hollow:.14},gtforest:{wind:.1,leaves:.05}}
const FALL={clear:{},cloudy:{wind:.06},rain:{rain:.2,drops:.16,wind:.04},storm:{rain:.32,drops:.2,wind:.16},snow:{wind:.05},fog:{wind:-.05}}
export class Ambience{
 constructor(ctx){
  this.ctx=ctx;this.out=ctx.createGain();this.out.gain.value=0;this.out.connect(ctx.destination);this.layers={};this.map='';this.level=0;this.wait={}
  // The background has its own level. Live event sounds skip it, and the loud ones go through loud so they never distort.
  this.loud=ctx.createGain();this.loud.gain.value=.28;this.loud.connect(this.out)
  this.bed=ctx.createGain();this.bed.gain.value=.55;this.bed.connect(this.out)
  const rate=ctx.sampleRate,make=(s,fill)=>{const b=ctx.createBuffer(2,rate*s,rate);for(let c=0;c<2;c++)fill(b.getChannelData(c),c);return b}
  // Blends the end into the start, so loops have no click.
  const seam=d=>{const n=rate*.5|0,m=d.length;for(let i=0;i<n;i++){const k=i/n;d[m-n+i]=d[m-n+i]*Math.sqrt(1-k)+d[i]*Math.sqrt(k)}}
  this.white=make(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1})
  this.brown=make(6,d=>{let v=0;for(let i=0;i<d.length;i++){v=(v+(Math.random()*2-1)*.03)/1.003;d[i]=v*3}seam(d)})
  this.pink=make(7,d=>{let a=0,b=0,c=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;a=.99765*a+w*.099;b=.963*b+w*.2965;c=.57*c+w*1.0527;d[i]=(a+b+c+w*.1848)*.16}seam(d)})
  // Thousands of separate drops, most of them small and far away.
  const hits=Array.from({length:650},()=>({at:Math.random(),v:Math.random()**5,f:rnd(1300,5200),pan:Math.random(),len:rnd(.004,.016)}))
  this.patter=make(4,(d,c)=>{for(const h of hits){const g=(.05+.6*h.v)*Math.sqrt(c?h.pan:1-h.pan),n=h.len*4.5*rate|0,s=h.at*d.length|0;for(let i=0;i<n;i++){const t=i/rate;d[(s+i)%d.length]+=g*Math.exp(-t/h.len)*Math.min(1,i/14)*(Math.sin(6.283*h.f*t*(1+t*6))*.6+(Math.random()-.5)*.8)}}})
  // Open air: a faint, dark echo for anything far away.
  const air=ctx.createConvolver();air.buffer=make(2.4,d=>{let v=0;for(let i=0;i<d.length;i++){const t=i/d.length;v+=((Math.random()*2-1)-v)*(.4-.32*t);d[i]=v*Math.exp(-5*t)*Math.min(1,i/(rate*.02))}});this.far=ctx.createGain();this.far.gain.value=.5;this.far.connect(air).connect(this.bed)
 }
 filter(type,f,q=.7){const n=this.ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
 layer(k){
  if(this.layers[k])return this.layers[k]
  const c=this.ctx,g=c.createGain();g.gain.value=0;g.connect(k==='rumble'?this.loud:this.bed);const noise=(buffer,...chain)=>{const s=c.createBufferSource();s.buffer=buffer;s.loop=true;s.start(0,Math.random()*2);[s,...chain,g].reduce((a,b)=>(a.connect(b),b));return s}
  // Wind is a low body and a thin whistle of air on top. gust() moves both.
  if(k==='wind'){const low=this.filter('lowpass',260,.3),high=this.filter('bandpass',700,.5),a=c.createGain(),b=c.createGain();a.gain.value=.7;b.gain.value=.12;noise(this.pink,this.filter('highpass',50),low,a);noise(this.pink,high,b);this.gusts={low,high,a,b}}
  if(k==='leaves'){const a=c.createGain();a.gain.value=.4;noise(this.pink,this.filter('highpass',1500),this.filter('lowpass',5200),a);this.rustle=a}
  if(k==='rain'){noise(this.pink,this.filter('highpass',350),this.filter('lowpass',4600,.3));const a=c.createGain();a.gain.value=.35;noise(this.brown,this.filter('lowpass',380),a)}
  if(k==='drops')noise(this.patter,this.filter('lowpass',5200,.3))
  if(k==='rumble')noise(this.brown,this.filter('lowpass',95))
  // Far traffic, or air moving through stone halls.
  if(k==='city')noise(this.brown,this.filter('highpass',45),this.filter('lowpass',330,.3))
  if(k==='hollow'){noise(this.brown,this.filter('bandpass',98,2.2));const a=c.createGain();a.gain.value=.5;noise(this.pink,this.filter('bandpass',215,5),a)}
  return this.layers[k]=g
 }
 // Fades every layer to where the map and weather want it.
 set(map,air){
  const key=map+air.time+air.weather;if(this.map===key)return;this.map=key;this.at=map;this.air=air
  const want={...PLACE[map]};for(const [k,v] of Object.entries(FALL[air.weather]))want[k]=Math.max(0,(want[k]||0)+v)
  this.blow=air.weather==='storm'?1:air.weather==='fog'?.3:.6;this.fade(want,1.6)
 }
 fade(want,time){for(const k of new Set([...Object.keys(want),...Object.keys(this.layers)]))this.layer(k).gain.setTargetAtTime(want[k]||0,this.ctx.currentTime,time)}
 // Wind swells and drops at uneven times, and the leaves follow it.
 gust(){
  const t=this.ctx.currentTime,k=Math.random()**1.6*this.blow,slow=rnd(.8,2),w=this.gusts
  if(w){w.low.frequency.setTargetAtTime(210+420*k,t,slow);w.high.frequency.setTargetAtTime(520+700*k,t,slow);w.a.gain.setTargetAtTime(.45+.75*k,t,slow);w.b.gain.setTargetAtTime(.05+.3*k,t,slow)}
  this.rustle?.gain.setTargetAtTime(.2+1.3*k,t+.3,slow*.8)
 }
 // Fades out and lets go of the speakers until the next match.
 hush(){this.level=0;this.map='';this.out.gain.setTargetAtTime(0,this.ctx.currentTime,.15);clearTimeout(this.off);this.off=setTimeout(()=>{this.out.disconnect();this.off=null;this.loose=true},900)}
 // A short note. bend is where the pitch ends, echo how much of it is heard from afar.
 note(type,from,bend,len,vol,{at=0,pan=0,attack=.01,echo=0,bus=this.bed}={}){
  const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,bend),t+len)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0002,t+len);p.pan.value=pan;o.connect(g).connect(p).connect(bus);if(echo){const e=c.createGain();e.gain.value=echo;p.connect(e).connect(this.far)}o.start(t);o.stop(t+len+.05)
 }
 burst(filter,f,to,len,vol,{at=0,pan=0,attack=.01,buffer=this.white,echo=0,bus=this.bed}={}){
  const c=this.ctx,t=c.currentTime+at,s=c.createBufferSource(),n=this.filter(filter,f),g=c.createGain(),p=c.createStereoPanner();s.buffer=buffer;s.loop=true;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(to,t+len)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0002,t+len);p.pan.value=pan;s.connect(n).connect(g).connect(p).connect(bus);if(echo){const e=c.createGain();e.gain.value=echo;p.connect(e).connect(this.far)}s.start(t,Math.random()*2);s.stop(t+len+.05)
 }
 // Sounds of the live event, in the order finale.mjs asks for them.
 cue(k){
  const bus=k==='bark'||k==='space'?this.out:this.loud,n=(a,b,c,d,e,o)=>this.note(a,b,c,d,e,{...o,bus}),b=(a,b,c,d,e,o)=>this.burst(a,b,c,d,e,{...o,bus})
  if(k==='rumble')this.fade({rumble:1.1,wind:.14},1)
  if(k==='grip'){b('lowpass',320,50,1.1,1.5,{buffer:this.brown});b('bandpass',900,300,.9,.16);n('sine',62,30,.7,.5)}
  if(k==='peek'){b('lowpass',160,60,3.4,1.2,{buffer:this.brown,attack:.8});for(const f of [73.4,110,155.6])n('triangle',f,f*1.01,4,.05,{attack:1.4})}
  if(k==='bark'){n('sawtooth',330,150,.2,.2);n('square',250,115,.22,.09,{at:.01});b('bandpass',1250,620,.2,.55);b('bandpass',700,300,.7,.12,{at:.16})}
  if(k==='charge'){for(const [f,v] of [[82,.07],[123,.05],[164,.04]])n('sawtooth',f,f*7,3,v,{attack:2.6});b('bandpass',300,5200,3,.22,{attack:2.7})}
  if(k==='beam'){this.fade({rumble:1.9},.2);for(const [f,v] of [[96,.12],[97.2,.12],[384,.03],[771,.02]])n('sawtooth',f,f*1.12,3,v,{attack:.04});b('bandpass',1900,2600,3,.12)}
  if(k==='blast')b('lowpass',700,60,.8,.42)
  if(k==='boom'){this.fade({},.25);b('lowpass',2600,40,4.5,.9);b('lowpass',300,35,6,2.2,{buffer:this.brown});n('sine',70,22,3.4,.7)}
  if(k==='space')for(const [f,at] of [[65.4,0],[98,.4],[164.8,1.2],[196,2],[246.9,4],[293.7,6.4],[392,8.4]]){n('sine',f,f*1.002,13-at,.05,{at,attack:2.6,pan:Math.sin(at*2)*.5});n('triangle',f*1.004,f,13-at,.012,{at,attack:3,pan:-Math.sin(at*2)*.5})}
 }
 // Thunder rolls in uneven swells. Only a close strike cracks first; a far one is a dull rumble.
 thunder(delay=0){
  const near=Math.max(0,1-delay/1.6),pan=rnd(-.5,.5)
  if(near>.2)for(let i=0;i<3;i++)this.burst('bandpass',rnd(700,1500),260,rnd(.12,.3),.16*near,{at:delay+i*rnd(.04,.09),pan,echo:.6,buffer:this.pink})
  let at=delay;for(let i=0,n=4+Math.random()*3|0;i<n;i++){this.burst('lowpass',rnd(110,190)+130*near,48,rnd(1.6,3.2),rnd(.22,.48)*(1-i/n*.6),{at,attack:rnd(.12,.5),buffer:this.brown,pan:pan+rnd(-.3,.3),echo:.5});at+=rnd(.3,.95)}
 }
 // Small sounds now and then. Birds stay quiet in the rain, crickets sing after dark.
 now(k,dt,low,high,make){this.wait[k]=(this.wait[k]??rnd(1,high))-dt;if(this.wait[k]<0){this.wait[k]=rnd(low,high);make(rnd(-.85,.85))}}
 // One bird call. Each kind keeps its own tune, with small differences every time.
 bird(pan){
  const kind=Math.random()*3|0,v=rnd(.003,.011),o={pan,echo:rnd(.5,1.2),attack:.018}
  if(kind===0){const f=rnd(3300,3900);for(let i=0,n=2+Math.random()*2|0;i<n;i++)this.note('sine',f*(i%2?.82:1),f*(i%2?.79:.95),.17,v,{...o,at:i*.23})}
  if(kind===1){const f=rnd(4000,4800);for(let i=0,n=5+Math.random()*6|0;i<n;i++)this.note('sine',f*1.08,f*.88,.05,v*(.5+.5*Math.sin(3.1*(i+1)/(n+1))),{...o,attack:.01,at:i*.072})}
  if(kind===2){const f=rnd(2500,3100);let at=0;for(let i=0;i<4;i++){const l=rnd(.07,.16);this.note('sine',f*rnd(.85,1.2),f*rnd(.85,1.25),l,v,{...o,at});at+=l+rnd(.03,.08)}}
 }
 tick(dt,level,busy){
  if(level&&(this.off||this.loose)){clearTimeout(this.off);this.off=null;if(this.loose)this.out.connect(this.ctx.destination);this.loose=false}
  if(Math.abs(level-this.level)>.001){this.level=level;this.out.gain.setTargetAtTime(level,this.ctx.currentTime,.25)}
  if(!level||busy||!this.air)return
  const {time,weather}=this.air,wild=this.at==='gtforest'||this.at==='relay',dry=!['rain','storm','snow'].includes(weather),dark=time==='night'||time==='dusk'
  this.now('gust',dt,1.8,5,()=>this.gust())
  if(wild&&dry&&!dark)this.now('bird',dt,this.at==='relay'?6:2.5,this.at==='relay'?18:9,pan=>this.bird(pan))
  if(wild&&dry&&dark)this.now('cricket',dt,.7,2.2,pan=>{const f=rnd(4200,4500),v=rnd(.001,.0035),n=3+Math.random()*2|0;for(let i=0;i<n;i++)this.note('sine',f,f*.995,.034,v,{at:i*.048,pan,attack:.012,echo:.3})})
  if(wild&&dark&&dry)this.now('owl',dt,25,60,pan=>{for(const [at,l] of [[0,.2],[.42,.16],[.72,.6]])this.note('sine',365,338,l,.009,{at,pan,attack:.07,echo:1.4})})
  if(this.at==='dreadhold'){this.now('crackle',dt,.12,.9,pan=>this.burst('bandpass',rnd(700,2600),600,rnd(.008,.03),Math.random()**2*.035,{pan:pan*.5,attack:.002}));this.now('bell',dt,50,110,pan=>{for(const [n,v] of [[98,.022],[196.8,.011],[233,.006],[294,.004]])this.note('sine',n,n*.998,6,v,{pan,attack:.03,echo:1.6})})}
  if(this.at==='afterglow')this.now('car',dt,10,26,pan=>this.burst('bandpass',210,330,rnd(5,8),.05,{pan,attack:2.6,buffer:this.pink,echo:.3}))
 }
}
