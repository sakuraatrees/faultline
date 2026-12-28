import {World} from './world.mjs'
import {initUI,icon,$} from './ui.mjs'
import {STEP,walk,clamp,GUNS,dist,blockRay} from './sim.mjs'
import {Mixer,clip,footing,struck,passed,TAKES} from './audio.mjs'
import {Settings,cleanPrefs,TURN,LOBBY,showpiece} from './settings.mjs'
import {hint} from './controls.mjs'
import {Hud} from './hud.mjs'
import {MAPS,enlist} from './maps.mjs'
import {THEMES,read,build,tidy} from './mapfile.mjs'
import {Maker,thumb} from './editor.mjs'
import {Inventory} from './inventory.mjs'
import {Hall} from './hall.mjs'
import {festive} from './climate.mjs'
import {decorate} from './festive.mjs'
import {Loadout} from './loadout.mjs'
import {cues} from './viewmodel.mjs'
import {WORK} from './work.mjs'
import {Crosshair,CROSS,cleanCross} from './crosshair.mjs'
import {SKINS} from './skins.mjs'
import {NADES,canZoom} from './weapons.mjs'
import {Tunes} from './tunes.mjs'
import {Mouse} from './mouse.mjs'
import {Ambience} from './ambience.mjs'
import {Unpacker,Playback,Trigger,footfall} from './net.mjs'
import {decode,WIRE} from './wire.mjs'
import {SORTIES,RUN} from './sorties.mjs'
import {SOLO,dial} from './link.mjs'
initUI()
const hud=new Hud($('hud')),keys=new Set(),modes={duel:'1v1',squad:'5v5',bots:'Bot match',practice:'Practice'}
let mode=new URLSearchParams(location.search).get('mode')
// The website version has no multiplayer, so those modes are crossed out.
const shut=id=>SOLO&&(id==='duel'||id==='squad')
document.body.classList.toggle('solo',SOLO)
if(!Object.hasOwn(modes,mode)||shut(mode))mode=SOLO?'bots':'duel'
// Whether to look for an open match or make a private lobby, and the code of a lobby to join instead.
let privy=false,ticket=''
const cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5)
// An invite carries the code after a #, which browsers never send to a web server, and it is taken off the address at once.
function claim(){const c=!SOLO&&/^#code=(\w{5})$/.exec(location.hash);if(c){ticket=cleanCode(c[1]);history.replaceState(null,'',location.pathname+location.search)}return !!c}
claim()
const get=k=>{try{return localStorage.getItem('fl.'+k)}catch{return null}}
function save(k,v){try{localStorage.setItem('fl.'+k,v)}catch{}}
let prefs={}
// Practice options, in the order they are listed in the match menu. Key N switches bots.
const drills={bots:['Bots','Five opponents walk the map.'],attack:['Bots shoot','Off makes them stand still.'],damage:['Take damage','Off means you can\'t be hurt.'],ammo:['Endless ammo','Grenades refill too.'],path:['Grenade path','Shows the throw while the pin is out.']}
try{Object.assign(prefs,JSON.parse(get('settings'))||{})}catch{}
// The old crosshair setting was only a size.
if(!prefs.cross&&prefs.crosshair)prefs.cross={...CROSS,size:CROSS.size*prefs.crosshair/100,thick:CROSS.thick*prefs.crosshair/100}
prefs=cleanPrefs(prefs)
prefs.practice={...Object.fromEntries(Object.keys(drills).map(k=>[k,true])),...prefs.practice}
delete prefs.crosshair;prefs.cross=cleanCross(prefs.cross)
let inside='',server=null,ws=null,ping=0,joining=false,myId=null,modeUrl='',world,me=null,r=null,players=[],seq=0,lastInput=[],yaw=0,pitch=0,zoom=false,shoot=false,press=false,showBoard=false,spec=0,last=performance.now(),bank=0
const reader=new Unpacker(),playback=new Playback(),trigger=new Trigger()
let air=null,shopping='buy',active='',lastSlot=3,noticeTimer,lastBeep=0,lastMove=null,visit=0,click=null,level=0,crackle=0,brass=0,due=0,rate=60
// Keys switched on by a press, for people who prefer that to holding.
const latched={crouch:false,walk:false},bound=(id,code)=>prefs.binds[id].includes(code),holding=id=>prefs.binds[id].some(k=>k&&keys.has(k))
const mixer=new Mixer(prefs)
const send=m=>{if(ws?.readyState===1)ws.send(JSON.stringify(m))}
const isLive=()=>r?.phase==='live'||r?.phase==='armed',canMove=()=>isLive()||r?.phase==='over',canBuy=()=>r?.phase==='buy'||!!r?.free
function toast(message,t=2600){$('toast').textContent=message;$('toast').hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('toast').hidden=true,t)}
// Old name kept short: sound(name,volume,options), see play in audio.mjs.
const sound=(name,vol,o)=>mixer.play(name,vol,o),ui=(name,vol=.6,rate=1)=>mixer.play(name,vol,{rate,to:'ui'})
const wall=from=>dist(me,from)>1&&blockRay(MAPS[r.map],{x:me.x,y:me.y+1.5,z:me.z},{x:from.x-me.x,y:0,z:from.z-me.z},1)<1
// A sound from somewhere else fades with distance and goes dull behind walls.
function place(name,vol,from,o={}){if(!me)return;const d=dist(me,from),b=wall(from);mixer.play(name,vol*Math.min(.83,5/(d+2))*(b?.75:1),{from,tone:b?Math.max(700,2600-d*40):d>14?18000/(1+d*.05):0,send:.08,...o})}
const near=(name,vol,from,o)=>from?place(name,vol,from,o):sound(name,vol,o)
// Footsteps suit the surface, fade with distance and sound dull through walls. Landing from a jump is louder and deeper.
let foot=0
function footstep(e,self){
 const v=e.v||1,on=footing(MAPS[r.map],e,r.air?.weather);foot=(foot+1+(Math.random()*(TAKES-1)|0))%TAKES
 const id=v>1?'land-'+on:'step-'+on+':'+foot,rate=.95+Math.random()*.1
 if(self||!me){sound(id,(self?.27:.61)*v*(self&&v>1?1.35:1),{rate,send:.05});return}
 const map=MAPS[r.map],d=dist(me,e),blocked=wall(e),k=footfall(d,map,v)*(blocked?.7:1)
 if(k>.004)sound(id,.74*k,{rate,from:e,tone:blocked?1100:15000/(1+d*.12),send:.07})
}
// How loud your headshot kill sound is before its slider, 1 being the file as it is.
const HEADSHOT=.24
const store=()=>save('settings',JSON.stringify(prefs))
// Menu music. It plays only on the menu, rests a second after each run, and fades out when you join.
// Browsers hold sound back until the first click or key.
const trailer=$('trailer'),film=$('film')
const music=new Audio('sedated.mp3');music.preload='auto'
let rest=0,fade=0,begun=false
const loud=()=>(prefs.music/100)**1.5
function play(){
 if(trailer.open||myId!=null||joining||prefs.musicOff||!prefs.music||rest)return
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
const tunes=new Tunes({send,toast,volume:()=>prefs.music,save(song,recent){prefs.song=song;prefs.recent=recent;store()},playing(){begun=true;if(trailer.open)tunes.pause();else if(myId!=null||joining)tunes.stop()},
 restart(){clearTimeout(rest);rest=0;if(tunes.song&&(prefs.musicOff||!prefs.music)){prefs.musicOff=false;prefs.music||=35;speaker();store()}play()},wake:()=>play()},prefs.song,prefs.recent)
const quiet=()=>{music.pause();tunes.pause()}
// Only fetch the movie on demand. Closing it also stops any outstanding download.
$('watchTrailer').onclick=()=>{
 trailer.showModal();quiet()
 $('filmError').hidden=true
 film.src='faultline-trailer.mp4'
 film.play().catch(()=>{}) // Native controls remain available if autoplay is blocked.
}
film.onerror=()=>{if(trailer.open)$('filmError').hidden=false}
$('closeTrailer').onclick=()=>trailer.close()
trailer.onclick=e=>{if(e.target===trailer)trailer.close()}
trailer.onclose=()=>{
 if(trailer.open)return
 film.pause();film.removeAttribute('src');film.load();play()
}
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
for(const k of ['pointerdown','keydown'])addEventListener(k,e=>{if(!begun&&!e.target.closest?.('#volume,#tunes,#watchTrailer'))play()})
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Use F11 to toggle fullscreen.'))}
for(const k of ['pointerdown','keydown'])document.addEventListener(k,()=>mixer.start())
addEventListener('focus',()=>mixer.focus(true));addEventListener('blur',()=>mixer.focus(false))
$('name').value=get('name')||'Ranger'
{const key=/^#dev=(.{24,200})$/.exec(location.hash)?.[1];if(key){save('dev',key);history.replaceState(null,'',location.pathname+location.search)}}
const inventory=new Inventory(send,ui,toast,resume)
const loadout=new Loadout(inventory,send,ui,toast)
const aim=new Crosshair(prefs.cross,v=>{prefs.cross=v;store()},toast)
const keyed=id=>hint(prefs.binds,id)
hud.key=id=>keyed(id).toUpperCase()
// Puts changed settings to work.
function changed(list){
 store();const any=(...k)=>k.some(n=>list.includes(n))
 if(any('volume','effects','ambience','headshot','interface','muted','background'))mixer.apply()
 if(any('music')){prefs.musicOff=!prefs.music;speaker();if(prefs.musicOff)quiet();else{music.volume=loud();tunes.level(prefs.music);play()}}
 if(any('resolution','shadows','filter','detail','bright','gunFov'))world?.graphics(prefs)
 if(any('aa')&&world)toast('Anti-aliasing changes when you reload the page.',2600)
 if(any('hud'))hud.resize(prefs.hud)
 if(list.some(k=>k.startsWith('lobby')))dressMenu()
 if(any('crouchToggle','walkToggle'))latched.crouch=latched.walk=false
 for(const k in latched)if(any(k))latched[k]=false
}
hud.resize(prefs.hud)
const settings=new Settings(prefs,{changed,sound:n=>ui(n),toast,cross:home=>aim.show(home)})
inventory.onupdate=m=>{loadout.update(m);links()}
const tab=id=>document.querySelector('[data-tab='+id+']')
tab('aim').addEventListener('click',()=>aim.show($('crossHome')))
$('gunCard').onclick=()=>tab('armory').click();$('caseCard').onclick=()=>tab('locker').click();$('mapCard').onclick=()=>tab('play').click()
// A link to a mode opens straight on it.
if(new URLSearchParams(location.search).has('mode'))tab('play').click()
if(festive())decorate($('menu'),()=>prefs.lobbyXmas&&!$('menu').hidden&&$('menu').dataset.page==='home')
// The main menu's own settings, opened from its bottom left corner.
for(const row of LOBBY)if(row[0]!=='lobbyXmas'||festive())settings.row($('lobbyRows'),row)
settings.sync()
function lobbyPanel(on){$('lobby').hidden=!on;$('lobbyOpen').setAttribute('aria-expanded',on);if(!on)$('lobbyOpen').focus()}
$('lobbyOpen').onclick=()=>{lobbyPanel($('lobby').hidden);ui('tick')};$('lobbyClose').onclick=()=>lobbyPanel(false);$('lobbyReset').onclick=()=>settings.plain()
$('lobby').addEventListener('keydown',e=>{if(e.code==='Escape'){e.stopPropagation();lobbyPanel(false)}})
let hall=null;const side=Math.random()*2|0
// Puts the chosen background, blur and decorations on the main menu.
function dressMenu(){
 const m=$('menu'),xmas=!!festive()&&prefs.lobbyXmas,map=prefs.lobbyMap!=='auto'?prefs.lobbyMap:xmas?'winterfest':''
 m.classList.toggle('festive',xmas);m.classList.toggle('picked',!!map);m.style.setProperty('--lobby',map?'url(map-'+map+'.jpg)':'none')
 m.style.setProperty('--blur',{off:0,light:3,strong:7}[prefs.lobbyBlur]??(xmas?3:7));hall?.dress(xmas);links()
}
// The home page: your equipped skin and any cases waiting.
function links(){
 const d=inventory.data;if(!d)return
 const gun=showpiece(d.equipped,prefs),skin=SKINS[d.equipped[gun]],key=gun+skin?.id
 if(links.key!==key){links.key=key;$('gunCard').querySelector('.shot').replaceChildren(inventory.picture(gun,skin?.id||''));$('gunCard').querySelector('b').textContent=skin?.name||GUNS[gun].name;$('gunCard').querySelector('em').textContent=skin?GUNS[gun].name:'Default finish'}
 if(inventory.studio){if(!hall){hall=new Hall($('agent'),inventory.studio,()=>!trailer.open&&!$('menu').hidden&&!$('home').hidden&&$('overlay').hidden&&$('drop').hidden);hall.dress(!!festive()&&prefs.lobbyXmas)}}else $('menu').classList.add('plain')
 const pick=['raider','warden'].indexOf(prefs.lobbyTeam),team=pick<0?GUNS[gun].team??side:pick,gloves=SKINS[d.equipped.hands]?d.equipped.hands:'',look=team+key+gloves;if(hall&&links.look!==look){links.look=look;hall.show({team,gun,skin:skin?.id||'',gloves})}
 const n=Object.values(d.cases).reduce((a,b)=>a+b,0);$('caseCard').querySelector('b').textContent=n?n+' to open':'Free case';$('caseCard').querySelector('em').textContent=n?'Earned in matches':'Open as many as you like'
 const xmas=festive()&&d.cases.holiday||0;$('caseCard').querySelector('small').textContent=xmas?'Merry Christmas!':'Cases';if(xmas){$('caseCard').querySelector('b').textContent=xmas+' Holiday Case'+(xmas>1?'s':'');$('caseCard').querySelector('em').textContent=n>xmas?'And '+(n-xmas)+' more to open':'Win rounds on Winterfest for more'}
}
dressMenu()
// Buttons standing in for a drop-down, one per choice.
function segments(id){
 const from=$(id),box=document.querySelector('[data-for='+id+']')
 box.replaceChildren(...[...from.options].map(o=>{
  const b=document.createElement('button');b.textContent=o.textContent;b.dataset.value=o.value;b.disabled=from.disabled||o.disabled;b.setAttribute('aria-pressed',from.value===o.value)
  b.onclick=()=>{from.value=o.value;segments(id);ui('tick')};return b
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
if(!Object.hasOwn(MAPS,mapPick||'')&&!/^c[a-f0-9]{12}$/.test(mapPick||''))mapPick='mix'
// The Maps page. Test plays go through practice, and you come back to the editor afterwards.
const maker=new Maker({send,ui,toast,token:()=>token,author:()=>$('name').value.trim(),left(){if(world)world.sky.key=''},play(id){if(joining||!server)return;maker.scout?.rest();if(world)world.sky.key='';choose('practice');deploy(id)}})
for(const b of document.querySelectorAll('#menu nav button'))b.addEventListener('click',()=>maker.shown(b.dataset.tab==='maker'))
// Player maps in the map picker.
function ownMaps(open){$('maps').hidden=open;$('ownMaps').hidden=!open;if(open)ownList()}
function ownList(){
 const box=$('ownMaps');box.replaceChildren();const top=document.createElement('div');top.className='ownTop';const back=document.createElement('button');back.className='outline';back.innerHTML=icon('back')+'All maps';back.onclick=()=>{ownMaps(false);ui('tick')}
 const make=document.createElement('button');make.className='outline';make.innerHTML=icon('pen')+'Make a map';make.onclick=()=>{tab('maker').click();ui('tick')};const h=document.createElement('h3');h.textContent='Player maps';top.append(back,h,make);const g=document.createElement('div');g.className='mapCards';box.append(top,g)
 if(!maker.list.length){const p=document.createElement('p');p.className='none';p.textContent='Nobody has shared a map on this host yet.';g.replaceWith(p)}
 for(const m of maker.list){const b=document.createElement('button'),n=document.createElement('b'),s=document.createElement('small');b.className='mapCard face';b.dataset.map=m.id;n.textContent=m.name;s.textContent='By '+m.by;b.append(maker.card(m.id),n,s);b.setAttribute('aria-pressed',m.id===mapPick);b.onclick=()=>{mapPick=m.id;save('map',m.id);rooms();ownList();ui('tick')};g.append(b)}
}
const known=id=>id==='mix'||mapPick!==id||MAPS[id]&&!MAPS[id].own||maker.list.some(m=>m.id===id)
maker.watchers.add(()=>{if(!known(mapPick))mapPick='mix';rooms();if(!$('ownMaps').hidden)ownList()})
// What the menu says about a map, whether or not this browser has it yet.
const about=id=>{const m=maker.list.find(q=>q.id===id)||MAPS[id];return m&&(m.own||m.theme!==m.id)?{name:m.name,note:'By '+(m.by||'a player')+', '+THEMES[m.theme].name+' theme',scene:m.theme}:{name:MAPS[id]?.name||'Player map',note:MAPS[id]?.blurb||'Made by a player',scene:MAPS[id]?id:'relay'}}
for(let [id,name] of [...Object.values(MAPS).map(m=>[m.id,m.name]),['mix','Rotation']]){
 let b=document.createElement('button')
 b.innerHTML=(id==='mix'?Object.keys(MAPS):[id]).map(m=>'<img src="map-'+m+'.jpg" alt="" draggable="false">').join('')+'<span>'+name+'</span>';b.dataset.map=id;b.className=id==='mix'?'mix':''
 b.onclick=()=>{mapPick=id;save('map',id);rooms();ui('tick')}
 $('maps').append(b)
}
{const b=document.createElement('button');b.className='ownTile';b.dataset.map='own';b.innerHTML='<i>'+icon('pen')+'</i><span>Player maps</span>';b.onclick=()=>{ownMaps(true);ui('tick')};$('maps').append(b)}
function rooms(){
 const byCode=ticket.length===5&&mode!=='practice',fresh=privy||byCode
 let info=fresh?null:server?.rooms[mode],bots=mode==='bots',alone=mode==='practice',count=info?info.counts[0]+info.counts[1]:0,max=mode==='duel'?2:10,none=count>=max||info?.open===false
 $('seats').textContent=alone?'Just you':byCode?'':privy?'Only people with the code can join':count+' / '+max+' playing';$('invite').hidden=alone||SOLO
 for(const b of document.querySelectorAll('[data-mode]')){const n=server?.rooms[b.dataset.mode]?.total||0;b.lastElementChild.textContent=n?n+' playing':'';b.disabled=shut(b.dataset.mode);b.classList.toggle('shut',b.disabled)}
 $('deploy').disabled=!server||joining||none
 $('deploy').querySelector('span').textContent=joining?'Joining':none?'Full':count?'Join match':byCode?'Join lobby':privy&&!alone?'Create lobby':'Go'
 $('lobbyPick').hidden=alone;for(const b of document.querySelectorAll('[data-lobby]'))b.setAttribute('aria-pressed',!byCode&&(b.dataset.lobby==='private')===privy)
 // Whoever opens an empty room picks its map.
 let shown=count?info.mix?'mix':info.map:mapPick
 for(let b of $('maps').children){
  const on=b.dataset.map===(shown!=='mix'&&(!MAPS[shown]||MAPS[shown].own)?'own':shown);b.disabled=count>0;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)
 }
 $('mapNote').textContent=byCode?'Joins lobby '+ticket+'. Its mode and map are already set.':count?'In progress on '+info.name+(info.mix?'. Next map after this match.':'.'):shown==='mix'?alone?'A random map each time.':'Random start, then a new map after every match.':(about(shown).scene===shown?'':about(shown).name+'. ')+about(shown).note+'.'
 const next=shown==='mix'?festive()?'winterfest':'relay':about(shown).scene,card=$('mapCard');$('menu').style.setProperty('--scene','url(map-'+next+'.jpg)');card.querySelector('img').src='map-'+next+'.jpg';card.querySelector('b').textContent=modes[mode];card.querySelector('em').textContent=shown==='mix'?'Rotation':count?info.name:about(shown).name
 // Every match on this host, and who is in it.
 $('rooms').replaceChildren(...Object.entries(modes).map(([id,name])=>{
  const i=server?.rooms[id],n=i?.total||0,b=document.createElement('button');b.classList.toggle('on',n>0)
  b.innerHTML=icon({duel:'duel',squad:'squad',bots:'bot',practice:'target'}[id])+'<span><b>'+name+'</b><small>'+(shut(id)?'Not on the website':id==='practice'?'Just you':n?n>(id==='duel'?2:10)?n+' playing':n+' / '+(id==='duel'?2:10)+' on '+tidy(i.name):'Empty')+'</small></span>'
  b.disabled=shut(id);b.classList.toggle('shut',b.disabled);b.onclick=()=>{if(!joining){choose(id);tab('play').click();ui('tick')}};return b
 }))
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
  b.onclick=()=>{if(!joining){choose(b.dataset.mode);ui('tick')}}
 }
 const bots=m==='bots',alone=m==='practice'
 $('difficulty').hidden=!bots&&!alone
 $('level').innerHTML=(alone?['Off']:[]).concat('Easy','Normal','Hard').map((n,i)=>'<option value="'+(i-alone)+'">'+n+'</option>').join('')
 $('team').innerHTML=['Auto','Raiders','Wardens'].map((name,i)=>'<option value="'+(i-1)+'">'+name+'</option>').join('')
 $('level').value=alone&&!prefs.practice.bots?'-1':get('level')||'1'
 rooms()
}
if(SOLO)for(const b of document.querySelectorAll('[data-mode]'))if(shut(b.dataset.mode)){const s=document.createElement('s'),span=b.querySelector('span');s.textContent=modes[b.dataset.mode];span.firstChild.replaceWith(s);span.querySelector('small').textContent='Multiplayer is not on the website.'}
choose(mode)
for(const b of document.querySelectorAll('[data-lobby]'))b.onclick=()=>{privy=b.dataset.lobby==='private';ticket=$('lobbyCode').value='';rooms();ui('tick')}
addEventListener('hashchange',()=>{if(claim()){$('lobbyCode').value=ticket;rooms()}})
$('lobbyCode').value=ticket;$('lobbyCode').oninput=()=>{$('lobbyCode').value=ticket=cleanCode($('lobbyCode').value);rooms()}
function clear(){
 keys.clear();latched.crouch=latched.walk=false;press=shoot=zoom=showBoard=false;level=0;click=null
}
function panel(id){
 active=id;clear()
 $('overlay').hidden=!id
 for(let b of $('overlay').children)b.hidden=b.id!==id
 if(id)mouse.give()
 banner()
}
// The mouse can be let go without leaving the game. You keep moving, but can't look or shoot.
const mouse=new Mouse($('view'),{
 raw:()=>prefs.raw,
 change(){
  if(!mouse.aims){shoot=press=zoom=false;level=0}
  banner()
 },
 lost(){if(!active&&myId!=null&&r?.phase!=='wait')panel('pause')},
 hopeless(){toast('Mouse capture unavailable. Drag to aim or use arrow keys. Press Esc for menu.',4500)}
})
function banner(){$('freeMouse').hidden=!(me&&myId!=null&&!active&&r?.phase!=='wait'&&!mouse.aims&&(!mouse.busy||mouse.tries))}
function resume(){
 panel('')
 if(r?.phase==='wait'){panel('waiting');return}
 mouse.take()
}
function returnBack(){
 if(myId!=null&&r?.phase==='wait')panel('waiting')
 else if(myId!=null)panel('pause')
 else panel('')
}
$('settings').onclick=$('prefsPlay').onclick=()=>{panel('options');settings.show(settings.page)}
$('aimPlay').onclick=()=>{panel('aimBox');aim.show($('crossPlay'))}
$('closeAim').onclick=$('closeSettings').onclick=$('closeLink').onclick=returnBack
$('resume').onclick=$('ready').onclick=resume
function share(){
 let url=modeUrl||server?.url
 const web=server?.net==='Online'
 if(!url){toast('No Radmin address. Connect to Radmin VPN and restart the host.',4000);return}
 $('shareText').textContent=(inside?'This lobby is private. Send a friend the code or this link':'Send this '+modes[mode]+' link to a friend')+(web?'.':' on the same Radmin VPN network. Keep the host running.')
 $('shareNet').textContent=web?'Online':'Radmin VPN';$('shareCode').hidden=!inside;$('shareCode').textContent=inside
 $('linkInput').value=url+'/?mode='+mode+(inside?'#code='+inside:'')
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
 joining=false;myId=null;me=null;r=null;modeUrl='';inside='';players=[];lastInput=[];clear()
 panel('');mouse.give()
 air?.hush();$('menu').hidden=false;hud.reset();world?.reset();rooms();play();maker.shown(!$('maker').hidden)
}
$('leave').onclick=$('leaveWait').onclick=()=>{send({type:'leave'});lobby()}
function deploy(map=mapPick){
 if(!server||$('deploy').disabled)return
 mixer.start();if(mixer.ctx)air??=new Ambience(mixer)
 const name=$('name').value.trim()||'Operator'
 save('name',name)
 const level=+$('level').value
 if((mode==='bots'||mode==='practice')&&level>=0)save('level',level)
 if(mode==='practice'){prefs.practice.bots=level>=0;store()}
 try{
  if(!world){world=new World($('view'),prefs.aa);world.graphics(prefs);world.view.tell=part=>me?.alive&&sound(me.gun+':'+part,.4);world.onbolt=s=>air?.thunder(s);world.finale.cover=$('cinema');world.finale.oncue=k=>air?.cue(k);world.finale.onblast=()=>air?.cue('blast')}
 }catch(e){console.error(e);toast('WebGL 2 unavailable. Enable graphics acceleration in Edge or Chrome.',5500);return}
 joining=true;rooms();document.activeElement?.blur()
 const want=mode==='practice'?'':ticket.length===5?ticket:'',lobby=privy&&!want&&mode!=='practice'
 if(!want&&(mode==='bots'||mode==='practice'||!lobby&&server.rooms[mode].counts.some(Boolean)))mouse.take()
 send({type:'join',mode,map,name,...want?{code:want}:lobby?{lobby}:{},team:+$('team').value,level,practice:mode==='practice'?prefs.practice:undefined})
}
$('deploy').onclick=()=>{maker.scout?.rest();deploy()}
// Practice switches in the match menu.
function drill(k){
 prefs.practice[k]=!r.free[k];store();send({type:'practice',set:{[k]:prefs.practice[k]}});ui('click')
 if(active!=='pause')toast(drills[k][0]+(prefs.practice[k]?' on':' off'),1200)
}
for(const [k,[name,about]] of Object.entries(drills)){
 const b=document.createElement('button');b.className='switch';b.dataset.drill=k;b.setAttribute('role','switch');b.innerHTML='<span>'+name+'<small>'+about+'</small></span><i></i>';b.onclick=()=>drill(k);$('drills').append(b)
}
function drillState(){
 $('drills').hidden=!r.free;$('invitePlay').hidden=SOLO||!!r.free;$('pauseLabel').textContent=r.free?'Practice':inside?'Lobby '+inside:'Match in progress';$('leave').textContent=r.free?'Leave practice':'Leave match'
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
for(const b of $('shopTabs').children)b.onclick=()=>{shopPage(b.dataset.shop);ui('tick')}
// Gets your buy menu's weapons ready while there is time to spare.
let warmed=''
function warm(){
 const set=loadout.sets[me.team],worn=inventory.data?.equipped||{},key=me.team+JSON.stringify([set,worn]);if(warmed===key)return
 warmed=key;world.warm(['hands',...set.pistol,'knife',...set.rifle,...set.mid,...NADES.filter(id=>(GUNS[id].team??me.team)===me.team)].map(g=>[g,SKINS[worn[g]]?worn[g]:'']))
}
// Something you do yourself a moment from now, unless you die first.
const later=(s,name,vol,o)=>soon(s*1000,()=>{if(me?.alive)sound(name,vol,o)})
// Anything timed belongs to the match it began in, so nothing carries over into the next one.
const soon=(ms,f)=>{const g=visit;setTimeout(()=>{if(g===visit)f()},ms)}
const BRASS={rifle:0,heavy:1,small:2},caliber=g=>g.slot===2||g.type==='Submachine gun'?'small':['ak47','galil','g3sg1','scar20','awp','ssg08','negev'].includes(g.id)?'heavy':'rifle'
// A shot's sound. from is null for your own. Far shots change over to the distant recording, with its echo.
function bang(g,from){
 const n=Math.random()*3|0,rate=.985+Math.random()*.03,room=mixer.room[2]*(g.quiet?.3:1)
 if(!from||!me)sound(g.id+':'+n,.68,{rate,send:room})
 else{
  const d=dist(me,from),b=wall(from),k=clip(g.id+':far')?clamp((d-7)/24+(b?.2:0),0,1):0,vol=.62*Math.min(.9,6/(d+3))*(b?.8:1),tone=b?Math.max(900,3200-d*40):18000/(1+d*.06)
  sound(g.id+':'+n,vol*Math.sqrt(1-k),{rate,from,tone,send:room});if(k)sound(g.id+':far',vol*1.15*Math.sqrt(k),{rate,from,tone:b?tone:0,send:room})
 }
 if(from)return
 if(g.pump||g.bolt){later(g.delay*(g.pump?.36:.3),g.id+':back',.8);later(g.delay*(g.pump?.58:.5),g.id+':home',.9)}
 // Casings land a moment later. In long bursts only some are heard.
 if(g.id!=='zeus'&&g.id!=='r8'&&g.id!=='sawedoff'&&g.type!=='Shotgun'&&++brass%2)later((g.bolt?g.delay*.5:0)+.42+Math.random()*.12,'case:'+BRASS[caliber(g)],.3,{rate:.92+Math.random()*.16})
}
// Shots landing close to you, and those that only just miss.
function impact(e,g,self){
 const map=MAPS[r.map]
 if(e.hit&&e.victim==null&&dist(me,e.hit)<16)place(struck(map,e.hit),.55,e.hit,{rate:.9+Math.random()*.2})
 if(self||!e.hit||players.find(p=>p.id===e.id)?.team===me.team||e.victim===myId)return
 const p=passed(e.o,e.hit,{x:me.x,y:me.y+1.5,z:me.z});if(p&&p.d<2.4)sound('whiz:'+(Math.random()*2|0),.6*(1-p.d/2.6),{from:p.at,rate:.9+Math.random()*.2})
}
// The Stadium's crowd gets loud, and its boards show the news.
let cheered=0
function cheer(v,delay=0,news,time){
 if(!world?.stage?.roar)return
 world.stage.roar(v,news,performance.now()/1000,time);const t=performance.now();if(t-cheered<1500&&v<.9)return
 cheered=t;mixer.play('cheer:'+(v>.8?Math.random()*2|0:2+(Math.random()*2|0)),.1+.2*v,{to:'air',delay,rate:.96+Math.random()*.08})
}
// Jets are heard from where they cross the field. Their sound trails behind them, and the cannon's arrives after its rounds.
const LEAD=[3.6,3.9,2.2,3.5,3.8]
function roar(e){
 const s=SORTIES[e.act],at={x:e.x,y:s.low,z:0},go=(name,when,vol,o)=>mixer.play(name,vol,{from:at,to:'world',delay:Math.max(0,when),...o}),fly=(n,vol)=>go('jet:'+n,s.over+.25-LEAD[n],vol,{send:.2})
 if(e.act==='guns'){go('alarm',.15,.5,{to:'ui',from:null});fly(0,.85);go('cannon',RUN.first+.22,1,{send:.35})}
 else fly(e.act==='show'?3:[1,2,4][Math.random()*3|0],e.act==='show'?.55:.65)
}
// What you hear when your shot lands: metal for a helmet or head, a thud for a kill, and your headshot sound for both.
function landed(e){
 if(e.kill&&e.head)sound('headshot',HEADSHOT,{to:'head'})
 else if(e.kill)sound('kill',.6,{to:'ui'})
 else sound(e.head?'dink':'hit',.5,{to:'ui',rate:.96+Math.random()*.08})
}
function event(e){
 const self=e.id===myId,vary=.95+Math.random()*.1
 hud.event(e,me,players)
 if(e.kind==='shot'){
  const g=GUNS[e.gun],from=self?null:e.o,shown=self&&!e.extra&&!e.melee&&trigger.confirm(g)
  world.fire(e,self,shown)
  if(e.melee){near(e.heavy?'stab':'slash',.6,from,{rate:vary});if(e.solid)near('scrape',.6,from,{rate:vary});else if(e.victim!=null)near('cut',.7,from)}
  else{if(!e.extra&&!shown)bang(g,from);if(me)impact(e,g,self)}
  if(self&&e.victim!=null)landed(e)
 }
 if((e.kind==='shot'||e.kind==='hit')&&me){
  if(e.victim===myId&&!self)sound(e.head?'dink':'hit',.7,{to:'ui',rate:.8})
  const v=e.kill&&e.victim!==myId&&players.find(p=>p.id===e.victim);if(v)place('fall',.7,v,{delay:.35,rate:vary})
 }
 if(e.kind==='blast'){
  // Heard everywhere, a moment later and duller from far away.
  world.detonate(e);const d=dist(me,e);mixer.play('blast',clamp(1.25-d/70,.6,1.15),{from:e,delay:d/340,tone:d>18?Math.max(2200,9000-d*150):0,send:.25});if(d>12)mixer.play('boom-far',.7,{from:e,delay:d/340+.12,send:.3})
  if(d<18)soon(600,()=>{if(me?.alive&&r?.phase!=='buy')mixer.deafen(2.2-d*.08)})
 }
 if(e.kind==='jets'){world.scramble(e,r.t);roar(e);cheer(.5,1.2)}
 if(e.kind==='hit'&&e.kill||e.kind==='shot'&&e.kill)cheer(.55,.1)
 if(e.kind==='plant')cheer(.9,.2,{top:'CHARGE DOWN',sub:'SITE '+e.site,bg:'#a3321c'});if(e.kind==='end')cheer(1,.15,{top:(e.team?'WARDENS':'RAIDERS')+' SCORE',sub:e.reason.toUpperCase(),bg:e.team?'#1c4f9f':'#b8571c'},6)
 if(e.kind==='toss'){world.toss(e,self);near('throw',.6,self?null:e)}
 if(e.kind==='clink')place('bounce',.8*e.v+.12,e,{rate:vary})
 if(e.kind==='boom'){world.blast(e,true);const d=dist(me,e),k=clamp((d-8)/22,0,1);place('boom',1.2*Math.sqrt(1-k),e,{send:.25});if(k)place('boom-far',1.5*Math.sqrt(k),e,{send:.25})}
 if(e.kind==='pop'){world.blast(e,false);place('flashbang',1.1,e,{send:.2});const b=players.find(p=>p.id===myId)?.blind||0;if(b>.8)mixer.deafen(Math.min(3,b))}
 if(e.kind==='fog')place('smoke',.9,e)
 if(e.kind==='ignite')place('ignite',1,e,{rate:vary,send:.12})
 if(e.kind==='douse')place('douse',.9,e)
 if(e.kind==='drop')later(.4,'clatter',self?.4:.6)
 if(e.kind==='hit'&&self&&e.victim!=null&&(e.kill||!GUNS[e.gun].fire))landed(e)
 if(e.kind==='reload'&&!self){
  const q=players.find(p=>p.id===e.id),g=q&&GUNS[q.gun];if(g&&g.slot<3)for(const [at,vol,part] of cues(g.id,q.bag?.[g.slot]?.ammo===0))soon(at*g.reload*1000,()=>{const n=players.find(p=>p.id===e.id);if(me&&n?.alive&&n.gun===g.id&&n.reload)place(g.id+':'+part,vol*.8,n)})
 }
 if(e.kind==='step')footstep(e,self)
 if(e.kind==='plant')ui('plant',.8);if(e.kind==='defuse')ui('defuse',.8);if(e.kind==='go')ui('go',.7)
 if(e.kind==='take')near('equip',.7,self?null:e)
 if(e.kind==='end')ui(r.winner===me?.team?'won':'lost',.7)
}
// Work on the charge, heard nearby. WORK in work.mjs says what happens when, and the hands follow the same list.
const busy=new Map()
function charge(){
 for(const p of players){
  const was=busy.get(p.id)||0,use=p.alive?p.use:0;if(use===was)continue
  busy.set(p.id,use);if(use<was)continue
  const k=p.id===myId?.7:footfall(dist(me,p),MAPS[r.map]);if(k<.004)continue
  for(const [at,name] of WORK[p.team?'defuse':'plant'])if(at>was&&at>use-.3&&at<=use)sound(name,k,{from:p.id===myId?null:p,rate:.97+Math.random()*.06})
 }
}
function state(m){
 if(myId==null)return
 const prev=r?.phase
 r=m.r;players=m.players;playback.push(r.t,players,performance.now())
 let p=players.find(p=>p.id===myId)
 if(!p)return
 let fresh=!me||m.events.some(e=>e.kind==='round')
 if(fresh){
  yaw=p.yaw;pitch=p.pitch;lastInput=[];bank=0;spec=0;world.reset();hud.reset();trigger.reset();mixer.clear();me={...p};warm()
 }
 if(p.reload&&me?.gun===p.gun&&!fresh){
  const duration=GUNS[p.gun].reload
  const before=me.reload?1-me.reload/duration:0,now=1-p.reload/duration
  for(const [at,volume,part] of cues(p.gun,p.bag[GUNS[p.gun].slot].ammo===0))
   if(before<at&&now>=at)sound(p.gun+':'+part,volume)
 }
 if(!fresh&&p.pin&&!me.pin)sound('pin',.6)
 if(!fresh&&me.gun!==p.gun){lastSlot=GUNS[me.gun].slot;if(p.alive&&!GUNS[p.gun].empty)sound('draw',.55,{rate:GUNS[p.gun].slot===1?.92:1.12})}
 // Back on your feet in practice, facing the way the server put you.
 if(m.events.some(e=>e.kind==='back'&&e.id===myId)){yaw=p.yaw;pitch=p.pitch;lastInput=[];spec=0;hud.killer=''}
 if(!p.alive||p.reload||me&&me.gun!==p.gun){if(GUNS[p.gun].scope||GUNS[me?.gun]?.scope){if(level||p.reload)zoom=false;level=0}}
 me={...p}
 lastInput=lastInput.filter(i=>i.seq>p.seq)
 if(canMove()&&me.alive)for(let i of lastInput)walk(me,i,MAPS[r.map])
 me.yaw=yaw;me.pitch=pitch
 if(r.phase==='wait'&&prev!=='wait'){
   $('waitLabel').textContent=modes[mode]+'  /  '+MAPS[r.map].name+(inside?'  /  Lobby '+inside:'');panel('waiting')
 }else if(prev==='wait'&&r.phase==='buy')shop()
 if(active==='shop'){
  // Time is up, so back to the game.
  if(shopping==='buy'&&(!canBuy()||!me.alive))resume()
  else shopState()
 }
 if(active==='pause')drillState()
 if(!prev&&r.phase!=='wait'&&!active)mouse.take()
 if(r.phase==='event'&&prev!=='event'){const had=mouse.want||active;panel('');if(had)mouse.take()}
 for(let e of m.events)event(e)
}
function connect(){
 if(location.protocol==='file:'){toast('Run Play.cmd to start the server first.',15000);return}
 ws=dial()
 ws.onopen=()=>{
  // Only a public server asks for a key. It comes from an address ending in #dev= and stays in this browser.
  send({type:'hello',token,...SOLO?{}:{wire:WIRE},...get('dev')?{dev:get('dev')}:{}})
  send({type:'ping',t:performance.now(),ms:ping})
 }
 ws.onclose=()=>{
  server=null;inventory.offline()
  if(myId!=null||joining){lobby();toast('Connection lost. Reconnecting to host.')}
  $('status').textContent='Reconnecting';$('dot').classList.remove('ok');$('ip').textContent='Offline';$('ping').textContent='—';rooms()
  setTimeout(connect,1800)
 }
 ws.binaryType='arraybuffer'
 ws.onmessage=({data})=>{
  const m=typeof data==='string'?JSON.parse(data):decode(data)
  switch(m.type){
   case 'lobby':
    server=m;$('dot').classList.add('ok');$('status').textContent=SOLO?'Singleplayer':m.net||(m.url?'Radmin VPN':'Local only')
    $('ip').textContent=m.url?m.url.replace(/^https?:\/\//,''):location.host;rooms();break
   case 'locker':inventory.update(m);break
   case 'dev':inventory.workshop();maker.host=true;break
   case 'devNote':toast(m.message);break
   case 'maps':maker.update(m.list);break
   // The map about to be played, if it isn't one of the game's own.
   case 'map':{const {def}=read(m.map);if(def&&!MAPS[m.id])enlist(build(def,m.id));break}
   case 'drop':inventory.drop(m);break
   case 'songs':tunes.found(m);break
   case 'song':tunes.named(m);break
   case 'error':lobby();toast(m.message);break
   case 'joined':
    myId=m.id;modeUrl=m.url;inside=m.code||'';if(mode!==m.mode)choose(m.mode);joining=false;seq=0;r=null;me=null;playback.reset();trigger.reset();reader.r=null;lastInput=[];lastMove=null;visit++;busy.clear();bank=0;last=performance.now()
    $('menu').hidden=true;hush();panel('');hud.reset();break
   case 'state':{const full=reader.read(m);if(full)state(full);break}
   case 'ended':lobby();toast('The live event ended the match. Thanks for playing.',5000);break
   case 'pong':ping=Math.round(performance.now()-m.t);$('ping').textContent=ping+' ms';break
  }
 }
}
play();connect()
setInterval(()=>send({type:'ping',t:performance.now(),ms:ping}),1800)
addEventListener('blur',clear)
addEventListener('contextmenu',e=>{if(myId!=null)e.preventDefault()})
addEventListener('mousemove',e=>{
 if(myId==null||active||!mouse.locked&&!(mouse.dragging&&e.buttons))return
 const s=prefs.sens*TURN*(zoom&&world?.scoped?(GUNS[me?.gun]?.scope==='optic'?.5:level===2?.14:.38)*prefs.zoomSens:1)
 yaw+=e.movementX*s;pitch=clamp(pitch-e.movementY*s*(prefs.invert?-1:1),-1.5,1.5)
})
addEventListener('mousedown',e=>{
 if(myId==null||active||!me)return
 // This click only takes the mouse back. It never shoots, aims or switches who you watch.
 if(!mouse.aims){mouse.take();return}
 // The side buttons would otherwise go back a page.
 if(e.button!==0)e.preventDefault()
 keys.add('Mouse'+e.button);pressed('Mouse'+e.button)
})
addEventListener('mouseup',e=>{if(myId!=null&&e.button>2)e.preventDefault();released('Mouse'+e.button)})
addEventListener('wheel',e=>{
 if(!me||active||!mouse.aims||!e.deltaY)return
 // The wheel can't be held, so it counts as pressed until the next input is sent.
 const code=e.deltaY>0?'WheelDown':'WheelUp';keys.add(code);pressed(code)
})
// Every action, by what it does the moment its key goes down.
const quick={reload:'reload',drop:'drop',slot1:1,slot2:2,slot3:3,slot4:4,slot5:5,frag:6,flash:7,smoke:8,fireNade:0,hands:9}
function pressed(code){
 const hit=id=>bound(id,code)
 if(hit('board'))showBoard=true
 if(hit('mute')){prefs.muted=!prefs.muted;changed(['muted']);settings.sync();toast(prefs.muted?'Sound muted':'Sound on',1200)}
 if(hit('bots')&&r?.free)drill('bots')
 if(hit('shop')){if(canBuy()||inventory.dev)shop();else toast('Buy phase starts next round.',1500);return}
 if(!me)return
 if(!me.alive){if(hit('fire')&&mouse.aims)spec++;return}
 if(hit('drop')&&!canBuy()){toast('You can only drop weapons in the buy phase.',1500);return}
 if(hit('inspect'))world?.view.inspect()
 for(const k of ['crouch','walk'])if(hit(k)&&prefs[k+'Toggle'])latched[k]=!latched[k]
 const gun=GUNS[me.gun]
 if(mouse.aims&&hit('fire')){
  // The exact aim at the click goes along with it, since the next input can be up to a sixtieth of a second later.
  press=shoot=true;click=[+yaw.toFixed(5),+pitch.toFixed(5),+playback.view.toFixed(3)]
  if(gun.slot<3&&isLive()&&!me.reload&&me.bag[gun.slot]?.ammo===0)sound('dry',.5)
 }
 // Scopes stay up after a click. Snipers have two steps. Guns without one can't aim. Knives stab and grenades are tossed low.
 if(mouse.aims&&hit('aim')){
  if(gun.scope){if(!me.reload&&isLive()){level=(level+1)%(gun.scope==='sniper'?3:2);zoom=level>0;sound('tick',.45,{rate:.8})}}
  else if(gun.melee||gun.nade)zoom=true
 }
 if(mouse.aims&&(hit('next')||hit('prev'))){
  const have=[1,2,3,4,5].filter(s=>me.bag[s]||s===5&&Object.values(me.nades).some(Boolean)),n=have.indexOf(gun.slot)
  send({type:'action',what:have[(n+(hit('next')?1:-1)+have.length)%have.length]})
 }
 for(const [id,what] of Object.entries(quick))if(hit(id))send({type:'action',what})
 if(hit('last'))send({type:'action',what:lastSlot===6?9:lastSlot})
}
function released(code){
 keys.delete(code)
 if(bound('board',code)&&!holding('board'))showBoard=false
 if(bound('fire',code)&&!holding('fire'))shoot=false
 if(bound('aim',code)&&!holding('aim')&&!level)zoom=false
}
addEventListener('keydown',e=>{
 if(e.repeat){if(myId!=null&&!active&&e.code!=='F5'&&e.code!=='F12')e.preventDefault();return}
 let k=e.code
 if(k==='Escape'){
  if(['options','link','aimBox'].includes(active))returnBack()
  else if(active==='shop'||active==='pause')resume()
  else if(myId!=null&&!mouse.locked&&!active)panel('pause')
  return
 }
 if(myId==null){
  if(!active&&k==='Enter'&&!$('play').hidden&&['INPUT','BODY'].includes(document.activeElement.tagName))deploy()
  return
 }
 if(e.target.tagName==='INPUT'&&active)return
 if(bound('shop',k)&&active==='shop'||bound('mouse',k)&&(active==='shop'||active==='pause')){resume();return}
 if(active==='shop'&&shopping==='buy'&&/^Digit[1-9]$/.test(k)){loadout.key(+k[5]);shopState();return}
 if(active)return
 // Keys the game uses shouldn't also scroll, search or open a browser menu.
 if(Object.values(prefs.binds).some(b=>b.includes(k)))e.preventDefault()
 if(bound('mouse',k)){mouse.toggle();return}
 keys.add(k);pressed(k)
})
addEventListener('keyup',e=>{if(/^Alt/.test(e.code)&&myId!=null&&!active)e.preventDefault();released(e.code)})
addEventListener('resize',()=>{world?.resize();hud.resize(prefs.hud)})
function frame(now){
 requestAnimationFrame(frame)
 if(r?.phase==='wait'&&now-last<100)return
 // The limit keeps its own clock, so it holds the exact rate on any screen.
 if(prefs.limit&&myId!=null){if(now<due-1)return;due=Math.max(due+1000/prefs.limit,now-1000/prefs.limit)}
 if(now>last)rate+=(1000/(now-last)-rate)*.05
 let dt=Math.max(.001,Math.min((now-last)/1000,.13));last=now
 if(!me||!world||!r)return
 const down=id=>(Object.hasOwn(latched,id)&&prefs[id+'Toggle']?latched[id]:holding(id))?1:0
 let mask=down('forward')+2*down('back')+4*down('left')+8*down('right')+16*down('walk')+32*down('crouch')+64*down('jump')
 yaw+=dt*2*(down('lookRight')-down('lookLeft'))
 pitch=clamp(pitch+dt*1.6*(down('lookUp')-down('lookDown')),-1.5,1.5)
 let frames=[]
 bank+=dt;playback.step(performance.now(),dt);const seen=+playback.view.toFixed(3)
 while(bank>=STEP){
  bank-=STEP
  if(!me.alive||r.phase==='event')continue
  let flags=((shoot||press)?1:0)+2*down('use')+(zoom?4:0)
  const shot=press&&click;press=false;click=null;seq++
  // Send a fresh jump edge on each landing, including to older hosts.
  const buttons=me.ground?mask:(mask&~64)
  let q={yaw,pitch,keys:buttons,zoom,seq}
  frames.push([seq,+yaw.toFixed(5),+pitch.toFixed(5),buttons,flags,seen,...(shot||[])])
  lastInput.push(q);if(lastInput.length>90)lastInput.shift()
  lastMove=q;if(canMove())walk(me,q,MAPS[r.map])
  const g=GUNS[me.gun];if(trigger.step(STEP,me,g,!!(flags&1),isLive()&&!(flags&2),now)){world.view.fire({gun:me.gun},g);bang(g,null)}
 }
 if(frames.length){send({type:'input',frames});keys.delete('WheelUp');keys.delete('WheelDown')}
 mixer.hear(me,yaw);charge()
 me.yaw=yaw;me.pitch=pitch;me.zoom=zoom&&isLive()&&!me.reload&&canZoom(me.gun);me.close=level===2
 // Your own recoil is worked out here, so it shows with the shot and not a round trip later.
 me.rx=trigger.aim.rx;me.ry=trigger.aim.ry
 const people=playback.show(players,myId)
 let mates=people.filter(q=>q.alive&&q.team===me.team)
 // Carry your own move on to this very frame, so the view glides on screens faster than 60 Hz.
 let own=me;if(me.alive&&lastMove&&canMove()){own={...me};walk(own,{...lastMove,yaw,keys:lastMove.keys&~64},MAPS[r.map],bank)}
 let view=me.alive?own:mates[spec%mates.length]||me
 if(r.fires?.length&&now>crackle){crackle=now+1450;for(const f of r.fires)if(f.end-r.t>.5)place('burn',2.6,f,{length:1.95,rise:.25,rate:.95+Math.random()*.1})}
 if(r.phase==='armed'&&now>lastBeep){
  lastBeep=now+clamp(r.left*47,170,1070);place('beep',1.1,r.bomb,{rate:1.2})
 }
 if(mixer.ctx){air??=new Ambience(mixer);air.set(MAPS[r.map].theme,r.air);air.tick(dt,1,r.phase==='event')}
 world.draw(view,people,r,dt,prefs,now/1000)
 const cover=r.phase==='event'?'hidden':'';if($('hud').style.visibility!==cover)$('hud').style.visibility=cover
 if(r.phase!=='event')hud.draw(me,view,people,r,prefs,showBoard,world,now,mode,ping,rate)
}
requestAnimationFrame(frame)

