// node --test motion.tests.mjs, or set MOTION=1 for the worst take of each move.
import test from 'node:test'
import assert from 'node:assert/strict'
import {GUNS,pace} from './public/weapons.mjs'
import {TOP} from './public/sim.mjs'
import {SKINS} from './public/skins.mjs'
import * as T from './public/three.module.min.js'

// PART=view or PART=body runs one half, so they can run side by side.
// GROUP=0/4 takes only every fourth weapon, starting with the first.
const PART=process.env.PART,[pick,groups]=(process.env.GROUP||'0/1').split('/').map(Number)
const dt=1/120,deg=180/Math.PI,V=(...a)=>new T.Vector3(...a),sides=['left','right']
const skins=Object.values(SKINS),cases=[]
for(const g of Object.values(GUNS)){
 const list=skins.filter(s=>s.gun===g.id)
 for(const model of new Set(['',...list.map(s=>s.model||'')])){
  const tiers=new Map()
  for(const s of list)if((s.model||'')===model&&!tiers.has(s.tier))tiers.set(s.tier,s.id)
  if(!model&&!g.nade&&!tiers.has(0))tiers.set(0,'')
  cases.push({g,tiers,name:model||g.id})
 }
}
cases.splice(0,cases.length,...cases.filter((c,i)=>i%groups===pick))
const player=(g,team,skin)=>({id:team*5,team,gun:g.id,skin:g.empty?'':skin,gloves:g.empty?skin:'',
 x:0,y:0,z:0,yaw:0,pitch:0,hp:100,d:team?1:2,sit:0,ground:true,reload:0,use:0,pin:0,zoom:false,
 nades:g.nade?{[g.id]:1}:{},bag:{[g.slot]:{id:g.id,ammo:g.ammo,res:g.res}}})

// Times are local to the action. Keep only its worst frame so a sustained
// fault cannot fill the entire table. Register tests after both simulations.
const checks=[]
let gun,team,move,time,key
function start(name,t,action){
 gun=name
 team=t
 move=action
 key=[gun,team,move].join(' ')
}
let body=false
function check(title,limit,unit){
 const rows=new Map(),half=body?'view':'body'
 const line=r=>[r.gun,r.team,r.move,r.time.toFixed(3)+'s',r.part,r.size.toFixed(3),unit].join(' ')
 if(PART!==half)checks.push(()=>test(title,()=>{
  const worst=[...rows.values()].sort((a,b)=>b.size-a.size)
  assert.ok(worst.length,'No samples')
  if(process.env.MOTION==='1')console.log('\n'+title+' (limit '+limit+' '+unit+')\nweapon team animation time part size\n'+worst.slice(0,25).map(line).join('\n'))
  assert.ok(worst[0].size<=limit,line(worst[0])+' exceeds '+limit+' '+unit)
 }))
 return (size,part)=>{
  if(!Number.isFinite(size))size=Infinity
  const old=rows.get(key)
  if(!old||size>old.size)rows.set(key,{gun,team,move,time,size,part})
 }
}
const errors=check('Viewmodel draws without exceptions',0,'throws'),
 finite=check('Camera transforms are finite',0,'invalid'),
 joined=check('Visible palms have one matching sleeve',0,'unpaired'),
 seam=check('Sleeves start at the wrist',2,'mm'),
 bend=check('Wrists stay short of a right angle',75,'deg'),
 speed=check('Wrist speed stays plausible even in a throw',10,'m/s'),
 travel=check('Weapon and tool roots move continuously',10,'m/s'),
 jerk=check('No sudden change of velocity',22,'mm/frame change'),
 spin=check('No sudden turns',22,'deg/frame'),
 swap=check('Changing hands preserves wrist position',12,'mm'),
 turn=check('Changing hands preserves palm direction',15,'deg'),
 touch=check('Holding hands touch the weapon',5,'mm'),
 // Gloves and palms give a little. The thumbhole stock of the P90 closes round the hand and measures deepest.
 depth=check('A grip only compresses the glove',9,'mm'),
 near=check('Weapon stays beyond the near plane',0,'mm past plane'),
 sight=check('Sleeves clear the centre of the sights',0,'mm overlap')
