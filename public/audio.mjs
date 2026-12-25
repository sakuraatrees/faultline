// Plays every sound: loads the packs, places sounds around you, and holds the volume of each group.
import {PACKS,BEDS} from './sounds.mjs'
const FROM={};for(const [pack,clips] of Object.entries(PACKS))for(const [name,[at,len]] of Object.entries(clips))FROM[name]={pack,at,len}
export const clip=name=>FROM[name]
// What your boots are on, or a bullet hits. Boxes are named by kind; anything not listed counts as stone.
const TOPS={crate:'wood',table:'wood',log:'wood',gift:'wood',stall:'wood',sleigh:'wood',organ:'wood',stand:'wood',fir:'wood',stump:'wood',post:'wood',board:'wood',bigtree:'wood',tree:'wood',container:'metal',van:'metal',vend:'metal',kiosk:'metal',slide:'metal',coil:'metal',brazier:'metal',mound:'soil',snowman:'snow',case:'wood',deck:'wood',sled:'metal',truck:'metal',tower:'metal',amp:'wood',upright:'metal',seats:'metal',tarp:'soil',tent:'soil',helmet:'wood',heap:'snow',screen:'metal'}
const FLOOR={relay:'road',afterglow:'road',dreadhold:'stone',gtforest:'soil',winterfest:'snow',stadium:'soil'}
export const SURFACES=['road','stone','wood','metal','soil','snow','wet'],TAKES=6
export function footing(map,p,weather=''){
 const wet=weather==='rain'||weather==='storm',y=p.y||0,on=y>.05&&map.boxes.find(b=>Math.abs(b.h-y)<.06&&p.x>b.l-.36&&p.x<b.r+.36&&p.z>b.t-.36&&p.z<b.b+.36)
 if(on)return TOPS[on.k]||'stone'
 if(weather==='snow')return 'snow'
 let kind=FLOOR[map.theme]||'road'
 // Afterglow's pavements run just over a metre out from each shop.
 if(map.theme==='afterglow'&&map.boxes.some(b=>b.k==='shop'&&p.x>b.l-1.05&&p.x<b.r+1.05&&p.z>b.t-1.05&&p.z<b.b+1.05))kind='stone'
 return wet&&kind!=='soil'?'wet':kind
}
// The chip a bullet knocks off, by what it hit.
export function struck(map,p){
 const b=map.boxes.find(b=>p.y<=b.h+.05&&p.x>b.l-.06&&p.x<b.r+.06&&p.z>b.t-.06&&p.z<b.b+.06),k=b?TOPS[b.k]||'stone':p.y<.06&&['soil','snow'].includes(FLOOR[map.theme])?'soil':'stone'
 return 'chip:'+(k==='snow'?'soil':k)
}
// How near a bullet passed to your head, and where. null if it stopped before you or flew the other way.
export function passed(o,hit,ear){
 const d=[hit.x-o.x,hit.y-o.y,hit.z-o.z],len=Math.hypot(...d);if(len<2)return null
 const k=((ear.x-o.x)*d[0]+(ear.y-o.y)*d[1]+(ear.z-o.z)*d[2])/len/len;if(k<=.05||k>=1)return null
 const at={x:o.x+d[0]*k,y:o.y+d[1]*k,z:o.z+d[2]*k};return {at,d:Math.hypot(at.x-ear.x,at.y-ear.y,at.z-ear.z)}
}
// The echo of each map: seconds, how dull, and how much of a shot goes into it.
const ROOM={relay:[1,.34,.16],afterglow:[1.3,.42,.2],dreadhold:[2.3,.26,.34],gtforest:[.8,.2,.12],winterfest:[1,.28,.14],stadium:[2.1,.3,.2]}
const VOICES=56
export class Mixer{
 constructor(prefs){this.prefs=prefs;this.packs={};this.beds={};this.live=0;this.away=false;this.room=ROOM.relay}
 start(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return}
  const Ctx=globalThis.AudioContext;if(!Ctx)return
  const c=this.ctx=new Ctx({latencyHint:'interactive'}),gain=to=>{const g=c.createGain();g.connect(to);return g}
  // Your own sounds skip the limiter, which would delay them by a few milliseconds.
  this.all=gain(c.destination);const press=c.createDynamicsCompressor();press.threshold.value=-10;press.knee.value=6;press.ratio.value=8;press.attack.value=.002;press.release.value=.12;press.connect(this.all)
  // A flash dulls the world but not the ringing.
  this.ears=c.createBiquadFilter();this.ears.type='lowpass';this.ears.frequency.value=22000;this.ears.connect(press);this.close=gain(this.all)
  this.world=gain(this.ears);this.own=gain(this.close);this.ui=gain(this.all);this.head=gain(this.all);this.air=gain(this.ears)
  this.hall=c.createConvolver();this.hall.connect(this.world);this.echo(this.room);this.apply()
  this.listen=c.listener
  for(const p of ['gear','steps','guns','far','wild'])this.pack(p)
  if(this.game)this.pack('jets')
  this.fetch('headshot.mp3').then(b=>this.shot=b).catch(()=>{})
 }
 pack(p){this.fetch('sound-'+p+'.ogg').then(b=>this.packs[p]=b).catch(()=>{})}
 fetch(file){return fetch(file).then(r=>{if(!r.ok)throw Error(file);return r.arrayBuffer()}).then(b=>this.ctx.decodeAudioData(b))}
 // Loops are only kept while the map uses them.
 bed(name){return this.beds[name]??=this.fetch('bed-'+name+'.ogg').then(b=>({buffer:b,from:.5,to:.5+BEDS[name]})).catch(()=>{delete this.beds[name]})}
 drop(name){delete this.beds[name]}
 apply(){
  if(!this.ctx)return
  const p=this.prefs,t=this.ctx.currentTime,set=(g,v)=>g.gain.setTargetAtTime(v,t,.02)
  set(this.all,p.muted||this.away&&!p.background?0:p.volume/100);for(const g of [this.world,this.own])set(g,p.effects/100);set(this.ui,p.interface/100);set(this.head,p.headshot/100);set(this.air,p.ambience/100)
 }
 get quiet(){const p=this.prefs;return !this.ctx||p.muted||!p.volume||this.away&&!p.background}
 focus(on){this.away=!on;this.apply()}
 // Sets the echo for a map. Made from noise that dulls as it fades.
 place(id){
  // The jets and the crowd are only fetched for the Stadium.
  if(id==='stadium'&&!this.game){this.game=true;if(this.ctx)this.pack('jets')}
  const r=ROOM[id]||ROOM.relay;if(r===this.room)return;this.room=r;if(this.ctx)this.echo(r)}
 echo([len,bright]){
  const c=this.ctx,n=c.sampleRate*len|0,b=c.createBuffer(2,n,c.sampleRate)
  for(let k=0;k<2;k++){const d=b.getChannelData(k);let v=0;for(let i=0;i<n;i++){const t=i/n;v+=((Math.random()*2-1)-v)*(bright*(1-t*.75));d[i]=v*Math.exp(-6*t)*Math.min(1,i/(c.sampleRate*.012))}}
  this.hall.buffer=b
 }
 // Where the listener is, for everything placed after this.
 hear(me,yaw){this.at=me;this.yaw=yaw}
 // to: world, own, ui or head. from: a point in the world. tone muffles above that pitch. send: how much goes to the echo.
 play(name,vol=1,{rate=1,from=null,tone=0,length=0,delay=0,send=0,to=from?'world':'own',rise=0}={}){
  const f=FROM[name],bed=!f&&this.beds[name],b=name==='headshot'?this.shot:f&&this.packs[f.pack]
  if(this.quiet||vol<.004)return
  if(bed){bed.then(q=>q&&this.play_(q.buffer,q.from+Math.random()*(q.to-q.from-length*rate-.1),length,vol,{rate,from,tone,delay,send,to,rise}));return}
  if(!b||this.live>=VOICES&&(to==='world'))return
  const len=length||(f?f.len:b.duration)/rate
  this.play_(b,f?f.at:0,len,vol,{rate,from,tone,delay,send,to,rise,cut:!!length})
 }
 play_(b,at,len,vol,{rate,from,tone,delay,send,to,rise,cut=true}){
  const c=this.ctx,t=c.currentTime+delay,s=c.createBufferSource(),g=c.createGain();s.buffer=b;s.playbackRate.value=rate;let end=s
  if(tone){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=tone;end=end.connect(q)}
  if(rise){g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+rise)}else g.gain.value=vol
  if(cut){g.gain.setValueAtTime(vol,t+Math.max(rise,len*.7));g.gain.linearRampToValueAtTime(0,t+len)}
  end=end.connect(g)
  if(send){const e=c.createGain();e.gain.value=send;end.connect(e).connect(this.hall)}
  if(from&&this.at){
   const dx=from.x-this.at.x,dz=from.z-this.at.z,dy=(from.y||0)-(this.at.y||0),r=Math.cos(this.yaw)*dx+Math.sin(this.yaw)*dz,back=Math.cos(this.yaw)*dz-Math.sin(this.yaw)*dx,d=Math.hypot(dx,dz)
   if(this.prefs.spatial){
    // Tells front from back, for headphones. Only the direction is used. Distance is already in the volume.
    const p=c.createPanner();p.panningModel='HRTF';p.distanceModel='linear';p.rolloffFactor=0;const m=Math.hypot(d,dy,.6);p.positionX.value=r/m;p.positionY.value=dy/m;p.positionZ.value=(back-(d<.6?.6-d:0))/m;end=end.connect(p)
   }else{const p=c.createStereoPanner();p.pan.value=Math.max(-.94,Math.min(.94,r/(d+.1)));end=end.connect(p)}
  }
  end.connect(this[to]);this.live++;s.onended=()=>{this.live--;end.disconnect()}
  s.start(t,at,len*rate)
 }
 // After a flash you hear little but ringing for a while.
 deafen(s){
  if(this.quiet)return
  const t=this.ctx.currentTime,f=this.ears.frequency,g=this.close.gain;f.cancelScheduledValues(t);f.setValueAtTime(700,t);f.setValueAtTime(900,t+s*.4);f.exponentialRampToValueAtTime(22000,t+s*1.3)
  g.cancelScheduledValues(t);g.setValueAtTime(.35,t);g.linearRampToValueAtTime(1,t+s*1.2);this.play('ring',Math.min(1,.4+s*.25),{to:'ui',length:Math.min(3.2,.8+s)})
 }
 // Back to normal at once, for a new round.
 clear(){if(!this.ctx)return;const t=this.ctx.currentTime;for(const [p,v] of [[this.ears.frequency,22000],[this.close.gain,1]]){p.cancelScheduledValues(t);p.setValueAtTime(v,t)}}
}
