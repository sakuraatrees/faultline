// Weapon stats and loadout rules, shared by server and browser. Values follow CS2.
// pen: share of damage kept against armor. fall: damage kept per 12.7 m. speed: run speed, 250 is a knife.
// team: 0 Raiders only, 1 Wardens only. kick: [recoil pattern, scale]. Sounds are in gunfire.mjs.
export const GUNS={}
function add(group,slot,type,list){
 for(const [id,name,price,damage,pen,fall,rpm,ammo,res,reload,speed,o={}] of list)
  GUNS[id]={id,name,group,slot,type,price,damage,pen,fall,delay:60/rpm,ammo,res,reload,speed,auto:group!=='pistol',spread:.004,run:.03,head:4,award:300,kick:['pistol',1],...o}
}
const T={team:0},C={team:1}
add('pistol',2,'Pistol',[
 ['glock','Glock-18',200,30,.47,.85,400,20,120,2.27,240,{...T,start:true,spread:.0055,run:.017}],
 ['usp','USP-S',200,35,.505,.91,352,12,24,2.17,240,{...C,start:true,spread:.003,run:.02,quiet:true}],
 ['p2000','P2000',200,35,.505,.91,352,13,52,2.2,240,{...C,start:true,spread:.0036,run:.02}],
 ['elite','Dual Berettas',300,38,.575,.79,500,30,120,3.77,240,{spread:.0075,run:.014,kick:['pistol',.8]}],
 ['p250','P250',300,38,.64,.85,400,13,26,2.2,240,{spread:.0055,run:.021,kick:['pistol',1.2]}],
 ['tec9','Tec-9',500,33,.906,.83,500,18,90,2.5,240,{...T,spread:.0075,run:.01,kick:['pistol',1.1]}],
 ['fiveseven','Five-SeveN',500,32,.912,.81,400,20,100,2.27,240,{...C,spread:.0045,run:.015,kick:['pistol',.9]}],
 ['cz75','CZ75-Auto',500,31,.777,.85,600,12,12,2.83,240,{spread:.0065,run:.021,auto:true,award:100,kick:['smg',1.1]}],
 ['deagle','Desert Eagle',700,53,.932,.81,267,7,35,2.2,230,{spread:.0028,run:.052,kick:['heavy',1]}],
 ['r8','R8 Revolver',600,86,.932,.94,120,8,8,2.27,220,{spread:.0024,run:.06,kick:['heavy',1.25]}]
])
add('mid',1,'Submachine gun',[
 ['mac10','MAC-10',1050,29,.575,.8,800,30,100,2.57,240,{...T,spread:.0115,run:.012,award:600,kick:['smg',.95]}],
 ['mp9','MP9',1250,26,.6,.87,857,30,120,2.13,240,{...C,spread:.0085,run:.011,award:600,kick:['smg',.85]}],
 ['mp7','MP7',1500,29,.625,.85,750,30,120,3.13,220,{spread:.0065,run:.017,award:600,kick:['smg',.75]}],
 ['mp5sd','MP5-SD',1500,27,.625,.85,750,30,120,2.97,235,{spread:.006,run:.015,award:600,quiet:true,kick:['smg',.65]}],
 ['ump45','UMP-45',1200,35,.65,.75,666,25,100,3.5,230,{spread:.0075,run:.02,award:600,kick:['smg',1]}],
 ['p90','P90',2350,26,.69,.84,857,50,100,3.37,230,{spread:.0085,run:.014,kick:['smg',.8]}],
 ['bizon','PP-Bizon',1400,27,.575,.8,750,64,120,2.43,240,{spread:.0095,run:.014,award:600,kick:['smg',.75]}]
])
add('mid',1,'Shotgun',[
 ['nova','Nova',1050,26,.5,.7,68,8,32,.54,220,{auto:false,pellets:9,cone:.036,shells:true,pump:true,award:900,kick:['heavy',.9],run:.012}],
 ['xm1014','XM1014',2000,20,.8,.7,171,7,32,.5,215,{pellets:6,cone:.036,shells:true,award:900,kick:['heavy',.7],run:.012}],
 ['sawedoff','Sawed-Off',1100,32,.75,.45,71,7,32,.54,210,{...T,auto:false,pellets:8,cone:.058,shells:true,pump:true,award:900,kick:['heavy',1],run:.01}],
 ['mag7','MAG-7',1300,30,.75,.45,71,5,32,2.47,225,{...C,auto:false,pellets:8,cone:.042,pump:true,award:900,kick:['heavy',1],run:.01}]
])
add('mid',1,'Machine gun',[
 ['m249','M249',5200,32,.8,.97,750,100,200,5.7,195,{spread:.0055,run:.055,kick:['lmg',1]}],
 ['negev','Negev',1700,35,.71,.97,800,150,300,5.7,150,{spread:.0085,run:.07,kick:['lmg',.85]}]
])
add('rifle',1,'Rifle',[
 ['galil','Galil AR',1800,30,.775,.98,666,35,90,3.03,215,{...T,spread:.0042,run:.044,kick:['m4',1.05]}],
 ['famas','FAMAS',2050,30,.7,.96,666,25,90,3.3,220,{...C,spread:.0038,run:.043,kick:['m4',.95]}],
 ['ak47','AK-47',2700,36,.775,.98,600,30,90,2.43,215,{...T,spread:.0022,run:.05,kick:['ak',1]}],
 ['m4a4','M4A4',2900,33,.7,.97,666,30,90,3.07,225,{...C,spread:.0024,run:.044,kick:['m4',1]}],
 ['m4a1s','M4A1-S',2900,38,.7,.94,600,20,80,3.07,225,{...C,spread:.0018,run:.042,quiet:true,kick:['m4',.8]}],
 ['sg553','SG 553',3000,30,1,.98,545,30,90,2.77,210,{...T,spread:.0025,run:.05,scope:'optic',kick:['ak',.95]}],
 ['aug','AUG',3300,28,.9,.98,600,30,90,3.77,220,{...C,spread:.0022,run:.045,scope:'optic',kick:['m4',.9]}]
])
add('rifle',1,'Sniper rifle',[
 ['ssg08','SSG 08',1700,88,.85,.98,48,10,90,3.7,230,{auto:false,spread:.0012,run:.05,scope:'sniper',bolt:true,kick:['sniper',.7]}],
 ['awp','AWP',4750,115,.975,.99,41,5,30,3.67,200,{auto:false,spread:.0008,run:.09,scope:'sniper',bolt:true,award:100,kick:['sniper',1.1]}],
 ['g3sg1','G3SG1',5000,80,.825,.98,240,20,90,4.67,215,{...T,spread:.0015,run:.08,scope:'sniper',kick:['sniper',.55]}],
 ['scar20','SCAR-20',5000,80,.825,.98,240,20,90,3.07,215,{...C,spread:.0015,run:.08,scope:'sniper',kick:['sniper',.55]}]
])
add('gear',3,'Melee',[['knife','Knife',0,40,.85,1,120,1,0,0,250,{melee:true,award:1500,run:0,spread:0}]])
add('gear',4,'Taser',[['zeus','Zeus x27',200,500,1,1,60,1,0,0,220,{auto:false,award:0,range:4.6,head:1,spread:.001,run:0}]])
// Grenades are held in slot 5. max is how many of a kind fit in your kit.
add('nade',5,'Grenade',[
 ['frag','HE Grenade',300,98,.57,1,60,1,0,0,245,{nade:true,max:1,run:0,spread:0}],
 ['flash','Flashbang',200,0,1,1,60,1,0,0,245,{nade:true,max:2,run:0,spread:0}],
 ['smoke','Smoke Grenade',300,0,1,1,60,1,0,0,245,{nade:true,max:1,run:0,spread:0}]
])
// Holding nothing. Its skins are the gloves you wear with every weapon.
add('hands',6,'Gloves',[['hands','Gloves',0,0,1,1,60,1,0,0,250,{empty:true,award:0,run:0,spread:0}]])
export const NADES=['frag','flash','smoke']
export const EXTRAS={
 armor:{name:'Kevlar Vest',type:'Body protection',price:650},
 helmet:{name:'Kevlar + Helmet',type:'Body and head',price:1000},
 zeus:{name:'Zeus x27',type:'One shot, close range',price:200},
 frag:{name:'HE Grenade',type:'Explosive',price:300},
 flash:{name:'Flashbang',type:'Blinds, carry two',price:200},
 smoke:{name:'Smoke Grenade',type:'12 second screen',price:300}
}
export const newGun=id=>({id,ammo:GUNS[id].ammo,res:GUNS[id].res})
// Fraction of normal running speed. Zooming only slows weapons that can zoom.
export const pace=id=>(GUNS[id]?.speed||250)/250
export const canZoom=id=>GUNS[id]?.slot<3
// Each side carries a starting pistol, four more pistols, five mid-tier weapons and five rifles.
export const GROUPS={pistol:'Pistols',mid:'Mid-tier',rifle:'Rifles'}
export const DEFAULTS=[
 {pistol:['glock','elite','p250','tec9','deagle'],mid:['mac10','mp7','ump45','p90','xm1014'],rifle:['galil','ak47','ssg08','sg553','awp']},
 {pistol:['usp','elite','p250','fiveseven','deagle'],mid:['mp9','mp7','ump45','p90','xm1014'],rifle:['famas','m4a4','ssg08','aug','awp']}
]
export const allowed=(id,team,group)=>Object.hasOwn(GUNS,id)&&GUNS[id].group===group&&(GUNS[id].team??team)===team
export function validSlots(team,group,slots){
 return (team===0||team===1)&&Object.hasOwn(GROUPS,group)&&Array.isArray(slots)&&slots.length===5&&new Set(slots).size===5&&
  slots.every((id,i)=>typeof id==='string'&&allowed(id,team,group)&&(group!=='pistol'||!!GUNS[id].start===(i===0)))
}
export const inLoadout=(set,id)=>!!set&&Object.keys(GROUPS).some(g=>set[g].includes(id))
