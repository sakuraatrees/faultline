import {colors} from './sim.mjs'
import {GUNS} from './weapons.mjs'
import {MAPS,mapIds} from './maps.mjs'
export const $=id=>document.getElementById(id)
const paths={
 signal:'M3 20v-3m5 3v-7m5 7V9m5 11V4',
 audio:'M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14',
 mute:'M11 4 5 9H2v6h3l6 5ZM16 9l6 6m0-6-6 6',
 close:'M5 5l14 14M19 5 5 19',search:'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15.5 15.5 21 21',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 gear:'M10 2h4l.7 2.75 2.3.98 2.5-1.25 2 3.5-2.2 1.8v4.2l2.2 1.9-2 3.5-2.5-1.2-2.3 1L14 22h-4l-.7-2.8-2.3-1-2.5 1.2-2-3.5 2.2-1.9V9.8L2.5 8l2-3.5L7 5.73l2.3-.98ZM15.4 12a3.4 3.4 0 1 1-6.8 0 3.4 3.4 0 0 1 6.8 0Z',
 pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
 bomb:'m14 5 2-2 5 5-2 2m-4.5-4.5a8.5 8.5 0 1 0 4 4ZM20 4l2-2M6 13q0-3 3-4',
 flag:'M5 22V3c5-4 9 4 16 0v11c-7 4-11-4-16 0',
 duel:'M4 3l3 1 13 16m-5-2 5-4m0 7 1-1M3 3l1 4 6 6M21 3l-4 1-3 4M21 3l-1 4-5 6M4 15l5 4m-6 2 6-7',
 squad:'M15 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM6 20v-2a6 5 0 0 1 12 0v2ZM18 5q5 3 0 6m2 3q3 1 3 5M6 5q-5 3 0 6m-2 3q-3 1-3 5',
 bot:'M6 7h12q3 0 3 3v8q0 2-3 2H6q-3 0-3-2v-8q0-3 3-3ZM12 7V3m-1 0h2M8 12v3m8-3v3M1 12v3m22-3v3',
 target:'M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM12 2v6m0 8v6M2 12h6m8 0h6',
 user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21v-2a8 5 0 0 1 16 0v2',
 pen:'m4 16-1 5 5-1L21 7l-4-4ZM14 6l4 4',
 shuffle:'M3 6h3c5 0 7 12 11 12h4l-3-3m0 6 3-3M3 18h3q2 0 4-4m4-5q1-3 3-3h4l-3-3m0 6 3-3',
 down:'m5 9 7 7 7-7',arrows:'m4 5 7 7-7 7m9-14 7 7-7 7',
 invite:'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM2 20v-1a8 5 0 0 1 14-3m3-6v8m-4-4h8',
 copy:'M8 8h12v13H8ZM4 16H3V3h13v1',
 level:'M4 19v-6m8 6V9m8 10V5'}
