// Skins, rarities and cases, shared by server and browser. The server rolls every case.
export const TIERS=[
 {name:'Standard',color:'#8fb0c9'},
 {name:'Rare',color:'#4c84ff'},
 {name:'Epic',color:'#a259ff'},
 {name:'Legendary',color:'#ff4664'},
 {name:'Exotic',color:'#ffc53a'}
]
// odds are percentages per tier and must total 100. The free case never runs out.
export const CASES={
 field:{name:'Field Case',color:'#8d9aa5',free:true,how:'Free. Open as many as you like.',odds:[84,13,2.6,.35,.05]},
 relay:{name:'Relay Case',color:'#ffa52e',how:'One for every round you play.',odds:[54,30,12,3.3,.7]},
 monarch:{name:'Monarch Case',color:'#37e08a',how:'One for finishing a match, two if you win it.',odds:[0,54,32,11,3]},
 holiday:{name:'Holiday Case',color:'#e0453a',bow:'#f3dfb0',own:true,how:'One for every round you win on Winterfest. Its skins drop nowhere else.',odds:[30,40,22,6.5,1.5]}
}
export const SKINS={}
// metal and glow set the finish, model picks a knife shape, gift skins belong to everyone and never drop.
// plain ones keep the factory look, for knives that only change shape.
function add(gun,...list){
 for(const [name,tier,art,colors,o={}] of list){
  const id=gun+'-'+name.toLowerCase().replace(/[^a-z0-9]+/g,'-')
  SKINS[id]={id,gun,name,tier,art,colors,...o}
 }
}
const M={metal:1},pal={
 ember:['#160a10','#c8201a','#ff7a1c','#ffd76a'],neon:['#141128','#ff2f92','#21e6ff','#ffe14a'],void:['#080618','#6b2ff7','#f72f8e','#8ee6ff'],ice:['#dff0f7','#7fb8d8','#2f6f9c','#ffffff'],
 gold:['#15161b','#f0c254','#8a6420','#fff0b8'],jade:['#06261f','#17a57a','#7cf0c0','#e6fff4'],prism:['#ff3d7f','#ffb03a','#4dffb0','#3aa8ff','#b04dff'],dusk:['#2a0f45','#ff5f8f','#ffb04a','#37e0ff'],
 desert:['#b79a6d','#8a6c45','#5b4932','#d6c091'],forest:['#5d6b42','#3d4a2e','#87905c','#2b3322'],urban:['#7d8890','#57626b','#a5aeb4','#3c454d']
}
add('m4a4',['Temukau',3,'temukau',['#e9ebee','#2fb4e6','#e8309a','#8d53bb'],{gift:true,size:2048}],['Overwatch',2,'sci',['#eceff0','#ff7a1f','#17191d','#9aa4aa'],{decal:'OW-04'}],['Urban Grid',0,'digital',pal.urban],['Night Dragon',4,'dragon',['#0b0e1c','#7b3cff','#35e0ff','#e6d4ff'],{metal:1,glow:.3}])
add('ak47',['Dune Runner',0,'camo',pal.desert],['Redline Circuit',1,'circuit',['#17181c','#e5342b','#2a2c33']],['Blue Steel',2,'forge',['#2c62b8','#8a55c9','#d9b04c','#8fd0ff'],M],['Dragonfire',3,'dragon',['#1d0b0c','#d02216','#ff9a2a','#ffe7a0'],{glow:.3}],['Sunset Drive',3,'vapor',pal.dusk,{glow:.35}],['Iron Monarch',4,'filigree',['#0a3325','#dcb44f','#0f4a35'],{metal:1,glow:.12}])
add('m4a1s',['Whiteout',0,'camo',['#e2e6e6','#b4bec1','#8b979c','#f7f9f9']],['Hyperline',2,'sci',['#12141a','#27d3ff','#eef4f6','#ff3d7f'],{glow:.25,decal:'S-16'}],['Sakura',3,'sakura',['#1b2438','#ff9fc4','#ffe3ee','#6f8fc9']])
add('awp',['Snowline',0,'camo',pal.ice],['Voltage',2,'lightning',['#0d1230','#49c8ff','#e9fbff','#6a3dff'],{glow:.4}],['Great Wave',3,'koi',['#10335f','#ff6a2b','#fff4e2','#58b1dc']],['Dragon Emperor',4,'dragon',['#3a4a30','#d9a62e','#c03a1c','#fff0b0'],{metal:1}])
add('deagle',['Nickel Line',0,'topo',['#a9adb0','#4d545a']],['Copperhead',1,'scales',['#9a4f28','#e8a262','#4a2110'],M],['Crown of Embers',3,'flames',pal.ember,{glow:.35}],['Gilded Law',4,'filigree',['#e0b03f','#4a2f0c','#c9942a'],M])
add('glock',['Bluework',0,'topo',['#22405c','#8fc0e6']],['Toxic Spill',1,'splatter',['#22272a','#a6ff2e','#5fbf18','#e8ffb0']],['Neon Koi',3,'koi',['#0c1030','#ff3f8e','#ffffff','#25d6ff'],{glow:.25}],['Sunset Fade',3,'fade',['#ffd44d','#ff7a3d','#e02f6b','#5a2bb0'],M])
add('usp',['Night Carbon',0,'carbon',['#1c1f26','#4b5262','#ff4a3a']],['Cyanotype',1,'circuit',['#0f3468','#a5dcff','#174a8d']],['Ghost Protocol',2,'sci',['#f0f1ee','#21262c','#5ae0c0','#ff5a3a'],{decal:'GP-7'}],['Starforge',4,'galaxy',pal.void,{glow:.4}])
add('p2000',['Granite',0,'marble',['#73797c','#c9cfd1','#4e5457']],['Ivory Vein',2,'marble',['#efeae0','#c79a3f','#c9c2b4'],M])
add('elite',['Twin Tigers',1,'tiger',['#d8761f','#16120f','#ffb867']],['Duelist',3,'filigree',['#6a0f1c','#f0cd84','#8d1a2a'],M])
add('p250',['Mint Hex',1,'hex',['#17332f','#6ff0c5','#e8fff7']],['Ink Skull',2,'skulls',['#15161a','#e9e4d6','#ff4c3d']])
add('tec9',['Hazard Tape',0,'stripes',['#e8b41f','#1c1e21']],['Acid Rain',2,'glitch',['#0e1512','#7dff3a','#e8ff3a','#1f8a5a'],{glow:.2}])
add('fiveseven',['Monsoon',1,'waves',['#0f3d5c','#3f9dcc','#d5f3fb']],['Arcade Hero',3,'pixel',['#1d1742','#ff4fa0','#39e6d0','#ffe04a'],{glow:.2}])
add('cz75',['Rustbucket',0,'splatter',['#6d6f70','#a4552a','#7c3b1c','#c98a4e']],['Emerald Facet',2,'crystal',['#053a2b','#12b57f','#8effd2'],M])
add('r8',['Old West',0,'damascus',['#7a7468','#c9bfa8','#4b463c'],M],['Phantom Fade',3,'fade',['#1a1236','#7a2ff0','#ff4a9a','#ffd9a0'],{metal:1,glow:.12}])
add('mac10',['Mossback',0,'camo',pal.forest],['Neon Riot',2,'splatter',pal.neon,{glow:.2}],['Vapor Trail',3,'vapor',['#1b0f46','#ff4fb4','#ffc04f','#3ef0ff'],{glow:.35}])
add('mp9',['Cold Front',1,'crystal',['#dcecf4','#7fb0d2','#ffffff']],['Bubble Pop',2,'pop',['#ffcf33','#ff4f7a','#22b8e6','#ffffff']])
add('mp7',['Ember',1,'flames',['#24262b','#e8501c','#ffa234','#ffe6a0']],['Plasma Core',3,'lightning',['#1c0a2c','#ff4ae0','#ffe3fb','#ff8a3a'],{glow:.4}])
add('mp5sd',['Lab Rat',0,'stripes',['#dfe3e2','#4a9c8c']],['Deep Sea',2,'koi',['#052a38','#ffb03a','#f7fbff','#1fa7b8']])
add('ump45',['Timber',0,'tiger',['#8a5a34','#4c2f1b','#b5814f']],['Skull Island',2,'skulls',['#0e3d46','#f2ead2','#ff7a3a']])
add('p90',['Arctic Hex',1,'hex',['#cdd9de','#4d7f9c','#ffffff']],['Event Horizon',3,'galaxy',['#050312','#ff7a2e','#ffcf6a','#fff3d8'],{glow:.4}],['Prism',4,'crystal',pal.prism,{metal:1,glow:.2}])
add('bizon',['Olive Drab',0,'digital',pal.forest],['Circuit Breaker',2,'circuit',['#0a2a1c','#5cff9d','#0f4a2f'],{glow:.2}])
add('nova',['Rust Belt',0,'splatter',['#7b7f80','#9a4a22','#5c2c14','#c77f43']],['Hot Rod',2,'flames',['#0f1012','#e03a18','#ffb12e','#fff0a8'],M])
add('xm1014',['Blaze Orange',0,'camo',['#e8691f','#1d1f20','#b84a12','#ffa257']],['Jade Serpent',3,'dragon',['#06231d','#1fbf8a','#d9b24a','#eafff5'],M])
add('sawedoff',['Copper Wire',1,'damascus',['#8a4a24','#e8a56a','#4a2412'],M],['Bone Yard',2,'skulls',['#2b1d2e','#f0e6cf','#a259ff']])
add('mag7',['Sector 7',1,'sci',['#c8cdca','#d8402f','#23282c','#f2f2ec'],{decal:'07'}],['Popstar',2,'pop',['#7d4bff','#ffd23e','#ff5f9e','#ffffff']])
add('m249',['Jungle Line',0,'tiger',['#59663d','#232a18','#8a9560']],['Warpaint',2,'splatter',['#1c2a35','#ff5f2e','#ffc23a','#f5f3ea']])
add('negev',['Drywall',0,'digital',pal.desert],['Loudmouth',2,'pop',['#ff5a36','#23c4d8','#ffe14a','#ffffff']])
add('galil',['Sandstorm',0,'waves',['#b9925d','#8c683c','#e2c691']],['Orange Crush',2,'glitch',['#1a1b1f','#ff7a1f','#ffd08a','#8a3a10']],['Aurora',3,'galaxy',['#03181c','#1fffa3','#8a4dff','#c8fff0'],{glow:.4}])
add('famas',['Blueprint',1,'topo',['#103a74','#a8dcff']],['Pulse',3,'sci',['#1a1026','#ff3fa4','#f5effa','#45e0ff'],{glow:.25,decal:'PLS'}])
add('sg553',['Gray Grid',0,'hex',['#4d565c','#98a4aa','#c9d0d3']],['Tiger Moth',2,'tiger',['#e0a72c','#1b1410','#fff0b8'],M])
add('aug',['Marshland',0,'camo',pal.forest],['Storm Front',2,'lightning',['#1d2a38','#ffd84a','#fff7d0','#5f86a8'],{glow:.3}],['Akari',3,'sakura',['#3b0f1c','#ffb7c8','#fff0f3','#e0b04a']])
add('ssg08',['Graph Paper',0,'topo',['#101c26','#46ffc1']],['Violet Facet',1,'crystal',['#2b1748','#8c4bff','#e0c8ff']],['Ion Storm',3,'lightning',['#120a2c','#c86bff','#ffffff','#3a8dff'],{glow:.4}])
add('g3sg1',['Pinstripe',0,'stripes',['#2d3844','#9fb4c4']],['Contour',1,'damascus',['#4a5a63','#c4d4da','#1f2a30'],M])
add('scar20',['Dust Devil',0,'digital',pal.desert],['Cardinal',2,'sci',['#b5202a','#f2efe8','#1a1a1e','#ffb52e'],{decal:'20'}])
add('knife',['Karambit Astral',3,'galaxy',['#0b0628','#7a3cff','#ff4fa8','#c9f4ff'],{metal:1,glow:.38,model:'karambit',gift:true}],['Karambit',0,'plain',['#23262a'],{model:'karambit',gift:true,plain:true}],['Butterfly Knife',0,'plain',['#7f8488'],{model:'butterfly',gift:true,plain:true}],
 ['Forest Edge',2,'camo',pal.forest],['Bayonet Damascus',3,'damascus',['#6f777c','#dfe7ea','#2d3438'],{metal:1,model:'bayonet'}],
 ['Karambit Fade',4,'fade',['#ffd44d','#ff7a3d','#e02f6b','#5a2bb0'],{metal:1,model:'karambit'}],['Butterfly Nebula',4,'doppler',['#120a3a','#5a2bff','#ff2f9e','#29c8ff'],{metal:1,glow:.2,model:'butterfly'}],
 ['Bayonet Tiger Tooth',4,'tiger',['#f5b63a','#8a4d0c','#ffe08a'],{metal:1,model:'bayonet'}],['Karambit Emerald',4,'doppler',['#02261a','#0fbf7a','#8effc8','#0a7a5a'],{metal:1,glow:.2,model:'karambit'}],['Butterfly Case Forged',4,'forge',['#2c62b8','#8a55c9','#e0b54f','#8fd0ff'],{metal:1,model:'butterfly'}])
