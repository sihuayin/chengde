import lakeCrownViews from './lakeCrownViews.png'
import lakesideHerbs from './lakesideHerbs.webp'
import lakesideHerbsSurface from './lakesideHerbsSurface.webp'
import highland from './highland.webp'
import highlandSurface from './highlandSurface.webp'
import meadowAerial from './meadowAerial.webp'
import meadowAerialSurface from './meadowAerialSurface.webp'
import meadowDry from './meadowDry.webp'
import meadowDrySurface from './meadowDrySurface.webp'
import shoalSand from './shoalSand.webp'
import shoalSandSurface from './shoalSandSurface.webp'
import redCliff from './redCliff.webp'
import redCliffSurface from './redCliffSurface.webp'
import yanyuAO from './yanyuAO.png'
import {RepeatWrapping,DataArrayTexture,LinearFilter,LinearMipmapLinearFilter} from 'three'
import brickWalk from './brickWalk.webp'
import brickWalkSurface from './brickWalkSurface.webp'
import pineBark from './pineBark.webp'
import pineBarkSurface from './pineBarkSurface.webp'
import willowBark from './willowBark.webp'
import willowBarkSurface from './willowBarkSurface.webp'
import humus from './humus.webp'
import humusSurface from './humusSurface.webp'
import branchlets from './branchlets.webp'
import bark from './bark.webp'
import barkSurface from './barkSurface.webp'
import sward from './sward.webp'
import swardSurface from './swardSurface.webp'
import gravel from './gravel.webp'
import gravelSurface from './gravelSurface.webp'

// Only terrain and branch shaders declare these samplers. Surface RGB packs
// the tangent normal's XY components and linear roughness respectively.
export async function gardenScans(loader,uniforms){
 await Promise.all(Object.entries({lakeCrownViews,lakesideHerbs,lakesideHerbsSurface,highland,highlandSurface,meadowAerial,meadowAerialSurface,meadowDry,meadowDrySurface,shoalSand,shoalSandSurface,redCliff,redCliffSurface,brickWalk,brickWalkSurface,yanyuAO,pineBark,pineBarkSurface,willowBark,willowBarkSurface,humus,humusSurface,branchlets,bark,barkSurface,sward,swardSurface,gravel,gravelSurface}).map(async ([name,url])=>{
  const texture=await loader.loadAsync(url)
  // Blender saves the garden map with north at the top. Scene +Z is south.
  if(name==='lakeCrownViews')texture.flipY=true
  else if(name==='yanyuAO')texture.flipY=false
  else texture.wrapS=texture.wrapT=RepeatWrapping
  texture.anisotropy=4
  uniforms[name]={value:texture}
 }))
 // Each surface has a colour and a normal/roughness layer. Keep the
 // terrain below the WebGL2 limit, even on 16-sampler mobile GPUs.
 const size=512,canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const tiles=['gravel','gravelSurface','humus','humusSurface','humus','humusSurface','brickWalk','brickWalkSurface',
  'meadowAerial','meadowAerialSurface','meadowDry','meadowDrySurface','shoalSand','shoalSandSurface','redCliff','redCliffSurface',
  'highland','highlandSurface','lakesideHerbs','lakesideHerbsSurface']
 const bytes=new Uint8Array(size*size*4*(tiles.length+1))
 tiles.forEach((key,i)=>{
  const source=uniforms[key].value.image
  const packed=key.startsWith('humus'),x=packed?(i<4?8:536):0
  ctx.drawImage(source,x,packed?8:0,size,size,0,0,size,size)
  bytes.set(ctx.getImageData(0,0,size,size).data,i*size*size*4)
 })
 for(const name of new Set(tiles)){
  uniforms[name].value.dispose()
  delete uniforms[name]
 }
 const earth=new DataArrayTexture(bytes,size,size,tiles.length+1)
 earth.wrapS=earth.wrapT=RepeatWrapping
 earth.magFilter=LinearFilter;earth.minFilter=LinearMipmapLinearFilter
 earth.generateMipmaps=true;earth.anisotropy=4;earth.needsUpdate=true
 uniforms.groundTiles={value:earth}
}
