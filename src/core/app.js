import palaceDetail from '../buildings/palaceMaterials.webp'
import ornamentAtlas from '../buildings/nanmu.webp'
import jinshanDetail from '../buildings/jinshan.webp'
import nanmuPhoto from '../buildings/nanmuPhoto.webp'
import shuixinPhoto from '../buildings/shuixinPhoto.webp'
import yongyouPhoto from '../buildings/yongyouPhoto.webp'
import putuoPhoto from '../buildings/putuoPhoto.webp'
import pulePhoto from '../buildings/pulePhoto.webp'
import puningPhoto from '../buildings/puningPhoto.webp'
import xumiPhoto from '../buildings/xumiPhoto.webp'
import anyuanPhoto from '../buildings/anyuanPhoto.webp'
import shuxiangPhoto from '../buildings/shuxiangPhoto.webp'
import purenPhoto from '../buildings/purenPhoto.webp'
import wenjinPhoto from '../buildings/wenjinPhoto.webp'
import dehuiPhoto from '../buildings/dehuiPhoto.webp'
import ruyiPhoto from '../buildings/ruyiPhoto.webp'
import shuifangPhoto from '../buildings/shuifangPhoto.webp'
import yanyuVeranda from '../buildings/yanyuVeranda.webp'
import yanyuRock from '../buildings/yanyuRock.webp'
import yuePhoto from '../buildings/yuePhoto.webp'
import shuiliuPhoto from '../buildings/shuiliuPhoto.webp'
import * as T from 'three'
import {loadFleet} from '../traffic/vehicle.js'
import {sceneBuilder} from './world.js'
import {setupUI} from '../ui/ui.js'
import {createAtlas} from '../terrain/atlas.js'
import {readBundle,getBytes,parse,lazyAtlas,DownloadError,pages,fetchArchive} from './resources.js'
import {composeCity} from './dataset.js'
import {prepareTerrain} from '../terrain/grid.js'
import manifest from '../../tools/assets.json'
import {regionEntry} from '../ui/regionEntry.js'
import {startupProgress} from './startupProgress.js'

