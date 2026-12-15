import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:980,height:680},reducedMotion:'reduce',offline:true})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.addInitScript(()=>{
  Object.defineProperty(window,'Worker',{value:undefined})
  Object.defineProperty(window,'localStorage',{get(){throw Error('Storage disabled')}})
 })
 await page.goto(pathToFileURL(process.argv[2]||'build/preview.html').href)
 await page.click('#skipIntro');await page.click('#openBook');await page.click('#bookmark')
 assert.match(await page.innerText('#jMessage'),/仅本次/)
 await page.click('#leaveBook')
 await page.click('[data-mode=region]')
 await page.waitForSelector('#twin')
 const districts=page.locator('.districts button:not(#twin)')
 assert.equal(await districts.count(),17)
 for(let k=1;k<=16;k++){
  const b=districts.nth(k)
  await b.click()
  await page.waitForFunction(()=>!document.querySelector('#english').textContent.includes('正在载入'),null,{timeout:8000})
  assert.doesNotMatch(await page.innerText('#english'),/缺失|未能/)
  await page.waitForTimeout(150)
 }
 await page.click('[data-mode=air]')
 await page.waitForSelector('#openBook')
 assert.deepEqual(errors,[])
 console.log('Offline, storage and worker fallback, 16 districts and return passed')
}finally{await browser.close()}
