import {launch,visit} from './browser.mjs'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const {page,errors}=await visit(browser,process.argv[2]||'build/preview.html')
 page.setDefaultTimeout(10000)
 const click=s=>page.locator(s).click(),key=k=>page.keyboard.press(k)
 await click('#skipIntro');await click('#seasons button:nth-child(4)')
 await page.waitForTimeout(1300);await key('p')
 await page.locator('#hour48').evaluate(el=>{el.value=12;el.dispatchEvent(new Event('input'))})
 assert.match(await page.innerText('#solarInfo'),/冬至.*25\./)
 const rgb=()=>page.locator('#city').evaluate(el=>{
  const c=document.createElement('canvas');c.width=c.height=20
  const ctx=c.getContext('2d')
  const src=document.getElementById('hour48')
  src.dispatchEvent(new Event('input'))
  ctx.drawImage(el,0,0,20,20)
  return ctx.getImageData(0,0,20,20).data.filter((_,i)=>i%4!==3).reduce((a,b)=>a+b)/1200
 })
 const day=await rgb()
 await page.locator('#hour48').evaluate(el=>el.value=0)
 const night=await rgb()
 assert(day>night+20)
 await page.locator('#hour48').evaluate(el=>{el.value=15.75;el.dispatchEvent(new Event('input'))})
 await page.screenshot({path:'build/solar.jpg',quality:89})
 await click('#audio48')
 assert.equal(await page.getAttribute('#audio48','aria-pressed'),'true')
 await click('#leave48');await click('#weather');await click('#weather')
 await page.waitForTimeout(1500)
 assert.equal(await page.innerText('#weather span'),'小雪')
 await key('p');await click('#audio48')
 assert.equal(await page.getAttribute('#audio48','aria-pressed'),'false')
 assert.deepEqual(errors,[])
 console.log('Solar slider, snow and sound toggles passed',day,night)
}finally{await browser.close()}
