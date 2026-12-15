import {launch,visit} from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const {page,errors}=await visit(browser,process.argv[2]||'build/preview.html',1920,1080)
 await page.click('#skipIntro')
 await page.click('#level') // auto to high
 const level=await page.innerText('#level')
 const run=async(ms)=>page.evaluate(ms=>new Promise(ok=>{
  const start=performance.now(),frames=[]
  let last=start
  function tick(now){
   if(now-last>0)frames.push(now-last)
   last=now
   if(now-start<ms)return requestAnimationFrame(tick)
   frames.sort((a,b)=>a-b)
   ok({fps:frames.length*1000/(now-start),p95:frames[Math.ceil(frames.length*.95)-1],max:frames.at(-1),over50:frames.filter(v=>v>50).length,frames:frames.length,heap:performance.memory?.usedJSHeapSize})
  }
  requestAnimationFrame(tick)
 }),ms)
 const data=[]
 for(let i=0;i<2;i++)for(const id of [41,7,52,45,8,3]){
  await page.selectOption('#places128',String(id))
  data.push({id,...await run(2600)})
 }
 await page.click('#openBook');await page.click('#jHome');await page.click('#driveIntro')
 await page.keyboard.down('w')
 const driving=await run(9500)
 await page.keyboard.up('w')
 assert.deepEqual(errors,[])
 assert(data.every(row=>row.frames>10))
 fs.writeFileSync('build/endurance.json',JSON.stringify({level,data,driving},null,2))
 console.log(level,driving)
}finally{await browser.close()}
