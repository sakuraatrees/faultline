// Serves a page that decodes the source recordings and encodes the finished mixes, since browsers can do both.
// node tools/sound/lab.mjs <work folder>, then open http://localhost:8799
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const S=process.argv[2].replace(/\\/g,'/').replace(/\/$/,''),OUT=new URL('../../public/',import.meta.url)
const walk=d=>fs.existsSync(d)?fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(d+'/'+e.name):[d+'/'+e.name]):[]
const json=(r,v)=>{r.setHeader('content-type','application/json');r.end(JSON.stringify(v))}
http.createServer((q,r)=>{
 const u=path.posix.normalize(decodeURIComponent(q.url.split('?')[0]))
 if(q.method==='POST'){
  const m=/^\/(pcm|public)\/([\w.-]+)$/.exec(u);if(!m||q.headers.origin&&q.headers.origin!=='http://'+q.headers.host){r.statusCode=400;return r.end()}
  const a=[];q.on('data',d=>a.push(d)).on('end',()=>{if(m[1]==='pcm')fs.mkdirSync(S+'/pcm',{recursive:true});fs.writeFileSync(m[1]==='pcm'?S+'/pcm/'+m[2]:new URL(m[2],OUT),Buffer.concat(a));r.end('ok')});return
 }
 if(u==='/'){r.setHeader('content-type','text/html');return r.end(fs.readFileSync(new URL('lab.html',import.meta.url)))}
 if(u==='/sources')return json(r,walk(S).filter(f=>/\.(ogg|mp3|wav)$/i.test(f)&&!f.includes('Prepared SFX Library')).map(f=>f.slice(S.length)))
 if(u==='/mixes')return json(r,walk(S+'/mix').filter(f=>f.endsWith('.f32')).map(f=>path.basename(f,'.f32')))
 try{r.end(fs.readFileSync(S+u))}catch{r.statusCode=404;r.end()}
}).listen(8799,'127.0.0.1',()=>console.log('http://localhost:8799'))
