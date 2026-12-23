import {build} from 'esbuild'
import { readFileSync as read,writeFileSync } from 'node:fs'
import sharp from 'sharp'
const b64 = path=>read(path).toString('base64')
const img = async file=>'data:image/webp;base64,'+(await sharp('assets/'+file+'.png').webp({quality:91}).toBuffer()).toString('base64')
const pieces={}
for(const color of 'wb') for(const kind of 'prnbkq'){
  pieces[color+kind] = 'data:image/svg+xml;base64,'+b64('data/'+color+kind+'.svg')
}
const licenses=['chess.js','fflate','lucide-react','react','react-dom','scheduler','@fontsource/be-vietnam-pro'].map(p=>p+'\n'+read('node_modules/'+p+'/LICENSE','utf8')).join('\n\n')
const result = await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,write:false,outdir:'tmp',
  loader:{'.woff2':'dataurl','.woff':'dataurl','.svg':'dataurl'},target:['chrome99','safari15','firefox100'],jsx:'automatic',
  define:{'process.env.NODE_ENV':'"production"', PIECES:JSON.stringify(pieces),LICENSES:JSON.stringify(licenses)}})
const code=ext=>result.outputFiles.find(f=>f.path.endsWith('.'+ext)).text
const pages = Array.from({length:120},(_,i)=>b64('data/pages/'+(i+1)+'.webp'))
const html=`<!doctype html>
<html lang="vi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ChessPath · Cờ vua từ A đến Z</title>
<link rel="icon" href="data:image/svg+xml;base64,${b64('assets/logo.svg')}">
<style>:root{--hero:url(${await img('banner')});--tiles:url(${await img('weeks')})}${code('css')}</style></head>
<body><div id="root"></div><noscript>Bạn cần bật JavaScript để mở bàn cờ.</noscript>
<script>window.sourceZip="${b64('data/CHESS.zip')}";window.bookImages=${JSON.stringify(pages)};</script>
<script>${code('js').replaceAll(/<\/script/ig,'<\\/script')}</script>
</body></html>`
writeFileSync('index.html',html)
console.log('index.html', (Buffer.byteLength(html)/1e6).toFixed(1),'MB, offline')