// Rigid geometry only needs one scan. Flexed fingers can change each frame.
const seen=new WeakMap()
function valid(o){
 if(!o.matrixWorld.elements.every(Number.isFinite))return false
 const p=o.geometry?.attributes.position
 if(p&&seen.get(p)!==p.version){
  const a=p.array
  for(let i=0;i<a.length;i++)if(!Number.isFinite(a[i]))return false
  seen.set(p,p.version)
 }
 return true
}
const point=o=>V().setFromMatrixPosition(o.matrixWorld)
const rotation=o=>new T.Quaternion().setFromRotationMatrix(o.matrixWorld)

// A fast throw can cover several cm in one tick. Compare consecutive displacement
// vectors too. 22 mm is about a finger width of unexplained travel in 8 ms.
// Allow an impulse for the kick and the following frame of recovery.
function follow(track,part,obj,p,q,visible,impulse){
 const old=track[part],now=track[part]={obj,p,q,visible}
 if(!old)return
 const d=now.d=p.clone().sub(old.p)
 if(!visible&&!old.visible)return
 const angle=q.angleTo(old.q)*deg
 const rate=q.isQuaternion?travel:speed
 rate(d.length()/dt,part)
 spin(angle,part)
 if(old.d&&!impulse)jerk(d.distanceTo(old.d)*1000,part)
 if(!q.isQuaternion&&obj!==old.obj){
  // Discount motion already present before a mesh change.
  swap(Math.min(d.length(),old.d?d.distanceTo(old.d):Infinity)*1000,part)
  turn(angle,part)
 }
}

// The hand origin can be on a trigger or magazine. Find the palm axis on
// the actual mesh. Express the forward axis in terms of three rigid palm
// vertices relative to the wrist, at -2.6 cm in the open hand (gloves.mjs).
const axes=new Map()
function calibrate({p,W}){
 const ids=[V(5,-3,0),V(5,2,1),V(5,0,-1)].map(goal=>{
  let best=Infinity,id
  for(let i=0;i<W.length;i++){
   const d=V().fromArray(p,i*3).distanceToSquared(goal)
   if(d<best&&W[i].every(([digit,k,bend])=>digit<0||!k||!bend)){id=i;best=d}
  }
  return id
 })
 const m=new T.Matrix4().makeBasis(...ids.map(i=>V().fromArray(p,3*i).add(V(2.6,0,0))))
 assert.ok(Math.abs(m.determinant())>1)
 axes.set(W.length,{ids,weights:V(1,0,0).applyMatrix4(m.invert()).toArray()})
}
function axis(palm){
 const a=palm.children[0].geometry.attributes.position,{ids,weights}=axes.get(a.count),v=V()
 for(let i=0;i<3;i++)v.addScaledVector(V().fromBufferAttribute(a,ids[i]).sub(palm.userData.wrist),weights[i])
 return v.transformDirection(palm.matrixWorld)
}
function inView(p,pad=.075){
 return p.z<0&&Math.abs(p.x)<pad-p.z*1.09&&Math.abs(p.y)<pad-p.z*.61
}
function rig(h,tracks,work,impulse){
 if(!h.root.visible){
  for(const k in tracks)tracks[k]=null
  return
 }
 const palms=[[],[]],arms=[[],[]]
 h.root.traverseVisible(o=>{
  if(!o.userData.wrist)return
  const left=o===h.left||o===h.leftGrab||o===h.off||o===h.palm||o===h.pinch||
   o===h.worn?.[0]||o===h.skin?.[0]||o===h.hold?.[0]||o===h.tug?.[0]||
   Object.entries(h.extra||{}).some(([k,x])=>o===x&&k.endsWith('-1'))
  palms[left?0:1].push(o)
 })
 for(const pair of [...h.arms,...h.bareArms||[]])pair.forEach((a,i)=>{if(a.visible)arms[i].push(a)})
 for(const i of [0,1]){
  const part=(work?'tool ':'')+sides[i],list=palms[i],arm=arms[i][0]
  joined(Math.max(Math.abs(list.length-arms[i].length),list.length-1),part)
  // If two hands were left on, report the extra and follow the one on the arm.
  const palm=list.length>1&&arm?list.reduce((best,o)=>{
   const gap=m=>m.userData.wrist.clone().applyMatrix4(m.matrixWorld).distanceTo(point(arm))
   return gap(o)<gap(best)?o:best
  }):list[0]
  if(!palm){tracks[part]=null;continue}
  const w=palm.userData.wrist.clone().applyMatrix4(palm.matrixWorld),f=axis(palm),visible=inView(w)||inView(w.clone().addScaledVector(f,.11))
  follow(tracks,part,palm,w,f,visible,impulse)
  if(!arm)continue
  const a=point(arm),back=V(0,0,1).transformDirection(arm.matrixWorld)
  seam(a.distanceTo(w)*1000,part)
  // Roll is free. 75 degrees allows deep flexion with room for the cuff.
  if(visible)bend(back.clone().negate().angleTo(f)*deg,part)
  // A conservative inner sleeve radius. Only count the portion between the
  // camera and the sights, while the player can actually aim.
  if(!work&&['idle','walk','aim','fire','lower'].includes(move)){
   const ray=new T.Ray(V(0,0,-.01),V(0,0,-1)),p=V()
   const d=ray.distanceSqToSegment(a,a.clone().addScaledVector(back,.36),p)
   if(p.z>=-.45)sight(23-1000*Math.sqrt(d),part)
  }
 }
}

