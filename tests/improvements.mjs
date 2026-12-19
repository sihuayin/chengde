import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {unzipSync,strFromU8,zipSync,strToU8} from 'fflate'
import {launch} from './browser.mjs'

const server=createServer(async(req,res)=>{
 try{
  const entry=/^\/chengde\/([a-z0-9.-]*)$/i.exec(req.url.split('?')[0])
  if(!entry)throw Error()
  const name=entry[1]||'index.html'
  const type={html:'text/html; charset=utf-8',css:'text/css',js:'text/javascript',webp:'image/webp',zip:'application/zip'}
  res.setHeader('Content-Type',type[name.split('.').at(-1)]||'text/plain')
  res.end(await readFile('dist/pages/'+name))
 }catch{res.writeHead(404).end()}
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const site='http://127.0.0.1:'+server.address().port+'/chengde/'
const hosted=process.env.GITHUB_ACTIONS==='true'
const headless=hosted?['--use-angle=swiftshader']:undefined
const view=hosted?{width:960,height:620}:{width:1280,height:720}
const options={reducedMotion:'reduce',viewport:view}
function watch(page,errors){
 page.setDefaultTimeout(hosted?90000:30000)
 page.on('pageerror',error=>errors.push(error.message))
}
const waitReady=p=>p.waitForSelector('body.ready',{state:'attached',timeout:90000})
const click=(p,s)=>p.locator(s).click()
const feedback=(p,text)=>p.locator('#planFeedback').filter({hasText:text}).waitFor()
const library=async p=>{await click(p,'#openBook');await click(p,'#library')}
const download=async(p,s)=>{
 const event=p.waitForEvent('download')
 await click(p,s)
 return readFile(await (await event).path())
}
const loadNotes=(p,route,stars=[])=>p.setInputFiles('#importFile',{
 name:'traveller.json',mimeType:'application/json',
 buffer:Buffer.from(JSON.stringify({type:'chengde-tour',version:1,route,stars,seen:[]}))
})
const journal=()=>JSON.parse(localStorage.getItem('chengde.journal.1'))
async function tabs(browser,errors){
 const started=Date.now(),context=await browser.newContext(options)
 const page=await context.newPage()
 watch(page,errors)
 await page.goto(site+'?data=lite');await waitReady(page);await click(page,'#skipIntro')
 await page.selectOption('#places128','5');await click(page,'#openBook')
 // An open hand journal suspends drawing. Keep only the foreground scene
 // rendering while opening the second tab on software-rendered CI runners.
 const other=await context.newPage()
 watch(other,errors)
 await other.goto(site+'?data=lite');await waitReady(other)
 await other.selectOption('#places128','29');await click(other,'#openBook')
 await Promise.all([page,other].map(tab=>tab.locator('#bookmark').evaluate(button=>button.click())))
 // The background tab may have its animation frames suspended by Chrome.
 await other.waitForFunction(()=>JSON.parse(localStorage.getItem('chengde.journal.1')).stars.length===2,null,{polling:100})
 assert.deepEqual((await page.evaluate(journal)).stars.sort((a,b)=>a-b),[5,29])
 await other.locator('#bookmark[aria-pressed=true]').waitFor()
 await click(other,'#bookmark')
 await other.locator('#bookmark[aria-pressed=false]').waitFor()
 // Start distinct journeys in both tabs and close the older one last.
 await page.bringToFront()
 await click(page,'#library')
 await loadNotes(page,[108,109])
 await feedback(page,'已合并')
 await click(page,'#planWalk')
 await page.locator('#legTitle').filter({hasText:'行程完成'}).waitFor()
 await other.bringToFront()
 await click(other,'#library')
 await other.locator('#planWalk').waitFor()
 await click(other,'#leavePlans')
 for(const id of ['108','109']){
  await other.locator('#jList .jRow').first().getByRole('button',{name:/^移除/}).click()
  await other.waitForFunction(id=>!JSON.parse(localStorage.getItem('chengde.journal.1')).route.includes(Number(id)),id)
 }
 await click(other,'#library')
 await loadNotes(other,[5,29])
 await feedback(other,'已合并')
 await click(other,'#planWalk')
 await other.locator('#legTitle').filter({hasText:'山庄宫殿区'}).waitFor()
 await click(other,'#legEnd')
 await page.close()
 // A loaded scene is the condition under test. Waiting for the browser's
 // later load event can stall on software-rendered CI after two WebGL tabs.
 await other.reload({waitUntil:'domcontentloaded'});await waitReady(other);await library(other)
 assert.deepEqual((await other.evaluate(journal)).stars,[5])
 assert.deepEqual(JSON.parse(await download(other,'#trackFile')).route,[5,29])
 await other.locator('#planNav button').last().click()
 await other.getByText('已保存的场景轨迹 · 1 条').waitFor()
 await context.close()
 console.log('Concurrent bookmarks and separate walking records passed',Date.now()-started,'ms')
}
async function recovery(browser,errors){
 const started=Date.now(),context=await browser.newContext(options),page=await context.newPage()
 watch(page,errors)
 await page.addInitScript(()=>{
  const original=IDBDatabase.prototype.transaction
  IDBDatabase.prototype.transaction=function(names,mode,...options){
   if(window.blockJourneyWrites&&mode==='readwrite'&&Array.isArray(names)&&names.includes('journeys'))throw Error('Quota simulated')
   return original.call(this,names,mode,...options)
  }
 })
 await page.addInitScript(()=>{
  if(!localStorage.getItem('test.legacy.seeded')){
   localStorage.setItem('test.legacy.seeded','1')
   localStorage.setItem('chengde.trail.1',JSON.stringify({
    route:[108,109],step:1,arrived:true,completed:true,lines:[[[4,5,6]]]
   }))
  }
 })
 await page.goto(site+'?data=lite');await waitReady(page);await click(page,'#skipIntro')
 await library(page)
 await feedback(page,'选择主题')
 const legacy=JSON.parse(await download(page,'#trackFile'))
 assert.equal(legacy.completed,true)
 assert.deepEqual(legacy.lines,[[[4,5,6]]])
 await loadNotes(page,[108,109,3])
 await feedback(page,'已合并')
 await click(page,'#planWalk')
 await page.locator('#legTitle').filter({hasText:'已到'}).waitFor()
 await page.reload();await waitReady(page);await library(page)
 await click(page,'#walkResume')
 await page.evaluate(()=>{window.blockJourneyWrites=true})
 await page.locator('#legTitle').filter({hasText:'已到'}).waitFor()
 await click(page,'#legNext')
 await page.locator('#legNext').filter({hasText:'接驳到下一站'}).waitFor()
 await click(page,'#legNext')
 await page.locator('#legTitle').filter({hasText:'行程完成'}).waitFor()
 await page.locator('#legSave').waitFor()
 assert.equal(JSON.parse(await download(page,'#legExport')).completed,true)
 await page.evaluate(()=>{window.blockJourneyWrites=false})
 await click(page,'#legRetry')
 await page.locator('#legSave').waitFor({state:'hidden'})
 await page.reload();await waitReady(page);await library(page)
 assert.equal(await page.locator('#walkResume').isVisible(),false)
 const track=await download(page,'#trackFile'),record=JSON.parse(track)
 assert.equal(record.completed,true)
 assert.equal(record.lines.length,2)
 assert(Math.hypot(record.lines[0].at(-1)[0]-record.lines[1][0][0],record.lines[0].at(-1)[2]-record.lines[1][0][2])>35)
 const jpeg=Uint8Array.from(await page.evaluate(async()=>{
  const image=new Image()
  image.src='t5.webp';await image.decode()
  const canvas=document.createElement('canvas')
  canvas.width=200;canvas.height=112
  canvas.getContext('2d').drawImage(image,0,0,200,112)
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg'))
  return [...new Uint8Array(await blob.arrayBuffer())]
 }))
 const files={'场景轨迹.json':new Uint8Array(track),'行旅手账.json':strToU8(JSON.stringify({
  type:'chengde-tour',version:1,route:[108,109,3],stars:[5],seen:[108,109,3]
 }))}
 for(let i=0;i<13;i++)files[(1765700001000+i)+'-旅行.jpg']=jpeg
 const restore={name:'old-backup.zip',mimeType:'application/zip',buffer:Buffer.from(zipSync(files,{level:0}))}
 const fresh=await browser.newContext(options)
 const target=await fresh.newPage()
 watch(target,errors)
 await target.goto(site+'?data=lite');await waitReady(target);await click(target,'#skipIntro');await library(target)
 await loadNotes(target,[0],[29]);await feedback(target,'已合并')
 const malformed={...restore,buffer:Buffer.from(zipSync({...files,'场景轨迹.json':strToU8('{"units":"miles"}')},{level:0}))}
 await target.setInputFiles('#importFile',malformed)
 await feedback(target,'无法导入')
 await target.setInputFiles('#importFile',restore)
 await feedback(target,'已恢复 13 张照片与 1 条轨迹')
 assert.equal(await target.locator('.galleryGrid img').count(),12)
 await click(target,'#planContent button:text("更多照片")')
 await target.waitForFunction(()=>document.querySelectorAll('.galleryGrid img').length===13)
 const copy=unzipSync(await download(target,'#backupAlbum'))
 assert.equal(Object.keys(copy).filter(k=>k.endsWith('.jpg')).length,13)
 assert.deepEqual(Object.values(copy).filter(bytes=>bytes[0]===255),Array(13).fill(jpeg))
 assert.deepEqual(JSON.parse(strFromU8(copy['场景轨迹-1.json'])),record)
 const book=JSON.parse(strFromU8(copy['行旅手账.json']))
 assert.deepEqual(book.route,[0,108,109,3]);assert.deepEqual(book.stars,[29,5])
 await target.setInputFiles('#importFile',restore)
 await feedback(target,'已恢复 0 张照片与 0 条轨迹')
 await fresh.close()
 await context.close()
 assert.deepEqual(errors,[])
 console.log('Walking recovery, write retry, legacy ZIP and 13 JPEGs passed',Date.now()-started,'ms')
}
async function guide(browser,errors){
 const started=Date.now()
 const routePage=await browser.newPage(options)
 watch(routePage,errors)
 await routePage.addInitScript(()=>{
  window.longTasks=[]
  new PerformanceObserver(list=>window.longTasks.push(...list.getEntries().map(({startTime,duration})=>({startTime,duration})))).observe({type:'longtask',buffered:true})
  window.routeWorkers=0
  const WorkerClass=window.Worker
  window.Worker=class extends WorkerClass{
   postMessage(data,...options){
    if(data?.init?.heights)window.routeWorkers++
    if(data?.method==='navigate'&&window.holdNavigation){
     window.releaseNavigation=()=>this.dispatchEvent(new MessageEvent('message',{
      data:{id:data.id,result:{line:[data.ids.origin],length:123456,walk:0,start:0}}
     }))
     return
    }
    if(data?.method==='walkingOrder'&&window.holdRouteSort){
     window.releaseRouteSort=()=>this.dispatchEvent(new MessageEvent('message',{
      data:{id:data.id,result:data.ids.slice().reverse()}
     }))
     return
    }
    super.postMessage(data,...options)
   }
  }
 })
 const linkedRequests=[]
 routePage.on('request',r=>linkedRequests.push(r.url()))
 await routePage.goto(site+'guide-en-2.html#stop-10')
 await routePage.locator('#stop-10 .visit').click()
 await waitReady(routePage)
 assert.equal(await routePage.textContent('#name'),'普宁寺')
 assert.equal(await routePage.locator('#stationTextGuide').getAttribute('href'),'guide-en-2.html#stop-10')
 assert.equal(linkedRequests.some(url=>url.includes('/regions-')),false)
 await library(routePage)
 const start=await routePage.evaluate(()=>performance.now())
 await loadNotes(routePage,[5,29,45,20,44,13,30,31,28,26,27,41])
 const summary=routePage.locator('#planContent summary').filter({hasText:'步行预检 ·'})
 await summary.waitFor()
 assert.match(await summary.innerText(),/连续 2 段 · 需接驳 6 段/)
 const cold=await routePage.evaluate(start=>({elapsed:Math.round(performance.now()-start),long:window.longTasks.filter(t=>t.startTime>=start).map(t=>t.duration)}),start)
 assert.equal(await routePage.evaluate(()=>window.routeWorkers),1)
 const begin=await routePage.evaluate(()=>performance.now())
 await click(routePage,'#shortRoute')
 await routePage.getByRole('button',{name:'撤销排序'}).waitFor()
 await summary.waitFor()
 const sort=await routePage.evaluate(start=>({elapsed:Math.round(performance.now()-start),long:window.longTasks.filter(t=>t.startTime>=start).map(t=>t.duration)}),begin)
 const ordered=(await routePage.evaluate(journal)).route
 assert.equal(ordered.length,12)
 assert.match(await summary.innerText(),/连续 6 段 · 需接驳 5 段/)
 await routePage.evaluate(()=>{window.holdRouteSort=true})
 await click(routePage,'#shortRoute')
 await routePage.waitForFunction(()=>typeof window.releaseRouteSort==='function')
 await click(routePage,'#leavePlans')
 await routePage.selectOption('#jPicker','0')
 await click(routePage,'#jPlus')
 await routePage.waitForFunction(()=>JSON.parse(localStorage.getItem('chengde.journal.1')).route.length===13)
 await click(routePage,'#library')
 await summary.waitFor()
 await routePage.evaluate(()=>window.releaseRouteSort())
 assert.deepEqual((await routePage.evaluate(journal)).route,[...ordered,0])
 assert.deepEqual(errors,[])
 console.log('Background route planning, sort and cancellation passed',JSON.stringify({cold,sort}))
 await routePage.reload();await waitReady(routePage)
 assert.equal(await routePage.textContent('#name'),'普宁寺')
 await routePage.keyboard.press('n')
 await routePage.locator('#cost48').filter({hasText:/分钟|无连续路线/}).waitFor()
 await routePage.evaluate(()=>{window.holdNavigation=true})
 await click(routePage,'[data-way=walk]')
 await routePage.locator('#cost48').filter({hasText:'正在计算路线'}).waitFor()
 await routePage.waitForFunction(()=>typeof window.releaseNavigation==='function')
 await routePage.evaluate(()=>{window.holdNavigation=false})
 await routePage.locator('#results48').getByRole('button',{name:'承德南站',exact:true}).click()
 await routePage.locator('#cost48').filter({hasText:'分钟'}).waitFor()
 const newResult=await routePage.textContent('#cost48')
 await routePage.evaluate(()=>window.releaseNavigation())
 assert.equal(await routePage.textContent('#cost48'),newResult)
 assert.equal(await routePage.textContent('#destination48'),'承德南站')
 await click(routePage,'#leave48')
 linkedRequests.length=0
 await routePage.goto(site+'guide-6.html#stop--1')
 await routePage.locator('#stop--1 .visit').click()
 await routePage.locator('#name').filter({hasText:'双滦'}).waitFor()
 await routePage.waitForFunction(()=>performance.getEntriesByName('region-interactive').length>0)
 const archives=linkedRequests.filter(url=>url.endsWith('.zip'))
 assert.equal(archives.length,2)
 assert(archives.some(url=>url.includes('/district-1-')))
 assert(archives.some(url=>url.includes('/regions-')))
 await click(routePage,'#regionCity')
 await waitReady(routePage)
 assert(linkedRequests.some(url=>url.includes('/city-')))
 assert.equal(await routePage.locator('body').evaluate(body=>body.classList.contains('region-entry')),false)
 await routePage.goto(site+'?guide=6&stop=-16&lang=en')
 await routePage.locator('#name').filter({hasText:'武烈河上游'}).waitFor()
 await routePage.waitForFunction(()=>performance.getEntriesByName('region-interactive').length>0)
 assert.deepEqual(await routePage.evaluate(()=>performance.getEntriesByType('resource')
  .filter(entry=>entry.name.endsWith('.zip')).map(entry=>entry.name.split('/').at(-1).split('-').slice(0,-1).join('-')).sort()),['district-16','regions'])
 await routePage.route('**/district-1-*.zip',r=>r.fulfill({status:503}),{times:1})
 await routePage.goto(site+'?guide=6&stop=-1')
 await routePage.getByText('片区数据未能载入',{exact:false}).waitFor()
 await click(routePage,'#text-guide')
 assert.equal(new URL(routePage.url()).hash,'#stop--1')
 assert.deepEqual(errors,[])
 console.log('Bilingual guide deep links, reload and district-specific loading passed')
 await routePage.close()
 console.log('Routes and guide completed',Date.now()-started,'ms')
}
async function flatGuide(browser,errors){
 const flat=await browser.newPage({viewport:{width:390,height:844}})
 const requests=[]
 flat.on('request',r=>requests.push(r.url()))
 flat.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
 await flat.goto(site+'?guide=6&stop=-16&lang=en')
 await flat.locator('#status').filter({hasText:'未能载入'}).waitFor()
 await click(flat,'#text-guide')
 assert.equal(new URL(flat.url()).hash,'#stop--16')
 await flat.getByRole('link',{name:'简体中文'}).click()
 assert.equal(await flat.locator('html').getAttribute('lang'),'zh-CN')
 await flat.locator('.stop').last().scrollIntoViewIfNeeded()
 await flat.locator('.stop').last().getByRole('heading',{name:'武烈河上游'}).waitFor()
 await flat.getByRole('link',{name:'English'}).click()
 assert.equal(await flat.locator('html').getAttribute('lang'),'en')
 await flat.locator('.stop').last().getByRole('heading',{name:'Upper Wulie River'}).waitFor()
 assert.equal(await flat.evaluate(()=>document.documentElement.scrollWidth),390)
 assert.equal(requests.filter(u=>u.endsWith('.zip')).length,0)
 assert.deepEqual(errors,[])
 await flat.screenshot({path:'build/guide-mobile.png',fullPage:true})
 console.log('Mobile guide and language change without WebGL or scene downloads passed')
}
const modes={tabs,recovery,guide,flat:flatGuide}
const selected=process.argv.slice(2)
const errors=[]
let browser
try{
 for(const mode of selected.length?selected:Object.keys(modes)){
  const check=modes[mode]
  if(!check)throw Error('Unknown browser suite '+mode)
  browser=await launch(mode==='flat'?['--disable-webgl']:headless)
  await check(browser,errors)
  assert.deepEqual(errors,[])
  await browser.close();browser=null
 }
}finally{
 await browser?.close()
 server.close()
}
