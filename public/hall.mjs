// The player who stands on the main menu, carrying your best-looking weapon. It borrows the menus' weapon renderer.
import {T,clamp} from './kit.mjs'
import {Body} from './body.mjs'
const CALM=matchMedia('(prefers-reduced-motion:reduce)')
export class Hall{
 // awake says whether anyone can see it. While nobody can, it does no work.
 constructor(canvas,studio,awake){
  Object.assign(this,{canvas,studio,awake,bodies:[],who:{team:0,gun:'ak47',skin:'',gloves:''},xmas:false,fresh:true,last:0,x:0})
  const s=this.scene=new T.Scene();s.environment=studio.scene.environment;s.environmentIntensity=.55
  s.add(new T.HemisphereLight(0xdfeaf5,0x7a6c5e,1.35))
  for(const [color,power,x,y,z] of [[0xffe6c4,2.6,-2.5,3.5,4],[0x9cc8ff,2.4,3,3,-3.5],[0xffc48a,1.3,-3.5,2,-3]]){const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);s.add(l)}
  this.cam=new T.PerspectiveCamera(24,1,.1,20)
  addEventListener('pointermove',e=>{this.to=e.clientX/innerWidth-.5});this.to=0
  this.tick()
 }
 // Puts the Santa hat on or off.
 dress(on){this.xmas=on;this.fresh=true}
 show(q){Object.assign(this.who,q);this.fresh=true}
 tick(){
  const seen=!document.hidden&&this.awake()
  if(seen&&(!CALM.matches||this.fresh||this.size!==this.canvas.clientWidth+'x'+this.canvas.clientHeight))this.draw()
  // Thirty frames a second is plenty for breathing.
  setTimeout(()=>seen?requestAnimationFrame(()=>this.tick()):this.tick(),seen?20:300)
 }
 draw(){
  const c=this.canvas,{clientWidth:cw,clientHeight:ch}=c;if(!cw||!ch)return
  const k=Math.min(1.5,devicePixelRatio),w=Math.round(cw*k),h=Math.round(ch*k),{who,cam}=this,r=this.studio.renderer,now=performance.now()/1000,dt=clamp(now-this.last,0,.1);this.last=now
  if(c.width!==w||c.height!==h){c.width=w;c.height=h}
  this.size=cw+'x'+ch;const body=this.bodies[who.team]??=new Body(this.scene,who.team);this.bodies.forEach((b,i)=>{b.root.visible=i===who.team})
  this.x+=(this.to-this.x)*(1-Math.exp(-4*dt))
  body.festive(this.xmas)
  // Weapon held low and across, looking past the camera. A knife is raised and turned, or it would be seen edge on.
  const blade=who.gun==='knife'
  body.pose({id:0,...who,x:0,y:0,z:0,yaw:Math.PI+(blade?.8:.42)+.16*this.x,pitch:blade?.35:-.42,hp:100,ground:true,bag:{}},dt,now,this.fresh,1);this.fresh=false
  cam.aspect=w/h;cam.fov=w/h<.75?31:24;const hat=this.xmas?.09:0;cam.position.set(-.1,1.28+hat,3.5+hat*3);cam.lookAt(-.1,1.06+hat,0);cam.updateProjectionMatrix()
  const size=r.getSize(new T.Vector2());if(size.x!==w||size.y!==h)r.setSize(w,h,false)
  r.render(this.scene,cam);const x=c.getContext('2d');x.clearRect(0,0,w,h);x.drawImage(r.domElement,0,0)
 }
}
