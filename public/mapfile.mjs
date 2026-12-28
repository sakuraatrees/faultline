// Shared. The .faultline map format: what each theme can hold, reading a file safely, and checking that a map can be played.
// A file is only ever data. read() copies known numbers and words out of it and drops everything else.
import {MAPS} from './maps.mjs'
import {STAIR,blockRay,clear} from './sim.mjs'
export const LIMIT={bytes:65536,pieces:140,name:24}
const HALF=[27,29]
// w, d and h are either one fixed size or [smallest, largest]. looks names the variants, max is how many fit on a map,
// low is a floor you walk onto, and square keeps both sides the same.
const crate={name:'Crate',w:[1.4,3.4],d:[1.4,3.4],h:[1.2,2.8],size:[2.4,2.4,1.45]},container={name:'Container',w:[3,7],d:[2.2,3.2],h:[2.2,3],size:[5.6,2.7,2.8],looks:['Rust','Blue'],from:1}
export const THEMES={
 relay:{name:'Relay',about:'Mountain radar station',wall:5,pieces:{
  base:{name:'Building',w:[4,13],d:[4,13],h:[3.4,8],size:[8,7,5.5],looks:['Grey','Rust','Blue'],max:22},container,crate}},
 afterglow:{name:'Afterglow',about:'Neon district',wall:6,pieces:{
  shop:{name:'Shop',w:[4,12],d:[3,12],h:[4.4,9],size:[8,7,6],looks:['Brick','Plaster','Concrete','Old brick'],max:18},
  kiosk:{name:'Holo kiosk',w:3.2,d:3.2,h:2.6,max:1},van:{name:'Van',w:[2.2,2.4],d:[4.4,5],h:[2.2,2.4],size:[2.3,4.6,2.3],looks:['Silver','Red','Blue','Tan'],max:12},vend:{name:'Vending machines',w:[2.2,4],d:[1.2,1.5],h:2.2,size:[2.6,1.3,2.2],looks:['Pink','Blue','Violet','Amber'],max:12},container,crate}},
 dreadhold:{name:'Dreadhold',about:'Iron castle',wall:8,pieces:{
  keep:{name:'Keep',w:[4,9],d:[4,9],h:[4.5,9],size:[7,6,6.5],looks:['Gate front','Gate side'],max:16},rampart:{name:'Rampart',w:[2.4,14],d:[1.2,2.4],h:[3.6,7],size:[8,1.8,5.6],max:16},pillar:{name:'Pillar',w:[1.2,2.2],d:[1.2,2.2],h:[4,8],size:[1.6,1.6,6.4],square:true,max:20},
  crypt:{name:'Crypt',w:[4,7],d:[3,6],h:[3.4,4.4],size:[5.5,4,3.8],max:6},tomb:{name:'Tomb',w:2.8,d:1.4,h:1.2,max:20},brazier:{name:'Brazier',w:1.2,d:1.2,h:1.3,max:12},coil:{name:'Tesla coil',w:1.6,d:1.6,h:3.4,max:6},bench:{name:'Lab bench',w:2.8,d:1.3,h:1.2,max:8},
  dais:{name:'Dais',w:[4,12],d:[3,10],h:.4,size:[8,6,.4],low:true,max:4},throne:{name:'Throne',w:3.4,d:2,h:6.4,max:1}}},
 gtforest:{name:'GT FOREST',about:'Woodland clearing',wall:10,pieces:{
  rock:{name:'Rock',w:[1.6,10],d:[1.6,9],h:[1.2,6],size:[5,4,3.6],looks:['Grey','Dark','Pale'],max:34},tree:{name:'Tree',w:1,d:1,h:9,looks:['Brown','Dark','Warm'],max:22},bigtree:{name:'Treehouse',w:1.7,d:1.7,h:9,max:2},
  log:{name:'Log',w:[2.4,5],d:1,h:1,size:[3.6,1,1],max:16},stump:{name:'Stump',w:[1.2,1.5],d:[1.2,1.5],h:.95,size:[1.4,1.4,.95],square:true,max:16},table:{name:'Table',w:2.3,d:1.7,h:1.12,max:6},board:{name:'Notice board',w:3,d:.34,h:2.95,max:4},slide:{name:'Slide',w:1.2,d:3.6,h:2,max:2},post:{name:'Post',w:.46,d:.46,h:3,max:16},
  mound:{name:'Mound',w:[3,7],d:[2,5],h:[.3,.4],size:[5,3.4,.4],low:true,max:10},slab:{name:'Stone floor',w:[4,12],d:[3,10],h:[.28,.34],size:[8,6,.32],low:true,max:3}}},
 winterfest:{name:'Winterfest',about:'Christmas market',wall:6,pieces:{
  cottage:{name:'Cottage',w:[4.4,9],d:[4,9],h:[4.2,6.4],size:[7,6,5.2],looks:['Cream','Red','Green','Blue'],max:14},stall:{name:'Market stall',w:[3.6,6.5],d:[2.2,3],h:2.6,size:[5,2.6,2.6],looks:['Red','Green','Blue'],max:8},gift:{name:'Present',w:[1.4,2.6],d:[1.4,2.6],h:[1.2,2.6],size:[2,2,2.3],looks:['Red','Green','Blue'],max:26},
  snowman:{name:'Snowman',w:1.4,d:1.4,h:1.75,max:10},fir:{name:'Fir tree',w:.8,d:.8,h:7,max:18},sleigh:{name:'Sleigh',w:4.6,d:2,h:1.4,max:2},organ:{name:'Fairground organ',w:2.6,d:1,h:1.4,max:3},stand:{name:'Bandstand',w:[4,7],d:[4,7],h:.4,size:[5.4,5.4,.4],low:true,max:3},xmas:{name:'Christmas tree',w:4.2,d:4.2,h:9,max:1}}},
 stadium:{name:'Stadium',about:'Football game day',wall:4.2,pieces:{
  suite:{name:'Suite',w:[4,9],d:[4,10],h:[4.2,6.4],size:[7,6,5],looks:['Steel','Blue glass','Studio'],max:16},screen:{name:'Video wall',w:[3,10],d:[1.4,2.6],h:[2.4,6],size:[6,1.6,4],max:8},helmet:{name:'Giant helmet',w:6.8,d:5.4,h:4.8,looks:['Raiders','Wardens'],max:3},
  truck:{name:'Truck',w:2.4,d:[5,5.8],h:[2.6,2.7],size:[2.4,5.4,2.6],looks:['Ambulance','Snow plough'],max:10},tent:{name:'Medical tent',w:3,d:3,h:2.7,looks:['Blue','Red'],max:8},case:{name:'Road cases',w:[1.6,2.6],d:[1.2,2.6],h:[1.2,2.8],size:[2.4,1.5,1.45],looks:['Black','Silver','Blue'],max:30},
  heap:{name:'Snow pile',w:[2.4,5],d:[2,4],h:[1.2,2],size:[3,2.4,1.5],max:16},sled:{name:'Tackling sled',w:3,d:1.4,h:1.45,looks:['Red','Blue'],max:12},tarp:{name:'Field cover',w:1.15,d:[4,9],h:1.15,size:[1.15,6.4,1.15],max:6},seats:{name:'Team bench',w:1.2,d:[3,6],h:1.35,size:[1.2,4.6,1.35],max:12},
  tower:{name:'Camera tower',w:2.2,d:2.2,h:5,max:8},amp:{name:'Speakers',w:1.7,d:1.7,h:[3,4.4],size:[1.7,1.7,3.8],max:10},upright:{name:'Goal post',w:.5,d:.5,h:10,max:2},deck:{name:'Stage floor',w:[4,12],d:[3,9],h:.4,size:[9,6,.4],low:true,max:3}}}
}
const span=q=>Array.isArray(q)?q:[q,q],mid=q=>Array.isArray(q)?(q[0]+q[1])/2:q
const near=v=>Math.round(v*100)/100+0
export const ranges=(theme,k)=>{const p=THEMES[theme].pieces[k];return {w:span(p.w),d:span(p.d),h:span(p.h)}}
// A new piece at its usual size.
export function fresh(theme,k,x=0,z=0){const p=THEMES[theme].pieces[k],[w,d,h]=p.size||[mid(p.w),mid(p.d),mid(p.h)];return {k,x,z,w,d,h,v:0,t:0}}
// How much ground a piece covers once it is turned.
export const cover=q=>q.t%2?[q.d,q.w]:[q.w,q.d]
class Bad extends Error{}
const no=text=>{throw new Bad(text)}
export function tidy(name,max=LIMIT.name){return (typeof name==='string'?name:'').replace(/[^A-Za-z0-9 _.'!-]/g,'').replace(/ +/g,' ').trim().slice(0,max)}
// Reads a file's text, or an object already parsed. Returns {def} or {error}.
export function read(raw){
 try{
  if(typeof raw==='string'){if(raw.length>LIMIT.bytes)no('This file is too big to be a Faultline map.');try{raw=JSON.parse(raw)}catch{no('This is not a Faultline map file.')}}
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.faultline!==1)no('This is not a Faultline map file.')
  if(typeof raw.theme!=='string'||!Object.hasOwn(THEMES,raw.theme))no('This map uses a theme the game does not have.')
  if(raw.name!=null&&typeof raw.name!=='string')no('A map name must be text.')
  const kinds=THEMES[raw.theme].pieces,name=tidy(raw.name)||'Untitled'
  const num=(v,what)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<100?near(v):no(what+' has a broken number.')
  const spot=(s,what,x,z)=>{if(!Array.isArray(s)||s.length!==2)no(what+' is missing.');const p=[num(s[0],what),num(s[1],what)];if(Math.abs(p[0])>x||Math.abs(p[1])>z)no(what+' is outside the map.');return p}
  if(!Array.isArray(raw.sites)||raw.sites.length!==2)no('A map needs a site A and a site B.')
  const sites=raw.sites.map((s,i)=>spot(s,'Site '+'AB'[i],22,17))
  let posts=null;if(raw.posts!=null){if(!Array.isArray(raw.posts)||raw.posts.length!==5)no('A map needs five bot spots, or none.');posts=raw.posts.map(s=>spot(s,'A bot spot',26.4,28.4))}
  if(!Array.isArray(raw.pieces))no('This map has no pieces.')
  if(raw.pieces.length>LIMIT.pieces)no('This map has more than '+LIMIT.pieces+' pieces.')
  const count={},pieces=raw.pieces.map((q,i)=>{
   if(!Array.isArray(q)||q.length<6||q.length>8||typeof q[0]!=='string'||!Object.hasOwn(kinds,q[0]))no('Piece '+(i+1)+' is not part of the '+THEMES[raw.theme].name+' theme.')
   const k=q[0],p=kinds[k],[x,z,w,d,h]=q.slice(1,6).map(v=>num(v,p.name)),v=q[6]??0,t=q[7]??0
   for(const [n,r] of [[w,p.w],[d,p.d],[h,p.h]]){const [lo,hi]=span(r);if(n<lo-.011||n>hi+.011)no('A '+p.name.toLowerCase()+' is the wrong size.')}
   if(p.square&&w!==d)no('A '+p.name.toLowerCase()+' is the wrong size.')
   if(!Number.isInteger(v)||v<0||v>=(p.looks?.length||1)||!Number.isInteger(t)||t<0||t>3)no('A '+p.name.toLowerCase()+' has a look the game does not have.')
   if((count[k]=(count[k]||0)+1)>(p.max||60))no('Too many of one piece: '+p.name+'. The most is '+(p.max||60)+'.')
   const o={k,x,z,w,d,h,v,t},[a,b]=cover(o);if(Math.abs(x)+a/2>HALF[0]+.02||Math.abs(z)+b/2>HALF[1]+.02)no('A '+p.name.toLowerCase()+' sticks out of the map.')
   return o
  })
  return {def:{name,theme:raw.theme,sites,posts,pieces}}
 }catch(e){if(e instanceof Bad)return {error:e.message};throw e}
}
// The file for a map. Posts are left out when the game should choose them.
export const pack=def=>({faultline:1,name:def.name,theme:def.theme,sites:def.sites,...(def.posts?{posts:def.posts}:{}),pieces:def.pieces.map(q=>[q.k,q.x,q.z,q.w,q.d,q.h,q.v,q.t])})
export function text(def){const {pieces,...head}=pack(def),s=JSON.stringify(head);return s.slice(0,-1)+',"pieces":[\n '+pieces.map(q=>JSON.stringify(q)).join(',\n ')+'\n]}\n'}
// Turns a checked definition into a map the game can play.
export function build(def,id,posts){
 const box=(x,z,w,d,h,k,v=0,turn=0)=>({x,z,w,d,h,k,v,turn,own:true,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2}),{wall}=THEMES[def.theme]
 const boxes=[box(0,-30,58,2,wall,'wall'),box(0,30,58,2,wall,'wall'),box(-28,0,2,58,wall,'wall'),box(28,0,2,58,wall,'wall')]
 for(const q of def.pieces){const [w,d]=cover(q);boxes.push(box(q.x,q.z,w,d,q.h,q.k,q.v+(THEMES[def.theme].pieces[q.k].from||0),q.t))}
 const map={id,theme:def.theme,own:true,name:def.name,blurb:'Player map, '+THEMES[def.theme].name+' theme',W:27,D:29,boxes,bases:['Raider spawn','Warden spawn'],sites:def.sites.map(([x,z],i)=>({x,z,id:'AB'[i]})),
  place:p=>(p.x<-10?'West':p.x>10?'East':'Middle')+(p.z>8?' entry':p.z<-8?' back':'')}
 map.posts=posts??guards(map,def.posts);return map
}
// Where each player starts, the same as Match.spawn.
export const SPAWNS=[0,1].flatMap(team=>[0,-3,3,-6,6].map((x,i)=>({team,x,z:(team?-1:1)*(HALF[1]-4.4+i%2*1.6)})))
// Half-metre squares someone can stand in, and how far each is on foot from a team's spawn.
const N=108,M=116,cell=(x,z)=>[Math.floor((x+27)*2),Math.floor((z+29)*2)],middle=(i,j)=>({x:i/2-26.75,z:j/2-28.75})
function ground(map,pad=.56){
 const shut=new Uint8Array(N*M)
 for(const b of map.boxes)if(b.h>STAIR)for(let j=Math.max(0,Math.ceil((b.t-pad+28.75)*2));j<=Math.min(M-1,(b.b+pad+28.75)*2);j++)for(let i=Math.max(0,Math.ceil((b.l-pad+26.75)*2));i<=Math.min(N-1,(b.r+pad+26.75)*2);i++)shut[j*N+i]=1
 return shut
}
const steps=[[1,0,.5],[-1,0,.5],[0,1,.5],[0,-1,.5],[1,1,.707],[1,-1,.707],[-1,1,.707],[-1,-1,.707]]
function spread(shut,from){
 const far=new Float32Array(N*M).fill(Infinity),list=[]
 for(const p of from){const [i,j]=cell(p.x,p.z);for(const [a,b] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const n=(j+b)*N+i+a;if(!shut[n]&&far[n]===Infinity){far[n]=0;list.push(n)}}}
 // Straight steps first, then diagonals, close enough for comparing lengths.
 for(let q=0;q<list.length;q++){const n=list[q],i=n%N,j=n/N|0;for(const [a,b,s] of steps){
  const u=i+a,v=j+b,m=v*N+u;if(u<0||v<0||u>=N||v>=M||shut[m]||a&&b&&(shut[j*N+u]||shut[v*N+i]))continue
  if(far[n]+s<far[m]-.01){if(far[m]===Infinity||q<list.length*4)list.push(m);far[m]=far[n]+s}
  if(list.length>N*M*6)return far
 }}
 return far
}
const within=(s,r)=>{const out=[],[i,j]=cell(s.x,s.z),k=Math.ceil(r*2);for(let b=Math.max(0,j-k);b<=Math.min(M-1,j+k);b++)for(let a=Math.max(0,i-k);a<=Math.min(N-1,i+k);a++)out.push(b*N+a);return out}
// Spots for the five Warden bots: two on each site beside cover, and one between them.
function guards(map,given){
 const shut=ground(map,.46),far=spread(shut,SPAWNS.filter(s=>s.team)),taken=[]
 const best=(s,r,score)=>{let top=-Infinity,at=null;for(const n of within(s,r)){if(shut[n]||far[n]===Infinity)continue;const p=middle(n%N,n/N|0);if(taken.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<2.4))continue;const v=score(p,n);if(v>top){top=v;at=p}}at??={x:s.x,z:s.z};taken.push(at);return at}
 const beside=n=>[1,-1,N,-N,2,-2,2*N,-2*N].some(d=>shut[n+d])?1.5:0
 if(given)return given.map(([x,z])=>{const n=cell(x,z);return !shut[n[1]*N+n[0]]&&clear(map,{x,z},{x,z},.36)?(taken.push({x,z}),{x,z}):best({x,z},8,p=>-Math.hypot(p.x-x,p.z-z))})
 const post=(s,side)=>best(s,6.5,(p,n)=>beside(n)-Math.abs(Math.hypot(p.x-s.x,p.z-s.z)-4.4)-(p.z>s.z+3?1.5:0)+side*(p.x-s.x)*.12)
 const [a,b]=map.sites,m={x:(a.x+b.x)/2,z:(a.z+b.z)/2};return [post(a,1),post(b,-1),best(m,7,(p,n)=>beside(n)-Math.hypot(p.x-m.x,p.z-m.z)*.5),post(b,1),post(a,-1)]
}
// Looks for anything that would spoil a match. errors must be fixed before sharing, tips are advice.
export function inspect(map){
 const errors=[],tips=[],say=(list,text,at)=>list.push({text,at}),shut=ground(map),[raid,ward]=[0,1].map(t=>spread(shut,SPAWNS.filter(s=>s.team===t)))
 for(const t of [0,1]){const bad=SPAWNS.filter(s=>s.team===t&&!clear(map,s,s,.42));if(bad.length)say(errors,'Something is standing on the '+['Raider','Warden'][t]+' spawn.',bad)}
 if(!errors.length){
  const cut=SPAWNS.find(s=>{const [i,j]=cell(s.x,s.z);return !within(s,.6).some(n=>(s.team?ward:raid)[n]<14)});if(cut)say(errors,'Part of a spawn is walled in.',[cut])
  const seen=[];for(const a of SPAWNS)for(const b of SPAWNS)if(!a.team&&b.team&&blockRay(map,{x:a.x,y:1.62,z:a.z},{x:b.x-a.x,y:0,z:b.z-a.z},1)>=1)seen.push(a,b)
  if(seen.length)say(errors,'The two spawns can see each other. Put something tall in between.',seen)
 }
 const [a,b]=map.sites;if(Math.abs(a.x-b.x)<11&&Math.abs(a.z-b.z)<11)say(errors,'Sites A and B are too close together.',[a,b])
 for(const s of map.sites){
  const room=within(s,4.4).filter(n=>!shut[n]),there=q=>Math.min(...room.map(n=>q[n]),Infinity),[r,w]=[there(raid),there(ward)]
  if(room.length<14)say(errors,'Site '+s.id+' has no room to plant.',[s])
  else if(r===Infinity)say(errors,'Raiders can\'t walk to site '+s.id+'.',[s])
  else if(w===Infinity)say(errors,'Wardens can\'t walk to site '+s.id+'.',[s])
  else{
   if(r<w)say(tips,'Raiders reach site '+s.id+' before Wardens can. Move it closer to the Warden spawn.',[s])
   else if(r>w+34)say(tips,'Site '+s.id+' is a long way from the Raiders.',[s])
   if(!map.boxes.some(q=>q.k!=='wall'&&q.h>.9&&Math.abs(q.x-s.x)<5.5&&Math.abs(q.z-s.z)<5.5))say(tips,'Site '+s.id+' has no cover.',[s])
  }
 }
 if(map.boxes.length<16)say(tips,'There is very little cover on this map.')
 return {errors,tips}
}
// A built-in map as an editable definition.
export function copyOf(id){
 const m=MAPS[id],kinds=THEMES[m.theme].pieces
 return {name:tidy(m.name+' remix'),theme:m.theme,sites:m.sites.map(s=>[s.x,s.z]),posts:m.posts.map(p=>[p.x,p.z]),pieces:m.boxes.filter(b=>b.k!=='wall').map(b=>{
  const p=kinds[b.k],fits=(w,d)=>w>=span(p.w)[0]-.01&&w<=span(p.w)[1]+.01&&d>=span(p.d)[0]-.01&&d<=span(p.d)[1]+.01,t=fits(b.w,b.d)?0:1,[w,d]=t?[b.d,b.w]:[b.w,b.d],put=(v,r)=>near(Math.min(span(r)[1],Math.max(span(r)[0],v)))
  return {k:b.k,x:near(b.x),z:near(b.z),w:put(w,p.w),d:put(d,p.d),h:put(b.h,p.h),v:p.looks?Math.min(p.looks.length-1,Math.max(0,b.v-(p.from||0))):0,t}
 })}
}
// Starting points. big is a building, wall a long blocker, tall and low are cover.
const CAST={relay:{big:'base',wall:'container',tall:'crate',low:'crate'},afterglow:{big:'shop',wall:'container',tall:'crate',low:'crate'},dreadhold:{big:'keep',wall:'rampart',tall:'pillar',low:'tomb'},gtforest:{big:'rock',wall:'rock',tall:'rock',low:'log'},winterfest:{big:'cottage',wall:'stall',tall:'gift',low:'gift'},stadium:{big:'suite',wall:'screen',tall:'case',low:'case'}}
const PLANS={
 lanes:{name:'Three lanes',about:'Two sites, one on each side, with a middle lane.',sites:[[-19,-10],[19,-10]],parts:s=>[['big',9,14,8,8,5.6],['big',9.4,0,7,8,5],['big',9.4,-13,6.4,8,5.6],['big',21,17,6.4,4.4,4.6],['big',22.4,4,8,4.2,4.4],['big',19.2,-21,7.4,4.2,5],['tall',15.4,-6,2.2,2.2,2.4],['low',20.6,-9,2.4,2,1.35],['low',15.8,10,2.2,2,1.35],['tall',24.4,-15,2.2,2.2,2.4]],mid:[['wall',-2.6,13,5.4,2.6,2.8],['wall',2.6,-1,5.4,2.6,2.8],['wall',-2.6,-14,5.4,2.6,2.8],['low',2.8,8.4,2,2,1.35],['low',-2.8,-6.6,2,2,1.35]]},
 cross:{name:'Crossroads',about:'Site B sits in the middle, with A out on the flank.',sites:[[-19,-9],[0,-7]],parts:s=>[['big',10,14,7,8,5.4],['big',21,13,6.4,6,4.8],['big',19,1,6.4,6,5],['big',18.6,-13,7,6,5.4],['tall',10,3,2.2,2.2,2.4],['big',8.6,-17.6,6,5,5],['tall',10.4,-8,2,2,2.4],['low',4.4,-3,2.2,2,1.35]],mid:[['wall',-3.1,15,6.4,2.6,2.8],['wall',3.1,3.4,6.4,2.6,2.8],['wall',-2.6,-13.4,5.4,2.6,2.8],['low',-18.6,-8,2.4,2,1.35]]}
}
export const STARTS=Object.entries(PLANS).map(([id,p])=>({id,name:p.name,about:p.about})).concat({id:'blank',name:'Empty',about:'Just the outer walls.'})
export function start(id,theme){
 const def={name:'My map',theme,sites:(PLANS[id]?.sites||[[-19,-10],[19,-10]]).map(s=>[...s]),posts:null,pieces:[]},plan=PLANS[id];if(!plan)return def
 let n=0;const add=([role,x,z,w,d,h],s=1)=>{
  const k=CAST[theme][role],p=THEMES[theme].pieces[k],q=fresh(theme,k,near(x*s),z),fit=(v,r)=>near(Math.min(span(r)[1],Math.max(span(r)[0],v)));q.w=fit(w,p.w);q.d=p.square?q.w:fit(d,p.d);q.h=fit(h,p.h);q.v=n++%(p.looks?.length||1)
  def.pieces.push(q)
 }
 for(const q of plan.parts())for(const s of [-1,1])add(q,s)
 for(const q of plan.mid)add(q)
 return def
}