// Cull whole meshes by their box, then use real vertices for the nearest point.
function plane(root,part){
 let z=-Infinity
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry,e=o.matrixWorld.elements
  if(!g.boundingBox)g.computeBoundingBox()
  const {min,max}=g.boundingBox
  if(e[14]+e[2]*(e[2]>0?max:min).x+e[6]*(e[6]>0?max:min).y+e[10]*(e[10]>0?max:min).z<=z)return
  // Only what is right in front of the eye could be cut open. A stock beside the cheek can't be seen.
  const p=g.attributes.position.array,row=(i,k)=>e[12+k]+e[k]*p[i]+e[4+k]*p[i+1]+e[8+k]*p[i+2]
  for(let i=0;i<p.length;i+=3)if(Math.abs(row(i,0))<.03&&Math.abs(row(i,1))<.03)z=Math.max(z,row(i,2))
 })
 near(z===-Infinity?0:(z+.01)*1000,part)
}

// Test the bent skin against triangles in camera space. A box around a grip
// would fill the trigger guard. Require outward exits on all six rays before
// calling a sample buried, since the gun consists of overlapping pieces.
const dirs=[V(1,0,0),V(0,1,0),V(0,0,1)]
function contact(palm,root,part,base){
 assert.ok(palm.visible,gun+' missing '+part+' hand at rest')
 const attr=palm.children[0].geometry.attributes.position,points=[],box=new T.Box3()
 for(let i=0;i<attr.count;i+=31){
  const u=base.p[3*i]
  if(u<0||u>8&&u<14&&!base.W[i].some(([d,k,a,b,c])=>d===4&&k>.5&&c>.5))continue
  const p=V().fromBufferAttribute(attr,i).applyMatrix4(palm.matrixWorld)
  box.expandByPoint(p)
  points.push({p,d:Infinity,exit:Array(6).fill(Infinity)})
 }
 box.expandByScalar(.05)
 const hit=V(),normal=V(),ray=new T.Ray(),tri=new T.Triangle(),{a,b,c}=tri,bounds=new T.Box3()
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const {index,attributes}=o.geometry,p=attributes.position
  for(let i=0;i<index.count;i+=3){
   a.fromBufferAttribute(p,index.getX(i)).applyMatrix4(o.matrixWorld)
   b.fromBufferAttribute(p,index.getX(i+1)).applyMatrix4(o.matrixWorld)
   c.fromBufferAttribute(p,index.getX(i+2)).applyMatrix4(o.matrixWorld)
   bounds.set(a,a).expandByPoint(b).expandByPoint(c)
   if(!bounds.intersectsBox(box))continue
   tri.getNormal(normal)
   const {min,max}=bounds
   for(const s of points){
    const {p,exit}=s,x=Math.max(0,min.x-p.x,p.x-max.x),y=Math.max(0,min.y-p.y,p.y-max.y),z=Math.max(0,min.z-p.z,p.z-max.z)
    if(x*x+y*y+z*z<s.d)s.d=Math.min(s.d,tri.closestPointToPoint(p,hit).distanceToSquared(p))
    if(x&&y||x&&z||y&&z)continue
    for(let j=0;j<3;j++){
     if(j===0?y||z:j===1?x||z:x||y)continue
     ray.origin.copy(p)
     ray.direction.copy(dirs[j])
     for(let k=2*j;k<2*j+2;k++){
      if(ray.intersectTriangle(a,b,c,false,hit)){
       const d=hit.distanceToSquared(p)
       if(d<Math.abs(exit[k]))exit[k]=normal.dot(ray.direction)>0?d:-d
      }
      ray.direction.negate()
     }
    }
   }
  }
 })
 let gap=Infinity,deep=0
 for(const s of points){
  gap=Math.min(gap,s.d)
  if(s.exit.every(n=>n>0&&n<Infinity))deep=Math.max(deep,s.d)
 }
 touch(Math.sqrt(gap)*1000,part)
 depth(Math.sqrt(deep)*1000,part)
}

