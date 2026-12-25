// Background sound: recorded loops for wind, rain, birds, crickets, fires and the city, far-off sounds now and then, and the live event.
const rnd=(a,b)=>a+Math.random()*(b-a)
// How loud each loop is on a map before time and weather are added. Kept low, so footsteps stay easy to hear.
const PLACE={relay:{wind:.045},afterglow:{city:.075,wind:.012},dreadhold:{hall:.07,fire:.035},gtforest:{trees:.055},winterfest:{wind:.03,fire:.03},stadium:{crowd:.06,wind:.012}}
const FALL={clear:{},cloudy:{wind:.015},rain:{rain:.1},storm:{storm:.12,gale:.055},snow:{wind:.025},fog:{wind:-.02}}
// What plays on a map in this air. Exported for the tests.
export function layers(map,{time,weather}){
 const want={...PLACE[map]},add=(k,v)=>want[k]=Math.max(0,(want[k]||0)+v),wet=weather==='rain'||weather==='storm',wild=map==='relay'?.45:map==='gtforest'?1:0
 for(const [k,v] of Object.entries(FALL[weather]))add(k,v)
 if(weather==='storm')delete want.wind
 // Birds by day and crickets after dark, but not in bad weather.
 if(wild&&!wet&&weather!=='snow'){if(time==='day'||time==='dawn')add('birds',(time==='dawn'?.045:.03)*wild);else add('night',(time==='night'?.03:.018)*wild)}
 for(const k in want)if(want[k]<=0)delete want[k]
 return want
}
export class Ambience{
 constructor(mixer){
  this.mixer=mixer;this.ctx=mixer.ctx;this.on={};this.map='';this.level=0;this.wait={}
  const gain=(v,to)=>{const g=this.ctx.createGain();g.gain.value=v;g.connect(to);return g}
  this.out=gain(0,mixer.air)
  // Under a roof, weather outside is dull.
  this.roof=this.ctx.createBiquadFilter();this.roof.type='lowpass';this.roof.frequency.value=20000;this.roof.connect(this.out)
  // The live event counts as effects. Its loud parts go through loud, so they never distort.
  this.show=gain(1.2,mixer.world);this.loud=gain(.28,this.show)
 }
 // Noise the live event's sounds are made from, built the first time one plays.
 noise(){
  if(this.white)return
  const rate=this.ctx.sampleRate,make=(s,fill)=>{const b=this.ctx.createBuffer(2,rate*s,rate);for(let c=0;c<2;c++)fill(b.getChannelData(c));return b}
  this.white=make(3,d=>{for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1})
  this.brown=make(6,d=>{let v=0;for(let i=0;i<d.length;i++){v=(v+(Math.random()*2-1)*.03)/1.003;d[i]=v*3}const n=rate*.5|0,m=d.length;for(let i=0;i<n;i++){const k=i/n;d[m-n+i]=d[m-n+i]*Math.sqrt(1-k)+d[i]*Math.sqrt(k)}})
 }
 filter(type,f,q=.7){const n=this.ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n}
 // The ground shaking, during the live event.
 shake(v,time){
  if(!this.quake){if(!v)return;const s=this.ctx.createBufferSource(),g=this.ctx.createGain();g.gain.value=0;s.buffer=this.brown;s.loop=true;s.connect(this.filter('lowpass',95)).connect(g).connect(this.loud);s.start();this.quake={s,g}}
  this.quake.g.gain.setTargetAtTime(v,this.ctx.currentTime,time);if(!v){this.quake.s.stop(this.ctx.currentTime+3);this.quake=null}
 }
 // Fades every loop to where the map and its air want it.
 set(map,air){
  const key=map+air.time+air.weather;if(this.map===key)return;this.map=key;this.at=map;this.air=air;this.mixer.place(map)
  const inside=map==='dreadhold';this.roof.frequency.setTargetAtTime(inside?1500:20000,this.ctx.currentTime,.5);this.fade(layers(map,air),1.6)
 }
 async fade(want,time){
  this.want=want
  for(const k in this.on)if(!want[k])this.stop(k,time)
  for(const k in want){
   if(this.on[k]){this.on[k].g.gain.setTargetAtTime(want[k],this.ctx.currentTime,time);this.on[k].v=want[k];continue}
   const o=this.on[k]={v:want[k],g:this.ctx.createGain()};o.g.gain.value=0;o.swell=this.ctx.createGain();o.swell.connect(o.g);o.g.connect(/rain|storm|wind|gale/.test(k)?this.roof:this.out)
   this.mixer.bed(k).then(b=>{
    if(!b){if(this.on[k]===o)delete this.on[k];return}
    if(this.on[k]!==o)return
    const s=o.s=this.ctx.createBufferSource();s.buffer=b.buffer;s.loop=true;s.loopStart=b.from;s.loopEnd=b.to;s.connect(o.swell);s.start(0,rnd(b.from,b.to-1));o.g.gain.setTargetAtTime(o.v,this.ctx.currentTime,time)
   })
  }
 }
 stop(k,time){const o=this.on[k];delete this.on[k];o.g.gain.setTargetAtTime(0,this.ctx.currentTime,time);if(o.s){o.s.onended=()=>o.g.disconnect();o.s.stop(this.ctx.currentTime+time*6)}this.mixer.drop(k)}
 // Wind swells and drops at uneven times.
 gust(){const t=this.ctx.currentTime,v=.6+.8*Math.random()**1.4,s=rnd(1,2.4);for(const k of ['wind','gale','trees'])this.on[k]?.swell.gain.setTargetAtTime(v,t,s)}
 // Fades out and lets go of everything until the next match.
 hush(){this.level=0;this.map='';this.air=null;this.out.gain.setTargetAtTime(0,this.ctx.currentTime,.15);this.shake(0,.2);for(const k in this.on)this.stop(k,.15)}
 // A short note for the live event. bend is where the pitch ends.
 note(type,from,bend,len,vol,{at=0,pan=0,attack=.01,bus=this.show}={}){
  const c=this.ctx,t=c.currentTime+at,o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner();o.type=type;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,bend),t+len)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0002,t+len);p.pan.value=pan;o.connect(g).connect(p).connect(bus);o.start(t);o.stop(t+len+.05)
 }
 burst(filter,f,to,len,vol,{at=0,pan=0,attack=.01,buffer=this.white,bus=this.show}={}){
  const c=this.ctx,t=c.currentTime+at,s=c.createBufferSource(),n=this.filter(filter,f),g=c.createGain(),p=c.createStereoPanner();s.buffer=buffer;s.loop=true;n.frequency.setValueAtTime(f,t);n.frequency.exponentialRampToValueAtTime(to,t+len)
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.0002,t+len);p.pan.value=pan;s.connect(n).connect(g).connect(p).connect(bus);s.start(t,Math.random()*2);s.stop(t+len+.05)
 }
 // Sounds of the live event, in the order finale.mjs asks for them.
 cue(k){
  this.noise()
  const bus=k==='bark'||k==='space'?this.show:this.loud,n=(a,b,c,d,e,o)=>this.note(a,b,c,d,e,{...o,bus}),b=(a,b,c,d,e,o)=>this.burst(a,b,c,d,e,{...o,bus})
  if(k==='rumble')this.fade({wind:.05},1);this.shake(1.1,1)
  if(k==='grip'){b('lowpass',320,50,1.1,1.5,{buffer:this.brown});b('bandpass',900,300,.9,.16);n('sine',62,30,.7,.5)}
  if(k==='peek'){b('lowpass',160,60,3.4,1.2,{buffer:this.brown,attack:.8});for(const f of [73.4,110,155.6])n('triangle',f,f*1.01,4,.05,{attack:1.4})}
  if(k==='bark'){n('sawtooth',330,150,.2,.2);n('square',250,115,.22,.09,{at:.01});b('bandpass',1250,620,.2,.55);b('bandpass',700,300,.7,.12,{at:.16})}
  if(k==='charge'){for(const [f,v] of [[82,.07],[123,.05],[164,.04]])n('sawtooth',f,f*7,3,v,{attack:2.6});b('bandpass',300,5200,3,.22,{attack:2.7})}
  if(k==='beam'){this.fade({},.2);this.shake(1.9,.2);for(const [f,v] of [[96,.12],[97.2,.12],[384,.03],[771,.02]])n('sawtooth',f,f*1.12,3,v,{attack:.04});b('bandpass',1900,2600,3,.12)}
  if(k==='blast')b('lowpass',700,60,.8,.42)
  if(k==='boom'){this.fade({},.25);this.shake(0,.25);b('lowpass',2600,40,4.5,.9);b('lowpass',300,35,6,2.2,{buffer:this.brown});n('sine',70,22,3.4,.7)}
  if(k==='space')for(const [f,at] of [[65.4,0],[98,.4],[164.8,1.2],[196,2],[246.9,4],[293.7,6.4],[392,8.4]]){n('sine',f,f*1.002,13-at,.05,{at,attack:2.6,pan:Math.sin(at*2)*.5});n('triangle',f*1.004,f,13-at,.012,{at,attack:3,pan:-Math.sin(at*2)*.5})}
 }
 // Only a close strike cracks. A far one is a dull roll.
 thunder(delay=0){
  const near=delay<1.2,n=near?'crash:'+(Math.random()*2|0):'thunder:'+(Math.random()*5|0),inside=this.at==='dreadhold'
  this.far(n,near?.3:.2,rnd(-1,1),{delay,rate:rnd(.94,1.05),tone:inside?600:near?0:1800})
 }
 // Something in the distance. pan goes from -1, left, to 1, right.
 far(name,vol,pan,o={}){const a=this.mixer.yaw+pan*1.6,p=this.mixer.at||{x:0,z:0};this.mixer.play(name,vol*this.level,{to:'air',from:{x:p.x+Math.sin(a)*30,y:(p.y||0)+6,z:p.z-Math.cos(a)*30},...o})}
 // Small sounds now and then.
 now(k,dt,low,high,make){this.wait[k]=(this.wait[k]??rnd(low*.4,high))-dt;if(this.wait[k]<0){this.wait[k]=rnd(low,high);make(rnd(-1,1))}}
 tick(dt,level,busy){
  if(Math.abs(level-this.level)>.001){this.level=level;this.out.gain.setTargetAtTime(level,this.ctx.currentTime,.25)}
  if(!level||busy||!this.air)return
  const {time,weather}=this.air,wild=this.at==='gtforest'||this.at==='relay',dry=!['rain','storm','snow'].includes(weather),dark=time==='night'||time==='dusk'
  this.now('gust',dt,2.5,6,()=>this.gust())
  if(wild&&dry&&!dark)this.now('bird',dt,this.at==='relay'?14:7,this.at==='relay'?35:20,pan=>this.far('bird:'+(Math.random()*5|0),rnd(.015,.05),pan,{rate:rnd(.95,1.06)}))
  if(wild&&dark&&dry)this.now('owl',dt,30,80,pan=>this.far('owl:'+(Math.random()*2|0),.035,pan,{rate:rnd(.95,1.03)}))
  if(this.at==='dreadhold')this.now('bell',dt,60,130,pan=>{for(let i=0,n=2+Math.random()*3|0;i<n;i++)this.far('toll:0',.045,pan,{delay:i*2.1,rate:.8,tone:900})})
  // Sleigh bells somewhere over the roofs, and now and then the church.
  if(this.at==='winterfest'){
   this.now('sleigh',dt,18,50,pan=>{const v=rnd(.02,.04);for(let i=0,n=2+Math.random()*3|0;i<n;i++)this.far('jingle:'+i%2,v*(1-i*.15),pan,{delay:i*.62,rate:rnd(.97,1.03),tone:5200})})
   this.now('church',dt,70,150,pan=>{for(let i=0;i<3;i++)this.far('toll:0',.03,pan,{delay:i*2.4,rate:1.12,tone:1100})})
  }
  if(this.at==='afterglow')this.now('car',dt,14,36,pan=>this.far('car:0',rnd(.03,.06),pan,{tone:1400,rate:rnd(.9,1.05)}))
 }
}
