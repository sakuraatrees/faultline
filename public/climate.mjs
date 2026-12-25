// Shared. Times of day and weather. The server picks both for each match, so everyone sees the same sky.
export const TIMES={dawn:'Dawn',day:'Midday',dusk:'Dusk',night:'Night'}
export const WEATHER={clear:'Clear',cloudy:'Overcast',rain:'Rain',storm:'Storm',snow:'Snow',fog:'Fog'}
// What each map can get. Repeats make something more likely. The first time is the one the map was built for.
import {MAPS} from './maps.mjs'
export const airs=map=>CLIMATE[MAPS[map]?.theme||map]
export const CLIMATE={
 relay:{times:['day','day','dawn','dusk','night'],weather:['clear','clear','cloudy','rain','snow','fog']},
 afterglow:{times:['night','night','dusk','dawn'],weather:['clear','cloudy','rain','rain','storm','fog']},
 dreadhold:{times:['night','night','dusk','dawn'],weather:['clear','cloudy','rain','storm','snow','fog']},
 gtforest:{times:['day','day','dawn','dusk','night'],weather:['clear','clear','cloudy','rain','storm','snow','fog']},
 winterfest:{times:['night','night','dusk','dawn'],weather:['snow','snow','snow','clear','cloudy']},
 stadium:{times:['night','night','day','day','dusk'],weather:['snow','snow','clear','clear','cloudy','rain']}
}
const pick=(a,rng)=>a[Math.floor(rng()*a.length)]
// A random sky for a map, different from the last one.
// The Christmas season runs through December and the first six days of January. Returns the year it began, or 0.
export const festive=(d=new Date())=>d.getMonth()===11?d.getFullYear():d.getMonth()===0&&d.getDate()<7?d.getFullYear()-1:0
// Player maps get the climate of their theme.
export function climate(map,last,rng=Math.random){
 const {times,weather}=airs(map);let air
 do air={time:pick(times,rng),weather:pick(weather,rng)};while(last&&air.time===last.time&&air.weather===last.weather)
 return air
}
export const validAir=(map,air)=>!!air&&airs(map).times.includes(air.time)&&airs(map).weather.includes(air.weather)
// The live event: the one map it runs on, and how long it lasts in seconds.
export const EVENT={map:'gtforest',time:36}