function first(Viewmodel,base){
 const scene=new T.Scene(),view=new Viewmodel(scene,new T.Texture()),o={clock:0,bob:0,amp:0,half:.61}
 for(const {g,name,tiers} of cases){
  const me=player(g,0,tiers.values().next().value||''),mag=me.bag[g.slot],work={}
  let frame=0,finish='',hands={},weapons={}
  function play(action,seconds,step){
   start(name,me.team,action)
   for(let i=0;i<Math.round((typeof seconds==='function'?seconds():seconds)/dt);i++){
    time=i*dt
    step?.(time,i)
    o.clock+=dt
    o.amp+=((action==='walk'?1:0)-o.amp)*dt*12
    o.bob+=dt*11*(.5+.5*o.amp)
    try{
     view.draw(me,dt,o)
     errors(0,'draw')
    }catch(e){
     errors(1,e.message)
     view.look=9
     return false
    }
    scene.updateMatrixWorld()
    const h=view.now,kick=(action==='fire'||action==='inspect-fire'||action==='aim'||action==='lower')&&i<2&&!g.melee
    finite(0,'scene')
    scene.traverseVisible(o=>{if(!valid(o))finite(1,o.type)})
    rig(h,hands,false,kick)
    rig(view.work,work,true,false)
    for(const [n,a] of h.guns.entries()){
     const part=n?'second':me.gun
     if(!h.root.visible||!a.root.visible){delete weapons[part];continue}
     follow(weapons,part,a,point(a.root),rotation(a.root),true,kick)
     // Behind the eye is where a scoped stock belongs.
     if((frame%8===0||i===0)&&!['aim','lower','inspect-fire'].includes(action))plane(a.root,part)
    }
    if(view.work.root.visible){
     const tool=view.work.kind==='plant'?view.work.box:view.work.tool.root
     follow(weapons,'tool',tool,point(tool),rotation(tool),true,false)
    }else delete weapons.tool
    frame++
   }
   return true
  }
  play('draw',1.15)
  play('idle',.45)
  const h=view.now
  if(!g.empty){
   contact(h.right,h.a.root,'right',base)
   if(h.meta.hold||h.meta.twin)contact(h.left,h.guns.at(-1).root,'left',base)
  }
  play('walk',1)
  if(g.scope){
   me.zoom=true
   play('aim',.6)
   me.zoom=false
   play('lower',.45)
  }
  function fire(action,heavy=false){
   view.fire({heavy},g)
   play(action,Math.max(.8,g.delay+.2))
  }
  if(!g.empty&&!g.nade)fire('fire')
  if(g.melee)fire('stab',true)
  if(g.reload)for(const empty of [false,true]){
   mag.ammo=empty?0:Math.max(1,g.ammo-2)
   const cycles=g.shells?g.ammo-mag.ammo:1,frames=Math.round(g.reload/dt)
   play(empty?'empty':'reload',cycles*frames*dt+.55,(t,i)=>{
    if(i&&i%frames===0&&i<=cycles*frames)mag.ammo=g.shells?mag.ammo+1:g.ammo
    me.reload=i<cycles*frames?g.reload-(i%frames)*dt:0
   })
  }
  for(const [tier,id] of tiers){
   if(g.empty)me.gloves=id
   else me.skin=id
   view.inspect()
   assert.equal(view.look,0,name)
   if(play('inspect-'+tier,()=>view.span+.1)&&(!finish||tier>SKINS[finish].tier))finish=id
  }
  if(!g.empty&&!g.nade){
   me.skin=finish
   view.inspect()
   play('before-fire',1.1)
   fire('inspect-fire')
  }
  if(g.nade)for(const low of [false,true]){
   mag.ammo=1
   me.low=low
   if(low)play('redraw',.8)
   play(low?'pin-low':'pin',.7,t=>me.pin=t+dt)
   me.pin=0
   mag.ammo=0
   view.toss()
   play(low?'throw-low':'throw',.54)
  }
  // Sleeves differ by team. Exercise both handoffs on every weapon.
  if(g.nade){mag.ammo=1;play('redraw',.8)}
  for(const t of [0,1]){
   me.team=t
   if(t){
    // New player. This cut is not an animation transition.
    hands={}
    weapons={}
    me.id=5
    play('draw',1.15)
    play('idle',.15)
   }
   play(t?'defuse':'plant',t?10:3,s=>me.use=s+dt)
   me.use=0
   play(t?'defused':'planted',.7)
   play(t?'defuse-cancel':'plant-cancel',.8,s=>me.use=s+dt)
   me.use=0
   play(t?'defuse-stop':'plant-stop',.7)
  }
  if(g.reload){
   mag.ammo=Math.max(1,g.ammo-2)
   play('before-swap',g.reload*.35,t=>me.reload=g.reload-t)
   Object.assign(me,player(GUNS.knife,1,''))
   // Another weapon is a cut, not a movement.
   hands={}
   weapons={}
   play('reload-swap',.5)
  }
 }
}

