import * as T from 'three'
import {loadFleet} from '../traffic/vehicle.js'
import {sceneBuilder} from './world.js'
import {setupUI} from '../ui/ui.js'
import {createAtlas} from '../terrain/atlas.js'
import {readBundle,getBytes,parse,lazyAtlas,DownloadError} from './resources.js'
import {composeCity} from './dataset.js'
import {prepareTerrain} from '../terrain/grid.js'
import manifest from '../../tools/assets.json'

const status=document.getElementById('status')
const pause=()=>new Promise(done=>requestAnimationFrame(()=>setTimeout(done,0)))
async function main(){
  performance.mark('start')
  const pending=readBundle('payload')
  const canvas=document.getElementById('city')
  const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',alpha:false})
  const bundle=await pending
  const files=bundle?.files||{}
  if(!bundle)await Promise.all(manifest.core.map(async key=>{files[key]=await getBytes(key)}))
  performance.mark('unpacked')
  status.textContent='正在铺设山川与街巷'
  const loadTexture=async key=>{
    const url=URL.createObjectURL(new Blob([files[key]],{type:'image/webp'}))
    try{
      const texture=await new T.TextureLoader().loadAsync(url)
      texture.flipY=false
      texture.needsUpdate=true
      return texture
    }finally{URL.revokeObjectURL(url);delete files[key]}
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
  const world=sceneBuilder(renderer,d,maps['earth28.webp'],maps['south28.webp'],maps['land28.webp'])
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
  setupUI(world,renderer,status,lazyAtlas(createAtlas,renderer,status))
  performance.mark('interactive')
}
main().catch(e=>{
  console.error(e)
  status.textContent=e instanceof DownloadError
    ?e.message:'场景未能载入，请用支持 WebGL 2 的新版浏览器打开。 '+e.message
})
