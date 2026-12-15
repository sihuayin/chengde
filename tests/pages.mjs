// Smoke test the actual site or serve the generated files under the project subpath.
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'

let server
async function localSite(){
 const types={html:'text/html',js:'text/javascript',zip:'application/zip',webp:'image/webp'}
 server=createServer(async(req,res)=>{
  const match=/^\/chengde\/([a-z0-9.-]*)$/i.exec(req.url.split('?')[0])
  try{
   if(!match)throw Error()
   const file=match[1]||'index.html'
   const data=await readFile('dist/pages/'+file)
   res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]||'text/plain'}).end(data)
  }catch{res.writeHead(404).end()}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return 'http://127.0.0.1:'+server.address().port+'/chengde/'
}
// Hosted Linux runners render WebGL with Chrome's software backend.
const hosted=process.env.GITHUB_ACTIONS==='true'
const browser=await launch(hosted?['--use-angle=swiftshader']:undefined)
try{
 if(hosted)assert(process.argv[2],'Missing deployed Pages URL')
 const site=process.argv[2]||await localSite()
 if(!process.argv[2]){
  const missing=await browser.newPage()
  try{
   await missing.route('**/city-*.zip',route=>route.fulfill({status:503}))
   await missing.goto(site)
   await missing.getByText('主城数据未能载入',{exact:false}).waitFor({timeout:10000})
  }finally{await missing.close()}
 }
 const page=await browser.newPage({viewport:hosted?{width:960,height:620}:{width:1280,height:720}})
 const errors=[],requests=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText)})
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 const resp=await page.goto(site+'?view=city'+(hosted?'&rev='+process.env.GITHUB_SHA:''),{waitUntil:'commit',timeout:90000})
 assert.equal(resp.status(),200)
 const waitFor=async selector=>{
  await page.waitForSelector(selector+':visible,body:not(.ready) #status:has-text("未能载入")',{timeout:process.argv[2]?900000:30000})
  assert.equal(await page.locator('#status').isVisible(),false,await page.textContent('#status'))
 }
 if(process.argv[2]){
  const progress=setInterval(async()=>{
   try{if(await page.locator('#status').isVisible())console.log(await page.textContent('#status'))}catch{}
  },15000)
  progress.unref()
 }
 await waitFor('#cityIntro')
 assert.equal(await page.textContent('#variant48'),'在线版')
 assert.equal(await page.textContent('#level span'),'自动')
 assert.equal(await page.locator('#places128 option').count(),120)
 const count=stem=>requests.filter(u=>u.startsWith(site+stem+'-')&&u.endsWith('.zip')).length
 assert.equal(count('city'),1)
 assert.equal(count('regions'),0)
 console.log('Main city ready',site,await page.title())
 await page.click('#cityIntro')
 await page.waitForSelector('#mapBox')
 await page.click('#leave48')
 await page.click('[data-mode=region]')
 await waitFor('#twin')
 await page.click('#twin')
 assert.equal(await page.innerText('#name'),'双塔山')
 await page.click('[data-mode=air]')
 await page.waitForSelector('#openBook')
 await page.click('[data-mode=region]')
 await waitFor('#twin')
 assert.equal(count('regions'),1)
 assert(requests.every(u=>u.startsWith(site)))
 assert.deepEqual(errors,[])
 console.log('Map, deferred regional data, Twin Peaks and repeat entry passed')
}finally{
 await browser.close()
 server?.close()
}
