// Shared. Walkable points around every obstacle, with the shortest way between each pair.
import {STAIR,clear,dist} from './sim.mjs'
export function chart(map){
 const nodes=[]
 for(const b of map.boxes)if(b.h>STAIR)for(const x of [b.l-.54,b.r+.54])for(const z of [b.t-.54,b.b+.54]){
  if(Math.abs(x)>map.W-.5||Math.abs(z)>map.D-.5)continue
  if(clear(map,{x,z},{x,z},.43))nodes.push({x,z})
 }
 // far[i*n+j] is the length of the way from i to j, and next the first point on it.
 const n=nodes.length,far=new Float32Array(n*n).fill(Infinity),next=new Int16Array(n*n)
 for(let i=0;i<n;i++)for(let j=i;j<n;j++){const open=i===j||clear(map,nodes[i],nodes[j]);if(open)far[i*n+j]=far[j*n+i]=dist(nodes[i],nodes[j]);next[i*n+j]=j;next[j*n+i]=i}
 for(let k=0;k<n;k++)for(let i=0;i<n;i++){
  const a=far[i*n+k];if(a===Infinity||i===k)continue
  const hop=next[i*n+k];for(let j=0,I=i*n,K=k*n;j<n;j++){const q=a+far[K+j];if(q<far[I+j]){far[I+j]=q;next[I+j]=hop}}
 }
 return {nodes,far,next}
}
export function follow(map,nav,p,g){
 if(clear(map,p,g,.38))return [g]
 const {nodes,far,next}=nav,n=nodes.length,start=[],end=[]
 nodes.forEach((q,i)=>{if(clear(map,p,q,.345))start.push(i);if(clear(map,g,q,.35))end.push(i)})
 let best=Infinity,from=-1,to=-1;const tail=end.map(j=>dist(nodes[j],g))
 for(const i of start){const lead=dist(nodes[i],p);end.forEach((j,e)=>{const d=lead+far[i*n+j]+tail[e];if(d<best){best=d;from=i;to=j}})}
 if(from<0)return []
 const path=[nodes[from]];let a=from;while(a!==to&&path.length<40){a=next[a*n+to];path.push(nodes[a])}
 path.push(g);return path
}