// 90 mm per tick at 60 Hz allows a limb to sweep at 5.4 m/s in body
// space. A fast running foot can exceed that while swinging back to front.
// Allow the toe of a swinging foot 12 m/s relative to the hips at full sprint.
body=true
const bodyFinite=check('Body transforms are finite',0,'invalid'),
 // A knee drops at up to 6.3 m/s when someone falls.
 jump=check('Bones move continuously relative to the player',105,'mm/frame'),
 stride=check('Running feet move continuously',205,'mm/frame'),
 twist=check('Bone rotations are continuous',31,'deg/frame'),
 elbow=check('Elbows bend towards the crease',8,'deg backwards'),
 knee=check('Knees bend forwards',8,'deg backwards'),
 slide=check('Planted feet stay put',40,'mm'),
 floor=check('Boots clear the floor',10,'mm below floor'),
 grip=check('Hands meet the arms on the weapon',15,'mm'),
 drift=check('Support hand stays on its grip',35,'mm')

// The rest crease is expressed in upper bone coordinates (Body.limb).
// Measure signed flexion, allowing for twist and for a nearly straight joint.
function hinge(B,i,end,s){
 const arm=i<7,a=B[i],m=B[i+1].position,u=m.clone().sub(a.position).normalize(),v=B[end].position.clone().sub(m).normalize()
 const pole=(arm?V(s*.25,0,1):V(0,0,-1)).applyQuaternion(a.quaternion)
 pole.addScaledVector(u,-pole.dot(u)).normalize()
 const angle=Math.atan2(v.dot(pole),u.dot(v))*deg
 const record=arm?elbow:knee
 record(Math.max(0,angle),s<0?'left':'right')
}

