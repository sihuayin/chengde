// Keep the production entry point free of test-only globals. Use the development page in an isolated browser.
import {launch} from './browser.mjs'
import fs from 'node:fs'
import {resolve} from 'node:path'
const version=JSON.parse(fs.readFileSync('package.json')).version.split('.')[0]
const tier=+(process.argv[3]||1),id='v'+version, width=+(process.argv[2]||1280), key=id+'-'+width+(tier===1?'':'-tier'+tier)
const capture=process.argv[4]==='gallery',dir=capture?'build/gallery/frames':'build/'+key
fs.mkdirSync(dir,{recursive:true})
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width,height:width*9/16}})
 const errors=[]
 let verified=false
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.route('http://127.0.0.1:8948/**',route=>{
   const req=route.request(),path=new URL(req.url()).pathname.slice(1)
   if(req.method()==='POST'){
     if(path==='check-routes'){
       const paths=JSON.parse(req.postDataBuffer())
       const expected=JSON.parse(fs.readFileSync('assets/paths-test.json'))
       const matches=paths.length===expected.length&&paths.every((p,i)=>{
         const q=expected[i]
         return p.id===q.id&&p.kind===q.kind&&p.w===q.w&&p.points.length===q.points.length&&
           p.points.every((point,j)=>point.length===3&&point.every((v,k)=>Math.abs(v-q.points[j][k])<1e-5))
       })
       if(!matches)errors.push('Browser roads do not match paths-test.json')
       else {verified=true;console.log('Verified',paths.length,'road geometries against paths-test.json')}
     }
     if(path.startsWith('frames/'))fs.writeFileSync(dir+'/'+path.split('/').at(-1),req.postDataBuffer())
     if(path.startsWith('metrics/'))fs.writeFileSync(dir+'/metrics.json',req.postDataBuffer())
     return route.fulfill({status:204})
   }
   if(path==='index.html')return route.fulfill({contentType:'text/html',body:fs.readFileSync('src/index.html','utf8').replaceAll('@VERSION@',version)})
   if(path==='favicon.ico')return route.fulfill({status:204})
   return route.fulfill({path:resolve(path==='bundle.js'?'build':'assets',path)})
 })
 const queries=capture?['check&validate&w=1920&len=100&steps=1&from=40&tier=1','stills']:['probe='+id+'&width='+width+'&tier='+tier]
 for(const params of queries){
 await page.goto('http://127.0.0.1:8948/index.html?'+params)
 await page.waitForFunction(()=>/输出完成|片区预览完成|未能载入/.test(document.getElementById('status').textContent),null,{timeout:120000})
 if(errors.length)throw Error(errors[0])
 if(capture&&!verified)throw Error('Missing road verification')
 if(capture){console.log(params,fs.readdirSync(dir).length);continue}
 const {data}=JSON.parse(fs.readFileSync(dir+'/metrics.json'))
 const sorted=data.map(r=>r.fps).sort((a,b)=>a-b)
 console.log(key,'median',(sorted[8]+sorted[9])/2,'memory',data.at(-1).bufferMiB,'worst',sorted[0])
 }
}finally{await browser.close()}
