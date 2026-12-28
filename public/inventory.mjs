// Inventory page, skin inspection, case opening and the host's DEV page. The server decides every drop.
import {clamp} from './sim.mjs'
import {GUNS,GROUPS} from './weapons.mjs'
import {SKINS,TIERS,CASES,roll} from './skins.mjs'
import {TIMES,WEATHER,airs,EVENT} from './climate.mjs'
import {MAPS} from './maps.mjs'
import {flightAllowed} from './sorties.mjs'
import {$,symbol} from './ui.mjs'
import {Studio} from './guns.mjs'
const WIN=38,CARD=172
const caseArt=({color,bow})=>'<svg viewBox="0 0 120 84" aria-hidden="true"><path fill="#0b1117" d="M8 26 24 8h72l16 18v48H8Z"/><path fill="'+color+'" opacity=".82" d="M12 28 26 12h68l14 16Z"/><path fill="'+color+'" opacity=".5" d="M12 32h96v38H12Z"/><path fill="#0b1117" opacity=".55" d="M22 32h6v38h-6Zm70 0h6v38h-6ZM12 48h96v4H12Z"/><path fill="#f4f3eb" d="M50 41h20v18H50Z"/><path fill="'+color+'" d="m53 57 5-14h5l-5 14Zm7 0 5-14h3l-5 14Z"/>'+(bow?'<path fill="'+bow+'" d="M54 12h12v58H54ZM12 45h96v9H12ZM60 12C52-3 34-2 37 6c2 6 14 6 23 6 9 0 21 0 23-6 3-8-15-9-23 6Z"/>':'')+'</svg>'
export class Inventory{
 constructor(send,sound,toast,resume){
  Object.assign(this,{send,sound,toast,resume,data:null,filter:'',shown:null,busy:false})
  for(const [id,box] of Object.entries(CASES)){
   const el=document.createElement('div');el.className='case';el.style.setProperty('--r',box.color)
   el.innerHTML=caseArt(box)+'<div><label>'+box.name+' <b class="count"></b></label><small>'+box.how+'</small><div class="odds">'+box.odds.map((p,i)=>p?'<span style="color:'+TIERS[i].color+'" title="'+TIERS[i].name+'">'+p+'%</span>':'').join('')+'</div></div><button class="outline">Open</button>'
   el.querySelector('button').onclick=()=>this.open(id)
   $('cases').append(el);box.el=el
  }
  this.filters($('filters'),'',id=>{this.filter=id;this.list()})
  $('dropClose').onclick=()=>this.close()
  $('dropSkip').onclick=()=>this.finish()
  $('dropAgain').onclick=()=>this.open(this.box)
  $('dropEquip').onclick=()=>{
   const {gun,skin}=this.shown
   this.send({type:'equip',gun,id:this.data.equipped[gun]===skin?'':skin})
   this.sound('equip',.8)
  }
  addEventListener('keydown',e=>{if(e.code==='Escape'&&!$('drop').hidden&&!this.busy)this.close()})
  let grab=null
  $('inspect').onpointerdown=e=>{grab=e;$('inspect').setPointerCapture(e.pointerId)}
  $('inspect').onpointermove=e=>{if(grab&&this.shown){this.yaw+=(e.clientX-grab.clientX)*.01;this.tilt=clamp(this.tilt+(e.clientY-grab.clientY)*.006,-.9,.9);this.still=performance.now()+2500;grab=e}}
  $('inspect').onpointerup=$('inspect').onpointercancel=()=>{grab=null}
 }
 filters(box,first,pick){
  for(const [id,name] of [['','All'],...Object.entries(GROUPS),['gear','Knives'],['hands','Gloves']]){
   const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-pressed',id===first)
   b.onclick=()=>{for(const q of box.children)q.setAttribute('aria-pressed',q===b);pick(id)};box.append(b)
  }
 }
 // The DEV page. The host PC is the only one told to build it, and the server ignores its requests from anyone else.
 workshop(){
  if(this.dev)return
  this.dev={kind:'pistol',find:'',game:false};$('devTab').hidden=false;$('shopTabs').hidden=false
  for(const [box,list,key] of [[$('devTime'),TIMES,'time'],[$('devSky'),WEATHER,'weather']])for(const [id,name] of Object.entries(list)){const b=document.createElement('button');b.textContent=name;b.dataset.id=id;b.onclick=()=>{this.send({type:'dev',air:{...this.dev.air,[key]:id}});this.sound('click')};box.append(b)}
  $('devEvent').onclick=()=>this.send({type:'dev',finale:true})
  for(const [button,flight] of [['devJets','show'],['devGuns','guns']]){
   $(button).onclick=()=>{this.send({type:'dev',flight});this.sound('click');this.resume()}
  }
  this.tools(null)
  for(const [id,box] of Object.entries(CASES))if(!box.free){
   const el=document.createElement('div');el.className='case';el.innerHTML=caseArt(box)+'<div><label>'+box.name+' <b class="count"></b></label></div>'
   for(const n of [1,10]){const b=document.createElement('button');b.className='outline';b.textContent='+'+n;b.setAttribute('aria-label','Add '+n+' '+box.name);b.onclick=()=>{this.send({type:'dev',box:id,n});this.sound('click')};el.append(b)}
   $('devCases').append(el);this.dev[id]=el.querySelector('.count')
  }
  this.filters($('devFilters'),'pistol',id=>{this.dev.kind=id;this.stock()})
  $('devFind').oninput=e=>{this.dev.find=e.target.value.trim().toLowerCase();this.stock()}
  $('devTab').addEventListener('click',()=>this.bench($('dev'),false));this.tally()
 }
 // The same tools sit on the DEV page and in the buy menu. In a match, a click puts the skin straight on.
 bench(box,game){this.dev.game=game;if($('devBox').parentElement!==box)box.append($('devBox'));if(!game)this.tools(null);this.stock()}
 // Sky and live event buttons follow the match you are in.
 tools(r){
  const stadium=MAPS[r?.map]?.theme==='stadium',busy=r?.jetUntil?Math.max(1,Math.ceil(r.jetUntil-r.t)):0
  const fly=stadium&&!busy&&flightAllowed('show',r.phase,r.left),guns=stadium&&!busy&&flightAllowed('guns',r.phase,r.left)
  const key=r?r.map+r.phase+r.air.time+r.air.weather+busy+fly+guns:'';if(this.dev.key===key)return;this.dev.key=key;this.dev.air=r?.air
  $('devJets').disabled=!fly;$('devGuns').disabled=!guns
  $('flightNote').textContent=!stadium?'Stadium only':busy?'In flight · '+busy+'s':r.phase==='buy'?'Gun run after buy phase':fly||guns?'Stadium':'Next round'
  for(const [box,k,has] of [[$('devTime'),'time','times'],[$('devSky'),'weather','weather']])for(const b of box.children){b.disabled=!r||!airs(r.map)[has].includes(b.dataset.id);b.setAttribute('aria-pressed',r?.air[k]===b.dataset.id)}
  const off=!r||r.map!==EVENT.map;$('devEvent').disabled=off||r.phase==='event';$('devNote').textContent=!r?'Join a match first':off?'GT FOREST only':'Ends the match'
 }
 stock(){
  const {kind,find}=this.dev,list=Object.values(SKINS).filter(s=>(this.dev.game||!s.gift)&&(find?(s.name+' '+GUNS[s.gun].name).toLowerCase().includes(find):!kind||GUNS[s.gun].group===kind)).sort((a,b)=>b.tier-a.tier||a.gun.localeCompare(b.gun))
  this.todo=[];$('devSkins').replaceChildren(...list.map(s=>{const b=this.card(s,'button',true);b.dataset.skin=s.id;b.insertAdjacentHTML('beforeend','<em></em>');b.title=(this.dev.game?'Put on ':'Give me ')+s.name;b.onclick=()=>{this.send(!this.dev.game?{type:'dev',skin:s.id}:this.data?.equipped[s.gun]===s.id?{type:'equip',gun:s.gun,id:''}:{type:'dev',skin:s.id,wear:true});this.sound('click')};return b}))
  if(!list.length)$('devSkins').innerHTML='<p>No skin matches that.</p>';this.tally()
 }
 tally(){
  if(!this.dev||!this.data)return
  for(const [id,box] of Object.entries(CASES))if(!box.free)this.dev[id].textContent=this.data.cases[id]||0
  for(const b of $('devSkins').querySelectorAll('.skin')){const n=this.data.skins[b.dataset.skin]||0;const on=this.dev.game?this.data.equipped[SKINS[b.dataset.skin].gun]===b.dataset.skin:!!n;b.lastElementChild.textContent=this.dev.game&&on?'On':n?'x'+n:'';b.classList.toggle('on',on)}
 }
 get studio(){
  if(this.gl===undefined)try{this.gl=new Studio()}catch(e){console.error(e);this.gl=null}
  return this.gl
 }
 // Draws a weapon preview, or its flat silhouette if WebGL is unavailable. Long lists fill in over a few frames.
 picture(gun,skin,wait=false){
  if(!this.studio){const s=document.createElement('span');s.className='flat';s.innerHTML=symbol(gun);return s}
  const c=document.createElement('canvas'),draw=()=>c.getContext('2d').drawImage(this.studio.thumb(gun,skin),0,0);c.width=360;c.height=180
  if(wait&&!this.studio.cache.has(gun+skin))this.fill(c,draw);else draw();return c
 }
 fill(c,draw){
  this.todo??=[];this.todo.push([c,draw]);if(this.todo.length>1)return
  const step=()=>{const t=performance.now();while(this.todo.length&&performance.now()-t<9){const [c,draw]=this.todo[0];if(c.isConnected)draw();this.todo.shift()}if(this.todo.length)requestAnimationFrame(step)};requestAnimationFrame(step)
 }
 update(m){
  this.data=m;this.onupdate?.(m)
  if(m.gained){
   const n=Object.entries(m.gained).map(([k,v])=>v+' '+CASES[k].name+(v>1?'s':'')).join(' and ')
   this.toast('Round reward: '+n,3600)
  }
  const waiting=Object.values(m.cases).reduce((a,b)=>a+b,0)
  $('caseBadge').textContent=waiting;$('caseBadge').hidden=!waiting
  for(const [id,box] of Object.entries(CASES)){
   box.el.querySelector('.count').textContent=box.free?'∞':m.cases[id]||0
   box.el.querySelector('button').disabled=!box.free&&!m.cases[id]
  }
  if(!$('locker').hidden)this.list()
  this.buttons();this.tally()
 }
 offline(){this.data=null;this.busy=false;$('drop').hidden=true;this.shown=null}
 list(){
  if(!this.data)return
  const {skins,equipped}=this.data,own=Object.keys(skins).filter(k=>SKINS[k])
  $('owned').textContent=own.length+' of '+Object.keys(SKINS).length+' skins'
  const items=own.map(k=>SKINS[k]).filter(s=>!this.filter||GUNS[s.gun].group===this.filter).sort((a,b)=>b.tier-a.tier||a.gun.localeCompare(b.gun)||a.name.localeCompare(b.name))
  const grid=$('skins');grid.replaceChildren();this.todo=[]
  for(const s of items){
   const b=this.card(s,'button',true);if(skins[s.id]>1)b.insertAdjacentHTML('beforeend','<em>x'+skins[s.id]+'</em>')
   if(equipped[s.gun]===s.id){b.classList.add('on');b.insertAdjacentHTML('beforeend','<i>Equipped</i>')}
   b.onclick=()=>this.inspect(s.gun,s.id);grid.append(b)
  }
  if(!items.length)grid.innerHTML='<p>'+(own.length?'No skins of this kind yet.':'Nothing here yet. Open a free Field Case to get your first skin.')+'</p>'
 }
 card(s,tag='div',wait=false){
  const el=document.createElement(tag);el.className='skin';el.style.setProperty('--r',TIERS[s.tier].color)
  el.append(this.picture(s.gun,s.id,wait));el.insertAdjacentHTML('beforeend','<label>'+s.name+'</label><small>'+GUNS[s.gun].name+'</small>');return el
 }
 open(id){
  if(this.busy)return
  if(!this.data){this.toast('Connect to the host to open cases.');return}
  this.busy=true;this.box=id;this.shown=null
  clearTimeout(this.late);this.late=setTimeout(()=>{if(this.busy&&!this.prize){this.busy=false;$('drop').hidden=true;this.toast('The host did not answer. Try again.')}},5000)
  this.prize=null;this.send({type:'open',box:id})
 }
 drop(m){
  clearTimeout(this.late)
  if(!m.id){this.busy=false;$('drop').hidden=true;this.toast('No cases of that kind left.');return}
  this.prize=m.id
  $('drop').hidden=false;$('drop').className='rolling';$('dropTitle').textContent=CASES[m.box].name;$('dropKind').textContent='Opening case'
  $('drop').style.setProperty('--r',CASES[m.box].color)
  const reel=$('reel');reel.replaceChildren()
  for(let i=0;i<WIN+6;i++)reel.append(this.card(SKINS[i===WIN?m.id:roll(m.box)]))
  reel.style.transition='none';reel.style.transform='translateX(0)'
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){this.finish();return}
  const stop=WIN*CARD+CARD/2+(Math.random()-.5)*CARD*.72-$('window').clientWidth/2
  reel.getBoundingClientRect()
  reel.style.transition='transform 5.8s cubic-bezier(.09,.68,.12,1)';reel.style.transform='translateX('+-stop+'px)'
  this.timer=setTimeout(()=>this.finish(),6200)
  let at=0
  const tick=()=>{
   if($('drop').className!=='rolling'||$('drop').hidden)return
   const x=-new DOMMatrixReadOnly(getComputedStyle(reel).transform).m41+$('window').clientWidth/2,n=Math.floor(x/CARD)
   if(n!==at){at=n;this.sound('tick',.6,1.2)}
   requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
 }
 finish(){
  if(!this.prize)return
  clearTimeout(this.timer)
  const s=SKINS[this.prize];this.prize=null;this.busy=false
  this.inspect(s.gun,s.id,true)
  this.sound('reveal',.8,[.75,.84,1,1.12,1.26][s.tier]);if(s.tier>2)this.sound('boom-far',.3,1.3)
 }
 inspect(gun,skin,won=false){
  const s=SKINS[skin]
  this.shown={gun,skin};this.won=won;this.yaw=won?1.3:-.16;this.tilt=-.1;this.still=0
  $('drop').hidden=false;$('drop').className=won?'won':'look';$('drop').style.setProperty('--r',TIERS[s.tier].color)
  $('dropKind').textContent=TIERS[s.tier].name+'  /  '+GUNS[gun].name;$('dropTitle').textContent=s.name
  $('inspect').hidden=!this.studio;this.buttons()
  if(!this.spinning&&this.studio){this.spinning=true;this.last=performance.now();requestAnimationFrame(t=>this.spin(t))}
 }
 spin(t){
  if(!this.shown||$('drop').hidden){this.spinning=false;return}
  const dt=Math.min(.1,(t-this.last)/1000);this.last=t
  if(t>this.still){
   const goal=-.16+Math.sin(t/1700)*.42,turn=Math.atan2(Math.sin(goal-this.yaw),Math.cos(goal-this.yaw))
   this.yaw+=turn*Math.min(1,dt*2.6);this.tilt+=(-.1-this.tilt)*Math.min(1,dt*2)
  }
  this.studio.render($('inspect').getContext('2d'),this.shown.gun,this.shown.skin,this.yaw,this.tilt)
  requestAnimationFrame(n=>this.spin(n))
 }
 buttons(){
  if(!this.shown||!this.data)return
  const on=this.data.equipped[this.shown.gun]===this.shown.skin,again=this.won&&(CASES[this.box].free||this.data.cases[this.box]>0)
  $('dropEquip').textContent=on?'Unequip':'Equip'
  $('dropAgain').hidden=!again;$('dropAgain').textContent='Open another'+(again&&!CASES[this.box].free?' ('+this.data.cases[this.box]+')':'')
 }
 close(){$('drop').hidden=true;this.shown=null;if(!$('locker').hidden)this.list()}
}