// Select real sole vertices from the bind pose, including the heel and toe.
// Use the mesh's blend weights when the toe curls independently.
function soles(b){
 const {position:p}=b.mesh.geometry.attributes,low=[new Map(),new Map()]
 for(let i=0;i<p.count;i++){
  if(p.getY(i)>.055)continue
  const m=low[+(p.getX(i)>0)],z=Math.floor(p.getZ(i)*40)
  if(!m.has(z)||p.getY(i)<p.getY(m.get(z)))m.set(z,i)
 }
 return low.map(m=>[...m.values()])
}
function third(Body){
 const step=1/60
 for(const t of [0,1]){
  const b=new Body(new T.Scene(),t),B=b.bones,feet=soles(b)
  for(const {g,name,tiers} of cases){
   b.step=0
   const q=player(g,t,tiers.values().next().value||''),planted=[],last=B.map(o=>o.clone())
   let clock=0,frame=0
   function play(action,seconds,update){
    start(name,t,action)
    for(let i=0;i<Math.round(seconds/step);i++){
     time=i*step
     clock+=step
     update?.(time,i)
     const dead=action==='collapse'
     if(dead)b.collapse(q,step,1)
     else b.pose(q,step,clock,!frame,1)
     b.root.updateMatrixWorld()
     bodyFinite(0,'pose')
     b.root.traverseVisible(o=>{if(!valid(o))bodyFinite(1,o.type)})
     for(let j=0;j<B.length;j++){
      const o=B[j],prev=last[j]
      if(frame){
       const running=action.startsWith('run-')||action.startsWith('stop-')
       const record=running&&(j>=7&&j<=12||j>=23)?stride:jump
       record(o.position.distanceTo(prev.position)*1000,j)
       twist(o.quaternion.angleTo(prev.quaternion)*deg,j)
      }
      prev.position.copy(o.position)
      prev.quaternion.copy(o.quaternion)
     }
     const {hand,info}=b.gun,{meta}=info,w=b.weapon
     for(const n of [0,1]){
      const s=n?1:-1,leg=n?10:7,side=sides[n]
      hinge(B,n?5:3,13+n,s)
      hinge(B,leg,leg+2,s)
      if(!g.empty&&(n||meta.hold||meta.twin)){
       const wrist=(n?info.rightWrist:hand.geometry===info.carry?info.gripWrist:info.leftWrist).clone()
       if(!n)wrist.applyQuaternion(hand.quaternion).add(hand.position)
       wrist.applyQuaternion(w.quaternion).add(w.position)
       grip(wrist.distanceTo(B[13+n].position)*1000,side)
       // A cup can slide along a rail. A vertical grip or pistol cannot.
       if(!n&&!dead&&!b.toil&&!q.reload&&meta.hold?.[2]!=='cup'){
        drift(hand.position.distanceTo(V(meta.twin?-.2:0,0,0))*1000,side)
       }
      }
      const ankle=B[leg+2],toe=B[23+n]
      // Both ends down and no shuffle. Track the whole stance in world space.
      if(!dead&&!b.shuffle&&ankle.position.y<.105&&Math.abs(toe.position.y-.03)<.013){
       const p=point(ankle).setY(0)
       planted[n]??=p
       slide(p.distanceTo(planted[n])*1000,side)
      }else planted[n]=null
      if(frame%3===0){
       let y=Infinity
       for(const j of feet[n]){
        const p=V().fromBufferAttribute(b.mesh.geometry.attributes.position,j)
        y=Math.min(y,b.mesh.applyBoneTransform(j,p).y)
       }
       floor(-y*1000,side)
      }
     }
     frame++
    }
   }
   play('stand',.4)
   play('crouch',.5,u=>q.sit=Math.min(1,6*u))
   play('rise',.4,u=>q.sit=Math.max(0,1-6*u))
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,run=k=>{
     const d=TOP*pace(g.id)*step*k
     q.x+=Math.sin(a)*d
     q.z-=Math.cos(a)*d
    }
    play('run-'+i*45,1,u=>run(Math.min(1,u*5)))
    play('stop-'+i*45,.7,u=>run(Math.max(0,1-u*5)))
   }
   play('turn',1,u=>q.yaw=Math.PI*(1-Math.cos(Math.PI*u))*.5)
   play('look',1.6,u=>q.pitch=1.15*Math.sin(2*Math.PI*u/1.6))
   q.pitch=0
   if(g.reload){
    const length=Math.round(g.reload/step)
    q.bag[g.slot].ammo=0
    play('reload',length*step*(g.shells?3:1),(u,i)=>{
     q.reload=g.reload-i%length*step
     if(g.shells)q.bag[g.slot].ammo=Math.floor(i/length)
    })
    q.bag[g.slot].ammo=g.shells?3:g.ammo
    q.reload=0
    play('ready',.55)
   }
   play(t?'defuse':'plant',t?10:3,u=>q.use=u+step)
   q.use=0
   play('stop-work',.85)
   q.hp=0
   play('collapse',1.8)
  }
 }
}

const pixels=new Uint8ClampedArray(1<<22),one=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:k==='data'?pixels:one,apply:()=>one,set:()=>true})
const blank=()=>({getContext:()=>one}),kept=[globalThis.document,globalThis.matchMedia,globalThis.Path2D]
globalThis.Path2D=one
globalThis.document={createElement:blank,createElementNS:blank}
globalThis.matchMedia=()=>({matches:false})
try{
 const {Viewmodel}=await import('./public/viewmodel.mjs'),{Body}=await import('./public/body.mjs')
 const {hand}=await import('./public/gloves.mjs'),{poseOf}=await import('./public/guns.mjs')
 const bases=['glove','bare'].map(kind=>hand(poseOf('rest'),1,kind)[0].base)
 bases.forEach(calibrate)
 if(PART!=='body')first(Viewmodel,bases[0])
 if(PART!=='view')third(Body)
}finally{
 globalThis.document=kept[0]
 globalThis.matchMedia=kept[1]
 globalThis.Path2D=kept[2]
}
for(const run of checks)run()