// A speaker with a small gear in its corner.
const tunes=()=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path stroke-width="2.4" transform="translate(-1 -1) scale(.78)" d="M11 4 5 9H2v6h3l6 5ZM15 8a6 6 0 0 1 1.6 3.4M18 5a10 10 0 0 1 3 5"/><path stroke-width="3.3" transform="translate(11 11) scale(.54)" d="'+paths.gear+'"/></svg>'
export function icon(key){return key==='tunes'?tunes(): '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="'+(key==='arrows'?3:1.9)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[key]+'"/></svg>'}
const silhouettes={
side:'M50 23H148V38H98L94 44H86L79 69H53L61 42H48ZM54 19H65V24H54M136 19H142V24H136',
hawk:'M39 20H154L163 25V38H112L99 45H85L76 70H45L55 43L38 36ZM52 15H61V21H52M149 16H155V21H149',
smg:'M19 26L53 31H70V21H139V27H155V32H185V40H151V44H111L109 73H94V45H79L72 65H56L63 43H54V39H27L23 50H18ZM86 20V12H104V21M118 45H137V50H118',
rifle:'M7 25L38 29V32H54V24H107V28H155V33H181V31H195V40H181V38H155V44H113L122 70L104 74L95 47H76L68 65H52L59 44H45V40H29L10 53H7ZM69 24V16H64V12H96V20H88V25M138 28V19H144L147 28',
rail:'M3 29L46 35H52V27H112V31H158V33H183V30H198V39H183V37H151L146 42H98V57H82V43H66L56 60H44L51 43H31L5 53ZM46 20V12H63L72 15H92L105 9H118V24H105L92 20H88V28H78V20H69V28H61V20ZM126 41H130L151 59H147Z',
armor:'M71 9L87 6L91 19H109L113 6L129 9L127 29L137 38L132 69H68L63 38L73 29ZM77 36V41H123V36ZM77 49V54H123V49Z',
smoke:'M84 22H115V71H84ZM89 21V7H115L129 15L126 19L110 13V22M86 36V40H113V36ZM86 55V59H113V55Z'}
silhouettes.kit='M60 30H88V22Q88 16 94 16H112Q118 16 118 22V30H146V68H60ZM94 30H112V22H94ZM98 38V45H90V53H98V60H108V53H116V45H108V38Z'
silhouettes.helmet='M66 50C64 22 80 7 102 7S138 22 138 42L133 47H112L107 60H95L93 50ZM74 40H128V36H74ZM66 55H86V60H68Z'
// Flat stand-in pictures for when 3D previews are unavailable.
const flat=id=>silhouettes[id]||silhouettes[GUNS[id]?.group==='pistol'||id==='zeus'?'side':GUNS[id]?.type==='Sniper rifle'?'rail':GUNS[id]?.type==='Submachine gun'?'smg':'rifle']
export const symbol=id=>'<svg viewBox="0 0 204 80" fill="currentColor" fill-rule="evenodd" aria-hidden="true"><path d="'+flat(id)+'"/></svg>'
const plans=new Map()
// The still part of the radar is drawn once per map.
function plan(n,map,guide){
 const key=map.id+n+guide;if(plans.has(key))return plans.get(key)
 const a=document.createElement('canvas'),c=a.getContext('2d'),s=n/64;a.width=a.height=n;c.translate(n/2,n/2);c.scale(s,s)
 c.fillStyle='#0a131df1';c.fillRect(-32,-32,64,64)
 c.fillStyle='#24313b';c.fillRect(-27,-29,54,58)
 c.lineWidth=.15;c.strokeStyle='#62738066'
 for(let i=-25;i<=25;i+=5){c.beginPath();c.moveTo(i,-29);c.lineTo(i,29);c.moveTo(-27,i);c.lineTo(27,i);c.stroke()}
 for(let b of map.boxes){c.fillStyle=b.k==='dais'?'#3c4c55':b.h<1.5?'#53606a':'#788792';c.fillRect(b.l,b.t,b.w,b.d)}
 c.textAlign='center'
 for(let a of map.sites){
  c.fillStyle='#e9942a66';c.fillRect(a.x-5,a.z-5,10,10)
  c.fillStyle='#ffe299';c.font='bold 5px Arial';c.fillText(a.id,a.x,a.z+2)
 }
 if(guide){
  c.font='bold 2.4px Arial'
  for(let i=0;i<2;i++){c.fillStyle=colors[i];c.fillText(i?'WARDENS':'RAIDERS',0,i?-24:26)}
 }
 plans.set(key,a);return a
}
export function radar(c,players,me,r,map,guide=false){
 let n=c.canvas.width,s=n/64
 c.clearRect(0,0,n,n);c.drawImage(plan(n,map,guide),0,0);c.save();c.translate(n/2,n/2);c.scale(s,s)
 for(const s of r.smokes||[]){c.fillStyle='#c3cbd0b0';c.beginPath();c.arc(s.x,s.z,3.6,0,Math.PI*2);c.fill()}
 for(const f of r.fires||[]){c.fillStyle='#ff7a22b0';c.beginPath();c.arc(f.x,f.z,2.7,0,Math.PI*2);c.fill()}
 for(let p of players){
  if(!p.alive||me.team!==p.team)continue
  c.fillStyle=me.id===p.id?'white':colors[p.team]
  c.save();c.translate(p.x,p.z);c.rotate(p.yaw)
  c.beginPath();c.moveTo(0,-2.8);c.lineTo(1.7,1.6);c.lineTo(0,.9);c.lineTo(-1.7,1.6);c.fill();c.restore()
 }
 if(r.bomb){c.fillStyle='#ff4839';c.fillRect(r.bomb.x-1.5,r.bomb.z-1.5,3,3)}
 c.restore()
}
export function initUI(){
 document.querySelectorAll('[data-i]').forEach(e=>e.innerHTML=icon(e.dataset.i))
 for(let i=0;i<35;i++){
  let e=document.createElement('b')
  e.style.cssText='top:'+Math.random()*110+'%;left:'+Math.random()*100+'%;width:'+(1+Math.random()*5)+'px;height:1px;animation-delay:-'+Math.random()*12+'s;animation-duration:'+(7+Math.random()*9)+'s'
  $('embers').append(e)
 }
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{
  for(let t of document.querySelectorAll('nav button')){
   $(t.dataset.tab).hidden=t!==b;t.classList.toggle('active',t===b)
  }
  $('menu').classList.toggle('other',b.dataset.tab!=='play')
 })
 for(let [k,v] of Object.entries({'W A S D':'Move','Mouse 1':'Fire','Space':'Hold to hop (loud)','Mouse 2':'Aim / scope / stab','Shift':'Walk quietly','C':'Crouch','R':'Reload','1 / 2 / 3 / 4':'Weapons, knife, Zeus','5':'Next grenade','6 / 7 / 8 / 0':'HE, flash, smoke, fire','G':'Drop weapon','H / 9':'Empty hands','F':'Inspect weapon','Q':'Last weapon','E':'Plant / defuse / pick up','B':'Buy gear','Tab':'Scoreboard','L':'Release or lock mouse','Esc':'Match menu','M':'Mute effects','N':'Bots, in practice'}))$('keys').innerHTML+='<span><kbd'+(k==='L'?' data-bind':'')+'>'+k+'</kbd>'+v+'</span>'
 for(let id of mapIds){
  let b=document.createElement('button')
  b.textContent=MAPS[id].name
  b.onclick=()=>{
   for(let q of $('atlasTabs').children)q.classList.toggle('selected',q===b)
   $('atlasName').textContent=MAPS[id].name
   radar($('atlas').getContext('2d'),[],null,{},MAPS[id],true)
  }
  $('atlasTabs').append(b)
 }
 $('atlasTabs').firstChild.click()

}
