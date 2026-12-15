// Use the same camera and timing harness from V248 in both built trees.
import {launch} from './browser.mjs'
import fs from 'node:fs'
import {resolve} from 'node:path'
const old=resolve(process.argv[2]),root=process.cwd()
if(!fs.readFileSync(resolve(old,'src/cinema/probe.js')).equals(fs.readFileSync('src/cinema/probe.js')))throw Error('Timing harness differs')
const prior=fs.readFileSync(resolve(old,'build/bundle.js'))
const current=fs.readFileSync('build/bundle.js')
fs.mkdirSync('build/paired',{recursive:true})
for(const w of [1280,1920])for(const [k,v] of [248,348,348,248].entries()){
 const browser=await launch(),base=v===248?old:root
 try{
  const errors=[]
  const page=await browser.newPage({viewport:{width:w,height:w*9/16}})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  let stats
  await page.route('http://127.0.0.1:8948/**',route=>{
   const req=route.request(),file=new URL(req.url()).pathname.slice(1)
   if(req.method()==='POST'){
    if(file.startsWith('metrics/'))stats=JSON.parse(req.postDataBuffer())
    return route.fulfill({status:204})
   }
   if(file==='favicon.ico')return route.fulfill({status:204})
   if(file==='bundle.js')return route.fulfill({contentType:'text/javascript',body:v===248?prior:current})
   return route.fulfill({path:resolve(base,file==='index.html'?'src':'assets',file)})
  })
  await page.goto('http://127.0.0.1:8948/index.html?probe=v'+v+'&width='+w)
  await page.waitForFunction(()=>/输出完成|未能载入/.test(document.getElementById('status').textContent),null,{timeout:120000})
  if(errors.length)throw Error(errors[0])
  if(stats?.w!==w||stats.data.length!==18)throw Error('Incomplete sample')
  fs.writeFileSync('build/paired/'+w+'-'+k+'-v'+v+'.json',JSON.stringify(stats))
  const a=stats.data.map(r=>r.fps).sort((a,b)=>a-b)
  console.log(w,v,'median',(a[8]+a[9])/2,'worst',a[0])
 }finally{await browser.close()}
}
