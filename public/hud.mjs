import {GUNS,NADES,EXTRAS} from './weapons.mjs'
import {colors,teams,objective,placeName,eye,clamp,loot} from './sim.mjs'
import {MAPS} from './maps.mjs'
import {radar} from './ui.mjs'
import {drawCross} from './crosshair.mjs'
const white='#f2f5f5',gold='#ffba3a',blue='#6ecbff',gray='#bac6cf',dark='#07101be5',red='#ff5948'
const money=a=>'$'+a
const time=t=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0')
export class Hud{
 constructor(el){
  this.canvas=el;this.c=el.getContext('2d');this.radar=document.createElement('canvas');this.radar.width=this.radar.height=384
  this.resize();this.reset()
 }
 resize(size=100){
  this.w=innerWidth;this.h=innerHeight;this.scale=clamp(Math.min(this.w/1366,this.h/768),.64,1.7)*size/100
  let ratio=Math.min(1.5,devicePixelRatio)
  this.canvas.width=this.w*ratio;this.canvas.height=this.h*ratio
  this.c.setTransform(ratio*this.scale,0,0,ratio*this.scale,0,0)
 }
 reset(){this.feed=[];this.tally=new Map();this.pay=0;this.hit=0;this.hurt=0;this.pop=null;this.killer='';this.c.clearRect(0,0,this.w/this.scale,this.h/this.scale)}
 event(e,me,players){
  let t=performance.now()
  if(e.kind==='shot'||e.kind==='hit'){
   let who=players.find(p=>p.id===e.id)||(e.charge?{id:-1,name:e.jet?'Gun run':'Charge',team:0}:null),v=players.find(p=>p.id===e.victim)
   // Damage between you and each opponent this round, for the summary when you die.
   if(v&&who&&who!==v&&e.damage&&(who.id===me.id||v.id===me.id)){const other=who.id===me.id?v:who,k=who.id===me.id?0:2,t=this.tally.get(other.id)||[0,0,0,0];t[k]+=e.damage;t[k+1]++;this.tally.set(other.id,t)}
   if(v&&e.id===me.id){this.hit=t+155;this.lethal=e.kill;this.damage=e.damage}
   if(e.victim===me.id){this.hurt=t+550;if(e.kill)this.killer=e.id===me.id?GUNS[e.gun].fire?'your own fire':'your own grenade':e.jet?'the gun run':e.charge?'the charge':who?.name}
   if(e.kill&&who&&v){
    this.feed.unshift({until:t+4650,who,v,g:e.jet?'Cannon':e.charge?'Explosion':GUNS[e.gun].name,marks:['dazed','fog','raw','wall','head'].filter(k=>e[k])})
    if(who.id===me.id&&who!==v)this.pop={msg:(e.head?'HEADSHOT':e.behind?'BACKSTAB':'ELIMINATION')+(this.free?'':'   +$'+GUNS[e.gun].award),until:t+1580}
   }
  }
  if(e.kind==='jets'&&e.act==='guns')this.pop={msg:'GUN RUN! OFF THE RED LINE',until:t+4200}
  if(e.kind==='notice'&&this.free)this.pop={msg:e.text.toUpperCase(),until:t+1800}
  if(e.kind==='end'&&e.pay)this.pay=e.reason==='Time expired'&&!me.team&&me.alive?0:e.pay[me.team]
  if(e.kind==='go')this.pop={msg:me.team?'DEFEND BOTH SITES':'PLANT AT A OR B',until:t+2250}
 }
 // Small signs in the kill feed: blinded, through smoke, unscoped, through a wall and headshot.
 sign(c,kind,x,y){
  c.save();c.translate(x,y);c.strokeStyle=c.fillStyle=kind==='head'?gold:gray;c.lineWidth=1.6;c.lineCap='round';c.beginPath();const l=(...p)=>{for(let i=0;i<p.length;i+=4){c.moveTo(p[i],p[i+1]);c.lineTo(p[i+2],p[i+3])}}
  if(kind==='head'){c.arc(0,0,4.5,0,Math.PI*2);l(0,-7,0,-3,0,3,0,7,-7,0,-3,0,3,0,7,0)}
  else if(kind==='wall'){l(-1.5,-7,-1.5,7,1.5,-7,1.5,7,-7,0,-3,0,3,0,7,0,4.6,-2.4,7,0,4.6,2.4,7,0)}
  else if(kind==='fog'){for(const [u,v,q] of [[-3.5,1.5,3],[0,-1.5,3.8],[3.8,1.5,2.8]]){c.moveTo(u+q,v);c.arc(u,v,q,0,Math.PI*2)}c.fill();c.restore();return}
  else if(kind==='dazed'){c.moveTo(-7,0);c.quadraticCurveTo(0,-7,7,0);c.quadraticCurveTo(0,7,-7,0);l(-6,6,6,-6)}
  else{c.arc(0,0,5.5,0,Math.PI*2);l(-6,6,6,-6)}
  c.stroke();c.restore()
 }
 grenade(c,id,x,y,col){
  c.fillStyle=col;if(id==='molotov'){c.beginPath();c.roundRect(x-4,y-2,8,11,2);c.fill();c.fillRect(x-1.6,y-7,3.2,6);c.fillStyle='#ff8a30';c.beginPath();c.moveTo(x-1,y-6);c.quadraticCurveTo(x+4.5,y-9,x+1,y-13);c.quadraticCurveTo(x-3.5,y-10,x-1,y-6);c.fill();return}
  if(id==='incendiary'){c.fillRect(x-4.5,y-4,9,13);c.fillRect(x-2.5,y-8.5,5,3.5);c.fillStyle='#ff7a22';c.fillRect(x-4.5,y-1,9,3);return}
  c.beginPath();if(id==='frag')c.arc(x,y+2,6,0,Math.PI*2);else c.rect(x-(id==='flash'?3.5:4.5),y-4,id==='flash'?7:9,12);c.fill();c.fillRect(x-2.5,y-8.5,5,3.5);c.fillRect(x+1,y-8.5,5,1.8);if(id==='smoke'){c.fillStyle='#0008';c.fillRect(x-4.5,y,9,2.4)}
 }
 draw(me,p,players,r,settings,tab,world,now,mode,ping,rate=0){
  const map=MAPS[r.map];this.free=!!r.free
  let c=this.c,s=this.scale,w=this.w/s,h=this.h/s,x=w/2,y=h/2
  const rect=(l,t,a,b,color)=>{c.fillStyle=color;c.fillRect(l,t,a,b)}
  const text=(str,l,t,size=18,col=white,align='center',font='Cond')=>{
   c.font=size+'px '+font+',sans-serif';c.textAlign=align;c.textBaseline='middle'
   // An offset copy reads like a shadow and costs far less than a blurred one.
   c.fillStyle='#03070bb8';c.fillText(str,l+.8,t+1.4);c.fillStyle=col;c.fillText(str,l,t)
  }
  const line=(x1,y1,x2,y2,col,n=2)=>{c.strokeStyle=col;c.lineWidth=n;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()}
  c.clearRect(0,0,w,h)
  let scoped=world.scoped
  if(scoped){
   if(world.lens){
    // An etched cross with a lit centre: a ring on the SG 553, a chevron on the AUG.
    const q=world.lens*h/2*.9,sg=p.gun==='sg553',gap=sg?20:15
    for(const [a,b] of [[1,0],[-1,0],[0,1]]){line(x+a*gap,y+b*gap,x+a*q,y+b*q,'#0b0e10d0',1.1);line(x+a*q*.62,y+b*q*.62,x+a*q,y+b*q,'#0b0e10e6',2.8)}
    for(const i of [1,2,3])line(x-5+i,y+gap+i*13,x+5-i,y+gap+i*13,'#0b0e10d0',1.1)
    c.lineCap='round';for(const [col,n] of [['#ff3a2540',5],['#ff4a30',1.7]]){
     c.strokeStyle=c.fillStyle=col;c.lineWidth=n;c.beginPath();if(sg)c.arc(x,y,13,0,Math.PI*2);else{c.moveTo(x-7,y+7);c.lineTo(x,y);c.lineTo(x+7,y+7)}c.stroke()
     if(sg){c.beginPath();c.arc(x,y,n*.95,0,Math.PI*2);c.fill()}
    }
    c.lineCap='butt'
   }else{
    // Hair lines that blur and spread while you move, so a clean cross means a steady shot.
    const q=h*.47,g=c.createRadialGradient(x,y,q*.9,x,y,q),blur=Math.max(0,(p.cone||0)-.0025)*h/(2*Math.tan(world.cam.fov*Math.PI/360)),wide=1.3+Math.min(26,blur*.5),a=Math.max(.16,1.3/wide)
    g.addColorStop(0,'#01040900');g.addColorStop(.75,'#010409c8');g.addColorStop(1,'#010409')
    c.beginPath();c.rect(0,0,w,h);c.arc(x,y,q*.899,0,Math.PI*2,true);c.fillStyle=g;c.fill('evenodd')
    const ink='rgba(8,10,12,'+a+')';line(x-q,y,x+q,y,ink,wide);line(x,y-q,x,y+q,ink,wide)
    for(const [i,j] of [[1,0],[-1,0],[0,1]])line(x+i*q*.56,y+j*q*.56,x+i*q,y+j*q,'#0a0c0e',3.4)
   }
  }
  if(p.alive&&p.blind>0){rect(0,0,w,h,'rgba(255,255,255,'+clamp(p.blind/1.3,0,1)**.8+')');if(p.blind>1.3)return}
  if(now<this.hurt){
   let a=(this.hurt-now)/550,g=c.createRadialGradient(x,y,h*.15,x,y,w*.53)
   g.addColorStop(0,'transparent');g.addColorStop(1,'rgba(226,31,12,'+a*.88+')');rect(0,0,w,h,g)
  }
  if(!scoped&&!world.foggy){
   for(let q of players){
    if(!q.alive||q.id===p.id||q.team!==me.team)continue
    let pos=world.project(q.x,eye(q)+.51,q.z)
    if(pos){
     let [u,v]=pos.map(n=>n/s)
     text('▼',u,v,13,colors[q.team])
     text(q.name,u,v-16,15,white)
    }
   }
   for(let a of map.sites){
    if(r.bomb&&r.bomb.site!==a.id)continue
    let pos=world.project(a.x,4.26,a.z)
    if(pos){
      let [u,v]=pos.map(n=>n/s)
      if(v<120||Math.abs(u-x)<30&&Math.abs(v-y)<30)continue
      c.save();c.translate(u,v);c.rotate(Math.PI/4);rect(-12,-12,24,24,r.bomb?'#b22a20df':dark);c.restore()
      text(a.id,u,v,20,gold)
    }
   }
  }
  // While you aim, the scope's own sight takes over from the crosshair. Snipers never have one.
  if(!scoped&&p.alive&&!(p.zoom&&GUNS[p.gun].scope)&&GUNS[p.gun].scope!=='sniper'){
   const reach=h/(2*Math.tan(world.cam.fov*Math.PI/360)),[ox,oy]=settings.cross.follow&&world.gap||[0,0]
   drawCross(c,x+Math.tan(ox)*reach,y-Math.tan(oy)*reach,settings.cross,(GUNS[p.gun].nade?0:p.cone||0)*h/(2*Math.tan(world.cam.fov*Math.PI/360)))
  }
  if(this.hit>now)for(let i of [-1,1])for(let j of [-1,1])line(x+i*9,y+j*9,x+i*16,y+j*16,this.lethal?red:white,2.6)
  const side=174;c.save();c.translate(19,19);c.scale(settings.radar/100,settings.radar/100);c.translate(-19,-19)
  radar(this.radar.getContext('2d'),players,p,r,map,false,world.jets?.danger)
  rect(19,19,side+2,side+2,'#b1bac8a6');c.drawImage(this.radar,20,20,side,side)
  rect(19,194,side+2,31,dark)
  text(placeName(p,map).toUpperCase(),30,209,16,white,'left')
  text(money(me.cash),185,209,16,'#80edaa','right');c.restore()
  if(settings.fps)text(Math.round(rate)+' FPS   '+ping+' MS',22,h-107,13,gray,'left','Mono')
  rect(x-121,15,242,57,dark)
  for(let t of [0,1]){
    let f=t?1:-1
    rect(x+(t?56:-121),15,65,4,colors[t])
    if(!r.free)text(r.score[t],x+f*89,44,33,colors[t])
    let members=players.filter(q=>q.team===t)
    for(let j=0;j<members.length;j++){
     let a=x+f*(141+23*j)
     rect(a-10,25,20,31,dark)
     rect(a-6,31,12,12,members[j].alive?colors[t]:'#5b6770')
     rect(a-8,45,16,6,members[j].alive?colors[t]:'#5b6770')
    }
  }
  if(r.free&&r.phase!=='armed')text('PRACTICE',x,45,24,gold)
  else{
   text(r.free?'PRACTICE':'ROUND '+r.number,x,29,12,gray,'center','Mono')
   text(r.phase==='wait'?'—':time(r.left),x,52,28,r.phase==='armed'||r.left<10?red:white)
  }
  if(r.phase==='armed'){rect(x-90,75,180,27,'#992b21eb');text('CHARGE AT '+r.bomb.site,x,89,17)}
  if(r.phase==='buy'&&!tab){
    rect(x-183,83,366,65,dark);rect(x-183,83,4,65,gold)
    text('BUY PHASE     [ '+this.key('shop')+' ]   OPEN SHOP',x,105,21,gold)
    text(me.team?'WARDENS   /   DEFEND A AND B':'RAIDERS   /   PLANT AT A OR B',x,131,15,colors[me.team])
  }
  this.feed=this.feed.filter(a=>a.until>now).slice(0,5)
  this.feed.forEach(({who,v,g,marks},i)=>{
    let top=24+i*31
    c.font='16px Cond'
    let a=c.measureText(who.name).width,b=c.measureText(v.name).width,mid=g,extra=marks.length*18
    let len=c.measureText(mid).width+28+extra
    rect(w-42-a-b-len,top-2,a+b+len+22,28,dark)
    text(v.name,w-31,top+12,16,colors[v.team],'right')
    text(mid,w-31-b-len*.5-extra*.5,top+12,14,gray);marks.forEach((k,j)=>this.sign(c,k,w-31-b-22-(marks.length-1-j)*18,top+12))
    text(who.name,w-31-b-len,top+12,16,colors[who.team],'right')
  })
  if(this.pop?.until>now){
    rect(x-133,h-166,266,35,dark);text(this.pop.msg,x,h-148,18,gold)
  }
  let mg=GUNS[p.gun],ammo=p.bag[mg.slot]||{ammo:0,res:0}
  rect(22,h-91,247,67,dark);rect(22,h-91,4,67,colors[me.team])
  text('+',51,h-62,31,p.hp<35?red:white);text(p.hp,73,h-62,35,p.hp<35?red:white,'left')
  if(p.kit){rect(273,h-91,30,30,dark);c.fillStyle=blue;c.fillRect(280,h-81,16,12);c.fillRect(284,h-85,8,3);c.fillStyle='#07101b';c.fillRect(286.8,h-79,2.4,8);c.fillRect(284,h-76.2,8,2.4)}
  text(p.helmet?'ARMOR+H':'ARMOR',163,h-63,14,blue);text(p.armor,229,h-62,27,blue,'right')
  rect(42,h-40,205,4,'#393f47');rect(42,h-40,p.hp*2.05,4,p.hp<35?red:colors[me.team])
  rect(w-269,h-91,247,67,dark);rect(w-26,h-91,4,67,colors[me.team])
  text(mg.empty?'EMPTY HANDS':mg.name.toUpperCase(),w-250,h-69,22,white,'left')
  text('['+this.key(mg.empty?'hands':'slot'+mg.slot)+']  '+(p.bag[4]&&mg.slot!==4?this.key('slot4')+'  ZEUS   ':'')+(mg.slot===5?'NEXT':''),w-250,h-44,13,gray,'left','Mono')
  // Grenades you carry sit in a row above the weapon. The one in hand is lit.
  let gx=w-26;for(const id of [...NADES].reverse())for(let i=0;i<(p.nades?.[id]||0);i++){const lit=p.gun===id&&!i;gx-=30;rect(gx,h-121,27,26,lit?gold:dark);this.grenade(c,id,gx+13.5,h-108,lit?'#14150f':{frag:'#a8c06a',flash:'#e8edf0',smoke:'#9fb4c0',molotov:'#c98a4a',incendiary:'#9aa6ae'}[id])}
  if(mg.nade&&p.pin){rect(x-60,y+86,120,30,dark);text(p.pin<.42?'PULLING PIN':p.low?p.low<1?'MEDIUM':'TOSS':'THROW',x,y+101,16,p.pin<.42?gray:gold);rect(x-60,y+116,120*clamp(p.pin/.42,0,1),3,gold)}
  if(!mg.melee&&!mg.nade&&!mg.empty&&ammo)text(ammo.ammo,w-101,h-57,38,ammo.ammo<mg.ammo*.3?gold:white,'right')
  if(mg.slot<3)text('/ '+ammo.res,w-92,h-54,22,gray,'left')
  text(r.free?'[ '+this.key('shop')+' ]  SHOP     [ '+this.key('bots')+' ]  BOTS '+(r.free.bots?'ON':'OFF')+'     [ ESC ]  OPTIONS':'[ '+this.key('board')+' ]  SCORE     [ ESC ]  MENU',x,h-34,13,white,'center','Mono')
  let task=r.phase==='over'?null:objective(me,r,map)
  if(task||p.reload||mg.slot<3&&!ammo.ammo&&ammo.res){
   let msg=p.reload?'RELOADING':task?'HOLD  '+this.key('use')+'   /   '+task.label.toUpperCase():'[ '+this.key('reload')+' ]   RELOAD'
   rect(x-126,y+86,252,37,dark);text(msg,x,y+104,18,white)
   let f=p.reload?1-p.reload/mg.reload:task?me.use/task.time:0
   rect(x-126,y+120,252*clamp(f,0,1),3,gold)
  }
  const find=!task&&!p.reload&&me.alive&&p.id===me.id&&loot(me,r.drops);if(find&&!(p.pin>0)){rect(x-170,y+130,340,34,dark);text('[ '+this.key('use')+' ]   TAKE  '+GUNS[find.id].name.toUpperCase(),x,y+147,17,gold)}
  if(!me.alive&&this.tally.size&&!tab){
   const rows=[...this.tally].map(([id,t])=>[players.find(q=>q.id===id),t]).filter(([q])=>q).slice(0,5),top=h-150-rows.length*24
   rect(x-210,top-28,420,rows.length*24+34,dark);text('DAMAGE GIVEN',x-196,top-12,13,gray,'left');text('TAKEN',x+196,top-12,13,gray,'right')
   rows.forEach(([q,[a,n,b,k]],i)=>{const ly=top+10+i*24;text(n?a+' in '+n:'0',x-196,ly,16,white,'left');text(q.name,x,ly,16,colors[q.team]);text(k?b+' in '+k:'0',x+196,ly,16,white,'right')})
  }
  if(!me.alive&&r.phase!=='over'){
    rect(x-210,h-125,420,63,dark)
    text(this.killer?'ELIMINATED BY '+this.killer.toUpperCase():r.free?'YOU DIED':'JOINING NEXT ROUND',x,h-105,18,red)
    text(p.id!==me.id?'Watching '+p.name+'   •   Click to switch':r.free?'Back in a moment':'Waiting for the next round',x,h-81,15,white,'center','Barlow')
  }
  if(r.phase==='over'){
   // Near the top, so you can still see where you walk.
   const by=178
   rect(x-255,by-91,510,151,'#07111ae0')
   rect(x-255,by-91,510,4,colors[r.winner])
   text((r.score[r.winner]===5?'MATCH':'ROUND')+(r.winner===me.team?' WON':' LOST'),x,by-43,46,colors[r.winner])
   text(r.reason+'    /    '+Math.ceil(r.left)+'s',x,by+8,19);if(this.pay)text('+$'+this.pay,x,by+36,18,'#80edaa')
  }
  if(tab){
   const left=x-344,top=y-271
   rect(left,top,688,542,'#09121af7')
   text(map.name.toUpperCase()+'     /     '+(r.free?'PRACTICE':mode==='duel'?'1V1':mode==='bots'?'BOT MATCH':'5V5'),left+29,top+30,24,white,'left')
   text(ping+' ms',left+659,top+30,15,gray,'right','Mono')
   for(let t of [0,1]){
    const start=top+59+235*t
    rect(left+20,start,648,33,t?'#183846':'#44341e')
    text(teams[t].toUpperCase()+'    '+r.score[t],left+35,start+17,19,colors[t],'left')
    let cols=[300,366,424,482,556,630]
    ;['HP','K','D','A','CASH','PING'].forEach((str,j)=>text(str,left+cols[j],start+17,15,white))
    players.filter(q=>q.team===t).sort((a,b)=>b.k-a.k).forEach((q,i)=>{
      let row=start+54+i*38
      if(me.id===q.id)rect(left+20,row-16,648,32,'#ffffff12')
      let col=q.alive?white:gray
      text(q.name+(q.id===me.id?'  (you)':''),left+35,row,17,col,'left','Barlow')
      ;[q.alive?(q.team===me.team?q.hp:'—'):'OUT',q.k,q.d,q.a||0,q.team===me.team?money(q.cash):'—',q.bot?'BOT':q.ping].forEach((str,j)=>text(str,left+cols[j],row,15,col,'center','Mono'))
    })
   }
  }
 }
}
