// The menu's music panel. Songs play in each platform's own embedded player, which is removed when a
// match starts. Their scripts load only once a song is chosen. Closing the panel hides the player. Spotify
// plays on, but YouTube's rules only let a video play in view, so the usual menu music takes over until it reopens.
import {$,icon} from './ui.mjs'
import {SOURCES,readLink,songUrl,validSong} from './songs.mjs'
const scripts={}
function script(src,ready){
 return scripts[src]??=new Promise((ok,no)=>{
  const s=document.createElement('script');s.src=src;ready?.(ok);s.onload=()=>{if(!ready)ok()};s.onerror=()=>{delete scripts[src];s.remove();no(Error('offline'))};document.head.append(s);setTimeout(()=>no(Error('slow')),12000)
 })
}
// Each returns {play,pause,volume,remove}. tell(name) reports playing, end and error.
const players={
 async youtube(box,song,vol,tell){
  await script('https://www.youtube.com/iframe_api',ok=>{window.onYouTubeIframeAPIReady=()=>ok()})
  const el=document.createElement('div');box.append(el)
  return new Promise(ok=>{
   const p=new window.YT.Player(el,{width:'100%',height:'200',videoId:song.id,playerVars:{autoplay:1,playsinline:1,rel:0,origin:location.origin},events:{
    onReady:()=>{p.setVolume(vol());p.playVideo();ok({play:()=>p.playVideo(),pause:()=>p.pauseVideo(),volume:v=>p.setVolume(v),again:()=>{p.seekTo(0);p.playVideo()},remove:()=>p.destroy()})},
    onStateChange:e=>{if(e.data===1)tell('playing');if(e.data===0)tell('end')},onError:()=>tell('error')}})
  })
 },
 spotify(box,song,vol,tell){
  const f=document.createElement('iframe');f.allow='autoplay; encrypted-media; fullscreen';f.title='Spotify player';f.height=152;f.src='spotify.html#'+song.id
  return new Promise((ok,no)=>{
   const hear=e=>{
    if(e.origin!==location.origin||e.source!==f.contentWindow||!e.data?.spotify)return
    const k=e.data.spotify,say=what=>f.contentWindow?.postMessage({do:what},location.origin)
    if(k==='ready')ok({play:()=>say('resume'),pause:()=>say('pause'),volume(){},again:()=>say('restart'),remove(){removeEventListener('message',hear);f.remove()}})
    else if(k==='offline')no(Error(k));else tell(k)
   }
   addEventListener('message',hear);setTimeout(()=>no(Error('slow')),12000);box.append(f)
  })
 }
}
export class Tunes{
 // o: send, toast, volume() 0-100, save(song,recent), restart() when the choice changes, wake() when the panel opens or closes, playing()
 constructor(o,song,recent){
  Object.assign(this,o);this.song=validSong(song)?song:null;this.recent=(Array.isArray(recent)?recent:[]).filter(validSong).slice(0,8);this.src=this.song?.src||'youtube';this.list=null;this.note='';this.turn=0;this.shown=false
  for(const [id,s] of Object.entries(SOURCES)){const b=document.createElement('button');b.textContent=s.name;b.dataset.src=id;b.onclick=()=>{this.src=id;this.list=null;this.note='';this.draw();if($('tuneQuery').value.trim()&&!readLink($('tuneQuery').value))this.find()};$('tuneTabs').append(b)}
  $('tunesOpen').onclick=()=>this.open(!this.shown);$('tunesClose').onclick=()=>this.open(false)
  $('tuneForm').onsubmit=e=>{e.preventDefault();this.find()}
  $('tuneQuery').oninput=()=>{if(!$('tuneQuery').value.trim()){this.list=null;this.note='';this.draw()}}
  $('tuneOff').onclick=()=>this.choose(null)
  $('tunes').addEventListener('keydown',e=>{e.stopPropagation();if(e.code==='Escape')this.open(false)})
  this.draw()
 }
 // Whether the chosen song may play right now.
 get heard(){return !!this.song&&(this.shown||this.song.src!=='youtube')}
 open(on){
  this.shown=on;$('tunes').classList.toggle('shut',!on);$('tunesOpen').setAttribute('aria-expanded',on);this.draw()
  if(this.song&&!this.heard)this.pause()
  this.wake();$(on?'tuneQuery':'tunesOpen').focus()
 }
 find(){
  const q=$('tuneQuery').value.trim();if(!q)return
  const link=readLink(q);this.list=null
  if(link){this.src=link.src;this.note='Looking it up';this.want=link.src+link.id;this.send({type:'song',link:songUrl(link)})}
  else if(/^https?:\/\//i.test(q))this.note='That link can\'t be played here. Use the full address of a song on YouTube or Spotify.'
  else{this.note='Searching';this.want=this.src+q;this.send({type:'songs',src:this.src,q})}
  this.draw()
 }
 // Answers from the host.
 named(m){if(this.want!==m.src+m.id)return;this.want='';if(m.error){this.note='That song is private or no longer there.';this.draw();return}$('tuneQuery').value='';this.note='';this.choose({src:m.src,id:m.id,title:m.title,by:m.by,art:m.art})}
 found(m){
  if(this.want!==m.src+m.q)return
  this.want='';this.list=m.list||null;const name=SOURCES[m.src].name;this.ask=m.error?m.q:''
  this.note=m.error==='setup'?name+' search isn\'t set up on this host yet. Find the song on '+name+', then paste its link above.':m.error==='limit'?name+' has no searches left for now. You can still paste a link.':m.error?name+' didn\'t answer. Try again, or paste a link.':m.list.length?'':'Nothing found.'
  this.draw()
 }
 choose(song){
  this.stop();this.song=song;if(song)this.recent=[song,...this.recent.filter(s=>s.src+s.id!==song.src+song.id)].slice(0,8)
  this.save(song,this.recent);this.draw();this.restart()
 }
 // Starts the chosen song, or wakes it if it is already loaded.
 async start(){
  if(this.player){this.player.play();return}
  if(this.loading||!this.song)return
  this.loading=true;const turn=++this.turn,song=this.song
  const tell=k=>{
   if(turn!==this.turn)return
   if(k==='playing'){clearTimeout(this.rest);if(this.heard)this.playing();else this.player?.pause()}
   if(k==='end'){clearTimeout(this.rest);this.rest=setTimeout(()=>{if(turn===this.turn&&this.heard)this.player?.again()},1000)}
   if(k==='error')this.fail(SOURCES[song.src].name+' won\'t play that song here. Pick another.')
  }
  try{
   const p=await players[song.src]($('tunePlayer'),song,this.volume,tell)
   if(turn!==this.turn){try{p.remove()}catch{}return}
   this.player=p;this.loading=false;if(!this.heard)p.pause()
  }catch(e){if(turn===this.turn)this.fail('Couldn\'t reach '+SOURCES[song.src].name+'. Check your internet connection.')}
 }
 fail(text){this.toast(text,4500);this.stop();this.song=null;this.draw();this.restart()}
 pause(){this.player?.pause()}
 level(v){this.player?.volume(v)}
 stop(){this.turn++;this.loading=false;clearTimeout(this.rest);try{this.player?.remove()}catch{}this.player=null;$('tunePlayer').replaceChildren()}
 row(s){
  const b=document.createElement('button');b.className='tune';if(this.song&&s.src+s.id===this.song.src+this.song.id)b.setAttribute('aria-current','true')
  const pic=document.createElement(s.art?'img':'span');if(s.art){pic.src=s.art;pic.alt='';pic.loading='lazy'}
  const words=document.createElement('span'),t=document.createElement('b'),by=document.createElement('small');t.textContent=s.title||'Untitled';by.textContent=[s.by,SOURCES[s.src].name].filter(Boolean).join('  /  ');words.append(t,by);b.append(pic,words);b.onclick=()=>this.choose(s);return b
 }
 draw(){
  const s=this.song;$('tunes').classList.toggle('on',!!s);document.body.classList.toggle('tuned',!!s&&this.shown)
  if(s){$('tuneName').textContent=s.title||SOURCES[s.src].name+' song';$('tuneBy').textContent=(s.by?s.by+' on ':'')+SOURCES[s.src].name;$('tuneBy').href=songUrl(s);$('tuneTip').textContent=s.src==='spotify'?'Keeps playing when you close this. You get a preview unless you\'re signed in to Spotify, and the volume slider has no effect.':'YouTube only allows videos to play in view, so closing this brings back the usual music.'}
  for(const b of $('tuneTabs').children)b.setAttribute('aria-pressed',b.dataset.src===this.src)
  const name=SOURCES[this.src].name,show=this.list||(this.note?[]:this.recent)
  $('tuneQuery').placeholder='Search '+name+' or paste a link'
  $('tuneNote').textContent=this.note||(this.list?'Results from '+name:show.length?'Played before':'Pick a song to replace the menu music. It stops when a match starts.')
  $('tuneSite').hidden=!this.ask||!this.note;$('tuneSite').textContent='Open '+name;$('tuneSite').href=SOURCES[this.src].find(this.ask||'')
  $('tuneList').replaceChildren(...show.map(s=>this.row(s)))
 }
}
