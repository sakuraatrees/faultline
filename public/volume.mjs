// Distance volumes, and the mesher that turns them into smooth surfaces. Used for bodies and hands.
import {V,clamp} from './kit.mjs'
// Math.hypot is many times slower, and this runs millions of times.
const len=(a,b,c)=>Math.sqrt(a*a+b*b+c*c)
export const cap=(a,b,ra,rb=ra)=>{const [x0,y0,z0]=a,dx=b[0]-x0,dy=b[1]-y0,dz=b[2]-z0,l=dx*dx+dy*dy+dz*dz;return (x,y,z)=>{const t=clamp(((x-x0)*dx+(y-y0)*dy+(z-z0)*dz)/l,0,1);return len(x-x0-dx*t,y-y0-dy*t,z-z0-dz*t)-ra-(rb-ra)*t}}
export const ell=(cx,cy,cz,a,b,c)=>(x,y,z)=>{x-=cx;y-=cy;z-=cz;const k=len(x/a,y/b,z/c);return k<1e-6?-Math.min(a,b,c):k*(k-1)/len(x/a/a,y/b/b,z/c/c)}
export const block=(cx,cy,cz,a,b,c,r)=>(x,y,z)=>{const u=Math.abs(x-cx)-a+r,v=Math.abs(y-cy)-b+r,w=Math.abs(z-cz)-c+r;return len(Math.max(u,0),Math.max(v,0),Math.max(w,0))+Math.min(Math.max(u,v,w),0)-r}
export const join=(d,e,k)=>{const h=Math.max(k-Math.abs(d-e),0)/k;return Math.min(d,e)-h*h*k/4}
export const blend=(k,...f)=>(x,y,z)=>{let d=f[0](x,y,z);for(let i=1;i<f.length;i++)d=join(d,f[i](x,y,z),k);return d}
export const carve=(k,a,b)=>(x,y,z)=>{const d=a(x,y,z),e=-b(x,y,z),h=Math.max(k-Math.abs(d-e),0)/k;return Math.max(d,e)+h*h*k/4}
export const both=(f)=>(x,y,z)=>f(Math.abs(x),y,z)
// Turns a volume into a mesh with one vertex per crossed cell, so surfaces come out even and smooth.
export function surface(f,[x0,x1,y0,y1,z0,z1],s){
 const nx=Math.ceil((x1-x0)/s)+1,ny=Math.ceil((y1-y0)/s)+1,nz=Math.ceil((z1-z0)/s)+1,v=new Float32Array(nx*ny*nz),id=new Int32Array(nx*ny*nz).fill(-1),p=[],n=[],idx=[],I=(i,j,k)=>(k*ny+j)*nx+i
 for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)v[I(i,j,k)]=f(x0+i*s,y0+j*s,z0+k*s)
 const e=s*.35
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
  let c=0,X=0,Y=0,Z=0
  for(let a=0;a<8;a++)for(const b of [1,2,4]){
   if(a&b)continue
   const A=v[I(i+(a&1),j+(a>>1&1),k+(a>>2))],q=a|b,B=v[I(i+(q&1),j+(q>>1&1),k+(q>>2))];if(A<0===B<0)continue
   const t=A/(A-B);X+=(a&1)+(b===1?t:0);Y+=(a>>1&1)+(b===2?t:0);Z+=(a>>2)+(b===4?t:0);c++
  }
  if(!c)continue
  id[I(i,j,k)]=p.length/3;const x=x0+(i+X/c)*s,y=y0+(j+Y/c)*s,z=z0+(k+Z/c)*s;p.push(x,y,z)
  const g=V(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)).normalize();n.push(g.x,g.y,g.z)
 }
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){
  const A=v[I(i,j,k)]<0
  for(const [d,q] of [[[1,0,0],[[0,0,0],[0,-1,0],[0,-1,-1],[0,0,-1]]],[[0,1,0],[[0,0,0],[0,0,-1],[-1,0,-1],[-1,0,0]]],[[0,0,1],[[0,0,0],[-1,0,0],[-1,-1,0],[0,-1,0]]]]){
   if(A===v[I(i+d[0],j+d[1],k+d[2])]<0)continue
   const w=q.map(([a,b,c])=>id[I(i+a,j+b,k+c)]);if(A)w.reverse();idx.push(w[0],w[2],w[1],w[0],w[3],w[2])
  }
 }
 return {p,n,idx}
}
