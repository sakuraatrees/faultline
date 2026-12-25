// The map editor's 3D view. Plain blocks follow every edit at once, and the finished art is built when you pause.
import {T,V,clamp} from './kit.mjs'
import {buildStage} from './stages.mjs'
import {Sky,scrap} from './sky.mjs'
import {enlist,delist} from './maps.mjs'
const COLORS={wall:0x3a4048,site:0xe9942a}
let serial=0
export class Scout{
 constructor(canvas,tone){
  this.canvas=canvas;this.tone=tone;this.full=true;this.turn=.6;this.lift=.72;this.far=52;this.at=V(0,0,2);this.stage=null;this.map=null
  const r=this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap
  this.cam=new T.PerspectiveCamera(50,1,.1,400)
  this.plain=new T.Scene();this.plain.background=new T.Color(0x1b1f25);this.plain.add(new T.HemisphereLight(0xe8f0ff,0x59616b,2.2));const sun=new T.DirectionalLight(0xfff1dc,2);sun.position.set(-20,40,25);this.plain.add(sun)
  const floor=new T.Mesh(new T.PlaneGeometry(54,58),new T.MeshLambertMaterial({color:0x3c434c}));floor.rotation.x=-Math.PI/2;this.plain.add(floor);this.blocks=new T.Group();this.plain.add(this.blocks);this.cube=new T.BoxGeometry()
  const show=(this.show=new T.Scene());this.rig=new T.Scene();this.hand={hemi:new T.HemisphereLight(),sun:new T.DirectionalLight()};this.rig.add(this.hand.hemi,this.hand.sun);this.sky=new Sky(show,this.hand)
  let drag=null
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.button!==0||e.shiftKey]}
  canvas.onpointermove=e=>{
   if(!drag)return;const x=e.clientX-drag[0],y=e.clientY-drag[1];drag[0]=e.clientX;drag[1]=e.clientY
   if(drag[2]){const k=this.far/420,c=Math.cos(this.turn),s=Math.sin(this.turn);this.at.x=clamp(this.at.x-(x*c+y*s)*k,-27,27);this.at.z=clamp(this.at.z-(y*c-x*s)*k,-29,29)}
   else{this.turn-=x*.008;this.lift=clamp(this.lift+y*.006,.06,1.5)}
   this.draw()
  }
  canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};canvas.oncontextmenu=e=>e.preventDefault()
  canvas.addEventListener('wheel',e=>{e.preventDefault();this.far=clamp(this.far*Math.exp(e.deltaY*.001),5,90);this.draw()},{passive:false})
  this.watch=new ResizeObserver(()=>this.draw());this.watch.observe(canvas)
 }
 // hot is how long to wait before building the art. Nothing is built while the art is switched off.
 set(map,hot=1100){
  this.map=map;clearTimeout(this.timer);this.stale=true;this.blocks.clear()
  for(const b of map.boxes)this.block(b.x,b.h/2,b.z,b.w,b.h,b.d,b.k==='wall'?COLORS.wall:this.tone(b.k,b.v))
  for(const s of map.sites)this.block(s.x,.03,s.z,9.8,.06,9.8,COLORS.site)
  if(this.full)this.timer=setTimeout(()=>this.dress(),hot);this.draw()
 }
 block(x,y,z,w,h,d,color){this.mats??=new Map();if(!this.mats.has(color))this.mats.set(color,new T.MeshLambertMaterial({color}));const m=new T.Mesh(this.cube,this.mats.get(color));m.position.set(x,y,z);m.scale.set(w,h,d);this.blocks.add(m)}
 dress(){
  if(!this.map||!this.full||this.asleep)return
  this.undress();const id='bench'+ ++serial;enlist({...this.map,id})
  try{this.stage=buildStage(this.show,id);const {base}=this.stage;this.sky.key='';this.sky.set(this.stage,{time:base,weather:'clear'});this.stage.tick?.(3);this.stale=false}
  catch(e){console.error(e);this.stage=null}
  this.draw()
 }
 undress(){if(this.stage){scrap(this.stage);delist(this.stage.id);this.stage=null}}
 art(on){this.full=on;if(on)this.dress();else{clearTimeout(this.timer);this.undress();this.draw()}}
 draw(){if(this.due)return;this.due=requestAnimationFrame(()=>{this.due=0;this.paint()})}
 paint(){
  const c=this.canvas,w=c.clientWidth,h=c.clientHeight;if(!w||!h)return
  const k=Math.min(1.5,devicePixelRatio);if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){this.renderer.setPixelRatio(k);this.renderer.setSize(w,h,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix()}
  const a=this.lift,f=this.far;this.cam.position.set(this.at.x+Math.sin(this.turn)*Math.cos(a)*f,Math.max(1.2,Math.sin(a)*f),this.at.z+Math.cos(this.turn)*Math.cos(a)*f);this.cam.lookAt(this.at.x,1,this.at.z);this.cam.updateMatrixWorld()
  const art=this.stage&&!this.stale;if(art){this.sky.tick(this.cam,0,3);this.show.fog.density=this.sky.thick*.28}
  this.renderer.render(art?this.show:this.plain,this.cam)
 }
 // Rests while a match is on. Matches and this view share the ground shader, so it is set again afterwards.
 rest(){this.asleep=true;clearTimeout(this.timer)}
 wake(){this.asleep=false;if(this.full&&(this.stale||!this.stage))this.dress();else if(this.stage){this.sky.key='';this.sky.set(this.stage,this.sky.air)}this.draw()}
 // Gives the graphics memory back when you leave the editor.
 close(){clearTimeout(this.timer);cancelAnimationFrame(this.due);this.undress();this.watch.disconnect();this.renderer.dispose();this.renderer.forceContextLoss()}
}
