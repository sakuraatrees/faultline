// Makes the singleplayer website version. Run from anywhere: node web/build.mjs [folder]
// It copies only what is listed here, so music keys, inventories and Git history can never end up on the site.
import {readdir,readFile,writeFile,mkdir,rm,copyFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('..',import.meta.url)),out=resolve(process.argv[2]||join(root,'../faultline-singleplayer')),MARK='built.txt'
const HOST=['server.mjs','rooms.mjs','match.mjs','locker.mjs','atlas.mjs','mapwork.mjs','jukebox.mjs'],OWN=['link.mjs','host.mjs','node.mjs','site.css']
const old=existsSync(out)?await readdir(out):[]
// Everything in the folder is replaced, so it must be empty or an earlier build.
if(old.length&&!old.includes(MARK)){console.error(out+' has other files in it. Nothing was changed.');process.exit(1)}
await mkdir(out,{recursive:true})
for(const f of old)await rm(join(out,f),{recursive:true})
const trailer=existsSync(join(root,'web/trailer.mp4'))
for(const f of await readdir(join(root,'public')))if(!/^_/.test(f)&&f!=='link.mjs'&&!(trailer&&f==='faultline-trailer.mp4'))await copyFile(join(root,'public',f),join(out,f))
if(trailer)await copyFile(join(root,'web/trailer.mp4'),join(out,'faultline-trailer.mp4'))
for(const f of OWN)await copyFile(join(root,'web',f),join(out,f))
// The site is flat, and Node's parts come from node.mjs.
for(const f of HOST)await writeFile(join(out,f),(await readFile(join(root,f),'utf8')).replaceAll("'./public/","'./").replace(/from '(node:[^']+|\.\/socket\.cjs)'/g,"from './node.mjs'"))
const page=await readFile(join(out,'index.html'),'utf8'),swap=page.replace('</head>','<link rel="stylesheet" href="../../nav.css"><link rel="stylesheet" href="site.css">\n</head>').replace('<script type="module"','<script src="../../nav.js"></script>\n<script type="module"')
if(!/site\.css/.test(swap)||!/nav\.js/.test(swap))throw Error('index.html changed shape, so the site menu could not be added.')
await writeFile(join(out,'index.html'),swap)
await mkdir(join(out,'licenses'));for(const f of await readdir(join(root,'licenses')))await copyFile(join(root,'licenses',f),join(out,'licenses',f))
await writeFile(join(out,MARK),'Made by web/build.mjs in the Faultline project. Change the game there, not here.\n')
console.log('Website version ready in '+out)
