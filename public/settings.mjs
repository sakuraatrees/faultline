// The Settings panel: what can be set, the limits, and the page itself. Saved in the browser.
import {$} from './ui.mjs'
import {MAPS} from './maps.mjs'
import {GUNS} from './weapons.mjs'
import {SKINS} from './skins.mjs'
import {ACTIONS,defaults,cleanBinds,assign,bindable,keyName,labelOf,hint} from './controls.mjs'
// One CS2 sensitivity point turns you .022 degrees for each count from the mouse.
export const TURN=.022*Math.PI/180
export const PRESETS={low:{resolution:75,shadows:'off',aa:false,filter:1,detail:'low'},medium:{resolution:90,shadows:'low',aa:true,filter:4,detail:'medium'},high:{resolution:100,shadows:'high',aa:true,filter:8,detail:'high'},ultra:{resolution:125,shadows:'high',aa:true,filter:16,detail:'high'}}
const pct='%',on=['on']
// Each row: [key, label, default, how it is set, note]. A slider is [from, to, step, unit], a choice is {value: name}, a switch is on.
export const TABS={
 game:['Game',[
  ['View'],['fov','Field of view',72,[55,95,1,'°'],'Up and down. 72 is close to CS2 on a wide screen.'],['gunFov','Weapon field of view',63,[58,68,1,'°'],'Higher holds the weapon further away.'],['shake','Camera shake',true,on,'Explosions shake your view.'],
  ['HUD'],['hud','HUD size',100,[80,120,5,pct]],['radar','Radar size',100,[80,140,5,pct]],['fps','Show frame rate and ping',false,on],
  ['Holding or toggling'],['crouchToggle','Crouch',false,{false:'Hold',true:'Toggle'}],['walkToggle','Walk',false,{false:'Hold',true:'Toggle'}],['aimToggle','Aim',false,{false:'Hold',true:'Toggle'},'Weapons with a scope always toggle.']]],
 keys:['Mouse and keys',[
  ['Mouse'],['sens','Sensitivity',5.73,[.1,20,.01,''],'Same scale as CS2, so you can copy yours.'],['zoomSens','Zoom sensitivity',1,[.1,3,.01,'×'],'Multiplies your aim while scoped.'],['invert','Invert up and down',false,on],['raw','Raw mouse input',true,on,'Ignores pointer speed and acceleration in Windows.']]],
 audio:['Audio',[
  ['Volume'],['volume','Master',45,[0,100,1,pct]],['effects','Weapons, steps and effects',100,[0,100,1,pct]],['ambience','Weather and ambience',100,[0,100,1,pct]],['headshot','Headshot sound',100,[0,100,1,pct]],['interface','Menus and alerts',100,[0,100,1,pct]],['music','Menu music',35,[0,100,1,pct]],
  ['Listening'],['spatial','3D sound',true,on,'Tells front from back. Best with headphones.'],['background','Play when the game is in the background',true,on],['muted','Mute everything in a match',false,on]]],
 video:['Video',[
  ['Quality'],['preset'],['resolution','Resolution',100,[50,125,5,pct]],['shadows','Shadows','high',{off:'Off',low:'Low',medium:'Medium',high:'High'}],['filter','Texture filtering',8,{1:'Off',4:'4×',8:'8×',16:'16×'}],['detail','Effects','high',{low:'Low',medium:'Medium',high:'High'},'Rain, snow, casings and bullet marks.'],['aa','Anti-aliasing',true,on,'Smooths edges.'],
  ['Display'],['limit','Frame rate limit',0,{0:'None',60:'60',120:'120',144:'144',240:'240'}],['bright','Brightness',100,[80,130,1,pct]],['full','Fullscreen',null,on]]],
 cross:['Crosshair',[]]
}
// How the main menu looks. These have their own small panel there, not a tab in Settings.
export const LOBBY=[
 ['lobbyTeam','Character','auto',{auto:'Auto',raider:'Raider',warden:'Warden'}],
 ['lobbyGun','Holding','auto',{auto:'Best skin',primary:'Primary',pistol:'Pistol',knife:'Knife'}],
 ['lobbyMap','Background','auto',{auto:'Auto',...Object.fromEntries(Object.values(MAPS).map(m=>[m.id,m.name]))}],
 ['lobbyBlur','Blur','auto',{auto:'Auto',off:'Off',light:'Light',strong:'Strong'}],
 ['lobbyXmas','Christmas decorations',true,on]]
