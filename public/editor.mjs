// The Maps page: your maps, everyone's maps on this host, and the editor.
import {SOLO,post} from './link.mjs'
import {MAPS,mapIds} from './maps.mjs'
import {THEMES,LIMIT,STARTS,SPAWNS,read,pack,text,build,inspect,copyOf,start,fresh,cover,ranges,tidy} from './mapfile.mjs'
import {Scout} from './scout.mjs'
import {icon} from './ui.mjs'
const $=id=>document.getElementById(id),near=v=>Math.round(v*100)/100+0,clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
const el=(tag,cls='',words='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(words)e.textContent=words;return e}
const button=(words,cls,go,sign='')=>{const b=el('button',cls);if(sign)b.innerHTML=icon(sign);b.append(words);b.onclick=go;return b}
// How each kind is drawn on the plan and as a plain block.
const TONES={base:[0x8f979c,0xa8663f,0x4f7f8c],container:[0x8f979c,0xb0592f,0x3d7488],crate:[0xb78d5a],shop:[0x9a5f52,0xa9a498,0x83878a,0x86685d],kiosk:[0x3fc4e6],van:[0xb5b8ba,0x9a3b3b,0x4a7488,0xb09a78],vend:[0xd0447f,0x2f93b5,0x7a56c4,0xd08a34],keep:[0x8f8a7e,0x7d7a70],rampart:[0x9b968a],pillar:[0xb5b0a2],crypt:[0x74776d],tomb:[0xa6a495],brazier:[0x4fd68a],coil:[0xc58244],bench:[0x6f8078],dais:[0xc0b689],throne:[0xc9a24b],
 rock:[0x8b8880,0x6f6c66,0xa19d94],tree:[0x5a7d3a,0x4a6b33,0x6c8b42],bigtree:[0x9a4a34],log:[0x86603f],stump:[0xa67d4f],table:[0x9b7754],board:[0x2f7a46],slide:[0x4b77b5],post:[0x90704c],mound:[0x7d6c4c],slab:[0x9f937f],cottage:[0xcdbb9b,0xa84c3e,0x6c8a78,0x7f95ad],stall:[0xc04a3f,0x3c7d56,0x4470a6],gift:[0xb8343a,0x35794f,0x3b68a5],snowman:[0xeef3fa],fir:[0x2f6a48],sleigh:[0xb3262b],organ:[0xa8432f],stand:[0xc7a070],xmas:[0x2f7a4a],
 suite:[0x8f979c,0x5b87b8,0x5a6168],deck:[0x4a5058],screen:[0x6a4fb0],amp:[0x2f353b],case:[0x343a41,0x2f5fae,0x9aa3ab],helmet:[0x22262b,0x24469a],truck:[0xd98a24,0xd9dde1],tarp:[0xb9c6d2],sled:[0xb3262b,0x2456b8],heap:[0xeef3fa],tower:[0x7f8a94],tent:[0x2456b8,0xb3262b],seats:[0x2f5fae],upright:[0xe0b02a]}
export const tone=(k,v=0)=>TONES[k]?.[v]??TONES[k]?.[0]??0x8f979c,css=n=>'#'+n.toString(16).padStart(6,'0')
const FACES=new Set(['throne','organ','board','slide','sleigh','keep'])
// Draws a map from above. Used for cards and as the base of the editor's plan.
export function sketch(c,map,s){
 c.fillStyle='#262b32';c.fillRect(-27*s,-29*s,54*s,58*s)
 for(const q of map.sites){c.fillStyle='#e9942a38';c.fillRect((q.x-4.9)*s,(q.z-4.9)*s,9.8*s,9.8*s)}
 for(const b of [...map.boxes].sort((a,b)=>a.h-b.h))if(b.k!=='wall'){c.fillStyle=css(tone(b.k,b.v-(THEMES[map.theme].pieces[b.k]?.from||0)));c.globalAlpha=b.h<.5?.45:b.h<1.6?.8:1;c.fillRect(b.l*s,b.t*s,b.w*s,b.d*s)}
 c.globalAlpha=1;c.textAlign='center';c.textBaseline='middle';c.font='bold '+5.5*s+'px Cond,Arial';for(const q of map.sites){c.lineWidth=.7*s;c.strokeStyle='#0e1013b0';c.strokeText(q.id,q.x*s,q.z*s);c.fillStyle='#ffd58a';c.fillText(q.id,q.x*s,q.z*s)}
}
export function thumb(map){const a=el('canvas','plan'),n=232;a.width=n*54/58;a.height=n;const c=a.getContext('2d');c.translate(a.width/2,n/2);sketch(c,map,n/58);return a}
export class Maker{
 // o: send, ui, toast, token(), author(), play(id), left()
 constructor(o){
  Object.assign(this,o);this.list=[];this.known=new Map();this.picks=new Set();this.watchers=new Set();this.theme='relay'
  try{this.mine=JSON.parse(localStorage.getItem('fl.maps'))||[]}catch{this.mine=[]}
  this.mine=(Array.isArray(this.mine)?this.mine:[]).filter(m=>m&&typeof m.key==='string'&&!read(m.map).error).slice(0,40);this.page()
 }
 get open(){return !!this.def}
 store(){try{localStorage.setItem('fl.maps',JSON.stringify(this.mine));return true}catch{this.toast('This browser has no room to keep your map. Save it as a file.',5000);return false}}
 // Maps shared on this host.
 update(list){this.list=list;if(!$('maker').hidden&&!this.open)this.shelf();for(const f of this.watchers)f()}
 async load(id){
  if(MAPS[id])return MAPS[id];if(this.known.has(id))return this.known.get(id)
  const job=fetch('maps/'+id+'.faultline').then(r=>r.ok?r.text():Promise.reject()).then(t=>{const {def,error}=read(t);if(error)throw Error(error);return Object.assign(build(def,id),{def})});this.known.set(id,job);job.catch(()=>this.known.delete(id));return job
 }
 // A picture of a shared map, filled in when it scrolls into view.
 card(id){
  const box=el('span','planBox');this.eye??=new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){this.eye.unobserve(e.target);this.load(e.target.dataset.id).then(m=>e.target.replaceChildren(thumb(m))).catch(()=>{})}});box.dataset.id=id;this.eye.observe(box);return box
 }
 async post(job,extra={}){
  try{return await post({job,map:pack(this.def),token:this.token(),by:this.author(),...extra})}
  catch{return {errors:[{text:'The host did not answer. Try again.'}],tips:[]}}
 }
 page(){
  const box=$('maker');box.replaceChildren()
  this.home=el('div','makeHome');this.bench=el('div','makeBench');this.bench.hidden=true;box.append(this.home,this.bench)
  this.file=el('input');this.file.type='file';this.file.accept='.faultline';this.file.hidden=true;this.file.onchange=()=>{const f=this.file.files[0];this.file.value='';if(f)this.take(f)};box.append(this.file)
  box.ondragover=e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()};box.ondrop=e=>{const f=e.dataTransfer?.files[0];if(f){e.preventDefault();this.take(f)}}
  document.addEventListener('keydown',e=>this.key(e))
 }
 async take(f){
  if(f.size>LIMIT.bytes){this.toast('This file is too big to be a Faultline map.',4000);return}
  const {def,error}=read(await f.text());if(error){this.toast(error,4500);return}
  this.begin(def);this.toast('Opened '+def.name+'.')
 }
 // The list of maps, and starting a new one.
 shelf(){
  const h=this.home,top=el('div','pageTop');h.replaceChildren(top);top.append(el('h2','','MAPS'),el('span','note',SOLO?'Make a map and test it with bots.':'Make a map, test it, then share it with everyone on this host.'),el('span','push'),button('Open file','outline',()=>this.file.click(),'folder'))
  const cols=el('div','makeCols');h.append(cols)
  const fresh_=el('section','makeNew');cols.append(fresh_);fresh_.append(el('h3','','New map'),el('span','label','Theme'));const chips=el('div','chips');fresh_.append(chips)
  for(const [id,t] of Object.entries(THEMES)){const b=button(t.name,'chip',()=>{this.theme=id;this.ui('tick');this.shelf()});b.setAttribute('aria-pressed',this.theme===id);chips.append(b)}
  fresh_.append(el('span','label','Start from'));const starts=el('div','starts');fresh_.append(starts)
  const offer=(name,about,def)=>{const b=button('','start',()=>{this.ui('click');this.begin(def())}),w=el('span');w.append(el('b','',name),el('small','',about));b.append(thumb(build(def(),'x')),w);starts.append(b)}
  for(const s of STARTS)offer(s.name,s.about,()=>start(s.id,this.theme));offer(MAPS[this.theme].name,'A copy of the real map to change.',()=>copyOf(this.theme))
  const lists=el('div','makeLists');cols.append(lists);const part=(name,none,items)=>{const s=el('section');s.append(el('h3','',name));if(!items.length)s.append(el('p','none',none));else{const g=el('div','mapCards');g.append(...items);s.append(g)}lists.append(s)}
  part('Your maps','Maps you make are kept in this browser.',this.mine.map(m=>{const {def}=read(m.map),c=el('div','mapCard');const go=button('','face',()=>{this.ui('click');this.begin(def,m)});go.append(thumb(build(def,'x')),el('b','',def.name),el('small','',THEMES[def.theme].name+(this.list.some(q=>q.id===m.shared&&q.mine)?', shared':'')));c.append(go,this.sure('Delete',()=>{this.mine=this.mine.filter(q=>q!==m);this.store();this.shelf()}));return c}))
  if(!SOLO)part('On this host','Nobody has shared a map yet.',this.list.map(m=>{const c=el('div','mapCard'),go=button('','face',()=>{this.ui('click');this.play(m.id)});go.append(this.card(m.id),el('b','',m.name),el('small','','By '+m.by));go.title='Play in practice';const row=el('div','cardRow');row.append(button('Edit a copy','plainLink',()=>this.load(m.id).then(q=>{const def=structuredClone(q.def||read(pack(this.defOf(q))).def);this.begin(def)}).catch(()=>this.toast('Could not load that map.'))));if(m.mine||this.host)row.append(this.sure('Remove',()=>this.send({type:'unshare',id:m.id})));c.append(go,row);return c}))
 }
 // A map that arrived for a match, back as a definition.
 defOf(m){return {name:m.name,theme:m.theme,sites:m.sites.map(s=>[s.x,s.z]),posts:m.posts.map(p=>[p.x,p.z]),pieces:m.boxes.filter(b=>b.k!=='wall').map(b=>({k:b.k,x:b.x,z:b.z,w:b.turn%2?b.d:b.w,d:b.turn%2?b.w:b.d,h:b.h,v:b.v-(THEMES[m.theme].pieces[b.k].from||0),t:b.turn}))}}
 // Asks again before doing something that can't be undone.
 sure(words,go){const b=button(words,'plainLink',()=>{if(b.dataset.sure){go();return}b.dataset.sure=1;b.textContent='Sure?';setTimeout(()=>{delete b.dataset.sure;b.textContent=words},2600)});return b}
 begin(def,kept){
  this.def=structuredClone(def);this.kept=kept||{key:Date.now().toString(36)+Math.random().toString(36).slice(2,6),shared:''};if(!kept)this.kept.fresh=true
  this.past=[];this.next=[];this.picks.clear();this.placing=null;this.zoom=1;this.pan=[0,0];this.result='';this.home.hidden=true;this.bench.hidden=false;this.layout();this.changed(false,0)
 }
 layout(){
  const b=this.bench;b.replaceChildren();const bar=el('div','makeBar');b.append(bar)
  const name=el('input');name.maxLength=LIMIT.name;name.value=this.def.name;name.spellcheck=false;name.setAttribute('aria-label','Map name');name.onchange=()=>{const v=tidy(name.value)||'Untitled';name.value=v;if(v!==this.def.name){this.mark();this.def.name=v;this.changed()}};const field=el('label','field');field.append(name)
  this.undoB=button('','icon',()=>this.step(this.past,this.next),'undo');this.undoB.title='Undo (Ctrl+Z)';this.redoB=button('','icon redo',()=>this.step(this.next,this.past),'undo');this.redoB.title='Redo (Ctrl+Y)';for(const q of [this.undoB,this.redoB])q.setAttribute('aria-label',q.title)
  this.playB=button('Test play','outline',()=>this.test(),'target');this.shareB=button('Share','cta',()=>this.share());if(SOLO){this.shareB.classList.add('shut');this.shareB.title='Sharing needs multiplayer'}
  bar.append(button('All maps','outline',()=>{this.ui('tick');this.leave()},'back'),field,this.undoB,this.redoB,el('span','push'),button('Save file','outline',()=>this.save(),'save'),this.playB,this.shareB)
  const body=el('div','makeBody');b.append(body)
  // Pieces to place.
  const pal=el('div','palette');body.append(pal);pal.append(el('h3','',THEMES[this.def.theme].name+' pieces'));this.tools=new Map()
  for(const [k,p] of Object.entries(THEMES[this.def.theme].pieces)){const q=button('','piece',()=>{this.ui('tick');this.placing=this.placing?.k===k?null:fresh(this.def.theme,k);this.picks.clear();this.side();this.draw()}),sw=el('i');sw.style.background=css(tone(k));q.append(sw,el('span','',p.name),el('em'));this.tools.set(k,q);pal.append(q)}
  // The plan.
  const mid=el('div','planArea');body.append(mid);const c=this.plan=el('canvas');mid.append(c);this.hintB=el('div','planHint');mid.append(this.hintB);this.mouse(c);this.sized?.disconnect();this.sized=new ResizeObserver(()=>this.draw());this.sized.observe(c)
  // 3D view, what is selected, and the check.
  const right=el('div','makeSide');body.append(right);const view=el('div','scoutBox'),cv=el('canvas');view.append(cv);right.append(view);const sw=button('Finished look','chip',()=>{const on=!this.scout.full;this.scout.art(on);sw.setAttribute('aria-pressed',on);this.ui('tick')});sw.setAttribute('aria-pressed',true);view.append(sw)
  this.info=el('div','pieceInfo');this.report=el('div','makeReport');right.append(this.info,this.report)
  this.scout?.close();try{this.scout=new Scout(cv,tone)}catch(e){console.error(e);this.scout=null;view.hidden=true}
 }
 leave(){this.keep();this.scout?.close();this.scout=null;this.sized?.disconnect();this.def=null;this.bench.hidden=true;this.bench.replaceChildren();this.home.hidden=false;this.left();this.shelf()}
 // Called when the page is shown or hidden by the menu.
 shown(on){if(on){if(this.open){this.scout?.wake();this.draw()}else this.shelf()}else if(this.open){this.scout?.rest();this.left()}}
 // Undo keeps whole copies, which are small.
 mark(){this.past.push(JSON.stringify(this.def));if(this.past.length>120)this.past.shift();this.next=[]}
 step(from,to){if(!from.length)return;to.push(JSON.stringify(this.def));this.def=JSON.parse(from.pop());this.picks.clear();const n=this.bench.querySelector('.makeBar input');if(n)n.value=this.def.name;this.changed()}
 keep(){
  if(!this.def)return;const m=this.kept;if(m.fresh&&!this.past.length)return
  delete m.fresh;m.map=pack(this.def);if(!this.mine.includes(m)){this.mine.unshift(m);if(this.mine.length>40){this.mine.pop();this.toast('Only your 40 newest maps are kept here. Save older ones as files.',4500)}}this.store()
 }
 changed(save=true,hot){
  this.map=build(this.def,'bench');this.check=inspect(this.map);this.result='';if(save){clearTimeout(this.saver);this.saver=setTimeout(()=>this.keep(),500)}
  this.scout?.set(this.map,hot);this.side();this.draw()
 }
 side(){
  const n=k=>this.def.pieces.filter(q=>q.k===k).length,full=this.def.pieces.length>=LIMIT.pieces
  for(const [k,b] of this.tools){const most=THEMES[this.def.theme].pieces[k].max||60;b.disabled=full||n(k)>=most;b.setAttribute('aria-pressed',this.placing?.k===k);b.querySelector('em').textContent=n(k)||''}
  this.undoB.disabled=!this.past.length;this.redoB.disabled=!this.next.length
  const i=this.info,one=this.picks.size===1?[...this.picks][0]:null;i.replaceChildren()
  if(one&&one.k)this.piece(i,one)
  else if(this.picks.size){i.append(el('h3','',one?one.site!=null?'Site '+'AB'[one.site]:'Warden bot spot':this.picks.size+' selected'),el('p','',one?one.site!=null?'Drag it to where the charge should be planted.':'A Warden bot holds this place. Drag it to move it.':''));if(!one)i.append(this.acts())}
  else{i.append(el('h3','',this.def.pieces.length+' / '+LIMIT.pieces+' pieces'),el('p','','Pick a piece on the left, then click the plan. Raiders start at the bottom, Wardens at the top.'));if(this.def.posts)i.append(button('Choose bot spots for me','outline',()=>{this.mark();this.def.posts=null;this.changed()}))}
  const r=this.report,{errors,tips}=this.check;r.replaceChildren(el('h3',errors.length?'bad':'good',errors.length?'Fix before playing':'Ready to play'))
  for(const [list,cls] of [[errors,'bad'],[tips,'tip']])for(const e of list){const b=button(e.text,'finding '+cls,()=>{this.flash=e.at;this.draw();setTimeout(()=>{this.flash=null;this.draw()},1800)});r.append(b)}
  const t=button('Bot trial','outline',()=>this.trial());t.disabled=!!errors.length||this.busy;t.title='Bots play about 40 quick rounds to see if the sides are even';r.append(t);if(this.result)r.append(el('p','verdict',this.result))
  this.playB.disabled=!!errors.length||!!this.busy;this.shareB.disabled=SOLO||this.playB.disabled
 }
 piece(i,q){
  const p=THEMES[this.def.theme].pieces[q.k],g=ranges(this.def.theme,q.k);i.append(el('h3','',p.name))
  if(p.looks){const c=el('div','chips');p.looks.forEach((name,v)=>{const b=button(name,'chip',()=>{this.mark();q.v=v;this.changed()});b.setAttribute('aria-pressed',q.v===v);c.append(b)});i.append(c)}
  for(const [k,name] of [['w',p.square?'Width':'Length'],['d','Depth'],['h','Height']]){
   const [lo,hi]=g[k];if(hi-lo<.05||k==='d'&&p.square)continue
   const row=el('label','setting'),s=el('span','slide'),r=el('input'),out=el('output');r.type='range';r.min=lo;r.max=hi;r.step=.1;r.value=q[k];r.setAttribute('aria-label',name)
   const paint=()=>{out.textContent=q[k].toFixed(1)+' m';r.style.setProperty('--v',(q[k]-lo)/(hi-lo)*100+'%')};let began=false;paint()
   r.oninput=()=>{if(!began){began=true;this.mark()}q[k]=near(clamp(+r.value,lo,hi));if(p.square)q.d=q.w;this.inside(q);paint();this.map=build(this.def,'bench');this.draw()};r.onchange=()=>{began=false;this.changed()}
   s.append(r,out);row.append(el('span','',name),s);i.append(row)
  }
  i.append(this.acts())
 }
 acts(){const d=el('div','acts');for(const [n,f,t] of [['Turn',()=>this.turn(),'R'],['Duplicate',()=>this.copy(),'Ctrl+D'],['Mirror copy',()=>this.mirror(),'Adds a copy on the other side of the map'],['Delete',()=>this.cut(),'Del']]){const b=button(n,'outline',f);b.title=t;d.append(b)}return d}
 inside(q){const [a,b]=q.k?cover(q):[0,0],W=q.k?27-a/2:q.site!=null?22:26.4,D=q.k?29-b/2:q.site!=null?17:28.4;q.x=near(clamp(q.x,-W,W));q.z=near(clamp(q.z,-D,D))}
 room(k,n=1){const most=THEMES[this.def.theme].pieces[k].max||60;return this.def.pieces.length+n<=LIMIT.pieces&&this.def.pieces.filter(q=>q.k===k).length+n<=most}
 turn(){if(this.placing){this.placing.t=(this.placing.t+1)%4;this.draw();return}const l=[...this.picks].filter(q=>q.k);if(!l.length)return;this.mark();for(const q of l){q.t=(q.t+1)%4;this.inside(q)}this.changed()}
 cut(){const l=[...this.picks].filter(q=>q.k);if(!l.length)return;this.mark();this.def.pieces=this.def.pieces.filter(q=>!l.includes(q));this.picks.clear();this.changed()}
 add(list){
  const got=[];this.mark();for(const q of list)if(this.room(q.k)){this.inside(q);this.def.pieces.push(q);got.push(q)}
  if(got.length<list.length)this.toast('There is no room for more of those pieces.');if(!got.length){this.past.pop();return}
  this.picks=new Set(got);this.changed()
 }
 copy(){const l=[...this.picks].filter(q=>q.k);if(l.length)this.add(l.map(q=>({...q,x:q.x+1,z:q.z+1})))}
 mirror(){const l=[...this.picks].filter(q=>q.k&&Math.abs(q.x)>.4);if(l.length)this.add(l.map(q=>({...q,x:near(-q.x),t:q.t%2?4-q.t:q.t})));else this.toast('Those pieces are already in the middle.')}
 // Things you can grab. Sites and bot spots write themselves back when moved.
 grips(){
  const own=this;this.marks??=[];this.marks=[...[0,1].map(i=>({site:i})),...[0,1,2,3,4].map(i=>({post:i}))].map((o,n)=>{const old=this.marks[n]||o,s=o.site!=null?own.def.sites[o.site]:own.def.posts?own.def.posts[o.post]:[own.map.posts[o.post].x,own.map.posts[o.post].z];old.x=s[0];old.z=s[1];return old});return this.marks
 }
 settle(){for(const q of this.picks){if(q.site!=null)this.def.sites[q.site]=[near(q.x),near(q.z)];if(q.post!=null){this.def.posts??=this.map.posts.map(p=>[near(p.x),near(p.z)]);this.def.posts[q.post]=[near(q.x),near(q.z)]}}}
 // Screen and map positions.
 get scale(){const c=this.plan;return Math.min(c.clientWidth/56,c.clientHeight/60)*this.zoom}
 spot(e){const r=this.plan.getBoundingClientRect(),s=this.scale;return {x:(e.clientX-r.left-r.width/2-this.pan[0])/s,z:(e.clientY-r.top-r.height/2-this.pan[1])/s}}
 under(p){
  const g=this.grips(),near_=(q,r)=>Math.hypot(q.x-p.x,q.z-p.z)<r,s=this.scale
  for(const q of g)if(q.post!=null&&near_(q,Math.max(.5,8/s)))return q
  const hit=[...this.def.pieces].reverse().filter(q=>{const [a,b]=cover(q),m=3/s;return Math.abs(p.x-q.x)<a/2+m&&Math.abs(p.z-q.z)<b/2+m}).sort((a,b)=>b.h-a.h)[0]
  for(const q of g)if(q.site!=null&&near_(q,Math.max(1,12/s)))return q
  return hit||null
 }
 // Corners and edges for resizing, as directions from the middle.
 handles(q){const g=ranges(this.def.theme,q.k),grow=k=>g[k][1]-g[k][0]>.05,[X,Z]=q.t%2?[grow('d'),grow('w')]:[grow('w'),grow('d')],[a,b]=cover(q),out=[];for(const i of [-1,0,1])for(const j of [-1,0,1])if((i||j)&&(!i||X)&&(!j||Z))out.push({i,j,x:q.x+i*a/2,z:q.z+j*b/2});return out}
 mouse(c){
  const snap=(v,e)=>e.altKey?Math.round(v*10)/10:Math.round(v*2)/2;let act=null
  c.onpointerdown=e=>{
   c.setPointerCapture(e.pointerId);document.activeElement?.blur();const p=this.spot(e)
   if(e.button===1||e.button===2||this.space){if(this.placing&&e.button===2){this.placing=null;this.side();this.draw();return}act={pan:[e.clientX-this.pan[0],e.clientY-this.pan[1]]};return}
   if(this.placing){const q={...this.placing,x:snap(p.x,e),z:snap(p.z,e)};this.ui('click');this.add([q]);if(e.shiftKey&&this.room(q.k)){this.picks.clear()}else this.placing=null;this.side();this.draw();return}
   const one=this.picks.size===1?[...this.picks][0]:null,h=one?.k&&this.handles(one).find(h=>Math.hypot(h.x-p.x,h.z-p.z)*this.scale<9)
   if(h){const [a,b]=cover(one);act={h,q:one,l:one.x-a/2,r:one.x+a/2,t:one.z-b/2,b:one.z+b/2};return}
   const q=this.under(p)
   if(!q){if(!e.shiftKey)this.picks.clear();act={box:p,to:p,kept:new Set(this.picks)};this.side();this.draw();return}
   if(e.shiftKey){if(q.k){this.picks.has(q)?this.picks.delete(q):this.picks.add(q)}}else if(!this.picks.has(q))this.picks=new Set([q])
   act={from:p,lead:q,at:[...this.picks].map(o=>[o,o.x,o.z])};this.side();this.draw()
  }
  c.onpointermove=e=>{
   const p=this.spot(e);this.over=p
   if(!act){if(this.placing)this.ghost={...this.placing,x:snap(p.x,e),z:snap(p.z,e)};const one=this.picks.size===1?[...this.picks][0]:null,h=one?.k&&this.handles(one).find(h=>Math.hypot(h.x-p.x,h.z-p.z)*this.scale<9);c.style.cursor=this.placing?'copy':h?h.i&&h.j?h.i===h.j?'nwse-resize':'nesw-resize':h.i?'ew-resize':'ns-resize':this.under(p)?'move':'default';if(this.placing)this.draw();return}
   if(act.pan){this.pan=[e.clientX-act.pan[0],e.clientY-act.pan[1]];this.draw();return}
   if(act.box){act.to=p;const [l,r]=[act.box.x,p.x].sort((a,b)=>a-b),[t,b]=[act.box.z,p.z].sort((a,b)=>a-b);this.lasso=[l,t,r,b];this.picks=new Set(act.kept);for(const q of this.def.pieces)if(q.x>l&&q.x<r&&q.z>t&&q.z<b)this.picks.add(q);this.draw();return}
   if(act.h){
    const {q,h}=act,g=ranges(this.def.theme,q.k),turned=q.t%2,fit=(v,k)=>near(clamp(v,g[k][0],g[k][1])),p0=THEMES[this.def.theme].pieces[q.k];if(!act.moved){act.moved=true;this.mark()}
    // The opposite edge stays where it is.
    if(h.i){const k=turned?'d':'w',n=fit(h.i>0?snap(p.x,e)-act.l:act.r-snap(p.x,e),k);q[k]=n;q.x=near(h.i>0?act.l+n/2:act.r-n/2)}
    if(h.j){const k=turned?'w':'d',n=fit(h.j>0?snap(p.z,e)-act.t:act.b-snap(p.z,e),k);q[k]=n;q.z=near(h.j>0?act.t+n/2:act.b-n/2)}
    if(p0.square)q.w=q.d=h.i?turned?q.d:q.w:turned?q.w:q.d
    this.inside(q)
   }else{
    const dx=p.x-act.from.x,dz=p.z-act.from.z;if(!act.moved){if(Math.hypot(dx,dz)*this.scale<4)return;act.moved=true;this.mark()}
    // Everything moves by the same step, so a group keeps its shape.
    const [,x,z]=act.at.find(a=>a[0]===act.lead)||act.at[0],mx=snap(x+dx,e)-x,mz=snap(z+dz,e)-z;for(const [o,ox,oz] of act.at){o.x=near(ox+mx);o.z=near(oz+mz);this.inside(o)}this.settle()
   }
   this.map=build(this.def,'bench');this.draw()
  }
  c.onpointerup=c.onpointercancel=()=>{const a=act;act=null;this.lasso=null;if(a?.moved)this.changed();else{this.side();this.draw()}}
  c.onpointerleave=()=>{this.ghost=null;this.draw()};c.oncontextmenu=e=>e.preventDefault()
  c.addEventListener('wheel',e=>{e.preventDefault();const r=c.getBoundingClientRect(),mx=e.clientX-r.left-r.width/2,my=e.clientY-r.top-r.height/2,z=clamp(this.zoom*Math.exp(-e.deltaY*.0012),1,6),k=z/this.zoom;this.pan=z===1?[0,0]:[mx-(mx-this.pan[0])*k,my-(my-this.pan[1])*k];this.zoom=z;this.draw()},{passive:false})
 }
 key(e){
  if(!this.open||$('maker').hidden||$('menu').hidden||!$('overlay').hidden||/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)&&e.target.type!=='range')return
  const c=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),go=f=>{e.preventDefault();f()}
  if(c&&k==='z')go(()=>e.shiftKey?this.step(this.next,this.past):this.step(this.past,this.next));else if(c&&k==='y')go(()=>this.step(this.next,this.past))
  else if(c&&k==='d')go(()=>this.copy());else if(c&&k==='a')go(()=>{this.picks=new Set(this.def.pieces);this.side();this.draw()});else if(c&&k==='s')go(()=>this.save())
  else if(c)return
  else if(k==='delete'||k==='backspace')go(()=>this.cut());else if(k==='r')go(()=>this.turn())
  else if(k==='escape'){this.placing=this.ghost=null;this.picks.clear();this.side();this.draw()}
  else if(k.startsWith('arrow')&&this.picks.size&&e.target.type!=='range')go(()=>{const s=e.altKey?.1:.5,[x,z]={arrowleft:[-s,0],arrowright:[s,0],arrowup:[0,-s],arrowdown:[0,s]}[k];if(!e.repeat)this.mark();for(const q of this.picks){q.x=near(q.x+x);q.z=near(q.z+z);this.inside(q)}this.settle();this.changed()})
 }
 draw(){if(this.due)return;this.due=requestAnimationFrame(()=>{this.due=0;if(this.open)this.paint()})}
 paint(){
  const a=this.plan,k=Math.min(2,devicePixelRatio),w=a.clientWidth,h=a.clientHeight;if(!w||!h)return
  if(a.width!==Math.round(w*k)||a.height!==Math.round(h*k)){a.width=Math.round(w*k);a.height=Math.round(h*k)}
  const c=a.getContext('2d'),s=this.scale;c.setTransform(k,0,0,k,0,0);c.clearRect(0,0,w,h);c.translate(w/2+this.pan[0],h/2+this.pan[1])
  sketch(c,this.map,s)
  // One metre squares, with a stronger line every five.
  for(const [n,o] of [[1,'#ffffff0a'],[5,'#ffffff1c']]){if(n===1&&s<7)continue;c.strokeStyle=o;c.lineWidth=1;c.beginPath();for(let i=-25;i<=25;i+=n){c.moveTo(i*s,-29*s);c.lineTo(i*s,29*s)}for(let i=-25;i<=25;i+=n){c.moveTo(-27*s,i*s);c.lineTo(27*s,i*s)}c.stroke()}
  c.strokeStyle='#59616b';c.lineWidth=3;c.strokeRect(-27*s-1.5,-29*s-1.5,54*s+3,58*s+3)
  for(const p of SPAWNS){c.fillStyle=p.team?'#64c6ff':'#ffb337';c.beginPath();c.arc(p.x*s,p.z*s,.4*s,0,7);c.fill()}
  const edge=q=>{const [b,d]=cover(q);return [(q.x-b/2)*s,(q.z-d/2)*s,b*s,d*s]}
  for(const q of this.def.pieces){c.strokeStyle='#0e101380';c.lineWidth=1;c.strokeRect(...edge(q));if(FACES.has(q.k)){const [b,d]=cover(q),t=q.t*Math.PI/2,x=Math.sin(t),z=Math.cos(t);c.fillStyle='#ffffffb0';c.beginPath();const X=(q.x+x*b/2)*s,Z=(q.z+z*d/2)*s,r=.4*s;c.moveTo(X,Z);c.lineTo(X-x*r-z*r,Z-z*r-x*r);c.lineTo(X-x*r+z*r,Z-z*r+x*r);c.fill()}}
  for(const g of this.grips())if(g.post!=null){c.fillStyle='#64c6ff';c.strokeStyle='#0e1013';c.lineWidth=1.5;c.beginPath();for(let i=0;i<4;i++)c.lineTo(g.x*s+Math.sin(i*1.571)*.55*s,g.z*s+Math.cos(i*1.571)*.55*s);c.closePath();c.fill();c.stroke()}
  for(const q of this.picks){
   c.strokeStyle='#fff';c.lineWidth=2;if(q.k)c.strokeRect(...edge(q));else{c.beginPath();c.arc(q.x*s,q.z*s,(q.site!=null?1.7:.9)*s,0,7);c.stroke()}
   if(q.k&&this.picks.size===1){for(const g of this.handles(q)){c.fillStyle='#fff';c.strokeStyle='#0e1013';c.lineWidth=1;c.fillRect(g.x*s-4,g.z*s-4,8,8);c.strokeRect(g.x*s-4,g.z*s-4,8,8)}const [b,d]=cover(q);c.font='600 12px Barlow,Arial';c.textBaseline='bottom';c.lineWidth=3;c.strokeStyle='#0e1013';const words=b.toFixed(1)+' × '+d.toFixed(1)+' m, '+q.h.toFixed(1)+' high';c.strokeText(words,q.x*s,(q.z-d/2)*s-8);c.fillStyle='#fff';c.fillText(words,q.x*s,(q.z-d/2)*s-8)}
  }
  if(this.placing&&this.ghost){const q=this.ghost;q.t=this.placing.t;c.globalAlpha=.55;c.fillStyle=css(tone(q.k,q.v));c.fillRect(...edge(q));c.globalAlpha=1;c.strokeStyle='#fff';c.lineWidth=1.5;c.strokeRect(...edge(q))}
  if(this.lasso){const [l,t,r,b]=this.lasso;c.fillStyle='#ffffff14';c.strokeStyle='#ffffff90';c.lineWidth=1;c.fillRect(l*s,t*s,(r-l)*s,(b-t)*s);c.strokeRect(l*s,t*s,(r-l)*s,(b-t)*s)}
  if(this.flash)for(const p of this.flash){c.strokeStyle='#ff6a57';c.lineWidth=3;c.beginPath();c.arc(p.x*s,p.z*s,1.3*s,0,7);c.stroke()}
  this.hintB.textContent=this.placing?'Click to place. R turns it, Shift keeps placing, Esc stops.':'Drag to move, wheel to zoom, right-drag to look around. Alt is for fine steps.'
 }
 save(){
  const u=URL.createObjectURL(new Blob([text(this.def)],{type:'application/octet-stream'})),a=el('a');a.href=u;a.download=(this.def.name.replace(/[^A-Za-z0-9 _-]/g,'').trim()||'map')+'.faultline';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);this.ui('click')
 }
 async run(words,job,extra){this.busy=words;this.side();const got=await this.post(job,extra);this.busy='';if(got.errors?.length){this.check={errors:got.errors,tips:got.tips||[]};this.side();this.toast(got.errors[0].text,4500);return null}this.side();return got}
 async test(){this.keep();const got=await this.run('Checking','play');if(got)this.play(got.id)}
 async share(){
  this.keep();const kept=this.kept,got=await this.run('Sharing','share',{replace:kept.shared||''});if(!got)return
  kept.shared=got.id;if(!this.mine.includes(kept)){kept.map=pack(this.def);delete kept.fresh;this.mine.unshift(kept)}this.store();this.ui('click');this.toast('Shared. Everyone on this host can now pick '+this.def.name+'.',4500)
 }
 async trial(){
  const now=JSON.stringify(this.def);this.result='Bots are playing...';const got=await this.run('Trial','trial');if(!this.open||JSON.stringify(this.def)!==now)return
  if(!got){this.result='';this.side();return}
  const [r,w]=got.wins,n=r+w,{A,B}=got.plants,lead=n?Math.abs(r-w)/n:0;this.result=n<6?'The bots hardly finished a round. The paths may be too hard to follow.':'Raiders won '+r+' rounds and Wardens '+w+'. '+(lead<.24?'The sides look even.':r>w?'It favours Raiders. Give the sites more cover for Wardens.':'It favours Wardens. Give Raiders more cover on the way in.')+' Plants: '+A+' on A, '+B+' on B.';this.side()
 }
}
