import {World} from './world.mjs'
import {initUI,icon,$} from './ui.mjs'
import {STEP,walk,clamp,GUNS,dist,blockRay} from './sim.mjs'
import {make,shots,RATE} from './gunfire.mjs'
import {foley,footing,TAKES} from './foley.mjs'
import {Hud} from './hud.mjs'
import {MAPS} from './maps.mjs'
import {Inventory} from './inventory.mjs'
import {Loadout} from './loadout.mjs'
import {cues} from './viewmodel.mjs'
import {Crosshair,CROSS,cleanCross} from './crosshair.mjs'
import {SKINS} from './skins.mjs'
import {NADES} from './weapons.mjs'
import {Tunes} from './tunes.mjs'
import {Ambience} from './ambience.mjs'
import {Unpacker,Playback,Trigger,bindable,keyName,footfall} from './net.mjs'
initUI()
const hud=new Hud($('hud')),keys=new Set(),modes={duel:'1v1',squad:'5v5',bots:'Bot match',practice:'Practice'}
let mode=new URLSearchParams(location.search).get('mode')
if(!Object.hasOwn(modes,mode))mode='duel'
const get=k=>{try{return localStorage.getItem('fl.'+k)}catch{return null}}
function save(k,v){try{localStorage.setItem('fl.'+k,v)}catch{}}
let prefs={sensitivity:100,volume:45,fov:72,resolution:100,muted:false,music:35,musicOff:false}
// Practice options, in the order they are listed in the match menu. Key N switches bots.
const drills={bots:['Bots','Five opponents walk the map.'],attack:['Bots shoot','Off makes them stand still.'],damage:['Take damage','Off means you can\'t be hurt.'],ammo:['Endless ammo','Grenades refill too.'],path:['Grenade path','Shows the throw while the pin is out.']}
try{Object.assign(prefs,JSON.parse(get('settings'))||{})}catch{}
// The old crosshair setting was only a size.
if(!prefs.cross&&prefs.crosshair)prefs.cross={...CROSS,size:CROSS.size*prefs.crosshair/100,thick:CROSS.thick*prefs.crosshair/100}
prefs.practice={...Object.fromEntries(Object.keys(drills).map(k=>[k,true])),...prefs.practice}
delete prefs.crosshair;prefs.cross=cleanCross(prefs.cross);if(!bindable(prefs.lockKey))prefs.lockKey='KeyL'
let server=null,ws=null,ping=0,joining=false,myId=null,modeUrl='',world,me=null,r=null,players=[],seq=0,lastInput=[],yaw=0,pitch=0,zoom=false,shoot=false,press=false,showBoard=false,spec=0,locked=false,drag=false,dragged=false,loose=false,binding=false,last=performance.now(),bank=0
const reader=new Unpacker(),playback=new Playback(),trigger=new Trigger()
let air=null,shopping='buy',active='',lastSlot=3,noticeTimer,audioCtx,buf={},bus,lastBeep=0,lastMove=null,click=null,level=0,crackle=0
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
const isLive=()=>r?.phase==='live'||r?.phase==='armed',canMove=()=>isLive()||r?.phase==='over',canBuy=()=>r?.phase==='buy'||!!r?.free
function toast(message,t=2600){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,t)}
function audioInit(){
 if(audioCtx){if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return}
 try{
  audioCtx=new AudioContext()
  for(let n of ['reload','beep','blast'])load(n,n+'.wav')
  load('headshot','headshot.mp3')
  // Evens out several guns firing at once, so they don't crackle.
  bus=audioCtx.createDynamicsCompressor();bus.threshold.value=-10;bus.knee.value=6;bus.ratio.value=8;bus.attack.value=.002;bus.release.value=.12;bus.connect(audioCtx.destination)
  const maker=new Worker('foley.mjs',{type:'module'});maker.onmessage=m=>buf[m.data.name]??=pressed(m.data.sides);maker.postMessage(0)
 }catch{}
}
const load=(n,file)=>fetch(file).then(v=>v.arrayBuffer()).then(a=>audioCtx.decodeAudioData(a)).then(b=>buf[n]=b).catch(()=>{})
const pressed=sides=>{const b=audioCtx.createBuffer(2,sides[0].length,RATE);sides.forEach((a,i)=>b.copyToChannel(a,i));return b}
// A gun's own sound: a take of its shot, or a part of its reload. Made on the spot if the worker hasn't got to it.
function gunSound(id,part){const name=id+':'+part;if(audioCtx&&!buf[name])buf[name]=pressed(make(id,String(part)));return name}
const noise=name=>{if(audioCtx)buf[name]??=pressed(foley(name));return name}
// tone muffles a sound above that pitch. Its volume then already counts the distance.
function sound(id,volume=1,rate=1,src=null,length=0,tone=0){
 if(!buf[id]||prefs.muted||!prefs.volume)return
 let player=audioCtx.createBufferSource(),gain=audioCtx.createGain(),pan=audioCtx.createStereoPanner()
 player.buffer=buf[id];player.playbackRate.value=rate
 if(src&&me){
  const d=dist(me,src)
  if(!tone)volume*=Math.min(.83,5/(d+2));pan.pan.value=clamp(((src.x-me.x)*Math.cos(yaw)+(src.z-me.z)*Math.sin(yaw))/(d+.1),-.94,.94)
 }
 let t=audioCtx.currentTime
 gain.gain.value=volume*prefs.volume*.01
 if(length){gain.gain.setValueAtTime(gain.gain.value,t+length*.7);gain.gain.linearRampToValueAtTime(0,t+length)}
 if(tone){const f=audioCtx.createBiquadFilter();f.type='lowpass';f.frequency.value=tone;player.connect(f).connect(gain)}else player.connect(gain)
 gain.connect(pan).connect(src&&tone?bus:audioCtx.destination);player.start()
 if(length)player.stop(t+length+.01)
}
// Footsteps suit the surface, fade with distance and sound dull through walls. Landing from a jump is louder and deeper.
function footstep(e,self){
 const v=e.v||1,rate=(v>1?.84:.93)+Math.random()*.14,id=noise('step-'+footing(MAPS[r.map],e,r.air?.weather)+':'+(Math.random()*TAKES|0))
 if(self||!me){sound(id,(self?.27:.61)*v*(self&&v>1?1.35:1),rate);return}
 const map=MAPS[r.map],d=dist(me,e),blocked=d>1&&blockRay(map,{x:me.x,y:me.y+1.5,z:me.z},{x:e.x-me.x,y:0,z:e.z-me.z},1)<1,k=footfall(d,map,v)*(blocked?.7:1)
 if(k>.004)sound(id,.74*k,rate,e,0,blocked?1100:15000/(1+d*.12))
}
// How loud your headshot kill sound is, 1 being the file as it is.
const HEADSHOT=.42
const store=()=>save('settings',JSON.stringify(prefs))
// Menu music. It plays only on the menu, rests a second after each run, and fades out when you join.
// Browsers hold sound back until the first click or key.
const music=new Audio('sedated.mp3');music.preload='auto'
let rest=0,fade=0,begun=false
const loud=()=>(prefs.music/100)**1.5
function play(){
 if(myId!=null||joining||prefs.musicOff||!prefs.music||rest)return
 // A song picked in the music panel plays instead of the usual track.
 if(tunes.heard){clearInterval(fade);fade=0;music.pause();tunes.start();return}
 clearInterval(fade);fade=0;music.volume=loud()
 if(music.paused)music.play().then(()=>{begun=true}).catch(()=>{})
}
function hush(){
 clearTimeout(rest);rest=0;tunes.stop();if(fade||music.paused)return
 fade=setInterval(()=>{const v=music.volume-loud()/12;if(v>.01)music.volume=v;else{clearInterval(fade);fade=0;music.pause()}},50)
}
music.onended=()=>{rest=setTimeout(()=>{rest=0;music.currentTime=0;play()},1000)}
function speaker(){
 const off=prefs.musicOff||!prefs.music,b=$('mute');b.innerHTML=icon(off?'mute':'audio');b.title=off?'Unmute music':'Mute music';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',off)
 $('musicVolume').value=off?0:prefs.music;$('musicVolume').style.setProperty('--v',(off?0:prefs.music)+'%');$('musicLevel').textContent=(off?0:prefs.music)+'%'
}
speaker()
const tunes=new Tunes({send,toast,volume:()=>prefs.music,save(song,recent){prefs.song=song;prefs.recent=recent;store()},playing(){begun=true;if(myId!=null||joining)tunes.stop()},
 restart(){clearTimeout(rest);rest=0;if(tunes.song&&(prefs.musicOff||!prefs.music)){prefs.musicOff=false;prefs.music||=35;speaker();store()}play()},wake:()=>play()},prefs.song,prefs.recent)