// The weapon the player on the main menu holds: your rarest skin that suits the side and kind chosen.
export function showpiece(equipped,{lobbyTeam,lobbyGun}){
 const team=['raider','warden'].indexOf(lobbyTeam),slot=['','primary','pistol','knife'].indexOf(lobbyGun),tier=g=>SKINS[equipped[g]].tier
 const suits=g=>SKINS[equipped[g]]&&GUNS[g]&&(team<0||(GUNS[g].team??team)===team)&&(slot<1||GUNS[g].slot===slot)
 return ['ak47','m4a4','m4a1s','awp',...Object.keys(equipped)].filter(suits).sort((a,b)=>tier(b)-tier(a))[0]||(slot===3?'knife':slot===2?team?'usp':'glock':team?'m4a4':'ak47')
}
const ROWS=Object.fromEntries([...Object.values(TABS).flatMap(([,l])=>l),...LOBBY].filter(r=>r.length>2&&r[2]!==null).map(r=>[r[0],r]))
export const DEFAULTS=Object.fromEntries(Object.entries(ROWS).map(([k,r])=>[k,r[2]]))
const round=(v,s)=>+(Math.round(v/s)*s).toFixed(2),read=(r,v)=>r[3]===on?!!v:typeof r[2]==='boolean'?String(v)==='true':typeof r[2]==='number'?+v:String(v)
// Reads saved settings, including those from before this panel. Bad values go back to the default.
export function cleanPrefs(raw){
 const old=raw&&typeof raw==='object'?raw:{},p={...old}
 if(old.sensitivity&&old.sens===undefined){p.sens=round(old.sensitivity*.000022/TURN,.01);p.raw=false}
 delete p.sensitivity
 for(const [k,r] of Object.entries(ROWS)){
  const v=p[k],how=r[3]
  if(Array.isArray(how)&&how!==on)p[k]=typeof v==='number'&&Number.isFinite(v)?Math.min(how[1],Math.max(how[0],round(v,how[2]))):r[2]
  else if(how===on)p[k]=typeof v==='boolean'?v:r[2]
  else p[k]=v!==undefined&&Object.hasOwn(how,String(v))?read(r,v):r[2]
 }
 p.musicOff=!!p.musicOff;const binds={...(old.binds||{})};if(!old.binds&&bindable(old.lockKey))binds.mouse=[old.lockKey,''];p.binds=cleanBinds(binds);delete p.lockKey;return p
}
export const presetOf=p=>Object.keys(PRESETS).find(n=>Object.entries(PRESETS[n]).every(([k,v])=>p[k]===v))||''
const el=(tag,cls='',text='')=>{const e=document.createElement(tag);e.className=cls;e.textContent=text;return e}
export class Settings{
 // changed(keys) is called after every change. sound(name) plays a click. cross(home) moves the crosshair editor in.
 constructor(prefs,{changed,sound,toast,cross}){
  Object.assign(this,{prefs,changed,sound,toast,cross});this.fields=[];this.wait=null;this.pages={}
  for(const [id,[name,rows]] of Object.entries(TABS)){
   const b=el('button','',name);b.onclick=()=>{this.show(id);sound('tick')};b.dataset.page=id;$('setTabs').append(b)
   const page=this.pages[id]=el('div','setPage');page.hidden=true;$('setBody').append(page);for(const r of rows)this.row(page,r);if(id==='keys')this.keys(page)
  }
  $('setReset').onclick=()=>this.reset()
  // A click that chooses a button must not also press something, so both are caught first.
  const take=(e,code)=>{if(!this.wait)return;e.preventDefault();e.stopImmediatePropagation();if(code)this.bind(code)}
  addEventListener('keydown',e=>take(e,e.repeat?'':e.code),true)
  addEventListener('mousedown',e=>{if(this.wait){this.eat=performance.now()+400;take(e,'Mouse'+e.button)}},true)
  for(const k of ['click','mouseup','contextmenu','auxclick','pointerdown','pointerup'])addEventListener(k,e=>{if(this.eat>performance.now()||this.wait&&k!=='pointerup'&&k!=='mouseup'){if(k!=='pointerdown')e.preventDefault();e.stopImmediatePropagation();if(k==='click'||k==='contextmenu'||k==='auxclick')this.eat=0}},true)
  addEventListener('wheel',e=>{if(this.wait)take(e,e.deltaY>0?'WheelDown':'WheelUp')},{capture:true,passive:false})
  addEventListener('blur',()=>this.cancel());document.addEventListener('fullscreenchange',()=>this.sync());this.show('game')
 }
 set(k,v){this.prefs[k]=v;this.changed([k]);this.sync()}
 row(page,r){
  if(r.length===1&&r[0]!=='preset'){page.append(el('h3','',r[0]));return}
  const p=this.prefs,[k,label,,how,note]=r,box=el('div','setting'),name=el('span','',label||'Preset');if(note)name.append(el('small','',note));box.append(name);page.append(box)
  if(k==='preset'){const seg=el('div','segments');for(const n of Object.keys(PRESETS)){const b=el('button','',n==='ultra'?'Very high':n[0].toUpperCase()+n.slice(1));b.onclick=()=>{Object.assign(p,PRESETS[n]);this.changed(Object.keys(PRESETS[n]));this.sync();this.sound('tick')};seg.append(b);this.fields.push(()=>b.setAttribute('aria-pressed',presetOf(p)===n))}box.append(seg);return}
  if(how===on){
   const b=el('button','switch');b.setAttribute('role','switch');b.setAttribute('aria-label',label);b.append(el('i'));box.append(b);name.onclick=()=>b.click()
   if(k==='full'){b.onclick=()=>(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>this.toast('Use F11 to toggle fullscreen.'));this.fields.push(()=>b.setAttribute('aria-checked',!!document.fullscreenElement));return}
   b.onclick=()=>{this.set(k,!p[k]);this.sound('tick')};this.fields.push(()=>b.setAttribute('aria-checked',p[k]));return
  }
  if(Array.isArray(how)){
   const [a,z,s,unit]=how,slide=el('div','slide'),i=el('input'),n=el('input','num'),u=el('em','',unit);Object.assign(i,{type:'range',min:a,max:z,step:s});i.setAttribute('aria-label',label);n.inputMode='decimal';n.maxLength=6;n.setAttribute('aria-label',label+', number')
   i.oninput=()=>this.set(k,+i.value);i.onchange=()=>{if(['volume','effects','interface'].includes(k))this.sound(k==='effects'?'step-road:0':'click')}
   n.onfocus=()=>n.select();n.onchange=()=>{const v=parseFloat(n.value.replace(',','.'));this.set(k,Number.isFinite(v)?Math.min(z,Math.max(a,round(v,s))):p[k])};n.onkeydown=e=>{if(e.key==='Enter')n.blur();if(e.key!=='Escape')e.stopPropagation()}
   slide.append(i,n,u);box.append(slide);this.fields.push(()=>{i.value=p[k];i.style.setProperty('--v',(p[k]-a)/(z-a)*100+'%');if(document.activeElement!==n)n.value=p[k]});n.onblur=()=>this.sync();return
  }
  const seg=el('div','segments');seg.setAttribute('role','group');seg.setAttribute('aria-label',label)
  for(const [v,text] of Object.entries(how)){const b=el('button','',text);b.onclick=()=>{this.set(k,read(r,v));this.sound('tick')};if(k==='lobbyMap'&&v!=='auto'){const i=el('img');i.src='map-'+v+'.jpg';i.alt='';i.draggable=false;b.prepend(i)}seg.append(b);this.fields.push(()=>b.setAttribute('aria-pressed',String(p[k])===v))}
  box.append(seg);box.dataset.row=k
 }
 keys(page){
  for(const [group,list] of ACTIONS){
   page.append(el('h3','',group))
   for(const [id,label] of list){
    const box=el('div','setting bind');box.append(el('span','',label))
    for(const slot of [0,1]){
     const b=el('button','key');b.setAttribute('aria-label',label+(slot?', second key':', key'));b.onclick=()=>{this.wait={id,slot,b};this.sync()};box.append(b)
     this.fields.push(()=>{const k=this.prefs.binds[id][slot],w=this.wait?.b===b;b.classList.toggle('waiting',w);b.classList.toggle('none',!k&&!w);b.textContent=w?'Press a key':k?keyName(k):slot?'+':'Not set'})
    }
    page.append(box)
   }
  }
  page.append(el('p','setNote','Click a box, then press a key, a mouse button or turn the wheel. Esc cancels and Delete clears it. Avoid Ctrl for moving: your browser closes the page on Ctrl+W.'))
 }
 cancel(){if(this.wait){this.wait=null;this.sync()}}
 bind(code){
  const {id,slot}=this.wait
  if(code==='Escape'){this.cancel();return}
  if(code!=='Delete'&&!bindable(code)){this.toast('Your browser or the menu needs that key. Pick another.',2200);return}
  const {binds,lost}=assign(this.prefs.binds,id,slot,code==='Delete'?'':code);this.prefs.binds=binds;this.wait=null;this.changed(['binds']);this.sync();this.sound('click')
  if(lost)this.toast(keyName(code)+' was taken from “'+labelOf(lost)+'”'+(binds[lost].some(Boolean)?'.':', which now has no key.'),3400)
 }
 show(id){this.page=id;this.wait=null;for(const [k,p] of Object.entries(this.pages))p.hidden=k!==id;for(const b of $('setTabs').children)b.setAttribute('aria-pressed',b.dataset.page===id);$('setReset').hidden=id==='cross';$('setBody').scrollTop=0;if(id==='cross')this.cross(this.pages.cross);this.sync()}
 // Puts the main menu's own settings back.
 plain(){for(const [k,,v] of LOBBY)this.prefs[k]=v;this.changed(LOBBY.map(r=>r[0]));this.sync();this.sound('click')}
 reset(){
  const keys=TABS[this.page][1].filter(r=>ROWS[r[0]]).map(r=>r[0]);for(const k of keys)this.prefs[k]=ROWS[k][2]
  if(this.page==='keys'){this.prefs.binds=defaults();keys.push('binds')}
  this.changed(keys);this.sync();this.sound('click');this.toast(TABS[this.page][0]+' settings are back to normal.',1800)
 }
 sync(){for(const f of this.fields)f();for(const e of document.querySelectorAll('[data-key]'))e.textContent=hint(this.prefs.binds,e.dataset.key)}
}
