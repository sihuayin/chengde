import {launch} from './browser.mjs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1250,height:940}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(pathToFileURL(process.argv[2]||'dist/承德五阶段对照与性能_V448.html').href)
 await page.waitForSelector('#left')
 await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())))
 console.log(await page.locator('#measures').innerText(),await page.locator('#limits').innerText())
 await page.screenshot({path:'build/compare.jpg',quality:90})
 await page.click('#next')
 await page.selectOption('#from','3')
 await page.locator('#split').focus()
 await page.keyboard.press('ArrowRight')
 assert.equal(await page.locator('#split').inputValue(),'51')
 assert.equal(await page.locator('#scene option').count(),18)
 assert.equal(await page.locator('#stages tr').count(),6)
 const n=await page.evaluate(async()=>{
  let n=0
  for(const entry of historyData)for(const uri of Object.values(entry.pics)){
   const im=new Image();im.src=uri;await im.decode()
   if(im.naturalWidth===1280&&im.naturalHeight===720)n++
  }
  return n
 })
 assert.equal(n,108)
 await page.click('#examples summary')
 assert.equal(await page.locator('#screens img').count(),4)
 assert.equal(await page.locator('#walkRows tr').count(),120)
 assert.equal(await page.locator('#goals tr').count(),5)
 assert.equal(await page.locator('#themeRows tr').count(),31)
 assert.equal(await page.locator('#pairRows tr').count(),2)
 assert.match(await page.innerText('#pairedSummary'),/MiB/)
 assert.deepEqual(errors,[])
 await page.setViewportSize({width:390,height:844})
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390)
 console.log(n,'images decoded, interaction and mobile width passed')
}finally{await browser.close()}
