// Spotify's player script needs a looser security policy than the game allows, so it runs in this small
// page of its own, framed by the music panel. They talk through messages.
import {validSong} from './songs.mjs'
const id=location.hash.slice(1),tell=k=>parent.postMessage({spotify:k},location.origin)
if(validSong({src:'spotify',id})){
 window.onSpotifyIframeApiReady=api=>api.createController(document.getElementById('box'),{uri:'spotify:'+id.replace('/',':'),width:'100%',height:152},c=>{
  let near=false
  c.addListener('ready',()=>{tell('ready');c.play()})
  // Spotify has no ending event, so a stop right at the end counts as one.
  c.addListener('playback_update',({data:d})=>{if(!d.isPaused){tell('playing');near=d.duration>0&&d.position>d.duration-1600}else if(near){near=false;tell('end')}})
  addEventListener('message',e=>{if(e.origin===location.origin&&['resume','pause','restart'].includes(e.data?.do))c[e.data.do]()})
 })
 const s=document.createElement('script');s.src='https://open.spotify.com/embed/iframe-api/v1';s.onerror=()=>tell('offline');document.head.append(s)
}
