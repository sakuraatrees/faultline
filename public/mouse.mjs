// Who has the mouse: the game or the player. Everything asks here, so the lock can never get stuck between the two.
// `want` is what the player asked for and `locked` is what the browser really did.
const RETRY=[120,250,400,500,600]
export class Mouse{
 constructor(el,{raw=()=>false,lost=()=>{},change=()=>{},hopeless=()=>{}}={},doc=document,later=(f,t)=>setTimeout(f,t)){
  Object.assign(this,{el,raw,lost,change,hopeless,doc,later,want:false,locked:false,dragging:false,busy:false,tries:0,round:0,refused:0,ever:false})
  doc.addEventListener('pointerlockchange',()=>this.changed())
  // Older browsers return no promise and only send this event.
  doc.addEventListener('pointerlockerror',()=>{if(this.busy&&!this.promised)this.failed()})
 }
 // Whether moving the mouse turns the view and clicks count.
 get aims(){return this.locked||this.dragging}
 take(){
  this.want=true
  // Still letting go: `changed` asks again once that is done. A first request already on its way needs no second.
  if(this.locked||this.busy&&!this.tries)return
  this.tries=0;this.ask()
 }
 give(){
  this.want=this.dragging=this.busy=false;this.round++
  if(this.doc.pointerLockElement){this.leaving=true;this.doc.exitPointerLock()}
  this.change()
 }
 toggle(){if(this.locked&&this.want)this.give();else this.take()}
 ask(){
  const round=++this.round,mine=f=>e=>{if(round===this.round)f(e)}
  if(!this.el.requestPointerLock){this.drag();return}
  this.busy=true;this.promised=false
  // Raw input skips the pointer speed and acceleration Windows adds. Browsers without it lend the mouse the usual way.
  const go=raw=>{
   let p;try{p=this.el.requestPointerLock(raw?{unadjustedMovement:true}:undefined)}catch(e){this.failed(e);return}
   if(p?.then){this.promised=true;p.then(mine(()=>this.changed()),mine(e=>raw&&e?.name==='NotSupportedError'?go(false):this.failed(e)))}
  }
  go(this.raw());this.change()
 }
 failed(e){
  if(!this.want){this.busy=false;return}
  // Chrome refuses for just over a second after Esc, so keep asking for a moment. Without a click or key it never agrees.
  if(e?.name!=='NotAllowedError'&&this.tries<RETRY.length){
   const round=++this.round
   this.later(()=>{if(round===this.round&&this.want&&!this.locked)this.ask()},RETRY[this.tries++]);this.change();return
  }
  this.busy=false
  // Aiming by dragging is only for browsers that never lend out the mouse. L or a lock that works ends it.
  if(!this.ever&&this.doc.hasFocus?.()!==false&&(this.refused+=e?.name==='NotAllowedError'?.5:1)>1)this.drag()
  this.change()
 }
 drag(){this.busy=false;if(!this.dragging){this.dragging=true;this.hopeless()}this.change()}
 changed(){
  const had=this.locked;this.locked=!!this.doc.pointerLockElement
  if(this.locked){
   this.ever=true;this.busy=this.dragging=this.leaving=false;this.tries=0;this.round++
   if(!this.want)this.give()
  }else if(this.leaving){this.leaving=false;if(this.want&&!this.busy){this.tries=0;this.ask()}}
  // Esc, or another window came to the front.
  else if(had&&this.want){this.want=false;this.change();this.lost();return}
  this.change()
 }
}
