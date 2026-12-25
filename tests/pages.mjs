// Smoke test the actual site or serve the generated files under the project subpath.
import {launch} from './browser.mjs'
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {once} from 'node:events'

let server
async function localSite(){
 const types={html:'text/html',css:'text/css',js:'text/javascript',zip:'application/zip',webp:'image/webp'}
 server=createServer(async(req,res)=>{
  const match=/^\/chengde\/([a-z0-9.-]*)$/i.exec(req.url.split('?')[0])
  try{
   if(!match)throw Error()
   const file=match[1]||'index.html'
   const data=await readFile('dist/pages/'+file)
   if(/-[a-f0-9]{16}\./.test(file))res.setHeader('Cache-Control','public, max-age=600')
   res.writeHead(200,{'Content-Type':types[file.split('.').at(-1)]||'text/plain'}).end(data)
  }catch{res.writeHead(404).end()}
 })
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 return 'http://127.0.0.1:'+server.address().port+'/chengde/'
}
// Hosted Linux runners render WebGL with Chrome's software backend.
const hosted=process.env.GITHUB_ACTIONS==='true'
async function measureStartup(site){
  for(const [mode,mbps] of [['standard',0],['lite',10]]){
   const samples=[]
   for(let i=0;i<5;i++){
    const cold=await launch()
    try{
     const tab=await cold.newPage({viewport:{width:1280,height:720}})
     if(mbps){
      const client=await tab.context().newCDPSession(tab)
      await client.send('Network.enable')
      await client.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:mbps*125000,uploadThroughput:1250000})
     }
     await tab.goto(site+'?data='+mode,{waitUntil:'commit'})
     await tab.waitForSelector('body.ready #cityIntro',{timeout:60000})
     samples.push(await tab.evaluate(()=>Math.round(performance.getEntriesByName('interactive')[0].startTime)))
    }finally{await cold.close()}
   }
   console.log(mode,mbps||'loopback','cold start (ms)',samples,'median',[...samples].sort((a,b)=>a-b)[2])
  }
}
function watchRendering(page,errors){
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',message=>{
  const text=message.text()
  if(/GL_INVALID|Shader Error/.test(text))errors.push(text)
 })
}
async function verify(browser,site){
 if(!process.argv[2]){
  const missing=await browser.newPage({viewport:{width:960,height:640},reducedMotion:'reduce'})
  if(hosted)missing.setDefaultTimeout(90000)
  try{
   let attempt=0,stall
   const errors=[]
   watchRendering(missing,errors)
   // Shorten just the first inactivity timer so the stalled-request case is deterministic.
   await missing.addInitScript(()=>{
    const schedule=window.setTimeout
    let first=true
    window.setTimeout=(callback,delay,...args)=>{
     if(delay===30000&&first){delay=350;first=false}
     return schedule(callback,delay,...args)
    }
   })
   const requested=[]
   missing.on('request',r=>requested.push(r.url()))
   await missing.route('**/city-*.zip',route=>{
    attempt++
    if(attempt===1){stall=route;return}
    if(attempt===2)return route.fulfill({status:503})
    if(attempt===3)return route.fulfill({body:'corrupt'})
    return route.continue()
   })
   await missing.route('**/lite-*.zip',route=>route.fulfill({status:503}),{times:1})
   await missing.goto(site+'?data=lite')
   const retry=name=>missing.locator('#status div').filter({hasText:name}).filter({has:missing.getByRole('button',{name:'重新下载'})}).last().getByRole('button',{name:'重新下载'})
   await retry('地表数据未能载入').click()
   await missing.getByText('主城数据未能载入',{exact:false}).waitFor({timeout:10000})
   await stall.abort().catch(()=>{})
   await Promise.all([missing.waitForResponse(r=>r.status()===503),retry('主城').click()])
   await retry('主城').click()
   await missing.getByText('数据校验失败',{exact:false}).waitFor()
   await retry('主城').click()
   await missing.click('#skipIntro')
   assert.equal(attempt,4)
   const count=stem=>requested.filter(u=>u.startsWith(site+stem+'-')).length
   assert.equal(count('lite'),2)
   assert.equal(count('standard'),0)
   await missing.click('#save')
   const photoWidth=()=>missing.locator('#image48').evaluate(async image=>{
    await image.decode()
    return image.naturalWidth
   })
   const original=await photoWidth()
   await missing.click('#highRes')
   await missing.waitForFunction(()=>document.getElementById('highRes').hidden)
   assert(await photoWidth()>original,'The high-resolution retake should produce a larger image')
   assert.equal(count('standard'),1)
   assert.equal(count('city'),4)
   await missing.click('#back48')
   await missing.click('#openBook')
   await missing.click('#library')
   await missing.locator('.planGrid button').filter({hasText:'走读老城'}).click()
   const summary=missing.locator('#planContent summary')
   await summary.filter({hasText:'连续 5 段 · 需接驳 0 段'}).waitFor()
   await missing.click('#shortRoute')
   await missing.getByRole('button',{name:'撤销排序'}).waitFor()
   await summary.filter({hasText:'连续 5 段 · 需接驳 0 段'}).click()
   assert.match(await missing.locator('#planContent ol li').last().innerText(),/二仙居西街 · 可步行/)
   await missing.getByRole('button',{name:'撤销排序'}).click()
   await summary.filter({hasText:'连续 5 段 · 需接驳 0 段'}).waitFor()
   await missing.click('#leavePlans');await missing.click('#leaveBook')
   await missing.click('[data-mode=region]')
   await missing.route('**/district-1-*.zip',r=>r.fulfill({status:503}),{times:1})
   await missing.click('#twin')
   await missing.getByText('片区数据未能载入',{exact:false}).waitFor()
   await Promise.all([missing.waitForResponse(r=>r.url().includes('/district-1-')&&r.status()===200),missing.click('#twin')])
   let resume
   const held=new Promise(resolve=>{resume=resolve})
   await missing.route('**/district-14-*.zip',async r=>{await held;await r.continue()},{times:1})
   const aborted=missing.waitForEvent('requestfailed',r=>r.url().includes('/district-14-'))
   await Promise.all([missing.waitForRequest('**/district-14-*.zip'),missing.getByRole('button',{name:'高新区',exact:true}).click()])
   await missing.click('#wide')
   await aborted
   resume()
   assert.equal(await missing.innerText('#name'),'承德全览')
   await Promise.all([missing.waitForResponse(r=>r.url().includes('/district-14-')&&r.ok()),
    missing.getByRole('button',{name:'高新区',exact:true}).click()])
   await missing.waitForFunction(()=>document.getElementById('english').textContent.includes('个建筑面'))
   assert.deepEqual(errors,[])
  }finally{await missing.close()}
 }
 const page=await browser.newPage({viewport:hosted?{width:960,height:620}:{width:1280,height:720}})
 if(hosted)page.setDefaultTimeout(90000)
 await page.emulateMedia({reducedMotion:'reduce'})
 const errors=[],requests=[]
 await page.addInitScript(()=>{
  const create=URL.createObjectURL,revoke=URL.revokeObjectURL
  const webp=new Map()
  URL.createObjectURL=function(blob){
   const link=create.call(this,blob)
   if(blob.type==='image/webp')webp.set(link,blob.size)
   return link
  }
  URL.revokeObjectURL=function(link){webp.delete(link);revoke.call(this,link)}
  window.webpUsage=()=>({count:webp.size,bytes:[...webp.values()].reduce((a,b)=>a+b,0)})
 })
 watchRendering(page,errors)
 page.on('request',r=>{if(r.url().startsWith('http'))requests.push(r.url())})
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')errors.push(r.url()+' '+r.failure()?.errorText)})
 page.on('dialog',async d=>{errors.push(d.message());await d.dismiss()})
 const resp=await page.goto(site+'?view=city'+(hosted?'&rev='+process.env.GITHUB_SHA:''),{waitUntil:'commit',timeout:90000})
 assert.equal(resp.status(),200)
 const waitFor=async selector=>{
  await page.waitForSelector(selector+':visible,body:not(.ready) #status:has-text("未能载入")',{timeout:process.argv[2]?900000:undefined})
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
 assert.equal(await page.locator('#places128 option').count(),131)
 const count=stem=>requests.filter(u=>u.startsWith(site+stem+'-')&&u.endsWith('.zip')).length
 assert.equal(count('city'),1)
 assert.equal(count('regions'),0)
 console.log('Main city ready',site,await page.title())
 await page.click('#cityIntro')
 await page.waitForSelector('#mapBox')
 await page.click('#leave48')
 await page.click('[data-mode=region]')
 await waitFor('#twin')
 assert.equal(count('district'),0)
 await page.click('#twin')
 assert.equal(await page.innerText('#name'),'双塔山')
 await page.waitForFunction(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/district-1-')&&r.responseEnd>0))
 await page.click('[data-mode=air]')
 await page.waitForSelector('#openBook')
 await page.click('[data-mode=region]')
 await waitFor('#twin')
 assert.equal(count('regions'),1)
 await page.click('#twin')
 await page.waitForFunction(()=>window.webpUsage().count===2)
 if(!process.argv[2]){
  const districts=page.locator('.districts button:not(#twin)')
  const ids=[0,14,13,1,15,16,12,2,10,3,7,8,11,4,9,5,6]
  const peaks=[]
  for(let lap=0;lap<(process.env.CHENGDE_DISTRICT_LAPS==='2'?2:1);lap++){
   let maxBytes=0
   for(let k=1;k<=16;k++){
    await districts.nth(k).click()
    await page.waitForFunction(id=>performance.getEntriesByType('resource').some(r=>r.name.includes('/district-'+id+'-')&&r.responseEnd>0),ids[k])
    await page.waitForFunction(()=>!document.getElementById('english').textContent.includes('正在载入'))
    const usage=await page.evaluate(()=>window.webpUsage())
    assert(usage.count<=3,'More than two district textures and the overview are retained')
    maxBytes=Math.max(maxBytes,usage.bytes)
   }
   peaks.push(maxBytes)
  }
  assert.equal(new Set(requests.filter(u=>/\/district-\d+-/.test(u))).size,16)
  const reused=await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('/district-1-')&&r.transferSize===0&&r.decodedBodySize>0))
  assert(reused,'Revisiting an evicted district should use the browser cache')
  await page.click('[data-mode=air]')
  const usage=await page.evaluate(()=>window.webpUsage())
  assert.equal(usage.count,1)
  console.log('Regional WebP Blob bytes, peak per lap and after return',peaks,usage.bytes)
 }
 assert(requests.every(u=>u.startsWith(site)))
 assert.deepEqual(errors,[])
 console.log('Map, deferred regional data, Twin Peaks and repeat entry passed')
}
const measure=process.argv.includes('--measure')
let browser
try{
 const site=measure?await localSite():process.argv[2]||await localSite()
 if(measure)await measureStartup(site)
 else{
  browser=await launch(hosted?['--use-angle=swiftshader']:undefined)
  await verify(browser,site)
 }
}finally{
 await browser?.close()
 server?.close()
}
