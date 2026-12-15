import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
export async function launch(args=['--enable-gpu']) {
  const browser=await chromium.launch({channel:'chrome',headless:true,args})
  return browser
}
export async function visit(browser,file,w=1280,h=720) {
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1})
  const errors=[]
  page.on('pageerror',e=>{console.error('page error',e);errors.push(String(e))})
  page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,900))}})
  await page.addInitScript(()=>{
    const watch=new MutationObserver(()=>{
      if(document.body?.classList.contains('ready')){
        window.loadTime=performance.now()
        watch.disconnect()
      }
    })
    watch.observe(document,{subtree:true,attributes:true,attributeFilter:['class']})
  })
  await page.goto(file.startsWith('http')?file:pathToFileURL(file).href,{waitUntil:'domcontentloaded',timeout:90000})
  await page.waitForFunction(()=>window.loadTime||/未能载入/.test(document.getElementById('status')?.textContent),null,{timeout:90000})
  const result=await page.evaluate(()=>{
    if(!window.loadTime)throw Error(document.getElementById('status').textContent)
    const canvas=document.getElementById('city'),gl=canvas.getContext('webgl2')
    const info=gl.getExtension('WEBGL_debug_renderer_info')
    return {ready:Math.round(window.loadTime),gpu:info&&gl.getParameter(info.UNMASKED_RENDERER_WEBGL),pixels:[canvas.width,canvas.height],marks:performance.getEntriesByType('mark').map(m=>[m.name,Math.round(m.startTime)])}
  })
  console.log(JSON.stringify(result))
  return {page,errors,result}
}
if(process.argv[1].endsWith('/browser.mjs')){
 const browser=await launch()
 try{
  const file=process.argv[2]||'build/preview.html',name=process.argv[3]||'dev'
  const {page,errors,result}=await visit(browser,file)
  await page.waitForTimeout(700)
  await page.screenshot({path:'build/'+name+'.jpg',quality:90})
  fs.writeFileSync('build/'+name+'.json',JSON.stringify({result,errors}))
  if(errors.length)throw Error(errors[0])
 }finally{await browser.close()}
}
