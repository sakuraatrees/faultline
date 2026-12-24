// Shared. Smoke that fills the space it lands in, and fire that spreads over the floor.
// Both are worked out from where they start and the map alone, so the server never has to send the shape.
const S=.85,TALL=5,CELLS=196,REACH=11,SPAN=REACH*2+1
const solid=(map,x,y,z,pad)=>Math.abs(x)>map.W-pad||Math.abs(z)>map.D-pad||map.boxes.some(b=>y<b.h&&x>b.l-pad&&x<b.r+pad&&z>b.t-pad&&z<b.b+pad)
export const SMOKE=18
export class Cloud{
 constructor(map,at){
  this.x=(at.x/S|0)-REACH;this.z=(at.z/S|0)-REACH;this.at=new Int16Array(SPAN*SPAN*TALL).fill(-1);this.cells=[];this.cuts=[]
  // Grows outwards one cell at a time, always into the nearest free space it can reach.
  const from=[Math.floor(at.x/S)-this.x,Math.min(TALL-1,Math.floor(((at.y||0)+.35)/S)),Math.floor(at.z/S)-this.z],edge=[],seen=new Uint8Array(this.at.length)
  const add=(i,j,k)=>{
   if(i<0||k<0||j<0||i>=SPAN||k>=SPAN||j>=TALL)return
   const n=this.index(i,j,k);if(seen[n])return
   seen[n]=1;const x=(i+this.x+.5)*S,y=(j+.5)*S,z=(k+this.z+.5)*S
   if(n!==this.start&&solid(map,x,y,z,.05))return
   const dx=x-at.x,dy=(y-(at.y||0)-.8)*1.12,dz=z-at.z;edge.push({i,j,k,n,x,y,z,d:Math.sqrt(dx*dx+dy*dy+dz*dz),open:0})
  }
  this.start=this.index(...from);add(...from)
  while(edge.length&&this.cells.length<CELLS){
   let best=0;for(let q=1;q<edge.length;q++)if(edge[q].d<edge[best].d)best=q
   const c=edge[best];edge[best]=edge.at(-1);edge.pop();this.at[c.n]=this.cells.length;this.cells.push(c)
   add(c.i+1,c.j,c.k);add(c.i-1,c.j,c.k);add(c.i,c.j,c.k+1);add(c.i,c.j,c.k-1);add(c.i,c.j+1,c.k);add(c.i,c.j-1,c.k)
  }
 }
 index(i,j,k){return (j*SPAN+k)*SPAN+i}
 // A bullet leaves a narrow hole that closes within a second. An explosion clears a wide one for longer.
 cut(o,e,now){
  const x=e.x-o.x,y=e.y-o.y,z=e.z-o.z,l=x*x+y*y+z*z||1
  for(const c of this.cells){const t=Math.max(0,Math.min(1,((c.x-o.x)*x+(c.y-o.y)*y+(c.z-o.z)*z)/l)),a=o.x+x*t-c.x,b=o.y+y*t-c.y,d=o.z+z*t-c.z;if(a*a+b*b+d*d<.5)c.open=Math.max(c.open,now+.75)}
 }
 blow(at,now,r=3.9){for(const c of this.cells){const x=c.x-at.x,y=c.y-at.y,z=c.z-at.z,d=Math.sqrt(x*x+y*y+z*z);if(d<r)c.open=Math.max(c.open,now+3.4-d*.35)}}
 // 0 is clear and 1 is full. Smoke drifts back in as a hole closes.
 full(c,now){return c.open<=now?1:c.open-now>.4?0:1-(c.open-now)/.4}
 find(x,y,z){
  const i=Math.floor(x/S)-this.x,j=Math.floor(y/S),k=Math.floor(z/S)-this.z
  if(i<0||k<0||j<0||i>=SPAN||k>=SPAN||j>=TALL)return null
  const n=this.at[this.index(i,j,k)];return n<0?null:this.cells[n]
 }
 inside(p,now){const c=this.find(p.x,p.y,p.z);return !!c&&this.full(c,now)>.6}
 // Whether there is too much smoke between two points to see through.
 blocks(a,b,now){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,l=Math.sqrt(x*x+y*y+z*z),n=Math.ceil(l/.3);let deep=0
  for(let i=0;i<=n;i++){const c=this.find(a.x+x*i/n,a.y+y*i/n,a.z+z*i/n);if(c&&(deep+=this.full(c,now)*l/n)>1)return true}
  return false
 }
}
// Fire: patches of floor at the height it landed, nearest first. It takes a second to spread fully.
export const F=.8,FIRE={molotov:[7,34],incendiary:[5.5,44]}
export function flames(map,at,kind){
 const seen=new Set(),edge=[],cells=[],y=at.y||0
 const add=(i,k)=>{
  const id=i+','+k;if(seen.has(id))return
  seen.add(id);const x=at.x+i*F,z=at.z+k*F;let floor=0
  if(Math.abs(x)>map.W-.2||Math.abs(z)>map.D-.2)return
  for(const b of map.boxes)if(x>b.l-.1&&x<b.r+.1&&z>b.t-.1&&z<b.b+.1)floor=Math.max(floor,b.h)
  if(Math.abs(floor-y)<.5)edge.push({i,k,x,y:floor,z,d:Math.sqrt(i*i+k*k)*F+((i*7+k*13)%5+5)%5*.09})
 }
 add(0,0)
 while(edge.length&&cells.length<FIRE[kind][1]){
  let best=0;for(let q=1;q<edge.length;q++)if(edge[q].d<edge[best].d)best=q
  const c=edge.splice(best,1)[0];cells.push(c);add(c.i+1,c.k);add(c.i-1,c.k);add(c.i,c.k+1);add(c.i,c.k-1)
 }
 return cells
}
// age is how long it has burned. Flames cover 3.6 m a second.
export const burning=(cells,p,age)=>cells.some(c=>c.d<age*3.6+.5&&Math.abs(p.x-c.x)<F*.68&&Math.abs(p.z-c.z)<F*.68&&p.y>c.y-.3&&p.y<c.y+1.1)
