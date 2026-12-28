// The Armory's loadout editor and the in-match buy menu. Both use the same slots in the same order.
// The server checks and stores every change.
import {GUNS,GROUPS,DEFAULTS,EXTRAS,NADES,FULL,carried,allowed} from './weapons.mjs'
import {teams} from './sim.mjs'
import {SKINS,TIERS} from './skins.mjs'
import {$,symbol} from './ui.mjs'
const columns=['pistol','mid','rifle'],PLAIN={knife:'Classic Knife',hands:'Field Gloves'}
const money=n=>n?'$'+n:'Free'
const bar=(n,v)=>'<span>'+n+'<i style="--v:'+Math.round(Math.min(1,Math.max(.04,v))*100)+'%"></i></span>'
const bars=g=>bar('Damage',g.damage*(g.pellets||1)/120)+bar('Fire rate',60/g.delay/900)+bar('Accuracy',1-(g.cone||g.spread)*(g.cone?14:55))+bar('Armor pen.',g.pen)+bar('Mobility',(g.speed-130)/120)
const GEAR={armor:'Cuts damage to your body.',helmet:'A vest, plus cover for your head.',zeus:'One shot. Kills anyone within arm\'s reach.',frag:'Explodes after a moment. Deadly up close, weaker with distance and armor.',flash:'Blinds everyone who can see it, you included. Look away.',smoke:'Fills the space where it lands for 18 seconds. Bullets and explosions open holes in it. It also puts out fire.',molotov:'Breaks on the ground and burns for 7 seconds. The longer someone stands in it, the more it hurts.',incendiary:'Burns on the ground for 5.5 seconds, over a wider area than a Molotov.',kit:'Defuse in 5 seconds instead of 10.'}
export class Loadout{
 constructor(inventory,send,sound,toast){
  Object.assign(this,{inventory,send,sound,toast,team:1,picked:null,sets:structuredClone(DEFAULTS)})
  for(const b of $('sides').children)b.onclick=()=>{this.team=+b.dataset.side;this.picked=null;this.sound('click');this.draw()}
  $('resetLoadout').onclick=()=>{for(const g of columns)this.store(g,[...DEFAULTS[this.team][g]]);this.picked=null;this.sound('click');this.draw()}
  for(const [id,g] of Object.entries(EXTRAS)){
   const b=document.createElement('button');b.id='buy-'+id;b.className='buy gear'
   b.innerHTML='<em></em>'+(GUNS[id]?'':symbol(id))+'<label>'+g.name+'</label><span class="price">'+money(g.price)+'</span>'
   b.onmouseenter=b.onfocus=()=>this.look(id);b.onclick=e=>this.press(b,id,e);$(NADES.includes(id)?'buyNades':'buyGear').append(b)
  }
 }
 get open(){return !$('armory').hidden}
 update(data){
  if(!data.loadout)return
  this.sets=structuredClone(data.loadout);if(this.open)this.draw()
  this.menu=''
 }
 skin(id){const s=this.inventory.data?.equipped[id];return SKINS[s]?s:''}
 store(group,slots){this.sets[this.team][group]=slots;this.send({type:'loadout',team:this.team,group,slots})}
 // Puts a weapon in a slot. If it already has a slot, the two trade places.
 place(id,group,slot){
  const slots=[...this.sets[this.team][group]],from=slots.indexOf(id)
  if(!allowed(id,this.team,group))return
  if(group==='pistol'&&!!GUNS[id].start!==(slot===0)||from===0&&group==='pistol'&&slot){this.toast(slot?'Starting pistols only fit the first slot.':'The first slot is for your starting pistol.');return}
  if(from===slot)return
  if(from>=0)slots[from]=slots[slot]
  slots[slot]=id;this.store(group,slots);this.sound('equip',.8);this.picked={id,group,slot};this.draw()
 }
 // Anything you can click to look at: a slot, the knife or your gloves.
 tile(id,group,slot){
  const g=GUNS[id],b=document.createElement('button'),p=this.picked;b.className='gun';b.dataset.gun=id
  b.append(this.inventory.picture(id,this.skin(id)));b.insertAdjacentHTML('beforeend','<label>'+(group?g.name:SKINS[this.skin(id)]?.name||PLAIN[id])+'</label>')
  b.setAttribute('aria-pressed',p.id===id&&(slot!==undefined||!group));b.onclick=()=>{this.picked={id,group,slot};this.draw()}
  if(!group)return b
  b.draggable=true;b.ondragstart=e=>{this.drag={id,group};e.dataTransfer.setData('text/plain',id);e.dataTransfer.effectAllowed='move'};b.ondragend=()=>{this.drag=null}
  if(slot===undefined){b.insertAdjacentHTML('beforeend','<small>'+money(g.price)+'</small>');b.onclick=()=>this.place(id,group,p.slot);return b}
  b.ondragover=e=>{if(this.drag?.group===group){e.preventDefault();b.classList.add('over')}}
  b.ondragleave=()=>b.classList.remove('over')
  b.ondrop=e=>{e.preventDefault();b.classList.remove('over');if(this.drag?.group===group)this.place(this.drag.id,group,slot)}
  return b
 }
 draw(){
  const set=this.sets[this.team];if(!this.picked||this.picked.group&&set[this.picked.group][this.picked.slot]!==this.picked.id)this.picked={id:set.rifle[1],group:'rifle',slot:1}
  for(const b of $('sides').children)b.setAttribute('aria-pressed',+b.dataset.side===this.team)
  $('slots').replaceChildren(...[...columns.map(group=>[GROUPS[group],set[group].map((id,i)=>this.tile(id,group,i))]),['Gear',[this.tile('knife'),this.tile('hands')]]].map(([name,tiles])=>{const col=document.createElement('div');col.className='column';col.innerHTML='<h3>'+name+'</h3>';col.append(...tiles);return col}))
  this.choose()
 }
 // The side panel: the chosen item, the skins you own for it, and what could take its slot.
 choose(){
  const {id,group,slot}=this.picked,g=GUNS[id],d=this.inventory.data,now=this.skin(id),box=$('chosen')
  box.querySelector('.shot').replaceChildren(this.inventory.picture(id,now));$('chosenName').textContent=group?g.name:SKINS[now]?.name||PLAIN[id];$('chosenAbout').textContent=group?g.type+', '+money(g.price):id==='knife'?'Knife':'Gloves'
  const own=['',...Object.keys(d?.skins||{}).filter(k=>SKINS[k]?.gun===id).sort((a,b)=>!!SKINS[b].plain-!!SKINS[a].plain||SKINS[b].tier-SKINS[a].tier)]
  $('finishes').replaceChildren(...own.map(k=>{
   const b=document.createElement('button');b.className='gun';b.setAttribute('aria-pressed',k===now);b.style.setProperty('--r',TIERS[SKINS[k]?.tier||0].color)
   b.append(this.inventory.picture(id,k));b.insertAdjacentHTML('beforeend','<label>'+(SKINS[k]?.name||PLAIN[id]||'Default')+'</label>');b.onclick=()=>{this.send({type:'equip',gun:id,id:k});this.sound('equip',.8)};return b
  }))
  const rest=group?Object.keys(GUNS).filter(k=>allowed(k,this.team,group)&&!this.sets[this.team][group].includes(k)&&(group!=='pistol'||!!GUNS[k].start===(slot===0))):[]
  $('swapTitle').hidden=!rest.length;$('stock').replaceChildren(...rest.map(k=>this.tile(k,group)))
 }
 // The back arrow sits inside the item's button, so a click is matched to it by place.
 press(b,id,e){
  const u=b.querySelector('.undo'),q=u&&!u.hidden&&e.detail?u.getBoundingClientRect():null
  if(q&&e.clientX>=q.left&&e.clientX<=q.right&&e.clientY>=q.top&&e.clientY<=q.bottom){this.send({type:'refund',item:id});this.sound('click')}else this.buy(id)
 }
 buy(id){
  const b=$('buy-'+id)||$('buyGuns').querySelector('[data-gun='+id+']')
  if(b?.getAttribute('aria-disabled')==='true'){if(b.classList.contains('short'))this.toast(NADES.includes(id)&&!b.classList.contains('poor')?'You can carry four grenades.':'Not enough money.',1300);return}
  this.send({type:'buy',item:id});this.sound('equip',.8)
 }
 // Shows the weapon or gear under the pointer beside the buy menu.
 look(id){
  const box=$('buyInfo'),g=GUNS[id],extra=EXTRAS[id],c=box.querySelector('canvas'),x=c.getContext('2d'),find=q=>box.querySelector(q),key=id+(g?this.skin(id):'');if(this.seen===key)return
  this.seen=key;x.clearRect(0,0,c.width,c.height);c.hidden=!g
  if(g&&this.inventory.studio)this.inventory.studio.render(x,id,this.skin(id),-.2,-.1)
  find('.type').textContent=g?g.type:'Equipment';find('.title').textContent=extra?.name||g.name
  find('.bars').innerHTML=extra?'<p>'+GEAR[id]+'</p>':bars(g)
  find('dl').innerHTML=extra?'':[['Magazine',g.ammo+' / '+g.res],['Reload',g.shells?g.reload.toFixed(1)+'s a shell':g.reload.toFixed(1)+'s'],['Kill reward','$'+g.award]].map(([a,b])=>'<div><dt>'+a+'</dt><dd>'+b+'</dd></div>').join('')
 }
 // Buy menu. Number keys pick a column, then a slot: equipment, three columns of guns, grenades.
 shop(me,left){
  const time=left===Infinity?'∞':Math.ceil(left)
  if(time!==this.time)$('shopTime').textContent=this.time=time
  if(left!==this.left){
   this.left=left
   $('shopFuse').style.transform='scaleX('+Math.max(0,Math.min(1,left/12)).toFixed(3)+')'
  }
  const set=this.sets[me.team],key=me.team+JSON.stringify(set)+JSON.stringify(this.inventory.data?.equipped)
  // The clock runs every tick. Prices, refunds and shortcuts only depend on these fields.
  const stock=JSON.stringify([me.cash,me.armor,me.helmet,me.kit,me.bag[1]?.id,me.bag[2]?.id,!!me.bag[4],me.nades,me.back,this.column])
  if(this.menu===key&&this.stock===stock)return
  this.stock=stock
  $('shop').classList.toggle('ct',me.team===1)
  $('shopSide').textContent=teams[me.team]
  $('funds').textContent='$'+me.cash
  if(this.menu!==key){
   this.menu=key;$('buyGuns').replaceChildren()
   columns.forEach((group,c)=>{
    const col=document.createElement('div');col.className='column';col.innerHTML='<h3><kbd>'+(c+2)+'</kbd>'+GROUPS[group]+'</h3>'
    set[group].forEach((id,i)=>{
     const b=document.createElement('button');b.className='buy';b.dataset.gun=id
     b.append(this.inventory.picture(id,this.skin(id)));b.insertAdjacentHTML('beforeend','<em>'+(i+1)+'</em><label>'+GUNS[id].name+'</label><span class="price">'+money(GUNS[id].price)+'</span>')
     b.onmouseenter=b.onfocus=()=>this.look(id);b.onclick=e=>this.press(b,id,e);col.append(b)
    })
    $('buyGuns').append(col)
   })
   for(const id of Object.keys(EXTRAS))if(GUNS[id]){const z=$('buy-'+id);z.querySelector('canvas,.flat')?.remove();z.querySelector('em').after(this.inventory.picture(id,this.skin(id)))}
   this.seen='';this.look(set.rifle.find(id=>GUNS[id].price<=me.cash)||set.pistol[0])
  }
  this.carry(me);const nth=[0,0]
  for(const [id,g] of Object.entries(EXTRAS)){const b=$('buy-'+id);b.hidden=g.team!==undefined&&g.team!==me.team;if(!b.hidden)b.querySelector('em').textContent=++nth[+NADES.includes(id)]}
  const state=(b,owned,price)=>{const off=!!owned||price>me.cash;b.setAttribute('aria-disabled',off);b.classList.toggle('owned',!!owned);b.classList.toggle('short',!owned&&price>me.cash);b.classList.toggle('poor',!owned&&price>me.cash)}
  for(const b of $('buyGuns').querySelectorAll('.buy')){const g=GUNS[b.dataset.gun];state(b,me.bag[g.slot]?.id===g.id,g.price)}
  const vest=me.armor===100
  $('buy-helmet').querySelector('.price').textContent=money(EXTRAS.helmet.price-(vest?EXTRAS.armor.price:0))
  state($('buy-armor'),vest,EXTRAS.armor.price);state($('buy-helmet'),me.helmet,EXTRAS.helmet.price-(vest?EXTRAS.armor.price:0));state($('buy-zeus'),!!me.bag[4],EXTRAS.zeus.price);state($('buy-kit'),me.kit,EXTRAS.kit.price)
  for(const id of NADES){const b=$('buy-'+id),n=me.nades[id];state(b,n>=GUNS[id].max,EXTRAS[id].price);if(n<GUNS[id].max&&carried(me)>=FULL){b.setAttribute('aria-disabled',true);b.classList.add('short')};if(GUNS[id].max>1){let c=b.querySelector('.count');if(!c){c=document.createElement('span');c.className='count';b.append(c)}c.textContent=n&&n<GUNS[id].max?n+' / '+GUNS[id].max:''}}
  for(const b of $('shop').querySelectorAll('.buy')){
   const on=!!me.back?.includes(b.dataset.gun||b.id.slice(4));let u=b.querySelector('.undo');if(!u&&!on)continue
   if(!u){u=document.createElement('span');u.className='undo';u.title='Refund';u.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3"/></svg>';b.append(u)}
   u.hidden=!on;b.classList.toggle('back',on)
  }
  $('buyGuns').querySelectorAll('.column').forEach((c,i)=>c.classList.toggle('chosen',this.column===i+1));$('buyGear').classList.toggle('chosen',this.column===0);$('buyNades').classList.toggle('chosen',this.column===4)
 }
 // What you are carrying, along the bottom.
 carry(me){
  const has=[me.bag[1],me.bag[2],me.bag[4]].filter(Boolean).map(w=>w.id),key=has+'|'+(me.armor>0)+me.helmet+me.kit+Object.values(me.nades);if(this.held===key)return
  this.held=key;$('carry').innerHTML='<small>Carrying</small>'+[...has.map(id=>GUNS[id].name),me.armor>0?me.helmet?'Vest and helmet':'Vest':'',me.kit?'Defuse kit':'',...NADES.map(id=>me.nades[id]?EXTRAS[id].name+(me.nades[id]>1?' x'+me.nades[id]:''):'')].filter(Boolean).map(n=>'<span>'+n+'</span>').join('')
 }
 key(n){
  if(this.column===undefined||this.column===null){if(n>=1&&n<=5)this.column=n-1;return}
  const box=this.column===4?$('buyNades'):this.column?$('buyGuns').children[this.column-1]:$('buyGear'),b=box?.querySelectorAll('.buy:not([hidden])')[n-1]
  if(b){this.look(b.dataset.gun||b.id.slice(4));b.click()}
  this.column=null
 }
}
