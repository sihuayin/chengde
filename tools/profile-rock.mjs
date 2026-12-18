import {createServer} from 'node:http'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {launch} from '../tests/browser.mjs'
// Run from the repository root. Diagnostic entry exists only in an in-memory
// copy of the built HTML; no debug interface is written to the scene.
const sourceFile=process.env.PROFILE_SOURCE||'dist/承德三维漫游_V448.html'
const target=process.env.PROFILE_OUTPUT||'build/rock-profile.json'
await mkdir('build',{recursive:true})
const tag=process.env.PROFILE_TAG||'scene'
const source=await readFile(sourceFile,'utf8')
const entry=/([$\w]+)\(([$\w]+),([$\w]+),([$\w]+),([$\w]+),([$\w]+)\?\.guide\),performance\.mark\("interactive"\)/
assert.match(source,entry)
const html=source.replace(entry,(_,fn,world,renderer)=>'window.__sceneReview={world:'+world+',renderer:'+renderer+'},performance.mark("interactive")')
const server=createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});r.end(html)})
server.listen(0,'127.0.0.1');await once(server,'listening');const browser=await launch(),results=[]
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}}),errors=[]
 page.on('pageerror',e=>errors.push(String(e)));page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 await page.goto('http://127.0.0.1:'+server.address().port,{timeout:90000,waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.__sceneReview,null,{timeout:90000})
 for(const [spot,eye,focus,fov] of [['rock-static',[31,13,-842],[48,15,-853],58],['rock-moving',[31,13,-842],[48,15,-853],58]]){
  const report=await page.evaluate(async({spot,eye,focus,fov})=>{
   const {world,renderer}=window.__sceneReview,gl=renderer.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
   world.quality(1);world.settings.capture=true;renderer.setPixelRatio(1);renderer.setSize(1280,720,false)
   Object.assign(world.cam,{aspect:16/9,fov,near:.13});world.cam.position.set(...eye);world.cam.lookAt(...focus);world.cam.updateProjectionMatrix();world.settings.cut('profile-'+spot)
   let frame=null;const render=renderer.render.bind(renderer),queries=[]
   renderer.render=(scene,cam)=>{
    if(!frame)return render(scene,cam)
    const rt=renderer.getRenderTarget(),key=rt?.width===2560?'shadow':rt?.width===896?'reflection':rt?.depthTexture?'scene':'post'
    const q=ext?gl.createQuery():null
    if(q)gl.beginQuery(ext.TIME_ELAPSED_EXT,q)
    const start=performance.now();render(scene,cam);frame.cpu[key]=(frame.cpu[key]||0)+performance.now()-start
    frame.passes[key]=(frame.passes[key]||0)+1
    if(q){gl.endQuery(ext.TIME_ELAPSED_EXT);queries.push({q,key,frame})}
   }
   const upload=gl.bufferSubData.bind(gl)
   gl.bufferSubData=(target,offset,data,...rest)=>{if(frame){frame.uploads=(frame.uploads||0)+1;frame.bytes=(frame.bytes||0)+(data?.byteLength||0)}return upload(target,offset,data,...rest)}
   const frames=[];let prev=null
   for(let k=0;k<660;k++){
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const now=performance.now();frame=k<60?null:{cpu:{},gpu:{},passes:{},interval:prev?now-prev:0}
    prev=now;const start=performance.now();if(spot==='rock-moving'){
     world.cam.position.set(31+4*k/660,13+.3*Math.sin(k/120),-842-3*k/660)
     world.cam.lookAt(...focus)
    }
    world.render(20+k/60,.3,0,false,0,1)
    if(frame){frame.submit=performance.now()-start;frames.push(frame)}
    frame=null
    while(queries.length&&gl.getQueryParameter(queries[0].q,gl.QUERY_RESULT_AVAILABLE)){
     const {q,key,frame:f}=queries.shift();f.gpu[key]=(f.gpu[key]||0)+gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)
    }
   }
   gl.finish()
   for(const {q,key,frame:f} of queries){f.gpu[key]=(f.gpu[key]||0)+gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;gl.deleteQuery(q)}
   renderer.render=render;gl.bufferSubData=upload
   return {spot,maxSamples:renderer.capabilities.maxSamples,timerSupported:!!ext,disjoint:ext?gl.getParameter(ext.GPU_DISJOINT_EXT):null,frames}
  },{spot,eye,focus,fov})
  results.push(report);console.log(tag,spot,'profiled')
 }
 assert.deepEqual(errors,[]);await writeFile(target,JSON.stringify({source:sourceFile,results},null,2))
}finally{await Promise.race([browser.close(),new Promise(resolve=>setTimeout(resolve,5000))]);server.close()}

process.exit(0)
