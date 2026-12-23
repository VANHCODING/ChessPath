import http from 'node:http'
import {createReadStream} from 'node:fs'
const port = Number(process.env.PORT || 4173)
http.createServer((req,res)=>{
  if (!['/','/index.html'].includes(req.url.split('?')[0])) return res.writeHead(404).end()
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-cache'})
  createReadStream('index.html').pipe(res)
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port))
