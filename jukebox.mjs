// Song search for the menu's music panel, using each platform's official API. The host's keys live in
// music.json and stay on this PC: browsers only ever receive titles, artists, pictures and song ids.
import {readFile} from 'node:fs/promises'
import {SOURCES,validSong,readLink,songUrl} from './public/songs.mjs'
const HOUR=36e5,text=(s,n=140)=>String(s??'').slice(0,n),art=u=>/^https:\/\//.test(u||'')?u:''
const plain=s=>text(s).replace(/&(amp|lt|gt|quot|#39);/g,(_,k)=>({amp:'&',lt:'<',gt:'>',quot:'"','#39':"'"})[k])
export class Jukebox{
 constructor(file,get=fetch){Object.assign(this,{file,get,seen:new Map(),tokens:{},busy:0})}
 // Read each time, so keys can be added while the host is running.
 async keys(){try{return JSON.parse((await readFile(this.file,'utf8')).replace(/^\uFEFF/,''))||{}}catch{return {}}}
 async json(url,options={}){
  const r=await this.get(url,{...options,signal:AbortSignal.timeout(7000)});if(!r.ok)throw Object.assign(Error('HTTP '+r.status),{status:r.status});return r.json()
 }
 async token(src,url,id,secret){
  const t=this.tokens[src];if(t&&t.id===id&&t.until>Date.now())return t.value
  const m=await this.json(url,{method:'POST',headers:{Authorization:'Basic '+Buffer.from(id+':'+secret).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials'})
  this.tokens[src]={id,value:m.access_token,until:Date.now()+(m.expires_in||3600)*1000-60000};return m.access_token
 }
 async ask(src,q,k){
  const e=encodeURIComponent(q)
  if(src==='youtube'){
   const m=await this.json('https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoEmbeddable=true&maxResults=10&q='+e+'&key='+encodeURIComponent(k.youtubeKey))
   return m.items.map(v=>({id:v.id.videoId,title:plain(v.snippet.title),by:plain(v.snippet.channelTitle),art:art(v.snippet.thumbnails?.medium?.url)}))
  }
  const t=await this.token(src,'https://accounts.spotify.com/api/token',k.spotifyId,k.spotifySecret),m=await this.json('https://api.spotify.com/v1/search?type=track&limit=10&q='+e,{headers:{Authorization:'Bearer '+t}})
  return m.tracks.items.map(v=>({id:'track/'+v.id,title:text(v.name),by:text(v.artists.map(a=>a.name).join(', ')),art:art(v.album?.images?.at(-1)?.url)}))
 }
 // Answers are kept for an hour, because the free daily search allowance is small.
 async cached(key,make){
  const old=this.seen.get(key);if(old&&old.until>Date.now())return old.value
  if(this.busy>=6)throw Error('busy')
  this.busy++;try{const value=await make();if(this.seen.size>300)this.seen.delete(this.seen.keys().next().value);this.seen.set(key,{value,until:Date.now()+HOUR});return value}finally{this.busy--}
 }
 async search(src,q){
  if(!Object.hasOwn(SOURCES,src)||typeof q!=='string'||!(q=q.trim().slice(0,100)))return null
  const k=await this.keys(),ready={youtube:k.youtubeKey,spotify:k.spotifyId&&k.spotifySecret}[src]
  if(!ready)return {src,q,error:'setup'}
  try{return {src,q,list:(await this.cached(src+q.toLowerCase(),()=>this.ask(src,q,k))).map(s=>({src,...s})).filter(validSong)}}
  catch(e){if(e.status===401)delete this.tokens[src];console.error('Song search on '+src+' failed: '+e.message);return {src,q,error:[403,429].includes(e.status)?'limit':'failed'}}
 }
 // The name of a pasted link, from the platforms' public oEmbed pages. No key needed.
 async name(link){
  const song=typeof link==='string'&&link.length<500?readLink(link):null;if(!song)return null
  const at={youtube:'https://www.youtube.com/oembed?format=json&url=',spotify:'https://open.spotify.com/oembed?url='}[song.src]
  try{const m=await this.cached(song.src+'/'+song.id,()=>this.json(at+encodeURIComponent(songUrl(song))));return {...song,title:text(m.title),by:text(m.author_name),art:art(m.thumbnail_url)}}
  catch(e){return [400,401,403,404].includes(e.status)?{...song,error:'missing'}:{...song,title:SOURCES[song.src].name+' song',by:'',art:''}}
 }
}
