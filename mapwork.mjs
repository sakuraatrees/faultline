// Runs beside the server on its own thread, so checking a map never holds up a match.
import {parentPort} from 'node:worker_threads'
import {read,build,inspect,SPAWNS} from './public/mapfile.mjs'
import {chart,follow} from './public/paths.mjs'
import {enlist,delist} from './public/maps.mjs'
// The full check: the file, whether the map can be played, and whether bots find their way round it.
export function review(raw,id){
 const {def,error}=read(raw);if(error)return {errors:[{text:error}],tips:[]}
 const map=build(def,id),found=inspect(map),nav=chart(map)
 if(!found.errors.length)for(const s of map.sites){
  const spot=[[0,0],[2.6,0],[-2.6,0],[0,2.6],[0,-2.6],[3,3],[-3,-3],[3,-3],[-3,3],[4,0],[-4,0],[0,4],[0,-4]].map(([x,z])=>({x:s.x+x,z:s.z+z})).find(q=>!map.boxes.some(b=>b.h>.45&&q.x>b.l-.45&&q.x<b.r+.45&&q.z>b.t-.45&&q.z<b.b+.45))
  if(!spot||SPAWNS.some(p=>!follow(map,nav,p,spot).length)){found.errors.push({text:'Bots can\'t find a way to site '+s.id+'. Widen the paths around it.',at:[s]})}
 }
 return {...found,def,nav,posts:map.posts}
}
// Plays quick bot matches and counts who wins and where the charge goes down.
async function trial(def){
 const {Match}=await import('./match.mjs'),map=enlist(build(def,'trial')),wins=[0,0],plants={A:0,B:0},start=performance.now()
 try{
  for(let k=0;k<8&&wins[0]+wins[1]<40&&performance.now()-start<9000;k++){
   const m=new Match('bots','trial'),me=m.join('Test',k%2);m.difficulty=1
   // The empty seat plays as another bot.
   me.bot=true;me.path=[];me.think=0;me.target=-1;me.goal=m.goal(me)
   for(let i=0;i<60*60*7&&performance.now()-start<9000;i++){m.tick();for(const e of m.events.splice(0)){if(e.kind==='plant'&&m.bomb)plants[m.bomb.site]++;if(e.kind==='end')wins[e.team]++}}
  }
 }finally{delist('trial')}
 return {wins,plants}
}
parentPort?.on('message',async({n,job,raw,id})=>{
 try{
  const got=review(raw,id)
  if(job==='trial')parentPort.postMessage({n,ok:got.errors.length?{errors:got.errors,tips:got.tips}:{errors:[],tips:got.tips,...await trial(got.def)}})
  else parentPort.postMessage({n,ok:got})
 }catch(e){parentPort.postMessage({n,failed:String(e?.message||e)})}
})