add('zeus',['Live Wire',2,'lightning',['#141414','#ffd21f','#fff6c0','#ff7a1f'],{glow:.35}])
// Gloves. They show on your hands whatever you carry.
add('hands',['Astral Gloves',3,'galaxy',['#0b0628','#7a3cff','#ff4fa8','#c9f4ff'],{glow:.3,gift:true}],
 ['Desert Issue',0,'camo',pal.desert],['Carbon Weave',0,'carbon',['#23262c','#565e6b','#3b414b']],['Woodland',0,'digital',pal.forest],
 ['Cobalt Hex',1,'hex',['#13233f','#4f8dff','#dbe7ff']],['Hazard Grip',1,'stripes',['#e8b41f','#1c1e21']],
 ['Bengal',2,'tiger',['#e0801f','#17110d','#ffc070']],['Viper Scale',2,'scales',['#1f7a4d','#8ff0b4','#0b3422']],
 ['Koi Pond',3,'koi',['#0d2b4c','#ff5a2b','#fff4e2','#3f9ac9']],['Cherry Storm',3,'sakura',['#2a1030','#ff9fc4','#ffe3ee','#a56fc9']],
 ['Crown Filigree',4,'filigree',['#14161d','#f0c254','#3a2a10'],{glow:.12}],['Nebula Drift',4,'doppler',['#120a3a','#5a2bff','#ff2f9e','#29c8ff'],{glow:.3}])
