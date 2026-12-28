// Player maps on this host. Shared ones are saved one file each in the maps folder beside the inventories.
// Nobody has to approve them: every file is checked here first, and only clean data is ever kept or sent on.
import {createHash} from 'node:crypto'
import {mkdirSync,readdirSync,readFileSync,writeFileSync,renameSync,existsSync,unlinkSync} from 'node:fs'
import {join} from 'node:path'
import {Worker} from 'node:worker_threads'
import {read,build,pack,tidy} from './public/mapfile.mjs'
import {MAPS,enlist,delist} from './public/maps.mjs'
import {learn,forget} from './match.mjs'
const SHARED=300,EACH=25,DRAFTS=24,PATIENCE=20000
const hash=(s,n)=>createHash('sha256').update(s).digest('hex').slice(0,n)
export class Atlas{
 // inUse(id) says whether any room is set to that map, even an empty one. Such a map must stay, or the room breaks.
 constructor(dir='',inUse=()=>false,aside=Infinity){
  this.aside=aside;this.dir=dir;this.inUse=inUse;this.shared=new Map();this.drafts=new Map();this.charted=new Set();this.pending=new Map();this.jobs=new Map();this.count=0
  if(!dir||!existsSync(dir))return
  for(const f of readdirSync(dir))if(/^c[a-f0-9]{12}\.json$/.test(f)){
   // A file someone edited by hand is read as carefully as an upload.
   try{const o=JSON.parse(readFileSync(join(dir,f),'utf8')),{def,error}=read(o.map),id=f.slice(0,-5);if(error)throw Error(error);this.shared.set(id,{def,by:tidy(o.by,16),owner:String(o.owner||''),at:+o.at||0});enlist(build(def,id))}
   catch(e){console.error('Skipped the map file '+f+'. '+e.message)}
  }
 }
 idOf(def){return 'c'+hash(JSON.stringify(pack(def)),12)}
 owner(token){return typeof token==='string'&&/^[a-f0-9]{32}$/.test(token)?hash('maps'+token,20):''}
 has(id){return this.shared.has(id)||this.drafts.has(id)}
 def(id){return this.shared.get(id)?.def||this.drafts.get(id)||null}
 // What a browser needs to play a map, sent just before it joins.
 packet(id){const def=this.def(id)||this.left?.get(id);return def?JSON.stringify({type:'map',id,map:pack(def)}):''}
 file(id){const o=this.shared.get(id);return o?JSON.stringify(pack(o.def)):''}
 list(owner){return [...this.shared].map(([id,o])=>({id,name:o.def.name,theme:o.def.theme,by:o.by,mine:!!owner&&o.owner===owner,at:o.at})).sort((a,b)=>b.at-a.at)}
 // One job at a time. The thread only keeps the server open while it has work. A job that hangs takes only its own thread down.
 work(job,raw,id){
  if(this.jobs.size>=6)return Promise.resolve({errors:[{text:'The host is busy checking other maps. Try again in a moment.'}],tips:[]})
  return new Promise(done=>{
   const n=++this.count;if(!this.worker){
    const w=this.worker=new Worker(new URL('./mapwork.mjs',import.meta.url))
    const fail=()=>{if(this.worker===w)this.worker=null;w.terminate();for(const [k,j] of this.jobs)if(j.w===w){clearTimeout(j.timer);this.jobs.delete(k);j.done({errors:[{text:'The host could not check this map.'}],tips:[]})}}
    w.on('message',m=>{const j=this.jobs.get(m.n);if(!j)return;clearTimeout(j.timer);this.jobs.delete(m.n);if(!this.jobs.size)w.unref();j.done(m.ok||{errors:[{text:'The host could not check this map.'}],tips:[]})});w.on('error',fail);w.on('exit',fail);w.fail=fail
   }
   const w=this.worker,timer=setTimeout(w.fail,PATIENCE*(1+this.jobs.size));timer.unref?.();this.jobs.set(n,{done,timer,w});w.ref();w.postMessage({n,job,raw,id})
  })
 }
 // Checks a map. With share it goes on everyone's list, without it can only be played by whoever asked.
 async add(raw,{token,by,share=false,replace=''}={}){
  const first=read(raw);if(first.error)return {errors:[{text:first.error}],tips:[]}
  const id=this.idOf(first.def),owner=this.owner(token);if(share&&!owner)return {errors:[{text:'Reload the page and try again.'}],tips:[]}
  const got=await this.work('check',pack(first.def),id);if(got.errors.length)return {errors:got.errors,tips:got.tips}
  if(share&&!this.shared.has(id)){
   const old=this.shared.get(replace),mine=[...this.shared.values()].filter(o=>o.owner===owner).length,swap=old&&old.owner===owner
   if(!swap&&mine>=EACH)return {errors:[{text:'You have shared '+EACH+' maps already. Remove one first.'}],tips:[]}
   if(!swap&&this.shared.size>=SHARED)return {errors:[{text:'This host has no room for more maps.'}],tips:[]}
   const o={def:got.def,by:tidy(by,16)||'Operator',owner,at:Date.now()};this.save(id,o);this.shared.set(id,o);this.drafts.delete(id);if(swap)this.remove(replace,owner)
  }else if(!share&&!this.shared.has(id)){
   this.drafts.delete(id);this.drafts.set(id,got.def)
   for(const k of this.drafts.keys()){if(this.drafts.size<=DRAFTS)break;if(k!==id&&!this.inUse(k)){this.drafts.delete(k);this.drop(k)}}
  }
  enlist(build(got.def,id,got.posts));learn(id,got.nav);this.charted.add(id);return {id,errors:[],tips:got.tips}
 }
 trial(raw){const {def,error}=read(raw);return error?Promise.resolve({errors:[{text:error}],tips:[]}):this.work('trial',pack(def),'trial')}
 // Bot routes for a saved map are worked out the first time it is played.
 async ready(id){
  if(!this.has(id)||this.charted.has(id))return
  if(this.pending.has(id))return this.pending.get(id)
  const job=this.work('check',pack(this.def(id)),id).then(got=>{
   if(got.nav&&!got.errors?.length&&this.has(id)){learn(id,got.nav);this.charted.add(id)}
  })
  this.pending.set(id,job)
  try{await job}finally{this.pending.delete(id)}
 }
 save(id,o){
  if(!this.dir)return
  mkdirSync(this.dir,{recursive:true});const at=join(this.dir,id+'.json');writeFileSync(at+'.tmp',JSON.stringify({owner:o.owner,by:o.by,at:o.at,map:pack(o.def)}));renameSync(at+'.tmp',at)
 }
 // Only whoever shared a map, or the host, can take it off the list. The file is set aside, not erased,
 // until a public server has plenty of those already.
 remove(id,owner,host=false){
  const o=this.shared.get(id);if(!o||!host&&(!owner||o.owner!==owner))return false
  this.shared.delete(id);if(this.dir){const at=join(this.dir,id+'.json');if(existsSync(at)){if(this.aside<Infinity&&readdirSync(this.dir).filter(f=>f.endsWith('.removed')).length>=this.aside)unlinkSync(at);else renameSync(at,at.replace(/json$/,'removed'))}}
  if(this.inUse(id))(this.left??=new Map()).set(id,o.def);else this.drop(id);return true
 }
 drop(id){if(!this.has(id)){delist(id);forget(id);this.charted.delete(id);this.left?.delete(id)}}
 // Lets go of removed maps once the last match on them is over.
 sweep(){for(const id of this.left?.keys()||[])if(!this.inUse(id)){if(this.has(id))this.left.delete(id);else this.drop(id)}}
}
