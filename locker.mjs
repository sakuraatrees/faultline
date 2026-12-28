import {readFileSync,writeFileSync,renameSync,mkdirSync,existsSync} from 'node:fs'
import {dirname} from 'node:path'
import {CASES,SKINS,roll} from './public/skins.mjs'
import {festive} from './public/climate.mjs'
import {GUNS,DEFAULTS,validSlots} from './public/weapons.mjs'
// Player inventories, keyed by the private token each browser keeps. Pass no file to stay in memory.
export class Lockers{
 constructor(file=''){
  this.file=file;this.people={};this.timer=null;this.pause=250
  if(!file||!existsSync(file))return
  try{this.people=JSON.parse(readFileSync(file,'utf8'))}
  catch(e){
   // Keep a damaged file for recovery instead of overwriting it.
   const kept=file+'.damaged-'+Date.now();renameSync(file,kept)
   console.error('Could not read inventories. The old file was kept as '+kept)
  }
 }
 get(token,now){
  if(typeof token!=='string'||!/^[a-f0-9]{32}$/.test(token))return null
  const p=Object.hasOwn(this.people,token)?this.people[token]:{token,cases:{},skins:{},equipped:{},rounds:0,opened:0}
  if(!p.loadout||![0,1].every(t=>Object.keys(DEFAULTS[t]).every(g=>validSlots(t,g,p.loadout[t]?.[g]))))p.loadout=structuredClone(DEFAULTS)
  // Everyone owns the gifts. The first time, they are put on too, apart from plain knives.
  for(const s of Object.values(SKINS))if(s.gift&&!p.skins[s.id]){p.skins[s.id]=1;if(!s.plain)p.equipped[s.gun]??=s.id}
  // Once every Christmas, there are presents.
  const year=festive(now);if(year&&p.xmas!==year){p.xmas=year;p.cases.holiday=(p.cases.holiday||0)+3}
  // New lockers are only stored once something is in them.
  return p
 }
 view(p){return {type:'locker',cases:p.cases,skins:p.skins,equipped:p.equipped,rounds:p.rounds,opened:p.opened,loadout:p.loadout}}
 open(p,box,rng){
  if(!Object.hasOwn(CASES,box))return null
  if(!CASES[box].free){
   if(!p.cases[box])return null
   p.cases[box]--
  }
  const id=roll(box,rng)
  p.skins[id]=(p.skins[id]||0)+1;p.opened++
  this.keep(p);return id
 }
 equip(p,gun,id){
  if(!Object.hasOwn(GUNS,gun))return false
  if(!id)delete p.equipped[gun]
  else if(Object.hasOwn(SKINS,id)&&SKINS[id].gun===gun&&p.skins[id])p.equipped[gun]=id
  else return false
  this.keep(p);return true
 }
 arrange(p,team,group,slots){
  if(!validSlots(team,group,slots))return false
  p.loadout[team][group]=[...slots];this.keep(p);return true
 }
 // Gifts from the DEV page. The server only passes these on for the host PC.
 // wear puts the skin on as well, adding it first if needed.
 grant(p,skin,box,n=1,wear=false){
  if(wear&&typeof skin==='string'&&Object.hasOwn(SKINS,skin)){p.skins[skin]||=1;p.equipped[SKINS[skin].gun]=skin}
  else if(typeof skin==='string'&&Object.hasOwn(SKINS,skin)&&!SKINS[skin].gift)p.skins[skin]=(p.skins[skin]||0)+1
  else if(typeof box==='string'&&Object.hasOwn(CASES,box)&&!CASES[box].free&&Number.isInteger(n)&&n>0&&n<=100)p.cases[box]=Math.min(9999,(p.cases[box]||0)+n)
  else return false
  this.keep(p);return true
 }
 // Called once per finished round for each player who spawned in it.
 reward(p,{won,match,map}){
  const gained={relay:1}
  if(match)gained.monarch=won?2:1
  if(map==='winterfest'&&won)gained.holiday=1
  for(const [k,n] of Object.entries(gained))p.cases[k]=(p.cases[k]||0)+n
  p.rounds++;this.keep(p);return gained
 }
 keep(p){
  this.people[p.token]=p
  if(this.file&&!this.timer)this.timer=setTimeout(()=>this.save(),this.pause)
 }
 save(){
  clearTimeout(this.timer);this.timer=null
  if(!this.file)return
  try{
   mkdirSync(dirname(this.file),{recursive:true})
   writeFileSync(this.file+'.tmp',JSON.stringify(this.people));renameSync(this.file+'.tmp',this.file)
  }catch(e){
   console.error('Could not save inventories. Trying again. '+e.message)
   this.timer=setTimeout(()=>this.save(),2000)
  }
 }
}
