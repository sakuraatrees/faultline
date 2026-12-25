// Map layouts shared by server and browser. Boxes are solid collision blocks.
// Raiders spawn at +z, Wardens at -z. Boxes no taller than STAIR can be walked onto.
// posts are the spots Warden bots hold, one per slot.
export const MAPS={}
function make(id,o,build){
 const boxes=[]
 build((x,z,w,d,h,k='base',v=0)=>boxes.push({x,z,w,d,h,k,v,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2}))
 MAPS[id]={id,theme:id,W:27,D:29,boxes,...o}
}
make('relay',{
 name:'Relay',blurb:'Mountain radar station',
 sites:[{x:-19,z:-9,id:'A'},{x:19,z:-9,id:'B'}],
 posts:[{x:-16,z:-6},{x:16,z:-6},{x:1,z:-8},{x:23,z:-13},{x:-23,z:-13}],
 bases:['Raider base','Warden base'],
 place(p){
  if(p.x<-13)return p.z>3?'West yard':'West relay'
  if(p.x>13)return p.z>3?'East yard':'East relay'
  return p.z>7?'Loading bay':p.z<-6?'Crossing':'Mid'
 }
},box=>{
 box(0,-30,58,2,5,'wall');box(0,30,58,2,5,'wall')
 for(let s of [-1,1]){
  box(s*28,0,2,58,5,'wall')
  box(s*9,13.4,8.8,9.2,5.8,'base',s<0?1:2)
  box(s*9.25,1,8.3,6.8,4.9,'base',s<0?2:1)
  box(s*9.6,-12,6.2,10,6.5,'base',s<0?1:2)
  box(s*20.7,18.5,5.5,3,2.85,'container',s<0?1:2)
  box(s*15.5,9.8,2.4,2.3,1.45,'crate')
  box(s*22.8,5.2,8.4,5.2,4.3,'base',s<0?2:1)
  box(s*15.8,0,2.45,2.4,2.55,'crate')
  box(s*25,-6,4,2.5,2.4,'container',2)
  box(s*19.6,-10,3.25,2.6,1.45,'crate')
  box(s*14.1,-14.45,2.8,2.8,2.4,'crate')
  box(s*19.2,-19.9,7.5,4.2,5.1,'base',s<0?2:1)
  box(s*6.1,-21,2.5,2.6,1.4,'crate')
  box(s*24,-25.2,3.1,3.1,2.5,'crate')
 }
 box(-1.6,12,5.6,2.8,2.8,'container',1)
 box(2.2,9.8,1.9,1.8,1.35,'crate')
 box(1.8,-1.6,5.6,2.65,2.8,'container',2)
 box(-3.7,-7,2.6,2.5,1.35,'crate')
 box(-1.7,-16.2,5.2,2.6,2.8,'container',1)
 box(4,-12,2.6,2.6,2.5,'crate')
})
make('afterglow',{
 name:'Afterglow',blurb:'Neon district at midnight',
 sites:[{x:-19,z:-8,id:'A'},{x:18.5,z:-14,id:'B'}],
 posts:[{x:-16,z:-9},{x:15,z:-10},{x:3.7,z:-9},{x:23,z:-12},{x:-24,z:-10.5}],
 bases:['Raider metro','Warden precinct'],
 place(p){
  if(p.x<-13.5)return p.z>6?'Noodle row':'West market'
  if(p.x>13)return p.z>6?'Hotel strip':'East arcade'
  return p.z>7?'Main street':p.z<-6?'Back alley':'Holo plaza'
 }
},box=>{
 box(0,-30,58,2,6,'wall');box(0,30,58,2,6,'wall')
 for(let s of [-1,1])box(s*28,0,2,58,6,'wall')
 box(-9,15,8,9,6.4,'shop',0)
 box(8.5,14.5,9,7,5.6,'shop',1)
 box(-21.5,15,6,6,5.2,'shop',3)
 box(21,17,7,5,7,'shop',2)
 box(-10,1.5,7,7,5.6,'shop',2)
 box(9.5,2,8,6.5,6.6,'shop',0)
 box(-22.5,3,9,3.2,4.6,'shop',1)
 box(22.5,1,9,4,5,'shop',3)
 box(-9.5,-11,6,9,7,'shop',1)
 box(8.5,-11.5,6,8,5.4,'shop',2)
 box(-19,-20.5,8,4.5,5.8,'shop',0)
 box(17.5,-22.5,8,3.5,6.2,'shop',1)
 box(-.5,1.5,3.2,3.2,2.6,'kiosk')
 box(-.5,15,2.2,4.6,2.3,'van',1)
 box(1,-10,2.3,4.8,2.3,'van',0)
 box(-24.5,-6.5,2.3,4.6,2.3,'van',3)
 box(23.8,-17,2.3,4.6,2.3,'van',2)
 box(-4,-17.5,4,2.2,2.6,'container',2)
 box(4.6,-19,2.4,2.4,1.35,'crate')
 box(3.2,8.2,3.2,1.4,2.2,'vend',0)
 box(-3.4,9.2,1.9,1.9,1.35,'crate')
 box(-16,8.5,2.4,1.3,2.2,'vend',1)
 box(15.2,8.2,2.2,2.2,1.35,'crate')
 box(-20.5,-9.6,2.6,1.3,2.2,'vend',2)
 box(-15.8,-5.2,2.2,2.2,1.35,'crate')
 box(15.8,-15.8,1.3,2.6,2.2,'vend',0)
 box(20.8,-11.4,2.4,2.4,1.35,'crate')
 box(16,-3.4,2.2,2.2,2.4,'crate')
})
make('dreadhold',{
 name:'Dreadhold',blurb:'Castle of the Iron Monarch',
 sites:[{x:-19,z:-10,id:'A'},{x:0,z:-6,id:'B'}],
 posts:[{x:-15,z:-10.5},{x:4,z:-5},{x:-4,z:-5},{x:14,z:-1},{x:-23,z:-13}],
 bases:['Raider gate','Warden keep'],
 place(p){
  if(p.x<-10.9)return p.z>8?'West ward':'Crypt'
  if(p.x>10.9)return p.z>8?'East ward':'Laboratory'
  return p.z>7?'Courtyard':p.z<-15.5?'Royal walk':'Throne hall'
 }
},box=>{
 box(0,-30,58,2,8,'wall');box(0,30,58,2,8,'wall')
 for(let s of [-1,1]){
  box(s*28,0,2,58,8,'wall')
  box(s*9.5,14.5,7,7,7.6,'keep',s<0?0:1)
  box(s*21,13.5,6,6,6.2,'keep',1)
  box(s*4,9,1.6,1.6,6.4,'pillar')
  box(s*10,3,1.8,8,5.6,'rampart')
  box(s*10,-10,1.8,10,5.6,'rampart')
  box(s*6,3.2,1.6,1.6,6.4,'pillar')
  box(s*6.4,-3.8,1.2,1.2,1.3,'brazier')
  box(s*6,-19.8,1.6,1.6,6.4,'pillar')
 }
 box(0,17,5,1.6,5,'rampart')
 box(0,-10,10,6,.4,'dais')
 box(0,-11.6,3.4,2,6.4,'throne')
 box(0,-15.6,9,1.4,6,'rampart')
 box(-18.5,3,5.5,4,3.8,'crypt')
 box(-21.5,-12.6,1.4,2.8,1.2,'tomb')
 box(-16.8,-7,2.8,1.4,1.2,'tomb')
 box(-14,-13.8,1.6,1.6,6.4,'pillar')
 box(-24,-6,1.6,1.6,6.4,'pillar')
 box(-14.2,-.8,1.2,1.2,1.3,'brazier')
 box(-19.5,-20.5,7,4,6,'keep',0)
 box(-14.5,20.5,2.8,1.4,1.2,'tomb')
 box(18.8,3,6,5,5.4,'keep',0)
 box(18.5,-12.5,7,5,5.4,'keep',1)
 box(14.6,-5.4,1.6,1.6,3.4,'coil')
 box(23.4,-5.6,1.6,1.6,3.4,'coil')
 box(18.9,-3.8,2.8,1.3,1.2,'bench')
 box(17.5,-21.5,7,4,6,'keep',0)
 box(14.5,20.5,2.8,1.4,1.2,'tomb')
 box(0,-21,2.8,1.4,1.2,'tomb')
})
make('gtforest',{
 name:'GT FOREST',blurb:'Treehouse clearing under the cliffs',
 sites:[{x:-19,z:-9.5,id:'A'},{x:19,z:-9.5,id:'B'}],
 posts:[{x:-15.6,z:-6},{x:15.6,z:-6},{x:1.5,z:-9.5},{x:23.6,z:-14.6},{x:-23.6,z:-14.6}],
 bases:['Raider trail','Warden trail'],
 place(p){
  if(Math.abs(p.x)<5.6&&Math.abs(p.z)<4.6)return 'Pavilion'
  if(p.x<-13)return p.z>3?'West woods':'Treehouse'
  if(p.x>13)return p.z>3?'East woods':'Rope bridge'
  return p.z>7?'Raider hollow':p.z<-6?'Cliff path':'Clearing'
 }
},box=>{
 box(0,-30,58,2,10,'wall');box(0,30,58,2,10,'wall')
 for(let s of [-1,1]){
  box(s*28,0,2,58,10,'wall')
  box(s*9,14.4,8,7,4.6,'rock',s<0?0:1)
  box(s*10.6,-.4,4.6,7.4,4.2,'rock',s<0?2:0)
  box(s*9.6,-13,6.4,7,5,'rock',s<0?1:2)
  box(s*21,16.6,6.4,4.2,3.8,'rock',s<0?1:0)
  box(s*22.6,3.6,7.4,3.6,3.6,'rock',s<0?0:2)
  box(s*19.6,-21,7.4,4,4.4,'rock',s<0?2:1)
  box(s*15.6,9.2,1,1,9,'tree',s<0?0:1)
  box(s*25.4,9.4,1,1,9,'tree',s<0?2:0)
  box(s*14,-15.6,1,1,9,'tree',1)
  box(s*25.6,-19,1,1,9,'tree',s<0?1:2)
  // The pavilion's posts stand on its slab.
  for(let z of [-3.4,0,3.4])box(s*4.7,z,.46,.46,3,'post')
 }
 box(0,0,10.4,8,.32,'slab')
 box(-1.4,1.1,2.3,1.7,1.12,'table')
 box(0,-2.5,3,.34,2.95,'board')
 box(7.3,-1,1.2,3.6,2,'slide')
 box(-1,13.2,5.6,3,3.3,'rock',2)
 box(.4,-14.6,6.6,2.8,3.4,'rock',0)
 box(3.6,8.4,3.6,1,1,'log')
 box(-3.6,-8.6,3.4,1,1,'log')
 box(5.2,-19.6,1.3,1.3,.95,'stump')
 box(-5.4,19.4,1.3,1.3,.95,'stump')
 box(-21.6,-5,1.7,1.7,9,'bigtree')
 box(-16,-11.6,1.4,1.4,.95,'stump')
 box(-22.6,-12.8,2.8,2.5,1.5,'rock',2)
 box(-15.6,-1.2,1,3.8,1,'log')
 box(22,-6.2,2.8,2.3,1.5,'rock',1)
 box(16,-12.4,1.4,1.4,.95,'stump')
 box(15.6,-1.6,1,1,9,'tree',2)
 box(24.6,-11.4,1,3.4,1,'log')
 box(-18,8.2,5,3.4,.38,'mound')
 box(18.6,10.8,5,3.2,.38,'mound')
 box(-19,-15.8,5.4,2.6,.34,'mound')
 box(-11.6,20.6,5,3.4,.36,'mound')
 box(12,-20.8,4.6,3.4,.36,'mound')
})
make('winterfest',{
 name:'Winterfest',blurb:'Christmas market in the snow',
 sites:[{x:-19,z:-9.5,id:'A'},{x:19,z:-9,id:'B'}],
 posts:[{x:-15.4,z:-6.4},{x:15.6,z:-5.6},{x:5.2,z:-8.4},{x:23.8,z:-13.6},{x:-23.8,z:-13.8}],
 bases:['Raider gate','Warden lodge'],
 place(p){
  if(p.x<-13)return p.z>3?'Baker row':"Santa's yard"
  if(p.x>13)return p.z>3?'Toy lane':'Bandstand'
  return p.z>7?'Market':p.z<-6?'Chapel walk':'Tree square'
 }
},box=>{
 box(0,-30,58,2,6,'wall');box(0,30,58,2,6,'wall')
 for(let s of [-1,1])box(s*28,0,2,58,6,'wall')
 // The square and its tree.
 box(0,1.2,4.2,4.2,9,'xmas')
 box(-5.2,6.6,1.5,1.5,1.35,'gift',0)
 box(4.6,-4.4,1.5,1.5,1.35,'gift',1)
 // Houses.
 box(-9.4,14.6,8.4,8.4,5.4,'cottage',0)
 box(9.2,14.2,8,7.6,5,'cottage',1)
 box(-10.2,.4,6.4,7.4,5.2,'cottage',2)
 box(10,-.8,6.8,7,5.6,'cottage',3)
 box(-9.4,-12.8,6.4,7.8,5.8,'cottage',1)
 box(9.4,-12.6,6,8.4,5.2,'cottage',2)
 box(-21.6,17,6.4,4.6,4.4,'cottage',3)
 box(21.4,17.4,6.6,4.4,4.6,'cottage',0)
 box(-22.6,4,8,4,4.4,'cottage',0)
 box(22.8,3.2,8,4.2,4.4,'cottage',2)
 box(-19.2,-20.8,7.4,4.2,4.8,'cottage',3)
 box(19.2,-20.6,7.6,4.2,4.8,'cottage',1)
 // Market stalls down the middle.
 box(-1.2,13,5.4,2.6,2.6,'stall',0)
 box(1.4,-8.4,4.8,2.3,2.6,'stall',1)
 box(-1.4,-16.6,5.4,2.6,2.6,'stall',2)
 box(3.6,9.4,2,2,2.3,'gift',2)
 box(5,-19.2,2.4,2,1.35,'gift',0)
 // Santa's yard, with the sleigh.
 box(-20.4,-8.2,4.6,2,1.4,'sleigh')
 box(-15.2,-10.4,1.8,1.8,1.35,'gift',1)
 box(-24.6,-5.4,2,2,2.3,'gift',2)
 box(-24.2,-15.6,2.2,2.2,2.3,'gift',0)
 box(-15.6,-1.2,2,2.2,2.3,'gift',0)
 // The bandstand.
 box(19,-9,5.4,5.4,.4,'stand')
 box(19.2,-11,2.6,1,1.4,'organ')
 box(24.6,-5.2,1.4,1.4,1.75,'snowman')
 box(15.2,-13.4,1.9,1.9,1.35,'gift',2)
 box(24.8,-17.2,2,2.2,2.3,'gift',1)
 box(15.6,-2.4,2.2,1.8,1.35,'gift',1)
 // The two outer lanes.
 box(-15.8,10.2,2.4,1.7,1.35,'gift',1)
 box(-25.4,10.6,.8,.8,7,'fir',1)
 box(16.2,9.6,1.4,1.4,1.75,'snowman')
 box(25.2,10.4,.8,.8,7,'fir',0)
 box(-14.4,20.8,.8,.8,7,'fir',2)
 box(14.2,-17.8,.8,.8,7,'fir',0)
 box(-14.2,-17,.8,.8,7,'fir',1)
})
// A football stadium in the snow belt. The field is a real one drawn at half size, with its goal posts over the end lines.
make('stadium',{
 name:'Stadium',blurb:'Game day in Buffalo',
 sites:[{x:-21.4,z:-8,id:'A'},{x:21.4,z:-8.4,id:'B'}],
 posts:[{x:-17.8,z:-4.6},{x:17.8,z:-5.2},{x:3.6,z:-11.4},{x:25.6,z:-15.6},{x:-25.4,z:-15.8}],
 bases:['Raider end zone','Warden end zone'],
 place(p){
  if(p.x<-11.7)return p.z>3?'Home tunnel':'Home sideline'
  if(p.x>11.7)return p.z>3?'Visitor tunnel':'Visitor sideline'
  return p.z>7?'South field':p.z<-7?'North field':'Midfield'
 }
},box=>{
 box(0,-30,58,2,4.2,'wall');box(0,30,58,2,4.2,'wall')
 for(let s of [-1,1])box(s*28,0,2,58,4.2,'wall')
 for(let s of [-1,1])box(0,s*27.7,.5,.5,10,'upright',s<0?0:1)
 // Midfield: the halftime stage, its video wall and the speakers beside it.
 box(0,.3,11,7,.4,'deck')
 box(0,0,8.6,1.4,5,'screen',0)
 box(-6.8,-.2,1.7,1.7,3.8,'amp');box(6.8,.4,1.7,1.7,3.8,'amp')
 box(2.6,2.7,2,1.3,1.45,'case',0);box(-2.8,-2.1,2,1.3,1.45,'case',1)
 // The giant helmets each team runs out of.
 box(0,17.4,6.8,5.4,4.8,'helmet',0);box(0,-17.8,6.8,5.4,4.8,'helmet',1)
 // On the field.
 box(-7.4,11.6,2.4,5.2,2.6,'truck',1)
 box(7.6,9.4,1.15,6.4,1.15,'tarp')
 box(-7.6,4.6,3,1.4,1.45,'sled',0)
 box(8.4,-9.6,3,1.4,1.45,'sled',1)
 box(-6.6,-9.4,3.4,2.6,1.5,'heap')
 box(9.4,3.2,2.2,2.2,5,'tower')
 box(-9.6,-3.6,2.2,2.2,5,'tower')
 box(6.6,-13.8,2.4,1.5,2.2,'case',2)
 box(8.8,20.6,3,2.4,1.5,'heap')
 // Suites along both sidelines.
 box(-14.4,13.4,5,9.2,5.4,'suite',0);box(14.4,13,5,9,5,'suite',1)
 box(-14.4,-.8,5,6.4,5,'suite',2);box(14.4,-1.2,5,6.4,5.4,'suite',0)
 box(-14.2,-15.2,5,7,5.4,'suite',1);box(14.2,-15.4,5,7,5,'suite',2)
 // Broadcast studios and locker rooms at the back of each lane.
 box(-23,17.4,6.4,4.4,4.6,'suite',2);box(22.8,17.8,6.6,4.4,4.6,'suite',0)
 box(-23,3.8,8,4,4.4,'suite',1);box(23,3.4,8,4.2,4.4,'suite',2)
 box(-21.6,-20.8,7.4,4.2,4.8,'suite',0);box(21.6,-20.6,7.6,4.2,4.8,'suite',1)
 // Home sideline, site A.
 box(-25.1,-4.4,3,3,2.7,'tent',0)
 box(-21,-8.8,2.4,1.5,1.45,'case',0)
 box(-26.2,-11,1.2,4.6,1.35,'seats')
 box(-18.4,-13.6,1.7,1.7,2.2,'case',1)
 // Visitor sideline, site B.
 box(25.2,-5.6,2.4,5.6,2.7,'truck',0)
 box(20.6,-9.4,3,1.4,1.45,'sled',1)
 box(26.2,-12.4,1.2,4.6,1.35,'seats')
 box(18.6,-13.4,1.7,1.7,2.2,'case',2)
 // The two outer lanes.
 box(-18.8,10,2.4,1.5,1.45,'case',1)
 box(-25.2,10.8,3,2.4,1.5,'heap')
 box(18.8,9.2,2.4,1.5,1.45,'case',0)
 box(25.2,11,3,3,2.7,'tent',1)
})
// The maps that come with the game. Player maps join MAPS while the game runs, and are left out here.
export const mapIds=Object.keys(MAPS)
export const enlist=map=>MAPS[map.id]=map
export const delist=id=>{if(!mapIds.includes(id))delete MAPS[id]}