// Christmas skins, which only come from the Holiday Case.
const before=new Set(Object.keys(SKINS))
add('galil',['Snowdrift',0,'camo',pal.ice])
add('mp9',['Frosted Pine',0,'camo',['#21402f','#dfe9ef','#35614a','#f6fafc']])
add('p2000',['Hot Cocoa',0,'marble',['#5a3524','#ecd9c0','#3a2016']])
add('glock',['Candy Cane',1,'candy',['#f3efe8','#c8242c','#2f8a52']])
add('mac10',['Gift Wrap',1,'wrap',['#a81f28','#f0cf7a','#f6ead2']])
add('ssg08',['First Snow',1,'frost',['#5d8fc0','#cfe4f4','#ffffff']])
add('nova',['Gingerbread',1,'ginger',['#a8662f','#fbf4e8','#d8343c','#3f9a5c','#f2b93c']])
add('m4a1s',['Ugly Sweater',2,'knit',['#1f5b3c','#f4efe4','#c9303a']])
add('usp',['Silent Night',2,'frost',['#0c1838','#2c4f92','#dcecff'],{glow:.18}])
add('p90',['Fairy Lights',2,'fairy',['#10241b','#ff4a3a','#ffce4a','#4fe08a','#58b0ff'],{glow:.4}])
add('ak47',['Gingerbread House',3,'ginger',['#8f5226','#fffaf0','#e0343f','#37a866','#ffc545']])
add('awp',['Candy Cane Lane',3,'candy',['#f7f4ee','#d01f2c','#1f8f55'],M])
add('deagle',['Silver Bells',3,'frost',['#8a97a6','#e9f1f8','#ffffff'],M])
add('m4a4',['Northern Lights',4,'aurora',['#071226','#2dff9c','#7a4dff','#35d6ff'],{glow:.4}])
add('knife',['Butterfly Winterfrost',4,'frost',['#3f7fc4','#d9f0ff','#ffffff'],{metal:1,glow:.12,model:'butterfly'}],['Karambit Candy Cane',4,'candy',['#fbf8f2','#d8202e','#2a9a5c'],{metal:1,model:'karambit'}])
add('hands',['Fair Isle',2,'knit',['#23395c','#f2eee2','#c9303a']],["Santa's Mittens",3,'knit',['#b3202a','#fdfaf4','#f0cf7a']])
for(const s of Object.values(SKINS))if(!before.has(s.id))s.box='holiday'
const tiers=Object.fromEntries(Object.entries(CASES).map(([id,c])=>[id,TIERS.map((t,i)=>Object.values(SKINS).filter(s=>s.tier===i&&!s.gift&&(c.own?s.box===id:!s.box)))]))
export function roll(box,rng=Math.random){
 let left=rng()*100,tier=0
 const {odds}=CASES[box]
 while(tier<4&&left>=odds[tier])left-=odds[tier++]
 const list=tiers[box][tier];return list[Math.floor(rng()*list.length)].id
}
// Bots carry a random mix so skins show up in every match.
export function randomKit(){
 const kit={}
 for(const s of Object.values(SKINS).sort(()=>Math.random()-.5))if(Math.random()<.3)kit[s.gun]=s.id
 return kit
}
// Paints both sides of a weapon on a square sheet: the left side on top, the right side below.
// sheet gives the weapon's size in cm, so art can be placed on real parts. Muzzle is at the left edge.
export function skinArt(c,W,H,skin,sheet){
 for(const right of [false,true]){
  c.save();c.translate(0,right?H/2:0);c.beginPath();c.rect(0,0,W,H/2);c.clip()
  side(c,W,H/2,skin,sheet,right);c.restore()
 }
}
function side(c,w,h,skin,{front,span,top},right){
 let seed=7
 for(const ch of skin.id)seed=(seed*31+ch.charCodeAt(0))>>>0
 const rnd=(a=1,b=0)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return b+(a-b)*(seed/4294967296)}
 const [base,...ink]=skin.colors,k=w/span,u=w/512*Math.sqrt(64/Math.max(span,18)),any=()=>ink[Math.floor(rnd(ink.length))],TAU=Math.PI*2
 const X=n=>(front-n)*k,Y=n=>(top-n)*k
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(.1,r),0,TAU);c.fill()}
 const poly=(pts,col)=>{c.fillStyle=col;c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill()}
 const lin=(x0,y0,x1,y1,...cols)=>{const g=c.createLinearGradient(x0,y0,x1,y1);cols.forEach((q,i)=>g.addColorStop(cols.length>1?i/(cols.length-1):0,q));return g}
 const path=(d,fill,stroke,lw)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(stroke){c.strokeStyle=stroke;c.lineWidth=lw;c.stroke(p)}}
 const glowSpot=(x,y,r,col,alpha)=>{const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00');c.globalAlpha=alpha;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1}
 const clouds=(cols,n,a=.35,big=1)=>{for(let i=0;i<n;i++)glowSpot(rnd(w),rnd(h),rnd(120,35)*u*big,cols[i%cols.length],a)}
 // Writing reads correctly on both sides of the weapon.
 const text=(str,x,y,size,col,o={})=>{
  c.save();c.translate(x,y);if(right)c.scale(-1,1);if(o.tilt)c.rotate(o.tilt);c.textAlign=o.align||'center';c.textBaseline='middle';c.lineJoin='round'
  c.font=(o.weight||900)+' '+size+'px '+(o.font||"'Yu Gothic UI','Meiryo','Hiragino Sans',Impact,sans-serif")
  if(o.edge){c.strokeStyle=o.edge;c.lineWidth=size*(o.lw||.22);c.strokeText(str,0,0)}
  c.fillStyle=col;c.fillText(str,0,0);c.restore()
 }
 const blob=(x,y,r,col)=>{
  c.fillStyle=col;c.beginPath()
  const n=10,pts=Array.from({length:n},(_,i)=>{const a=i/n*TAU,q=r*rnd(1.3,.5);return [x+Math.cos(a)*q*1.6,y+Math.sin(a)*q]})
  for(let i=0;i<=n;i++){const a=pts[i%n],b=pts[(i+1)%n],m=[(a[0]+b[0])/2,(a[1]+b[1])/2];if(i)c.quadraticCurveTo(...a,...m);else c.moveTo(...m)}
  c.fill()
 }
 const halftone=(x0,y0,x1,y1,step,col,fade)=>{for(let j=0,y=y0;y<y1;y+=step*.5,j++)for(let x=x0+(j%2)*step/2;x<x1;x+=step)dot(x,y,step*.24*fade((x-x0)/(x1-x0),(y-y0)/(y1-y0)),col)}
 const bolt=(x,y,a,len,wide,col,depth=0)=>{
  const pts=[[x,y]];for(let d=0;d<len;){const s=rnd(22,8)*u;d+=s;const b=a+rnd(.8,-.8);x+=Math.cos(b)*s;y+=Math.sin(b)*s;pts.push([x,y]);if(depth<2&&rnd()<.24)bolt(x,y,a+rnd(1,-1),len*.4,wide*.55,col,depth+1)}
  for(const [q,m,al] of [[col,5,.2],[col,2.4,.6],[ink[1],1,1]]){c.globalAlpha=al;c.strokeStyle=q;c.lineWidth=wide*m;c.beginPath();pts.forEach(p=>c.lineTo(...p));c.stroke()}
  c.globalAlpha=1
 }
 const petal=(x,y,r,a,col)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);path('M0 0C-.62 -.35 -.55 -1 -.14 -1.02L0 -.86L.14 -1.02C.55 -1 .62 -.35 0 0Z',col);c.restore()}
 const skull=(x,y,r,a,col,hole)=>{
  c.save();c.translate(x,y);c.rotate(a);c.scale(r,r)
  path('M-1 -.2C-1 -1.1 -.5 -1.35 0 -1.35C.5 -1.35 1 -1.1 1 -.2C1 .2 .85 .4 .62 .52L.58 1L-.58 1L-.62 .52C-.85 .4 -1 .2 -1 -.2Z',col,hole,.09)
  path('M-.72 -.1C-.72 -.45 -.2 -.5 -.15 -.1C-.15 .25 -.66 .3 -.72 -.1ZM.72 -.1C.72 -.45 .2 -.5 .15 -.1C.15 .25 .66 .3 .72 -.1ZM0 .14L.14 .46L-.14 .46Z',hole)
  path('M-.32 .62V1M-.1 .62V1M.1 .62V1M.32 .62V1',null,hole,.07);path('M-.6 -1C-.3 -1.2 0 -1.2 .1 -1.18',null,'#ffffff88',.09);c.restore()
 }
 c.lineCap=c.lineJoin='round';c.fillStyle=base;c.fillRect(0,0,w,h)
 const art={
  camo(){
   for(let i=0;i<130;i++){const x=rnd(w),y=rnd(h),r=rnd(26,9)*u,q=ink[i%ink.length];c.globalAlpha=.35;blob(x+2*u,y+2.6*u,r,'#000');c.globalAlpha=1;blob(x,y,r,q)}
   c.globalAlpha=.1;halftone(0,0,w,h,5*u,'#000',()=>1);c.globalAlpha=1
  },
  digital(){
   const s=5.5*u
   for(let i=0;i<330;i++){let x=Math.floor(rnd(w/s)),y=Math.floor(rnd(h/s));const q=any();for(let j=0;j<20;j++){c.fillStyle=q;c.fillRect(x*s,y*s,s*(1+Math.floor(rnd(3))),s);x+=Math.floor(rnd(4))-1;y+=Math.floor(rnd(3))-1}}
   c.fillStyle='#ffffff14';for(let y=0;y<h;y+=s)c.fillRect(0,y,w,s*.16);for(let x=0;x<w;x+=s)c.fillRect(x,0,s*.16,h)
  },
  stripes(){
   const s=34*u;for(let x=-h;x<w+h;x+=s*2)poly([x,h,x+h,0,x+h+s,0,x+s,h],lin(x,h,x+s,h,ink[0],ink[0]))
   c.globalAlpha=.5;c.strokeStyle='#ffffff66';c.lineWidth=1.4*u;for(let x=-h;x<w+h;x+=s*2){c.beginPath();c.moveTo(x-3*u,h);c.lineTo(x+h-3*u,0);c.stroke()}
   c.globalAlpha=1;for(let i=0;i<6;i++)text('CAUTION',rnd(w),rnd(h),9*u,'#ffffffb0',{font:'Impact,sans-serif'})
  },
  circuit(){
   clouds([ink[1]],26,.8);const s=9*u;c.strokeStyle=ink[0]
   for(let i=0;i<150;i++){
    let x=Math.floor(rnd(w/s))*s,y=Math.floor(rnd(h/s))*s,a=Math.floor(rnd(4))*2;const pts=[[x,y]],n=i%5?1.5:3
    for(let j=0;j<4;j++){const m=Math.floor(rnd(6,1));a+=Math.floor(rnd(3))-1;x+=Math.round(Math.cos(a*Math.PI/4))*s*m;y+=Math.round(Math.sin(a*Math.PI/4))*s*m;pts.push([x,y])}
    for(const [al,m] of [[.18,4.5],[1,1]]){c.globalAlpha=al*(i%3?1:.55);c.lineWidth=n*u*m*.7;c.beginPath();pts.forEach(p=>c.lineTo(...p));c.stroke()}
    dot(...pts[0],3.4*u,ink[0]);dot(...pts[0],1.6*u,base);c.globalAlpha=1
   }
   for(let i=0;i<9;i++){const x=rnd(w),y=rnd(h),q=rnd(24,14)*u;c.fillStyle='#0a0c10';c.fillRect(x,y,q*1.5,q);c.strokeStyle=ink[0];c.lineWidth=1.4*u;c.strokeRect(x,y,q*1.5,q);for(let j=0;j<6;j++){c.fillStyle=ink[0];c.fillRect(x+q*(.1+j*.24),y-3*u,q*.1,3*u);c.fillRect(x+q*(.1+j*.24),y+q,q*.1,3*u)}}
  },
  tiger(){
   c.fillStyle=lin(0,0,0,h,base,ink[1]||base,base);c.fillRect(0,0,w,h)
   for(let i=0;i<120;i++){
    const x=i/120*w*1.08-20*u,up=i%2,y0=up?0:h,d=up?1:-1,len=h*rnd(.8,.35),t=rnd(8,3)*u,b=rnd(34,-34)*u
    c.fillStyle=ink[0];c.beginPath();c.moveTo(x-t,y0);c.bezierCurveTo(x+b,y0+d*len*.3,x-b*.4,y0+d*len*.6,x+b*.6+16*u,y0+d*len);c.bezierCurveTo(x-b*.4+t*2.6,y0+d*len*.6,x+b+t*2.6,y0+d*len*.3,x+t,y0);c.fill()
   }
  },
  splatter(){
   clouds(ink,16,.3)
   for(let i=0;i<70;i++){
    const x=rnd(w),y=rnd(h),r=rnd(22,5)*u,q=any();blob(x,y,r,q)
    for(let j=0;j<15;j++){const a=rnd(TAU),d=r*rnd(3.4,1.1),z=r*rnd(.24,.03);dot(x+Math.cos(a)*d,y+Math.sin(a)*d,z,q);c.strokeStyle=q;c.lineWidth=z*.8;if(j%4===0){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d);c.stroke()}}
    const l=r*rnd(3.4,1);c.fillStyle=q;c.fillRect(x,y,2.6*u,l);dot(x+1.3*u,y+l,2.3*u,q);c.globalAlpha=.5;blob(x-r*.3,y-r*.35,r*.2,'#fff');c.globalAlpha=1
   }
  },
  hex(){
   clouds(ink,18,.4);const r=11*u
   for(let j=0;j*r*1.5<h+r;j++)for(let i=0;i*r*1.732<w+r;i++){
    const x=(i+(j%2)/2)*r*1.732,y=j*r*1.5,q=rnd(),pts=[];for(let n=0;n<6;n++)pts.push(x+r*.9*Math.sin(n*Math.PI/3),y+r*.9*Math.cos(n*Math.PI/3))
    if(q<.42){c.globalAlpha=rnd(.95,.2);poly(pts,any());c.globalAlpha=.3;poly([...pts.slice(4,10),x,y],'#fff');c.globalAlpha=1}
    c.strokeStyle=ink[0];c.lineWidth=(q>.8?2:.8)*u;c.beginPath();for(let n=0;n<12;n+=2)c.lineTo(pts[n],pts[n+1]);c.closePath();c.stroke()
   }
  },
  marble(){
   clouds([ink[1],base,ink[1]],40,.5,1.2)
   for(let i=0;i<90;i++){
    let x=rnd(w),y=rnd(h),a=rnd(TAU);const m=i%5?.7:2.2;c.strokeStyle=ink[0]
    for(let j=0;j<26;j++){c.globalAlpha=rnd(.95,.3);c.lineWidth=rnd(1.8,.3)*u*m;c.beginPath();c.moveTo(x,y);a+=rnd(.8,-.8);x+=Math.cos(a)*9*u;y+=Math.sin(a)*9*u;c.lineTo(x,y);c.stroke()}
   }
   c.globalAlpha=1
  },
  flames(){
   clouds([ink[0]],14,.35)
   for(let n=0;n<ink.length;n++){
    const m=1-n*.27
    for(let i=0;i<34;i++){
     const x=w*(i+rnd())/34,low=i%2,y=low?h*1.02:-h*.02,d=low?-1:1,len=h*rnd(.72,.36)*m,t=22*u*m,b=-rnd(44,14)*u
     c.fillStyle=lin(x,y,x,y+d*len,ink[n],ink[n],n?ink[n]:ink[0]+'bb');c.beginPath();c.moveTo(x-t,y);c.bezierCurveTo(x-t*1.5,y+d*len*.45,x+b*.2,y+d*len*.5,x+b,y+d*len);c.bezierCurveTo(x+b*.1+t*.4,y+d*len*.74,x+t*.1,y+d*len*.6,x+t*.5,y+d*len*.42);c.bezierCurveTo(x+t*.9,y+d*len*.55,x+t*.8,y+d*len*.7,x+t*.55,y+d*len*.84);c.bezierCurveTo(x+t*1.9,y+d*len*.6,x+t*1.7,y+d*len*.25,x+t,y);c.fill()
    }
   }
   for(let i=0;i<170;i++)dot(rnd(w),rnd(h),rnd(2,.4)*u,any())
  },
  galaxy(){
   for(let i=0;i<60;i++){const x=rnd(w),y=h*.42+Math.sin(x/w*5)*h*.16+rnd(70,-70)*u;glowSpot(x,y,rnd(80,20)*u,ink[i%2],.42)}
   for(let i=0;i<700;i++){c.globalAlpha=rnd(1,.2);dot(rnd(w),rnd(h),rnd()**6*2.4*u+.35*u,i%4?'#fff':ink[2])}
   c.globalAlpha=1;for(let i=0;i<16;i++){const x=rnd(w),y=rnd(h),r=rnd(11,5)*u;glowSpot(x,y,r*1.6,ink[2],.7);poly([x-r,y,x,y-r*.1,x+r,y,x,y+r*.1],'#fff');poly([x,y-r,x+r*.1,y,x,y+r,x-r*.1,y],'#fff')}
   const x=X(front-span*.42),y=h*.4;for(let i=0;i<220;i++){const a=i*.11,r=i*.32*u;c.globalAlpha=1-i/240;dot(x+Math.cos(a)*r*1.5,y+Math.sin(a)*r*.65,1.6*u,i%3?ink[1]:'#fff')}
   c.globalAlpha=1;glowSpot(x,y,22*u,'#ffffff',.9)
  },
  fade(){
   c.fillStyle=skin.gun==='knife'?lin(0,h*.04,0,h*.8,...skin.colors):lin(w*.05,h*.1,w*.95,h*.8,...skin.colors);c.fillRect(0,0,w,h)
   c.globalAlpha=.1;for(let i=0;i<700;i++){c.fillStyle=i%2?'#fff':'#000';c.fillRect(rnd(w),rnd(h),rnd(90,12)*u,.7*u)}
   c.globalAlpha=.32;for(let i=0;i<9;i++){const x=rnd(w);poly([x,0,x+rnd(34,8)*u,0,x-h*.45,h,x-h*.5,h],'#fff')}
   c.globalAlpha=1
  },
  doppler(){
   for(let i=0;i<46;i++)glowSpot(rnd(w),rnd(h),rnd(95,30)*u,ink[i%ink.length],.6)
   for(let i=0;i<46;i++){let x=rnd(w),y=rnd(h),a=rnd(TAU);c.strokeStyle=i%3?base:ink[i%ink.length];c.globalAlpha=.42;c.lineWidth=rnd(9,2)*u;c.beginPath();c.moveTo(x,y);for(let j=0;j<14;j++){a+=rnd(.9,-.9);x+=Math.cos(a)*9*u;y+=Math.sin(a)*9*u;c.lineTo(x,y)}c.stroke()}
   c.globalAlpha=1;for(let i=0;i<160;i++)dot(rnd(w),rnd(h),rnd(1,.2)*u,'#ffffffcc')
  },
  topo(){
   const f=(x,y)=>Math.sin(x*.021+1.3*Math.sin(y*.017))+Math.cos(y*.033+Math.sin(x*.013)*1.7)+.4*Math.sin((x+y)*.05),q=2.2*u
   for(let y=0;y<h;y+=q/2)for(let x=0;x<w;x+=q/2){const v=f(x/u,y/u)*3.2,e=Math.abs(v-Math.round(v)),b=Math.round(v)%4===0;if(e<(b?.17:.08)){c.globalAlpha=b?1:.65;c.fillStyle=ink[0];c.fillRect(x,y,q/2+.5,q/2+.5)}}
   c.globalAlpha=1;for(let i=0;i<14;i++)text(String(Math.floor(rnd(90,10))*10),rnd(w),rnd(h),6*u,ink[0],{font:'monospace',edge:base,lw:.6})
  },
  carbon(){
   const s=5*u;for(let y=0;y*s<h;y++)for(let x=0;x*s<w;x++){const d=(x+y)%4<2;c.fillStyle=d?lin(x*s,y*s,x*s,y*s+s,ink[0],base):lin(x*s,y*s,x*s+s,y*s,base,ink[0]);c.fillRect(x*s,y*s,s,s)}
   if(ink[1])for(const o of [0,9])poly([X(front-span*.55)+o*u,0,X(front-span*.55)+(o+5)*u,0,X(front-span*.55)+(o+5)*u-h*.4,h,X(front-span*.55)+o*u-h*.4,h],ink[1])
  },
  scales(){
   const r=10*u
   for(let j=Math.ceil(h/r/.6)+1;j>=0;j--)for(let i=0;i*r*1.7<w+r;i++){
    const x=(i+(j%2)/2)*r*1.7,y=j*r*.6,g=c.createRadialGradient(x-r*.2,y+r*.2,0,x,y,r);g.addColorStop(0,rnd()<.12?'#fff':ink[0]);g.addColorStop(.6,base);g.addColorStop(1,ink[1])
    c.fillStyle=g;c.beginPath();c.moveTo(x-r,y-r*.4);c.quadraticCurveTo(x-r,y+r*.6,x,y+r);c.quadraticCurveTo(x+r,y+r*.6,x+r,y-r*.4);c.fill();c.strokeStyle=ink[1];c.lineWidth=.9*u;c.stroke()
   }
  },
  waves(){
   const r=20*u
   for(let j=0;j*r*.5<h+r;j++)for(let i=0;i*r*2<w+r*2;i++){const x=(i+(j%2)/2)*r*2,y=j*r*.5;for(let n=0;n<6;n++)dot(x,y,r*(1-n*.16),n%2?base:n===4?ink[1]:lin(x,y-r,x,y,ink[1],ink[0]))}
  },
  filigree(){
   clouds([ink[1]],20,.6);const s=30*u
   const curl=(x,y,r,a,d)=>{const pts=[];for(let t=0;t<9;t+=.25){const q=r*(1-t/9.6);pts.push([x+Math.cos(a+d*t)*q,y+Math.sin(a+d*t)*q])}for(const [q,m] of [['#00000088',3.4],[ink[0],2.2],['#ffffff66',.6]]){c.strokeStyle=q;c.lineWidth=m*u;c.beginPath();pts.forEach(p=>c.lineTo(...p));c.stroke()}dot(...pts.at(-1),2.6*u,ink[0])}
   for(let i=0;i*s<w+s;i++)for(let j=0;j*s<h+s;j++){const x=i*s,y=j*s,d=(i+j)%2?1:-1;curl(x,y,s*.46,d*.8,d);curl(x+s*.5,y+s*.5,s*.3,2+d,-d);petal(x+s*.5,y,6*u,(i+j)*1.57,ink[0]);petal(x,y+s*.5,6*u,(i-j)*1.57+.8,ink[0])}
  },
  damascus(){
   for(let j=0;j*2.6*u<h*1.3;j++){c.strokeStyle=j%3?ink[j%2]:base;c.globalAlpha=.85;c.lineWidth=(j%4?1:2)*u;c.beginPath();for(let x=0;x<=w;x+=6)c.lineTo(x,j*2.6*u+Math.sin(x/(31*u)+j*.09)*10*u+Math.sin(x/(11*u)+j*.21)*3.5*u-h*.1);c.stroke()}
   c.globalAlpha=1;for(let i=0;i<34;i++){const x=rnd(w),y=rnd(h);for(let r=9;r>0;r-=2){c.strokeStyle=r%4===1?ink[0]:ink[1];c.lineWidth=1*u;c.beginPath();c.ellipse(x,y,r*u*1.6,r*u,rnd(.3),0,TAU);c.stroke()}}
  },
  // Heat-colored, case-hardened steel.
  forge(){
   c.fillStyle='#8b8f94';c.fillRect(0,0,w,h);for(let i=0;i<150;i++)glowSpot(rnd(w),rnd(h),rnd(48,12)*u,skin.colors[i%skin.colors.length],.7)
   for(let i=0;i<60;i++){c.globalAlpha=.5;blob(rnd(w),rnd(h),rnd(9,2)*u,skin.colors[Math.floor(rnd(4))])}
   c.globalAlpha=.25;for(let i=0;i<500;i++)dot(rnd(w),rnd(h),rnd(1.3,.3)*u,i%2?'#fff':'#14203a');c.globalAlpha=1
  },
  crystal(){
   const s=21*u,cols=Math.ceil(w/s)+2,rows=Math.ceil(h/s)+2,p=[],hues=skin.colors.length>3
   for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)p.push([(i-.5)*s+rnd(.42,-.42)*s,(j-.5)*s+rnd(.42,-.42)*s])
   for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++){
    const a=p[j*cols+i],b=p[j*cols+i+1],d=p[(j+1)*cols+i],e=p[(j+1)*cols+i+1]
    for(const t of rnd()<.5?[[a,b,d],[b,e,d]]:[[a,b,e],[a,e,d]]){
     const q=hues?skin.colors[clamp(Math.floor((t[0][0]/w+rnd(.16,-.16))*5),0,4)]:rnd()<.5?ink[0]:base;poly(t.flat(),q);c.globalAlpha=rnd(.42);poly(t.flat(),rnd()<.5?'#fff':'#000');c.globalAlpha=.55;c.strokeStyle=ink[1];c.lineWidth=.7*u;c.stroke();c.globalAlpha=1
    }
   }
  },
  lightning(){
   clouds([ink[2],base,ink[2]],34,.45);for(let i=0;i<15;i++)bolt(rnd(w),i%2?-4:h+4,i%2?rnd(2.4,.7):-rnd(2.4,.7),h*rnd(1.1,.6),1.5*u,ink[0])
   for(let i=0;i<5;i++)bolt(rnd(w*.7),rnd(h),rnd(.3,-.3),w*.4,1.2*u,ink[0])
  },
  glitch(){
   clouds(ink,14,.25);for(let i=0;i<260;i++){const y=Math.floor(rnd(h/(3*u)))*3*u;c.globalAlpha=rnd(1,.3);c.fillStyle=any();c.fillRect(rnd(w),y,rnd(70,4)*u*rnd(),rnd(5,1)*u)}
   c.globalAlpha=1;for(let i=0;i<8;i++){const x=rnd(w),y=rnd(h),t=['ERROR','NULL','0xDEAD','FAULT','//LINE'][i%5];text(t,x-2*u,y,15*u,ink[2],{font:'monospace'});text(t,x+2*u,y+u,15*u,ink[1],{font:'monospace'});text(t,x,y,15*u,'#fff',{font:'monospace'})}
   c.fillStyle='#0003';for(let y=0;y<h;y+=2.4*u)c.fillRect(0,y,w,1*u)
  },
  pixel(){
   const s=4*u,maps=['0010000100000100100000111111000110110110111111111110111111011010000101000110110000','00111100011111101101101111111111011001100101101010000001']
   c.fillStyle='#ffffff10';for(let x=0;x<w;x+=s*4)c.fillRect(x,0,1,h);for(let y=0;y<h;y+=s*4)c.fillRect(0,y,w,1)
   for(let i=0;i<60;i++){const x=Math.floor(rnd(w/s))*s,y=Math.floor(rnd(h/s))*s,m=maps[i%2],n=i%2?8:10,q=any();[...m].forEach((b,j)=>{if(+b){c.fillStyle=q;c.fillRect(x+j%n*s,y+Math.floor(j/n)*s,s,s);c.fillStyle='#ffffff40';c.fillRect(x+j%n*s,y+Math.floor(j/n)*s,s,s*.25)}})}
   for(let i=0;i<5;i++)text(['1UP','PRESS START','HI-SCORE','GG','INSERT COIN'][i],w*(.12+i*.2),h*rnd(.7,.2),11*u,ink[2],{font:'monospace',edge:base})
  },
  pop(){
   halftone(0,0,w,h,9*u,ink[0],(x,y)=>.4+1.2*Math.abs(Math.sin(x*7+y*2)))
   for(let i=0;i<13;i++){const x=w*(i+.5)/13,y=h*rnd(.8,.12),r=rnd(34,20)*u,pts=[];for(let n=0;n<26;n++){const q=n%2?r*.6:r*rnd(1.15,.85),a=n/26*TAU;pts.push(x+Math.cos(a)*q*1.35,y+Math.sin(a)*q)}poly(pts.map((v,j)=>v+(j%2?3:3)*u),'#16161c');poly(pts,ink[i%ink.length]);c.strokeStyle='#16161c';c.lineWidth=2.4*u;c.stroke();text(['POW!','BAM','ZAP!','BOOM','WHAM!'][i%5],x,y,r*.72,i%3===1?'#fff':base,{edge:'#16161c',font:'Impact,sans-serif',tilt:-.16})}
  },
  // Retro sun, palms and a neon grid.
  vapor(){
   c.fillStyle=lin(0,0,0,h,base,'#4a1470',ink[0]);c.fillRect(0,0,w,h);for(let i=0;i<220;i++)dot(rnd(w),rnd(h*.5),rnd(1.1,.2)*u,'#fff')
   const y=h*.52
   for(const x of [w*.2,w*.52,w*.85]){const r=48*u;c.save();c.beginPath();c.arc(x,y-4*u,r,0,TAU);c.clip();c.fillStyle=lin(0,y-r,0,y+r*.6,ink[1],ink[0]);c.fillRect(x-r,y-r,r*2,r*2);c.fillStyle='#3a1060';for(let i=0;i<7;i++)c.fillRect(x-r,y-r*.25+i*9*u,r*2,(1+i*.8)*u);c.restore()}
   c.fillStyle=lin(0,y,0,h,'#1a0b38','#3c0f63');c.fillRect(0,y,w,h);c.strokeStyle=ink[2];for(let i=0;i<13;i++){c.lineWidth=(.6+i*.12)*u;c.beginPath();c.moveTo(0,y+i*i*1.25*u);c.lineTo(w,y+i*i*1.25*u);c.stroke()}
   for(let i=-40;i<41;i++){c.lineWidth=.9*u;c.beginPath();c.moveTo(w/2+i*17*u,y);c.lineTo(w/2+i*58*u,h);c.stroke()}
   for(let i=0;i<9;i++){const x=w*(i+.3)/9,b=y+3*u,t=rnd(46,28)*u;c.strokeStyle='#12061f';c.lineWidth=2.8*u;c.beginPath();c.moveTo(x,b);c.quadraticCurveTo(x+6*u,b-t*.5,x+2*u,b-t);c.stroke();for(let n=0;n<8;n++){const a=-Math.PI*n/7;c.lineWidth=2*u;c.beginPath();c.moveTo(x+2*u,b-t);c.quadraticCurveTo(x+Math.cos(a)*11*u,b-t+Math.sin(a)*13*u,x+Math.cos(a)*19*u,b-t+Math.sin(a)*5*u+7*u);c.stroke()}}
  },
  sakura(){
   c.fillStyle=lin(0,0,0,h,base,ink[2],base);c.globalAlpha=.55;c.fillRect(0,0,w,h);c.globalAlpha=1;glowSpot(w*.45,h*.35,70*u,ink[1],.8)
   const branch=(x,y,a,l,t)=>{if(l<9*u)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.strokeStyle='#1d0f12';c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.quadraticCurveTo((x+x2)/2+rnd(9,-9)*u,(y+y2)/2+rnd(9,-9)*u,x2,y2);c.stroke();branch(x2,y2,a+rnd(.7,.1),l*.78,t*.7);branch(x2,y2,a-rnd(.7,.1),l*.72,t*.64)}
   for(let i=0;i<5;i++)branch(w*(1-i*.21),i%2?h:0,Math.PI+(i%2?.35:-.35),52*u,6*u)
   for(let i=0;i<120;i++){const x=rnd(w),y=rnd(h),r=rnd(9,4)*u,a=rnd(6);for(let n=0;n<5;n++)petal(x,y,r,a+n*TAU/5,n%2?ink[0]:ink[1]);dot(x,y,r*.2,'#d6386e')}
   for(let i=0;i<120;i++)petal(rnd(w),rnd(h),rnd(5,2)*u,rnd(6),ink[1])
  },
  skulls(){
   clouds([ink[1],'#000000'],16,.3)
   for(let i=0;i<150;i++){const x=rnd(w),y=rnd(h),r=(i%7?rnd(9,4):rnd(20,14))*u;dot(x+1.5*u,y+2*u,r*1.15,'#00000055');skull(x,y,r,rnd(.6,-.6),i%9===3?ink[1]:ink[0],base)}
  },
  // Clean armor panels, cut lines and stencils.
  sci(){
   c.fillStyle=lin(0,0,0,h,'#ffffff22','#00000022');c.fillRect(0,0,w,h);const s=h*.5
   for(let i=0;i<12;i++){const x=w*(i+rnd(.6))/12,a=rnd(48,14)*u,q=i%3===0?ink[1]:i%3===1?ink[0]:ink[2],up=i%2;poly(up?[x,0,x+a,0,x+a-s*.6,s,x-s*.6,s]:[x,h,x+a,h,x+a+s*.7,s*.8,x+s*.7,s*.8],q)}
   for(let i=0;i<8;i++){const x=rnd(w),y=rnd(h);poly([x,y,x+40*u,y,x+34*u,y+5*u,x-6*u,y+5*u],ink[0])}
   c.strokeStyle='#0a0c1099';c.lineWidth=1.1*u;for(let i=0;i<46;i++){let x=rnd(w),y=rnd(h);c.beginPath();c.moveTo(x,y);for(let j=0;j<3;j++){if(j%2)y+=rnd(26,-26)*u;else x+=rnd(56,-56)*u;c.lineTo(x,y);x+=rnd(9,-9)*u;y+=Math.abs(rnd(9))*u;c.lineTo(x,y)}c.stroke()}
   for(let i=0;i<34;i++){const x=rnd(w),y=rnd(h);dot(x,y,2*u,'#0a0c10aa');dot(x,y,.9*u,ink[2])}
   for(let i=0;i<7;i++){const x=rnd(w),y=rnd(h);for(let j=0;j<6;j++)poly([x+j*6*u,y,x+(j*6+3)*u,y,x+(j*6-1)*u,y+7*u,x+(j*6-4)*u,y+7*u],ink[0])}
   const y=Y(0),z=Math.min(17*u,3.2*k);for(const n of [.2,.47,.8]){text(skin.decal||'FL',w*n,y,z*1.5,ink[1],{font:'Impact,sans-serif',edge:base,lw:.16});text('FAULTLINE ARMS',w*n,y+z*1.15,z*.34,ink[1],{font:'monospace'})}
  },
  koi(){
   clouds([ink[2]],26,.45);c.strokeStyle=ink[2];for(let i=0;i<46;i++){const x=rnd(w),y=rnd(h);for(let r=1;r<4;r++){c.globalAlpha=.7-r*.15;c.lineWidth=1.1*u;c.beginPath();c.ellipse(x,y,r*9*u,r*3.6*u,0,0,TAU);c.stroke()}}
   c.globalAlpha=1
   const fish=(x,y,a,z,q)=>{
    c.save();c.translate(x,y);c.rotate(a);c.scale(z,z)
    path('M3.4 0C4.6 -1.8 6.2 -2.2 7 -1.8C6.2 -.8 6 .4 7.2 1.8C5.8 2 4.4 1.4 3.4 .2Z',q+'cc','#fff8',.08);path('M-1.6 -1.1C-1.2 -2.4 .2 -2.8 1.4 -2.6C.8 -2 .8 -1.4 1 -.8ZM-1.4 1.1C-1 2.4 .4 2.7 1.5 2.4C.9 1.8 .8 1.3 1 .7Z',q+'bb')
    path('M-4 0C-3.4 -1.3 -1.6 -1.5 0 -1.3C1.8 -1.1 3 -.5 3.8 0C3 .7 1.8 1.2 0 1.3C-1.6 1.5 -3.4 1.3 -4 0Z',ink[1],'#0005',.07);path('M-3.3 -.6C-2.4 -1.4 -1.2 -1.3 -.9 -.5C-1.2 .4 -2.6 .5 -3.3 -.6ZM0 -1.1C1 -1.2 1.8 -.7 1.6 0C1 .5 0 .2 0 -1.1ZM2.2 -.4C2.8 -.4 3.2 0 2.9 .2C2.4 .3 2 0 2.2 -.4Z',q)
    path('M-.6 -.9A.5 .5 0 0 1 -.6 0M.4 -.9A.5 .5 0 0 1 .4 0M-.1 -.2A.5 .5 0 0 1 -.1 .7M.9 -.2A.5 .5 0 0 1 .9 .6',null,'#0003',.07);path('M-3.3 -.7A.16 .16 0 1 0 -3.3 -.69M-3.3 .55A.16 .16 0 1 0 -3.3 .56','#111');path('M-3.9 .2C-4.6 .5 -4.7 .9 -4.5 1.2M-3.9 -.2C-4.6 -.5 -4.7 -.9 -4.5 -1.2',null,ink[1],.1);c.restore()
   }
   for(let i=0;i<17;i++)fish(w*(i+rnd(.8,.2))/17,h*rnd(.88,.08),rnd(.9,-.9)+(i%4?0:Math.PI),rnd(9,6)*u,i%4===2?'#1a1c22':ink[0])
   for(let i=0;i<8;i++){const x=rnd(w),y=rnd(h),r=rnd(15,9)*u;c.fillStyle='#2f8a5a';c.beginPath();c.moveTo(x,y);c.arc(x,y,r,.35,TAU);c.fill();c.strokeStyle='#ffffff30';c.lineWidth=.8*u;for(let n=1;n<8;n++){c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(n*.75)*r,y+Math.sin(n*.75)*r);c.stroke()}}
  },
  // One long dragon coiling from the stock to the muzzle.
  dragon(){
   clouds([ink[0],ink[1]],20,.28)
   for(let i=0;i<30;i++){const x=rnd(w),y=rnd(h),r=rnd(14,7)*u;c.strokeStyle=ink[1]+'99';c.lineWidth=1.3*u;c.beginPath();for(let t=0;t<11;t+=.3){const q=r*(1-t/12);c.lineTo(x+Math.cos(t)*q*1.5,y+Math.sin(t)*q)}c.stroke()}
   const y0=Y(-.6),R=Math.min(2.5*k,17*u),at=t=>[w*(1.02-t*.84),y0+Math.sin(t*15)*R*1.35+Math.sin(t*6)*R*.5],n=330
   for(let i=0;i<=n;i++){
    const t=i/n,[x,y]=at(t),[x2,y2]=at(t+.004),a=Math.atan2(y2-y,x2-x),r=R*(.25+.75*Math.sin(Math.min(1,t*1.5)*Math.PI/2))*(t>.94?1.08:1)
    c.save();c.translate(x,y);c.rotate(a)
    if(i%5===0){path('M'+-r*.4+' '+r*.8+'L'+-r*.9+' '+r*1.6+'L'+r*.4+' '+r*.9+'Z',ink[1]);if(i%70===35)path('M0 '+-r*.6+'C'+r*.6+' '+-r*2+' '+-r+' '+-r*2.4+' '+-r*1.4+' '+-r*1.7+'L'+-r*1+' '+-r*1.8+'L'+-r*.8+' '+-r*1.3+'Z',ink[0],'#0008',u*.8)}
    c.fillStyle=lin(0,-r,0,r,ink[2],ink[0],ink[0],base);c.beginPath();c.ellipse(0,0,r*.5,r,0,0,TAU);c.fill()
    if(i%3===0){c.strokeStyle='#0000008c';c.lineWidth=.8*u;for(const v of [-.35,.05,.45]){c.beginPath();c.arc(-r*.2,v*r+(i%2)*r*.2,r*.32,-1.4,1.4);c.stroke()}c.fillStyle=ink[2]+'aa';c.fillRect(-r*.1,-r*.96,r*.42,r*.26)}
    c.restore()
   }
   const [x,y]=at(1.005),z=R*.92;c.save();c.translate(x,y);c.scale(z,z)
   path('M1.4 -1.2C2.6 -2.2 3.8 -2.2 4.8 -1.6C3.8 -1.6 3.2 -1.2 2.8 -.7C3.8 -.9 4.6 -.6 5.2 0C4.2 0 3.4 .2 2.8 .6C3.4 .9 3.8 1.4 4 2C3 1.6 2 1.4 1.2 1.2Z',ink[1],'#0009',.08)
   path('M1.6 -1.3C.8 -1.7 -.2 -1.5 -.9 -1.1C-1.7 -1.2 -2.7 -.9 -3.2 -.3C-3.3 .1 -3 .3 -2.6 .3L-1.2 .25L-2.6 .75C-2.8 1.1 -2.4 1.4 -2 1.3C-.8 1.4 .6 1.5 1.8 1.1Z',ink[0],'#000b',.1)
   path('M-2.9 .3L-2.7 .7L-2.45 .3ZM-2.2 .28L-2 .62L-1.75 .27ZM-2.3 .72L-2.15 .4L-1.95 .62ZM-1.6 .27L-1.45 .5L-1.25 .25Z','#fff');path('M-1 -.75C-.6 -1 -.1 -.9 .1 -.6C-.3 -.4 -.8 -.45 -1 -.75Z',ink[2],'#000',.07);path('M-.5 -.86V-.47',null,'#000',.12);path('M-1.2 -1C-.6 -1.4 0 -1.3 .5 -.9',null,ink[1],.22)
   path('M-.2 -1.4C.4 -2.4 1.6 -2.9 2.8 -2.7C2 -2.4 1.4 -1.9 1.1 -1.3Z',ink[2],'#0009',.07);path('M-2.9 -.5C-3.8 -1.2 -4.6 -.8 -5.4 -1.5M-2.5 1.2C-3.4 1.6 -4 1.2 -5 1.8',null,ink[1],.13);path('M-2.9 -.45A.13 .13 0 1 0 -2.9 -.44','#000');c.restore()
   for(let i=0;i<9;i++){const px=x-z*(3.4+i*.8),r=z*(.3+i*.12);glowSpot(px,y+rnd(1,-1)*r,r*1.8,i%2?ink[1]:ink[2],.75)}
  },
  // After the anime M4A4: speed lines, torn blue panels, smoke, a shouting operator and manga lettering.
  // Knitted rows of stitches: reindeer, snowflakes and zigzags.
  knit(){
   const rows=['','x...x...x...x...','.x.x.x.x.x.x.x.x','..x...x...x...x.','','..x.x...........','..xx.x..........','...xx...........','.xxxx........x..','..xxxxxxxxxxx...','....xxxxxxxxx...','....xxxxxxxxx...','....x.x...x.x...','....x.x...x.x...','','=','','.......x........','....x..x..x.....','.....x.x.x......','......xxx.......','....xxxxxxx.....','......xxx.......','.....x.x.x......','....x..x..x.....','.......x........','','=']
   const a=4*u,b=3.4*u,start=9;c.lineWidth=a*.5
   for(let y=0;y*b<h+b;y++){const row=rows[(y+start)%rows.length];for(let x=0;x*a<w+a;x++){
    const on=row==='='||row[x%16]==='x',X0=x*a,Y0=y*b;c.strokeStyle='#00000055';c.lineWidth=a*.56;for(const q of [on?(row==='='?ink[1]:ink[0]):base]){c.beginPath();c.moveTo(X0,Y0-b*.55);c.lineTo(X0+a*.5,Y0+b*.4);c.lineTo(X0+a,Y0-b*.55);c.stroke();c.strokeStyle=q;c.lineWidth=a*.4;c.stroke()}
   }}
  },
  candy(){
   const s=40*u,lean=h*.75
   for(let x=-lean-s;x<w+s;x+=s*2){
    const band=(o,t,col)=>poly([x+o,h,x+o+lean,0,x+o+t+lean,0,x+o+t,h],col);band(0,s,lin(x,h,x+s,h,ink[0],ink[0]));band(s*.12,s*.1,'#ffffff40');band(s*1.32,s*.12,ink[0]);band(s*1.56,s*.12,ink[1])
   }
   c.fillStyle=lin(0,0,0,h,'#ffffff30','#ffffff00','#00000030');c.fillRect(0,0,w,h)
  },
  wrap(){
   const s=30*u,star=(x,y,r,col)=>{const p=[];for(let i=0;i<10;i++){const a=i/10*TAU-Math.PI/2,q=i%2?r*.45:r;p.push(x+Math.cos(a)*q,y+Math.sin(a)*q)}poly(p,col)}
   const pine=(x,y,r)=>{for(let i=0;i<3;i++)poly([x-r*(.45+i*.2),y-r*.2+i*r*.45,x,y-r+i*r*.4,x+r*(.45+i*.2),y-r*.2+i*r*.45],ink[1]);c.fillStyle=ink[1];c.fillRect(x-r*.1,y+r*.7,r*.2,r*.3)}
   for(let j=0;j*s<h+s;j++)for(let i=0;i*s<w+s;i++){const x=(i+(j%2)/2)*s,y=j*s;(i+j)%2?pine(x,y,s*.3):star(x,y,s*.27,ink[0]);dot(x+s/2,y,s*.05,ink[1])}
   const L=1.7*k;for(const at of [front-span*.3,front-span*.72]){const x=X(at);c.fillStyle='#00000050';c.fillRect(x-L*.62,0,L*1.24,h);c.fillStyle=lin(x-L/2,0,x+L/2,0,ink[0],'#fff3cf',ink[0]);c.fillRect(x-L/2,0,L,h)}
   const bow=(x,y,r)=>{c.save();c.translate(x,y);c.scale(r,r);path('M0 0C-.6 -1.2 -1.8 -1 -1.6 0C-1.8 1 -.6 1.1 0 0ZM0 0C.6 -1.2 1.8 -1 1.6 0C1.8 1 .6 1.1 0 0Z',ink[0],'#7a5a1c',.08);path('M-.3 -.3H.3V.3H-.3Z','#fff3cf','#7a5a1c',.08);c.restore()}
   bow(X(front-span*.3),Y(0),1.3*k);bow(X(front-span*.72),Y(-1),1.5*k)
  },
  frost(){
   c.fillStyle=lin(0,0,0,h,ink[0],base,base);c.fillRect(0,0,w,h);clouds([base,ink[0]],16,.35)
   // Crystals creep in from the edges.
   const fern=(x,y,a,l,t)=>{if(l<5*u)return;const x2=x+Math.cos(a)*l,y2=y+Math.sin(a)*l;c.strokeStyle=ink[1];c.lineWidth=t;c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.stroke();for(const q of [.35,.65])for(const s of [-1,1])fern(x+(x2-x)*q,y+(y2-y)*q,a+s*1.05,l*.4,t*.65)}
   c.globalAlpha=.55;for(let i=0;i<26;i++)fern(rnd(w),i%2?h:0,(i%2?-1:1)*Math.PI/2+rnd(.7,-.7),rnd(70,30)*u,1.8*u);c.globalAlpha=1
   const flake=(x,y,r,a)=>{c.strokeStyle=ink[1];c.lineWidth=Math.max(1,r*.09);for(let i=0;i<6;i++){const q=a+i*TAU/6,C=Math.cos(q),D=Math.sin(q);c.beginPath();c.moveTo(x,y);c.lineTo(x+C*r,y+D*r);for(const t of [.45,.72])for(const s of [-1,1]){c.moveTo(x+C*r*t,y+D*r*t);c.lineTo(x+C*r*t+Math.cos(q+s*.95)*r*.3,y+D*r*t+Math.sin(q+s*.95)*r*.3)}c.stroke()}}
   for(let i=0;i<34;i++){const x=rnd(w),y=rnd(h),r=rnd(24,7)*u;glowSpot(x,y,r*1.4,ink[1],.22);flake(x,y,r,rnd(1))}
   for(let i=0;i<260;i++){c.globalAlpha=rnd(1,.3);dot(rnd(w),rnd(h),rnd(1.8,.5)*u,ink[1])}c.globalAlpha=1
  },
  ginger(){
   for(let i=0;i<900;i++){c.globalAlpha=rnd(.3,.08);dot(rnd(w),rnd(h),rnd(2.4,.6)*u,i%2?'#4a2410':'#d99a5a')}c.globalAlpha=1
   const ice=(f,t=3.4)=>{for(const [q,l,o] of [['#0000004d',t*1.5,1.6],[ink[0],t,0]]){c.strokeStyle=q;c.lineWidth=l*u;c.beginPath();for(let x=0;x<=w;x+=3*u)c.lineTo(x,f(x)+o*u);c.stroke()}}
   const step=72*u;for(let y=step*.35,j=0;y<h;y+=step,j++){ice(x=>y+Math.abs(Math.sin(x/(15*u)))*9*u);for(let x=(j%2?8:16)*u;x<w;x+=47*u){dot(x,y+26*u,5.2*u,'#00000040');dot(x,y+24.5*u,4.8*u,ink[1+(x/47/u+j|0)%3]);dot(x-1.4*u,y+22.6*u,1.3*u,'#ffffffb0')}}
   const man=(x,y,r,a)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(r*(right?-1:1),r);path('M0 -1.5C.55 -1.5 .7 -.8 .35 -.55L1.05 -.5C1.4 -.4 1.35 0 1 .02L.5 0L.75 1.05C.75 1.45 .3 1.45 .18 1.1L0 .6L-.18 1.1C-.3 1.45 -.75 1.45 -.75 1.05L-.5 0L-1 .02C-1.35 0 -1.4 -.4 -1.05 -.5L-.35 -.55C-.7 -.8 -.55 -1.5 0 -1.5Z','#c98343',ink[0],.13);for(const s of [-1,1])path('M'+(s*.18-.07)+' -1.1h.14v.14h-.14Z',ink[0]);path('M-.2 -.85Q0 -.66 .2 -.85',null,ink[0],.08);for(const [Q,q] of [[-.3,1],[.02,2]])path('M-.09 '+Q+'h.18v.18h-.18Z',ink[q]);c.restore()}
   for(let i=0;i<9;i++)man((i+.5)/9*w+rnd(12,-12)*u,(i%2?.36:.68)*h,rnd(17,13)*u,rnd(.35,-.35))
  },
  fairy(){
   clouds(['#1f4a33','#17382a'],22,.6);for(let i=0;i<700;i++){c.globalAlpha=rnd(.55,.2);c.strokeStyle=i%2?'#2c6a49':'#173a2a';c.lineWidth=1.5*u;const x=rnd(w),y=rnd(h),a=rnd(TAU);c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*12*u,y+Math.sin(a)*12*u);c.stroke()}c.globalAlpha=1
   for(let j=0,y=0;y<h+30*u;y+=34*u,j++){const f=x=>y+Math.sin(x/(46*u)+j*1.9)*11*u;c.strokeStyle='#050b08';c.lineWidth=1.7*u;c.beginPath();for(let x=0;x<=w;x+=5*u)c.lineTo(x,f(x));c.stroke();let i=j;for(let x=(j%2)*12*u;x<w;x+=25*u,i++){const q=ink[i%4],yy=f(x)+5*u;glowSpot(x,yy,17*u,q,.6);dot(x,yy,3.7*u,q);dot(x-.8*u,yy-.9*u,1.5*u,'#fff')}}
  },
  aurora(){
   c.fillStyle=lin(0,0,0,h,base,'#0d2244',base);c.fillRect(0,0,w,h);for(let i=0;i<300;i++){c.globalAlpha=rnd(1,.25);dot(rnd(w),rnd(h),rnd(1.3,.4)*u,'#fff')}
   // Curtains of light, drawn as thin upright strips.
   c.globalCompositeOperation='lighter'
   for(let j=0;j<4;j++){const p=rnd(TAU),y0=h*(.42+j*.17),q=ink[j%3],r=ink[(j+1)%3];for(let x=0;x<w;x+=2*u){const y=y0+Math.sin(x/(70*u)+p)*22*u+Math.sin(x/(23*u)+p*2)*7*u,l=(46+26*Math.sin(x/(31*u)+p*3)+16*Math.sin(x/(6*u)))*u,g=c.createLinearGradient(0,y,0,y-l);g.addColorStop(0,q+'00');g.addColorStop(.12,q+'cc');g.addColorStop(.55,r+'66');g.addColorStop(1,r+'00');c.fillStyle=g;c.globalAlpha=.75;c.fillRect(x,y-l,2.2*u,l)}}
   c.globalCompositeOperation='source-over';c.globalAlpha=1
   for(let i=0;i<60;i++){const x=i/60*w+rnd(6,-6)*u,r=rnd(26,12)*u,y=h;for(let n=0;n<4;n++)poly([x-r*(.42-n*.09),y-r*n*.42,x,y-r*(n*.42+.75),x+r*(.42-n*.09),y-r*n*.42],n%2?'#04101a':'#071826')}
  },
  temukau(){
   const [blue,pink,hair]=ink,dark='#33383f',rays=(uu,vv,n,a0,a1,r0,r1,t,al=.85)=>{c.globalAlpha=al;const x=X(uu),y=Y(vv);for(let i=0;i<n;i++){const a=a0+(a1-a0)*(i+rnd(.6,-.6))/n,q=rnd(t,t*.25),s=rnd(r0*1.5,r0)*k,e=r1*k;poly([x+Math.cos(a)*s,y+Math.sin(a)*s,x+Math.cos(a-q)*e,y+Math.sin(a-q)*e,x+Math.cos(a+q)*e,y+Math.sin(a+q)*e],pink)}c.globalAlpha=1}
   // Torn-edged diagonal blue panel between two positions along the weapon.
   const panel=(a,b,v0,v1,lean)=>{const pts=[],n=9;for(let i=0;i<=n;i++){const v=v0+(v1-v0)*i/n;pts.push(X(a+lean*i/n+(i%2?.7:0)),Y(v))}for(let i=n;i>=0;i--){const v=v0+(v1-v0)*i/n;pts.push(X(b+lean*i/n),Y(v))}poly(pts,blue)
    c.save();c.beginPath();for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.clip();halftone(X(a+3),Y(v0),X(b-3),Y(v1),.62*k,'#1b8fc4',(x,y)=>.25+1.1*y);c.restore()}
   const puff=(uu,vv,r)=>{const x=X(uu),y=Y(vv),q=r*k,parts=[[0,0,1],[-.9,.3,.7],[.9,.25,.75],[.35,-.6,.7],[-.45,-.5,.62]];for(const [a,b,s] of parts)dot(x+a*q,y+b*q,s*q+.09*k,'#8f98a3');for(const [a,b,s] of parts)dot(x+a*q,y+b*q,s*q,'#dfe3e8');for(const [a,b,s] of parts)dot(x+a*q-.12*q,y+b*q-.18*q,s*q*.72,'#fbfcfd')}
   rays(8,-3,60,0,TAU,5,40,.012,.42)
   panel(29,18,5,-5,-4);panel(12,2,-3,-12,5);panel(17.4,11.2,4,-1,3);panel(18.5,13,-8,-20,-1.4);panel(12.4,9.6,-14,-21,1);panel(-1.6,-4.6,-7.5,-13,-1.6);panel(-7.6,-11.4,4,-5,-2.4);panel(-15.6,-22,4,-5,-3.4);panel(-15,-24,-3,-8,-2)
   rays(6.5,-1,24,2.3,3.9,5,13,.016);rays(14,-5,17,1.1,2.3,4,16,.018,.7);rays(-1,-2.6,14,.9,2.2,3,11,.022);rays(4,1,20,-.45,.5,8,18,.013);rays(28,0,10,-.5,.5,3,10,.01)
   for(const [a,b,r] of [[24,.8,.42],[22.4,-.9,.62],[21.4,.6,.3],[20.4,-1.2,.35],[15.6,-10.8,.62],[12.6,-9.4,.8],[13.4,-15.4,.55],[16.4,-14.8,.35],[1.2,-9.8,.6],[-2.2,-7,.5],[-1,-8.6,.36],[-17,.7,.5],[-19,-1.3,.42],[-21,1.1,.3],[-24.6,-1.6,.5],[-12,.9,.34],[-13.4,-1.7,.45],[-26,.9,.36],[9.8,-6.2,.5]])puff(a,b,r)
   // The operator. Drawn in cm around the middle of the face.
   c.save();c.translate(X(3.9),Y(-.05));c.scale(k,k)
   const O='#4b2350'
   path('M-2.5 -1.4C-2.4 -3.4 1.9 -3.9 3.2 -1.9C5 -1.5 8 -1.6 10.6 -.6C13.4 .3 16 .5 18.4 -.3C16.4 1.6 13.6 1.7 11.4 1.2C13 2.2 15 2.4 16.8 2.1C13.6 3.6 9.6 3 7 1.9C8 3.5 9.6 4.4 11.2 4.6C7.4 5.4 3.6 4.4 2 2.4L-2 1.4Z',lin(-2,0,18,0,'#a667cf',hair,'#c391e2'),O,.12)
   path('M3 -.9C6 -.9 9.6 -.2 13 1M3 .2C5.6 .6 8 1.6 10.4 1.9M2.6 1.2C4.4 2.8 6.6 3.8 9 4.2M4 -1.4C7 -1.4 10 -.8 12 0',null,'#7a3fa6',.12);path('M4.4 -.6C7 -.5 9 0 11 .8M4 .8C6 1.6 7.6 2.4 9.4 3.2',null,'#e2bdf5',.12)
   path('M-2.4 4.4C-4.4 4 -6.4 3 -7.6 1.4L-6.2 .3C-5 1.5 -3.4 2.4 -1.6 3Z',dark,'#15171b',.1);path('M-8.6 1.5C-8.9 .4 -8 -.5 -7 -.3C-6 -.3 -5.6 .5 -5.9 1.2C-6.4 2.1 -8 2.5 -8.6 1.5Z','#22262b','#101215',.1);path('M-8.2 .3L-7.7 .8M-7.5 -.1L-7.1 .5',null,'#59616a',.1)
   path('M-3 5C-2.4 3.4 -1 2.9 .2 3C1.9 2.9 3.7 3.5 4.6 5.1L5.8 8.6L5.4 14.5L-3.4 14.5L-3.7 9.4Z',dark,'#15171b',.12)
   path('M-2.4 5C-1.7 4.3 -1.2 4 -.8 3.9L.3 5.6L1.8 3.8C2.8 4 3.5 4.4 4 5.1L4.7 11.6L-2.8 11.9Z','#59605f','#1c1f22',.1)
   for(const [x,y,a,b] of [[-2.3,7.6,1.9,1.7],[-.1,7.8,1.9,1.7],[2.1,7.6,1.9,1.7],[-2.2,9.8,3,1.6],[1.2,9.8,3,1.6]]){path('M'+x+' '+y+'h'+a+'v'+b+'h'+-a+'Z','#474d4c','#1c1f22',.09);path('M'+x+' '+(y+.45)+'h'+a,null,'#7b8380',.09)}
   path('M-1.6 5.6L-.4 6.9M3.2 5.3L2.2 6.9',null,'#8d9692',.2);path('M4.6 5.2C6 5.8 7 7 7.2 8.6L5.7 9.4C5.4 8.2 4.8 7.2 3.8 6.6Z',dark,'#15171b',.1);path('M5.6 9C6.6 8.5 7.9 8.8 7.9 9.8C7.8 10.8 6 11 5.6 10.2Z','#22262b','#101215',.1)
   path('M-.7 2C-.6 3 -.8 3.5 -1.1 3.8L.4 5.2L1.9 3.7C1.5 3.3 1.3 2.8 1.3 2Z','#f3c3b0',O,.07)
   path('M-2.05 -1.1C-2.25 .4 -1.6 1.7 -.3 2.5C.1 2.75 .6 2.7 1 2.35C2.2 1.5 2.6 .3 2.4 -1.2C1.4 -2.9 -1.3 -2.9 -2.05 -1.1Z','#ffe4d6',O,.09)
   for(const s of [-1,1]){
    const x=.12+s*1.06;c.globalAlpha=.5;path('M'+(x-.55)+' .82a.55 .28 0 1 0 1.1 0a.55 .28 0 1 0 -1.1 0','#ff6f8d');c.globalAlpha=1;path('M'+(x-.3)+' .95l.14 -.26m.12 .26l.14 -.26m.12 .26l.14 -.26',null,'#e2506f',.05)
    path('M'+(x-.56)+' -.1C'+(x-.5)+' -.7 '+(x+.5)+' -.7 '+(x+.56)+' -.1C'+(x+.45)+' .55 '+(x-.45)+' .55 '+(x-.56)+' -.1Z','#fff')
    c.fillStyle=lin(0,-.6,0,.5,'#43206b','#8a4fd0','#d9a3ff');c.beginPath();c.ellipse(x-.03,-.08,.37,.52,0,0,TAU);c.fill();c.fillStyle='#22103c';c.beginPath();c.ellipse(x-.03,-.1,.17,.27,0,0,TAU);c.fill();c.fillStyle='#fff';c.beginPath();c.ellipse(x-.16,-.32,.13,.16,0,0,TAU);c.ellipse(x+.12,.16,.07,.08,0,0,TAU);c.fill()
    path('M'+(x-.62)+' -.12C'+(x-.5)+' -.74 '+(x+.5)+' -.74 '+(x+.62)+' -.12',null,'#2b1238',.17);path('M'+(x+s*.6)+' -.18l'+s*.22+' -.14',null,'#2b1238',.11);path('M'+(x+s*.55)+' -1.12L'+(x-s*.45)+' -.8',null,'#6b3a8c',.15)
   }
   path('M.05 .72l.1 .1',null,'#c98573',.07);path('M-.42 1.18C-.1 .96 .5 .96 .82 1.2C.9 1.8 .55 2.16 .2 2.16C-.15 2.16 -.5 1.8 -.42 1.18Z','#8f2140',O,.07);path('M-.3 1.2C0 1.06 .45 1.06 .7 1.22L.6 1.36H-.2Z','#fff');path('M-.12 1.88C.1 1.6 .4 1.62 .55 1.86C.4 2.1 0 2.1 -.12 1.88Z','#ff8797')
   path('M-2.55 .9C-3.1 -.4 -3 -2 -2 -2.9C-1 -3.9 1.2 -4 2.4 -3C3.4 -2.2 3.5 -.6 3 1.3C2.8 .4 2.6 -.4 2.2 -1.1C2.2 -.8 2 -.5 1.8 -.3C1.6 -1 1.3 -1.6 1 -1.9C.8 -1.3 .4 -.8 0 -.5C.1 -1 .1 -1.5 0 -1.9C-.5 -1.3 -1.1 -.7 -1.7 -.4C-1.6 -.8 -1.6 -1.1 -1.7 -1.4C-2.2 -.7 -2.4 .1 -2.55 .9Z',lin(0,-4,0,1.3,'#c48be6',hair,'#8a4cb6'),O,.1)
   path('M-1.7 -2.6C-1 -3.2 .4 -3.4 1.3 -2.9',null,'#f0d5ff',.22);path('M1.9 -2.6C2.5 -2 2.7 -1.2 2.7 -.4M-.6 -3.2C-.5 -2.7 -.3 -2.3 0 -1.9M.9 -3.3C.9 -2.7 1 -2.3 1 -1.9',null,'#7a3fa6',.09)
   c.restore()
   const J="'Yu Gothic UI','Meiryo','Hiragino Sans',sans-serif"
   text('手向かう',X(13),Y(.55),2.5*k,hair,{edge:'#fff',lw:.2,font:J});text('手向かう',X(13)-.05*k,Y(.55)-.05*k,2.5*k,lin(0,-1.2*k,0,1.2*k,'#b07be0','#6f55c8'),{font:J})
   text('彼らは来ている!',X(13.4),Y(-1.45),.72*k,pink,{font:J,edge:'#fff'});text('突入 B!',X(11.3),Y(-3.6),.85*k,'#6f7fd8',{font:J,edge:'#fff',lw:.18});text('突入 B!',X(11.4),Y(-5.9),.8*k,'#a7b0ea',{font:J,edge:'#fff',lw:.18})
   const badge=(uu,vv,r,a,b)=>{const x=X(uu),y=Y(vv),p=[];for(let i=0;i<36;i++){const q=(i%2?r:r*1.16)*k;p.push(x+Math.cos(i/36*TAU)*q,y+Math.sin(i/36*TAU)*q)}poly(p,pink);c.strokeStyle='#fff';c.lineWidth=.08*k;c.beginPath();c.arc(x,y,r*.82*k,0,TAU);c.stroke();if(a)text(a,x,y-(b?.36*r:0)*k,r*.62*k,'#fff',{font:J});if(b)text(b,x,y+.3*r*k,r*.46*k,'#fff',{font:J})}
   badge(14.6,-4,1.5,'#1','STRAT');badge(-25.6,.7,.8,'勝')
   text('Smoke Ramp',X(-1.2),Y(-2.1),.85*k,'#fff',{font:J,edge:pink,lw:.2})
   text('カウンターストライク',X(-18.6),Y(.75),1.2*k,pink,{font:J,edge:'#fff',lw:.2});text('COUNTER STRIKE',X(-18.6),Y(-.35),.72*k,pink,{font:'Impact,sans-serif',edge:'#fff'});text('押す',X(-19),Y(-5),.9*k,pink,{font:J,edge:'#fff'})
   text('かわいいチキン',X(28.4),Y(.3),1*k,pink,{font:J,edge:'#fff'});text('EST. 2012',X(28.4),Y(-.75),.5*k,'#5d8fd0',{font:J})
   dot(X(33),Y(0),.82*k,'#fff');c.strokeStyle=pink;c.lineWidth=.1*k;c.stroke();c.save();c.translate(X(33),Y(0));c.scale(k*.55,k*.55);path('M-.8 .4C-.9 -.6 -.2 -1 .3 -.8C.8 -.6 .8 0 1 .1C.9 .8 .3 1 -.1 1C-.6 1 -.8 .8 -.8 .4Z','#ffd74a',pink,.12);path('M.95 -.1L1.35 .1L.95 .25Z','#ff8a2a');path('M.35 -.25V-.15',null,'#222',.2);c.restore()
   c.save();c.translate(X(14.6),Y(-12.6));c.rotate(.5);c.scale(k,k);path('M-.8 -1.6H.8V1.6H-.8Z','#f3c4a8','#30343a',.12);path('M-.8 -1.6H.8V-.9H-.8ZM-.8 .9H.8V1.6H-.8Z','#41474d');path('M-.4 -2.1H.5V-1.6H-.4ZM.5 -2L1.3 -1.2',"#6b7278",'#30343a',.1);c.restore()
   text('5.56 弾薬',X(15.6),Y(-16.2),.95*k,pink,{font:J,edge:'#fff'});text('M4A4',X(15.7),Y(-17.4),1.25*k,'#fff',{font:'Impact,sans-serif',edge:pink,lw:.1})
  }
 }
 art[skin.art]()
 // Fine scratches and grime so nothing looks like flat plastic.
 for(let i=0;i<260;i++){c.globalAlpha=rnd(.16,.04);c.fillStyle=i%3?'#101214':'#fff';c.fillRect(rnd(w),rnd(h),rnd(16,1)*u,rnd(.8,.25)*u)}
 c.globalAlpha=1
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