const quiet=()=>{music.pause();tunes.pause()}
$('mute').onclick=()=>{
 // The first click only wakes the music if the browser was still holding it back.
 if(!begun&&!prefs.musicOff&&prefs.music){play();return}
 prefs.musicOff=!prefs.musicOff;if(!prefs.musicOff&&!prefs.music)prefs.music=35
 speaker();store();if(prefs.musicOff)quiet();else play()
}
$('musicVolume').oninput=e=>{
 const was=prefs.musicOff;prefs.music=+e.target.value;prefs.musicOff=!prefs.music;speaker();store()
 if(prefs.musicOff)quiet();else{music.volume=loud();tunes.level(prefs.music);if(was||!tunes.heard)play()}
}
$('musicVolume').onpointerdown=()=>{document.querySelector('.fader').classList.add('held');addEventListener('pointerup',()=>document.querySelector('.fader').classList.remove('held'),{once:true})}
for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(!begun&&!e.target.closest?.('#volume,#tunes'))play()})
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Use F11 to toggle fullscreen.'))}
document.addEventListener('pointerdown',audioInit,{once:true})
for(let [id,label,min,max,step,suffix] of [['sensitivity','Sensitivity',20,250,5,'%'],['volume','Effects',0,100,5,'%'],['fov','Field of view',55,95,1,'°'],['resolution','Resolution',50,125,5,'%']]){
 let l=document.createElement('label')
 l.innerHTML='<span>'+label+'</span><input aria-label="'+label+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+prefs[id]+'"><output>'+prefs[id]+suffix+'</output>'
 const fill=()=>l.querySelector('input').style.setProperty('--v',(prefs[id]-min)/(max-min)*100+'%');fill()
 l.querySelector('input').oninput=e=>{
  prefs[id]=+e.target.value;l.querySelector('output').textContent=prefs[id]+suffix;fill()
  if(id==='resolution')world?.resize(prefs.resolution/100)
  if(id==='volume')prefs.muted=false
  store()
 }
 $('sliders').append(l)
}
// The key that releases and locks the mouse. Click it in Settings, then press the new one.
function bindState(){
 const b=$('lockKey');b.classList.toggle('waiting',binding);b.textContent=binding?'Press a key':keyName(prefs.lockKey)
 for(const k of [...document.querySelectorAll('[data-bind]'),$('freeMouse').querySelector('kbd')])k.textContent=keyName(prefs.lockKey)
}
$('binds').innerHTML='<div class="bindRow"><span>Release or lock mouse<small>Frees your cursor without opening the menu.</small></span><button id="lockKey" aria-label="Key to release or lock the mouse"></button></div>'
$('lockKey').onclick=()=>{binding=!binding;bindState()};$('lockKey').onblur=()=>{binding=false;bindState()}
function rebind(e){
 e.preventDefault();e.stopImmediatePropagation()
 if(e.code!=='Escape'){if(!bindable(e.code)){toast('That key is already used by the game.',1800);return}prefs.lockKey=e.code;store()}
 binding=false;bindState()
}
addEventListener('keydown',e=>{if(binding&&!e.repeat)rebind(e)},true);bindState()
$('name').value=get('name')||'Ranger'
const inventory=new Inventory(send,sound,toast)
const loadout=new Loadout(inventory,send,sound,toast)
const aim=new Crosshair(prefs.cross,v=>{prefs.cross=v;store()},toast)
inventory.onupdate=m=>{loadout.update(m);links()}
const tab=id=>document.querySelector('[data-tab='+id+']')
tab('aim').addEventListener('click',()=>aim.show($('crossHome')))
$('gunCard').onclick=()=>tab('armory').click();$('caseCard').onclick=()=>tab('locker').click()
// Shortcuts beside the menu: your equipped skin and any cases waiting.
function links(){
 const d=inventory.data;if(!d)return
 const gun=['ak47','m4a4','m4a1s','awp',...Object.keys(d.equipped)].filter(g=>SKINS[d.equipped[g]]).sort((a,b)=>SKINS[d.equipped[b]].tier-SKINS[d.equipped[a]].tier)[0]||'m4a4',skin=SKINS[d.equipped[gun]],key=gun+skin?.id
 if(links.key!==key){links.key=key;$('gunCard').querySelector('.shot').replaceChildren(inventory.picture(gun,skin?.id||''));$('gunCard').querySelector('b').textContent=skin?.name||GUNS[gun].name;$('gunCard').querySelector('em').textContent=skin?GUNS[gun].name:'Default finish'}
 const n=Object.values(d.cases).reduce((a,b)=>a+b,0);$('caseCard').querySelector('b').textContent=n?n+' to open':'Free case';$('caseCard').querySelector('em').textContent=n?'Earned in matches':'Open as many as you like'
}
// Buttons standing in for a drop-down, one per choice.
function segments(id){
 const from=$(id),box=document.querySelector('[data-for='+id+']')
 box.replaceChildren(...[...from.options].map(o=>{
  const b=document.createElement('button');b.textContent=o.textContent;b.dataset.value=o.value;b.disabled=from.disabled||o.disabled;b.setAttribute('aria-pressed',from.value===o.value)
  b.onclick=()=>{from.value=o.value;segments(id);sound('reload',.3,1.8)};return b
 }))
}
$('caseBadge').parentElement.addEventListener('click',()=>inventory.list())
document.querySelector('[data-tab=armory]').addEventListener('click',()=>loadout.draw())
// This private token is how the host recognises your inventory. There are no accounts.
let token=get('token')
if(!/^[a-f0-9]{32}$/.test(token||'')){
 token=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 save('token',token)
}
let mapPick=get('map')
if(!Object.hasOwn(MAPS,mapPick||''))mapPick='mix'
for(let [id,name] of [...Object.values(MAPS).map(m=>[m.id,m.name]),['mix','Rotation']]){
 let b=document.createElement('button')
 b.innerHTML=(id==='mix'?Object.keys(MAPS):[id]).map(m=>'<img src="map-'+m+'.jpg" alt="" draggable="false">').join('')+'<span>'+name+'</span>';b.dataset.map=id;b.className=id==='mix'?'mix':''
 b.onclick=()=>{mapPick=id;save('map',id);rooms();sound('reload',.3,1.8)}
 $('maps').append(b)
}
function rooms(){
 let info=server?.rooms[mode],bots=mode==='bots',alone=mode==='practice',count=info?info.counts[0]+info.counts[1]:0,max=mode==='duel'?2:10
 $('seats').textContent=alone?'Just you':count+' / '+max+' playing';$('invite').hidden=alone
 for(const b of document.querySelectorAll('[data-mode]')){const i=server?.rooms[b.dataset.mode],n=i?i.counts[0]+i.counts[1]:0;b.lastElementChild.textContent=n?n+' playing':''}
 $('deploy').disabled=!server||joining||count>=max
 $('deploy').querySelector('span').textContent=joining?'Joining':count>=max?'Full':count?'Join match':'Deploy'
 // Whoever opens an empty room picks its map.
 let shown=count?info.mix?'mix':info.map:mapPick
 for(let b of $('maps').children){
  b.disabled=count>0;b.classList.toggle('selected',b.dataset.map===shown);b.setAttribute('aria-pressed',b.dataset.map===shown)
 }
 $('mapNote').textContent=count?'In progress on '+MAPS[info.map].name+(info.mix?'. Next map after this match.':'. Set by the first player.'):shown==='mix'?alone?'A random map each time.':'Random start, then a new map after every match.':MAPS[shown].blurb+'.'
 $('team').disabled=false
 $('level').disabled=!!(bots&&count)
 if(bots&&count)$('level').value=info.difficulty
 if(mode==='duel'&&count===1){$('team').value=info.counts[0]?1:0;$('team').disabled=true}
 {
  for(let i=0;i<2;i++)$('team').options[i+1].disabled=!!info&&info.counts[i]>=info.size
 }
 segments('team');segments('level')
}
function choose(m){
 mode=m
 for(let b of document.querySelectorAll('[data-mode]')){
  b.classList.toggle('selected',b.dataset.mode===m);b.setAttribute('aria-pressed',b.dataset.mode===m)
  b.onclick=()=>{if(!joining){choose(b.dataset.mode);sound('reload',.3,1.8)}}
 }
 const bots=m==='bots',alone=m==='practice'
 $('difficulty').hidden=!bots&&!alone
 $('level').innerHTML=(alone?['Off']:[]).concat('Easy','Normal','Hard').map((n,i)=>'<option value="'+(i-alone)+'">'+n+'</option>').join('')
 $('team').innerHTML=['Auto','Raiders','Wardens'].map((name,i)=>'<option value="'+(i-1)+'">'+name+'</option>').join('')
 $('level').value=alone&&!prefs.practice.bots?'-1':get('level')||'1'
 rooms()
}
choose(mode)
function clear(){
 keys.clear();press=shoot=zoom=showBoard=false;level=0;click=null
}
function panel(id){
 active=id;clear();free(false)
 $('overlay').hidden=!id
 for(let b of $('overlay').children)b.hidden=b.id!==id
 if(id&&document.pointerLockElement)document.exitPointerLock()
}
// The mouse can be let go without leaving the game. You keep moving, but can't look or shoot.
function free(on){loose=on;$('freeMouse').hidden=!on}
function release(){dragged=drag;drag=false;shoot=press=zoom=false;level=0;free(true);if(document.pointerLockElement)document.exitPointerLock()}
function relock(){
 free(false)
 // Where the browser never lends out the mouse, go back to aiming by dragging.
 if(dragged){drag=true;shoot=press=false;return}
 // Browsers refuse for a moment after Esc. Stay released then, rather than switching to drag aiming.
 const no=()=>{if(myId!=null&&!active&&!document.pointerLockElement)free(true)}
 try{$('view').requestPointerLock()?.catch(no)}catch{no()}
}
function capture(){
 if(document.pointerLockElement||drag)return
 try{
  let promise=$('view').requestPointerLock()
  promise?.catch(fallback)
 }catch{fallback()}
}
function fallback(){
 if(loose||active||myId==null&& !joining)return
 drag=true
 toast('Mouse capture unavailable. Drag to aim or use arrow keys. Press Esc for menu.',4500)
}
function resume(){
 panel('')
 if(r?.phase==='wait'){panel('waiting');return}
 capture()
}
function returnBack(){
 if(myId!=null&&r?.phase==='wait')panel('waiting')
 else if(myId!=null)panel('pause')
 else panel('')
}
$('settings').onclick=$('prefsPlay').onclick=()=>panel('options')
$('aimPlay').onclick=()=>{panel('aimBox');aim.show($('crossPlay'))}
$('closeAim').onclick=$('closeSettings').onclick=$('closeLink').onclick=returnBack
$('resume').onclick=$('ready').onclick=resume
function share(){
 let url=modeUrl||server?.url
 if(!url){toast('No Radmin address. Connect to Radmin VPN and restart the host.',4000);return}
 $('shareText').textContent='Send this '+modes[mode]+' link to a friend on the same Radmin VPN network. Keep the host running.'
 $('linkInput').value=url+'/?mode='+mode
 $('copy').firstChild.nodeValue='Copy link'
 panel('link')
}
$('invite').onclick=$('invitePlay').onclick=$('shareWait').onclick=$('address').onclick=share
$('linkInput').onclick=e=>e.target.select()
$('copy').onclick=async()=>{
 let input=$('linkInput');input.select()
 try{
  if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(input.value)
  else if(!document.execCommand('copy'))throw Error()
  $('copy').firstChild.nodeValue='Copied'
 }catch{toast('Press Ctrl+C to copy the selected address.')}
}
function lobby(){
 joining=false;myId=null;me=null;r=null;modeUrl='';players=[];lastInput=[];clear()
 panel('');if(document.pointerLockElement)document.exitPointerLock()
 air?.hush();$('menu').hidden=false;hud.reset();world?.reset();rooms();play()
}
$('leave').onclick=$('leaveWait').onclick=()=>{send({type:'leave'});lobby()}
function deploy(){
 if(!server||$('deploy').disabled)return
 audioInit();if(audioCtx)air??=new Ambience(audioCtx)
 const name=$('name').value.trim()||'Operator'
 save('name',name)
 const level=+$('level').value
 if((mode==='bots'||mode==='practice')&&level>=0)save('level',level)
 if(mode==='practice'){prefs.practice.bots=level>=0;store()}
 try{
  if(!world){world=new World($('view'));world.resize(prefs.resolution/100);world.onbolt=s=>air?.thunder(s);world.finale.cover=$('cinema');world.finale.oncue=k=>air?.cue(k);world.finale.onblast=()=>air?.cue('blast')}
 }catch(e){console.error(e);toast('WebGL 2 unavailable. Enable graphics acceleration in Edge or Chrome.',5500);return}
 joining=true;rooms();document.activeElement?.blur()
 if(mode==='bots'||mode==='practice'||server.rooms[mode].counts.some(Boolean))capture()
 send({type:'join',mode,map:mapPick,name,team:+$('team').value,level,practice:mode==='practice'?prefs.practice:undefined})
}
$('deploy').onclick=deploy
// Practice switches in the match menu.
function drill(k){
 prefs.practice[k]=!r.free[k];store();send({type:'practice',set:{[k]:prefs.practice[k]}});sound('reload',.5,1.6)
 if(active!=='pause')toast(drills[k][0]+(prefs.practice[k]?' on':' off'),1200)
}
for(const [k,[name,about]] of Object.entries(drills)){
 const b=document.createElement('button');b.className='switch';b.dataset.drill=k;b.setAttribute('role','switch');b.innerHTML='<span>'+name+'<small>'+about+'</small></span><i></i>';b.onclick=()=>drill(k);$('drills').append(b)
}
function drillState(){
 $('drills').hidden=!r.free;$('invitePlay').hidden=!!r.free;$('pauseLabel').textContent=r.free?'Practice':'Match in progress';$('leave').textContent=r.free?'Leave practice':'Leave match'
 if(r.free)for(const b of $('drills').children){b.setAttribute('aria-checked',!!r.free[b.dataset.drill]);b.disabled=b.dataset.drill==='attack'&&!r.free.bots}
}
// The host also gets a Dev tab here, which opens at any time.
function shop(page='buy'){
 if(!me||r.phase==='event')return
 if(!canBuy()||!me.alive){if(!inventory.dev)return;page='dev'}
 send({type:'shop'});loadout.column=null;panel('shop');shopPage(page);warm()
}
function shopPage(page){
 const dev=page==='dev';shopping=page;$('shop').classList.toggle('dev',dev);document.querySelector('.buyMenu').hidden=dev;$('devShop').hidden=!dev;$('shopTitle').textContent=dev?'DEV':'BUY MENU'
 if(dev)inventory.bench($('devShop'),true);shopState()
}
function shopState(){
 loadout.shop(me,r.free?Infinity:r.left)
 for(const b of $('shopTabs').children){b.setAttribute('aria-pressed',b.dataset.shop===shopping);b.disabled=b.dataset.shop==='buy'&&(!canBuy()||!me.alive)}
 if(shopping==='dev')inventory.tools(r)
}
for(const b of $('shopTabs').children)b.onclick=()=>{shopPage(b.dataset.shop);sound('reload',.3,1.8)}
// Gets your buy menu's weapons ready while there is time to spare.
let warmed=''
function warm(){
 const set=loadout.sets[me.team],worn=inventory.data?.equipped||{},key=me.team+JSON.stringify([set,worn]);if(warmed===key)return
 warmed=key;world.warm(['hands',...set.pistol,'knife',...set.rifle,...set.mid,...NADES.filter(id=>(GUNS[id].team??me.team)===me.team)].map(g=>[g,SKINS[worn[g]]?worn[g]:'']))
}
const later=(s,...a)=>setTimeout(()=>{if(me?.alive)sound(a[0],a[1],a[2],null,a[3])},s*1000)
// A shot's sound. from is null for your own.
function bang(g,from){
 const name=gunSound(g.id,Math.random()*2|0),rate=.985+Math.random()*.03
 if(!from||!me)sound(name,.68,rate)
 else{
  // Air takes the edge off far shots, and walls take off more.
  const d=dist(me,from),blocked=d>1&&blockRay(MAPS[r.map],{x:me.x,y:me.y+1.5,z:me.z},{x:from.x-me.x,y:0,z:from.z-me.z},1)<1
  sound(name,.62*Math.min(.9,6/(d+3))*(blocked?.8:1),rate,from,0,blocked?Math.max(900,3200-d*40):18000/(1+d*.06))
 }
 if(!from&&(g.pump||g.bolt)){later(g.delay*(g.pump?.36:.3),gunSound(g.id,'back'),.8,1);later(g.delay*(g.pump?.58:.5),gunSound(g.id,'home'),.9,1)}
}
function event(e){
 const self=e.id===myId
 hud.event(e,me,players)
 if(e.kind==='shot'){
  const g=GUNS[e.gun],from=self?null:e.o,shown=self&&!e.extra&&!e.melee&&trigger.confirm(g)
  world.fire(e,self,shown)
  if(e.melee){sound(noise(e.heavy?'stab':'slash'),.6,.95+Math.random()*.1,from);if(e.solid)sound(noise('scrape'),.6,.95+Math.random()*.1,from);else if(e.victim!=null)sound(noise('cut'),.7,1,from)}
  else if(!e.extra&&!shown)bang(g,from)
  if(self){
   if(e.kill&&e.head)sound('headshot',HEADSHOT)
   else if(e.victim!=null)sound('reload',e.kill?.78:.34,e.kill?1.7:2.2)
  }
 }
 if(e.kind==='blast')sound('blast',.89)
 if(e.kind==='toss'){world.toss(e,self);sound(noise('throw'),.6,1,self?null:e)}
 if(e.kind==='clink')sound(noise('bounce'),.8*e.v+.12,.94+Math.random()*.12,e)
 if(e.kind==='boom'){world.blast(e,true);sound('blast',1.1,1.25,e)}
 if(e.kind==='pop'){world.blast(e,false);sound(noise('flashbang'),1.1,1,e);if(players.find(p=>p.id===myId)?.blind>.8)sound('beep',.16,2.6,null,1.6)}
 if(e.kind==='fog')sound(noise('smoke'),.9,1,e)
 if(e.kind==='ignite')sound(noise('ignite'),1,.96+Math.random()*.08,e)
 if(e.kind==='douse')sound(noise('douse'),.9,1,e)
 if(e.kind==='drop')later(.4,noise('clatter'),self?.4:.6,1)
 if(e.kind==='hit'&&(self||e.victim===myId)&&(e.kill||!GUNS[e.gun].fire))sound('reload',e.kill?.78:.34,e.kill?1.7:2.2)
 if(e.kind==='reload'&&!self){const q=players.find(p=>p.id===e.id);if(q&&shots.includes(q.gun))sound(gunSound(q.gun,'out'),.8,1,e)}
 if(e.kind==='step')footstep(e,self)
 if(e.kind==='plant'||e.kind==='go')sound('beep',.18,e.kind==='go'?1.25:1,null,.16)
 if(e.kind==='take')sound('reload',.7,1.1,self?null:e)
 if(e.kind==='end')sound('reload',.46,.65)
}
function state(m){
 if(myId==null)return
 const prev=r?.phase
 r=m.r;players=m.players;playback.push(r.t,players,performance.now())
 let p=players.find(p=>p.id===myId)
 if(!p)return
 let fresh=!me||m.events.some(e=>e.kind==='round')
 if(fresh){
  yaw=p.yaw;pitch=p.pitch;lastInput=[];bank=0;spec=0;world.reset();hud.reset();trigger.reset();me={...p};warm()
 }
 if(p.reload&&me?.gun===p.gun&&!fresh){
  const duration=GUNS[p.gun].reload
  const before=me.reload?1-me.reload/duration:0,now=1-p.reload/duration
  for(const [at,volume,part] of cues(p.gun,p.bag[GUNS[p.gun].slot].ammo===0))
   if(before<at&&now>=at)sound(gunSound(p.gun,part),volume)
 }
 if(!fresh&&p.pin&&!me.pin)sound(noise('pin'),.6)
 if(!fresh&&me.gun!==p.gun)lastSlot=GUNS[me.gun].slot
 // Back on your feet in practice, facing the way the server put you.
 if(m.events.some(e=>e.kind==='back'&&e.id===myId)){yaw=p.yaw;pitch=p.pitch;lastInput=[];spec=0;hud.killer=''}
 if(!p.alive||p.reload||me&&me.gun!==p.gun){if(GUNS[p.gun].scope||GUNS[me?.gun]?.scope){if(level||p.reload)zoom=false;level=0}}
 me={...p}
 lastInput=lastInput.filter(i=>i.seq>p.seq)
 if(canMove()&&me.alive)for(let i of lastInput)walk(me,i,MAPS[r.map])
 me.yaw=yaw;me.pitch=pitch
 if(r.phase==='wait'&&prev!=='wait'){
   $('waitLabel').textContent=modes[mode]+'  /  '+MAPS[r.map].name;panel('waiting')
 }else if(prev==='wait'&&r.phase==='buy')shop()
 if(active==='shop'){
  if(shopping==='buy'&&(!canBuy()||!me.alive))panel('pause')
  else shopState()
 }
 if(active==='pause')drillState()
 if(!prev&&r.phase!=='wait'&&!document.pointerLockElement&&!active&&!drag&&!loose)setTimeout(()=>{if(myId!=null&&!active&&!document.pointerLockElement&&!drag&&!loose)panel('pause')},350)
 if(r.phase==='event'&&prev!=='event'){const kept=loose;panel('');if(kept)free(true);else if(prev)capture()}
 for(let e of m.events)event(e)
}
function connect(){
 if(location.protocol==='file:'){toast('Run Play.cmd to start the server first.',15000);return}
 ws=new WebSocket('ws://'+location.host+'/play')
 ws.onopen=()=>{
  send({type:'hello',token})
  send({type:'ping',t:performance.now(),ms:ping})
 }
 ws.onclose=()=>{
  server=null;inventory.offline()
  if(myId!=null||joining){lobby();toast('Connection lost. Reconnecting to host.')}
  $('status').textContent='Reconnecting';$('dot').classList.remove('ok');$('ip').textContent='Offline';$('ping').textContent='—';rooms()
  setTimeout(connect,1800)
 }
 ws.onmessage=({data})=>{
  const m=JSON.parse(data)
  switch(m.type){
   case 'lobby':
    server=m;$('dot').classList.add('ok');$('status').textContent=m.url?'Radmin VPN':'Local only'
    $('ip').textContent=m.url?m.url.slice(7):location.host;rooms();break
   case 'locker':inventory.update(m);break
   case 'dev':inventory.workshop();break
   case 'drop':inventory.drop(m);break
   case 'songs':tunes.found(m);break
   case 'song':tunes.named(m);break
   case 'error':lobby();toast(m.message);break
   case 'joined':
    myId=m.id;modeUrl=m.url;joining=false;seq=0;r=null;me=null;playback.reset();trigger.reset();reader.r=null;lastInput=[];bank=0;last=performance.now()
    $('menu').hidden=true;hush();panel('');hud.reset();break
   case 'state':{const full=reader.read(m);if(full)state(full);break}
   case 'ended':lobby();toast('The live event ended the match. Thanks for playing.',5000);break
   case 'pong':ping=Math.round(performance.now()-m.t);$('ping').textContent=ping+' ms';break
  }
 }
}
play();connect()
setInterval(()=>send({type:'ping',t:performance.now(),ms:ping}),1800)
document.addEventListener('pointerlockchange',()=>{
 locked=!!document.pointerLockElement
 if(locked){drag=false;free(false);if(active||myId==null&&!joining)document.exitPointerLock()}
 else if(!active&&!loose&&myId!=null&&r?.phase!=='wait')panel('pause')
})
document.addEventListener('pointerlockerror',fallback)
addEventListener('blur',clear)
addEventListener('contextmenu',e=>{if(myId!=null)e.preventDefault()})
addEventListener('mousemove',e=>{
 if(myId==null||active||!locked&&!(drag&&e.buttons))return
 const s=prefs.sensitivity*.000022*(zoom?world?.scoped?GUNS[me?.gun]?.scope==='optic'?.5:level===2?.14:.38:.69:1)
 yaw+=e.movementX*s;pitch=clamp(pitch-e.movementY*s,-1.5,1.5)
})
addEventListener('mousedown',e=>{
 if(myId==null||active||!me)return
 // This click only takes the mouse back. It never shoots, aims or switches who you watch.
 if(!locked&&!drag){relock();return}
 if(!me.alive&&e.button===0){spec++;return}
 // The exact aim at the click goes along with it, since the next input can be up to a sixtieth of a second later.
 if(e.button===0){press=shoot=true;click=[+yaw.toFixed(5),+pitch.toFixed(5),+playback.view.toFixed(3)]}
 // Scopes stay up after a click. Snipers have two steps. Everything else aims while you hold.
 const lens=GUNS[me.gun].scope
 if(e.button===2&&lens){if(!me.reload&&isLive()){level=(level+1)%(lens==='sniper'?3:2);zoom=level>0;sound(noise('pin'),.18,1.5)}}
 else if(e.button===2)zoom=true
})
addEventListener('mouseup',e=>{if(e.button===0)shoot=false;if(e.button===2&&!level)zoom=false})
addEventListener('wheel',e=>{
 if(!me?.alive||active||loose||!e.deltaY)return
 const have=[1,2,3,4,5].filter(s=>me.bag[s]||s===5&&Object.values(me.nades).some(Boolean)),n=have.indexOf(GUNS[me.gun].slot)
 send({type:'action',what:have[(n+(e.deltaY>0?1:-1)+have.length)%have.length]})
})
addEventListener('keydown',e=>{
 if(e.repeat)return
 let k=e.code
 if(k==='Escape'){
  if(['options','link','aimBox'].includes(active))returnBack()
  else if(active==='shop'||active==='pause')resume()
  else if(myId!=null&&!locked&&!active)panel('pause')
  return
 }
 if(myId==null){
  if(!active&&k==='Enter'&&!$('play').hidden&&['INPUT','BODY'].includes(document.activeElement.tagName))deploy()
  return
 }
 if(e.target.tagName==='INPUT'&&active==='shop')return
 if(k==='KeyB'&&active==='shop'){resume();return}
 if(active==='shop'&&shopping==='buy'&&/^Digit[1-9]$/.test(k)){loadout.key(+k[5]);shopState();return}
 if(active)return
 if(['Tab','Space'].includes(k))e.preventDefault()
 if(k===prefs.lockKey){e.preventDefault();if(loose)relock();else if(locked||drag)release();return}
 keys.add(k)
 if(k==='Tab')showBoard=true
 if(k==='KeyM'){prefs.muted=!prefs.muted;store();toast(prefs.muted?'Effects muted':'Effects on',1200)}
 if(k==='KeyN'&&r?.free)drill('bots')
 if(k==='KeyB'){if(canBuy()||inventory.dev)shop();else toast('Buy phase starts next round.',1500)}
 if(k==='KeyF'&&me?.alive)world?.view.inspect()
 let action={KeyR:'reload',Digit1:1,Digit2:2,Digit3:3,Digit4:4,Digit5:5,KeyG:'drop',Digit6:6,Digit7:7,Digit8:8,Digit0:0,Digit9:9,KeyH:9,KeyQ:lastSlot===6?9:lastSlot}[k]
 if(action!==undefined)send({type:'action',what:action})
})
addEventListener('keyup',e=>{keys.delete(e.code);if(e.code==='Tab')showBoard=false})
addEventListener('resize',()=>{world?.resize();hud.resize()})
function frame(now){
 requestAnimationFrame(frame)
 if(r?.phase==='wait'&&now-last<100)return
 let dt=Math.max(.001,Math.min((now-last)/1000,.13));last=now
 if(!me||!world||!r)return
 const down=k=>keys.has(k)?1:0
 let mask=down('KeyW')+2*down('KeyS')+4*down('KeyA')+8*down('KeyD')+16*(down('ShiftLeft')||down('ShiftRight'))+32*down('KeyC')+64*down('Space')
 yaw+=dt*2*(down('ArrowRight')-down('ArrowLeft'))
 pitch=clamp(pitch+dt*1.6*(down('ArrowUp')-down('ArrowDown')),-1.5,1.5)
 let frames=[]
 bank+=dt;playback.step(performance.now(),dt);const seen=+playback.view.toFixed(3)
 while(bank>=STEP){
  bank-=STEP
  if(!me.alive||r.phase==='event')continue
  let flags=((shoot||press)?1:0)+2*down('KeyE')+(zoom?4:0)
  const shot=press&&click;press=false;click=null;seq++
  // Send a fresh jump edge on each landing, including to older hosts.
  const buttons=me.ground?mask:(mask&~64)
  let q={yaw,pitch,keys:buttons,zoom,seq}
  frames.push([seq,+yaw.toFixed(5),+pitch.toFixed(5),buttons,flags,seen,...(shot||[])])
  lastInput.push(q);if(lastInput.length>90)lastInput.shift()
  lastMove=q;if(canMove())walk(me,q,MAPS[r.map])
  const g=GUNS[me.gun];if(trigger.step(STEP,me,g,!!(flags&1),isLive()&&!(flags&2),now)){world.view.fire({gun:me.gun},g);bang(g,null)}
 }
 if(frames.length)send({type:'input',frames})
 me.yaw=yaw;me.pitch=pitch;me.zoom=zoom&&isLive()&&!me.reload;me.close=level===2
 // Your own recoil is worked out here, so it shows with the shot and not a round trip later.
 me.rx=trigger.aim.rx;me.ry=trigger.aim.ry
 const people=playback.show(players,myId)
 let mates=people.filter(q=>q.alive&&q.team===me.team)
 // Carry your own move on to this very frame, so the view glides on screens faster than 60 Hz.
 let own=me;if(me.alive&&lastMove&&canMove()){own={...me};walk(own,{...lastMove,yaw,keys:lastMove.keys&~64},MAPS[r.map],bank)}
 let view=me.alive?own:mates[spec%mates.length]||me
 if(r.fires?.length&&now>crackle){crackle=now+1450;for(const f of r.fires)if(f.end-r.t>.5)sound(noise('burn'),1,.94+Math.random()*.12,f)}
 if(r.phase==='armed'&&now>lastBeep){
  lastBeep=now+clamp(r.left*47,170,1070);sound('beep',.31,1.2,r.bomb,.086)
 }
 if(audioCtx){air??=new Ambience(audioCtx);air.set(r.map,r.air);air.tick(dt,prefs.muted?0:prefs.volume*.012,r.phase==='event')}
 world.draw(view,people,r,dt,prefs,now/1000)
 $('hud').style.visibility=r.phase==='event'?'hidden':'';if(r.phase!=='event')hud.draw(me,view,people,r,prefs,showBoard,world,now,mode,ping)
}
requestAnimationFrame(frame)

