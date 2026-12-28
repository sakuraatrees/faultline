// The player who stands on the main menu, carrying your best-looking weapon. It borrows the menus' weapon renderer.
import {T,V,clamp} from './kit.mjs'
import {Body,dressed} from './body.mjs'
import {GUNS} from './weapons.mjs'
const CALM=matchMedia('(prefers-reduced-motion:reduce)')
const smooth=k=>{k=clamp(k,0,1);return k*k*(3-2*k)},hump=(t,a,b,c,d)=>smooth((t-a)/(b-a))*(1-smooth((t-c)/(d-c))),wave=Math.sin
// Things to do while waiting: [seconds, who can, what it adds to the stance]. o starts as the plain stance, t is
// seconds in, and kind is long, pistol or knife. Every one starts and ends at the plain stance.
// look turns the head [yaw,pitch,tilt], spot and tilt move the weapon, and off lets the left hand go to
// hand, a wrist position on the resting body, with its back facing palm.
export const IDLES={
 glance:[4.6,()=>true,(o,t)=>{const a=hump(t,.1,.7,1.7,2.4),b=hump(t,2,2.7,3.6,4.5);o.look[0]+=.62*a-.5*b;o.look[1]+=.05*a-.04*b;o.turn+=.14*a-.12*b;o.shift+=.012*(a-b)}],
 check:[5,k=>k!=='knife',(o,t,kind)=>{
  const up=hump(t,.1,.9,3.9,4.9),a=hump(t,.7,1.4,2.1,2.8),b=hump(t,2.3,3,3.6,4.3),long=kind==='long'
  o.raise+=(long?.3:.42)*up;o.spot.add(V(-.03,long?.01:-.02,long?-.03:.1).multiplyScalar(up));o.tilt.z+=(long?.62:.75)*a-(long?.4:.6)*b;o.tilt.y+=.22*up;o.look[0]+=-.34*up;o.look[1]+=-.34*up;o.look[2]+=-.1*a+.08*b;o.bow+=-.05*up
 }],
 ready:[4.4,k=>k!=='knife',(o,t)=>{const up=hump(t,.1,.65,3.2,4.2),scan=hump(t,1,1.7,1.9,2.6)-hump(t,2,2.7,2.8,3.5);o.raise+=.4*up;o.turn+=.2*scan-.04*up;o.look[0]+=(-.3+.0)*up+.3*scan;o.look[1]+=.03*up;o.shift-=.014*up}],
 loosen:[4.8,()=>true,(o,t)=>{const a=hump(t,.1,.8,1.3,2),b=hump(t,1.6,2.3,2.8,3.5),s=hump(t,3,3.4,3.7,4.6);o.look[2]+=.3*a-.3*b;o.look[0]+=.12*a-.12*b;o.look[1]-=.08*(a+b);o.shrug+=.024*s+.008*(a+b);o.turn+=.07*(b-a);o.bow+=.05*s}],
 vest:[4.2,k=>k!=='knife',(o,t)=>{const k=o.off=hump(t,.1,.95,3,4),pull=k*(wave(clamp((t-1.2)/1.5,0,1)*Math.PI*4)*.5);o.hand.set(-.2,1.25+.014*pull,-.1);o.palm.set(-.5,.35,-1);o.look[1]-=.3*k;o.look[0]+=.1*k;o.shrug+=.006*pull;o.raise-=.05*k}],
 face:[4.2,k=>k!=='knife',(o,t,kind,team)=>{const k=o.off=hump(t,.1,1.05,2.9,4),fidget=k*wave(clamp((t-1.2)/1.5,0,1)*Math.PI*3);o.hand.set(team?-.165:-.135,(team?1.45:1.46)+.006*fidget,team?-.12:-.1);o.palm.set(-1,.05,-.35);o.look[0]+=.08*k;o.look[1]+=(team?-.03:-.08)*k;o.look[2]-=.07*k+.025*fidget;o.raise-=.05*k}],
 radio:[4.6,k=>k!=='knife',(o,t,kind,team)=>{const k=o.off=hump(t,.1,.95,3.4,4.5),talk=k*wave(t*7.3)*wave(t*2.1);o.hand.set(-.15,team?1.37:1.36,-.15);o.palm.set(-.9,.25,-.5);o.look[0]+=.34*k;o.look[1]-=.13*k+.02*talk;o.look[2]+=.12*k;o.raise-=.12*k;o.shift+=.014*k}],
 aloft:[4.8,k=>k==='long',(o,t)=>{const k=hump(t,.1,1,3.6,4.7);o.raise+=.62*k;o.spot.add(V(.03,-.12,.05).multiplyScalar(k));o.tilt.z-=.1*k;o.look[0]+=(.3*wave((t-1)*1.6)*.8)*k;o.look[1]-=.02*k;o.turn+=.12*k;o.shift-=.02*k;o.bow+=.03*k}],
 stretch:[4.4,k=>k!=='knife',(o,t)=>{const a=hump(t,.1,.9,1.7,2.5),b=hump(t,1.9,2.6,3.2,4.2);o.bow+=.13*a;o.shrug+=.022*a;o.look[1]+=.14*a-.1*b;o.turn+=.2*b-.1*a;o.tip+=.05*b;o.look[0]-=.18*b;o.raise-=.12*a}],
 turnover:[4.8,k=>k==='knife',(o,t)=>{const up=hump(t,.1,.8,3.7,4.7),a=hump(t,.7,1.5,2,2.7),b=hump(t,2.2,3,3.4,4.1);o.spot.add(V(-.02,.14,-.03).multiplyScalar(up));o.off=up;o.hand.set(-.27,1.12,-.24);o.palm.set(-1,.2,-.2);o.tilt.y+=.75*a-.7*b;o.tilt.z+=.3*a-.25*b;o.look[0]-=.3*up;o.look[1]-=.3*up;o.look[2]+=.07*(b-a)}],
 square:[4.4,k=>k==='knife',(o,t)=>{const k=hump(t,.1,.8,3.2,4.2),feint=hump(t,1.3,1.5,1.6,2)+hump(t,2.2,2.4,2.5,2.9);o.off=k;o.hand.set(-.17,1.33+.01*feint,-.36);o.palm.set(-.8,.5,-.3);o.bow-=.1*k;o.turn+=.16*feint;o.spot.add(V(-.02,.05,-.09).multiplyScalar(feint));o.look[1]+=.04*k;o.shift+=.02*k-.02*feint}]
}
export class Hall{
 // awake says whether anyone can see it. While nobody can, it does no work.
 constructor(canvas,studio,awake){
  Object.assign(this,{canvas,studio,awake,bodies:[],who:{team:0,gun:'ak47',skin:'',gloves:''},xmas:false,fresh:true,last:0,x:0,act:'',since:0,rest:1.6,done:''})
  const s=this.scene=new T.Scene();s.environment=studio.scene.environment;s.environmentIntensity=.55
  s.add(new T.HemisphereLight(0xdfeaf5,0x7a6c5e,1.9))
  for(const [color,power,x,y,z] of [[0xffe6c4,2.6,-2.5,3.5,4],[0x9cc8ff,2.4,3,3,-3.5],[0xffc48a,1.3,-3.5,2,-3]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);s.add(l)}
  this.cam=new T.PerspectiveCamera(24,1,.1,20)
  addEventListener('pointermove',e=>{this.to=e.clientX/innerWidth-.5});this.to=0
  this.tick()
 }
 // Puts the Santa hat on or off.
 dress(on){this.xmas=on;this.fresh=true}
 show(q){Object.assign(this.who,q);this.fresh=true;this.act='';this.since=0;this.rest=1.6}
 // How the player stands right now: slow breathing and shifting of weight, and now and then something from IDLES.
 stance(kind,dt,now){
  const o={look:[0,0,0],spot:V(0,0,0),tilt:new T.Euler(),hand:V(0,0,0),palm:V(-1,0,0),off:0,raise:0,turn:0,bow:0,tip:0,shrug:0,shift:0}
  if(CALM.matches)return o
  const lean=smooth(.5+1.4*wave(now*.23));o.shift=.026*(lean-.5);o.tip=.022*(.5-lean);o.turn=.03*wave(now*.31);o.look[0]=.05*wave(now*.37)+.03*wave(now*.83);o.look[1]=.02*wave(now*.53);o.spot.y=.004*wave(now*.9);o.tilt.z=.02*wave(now*.47)
  this.since+=dt
  if(!this.act&&this.since>this.rest){const list=Object.keys(IDLES).filter(k=>k!==this.done&&IDLES[k][1](kind));this.act=this.done=list[Math.random()*list.length|0];this.since=0}
  if(this.act){const [long,,move]=IDLES[this.act];if(this.since>=long){this.act='';this.since=0;this.rest=2.2+Math.random()*3}else move(o,this.since,kind,this.who.team)}
  return o
 }
 tick(){
  const seen=!document.hidden&&this.awake()
  if(seen&&(!CALM.matches||this.fresh||this.size!==this.canvas.clientWidth+'x'+this.canvas.clientHeight))this.draw()
  setTimeout(()=>seen?requestAnimationFrame(()=>this.tick()):this.tick(),seen?6:300)
 }
 draw(){
  const c=this.canvas,{clientWidth:cw,clientHeight:ch}=c;if(!cw||!ch)return
  const k=Math.min(1.5,devicePixelRatio),w=Math.round(cw*k),h=Math.round(ch*k),{who,cam}=this,r=this.studio.renderer,now=performance.now()/1000,dt=clamp(now-this.last,0,.1);this.last=now
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  this.size=cw+'x'+ch;const body=this.bodies[who.team]??=new Body(this.scene,who.team,null,true);this.bodies.forEach((b,i)=>{b.root.visible=i===who.team})
  this.x+=(this.to-this.x)*(1-Math.exp(-4*dt))
  body.festive(this.xmas)
  // Weapon held low and across, looking past the camera. A knife is raised and turned, or it would be seen edge on.
  const blade=who.gun==='knife'
  const kind=blade?'knife':GUNS[who.gun].slot===1?'long':'pistol',idle=this.stance(kind,dt,now),yaw=(blade?.35:.42)+.16*this.x;idle.look[0]+=yaw*.92-.2*this.x
  body.pose({id:0,...who,idle,x:0,y:0,z:0,yaw:Math.PI+yaw,pitch:(blade?0:-.42)+idle.raise,hp:100,ground:true,bag:{}},dt,now,this.fresh,1);this.fresh=false
  cam.aspect=w/h;cam.fov=w/h<.75?31:24;const hat=this.xmas?.09:0;cam.position.set(-.1,1.28+hat,3.5+hat*3);cam.lookAt(-.1,1.06+hat,0);cam.updateProjectionMatrix()
  const size=r.getSize(new T.Vector2());if(size.x!==w||size.y!==h)r.setSize(w,h,false)
  if(!dressed(who.team))return
  r.render(this.scene,cam);const x=c.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(r.domElement,0,0)
 }
}
