// Shared. How guns climb and settle. The server aims shots with it, and the browser runs the same sums
// for your own gun, so the kick doesn't wait for the server.
import {GUNS} from './weapons.mjs'
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
// Offsets in milliradians after so many shots: [shot, sideways, up]. In between is interpolated.
export const patterns={
 ak:[[0,0,0],[1,0,11],[3,-4,43],[6,6,92],[9,14,120],[13,-34,130],[16,-26,128],[21,38,126],[25,34,124],[30,-14,130]],
 m4:[[0,0,0],[1,0,9],[3,3,33],[7,-5,76],[11,-27,96],[15,16,100],[20,34,100],[26,-12,104],[35,-20,106]],
 m4a1s:[[0,0,0],[1,0,9],[3,2,30],[7,-3,66],[10,-15,82],[14,18,86],[18,26,88],[20,20,89]],
 galil:[[0,0,0],[1,1,10],[3,-6,34],[6,-14,68],[10,-10,92],[14,24,98],[19,38,100],[25,2,104],[35,-28,104]],
 famas:[[0,0,0],[1,-1,9],[3,-3,30],[7,8,68],[11,16,86],[15,-18,92],[20,-26,94],[25,8,96]],
 sg553:[[0,0,0],[1,-2,12],[3,-10,42],[6,-22,84],[10,-38,112],[15,-20,122],[20,14,124],[26,30,126],[30,16,126]],
 aug:[[0,0,0],[1,1,9],[3,5,30],[7,12,70],[11,20,92],[16,-6,98],[22,-28,100],[30,-4,104]],
 smg:[[0,0,0],[2,-3,13],[6,9,42],[10,-14,63],[14,-24,68],[19,22,77],[23,29,70],[28,-16,76],[34,-7,79],[64,16,82]],
 mac10:[[0,0,0],[2,2,16],[6,10,50],[10,20,72],[15,-14,80],[20,-28,82],[25,4,84],[30,22,84]],
 mp9:[[0,0,0],[2,-2,14],[6,-10,46],[10,-24,64],[15,-6,72],[20,24,74],[25,28,76],[30,2,78]],
 p90:[[0,0,0],[3,2,16],[8,-8,44],[14,-20,60],[22,6,68],[30,22,70],[40,-10,72],[50,-18,74]],
 pistol:[[0,0,0],[1,2,14],[3,-6,35],[6,10,49],[10,-8,51],[15,6,55],[30,-5,58]],
 heavy:[[0,0,0],[1,-5,42],[3,12,82],[5,-15,98],[8,7,104]],
 sniper:[[0,0,0],[1,5,62],[4,-10,96],[20,8,120]],
 lmg:[[0,0,0],[2,3,20],[6,-8,72],[12,24,112],[20,-26,124],[32,18,118],[50,-12,112],[150,4,96]]
}
// recovery delay, recovery duration, extra spread per shot, spread cap
export const tuning={ak:[.15,.32,.0034,.026],m4:[.14,.3,.003,.023],smg:[.11,.26,.0028,.023],pistol:[.13,.22,.0045,.025],heavy:[.2,.37,.012,.048],sniper:[.16,.41,.016,.052],lmg:[.16,.36,.0015,.021]}
// How much of the climb your view follows. Shots land above the crosshair by the rest, as in CS2. Aiming down sights shows all of it.
export const VIEW=.5
export function resetAim(p){Object.assign(p,{rx:0,ry:0,burst:0,age:2,spread:0})}
export function kick(p){
 const [kind,scale,own]=GUNS[p.gun].kick,pts=patterns[own||kind],n=p.burst=Math.min(p.burst+1,pts.at(-1)[0])
 const i=pts.findIndex(a=>a[0]>=n),a=pts[i-1],b=pts[i],t=(n-a[0])/(b[0]-a[0])
 const factor=(p.duck?.84:1)*(p.zoom?.85:1)*(p.bot?.35:1)*scale/1000
 p.rx=(a[1]+(b[1]-a[1])*t)*factor
 p.ry=(a[2]+(b[2]-a[2])*t)*factor
 p.age=0
 const [,,step,cap]=tuning[kind];p.spread=Math.min(cap,p.spread+step)
}
export function recover(p,dt){
 const [delay,duration]=tuning[GUNS[p.gun].kick[0]]
 p.age+=dt
 if(p.age<=delay||!p.burst)return
 const f=clamp((p.age-delay)/duration,0,1)
 if(f>=1){resetAim(p);return}
 const k=((1-f)/(1-Math.max(0,f-dt/duration)))**2
 p.rx*=k;p.ry*=k;p.spread*=k;p.burst*=k
}
