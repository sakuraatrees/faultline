// Crosshair settings, drawing, share codes and the editor page. Saved in the browser, never sent to the host.
import {clamp} from './sim.mjs'
import {$} from './ui.mjs'
export const CROSS={color:'#64ffbf',size:6,thick:2,gap:4,outline:1,alpha:100,lines:true,dot:true,tee:false,circle:false,spread:true,follow:false}
// Slider ranges: least, most, step.
const RANGE={size:[0,30,.5],thick:[.5,8,.5],gap:[-4,24,.5],outline:[0,3,.5],alpha:[20,100,5]}
const FLAGS=['lines','dot','tee','circle','spread','follow'],COLORS=['#64ffbf','#5dff4f','#ffee3d','#4fe4ff','#ff5fd2','#ff4c3b','#ffffff','#ffb933']
const PRESETS={
 Faultline:{},Classic:{color:'#5dff4f',size:8,gap:3,thick:1.5,dot:false},Small:{color:'#4fe4ff',size:3.5,gap:1.5,thick:1.5,dot:false,spread:false},
 Dot:{color:'#ffffff',thick:3.5,lines:false,spread:false},Tee:{color:'#ffee3d',size:7,gap:3,dot:false,tee:true},Ring:{color:'#ff5fd2',size:5,gap:9,thick:1.5,circle:true}
}
// Anything saved or pasted passes through here, so a bad value falls back to the default.
export function cleanCross(o){
 const c={...CROSS};if(!o||typeof o!=='object')return c
 if(/^#[0-9a-f]{6}$/i.test(o.color))c.color=o.color.toLowerCase()
 for(const [k,[a,b]] of Object.entries(RANGE))if(Number.isFinite(o[k]))c[k]=clamp(Math.round(o[k]*2)/2,a,b)
 for(const k of FLAGS)if(typeof o[k]==='boolean')c[k]=o[k]
 return c
}
export const crossCode=o=>'FL1-'+[o.color.slice(1),...Object.keys(RANGE).map(k=>o[k]*2),FLAGS.map(k=>+o[k]).join('')].join('_')
export function readCode(text){
 const m=/^FL1-([0-9a-f]{6})_(-?\d{1,3})_(-?\d{1,3})_(-?\d{1,3})_(-?\d{1,3})_(-?\d{1,3})_([01]{5,6})$/i.exec(String(text).trim())
 return m?cleanCross({color:'#'+m[1],...Object.fromEntries(Object.keys(RANGE).map((k,i)=>[k,m[i+2]/2])),...Object.fromEntries(FLAGS.map((k,i)=>[k,m[7][i]==='1']))}):null
}
// spread is how far the shot can stray, in the same units as the canvas.
export function drawCross(c,x,y,o,spread=0){
 const g=o.gap+(o.spread?Math.min(38,spread):0),t=o.thick,b=o.outline,boxes=[]
 if(o.lines&&o.size)for(const [a,e] of o.tee?[[1,0],[0,1],[-1,0]]:[[1,0],[0,1],[-1,0],[0,-1]])boxes.push(a?[a>0?x+g:x-g-o.size,y-t/2,o.size,t]:[x-t/2,e>0?y+g:y-g-o.size,t,o.size])
 if(o.dot)boxes.push([x-t/2,y-t/2,t,t])
 c.save();c.globalAlpha=o.alpha/100
 const ring=(w,col)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(x,y,Math.max(1,g),0,Math.PI*2);c.stroke()}
 if(b){c.fillStyle='#07100fd9';for(const [l,u,w,h] of boxes)c.fillRect(l-b,u-b,w+b*2,h+b*2);if(o.circle)ring(t+b*2,'#07100fd9')}
 c.fillStyle=o.color;for(const q of boxes)c.fillRect(...q);if(o.circle)ring(t,o.color)
 c.restore()
}
const el=(tag,cls,html='')=>{const e=document.createElement(tag);e.className=cls;e.innerHTML=html;return e}
export class Crosshair{
 constructor(value,change,toast){
  this.value=value;this.change=change;this.kick=0;this.fields=[];this.shot=new Image();this.scene='relay'
  const row=(name,node)=>{const r=el('div','setting','<span>'+name+'</span>');r.append(node);$('crossFields').append(r)}
  const presets=el('div','chips');for(const [name,p] of Object.entries(PRESETS)){const b=el('button','chip',name);b.onclick=()=>this.set({...CROSS,...p});presets.append(b);this.fields.push(()=>b.setAttribute('aria-pressed',crossCode({...CROSS,...p})===crossCode(this.value)))}
  row('Preset',presets)
  const colors=el('div','swatches');for(const c of COLORS){const b=el('button','swatch');b.style.setProperty('--c',c);b.title=c;b.setAttribute('aria-label','Color '+c);b.onclick=()=>this.set({color:c});colors.append(b);this.fields.push(()=>b.setAttribute('aria-pressed',this.value.color===c))}
  const own=el('input','own');own.type='color';own.setAttribute('aria-label','Custom color');own.title='Custom color';own.oninput=()=>this.set({color:own.value});colors.append(own);this.fields.push(()=>{own.value=this.value.color;own.classList.toggle('used',!COLORS.includes(this.value.color))})
  row('Color',colors)
  const parts=el('div','chips');for(const [k,name] of [['lines','Lines'],['dot','Center dot'],['tee','No top line'],['circle','Circle']]){const b=el('button','chip',name);b.onclick=()=>this.set({[k]:!this.value[k]});parts.append(b);this.fields.push(()=>{b.setAttribute('aria-pressed',this.value[k]);b.disabled=k==='tee'&&!this.value.lines})}
  row('Parts',parts)
  for(const [k,name] of [['size','Length'],['thick','Thickness'],['gap','Gap'],['outline','Outline'],['alpha','Opacity']]){
   const box=el('div','slide'),i=el('input',''),n=el('output',''),[a,b,s]=RANGE[k];Object.assign(i,{type:'range',min:a,max:b,step:s});i.setAttribute('aria-label',name);i.oninput=()=>this.set({[k]:+i.value});box.append(i,n);row(name,box)
   this.fields.push(()=>{i.value=this.value[k];i.style.setProperty('--v',(this.value[k]-a)/(b-a)*100+'%');n.textContent=this.value[k]+(k==='alpha'?'%':'')})
  }
  const move=el('div','chips');for(const [k,name] of [['spread','Opens with spread'],['follow','Follows recoil']]){const b=el('button','chip',name);b.onclick=()=>this.set({[k]:!this.value[k]});move.append(b);this.fields.push(()=>b.setAttribute('aria-pressed',this.value[k]))}
  row('Movement',move)
  const code=$('crossCode');this.fields.push(()=>{if(document.activeElement!==code)code.value=crossCode(this.value);code.classList.remove('bad')})
  const paste=()=>{const o=readCode(code.value);if(o){code.blur();this.set(o);toast('Crosshair applied.')}else{code.classList.add('bad');toast('That is not a crosshair code.')}}
  code.onfocus=()=>code.select();code.onkeydown=e=>{if(e.key==='Enter')paste();e.stopPropagation()}
  $('crossUse').onclick=paste
  $('crossCopy').onclick=async()=>{const text=crossCode(this.value);code.value=text;try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{code.select();if(!document.execCommand('copy'))throw Error();code.blur()}toast('Code copied. Send it to a friend.')}catch{code.select();toast('Press Ctrl+C to copy the code.')}}
  $('crossReset').onclick=()=>this.set({...CROSS})
  for(const [id,name] of [['relay','Day'],['afterglow','Night'],['dreadhold','Castle'],['gtforest','Forest'],['winterfest','Snow'],['stadium','Stadium']]){const b=el('button','chip',name);b.onclick=()=>{this.scene=id;this.shot.src='map-'+id+'.jpg';for(const q of $('crossScenes').children)q.setAttribute('aria-pressed',q===b)};b.setAttribute('aria-pressed',id==='relay');$('crossScenes').append(b)}
  this.shot.onload=()=>this.wake()
  $('crossView').onpointerdown=()=>{this.kick=1;this.wake()}
  this.sync()
 }
 set(o){this.value=cleanCross({...this.value,...o});this.change(this.value);this.sync()}
 sync(){for(const f of this.fields)f();this.wake()}
 // Moves the editor between the menu page and the in-match panel.
 show(home){home.append($('crossBox'));if(!this.shot.src)this.shot.src='map-relay.jpg';this.wake()}
 wake(){if(!this.busy){this.busy=true;this.last=performance.now();requestAnimationFrame(t=>this.paint(t))}}
 paint(t){
  this.busy=false
  const a=$('crossView'),w=a.clientWidth,h=a.clientHeight;if(!w)return
  // Drawn at the size it will have in a match.
  const k=Math.min(1.5,devicePixelRatio),s=clamp(Math.min(innerWidth/1366,innerHeight/768),.64,1.7),W=Math.round(w*k),H=Math.round(h*k);if(a.width!==W||a.height!==H){a.width=W;a.height=H}
  this.kick*=Math.exp(-6*Math.max(0,t-this.last)/1000);this.last=t
  const c=a.getContext('2d'),i=this.shot;c.setTransform(k,0,0,k,0,0);c.fillStyle='#1a242c';c.fillRect(0,0,w,h)
  if(i.complete&&i.naturalWidth){const z=Math.max(w/i.naturalWidth,h/i.naturalHeight);c.drawImage(i,(w-i.naturalWidth*z)/2,(h-i.naturalHeight*z)/2,i.naturalWidth*z,i.naturalHeight*z)}
  c.scale(s,s);drawCross(c,w/2/s,h/2/s,this.value,2.5+this.kick*20)
  if(this.kick>.01){this.busy=true;requestAnimationFrame(n=>this.paint(n))}
 }
}
