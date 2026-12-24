// Shared by server and browser: reads song links. A song is {src,id}, and everything else about it is
// built from that, so a pasted address is never fetched or framed as typed.
export const SOURCES={
 youtube:{name:'YouTube',site:'https://www.youtube.com/',find:q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q)},
 spotify:{name:'Spotify',site:'https://open.spotify.com/',find:q=>'https://open.spotify.com/search/'+encodeURIComponent(q)}
}
const RULES={youtube:/^[\w-]{11}$/,spotify:/^(track|album|playlist|episode)\/[A-Za-z0-9]{22}$/}
export const validSong=s=>!!s&&Object.hasOwn(RULES,s.src)&&typeof s.id==='string'&&RULES[s.src].test(s.id)
export const songUrl=s=>s.src==='youtube'?'https://www.youtube.com/watch?v='+s.id:SOURCES[s.src].site+s.id
export function readLink(text){
 text=String(text||'').trim()
 const uri=/^spotify:(track|album|playlist|episode):(\w+)$/.exec(text);let song=null
 if(uri)song={src:'spotify',id:uri[1]+'/'+uri[2]}
 else{
  let u;try{u=new URL(/^https?:\/\//i.test(text)?text:'https://'+text)}catch{return null}
  const host=u.hostname.replace(/^(www|m|music)\./,''),path=u.pathname.split('/').filter(Boolean)
  if(host==='youtu.be')song={src:'youtube',id:path[0]}
  else if(host==='youtube.com')song={src:'youtube',id:u.searchParams.get('v')||(['shorts','embed','live'].includes(path[0])?path[1]:'')}
  else if(host==='open.spotify.com'){if(/^intl-/.test(path[0]))path.shift();song={src:'spotify',id:path.slice(0,2).join('/')}}
 }
 return validSong(song)?song:null
}
