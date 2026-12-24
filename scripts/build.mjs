import {build} from 'esbuild'
import { readFileSync as read,writeFileSync,mkdirSync } from 'node:fs'
import sharp from 'sharp'
import {deflateSync} from 'fflate'
const site=process.argv.includes('--site')
const output=site?'output/site/index.html':'index.html'
const b64 = path=>read(path).toString('base64')
const img = async (file,width)=>'data:image/webp;base64,'+(await sharp('assets/'+file+'.png').resize({width,withoutEnlargement:true}).webp({quality:82,effort:6}).toBuffer()).toString('base64')
const pieces={}
for(const color of 'wb') for(const kind of 'prnbkq'){
  pieces[color+kind] = 'data:image/svg+xml;base64,'+b64('data/'+color+kind+'.svg')
}
function slimItem(x,hasFiles){
  const o={
    id:x.id,type:x.type,title:x.title,fen:x.fen,question:x.question,
    lines:x.lines.map((l,li)=>({
      fork:l.fork,
      moves:l.moves.map(m=>{
        const mv={uci:m.uci,san:m.san}
        if(m.note&&!(x.type==='puzzle'&&li===0)) mv.note=m.note
        return mv
      })
    }))
  }
  if(x.week!=null) o.week=x.week
  if(x.num!=null) o.num=x.num
  if(x.level!=null) o.level=x.level
  if(x.group) o.group=x.group
  if(x.explanation) o.explanation=x.explanation
  if(x.why) o.why=x.why
  if(x.reference) o.reference=x.reference
  if(hasFiles){
    if(x.file) o.file=x.file
    if(x.promptFile) o.promptFile=x.promptFile
  }
  const head={}
  if(x.type==='game'){
    for(const k of ['White','Black','Site','Date','Result']) if(x.head?.[k]) head[k]=x.head[k]
  }
  if(x.head?.Source) head.Source=x.head.Source
  if(Object.keys(head).length) o.head=head
  return o
}
const woff2Only={
  name:'woff2-only',
  setup(b){
    b.onLoad({filter:/@fontsource[\\/]+be-vietnam-pro[\\/]+\d+\.css$/},args=>({
      contents:read(args.path,'utf8').replace(/,\s*url\([^)]+\.woff\)\s*format\(['"]woff['"]\)/g,''),
      loader:'css',
      resolveDir:args.path.replace(/[\\/][^\\/]+$/,'')
    }))
  }
}
const slimCourse={
  name:'slim-course',
  setup(b){
    b.onLoad({filter:/[\\/]data[\\/]course\.json$/},args=>{
      const raw=JSON.parse(read(args.path,'utf8'))
      const hasFiles=!site
      const slim={
        weeks:raw.weeks.map(w=>({...w,items:w.items.map(x=>slimItem(x,hasFiles))})),
        games:raw.games.map(x=>slimItem(x,hasFiles)),
        extra:raw.extra.map(x=>slimItem(x,hasFiles)),
        sets:raw.sets.map(s=>hasFiles?s:{n:s.n,ids:s.ids,prompt:s.prompt}),
        csv:raw.csv
      }
      const packed=Buffer.from(deflateSync(Buffer.from(JSON.stringify(slim)),{level:9})).toString('base64')
      return {contents:`import {inflateSync} from 'fflate'
        const data=atob('${packed}')
        const bytes=new Uint8Array(data.length)
        for(let i=0;i<data.length;i++) bytes[i]=data.charCodeAt(i)
        export default JSON.parse(new TextDecoder().decode(inflateSync(bytes)))`,loader:'js',resolveDir:process.cwd()}
    })
  }
}
const licenses=['chess.js','fflate','lucide-react','react','react-dom','scheduler','@fontsource/be-vietnam-pro'].map(p=>p+'\n'+read('node_modules/'+p+'/LICENSE','utf8')).join('\n\n')
const result = await build({entryPoints:['src/main.jsx'],bundle:true,minify:true,write:false,outdir:'tmp',
  plugins:[woff2Only,slimCourse],
  loader:{'.woff2':'dataurl','.woff':'dataurl','.svg':'dataurl'},target:['chrome99','safari15','firefox100'],jsx:'automatic',
  define:{HAS_FILES:JSON.stringify(!site),'process.env.NODE_ENV':'"production"', PIECES:JSON.stringify(pieces),LICENSES:JSON.stringify(licenses)}})
const code=ext=>result.outputFiles.find(f=>f.path.endsWith('.'+ext)).text
const [banner,tiles]=await Promise.all([img('banner',1440),img('weeks',720)])
if(site) mkdirSync('output/site',{recursive:true})
const html=`<!doctype html>
<html lang="vi"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>ChessPath · Cờ vua từ A đến Z</title>
<link rel="icon" href="data:image/svg+xml;base64,${b64('assets/logo.svg')}">
<style>:root{--hero:url(${banner});--tiles:url(${tiles})}${code('css')}</style></head>
<body><div id="root"></div><noscript>Bạn cần bật JavaScript để mở bàn cờ.</noscript>
${site?'':'<script>window.sourceZip="'+b64('data/CHESS.zip')+'";</script>'}
<script>${code('js').replaceAll(/<\/script/ig,'<\\/script')}</script>
</body></html>`
writeFileSync(output,html)
console.log(output, (Buffer.byteLength(html)/1e6).toFixed(2),'MB')
