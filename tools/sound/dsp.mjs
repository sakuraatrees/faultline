// Small audio tools for the builder: reading files, resampling, finding shots and measuring loudness.
import fs from 'node:fs'
import {RATE,filter} from './synth.mjs'
export function wav(file){
 const b=fs.readFileSync(file);let p=12,ch,sr,bits,kind,d
 while(p+8<=b.length){const id=b.toString('latin1',p,p+4),n=b.readUInt32LE(p+4);if(id==='fmt '){kind=b.readUInt16LE(p+8);ch=b.readUInt16LE(p+10);sr=b.readUInt32LE(p+12);bits=b.readUInt16LE(p+22)}if(id==='data'){d=b.subarray(p+8,p+8+n);break}p+=8+n+(n&1)}
 const by=bits/8,n=d.length/by/ch|0,data=Array.from({length:ch},()=>new Float32Array(n))
 for(let i=0;i<n;i++)for(let c=0;c<ch;c++){const q=(i*ch+c)*by;data[c][i]=bits===16?d.readInt16LE(q)/32768:bits===24?d.readIntLE(q,3)/8388608:kind===3?d.readFloatLE(q):d.readInt32LE(q)/2147483648}
 return {sr,data}
}
// Decoded by the lab page: the channel count, then each channel in turn.
export function pcm(file){const b=fs.readFileSync(file),f=new Float32Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),ch=f[0],n=(f.length-1)/ch|0;return Array.from({length:ch},(_,c)=>f.slice(1+c*n,1+(c+1)*n))}
export function resample(a,step){const n=a.length/step|0,o=new Float32Array(n);for(let i=0;i<n;i++){const x=i*step,j=x|0,k=x-j;o[i]=a[j]*(1-k)+(a[j+1]??0)*k}return o}
export const cut=(a,from,len)=>{const o=new Float32Array(len*RATE|0),s=from*RATE|0;for(let i=0;i<o.length;i++)o[i]=a[s+i]??0;return o}
export const peak=a=>{let m=0;for(const v of a)m=Math.max(m,Math.abs(v));return m}
// Seconds at which something loud starts.
export function onsets(a,rel=.3,gap=.4){
 const h=RATE*.004|0,top=peak(a),o=[];let prev=0,last=-9
 for(let i=0;i+h<a.length;i+=h){let m=0;for(let j=0;j<h;j++)m=Math.max(m,Math.abs(a[i+j]));if(m>top*rel&&m>prev*2.2&&i/RATE-last>gap){let j=Math.max(0,i-h);while(Math.abs(a[j])<m*.12&&j<i+h)j++;o.push(j/RATE);last=i/RATE}prev=prev*.85+m*.15}
 return o
}
export const envelope=(a,rise,hold,fall)=>{for(let i=0;i<a.length;i++){const t=i/RATE;a[i]*=Math.min(1,t/Math.max(rise,1e-5))*(t>hold?Math.exp(-(t-hold)/fall):1)*Math.min(1,(a.length-i)/(RATE*.012))}return a}
// Loudest 50 ms as ears weigh it, in dB.
export function loudness(a){const e=filter(a,'high',240,.6),w=Math.min(e.length,RATE*.05|0);let s=0,m=1e-12;for(let i=0;i<e.length;i++){s+=e[i]**2;if(i>=w)s-=e[i-w]**2;m=Math.max(m,s)}return 10*Math.log10(m/w)}
// Share of the energy in octaves from 100 Hz up, in percent.
export function tone(a){const e=[100,200,400,800,1600,3200,6400,12800].map(f=>{let s=0;for(const v of filter(a,'band',f,1.4))s+=v*v;return s}),t=e.reduce((x,y)=>x+y)||1;return e.map(v=>Math.round(1000*v/t)/10)}
