import assert from 'node:assert/strict'
import {launch,visit} from './browser.mjs'
import {unzipSync} from 'fflate'
import fs from 'node:fs'

const browser=await launch()
try{
 const {page,errors}=await visit(browser,process.argv[2]||'build/preview.html',1280,720)
 const click=selector=>page.locator(selector).click()
 page.setDefaultTimeout(15000)
 await click('#skipIntro')
 await page.selectOption('#places128','45')
 const title=await page.innerText('#name')
 await page.evaluate(()=>{
  const gl=document.getElementById('city').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_lose_context')
  if(!ext)throw Error('Browser cannot simulate a graphics reset')
  ext.loseContext()
  window.restoreForTest=()=>ext.restoreContext()
 })
 await page.locator('#status').waitFor({state:'visible'})
 assert.match(await page.innerText('#status'),/中断/)
 await page.evaluate(()=>window.restoreForTest())
 await page.locator('#status').waitFor({state:'hidden'})
 assert.equal(await page.innerText('#name'),title)
 await click('#save')
 const range=await page.locator('#image48').evaluate(async img=>{
  await img.decode()
  const c=document.createElement('canvas')
  c.width=c.height=24
  const ctx=c.getContext('2d')
  ctx.drawImage(img,0,0,24,24)
  const rgb=ctx.getImageData(0,0,24,24).data.filter((_,i)=>i%4!==3)
  return Math.max(...rgb)-Math.min(...rgb)
 })
 assert(range>50,'Restored image is blank')
 for(let i=0;i<13;i++){
  if(i)await click('#save')
  await click('#addAlbum')
  await page.waitForFunction(()=>document.getElementById('addAlbum').textContent==='已入相册')
  await click('#back48')
 }
 await click('#openBook');await click('#library');await click('#planNav button:last-child')
 await page.locator('.galleryGrid img').first().waitFor()
 assert.equal(await page.locator('.galleryGrid img').count(),12)
 const more=page.getByRole('button',{name:'更多照片'})
 await more.click()
 await more.waitFor({state:'hidden'})
 assert.equal(await page.locator('.galleryGrid img').count(),13)
 const pending=page.waitForEvent('download')
 await click('#backupAlbum')
 const archive=unzipSync(fs.readFileSync(await (await pending).path()))
 assert.equal(Object.keys(archive).filter(k=>k.endsWith('.jpg')).length,13)
 await click('#leavePlans');await click('#leaveBook')
 await page.setViewportSize({width:960,height:540})
 await page.keyboard.press('p');await click('#save48')
 await page.locator('#image48').waitFor()
 assert.deepEqual(errors,[])
 console.log('WebGL restored, image and original viewpoint verified, album 12+1, ZIP contains all 13 JPEGs')
}finally{await browser.close()}