const status=document.getElementById('status')
const pause=()=>new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
async function main(){
  performance.mark('start')
  const picker=document.getElementById('surface-mode')
  const canvas=document.getElementById('city')
  const startup=window.chengdeStartup
  const renderer=new T.WebGLRenderer({canvas,context:startup?.context,antialias:false,powerPreference:'high-performance',alpha:false})
  const atlas=lazyAtlas(createAtlas,renderer,status)
  if(pages&&startup?.district)return regionEntry(renderer,atlas,startup.district,status)
  const lite=picker?.value==='lite'
  let bundle,files={}
  if(picker){
    const progress=startupProgress(status)
    const city=progress(),surface=progress()
    if(startup?.city?.message)city.update(startup.city.message)
    document.getElementById('surface-choice').hidden=true
    document.getElementById('surface-data').dataset.src=lite?pages.lite:pages.standard
    const [core,ground]=await Promise.all([readBundle('payload',undefined,city),readBundle('surface-data',undefined,surface)])
    bundle=core
    files=Object.assign(core.files,ground.files)
    delete window.chengdeStartup
  }else{
    bundle=await readBundle('payload')
    files=bundle?.files||{}
  }
  if(!bundle)await Promise.all(manifest.core.map(async key=>{files[key]=await getBytes(key)}))
  performance.mark('unpacked')
  status.textContent='正在铺设山川与街巷'
  const loadTexture=async (key,source=files)=>{
    const blob=new Blob([source[key]],{type:'image/webp'})
    let texture
    if(typeof createImageBitmap==='function'){
      try{
        const bitmap=await createImageBitmap(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'})
        texture=new T.Texture(bitmap)
      }catch{/* The HTML image decoder is also available on older browsers. */}
    }
    if(!texture){
      const url=URL.createObjectURL(blob)
      try{texture=await new T.TextureLoader().loadAsync(url)}
      finally{URL.revokeObjectURL(url)}
    }
    texture.flipY=false;texture.needsUpdate=true
    delete source[key]
    return texture
  }
  const textures=Promise.all(manifest.core.filter(k=>k.endsWith('.webp')).map(async key=>[key,await loadTexture(key)]))
  const fleet=loadFleet(files['fleet81.glb'].buffer)
  const d=composeCity(k=>parse(files[k+'.json']))
  d.h=new Int16Array(files['graded.bin'].buffer)
  d.far=new Int16Array(files['summits49.bin'].buffer)
  d.tiles=bundle?.tiles||prepareTerrain(d.h,d.far)
  const more=new Int16Array(files['forest51.bin'].buffer)
  for(let i=0;i<more.length;i++)d.trees.push(more[i])
  const maps=Object.fromEntries(await textures)
  d.fleet=await fleet
  for(const key of Object.keys(files))delete files[key]
  for(const [key,path] of Object.entries({surface73:'surface73',normal73:'normal73',fall:'autumn89',runoff:'runoff97',habitat:'habitat140'}))d[key]=maps[path+'.webp']
  d.surface73.anisotropy=d.normal73.anisotropy=4
  status.textContent='正在搭建双桥主城'
  await pause()
  performance.mark('city-start')
  const world=await sceneBuilder(renderer,d,maps['earth28.webp'],maps['south28.webp'],maps['land28.webp'],{ornamentAtlas,palaceDetail,jinshanDetail,nanmuPhoto,shuixinPhoto,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto,xumiPhoto,anyuanPhoto,shuxiangPhoto,purenPhoto,wenjinPhoto,dehuiPhoto,ruyiPhoto,shuifangPhoto,shuiliuPhoto,yuePhoto,yanyuRock,yanyuVeranda})
  if(lite){
    const upgrade=document.getElementById('upgrade-surface')
    upgrade.hidden=false
    let pendingUpgrade,complete=false
    async function upgradeSurface(){
      const part=await fetchArchive(pages.standard,'标准地表')
      const names=Object.keys(part.files)
      const images=await Promise.all(names.map(name=>loadTexture(name,part.files)))
      for(const [i,name] of names.entries()){
        maps[name].dispose()
        maps[name].image.close?.()
        maps[name].image=images[i].image
        maps[name].needsUpdate=true
        images[i].dispose()
      }
      complete=true;upgrade.hidden=true
    }
    world.settings.upgradeSurface=async()=>{
      if(complete)return
      pendingUpgrade??=upgradeSurface().finally(()=>{pendingUpgrade=null})
      return pendingUpgrade
    }
    upgrade.onclick=async()=>{
      upgrade.disabled=true;upgrade.textContent='正在载入标准贴图…'
      try{await world.settings.upgradeSurface()}
      catch{upgrade.textContent='重试载入标准贴图'}
      finally{upgrade.disabled=false}
    }
  }
  performance.mark('city-built')
  status.textContent='正在点亮武烈河谷'
  await pause()
  const q=new URLSearchParams(location.search)
  if(!window.full48&&!bundle&&location.search){
    if(q.has('stills')){
      const atlas=createAtlas(renderer,parse(await getBytes('atlas132.json')),i=>'r'+i+'.webp')
      return (await import('../cinema/capture.js')).stills(atlas,renderer,status)
    }
    if(q.has('probe'))return (await import('../cinema/probe.js')).probe(world,renderer,status,q)
    return (await import('../cinema/capture.js')).capture(world,renderer,status)
  }
  setupUI(world,renderer,status,atlas,startup?.guide)
  performance.mark('interactive')
}
main().catch(e=>{
  console.error(e)
  status.textContent=e instanceof DownloadError
    ?e.message:'场景未能载入，请用支持 WebGL 2 的新版浏览器打开。 '+e.message
})
