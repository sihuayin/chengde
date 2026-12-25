import {lakeTrees,lakeUnderstory} from '../environment/lakeTrees.js'
import {lakeRoof,lakeRoofPlan} from '../buildings/lakeRoofs.js'
import {gardenFloor} from '../environment/gardenFloor.js'
import agedTimber from '../environment/agedTimber.webp'
import {gardenScans} from '../environment/gardenScans.js'
import {shuixinInlet,inShuixinInlet,inletBank} from '../terrain/shuixinInlet.js'
import {westRockAtlas} from '../environment/westRockAtlas.js'
import {placeJinshanModel} from '../buildings/jinshanModel.js'
import {placeYanyuModel} from '../buildings/yanyuModel.js'
import {placePutuoModel} from '../buildings/putuoModel.js'
import {isPuleTerraceFootprint,placePuleModel,puleSite} from '../buildings/puleModel.js'
import {placePuningModel} from '../buildings/puningModel.js'
import {puningSite} from '../buildings/puningSite.js'
import {placeXumiModel} from '../buildings/xumiModel.js'
import {xumiSite} from '../buildings/xumiSite.js'
import {placeAnyuanModel} from '../buildings/anyuanModel.js'
import {anyuanSite} from '../buildings/anyuanSite.js'
import {placeShuxiangModel} from '../buildings/shuxiangModel.js'
import {shuxiangSite} from '../buildings/shuxiangSite.js'
import {placePurenModel} from '../buildings/purenModel.js'
import {isPurenHallFootprint,purenSite} from '../buildings/purenSite.js'
import {placeWenjinModel} from '../buildings/wenjinModel.js'
import {isWenjinFootprint,wenjinGate,wenjinSite} from '../buildings/wenjinSite.js'
import {placeDehuiModel} from '../buildings/dehuiModel.js'
import {dehuiPoint,dehuiSite,isDehuiFootprint,isDehuiAuxiliary} from '../buildings/dehuiSite.js'
import {placeRuyiModel} from '../buildings/ruyiModel.js'
import {ruyiGate,ruyiPoint,ruyiSite} from '../buildings/ruyiSite.js'
import {placeShuifangModel} from '../buildings/shuifangModel.js'
import {isShuifangFootprint,shuifangPoint,shuifangSite} from '../buildings/shuifangSite.js'
import {placeLengModel} from '../buildings/lengModel.js'
import {placeYingModel} from '../buildings/yingModel.js'
import {placeYueModel} from '../buildings/yueModel.js'
import {placeShuiliuModel} from '../buildings/shuiliuModel.js'
import {shuiliuPoint,shuiliuSite} from '../buildings/shuiliuSite.js'
import {yueGate,yuePoint,yueSite,yueRoofs,yueArcadeLights} from '../buildings/yueSite.js'
import {yingPoint,yingHall,yingSite,isHushanFootprint} from '../buildings/yingSite.js'
import {lengCenter,lengPoint} from '../buildings/lengSite.js'
import {placeYongyouModel} from '../buildings/yongyouModel.js'
import {placeShuixinModel} from '../buildings/shuixinModel.js'
import {placeNanmuModel} from '../buildings/nanmuModel.js'
import {placeLizhengModel} from '../buildings/lizhengModel.js'
import {placeWestRock} from '../buildings/westRockLOD.js'
import {waterNormalTile} from '../environment/waterNormals.js'
import {lakeTowerBase} from '../buildings/gardenBridge.js'
import {lampField} from '../environment/lamps.js'
import {yanyuShore,yanyuWater} from '../buildings/yanyuBank.js'
import {leaffall} from '../environment/leaffall.js'
import {sceneLight,sunPosition,breeze} from '../environment/solar.js'
import {clipReflection,needsReflection} from './reflections.js'
import {meshWriter} from './meshWriter.js'
import {districtStyle,roofLife} from '../buildings/districtStyle.js'
import {terrainHeight} from './dataset.js'
import {publicSpace} from '../buildings/district.js'
import {urbanArt} from '../buildings/places.js'
import {tracks48,oldTown} from '../explore/scenic.js'
import {planner} from '../explore/roads.js'
import {flow,cycles} from '../traffic/traffic.js'
import {yards} from '../buildings/yards.js'
import * as T from 'three'
import {riverfront} from '../terrain/river.js'
import {courtYards} from '../buildings/courts.js'
import {worldIndex} from '../explore/network.js'
import {routeBackground} from '../ui/routeBackground.js'
import {playerVehicle} from '../traffic/vehicle.js'
import {transport} from '../traffic/streets.js'
import {facades} from '../buildings/facade.js'
import {foliage} from '../environment/leaves.js'
import {rearView} from '../traffic/mirror.js'
import {shallows} from '../terrain/shallows.js'
import {shoreDistanceField} from '../terrain/shore.js'
import {shorelineBank,gardenShoals} from '../terrain/banks.js'
import {packStatic,prepareBatches} from './batches.js'
import {placeQingchui} from '../terrain/qingchui.js'
import {cliffs140} from '../terrain/cliffs.js'
import {nearby} from '../environment/grove.js'
import {canopyFit,plantForm,plantRandom,treeDensity,vegetationHabitat} from '../environment/vegetation.js'
import {gardenRoofs,sightlines} from '../environment/canopyClearance.js'
import {vegetationAtlas} from '../environment/vegetationAtlas.js'
import {scenicPineAtlas} from '../environment/scenicPineAtlas.js'
import {avenue,alignment} from '../traffic/avenue.js'
import {blocks} from '../buildings/cityblocks.js'
import {terminal,oldStation} from '../buildings/station.js'
import {life} from '../traffic/bustle.js'
import {lenses} from '../environment/optics.js'
import {street} from '../buildings/street.js'
import {vehicles} from '../traffic/transit.js'
import earcut from 'earcut'
import * as S from '../environment/shaders.js'
import {monuments} from '../buildings/heritage.js'
import {resortPines} from '../buildings/resortFinish.js'
import {architecturalLight,limewash,grayBrick,hasSurfaceCoordinates,nanmu,beamX,beamZ,chamberBeamX,chamberBeamZ,cutStone,paintedPost,paintedBracket,dressedFoundation,stoneCoping,bankMasonry} from './surfaceKinds.js'
const {max,min,hypot,round,floor,abs,cos,sin,PI}=Math
export const mix=(a,b,f)=>a+(b-a)*f, clamp=(x,a,b)=>min(b,max(a,x))
let seed=723
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const pick=a=>a[floor(rand()*a.length)]
const vec=(...args)=>new T.Vector3(...args)
const rgb=hex=>[(hex>>16)/255,((hex>>8)&255)/255,(hex&255)/255]
const attrib=(g,name,data,num)=>g.setAttribute(name,new T.Float32BufferAttribute(data,num))
export async function sceneBuilder(R,d,earth,south,land,{ornamentAtlas,palaceDetail,jinshanDetail,nanmuPhoto,shuixinPhoto,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto,xumiPhoto,anyuanPhoto,shuxiangPhoto,purenPhoto,wenjinPhoto,dehuiPhoto,ruyiPhoto,shuifangPhoto,shuiliuPhoto,yuePhoto,yanyuRock,yanyuVeranda}){
 south.flipY=false;south.anisotropy=4;south.needsUpdate=true
const scene=new T.Scene(),cam=new T.PerspectiveCamera(47,1,.55,32000)
const data=new Uint8Array(65536)
for(let i=0;i<data.length;i++)data[i]=rand()*256
const noiseTex=new T.DataTexture(data,256,256,T.RedFormat)
noiseTex.wrapS=noiseTex.wrapT=T.RepeatWrapping;noiseTex.minFilter=T.LinearMipmapLinearFilter;noiseTex.magFilter=T.LinearFilter;noiseTex.generateMipmaps=true;noiseTex.needsUpdate=true
earth.flipY=false;earth.anisotropy=4;earth.needsUpdate=true
const sun=vec(-.72,.725,.564).normalize()
const U={gust:{value:1},past:{value:0},exposure:{value:0},iris:{value:.82},headlights:{value:new T.Vector4(0,0,0,0)},headDir:{value:new T.Vector2(0,-1)}}
for(let [k,value] of Object.entries({lowSun:0,dawn:0,facadeLamps:Array.from({length:8},()=>new T.Vector4()),runoff:d.runoff,fall:d.fall,habitat:d.habitat,season:1,wetness:0,weather:0,clockT:0,night:0,dusk:0,mirror:0,surface73:d.surface73,normal73:d.normal73,noiseTex,sun,earth,south,land,quality:1,shadowMatrix:new T.Matrix4(),depthTex:null,refTex:null,wetTex:null,convoy:Array.from({length:4},()=>new T.Vector4(1e6,1e6,0,0)),reflM:new T.Matrix4(),crown:null}))U[k]={value}
function shader(vertexShader,fragmentShader,opts={}){return new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader,side:T.DoubleSide,...opts})}
function add(geo,mat){const obj=new T.Mesh(geo,mat);scene.add(obj);return obj}
const sky=add(new T.SphereGeometry(1,30,18),shader(S.skyV,S.skyF,{depthWrite:false,side:T.BackSide}))
sky.frustumCulled=false;sky.renderOrder=10
const groundMat=shader(S.terrainV,S.terrainF,{side:T.FrontSide})
const height=terrainHeight(d.h)
U.towerLevel={value:lakeTowerBase(height)}
U.jinshanLevel={value:height(53,-856)+8}
U.lakeShadow={value:0}
// Share regular tile indices. Coarse interiors retain full edge vertices.
const grids=new Map(),tileMeshes=[]
function grid(step){
 if(grids.has(step))return grids.get(step)
 const list=[],at=(x,z)=>z*129+x
 for(let x=0;x<128;x+=step)for(let z=0;z<128;z+=step){
  const edge=[at(x,z),at(x,z+step),at(x+step,z+step),at(x+step,z)]
  if(step===1||x&&z&&x+step<128&&z+step<128){
   list.push(edge[0],edge[1],edge[3],edge[3],edge[1],edge[2]);continue
  }
  const mid=at(x+step/2,z+step/2)
  for(let k=0;k<4;k++){
   const count=[x===0,z+step===128,x+step===128,z===0][k]?step:1
   const a=edge[k],delta=(edge[(k+1)%4]-a)/count
   for(let i=0;i<count;i++)list.push(mid,a+i*delta,a+(i+1)*delta)
  }
 }
 const index=new T.Uint16BufferAttribute(list,1);grids.set(step,index)
 return index
}
// The depth pass must reconstruct exactly the same indexed terrain.
const groundDepth=shader(S.terrainV,S.terrainDepth,{colorWrite:false})
groundDepth.allowOverride=false
for(const {far,positions,normals,x,z,step,min:lo,max:hi} of d.tiles){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(positions,1))
 g.setAttribute('slope388',new T.BufferAttribute(normals,2,true))
 g.setIndex(grid(1))
 const tile=add(g,groundMat)
 tile.position.set(x,0,z);tile.scale.set(step,.1,step)
 const center=vec(x+64*step,(lo+hi)/2,z+64*step)
 g.boundingSphere=new T.Sphere(vec(64,center.y*10,64),hypot(64,64,(hi-lo)/(2*step)))
 tile.renderOrder=3;tile.matrixAutoUpdate=false;tile.updateMatrix()
 tileMeshes.push({g,tile,far,center,half:64*step})
}
delete d.tiles
const imageLoader=new T.TextureLoader()
const [,relief,detail,jinshanArt,nanmuArt,shuixinArt,yongyouArt,putuoArt,puleArt,puningArt,xumiArt,anyuanArt,shuxiangArt,purenArt,wenjinArt,dehuiArt,ruyiArt,shuifangArt,shuiliuArt,yueArt,rockArt,verandaArt,woodArt]=await Promise.all([gardenScans(imageLoader,U), imageLoader.loadAsync(ornamentAtlas),imageLoader.loadAsync(palaceDetail),imageLoader.loadAsync(jinshanDetail),imageLoader.loadAsync(nanmuPhoto),imageLoader.loadAsync(shuixinPhoto),imageLoader.loadAsync(yongyouPhoto),imageLoader.loadAsync(putuoPhoto),imageLoader.loadAsync(pulePhoto),imageLoader.loadAsync(puningPhoto),imageLoader.loadAsync(xumiPhoto),imageLoader.loadAsync(anyuanPhoto),imageLoader.loadAsync(shuxiangPhoto),imageLoader.loadAsync(purenPhoto),imageLoader.loadAsync(wenjinPhoto),imageLoader.loadAsync(dehuiPhoto),imageLoader.loadAsync(ruyiPhoto),imageLoader.loadAsync(shuifangPhoto),imageLoader.loadAsync(shuiliuPhoto),imageLoader.loadAsync(yuePhoto),imageLoader.loadAsync(yanyuRock),imageLoader.loadAsync(yanyuVeranda),imageLoader.loadAsync(agedTimber)])
relief.anisotropy=4;detail.anisotropy=4;jinshanArt.anisotropy=4
U.relief={value:relief};U.palaceDetail={value:detail}
U.jinshanDetail={value:jinshanArt}
nanmuArt.anisotropy=4;U.nanmuPhoto={value:nanmuArt}
shuixinArt.anisotropy=4;U.shuixinPhoto={value:shuixinArt}
yongyouArt.anisotropy=4;U.yongyouPhoto={value:yongyouArt}
putuoArt.anisotropy=4;U.putuoPhoto={value:putuoArt}
puleArt.anisotropy=4;U.pulePhoto={value:puleArt}
puningArt.anisotropy=4;U.puningPhoto={value:puningArt}
// The solid pass is at the WebGL2 sampler limit. These equal-sized atlases
// occupy separate array layers and share a sampler without sharing mipmap edges.
{
 const maps=[xumiArt.image,anyuanArt.image,shuxiangArt.image,purenArt.image,wenjinArt.image,dehuiArt.image,ruyiArt.image,shuifangArt.image,shuiliuArt.image,yueArt.image,rockArt.image,verandaArt.image,woodArt.image],{width,height}=maps[0]
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=height
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 const stride=width*height*4,data=new Uint8Array(stride*maps.length)
 for(let layer=0;layer<maps.length;layer++){
  ctx.drawImage(maps[layer],0,0,width,height)
  data.set(ctx.getImageData(0,0,width,height).data,layer*stride)
 }
 const photoArray=new T.DataArrayTexture(data,width,height,maps.length)
 photoArray.magFilter=T.LinearFilter;photoArray.minFilter=T.LinearMipmapLinearFilter
 photoArray.anisotropy=4;photoArray.generateMipmaps=true;photoArray.needsUpdate=true
 U.templePhotos={value:photoArray}
}
const atlas=westRockAtlas(),rockMap=new T.DataTexture(atlas.data,atlas.width,atlas.height)
rockMap.magFilter=T.LinearFilter;rockMap.minFilter=T.LinearMipmapLinearFilter;rockMap.generateMipmaps=true;rockMap.needsUpdate=true
U.westRockMap={value:rockMap}
const mat=shader(S.vertex,S.solidF)
mat.defaultAttributeValues.skyCover=[0]
mat.defaultAttributeValues.bakedLight=[0,0,0]
let westRockDetails=()=>{}
const heritageDetails=[placeQingchui(add,U,height)]
function bytes(values){
 const data=new Uint8Array(values.length)
 for(let i=0;i<data.length;i++)data[i]=round(255*clamp(values[i],0,1))
 return data
}
const writer=meshWriter(add,mat)
const {quad,prism,flush}=writer
function surface(rings,y,col,k=0){
 const flat=[],holes=[],i=writer.count
 for(const r of rings){
  if(flat.length)holes.push(flat.length/2)
  for(const [x,z] of r){flat.push(x,z);writer.vertex([x,typeof y==='number'?y:y(x,z),z],col,k)}
 }
 const triangles=earcut(flat,holes,2)
 for(let j=0;j<triangles.length;j+=3)writer.triangle(i+triangles[j],i+triangles[j+1],i+triangles[j+2])
}
function box(x,y,z,w,h,l,c,k=0,scale=1){
 const y2=y+h,a=w/2,b=l/2
 const r=[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]]
 if(k===0||k===3||k===4||k===5||k===7||k===8||k===9||k===architecturalLight||k===limewash||k===grayBrick||(k>=nanmu&&!hasSurfaceCoordinates(k)))
  return prism(r.map(([u,v])=>[u,y,v]),r.map(([u,v])=>[x+(u-x)*scale,y2,z+(v-z)*scale]),c,k)
 for(let i=0;i<4;i++){
  let [u,v]=r[i],[q,t]=r[(i+1)%4]
  const up=(u,v)=>[x+(u-x)*scale,y2,z+(v-z)*scale]
  quad([u,y,v],[q,y,t],up(q,t),up(u,v),c,k,max(1,round(hypot(u-q,v-t)/3.5)),h/3.3)
 }
 quad([x-a*scale,y2,z-b*scale],[x+a*scale,y2,z-b*scale],[x+a*scale,y2,z+b*scale],[x-a*scale,y2,z+b*scale],c,k)
}
function line(a,b,width,h,col,k=0){
 let [x,y,z]=a,[u,v,w]=b,L=hypot(x-u,z-w)||.001,nx=(w-z)/L*width*.5,nz=(x-u)/L*width*.5
 const p=[x-nx,y,z-nz],q=[x+nx,y,z+nz],r=[u+nx,v,w+nz],t=[u-nx,v,w-nz]
 if(h>0){
  const cap=[p,q,r,t]
  const plain=k===0||k===3||k===architecturalLight||k===grayBrick||k===nanmu||k===cutStone||k===beamX||k===beamZ||k===chamberBeamX||k===chamberBeamZ||k===paintedPost||k===paintedBracket||k===dressedFoundation||k===stoneCoping||k===bankMasonry
  prism(cap.map(([x,y,z])=>[x,y-h,z]),cap,col,plain?k:0,plain)
  if(plain)return
 }
 quad(p,q,r,t,col,k,2,L,-1,0)
 if(k===6&&h>1)quad(...[t,r,q,p].map(([x,y,z])=>[x,y-h,z]),0x716e69)
}
const lamps=[],fixtures=[];const wh=(x,z)=>3.12-.00265*z
const lakeSurfaces=yanyuWater(d.water)
const field=shoreDistanceField(lakeSurfaces,R.capabilities.maxTextureSize)
const shoreIndex=field?new T.DataTexture(field.index,field.width,field.height):null
const shoreDistance=field?new T.DataTexture(field.distance,field.stride,field.atlasHeight,T.RedFormat):null
if(field){
 shoreIndex.needsUpdate=shoreDistance.needsUpdate=true
 shoreDistance.minFilter=shoreDistance.magFilter=T.LinearFilter
}
const rippleTile=new T.DataTexture(waterNormalTile(),256,256)
rippleTile.wrapS=rippleTile.wrapT=T.RepeatWrapping
rippleTile.magFilter=T.LinearFilter;rippleTile.minFilter=T.LinearMipmapLinearFilter
rippleTile.generateMipmaps=true;rippleTile.needsUpdate=true
U.rippleTile={value:rippleTile}
U.shoreIndex={value:shoreIndex};U.shoreDistance={value:shoreDistance}
U.shoreGrid={value:field?new T.Vector4(field.minU,field.minV,field.width,field.height):new T.Vector4()}
U.shoreAtlas={value:field?new T.Vector2(field.stride,field.atlasHeight):new T.Vector2(1,1)}
U.refSize={value:new T.Vector2(1280,720)}
U.refReady={value:0}
for(const rings of lakeSurfaces)surface(rings,wh,0)
const water=flush(shader(S.waterV,S.waterF))
U.supports={value:Array.from({length:16},()=>new T.Vector2(1e6,1e6))}
for(const rings of lakeSurfaces)for(const [i,r] of rings.entries()){
 if(r===shuixinInlet){inletBank(height,wh,quad,bankMasonry,stoneCoping);continue}
 shorelineBank(r,i>0,height,wh,quad,yanyuShore)
 for(let j=0;j<r.length;j++){
  const [x,z]=r[j],[u,v]=r[(j+1)%r.length],lake=x<360&&z<0
  if(!lake&&z<3180&&z>-1300){
   if(hypot(x-u,z-v)>5&&j%2===0){
    let h=wh(x,z)
    box(x,h+.46,z,.14,3.43,.14,0x42433f)
    box(x,h+3.84,z,.44,.55,.44,0xffd089,3)
    box(x,h+4.38,z,.71,.18,.71,0x384035,0,.68)
    placeLamp(x,h+4.1,z)
   }
   line([x,wh(x,z)+.59,z],[u,wh(u,v)+.59,v],2.65,.25,0xbdae91)
   line([x,wh(x,z)+1.13,z],[u,wh(u,v)+1.13,v],.14,.16,0x767568)
   let count=Math.ceil(hypot(x-u,z-v)/5)
   for(let m=0;m<count;m++){
    let xx=mix(x,u,m/count),zz=mix(z,v,m/count)
    box(xx,wh(xx,zz)+.53,zz,.18,.68,.18,0x9e947d)
   }
  }
 }
}
flush()
// Start the driver compiling terrain, water and solid materials while the CPU builds the city.
R.compile(scene,cam)
const beds=shallows(scene,U,[...gardenShoals(lakeSurfaces,yanyuShore),...d.shoals])
const ridges=cliffs140(scene,height,U)
const initialLayer=scene.children.length
const walls=[0xe8ded0,0xcbbaa8,0xe1d8c4,0xe3dbc9,0xc4c2b9,0xc7b4a0,0xe1d3c6,0xc5c6bd,0xe1cab3,0xd2b39f,0xc49e88,0xbcab98]
const roofs=[0xbcb8ad,0xaba59c,0xb4b1a7,0x999798,0xc7c4bc,0xa7a69e,0x9faaa8,0xc8bbb1,0x9a8e80]
const road=alignment(d.boulevard),exclude=new Set(d.boulevard.hide),cropped=new Set(d.boulevard.trim),oldRoads=new Set(d.boulevard.old)
let support=0
road.rows.forEach((a,i)=>{
 if(a.s>11730&&a.s<12050&&i%7===0&&a.wet>.65)for(const side of [-1,1]){
  if(support<16)U.supports.value[support++].set(a.x+a.nx*side*6.2,a.z+a.nz*side*6.2)
 }
})
const typology=blocks({box,line,quad,surface,flush,height,d})
const exterior=facades(scene,U)
const blocksLOD=[],chunks=new Map()
for(let i=0;i<d.buildings.length;i++){
 const [x,z]=d.buildings[i][2][0][0],k=floor(x/540)+'_'+floor(z/540)
 if(!chunks.has(k))chunks.set(k,[])
 chunks.get(k).push(i)
}
if(writer.count)flush()
for(const lot of chunks.values()){
 const proxy=[]
 for(const idx of lot){
 const [floors,type,rings]=d.buildings[idx]
 const category=d.districts.use[idx]
 if(category===8||exclude.has(idx)||isPuleTerraceFootprint(type,rings[0])||isPurenHallFootprint(type,rings[0])||isWenjinFootprint(type,rings[0])||isDehuiFootprint(type,rings[0])||isDehuiAuxiliary(type,rings[0])||isShuifangFootprint(type,rings[0])||isHushanFootprint(type,rings[0]))continue
 const r=rings[0],n=r.length
 let cx=0,cz=0,peak=-500,low=999
 for(const [x,z] of r){cx+=x;cz+=z;let h=height(x,z);low=min(h,low);peak=max(h,peak)}
 cx/=n;cz/=n
 const historic=type===2,office=category===2
 let wall=category===3?0xe4b894:category===4?0xeeeae4:category===5?0xb8c6ca:category===1?pick([0xc1bbae,0xe2d8c6,0xd4c7b1,0xc7cbd0]):historic?pick([0x953e28,0xb66547,0xd1b790]):office?pick([0x84a29f,0x8b9fa9,0xcad3d2,0x929a99]):pick(walls)
 // Styles are inferred, not construction dates.
 const era=(Math.imul((d.units[idx]??idx)+21,2654435761)>>>0)%11
 if(!historic&&category<2&&floors>=3&&floors<=7&&era<4)wall=[0xbb7761,0xd0a184,0xb98168,0xbf967d][era]
 if(floors>=9&&category===1&&era>5)wall=era<8?0xdee2dd:0xe4d5bd
 if(d.units[idx]!=null&&!historic&&category<2)wall=[0xe0ccae,0xd1beac,0xcbaf94,0xdbc7b3,0xbc8a73,0xc4c9c8,0xb7896c][d.units[idx]%7]
 const core=Math.abs(cx+740)<230&&Math.abs(cz-390)<420
 if(!historic&&category===5)wall=era%2?0xb8c2c3:0xacb7b9
 if(!historic&&category<2&&floors<7&&core)wall=[0xc2825c,0xc39579,0xb78367,0xb8a184][era%4]
 if(!historic&&floors>=10&&category<2)wall=era%2?0xd6dcd9:0xedddc9
 const style=districtStyle(cx,cz,d.units[idx]??idx,floors,category)
 if(!historic&&category<3&&!core)wall=style.wall
 let roof=historic?0x565853:floors<3?pick([0xa47462,0x797978,0x6b777d,0x626762,0x817771,0x667e8b,0xaf8672]):pick(roofs)
 if(!historic&&category<3&&floors>=3)roof=style.roof
 const base=mix(height(cx,cz),peak,.59),y=base+floors*3.25+(historic?1.8:1.1),bottom=low-3
 const hardware=floors>=4&&rand()<.89?[3+rand()*3,1.7+rand()*2]:null
 if(!historic)for(let i=0;i<n;i++)exterior.register(...r[i],...r[(i+1)%n],cx,cz,base,floors,office,idx)
 const lakeHall=historic&&rings.length===1&&lakeRoofPlan(r)
 proxy.push({lakeHall,rings,y,roof,wall,bottom,base,historic,office,hardware,cx,cz,idx,category,floors,core,style,era})
 }
 if(!proxy.length)continue

 // Keep courtyard holes and all building silhouettes, but omit roof hardware and cornices.
 for(const {lakeHall,rings,y,roof,wall,bottom,base,historic,office,floors} of proxy){
  surface(rings,y,roof,7)
  if(lakeHall)lakeRoof(rings[0],y,base,floors,line,writer)
  for(const ring of rings)for(let i=0;i<ring.length;i++){
   const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],len=hypot(u-x,v-z)
   quad([x,bottom,z],[u,bottom,v],[u,y,v],[x,y,z],lakeHall?0x945542:wall,historic||len<2.4?0:office?2:1,round(len/(office?2.45:3.28)),(y-bottom)/3.25,0,(bottom-base)/3.25)
  }
 }
 const far=flush();far.geometry.computeBoundingSphere()
 blocksLOD.push({proxy,far,sphere:far.geometry.boundingSphere,near:[]})
}
// Detail batches exist only while a district is in the camera's working set.
// Collision and facade indices are independent of visual residency.
function materialize(b){
 const start=scene.children.length
 for(const {lakeHall,rings,y,base,historic,office,hardware,cx,cz,idx,category,floors,core,style,era} of b.proxy){
 const r=rings[0],n=r.length
 if(!historic&&(core||category===5||floors>=13))typology.detail(r,cx,cz,y,base,idx,category,floors)
 if(!historic&&category<3&&floors>=4&&rings.length===1&&max(abs(cx),abs(cz))<2600)roofLife(r,y,style,quad,line,box)
 if(category===5||category===6)typology.roof(idx,y,category)
 if(category<=5&&rings.length===1)typology.accents(category,r,cx,cz,y,base,idx)
 // Parapets, rooftop ventilation, solar collectors and service galleries in the core
 if(floors>=4&&max(abs(cx),abs(cz))<2600&&n>=4&&rings.length===1){
  let len=0,dx=0,dz=0
  for(let j=0;j<n;j++){let [x,z]=r[j],[u,v]=r[(j+1)%n],l=hypot(x-u,z-v);if(l>len){len=l;dx=(u-x)/l;dz=(v-z)/l}}
  for(let j=-1;j<=1;j+=2){
   let X=cx+dx*min(10,len*.24)*j,Z=cz+dz*min(10,len*.24)*j
   if(len>21){
    box(X,y,Z,3.3,1.18,2.55,0xa6a7a1)
    for(let h of [-.8,.8])box(X+h,y+1.19,Z,1.32,.18,1.32,0x5d666a)
    if(len>39&&!office)quad([X+2,y+.4,Z+2],[X-2,y+.4,Z+2],[X-2,y+2,Z-.7],[X+2,y+2,Z-.7],0x406478,2,6,2)
   }
  }
 }
 if(historic&&n===4&&!lakeHall){
  let center=[cx,y+2.4,cz]
  for(let j=0;j<n;j++){let [x,z]=r[j],[u,v]=r[(j+1)%n];quad([x,y+.2,z],[u,y+.2,v],center,center,0x46525a,5)}
 }
 if(historic&&!lakeHall){for(let j=0;j<n;j++){let a=r[j],b=r[(j+1)%n];line([a[0],y+.3,a[1]],[b[0],y+.3,b[1]],.85,.7,0x564637)}}
 for(const row of rings)for(let i=0;i<row.length;i++){
  const [x,z]=row[i],[u,v]=row[(i+1)%row.length],len=hypot(u-x,v-z)
  if(floors>=5&&max(abs(cx),abs(cz))<3400)line([x,y+.43,z],[u,y+.43,v],.48,.82,0xd4cbbe)
 }
 if(hardware){
  const [w,tall]=hardware
  box(cx,y,cz,w,tall,w*.82,0xadaaa1)
  if(floors>=6&&era===6&&max(abs(cx),abs(cz))<2800){
    for(let u of [-1,1])for(let v of [-1,1])box(cx+u*.78,y,cz+v*.75,.15,3,.15,0x4a5050)
    for(let k=0;k<12;k++){
     const p=t=>[cx+1.19*cos(t*PI/6),y+4.93,cz+1.19*sin(t*PI/6)]
     line(p(k),p(k+1),.34,1.94,0xa2ada9)
    }
    box(cx,y+4.9,cz,2.19,.16,2.22,0x909e9e)
  }
  if(floors>=4&&era<5&&max(abs(cx),abs(cz))<2700){
   box(cx-w*.192,y+3.89,cz,.77,.75,.79,0x907c6e)
   box(cx-w*.192,y+4.63,cz,.93,.105,.95,0xb9ae97)
   for(let t of [-1,1])box(cx+t*.34,y+3.6,cz+.46,.12,.6,.123,0xc9c9bc)
  }
  if(floors>=6&&max(abs(cx),abs(cz))<2850){
   box(cx,y+3.65,cz,w+.17,.27,w*.9,0xd3cfbf)
   if(n%3===0){
    box(cx+.81,y+4,cz,.14,4.6,.14,0x52575a)
    for(let h of [5,6.2,7.4])box(cx+.81,y+h,cz,1.56,.086,.14,0x787873)
   }else{
    box(cx,y+3.98,cz,2.21,1.65,1.91,0xa3acad)
    for(let h of [4.14,5.4])box(cx,y+h,cz,2.32,.13,2.01,0x717579)
   }
  }
  if(floors>=10)box(cx,y+3,cz,1.15,1,1.15,0xc7c5bb)
 }
 if(writer.count>60000)flush()
 }
 if(writer.count)flush()
 b.near=scene.children.slice(start)
 b.loaded=true
}
const pending=[],forward=vec(),ahead=vec()
function selectBlocks(p,zoom){
 const tier=U.quality.value,radius=[540,925,1990][tier]*zoom
 const full=settings.photo||settings.capture||tier===2
 ahead.copy(p).addScaledVector(cam.getWorldDirection(forward),210)
 pending.length=0
 for(const b of blocksLOD){
  const d=b.sphere.distanceToPoint(p),next=b.sphere.distanceToPoint(ahead)
  const close=!past&&d<radius+(b.close?72:0)
  b.far.visible=!past&&d<[4500,7200,15800][tier]
  if(!b.loaded&&!past&&(close||next<radius)){
   b.rank=d*.7+next*.3;pending.push(b)
  }
  if(b.loaded&&!close&&(d>radius+380||past)){
   for(const m of b.near){scene.remove(m);m.geometry.dispose()}
   b.near=[];b.loaded=false
  }else for(const m of b.near)m.visible=close
  b.close=close
 }
 if(!pending.length)return
 pending.sort((a,b)=>a.rank-b.rank)
 const limit=performance.now()+2
 for(const b of pending){
  if(!full&&performance.now()>limit)break
  materialize(b)
  for(const m of b.near)m.visible=b.close
 }
}
const tracks=[],paths=[],access=new Map()
road.ports=d.streets.access
for(let [id,side,s] of road.ports){
 if(!access.has(id))access.set(id,[])
 access.get(id).push([side,s])
}

function placeLamp(x,y,z,power=.56,historic=false,halo=true){
 if(halo)lamps.push(x,y,z)
 fixtures.push([x,y,z,power,historic])
}
for(const [number,[w,b,kind,points]] of d.roads.entries()){
 if(oldRoads.has(number))continue
 if(points.some(([x,z])=>abs(x+361)<27&&abs(z+7)<34)&&w<10)continue
 const joints=access.get(number)||[]
 const small=kind==='service'||kind==='path'||kind==='rail'
 const deck=b?(small?2.5:5.8):0
 let path=[],total=0
 const downtown=points.some(([x,z])=>abs(x+772)<6&&z>472&&z<711)&&w>12
 const pathLength=points.slice(1).reduce((sum,[x,z],i)=>sum+hypot(x-points[i][0],z-points[i][1]),0)
 for(let j=1;j<points.length;j++){
  const [x,z]=points[j-1],[u,t]=points[j]
  const l=hypot(u-x,t-z),seg=max(1,Math.ceil(l/(b?22:8)))
  if(l<.1)continue
  const nx=(t-z)/l,nz=(x-u)/l
  const segStart=total;function point(f,off=0,plus=0){
   const X=mix(x,u,f),Z=mix(z,t,f)
   let dst=segStart+l*f,cap=min(dst,pathLength-dst)
   let ramp=clamp(cap/(small?12:33),0,1);ramp=ramp*ramp*(3-2*ramp)
   if(b&&abs(Z-11)<28&&X>215&&X<499)ramp=clamp(min((X-247)/29,(469-X)/30),0,1)
   let Y=height(X,Z)+.51
   if(b)Y=mix(Y,max(wh(X,Z)+deck,Y),ramp)
   if((kind==='motorway'||kind==='trunk')&&Z>7600&&Z<9650){
    const near=road.nearest(X,Z,157)
    if(near)Y=max(Y,near.a.y+11.4-max(near.d-26,0)*.096)
   }
   for(const [side,s] of joints){
    const amount=clamp((47-(side?pathLength-dst:dst))/33,0,1)
    const p=road.nearest(X,Z,22)
    Y=mix(Y,(p?.a.y??road.loc(s).y)+.047,amount)
   }
   return [X+nx*off,Y+plus,Z+nz*off]
  }
  for(let i=0;i<seg;i++){
   const a=point(i/seg),e=point((i+1)/seg)
   if(!path.length)path.push([0,...a,nx,nz])
   total+=l/seg;path.push([total,...e,nx,nz])
   if(b||!small||kind==='service'){

    const lifted=b||(!joints.length&&a[1]>height(a[0],a[2])+1.1)
    const palaceApproach=kind==='service'&&abs((a[0]+e[0])*.5+111)<12&&abs((a[2]+e[2])*.5+101)<22
    line(a,e,w,lifted?1.85:.38,palaceApproach?0x938e81:kind==='path'?0xc6b294:kind==='rail'?0x84766b:0x676c6e,
         palaceApproach?stoneCoping:small?0:6)
    if(!lifted&&w>=10&&!small&&kind!=='motorway'&&total>8&&total<pathLength-8){
     for(const j of [-1,1]){
      const o=j*(w*.5+.41)
      const edge=t=>{const p=point(t,o+j*.41,.025),q=point(t,o+j*2.16);q[1]=height(q[0],q[2])-.13;return [p,q]}
      const [p,r]=edge(i/seg),[q,s]=edge((i+1)/seg)
      if(Math.max(p[1]-r[1],q[1]-s[1])>.68)quad(p,q,s,r,0x938776,7)
      line(point(i/seg,o,.126),point((i+1)/seg,o,.126),.83,.28,0xada495,7)
     }
    }
    if(lifted){
     for(let s of [-1,1])line(point(i/seg,w*.47*s,.96),point((i+1)/seg,w*.47*s,.96),.6,.99,0xd4caba)
     if(!small&&!road.nearest(a[0],a[2],15)&&floor(total/24)!==floor((total-l/seg)/24)){
      box(a[0],a[1]-16,a[2],3,15,3,0xafaca0)
      for(let s of [-1,1]){
       const p=point(i/seg,w*.46*s,5.65),q=point(i/seg,w*.46*s,0)
       box(...q,.23,5.8,.23,0x456069)
       box(...p,.49,.3,.49,0xffdaa2,3)
       placeLamp(...p)
      }
     }
     for(let s of [-1,1]){
      line(point(i/seg,w*.5*s,.21),point((i+1)/seg,w*.5*s,.21),.19,.21,0xe1b25c,3)
      line(point(i/seg,w*.48*s,-1.76),point((i+1)/seg,w*.48*s,-1.76),.55,.76,0x4b5657)
     }
    }
    if(!small&&w>=8&&!road.nearest(a[0],a[2],12+w*.55)&&!(abs(a[0]+772)<35&&a[2]>480&&a[2]<705)&&max(abs(a[0]),abs(a[2]))<4400&&floor(total/39)!=floor((total-l/seg)/39)){
     let p=point(i/seg,w*.52)
     placeLamp(p[0],p[1]+6.6,p[2]);line([p[0],p[1]+6.5,p[2]],[p[0]+nx*.89,p[1]+6.5,p[2]+nz*.89],.21,6.8,0x64605a)
    }
   }
  }
 }
 if(path.length>1&&kind!=='rail'&&kind!=='path'){
  const points=path.map(a=>a.slice(1,4))
  for(const [side,s] of joints){
   const c=road.loc(s)
   const prev=points[side?points.length-1:0]
   const b=[c.x,c.y+.041,c.z]
   if(Math.hypot(prev[0]-b[0],prev[2]-b[2])>1){
    line(prev,b,w,.51,0x5d6060,6)
    if(side)points.push(b);else points.unshift(b)
   }
  }
  paths.push({id:number,name:d.streets.tags[number],w,kind,points})
 }
 if(!downtown&&!small&&w>=7&&total>64&&path.some(v=>abs(v[1])<3400&&v[3]<10500&&v[3]>-3500)){
  for(let i=0;i<Math.ceil(total/85);i++)tracks.push({path,total,w,offset:rand()*total,speed:(rand()>.5?1:-1)*(7+rand()*7)})
 }
 if(writer.count>210000)flush()
}
flush()
for(let s of [-1,1])for(let i=0;i<6;i++){
 const path=[[0,-773.4,14.91,482.5,1,-.0123],[219.5,-770.7,14.91,702,1,-.0123]]
 tracks.push({path,total:219.5,w:14,offset:(i+.22)*36.58,speed:s*(7.6+.16*s),street:true,rank:i})
}
transport({d,U,box,line,quad,scene,placeLamp,flush,road,paths,height})
d.links.forEach(([a,b,w,name],i)=>{
 const p=[a[0],a[1]+.036,a[2]],q=[b[0],b[1]+.036,b[2]]
 line(p,q,w,.58,0x68696e,6)
 paths.push({id:-20-i,name,w,kind:'link',points:[p,q]})
})
flush()
yards({sites:d.yards,height,box,line,quad});flush()
const packing=prepareBatches()
packing.submit(scene,mat)
const forecourt=[]
avenue({road,box,line,quad,placeLamp,flush,scene,forecourt})
terminal({box,line,quad,height,scene,plant:(...args)=>forecourt.push(args)});flush()
oldStation({box,line,quad,height,scene,placeLamp});flush()
urbanArt({scene,road,height,box,line,quad,placeLamp,flush})
publicSpace({scene,road,paths,box,line,quad,flush,placeLamp,height})
const heritageStart=scene.children.length
heritageDetails.push(placePuleModel(add,mat,height))
heritageDetails.push(placePuningModel(add,mat,height))
heritageDetails.push(placeXumiModel(add,mat,height))
heritageDetails.push(placeAnyuanModel(add,mat,height))
heritageDetails.push(placeShuxiangModel(add,mat,height))
heritageDetails.push(placePurenModel(add,mat,height))
heritageDetails.push(placeWenjinModel(add,mat,height))
heritageDetails.push(placeDehuiModel(add,mat,height))
heritageDetails.push(placeRuyiModel(add,mat,height))
heritageDetails.push(placeShuifangModel(add,mat,height))
heritageDetails.push(placeLengModel(add,mat,height))
for(const side of [-1,1]){
 const [x,z]=lengPoint(1.72*side,1.54)
 placeLamp(x,height(...lengCenter)+3.69,z,.57,true,false)
}
heritageDetails.push(placeYingModel(add,mat,height))
for(const side of [-1,1]){
 for(const [u,v,h,power] of [[3.2,4.1,3.71,.65],[3.1,yingSite.rear+3.6,3.76,.55],[1.12,.114,3.29,.58],[1.06,yingSite.rear+.114,3.02,.53],[18.065,-15.73,2.45,.49],[17.8,12.4,2.58,.59],[20.72,12.4,2.44,.61]]){
  const [x,z]=yingPoint(u*side,v)
  placeLamp(x,height(...yingHall)+h,z,power,true,false)
 }
}
heritageDetails.push(placeYueModel(add,mat,height))
for(const side of [-1,1]){
 for(const [u,v,h,power] of [[3.72,yueSite.gate-.68,2.9,.61],[3.45,yueSite.hall+4.07,4.35,.46],[3,yueSite.hall+.99,3.81,.56]]){
  const [x,z]=yuePoint(u*side,v)
  placeLamp(x,height(...yueGate)+h,z,power,true,false)
 }
}
for(const [x,z] of yueArcadeLights)placeLamp(x,height(...yueGate)+2.6,z,.69,true,false)
heritageDetails.push(placeShuiliuModel(add,mat,height))
for(const u of [-2.07,2.07]){
 const [x,z]=shuiliuPoint(u,4.65)
 placeLamp(x,height(shuiliuSite.x,shuiliuSite.z)+3.63,z,.38,true,false)
}
for(const [u,v,y,power] of [[-4.25,5.42,3.53,.46],[4.25,5.42,3.53,.46],[0,-1.1,2.95,.63]]){
 const [x,z]=shuifangPoint(u,v)
 placeLamp(x,height(shuifangSite.x,shuifangSite.z)+y,z,power,true,false)
}
for(const [u,v,y] of [[-6.45,4.9,4.31],[6.45,4.9,4.31],[-6.48,42.4,3.65],[6.48,42.4,3.65]]){
 const [x,z]=ruyiPoint(u,v)
 placeLamp(x,height(ruyiSite.x,ruyiSite.z)+y,z,.57,true,false)
}
for(const u of [-6.5,0,6.5]){
 const [x,z]=dehuiPoint(u,3.31)
 placeLamp(x,height(dehuiSite.x,dehuiSite.z)+8.60,z,.78,true,false)
}
{
 const [x,z]=dehuiPoint(0,1.1)
 placeLamp(x,height(dehuiSite.x,dehuiSite.z)+3.26,z,.68,true,false)
}
{
 const {x,z}=xumiSite,y=height(x,z)
 for(const u of [-7.7,-2.6,2.6,7.7])placeLamp(x+u+.52,y+22.25,z+10.45-u*.052,.48,true)
}
{
 const {x,z}=puningSite,y=height(x,z)
 const angle=Math.PI/18,across=Math.cos(angle),forward=Math.sin(angle)
 for(const offset of [-11.72,-4.62,4.62,11.72]){
  placeLamp(x+offset*across+13.9*forward,y+5.16,z-offset*forward+13.9*across,.52,true)
 }
}
const garden=monuments({box,line,quad,surface,height,rand,
 rockAsset:()=>{westRockDetails=placeWestRock(scene,mat,height)},
 jinshanModel:(x,y,z)=>{heritageDetails.push(placeJinshanModel(add,mat,x,y,z))},
 yanyuModel:(x,y,z)=>{heritageDetails.push(placeYanyuModel(add,mat,x,y,z))},
 lizhengModel:(x,y,z)=>{heritageDetails.push(placeLizhengModel(add,mat,x,y,z))},
 nanmuModel:(x,y,z)=>{heritageDetails.push(placeNanmuModel(add,mat,x,y,z))},
 bridgeModel:()=>{heritageDetails.push(placeShuixinModel(add,mat))},
 yongyouModel:(x,y,z)=>{heritageDetails.push(placeYongyouModel(add,mat,x,y,z))},
 putuoModel:(x,y,z)=>{heritageDetails.push(placePutuoModel(add,mat,x,y,z))},
 placeLamp:(x,y,z,power=.77,halo=true)=>placeLamp(x,y,z,power,true,halo),scene,flush,water:lakeSurfaces,plant:(...args)=>forecourt.push(args)})
const heritageEnd=scene.children.length
oldTown({box,line,quad,height,flush})
const historic=scene.children.slice(heritageEnd)
const afterOld=scene.children.length
const trains=tracks48(scene,d.roads[1047][3],height,line,flush)
const walkStep=street({box,line,quad,height,placeLamp,scene,U,rand,flush,paths,plant:(...v)=>forecourt.push(v)})
const player=playerVehicle(scene,d.fleet)
const navIndex=worldIndex(d,road,paths,height,walkStep.obstacles)
navIndex.water=d.water
const backgroundRoutes=typeof Worker==='function'?routeBackground(()=>({
 data:{boulevard:d.boulevard,buildings:d.buildings,districts:{use:d.districts.use},
  streets:{parking:d.streets.parking},courts:d.courts,water:d.water},
 rows:road.rows,paths,heights:d.h,fixtures:walkStep.obstacles
})):null
let graph
Object.defineProperty(navIndex,'graph',{get:()=>graph??=planner(navIndex)})
const boating=riverfront({scene,box,line,quad,placeLamp,water,d,flush})
packing.submit(scene,mat)
const facadeLamps=lampField(fixtures),lampTarget=vec()
U.facadeLamps.value=facadeLamps.uniform
const lightGeo=new T.BufferGeometry()
attrib(lightGeo,'position',lamps,3)
const lights=new T.Points(lightGeo,shader(`varying float fade;void main(){vec4 q=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*q;gl_PointSize=clamp(4900./max(1.,-q.z),1.8,35.);fade=1.-smoothstep(2700.,7100.,-q.z);}`,`uniform float night,dusk;varying float fade;void main(){float r=distance(gl_PointCoord,vec2(.5));float f=.36*exp(-8.*r)+.63*exp(-115.*r*r);gl_FragColor=vec4(vec3(1.,.53,.19)*f*fade*(night+dusk*.24),1.);}`,{blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
scene.add(lights)
// Instanced vehicles
const carGeo=vehicles()
const carMat=shader(`attribute float section; varying float code;varying vec3 paintV,nrm,pp;
void main(){vec4 q=instanceMatrix*vec4(position,1.);pp=q.xyz;paintV=instanceColor;code=section;nrm=mat3(instanceMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*q;}`,
 S.common+`varying float code;varying vec3 paintV,nrm,pp;void main(){
 vec3 c=code<.5?paintV:code<1.5?vec3(.145,.238,.285):code<2.5?vec3(.062):code<3.5?vec3(.86,.87,.78):code<4.5?vec3(.72,.105,.06):code<5.5?vec3(.58):vec3(.19,.35,.68);
 vec3 v=normalize(cameraPosition-pp);
 if(code<1.5){
  vec3 glossy=reflect(-v,normalize(nrm));
  float F=pow(1.-abs(dot(normalize(nrm),v)),3.);
  c=mix(c,air(),smoothstep(.02,.82,glossy.y)*(code>.5?.36:.096)+.12*F);
 }
 c=lighting(c,max(0.,dot(normalize(nrm),sun)),shadow(pp+vec3(0.,.4,0.)));
 if(code>2.5&&code<3.5)c+=vec3(1.,.82,.57)*(.28+night);if(code>3.5&&code<4.5)c+=vec3(.97,.094,.026)*(.23+night);
 gl_FragColor=vec4(haze(c,pp),1.);}`)
const residential=courtYards({scene,d,line,box,height,flush,forecourt,geo:carGeo,material:carMat})
const simTraffic=flow(scene,navIndex,road,d.fleet,carMat),bike=cycles(scene)
const closeCars=[d.fleet.Saloon,d.fleet.Taxi].map(g=>{
 const m=new T.InstancedMesh(g.clone().rotateY(PI).translate(0,-.88,0),carMat,96)
 m.frustumCulled=false;m.setColorAt(0,new T.Color());scene.add(m);return m
})
const paint81=new T.Color()
const cars=new T.InstancedMesh(carGeo,carMat,tracks.length),dummy=new T.Object3D()
cars.frustumCulled=false;scene.add(cars)
tracks.forEach((t,i)=>cars.setColorAt(i,new T.Color().fromArray(rgb(pick([0xffffff,0xece3d4,0xc8cccf,0x31383c,0x353f49,0xd25431,0x38586b])))))
const distantCars=new T.InstancedMesh(vehicles(true),carMat,tracks.length)
distantCars.frustumCulled=false;distantCars.setColorAt(0,new T.Color());scene.add(distantCars)
const swatch=cars.instanceColor.array.slice()
const clipCars=new T.Frustum(),viewClip=new T.Matrix4()
function moveCars(time,driving){
 cars.count=distantCars.count=0
 cam.updateMatrixWorld()
 clipCars.setFromProjectionMatrix(viewClip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 for(const plane of clipCars.planes)plane.constant+=8
 const limit=[1730,3010,5900][U.quality.value]**2
 const detail=[164,265,505][U.quality.value]**2
 let lit=0
 closeCars.forEach(m=>m.count=0)
 for(const l of U.convoy.value)l.set(1e6,1e6,0,0)
 tracks.forEach(({path,total,w,offset,speed,street,rank},i)=>{
  let p=((offset+time*speed)%total+total)%total,sign=speed>0?1:-1
  if(street){
   let phase=time%22
   // Stagger starts and arrivals. Stop behind the line before the next green phase.
   const start=rank*.59,end=14.15+rank*1.34,accel=1.6
   let u=clamp(phase-start,0,end-start),left=end-start-u
   let motion=(u<accel?u*u/(2*accel):left<accel?end-start-accel-left*left/(2*accel):u-accel*.5)/(end-start-accel)
   const stop=sign>0?94:110
   p=(stop+sign*(motion*total-rank*(sign>0?8.6:9.8))+total*3)%total
  }
  let a=0,b=path.length-1
  while(b-a>1){let m=(a+b)>>1;if(path[m][0]<=p)a=m;else b=m}
  let A=path[a],B=path[b],t=(p-A[0])/(B[0]-A[0]),lane=street&&sign<0?-2.12:w*.23*sign
  dummy.position.set(mix(A[1],B[1],t)-lane*B[4],mix(A[2],B[2],t)+.89,mix(A[3],B[3],t)-lane*B[5])
  if(driving&&(dummy.position.distanceToSquared(cam.position)<75||player.car.visible&&dummy.position.distanceToSquared(player.car.position)<30))return
  if(!clipCars.containsPoint(dummy.position)&&dummy.position.distanceToSquared(cam.position)>90**2)return
  dummy.rotation.y=Math.atan2((B[1]-A[1])*sign,(B[3]-A[3])*sign)
  const dist=dummy.position.distanceToSquared(cam.position)
  if(dist>limit)return
  const m=closeCars[i%7===0?1:0]
  if(dist<108**2&&m.count<96){
   if(lit<4&&dist<62**2)U.convoy.value[lit++].set(dummy.position.x,dummy.position.z,sin(dummy.rotation.y),cos(dummy.rotation.y))
   dummy.updateMatrix();m.setMatrixAt(m.count,dummy.matrix)
   if(i%7)paint81.fromArray(swatch,3*i);else paint81.setRGB(.96,.72,.24)
   m.setColorAt(m.count++,paint81);return
  }
  const target=dist>detail?distantCars:cars
  dummy.updateMatrix();target.setMatrixAt(target.count,dummy.matrix)
  target.setColorAt(target.count++,paint81.fromArray(swatch,3*i))
 })
 for(const m of closeCars)m.instanceColor.needsUpdate=m.instanceMatrix.needsUpdate=true
 for(const batch of [cars,distantCars]){
  if(batch.count){
   for(const b of [batch.instanceMatrix,batch.instanceColor]){
    b.clearUpdateRanges();b.addUpdateRange(0,batch.count*b.itemSize);b.needsUpdate=true
   }
  }
 }
}
// V18 • sun vector and a quantised, camera-following directional shadow map.
// Cache the pass between appreciable changes to the light or the visible footprint.
const lightCam=new T.OrthographicCamera(-1,1,1,-1,10,15000)
const sz=min(3072,R.capabilities.maxTextureSize),shadowRT=new T.WebGLRenderTarget(sz,sz)
shadowRT.depthTexture=new T.DepthTexture(sz,sz,T.UnsignedIntType)
shadowRT.depthTexture.minFilter=shadowRT.depthTexture.magFilter=T.NearestFilter
const depthOnly=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
U.depthTex.value=shadowRT.depthTexture
U.flatDepthSlope={value:0};U.pcf={value:1.0/sz};U.bias={value:.00014}
let prevSun=vec(),prevEye=vec(0,1e6,0),lastExtent=0,lastTime=-10,lastShore=0
function sunlight(light,time,dawn,solar){
 const eye=cam.position,local=eye.y-height(eye.x,eye.z)<65
 const palace=local&&Math.abs(eye.x+362)<40&&eye.z>-72&&eye.z<20
 const lakeClose=eye.y<52&&eye.z> -956&&eye.z< -705&&eye.x> -355&&eye.x<145
 const shoreCasters=lakeClose&&U.quality.value>0&&light<1.95?grove.shadowCasters(eye):[]
 const shoreKey=shoreCasters.reduce((sum,mesh)=>sum+mesh.id,0)
 const shoreStep=shoreCasters.length?grove.shadowInterval(eye):Infinity
 const extent=palace?52:lakeClose?126:local?(U.quality.value===2?412:595):3020
 const direction=sceneLight(light,dawn,U.season.value,solar)
 U.dawn.value=dawn
 U.lakeShadow.value=lakeClose?1:0
 U.lowSun.value=direction.twilight
 sun.set(direction.x,direction.y,direction.z)
 const shift=prevEye.distanceTo(eye),angle=prevSun.distanceTo(sun)
 if(shoreKey===lastShore&&shift<extent*.17&&extent===lastExtent&&angle<.00065&&time>=lastTime&&time-lastTime<shoreStep-1e-6)return
 if(shoreKey===lastShore&&shift<extent*.17&&extent===lastExtent&&angle<.10&&time>=lastTime&&time-lastTime<Math.min(.105,shoreStep*.75))return
 prevEye.copy(eye);prevSun.copy(sun);lastExtent=extent;lastTime=time;lastShore=shoreKey
 const mid=palace?vec(-362,23,-37):eye.clone().addScaledVector(cam.getWorldDirection(vec()),lakeClose?38:local?196:730)
 if(!palace)mid.y=height(mid.x,mid.z)+(lakeClose?13:60)
 lightCam.left=lightCam.bottom=-extent;lightCam.right=lightCam.top=extent
 lightCam.near=palace?36:lakeClose?16:10
 lightCam.far=palace?290:lakeClose?530:15000
 lightCam.position.copy(sun).multiplyScalar(palace?155:lakeClose?260:7500).add(mid)
 lightCam.lookAt(mid);lightCam.updateProjectionMatrix();lightCam.updateMatrixWorld()
 // Light camera is Y-up. One UV row on a level receiver moves along
 // the light axis in proportion to the cotangent of the solar altitude.
 U.flatDepthSlope.value=2*extent*Math.hypot(sun.x,sun.z)/(max(.08,sun.y)*(lightCam.far-lightCam.near))
 U.bias.value=(palace?.00028:lakeClose?.00023:local?.000039:.000155)*(1+.35*U.lowSun.value)
 const disabled=[]
 for(let m of scene.children){
  if(!m.visible||palace&&grove.pines.includes(m))continue
  if(m===sky||m===lights||m===water||m===cars||m.isInstancedMesh&&!(m===exterior.mesh&&local&&U.quality.value>0)||m.isPoints||m.isLine||m.geometry?.isInstancedBufferGeometry||m.isGroup){
   m.visible=false;disabled.push(m)
  }
 }
 const pineMaterials=grove.pines.map(mesh=>mesh.material)
 for(const mesh of shoreCasters)mesh.visible=true
 if(palace)for(const mesh of grove.pines)mesh.material=grove.pineDepth
 for(const {tile} of tileMeshes)tile.material=groundDepth
 scene.overrideMaterial=depthOnly
 R.setRenderTarget(shadowRT);R.render(scene,lightCam);R.setRenderTarget(null)
 for(const mesh of shoreCasters)mesh.visible=false
 for(const {tile} of tileMeshes)tile.material=groundMat
 scene.overrideMaterial=null;grove.pines.forEach((mesh,i)=>{mesh.material=pineMaterials[i]});for(let o of disabled)o.visible=true
 U.shadowMatrix.value.multiplyMatrices(lightCam.projectionMatrix,lightCam.matrixWorldInverse)
}
const crown=vegetationAtlas()
const crownTexture=new T.DataTexture(crown.data,crown.width,crown.height)
crownTexture.magFilter=T.LinearFilter;crownTexture.minFilter=T.LinearMipmapLinearFilter
crownTexture.generateMipmaps=true;crownTexture.needsUpdate=true
U.crown.value=crownTexture
const scenicCrown=scenicPineAtlas()
const scenicTexture=new T.DataTexture(scenicCrown.data,scenicCrown.width,scenicCrown.height)
scenicTexture.magFilter=T.LinearFilter;scenicTexture.minFilter=T.LinearMipmapLinearFilter
scenicTexture.generateMipmaps=true;scenicTexture.needsUpdate=true
U.scenicCrownMap={value:scenicTexture}
U.treeEye={value:cam.position}
const treeMat=shader(S.treeV,S.treeF,{side:T.FrontSide,alphaToCoverage:true})
const batches=new Map(),pGeo=new T.PlaneGeometry()
const clearings=[[53,-856,25],[-263,-807,21],[dehuiSite.x,dehuiSite.z,19],[xumiSite.x,xumiSite.z-22,72],[502,-3850,55],[502,-3784,52],[2803,-1584,25],[2692,-1907,24],[-713,635,22]]
const grounds=[[...lengCenter,5.42,5.14],[yingSite.x,yingSite.z-6,26,31],...yueRoofs.map(([x,z,w,d])=>[x,z,w/2+1,d/2+1]),[yueSite.x,yueSite.z+8,4.65,21],[shuiliuSite.x,shuiliuSite.z,9.5,8],[-347.3,-955.8,5.2,6.9],[shuifangSite.x,shuifangSite.z,17.9,8.4],[shuifangSite.x,shuifangSite.z-9.1,8.0,3.8],[-167,-808,6.0,7.1],[-184,-810,4.4,3.8],[ruyiSite.x,ruyiSite.z,17.2,9.0],[ruyiGate.x,ruyiGate.z,13.0,6.2],[-86,-87,8,7],[-130,-130,7,6],[918,-1192,9,11],[wenjinSite.x,wenjinSite.z,16,10],[wenjinSite.x,wenjinSite.z+16.2,11.3,7],[wenjinGate.x,wenjinGate.z,6.3,5.1],[puningSite.x,puningSite.z,38,31],[puleSite.x-3,puleSite.z,30,28],[shuxiangSite.x,shuxiangSite.z,14,11],[-1747,-3664,7,7],[-1769,-3505,12,6],[anyuanSite.x-7,anyuanSite.z+6,32,31],[purenSite.x,purenSite.z,18,14],[922,-1125,11,13],[919,-1168,13,9],[913,-1265,12,8],[-583,-1638,76,18],[-1287,-1150,14,14],[-840,-2000,14,14],[-605,-982,14,14]]
// Index the small clearings once; most of the forest is outside these cells.
const clearingCells=new Map()
const clearingKey=(x,z)=>floor(x/128)+512*floor(z/128)
function reserve(x,z,w,l,round){
 const area={x,z,w,l,round}
 for(let u=floor((x-w)/128);u<=floor((x+w)/128);u++){
  for(let v=floor((z-l)/128);v<=floor((z+l)/128);v++){
   const key=u+512*v
   if(!clearingCells.has(key))clearingCells.set(key,[])
   clearingCells.get(key).push(area)
  }
 }
}
for(const [x,z,r] of clearings)reserve(x,z,r,r,true)
for(const [x,z,w,l] of grounds)reserve(x,z,w,l,false)
reserve(-362,-29,20,16,false)
for(const [x,z] of resortPines)reserve(x,z,2.1,2.1,true)
for(const [x,z,w] of d.streets.parking)reserve(x,z,w*.5+1,8,false)
function cleared(x,z){
 const areas=clearingCells.get(clearingKey(x,z))
 if(!areas)return false
 return areas.some(a=>a.round?(x-a.x)**2+(z-a.z)**2<a.w*a.w:abs(x-a.x)<a.w&&abs(z-a.z)<a.l)
}
const habitat=vegetationHabitat(d,height,gardenRoofs),sightline=sightlines()
function plant(x,y,z,h,site,placement){
 if(inShuixinInlet(x,z))return
 const form=plantForm(x,y,z,h,site,placement)
 const fit=placement==='planted'?1:canopyFit(form,{...site,corridor:sightline(x,z)},placement)
 if(!fit)return
 form.profile[0]*=fit;form.profile[1]*=fit
 const key=floor(x/768)+'_'+floor(z/768)
 let batch=batches.get(key)
 if(!batch)batches.set(key,batch=[[],[],[],[]])
 const [ins,colors,types,profiles]=batch
 ins.push(x,y,z,form.height)
 colors.push(...form.tint)
 types.push(form.model)
 profiles.push(...form.profile)
}
for(let i=0;i<d.trees.length;i+=3){
 if(cropped.has(i/3))continue
 const x=d.trees[i],z=d.trees[i+1],h=d.trees[i+2],y=height(x,z)
 if(cleared(x,z))continue
 if(x< -1670&&x> -1990&&z>412&&z<810&&d.streets.tunnel.some(([a,b,c])=>(a-x)**2+(c-z)**2<100&&b+11>y))continue
 if((abs(x+1008)<70&&abs(z+3600)<81)||(abs(x+1008)<8&&z>-3530&&z<-3250)||(abs(x+361)<38&&abs(z-14)<39)||(abs(x-502)<27&&abs(z+3910)<25))continue
 const slope=hypot(height(x+6,z)-height(x-6,z),height(x,z+6)-height(x,z-6))/12
 if(slope>.72)continue
 const site=habitat.site(x,y,z)
 if((site.shore<6||y<wh(x,z)+1.3)&&navIndex.wet(x,z))continue
 if(plantRandom(x,z,10)>treeDensity(site,slope,h)||navIndex.collides(x,y,z,1.45))continue
 const elevation=clamp((y-79)/193,0,1)
 plant(x,y-.26,z,h*(1.04-elevation*.13-slope*.15),site)
 // Small, irregular groups of understory away from high-exposure crests and open facades.
 if(h<5||y<27||slope>.44||site.shore<11||site.building<12||
    plantRandom(x,z,11)>.15*(.56+site.grove*.53)*(1-site.exposed*.82))continue
 const angle=plantRandom(x,z,12)*PI*2,count=1+floor(plantRandom(x,z,13)*3)
 for(let k=0;k<count;k++){
  const a=angle+k*1.91,r=2.2+3.4*plantRandom(x,z,14+k)
  const u=x+sin(a)*r,v=z+cos(a)*r,Y=height(u,v)
  if(cleared(u,v)||abs(Y-y)>r*.58)continue
  const edge=habitat.edges(u,v)
  if(edge.shore<8||edge.building<8||Y<wh(u,v)+1.3&&navIndex.wet(u,v)||navIndex.collides(u,Y,v,1.2))continue
  plant(u,Y-.08,v,1.04+1.42*plantRandom(u,v,20),{...site,...edge},'shrub')
 }
}
// Keep the axial view clear while framing the eaves with courtyard pines.
for(const [u,v,h,species] of [
 [-8.1,-3.9,10.8,'pine'],[8.7,-2.9,12.6,'pine'],[10.9,5.3,9.3,'pine'],[-10.1,5.8,8.4,'pine'],
 [-10.9,22.8,11.7,'pine'],[11.3,21.8,9.4,'pine'],[-15.6,23.6,8.3,'willow'],[16.4,26.8,11,'willow'],
 [-27.9,5.2,12.6,'pine'],[-20.1,-7,10.1,'pine'],[20,-7.5,11,'pine'],[21.2,7,13.7,'pine'],

]){
 const [x,z]=yuePoint(u,v)
 forecourt.push([x,height(x,z)-.14,z,h,species])
 for(let i=0;i<4;i++){
  const [a,b]=yuePoint(u+1.3*cos(2.4*i+u),v+1.5*sin(2.4*i+v))
  forecourt.push([a,height(a,b)-.11,b,.65+.68*plantRandom(a,b,6),'planted'])
 }
}
for(const [u,v,h] of [
 [-6.1,9.2,13.1],[6.6,9.8,12.6],[-11.7,8.3,10.1],[11.37,17,12.3],
 [-8.75,18.47,14.1],[5.7,16.3,10.3],[-8.4,-10.21,12.35],[7.2,-10.94,14.7],
 [-5.92,-21.4,10.4],[9.57,-21.48,12.6],[-11.6,-22.3,8.4]
]){
 const [x,z]=yingPoint(u,v)
 forecourt.push([x,height(x,z)-.1,z,h,'pine'])
}
// Frame both sets of through windows and keep the inside of the west bend open.
for(const [u,v,h] of [[-13.72,18.46,10.52],[-10.11,11.09,10.38],[13.72,8.12,11.7],
 [8.57,16.87,10.65],[-30.56,6.3,11.52],[-32.12,17.31,9.62],[31.89,14.87,12.13]]){
 const [x,z]=yingPoint(u,v)
 forecourt.push([x,height(x,z)-.12,z,h,'pine'])
}
for(const [u,v] of [[-10.3,10.96],[-14.89,7.43],[-13.25,18.47],[8.13,8.1],[13.57,16.88],
 [-29.8,11.32],[-29,14.37],[28.51,10.33],[29.5,14.26]]){
 for(let j=0;j<7;j++){
  const r=.61*Math.sqrt(j)
  const [x,z]=yingPoint(u+r*Math.cos(j*2.4),v+.64*r*Math.sin(j*2.4))
  forecourt.push([x,height(x,z)-.083,z,.53+.46*plantRandom(x,z,24),'planted'])
 }
}
// Low, irregular islands of foliage frame the path without obscuring the open bay.
for(const [u,v,h,species] of [[-11.2,-6.5,11.4,'pine'],[-10.85,2.1,9.6,'willow'],[1.5,-11.2,10.7,'pine'],[-13.7,-12,14.2,'pine']]){
 const [x,z]=lengPoint(u,v)
 forecourt.push([x,height(x,z)-.1,z,h,species])
}
for(const [u,v,r,n] of [[-5.6,1.77,1.68,11],[-4.3,5.2,1.37,9],[4.51,5.26,1.26,9],
 [-7.3,-4.3,2.5,12],[-10.74,2,1.9,10],[4.92,-6.22,1.02,7],[-3.55,10.66,1.4,8]]){
 for(let i=0;i<n;i++){
  const a=i*2.4+u,d=r*Math.sqrt((i+.33)/n)
  const [x,z]=lengPoint(u+cos(a)*d,v+sin(a)*d*.76)
  forecourt.push([x,height(x,z)-.09,z,.49+.72*plantRandom(x,z,32),'planted'])
 }
}
for(const [x,z,h] of lakeUnderstory(sightline)){
 const y=height(x,z)
 if(!navIndex.wet(x,z)&&!navIndex.collides(x,y,z,.38))forecourt.push([x,y-.045,z,h,'planted'])
}
for(const [x,z,h] of lakeTrees)forecourt.push([x,height(x,z),z,h,'grove'])
for(const [x,y,z,h,species] of forecourt){
 plant(x,y,z,h,{...habitat.edges(x,z),grove:0,exposed:0},species||'planted')
}
// The final array layer is a half-metre contact map for the lake gardens.
const floorLayer=gardenFloor(batches),tileData=U.groundTiles.value.image.data
tileData.set(floorLayer,tileData.length-floorLayer.length)
U.groundTiles.value.needsUpdate=true
const trees=[]
for(const [k,[ins,colors,types,profiles]] of batches){
 const geo=new T.InstancedBufferGeometry()
 geo.index=pGeo.index;geo.attributes.position=pGeo.attributes.position;geo.attributes.uv=pGeo.attributes.uv
 geo.setAttribute('inst',new T.InstancedBufferAttribute(new Float32Array(ins),4))
 geo.setAttribute('tint',new T.InstancedBufferAttribute(bytes(colors),3,true))
 geo.setAttribute('plantType',new T.InstancedBufferAttribute(new Uint8Array(types),1))
 geo.setAttribute('traits',new T.InstancedBufferAttribute(new Float32Array(profiles),4))
 geo.instanceCount=ins.length/4
 let [x,z]=k.split('_').map(Number)
 geo.boundingSphere=new T.Sphere(vec((x+.5)*768,120,(z+.5)*768),620)
 let obj=add(geo,treeMat); trees.push(obj)
}
const windfall=leaffall(scene,U,batches)
const grove=nearby(scene,U,batches)
const leaves=foliage(scene,U,batches,height,road)
const grade=lenses(R,U)
const animateLife=life(scene,road,height,carGeo,carMat)
const mirrorCam=cam.clone(),refRT=new T.WebGLRenderTarget(1280,720,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
U.refTex.value=refRT.texture
const prevReflection=vec(0,1e6,0),ray=vec(),prevRay=vec()
const reflectedSun=vec()
let reflectedAt=-100,reflectionLight=-1,priorCut=-1,priorPast=null,reflectionFocal=0,reflectionWidth=0
// Camera-relative refresh for dry land. Near a shoreline or when exporting, sample every frame.
const edgeGrid=new Set()
for(const poly of lakeSurfaces)for(const ring of poly)for(let j=0;j<ring.length;j++){
 const [x,z]=ring[j],[u,v]=ring[(j+1)%ring.length],n=1+floor(hypot(x-u,z-v)/56)
 for(let k=0;k<n;k++)edgeGrid.add(floor(mix(x,u,k/n)/120)+512*floor(mix(z,v,k/n)/120))
}
function atWater(p){
 if(p.y>95)return false
 let key=floor(p.x/120)+512*floor(p.z/120)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if(edgeGrid.has(key+i+512*j))return true
 return false
}
// A conservative strip of 120 m cells along each bank is enough to
// reject views looking away from water. Large lakes also test the eye cell.
const waterCells=Array.from(edgeGrid,key=>{
 const z=round(key/512),x=key-z*512
 return new T.Sphere(vec(x*120+60,3.12-(z*120+60)*.00265,z*120+60),182)
})
const frustum=new T.Frustum(),viewProjection=new T.Matrix4()
function seesWater(){
 frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 return waterCells.some(cell=>frustum.intersectsSphere(cell))||navIndex.wet(cam.position.x,cam.position.z)
}
const n=vec(0,1,.00265).normalize(),waterPlane=new T.Plane(),planeOffset=-3.12*n.y
const rainPos=new Float32Array(6*1100),rainGeo=new T.BufferGeometry()
const rainSeed=Array.from({length:1100},()=>[rand()*58-29,rand()*27,rand()*58-29])
rainGeo.setAttribute('position',new T.BufferAttribute(rainPos,3))
const drops=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xd7e9fc,transparent:true,opacity:.28,depthWrite:false}))
drops.frustumCulled=false;scene.add(drops)
const snowN=1250,flakes=new T.BufferGeometry(),seeds=new Float32Array(snowN*3)
for(let i=0;i<seeds.length;i++)seeds[i]=rand()
flakes.setAttribute('position',new T.BufferAttribute(seeds,3))
const snow=new T.Points(flakes,shader(`uniform float clockT,gust;varying float a;
void main(){
 vec3 p=position*vec3(62.,32.,62.)-vec3(31.,16.,31.);
 p.x+=sin(p.y*5.+clockT*1.2)*.85+gust*1.4*sin(clockT*.66+position.z*4.);
 p.y=mod(p.y-clockT*(1.2+1.15*position.x),32.)-16.;
 vec4 pt=viewMatrix*vec4(p+cameraPosition,1.);
 gl_Position=projectionMatrix*pt;
 gl_PointSize=clamp(54./max(-pt.z,1.),1.5,7.);
 a=smoothstep(0.,3.,-pt.z)*.66;
}`,`varying float a;void main(){gl_FragColor=vec4(.94,.96,1.,a*(1.-smoothstep(.12,.5,length(gl_PointCoord-.5))));}`,{transparent:true,depthWrite:false}))
snow.frustumCulled=false;scene.add(snow)
const modern=[...scene.children.slice(initialLayer,heritageStart),...scene.children.slice(afterOld)].filter(o=>o!==snow&&o!==drops&&!o.isLight&&!trees.includes(o)&&!o.geometry?.isInstancedBufferGeometry)
let past=false
const settings={hour:null,mirrors:0,trains,cut(n){U.cut=n},photo:false,focus:0,rail:0,shot:0,
 setHistory(on){
  past=!!on;U.past.value=past?1:0
  for(const m of modern)m.visible=!past
  for(const m of historic)m.visible=past
  player.car.visible=false
  lastExtent=0
 },
 get past(){return past},
 setLens(ev,iris){U.exposure.value=ev;U.iris.value=iris}
}
// The camera, reflection and shadow passes share the same scene transforms.
scene.matrixWorldAutoUpdate=false
const tileDetails=packStatic(scene,mat,await packing.finish()),bufferSize=new T.Vector2()
settings.setHistory(false)
function quality(tier,software=false){
 // Keep the shared material and all mesh bindings when switching presets.
 const compact=software&&tier===0
 const fragment=compact?S.softwareSolidF:S.solidF
 if(mat.fragmentShader!==fragment){
  mat.fragmentShader=fragment
  mat.needsUpdate=true
 }
 const width=compact?224:[640,896,1792][tier]
 reflectedAt=-100;U.quality.value=tier
 refRT.setSize(width,width*9/16);U.refSize.value.set(refRT.width,refRT.height);U.refReady.value=0
 const size=min(compact?512:[1536,2560,4096][tier],R.capabilities.maxTextureSize)
 shadowRT.setSize(size,size);U.pcf.value=1/size;lastExtent=0
}
function simulate(t,light,driving,season,rain,wet){
 const car=player.car
 navIndex.simTime=t;navIndex.wetness=wet;navIndex.fog=rain
 U.headlights.value.set(car.position.x,car.position.y+.75,car.position.z,driving&&player.car.userData.active?clamp((light-.56)*1.6+rain*.55,0,1):0)
 U.headDir.value.set(-sin(car.rotation.y),-cos(car.rotation.y))
 player.setLight(light)
 trains.tick(t)
 boating(t,cam,season,light)
 animateLife(t,light,cam,driving,player.car);walkStep(t,light,cam,season);U.weather.value=rain
 U.clockT.value=t;U.night.value=clamp(light-1,0,1);U.dusk.value=1-Math.abs(1-light)
 moveCars(t,driving);simTraffic(t,cam,player.car);bike(t,cam)
 if(past)for(const m of modern)m.visible=false
}
function render(t,light,rain=0,driving=false,focus=0,season=1,dawn=0,wet=rain>.8?1:abs(rain-.34)<.02?.48:0){
 U.gust.value=breeze(t,rain)
 const solar=settings.hour==null?null:sunPosition(settings.hour,season)
 if(solar){light=solar.light;dawn=solar.dawn}
 U.wetness.value=wet
 U.season.value=season
 snow.visible=season>2.64&&rain>.8
 drops.visible=rain>.8&&!snow.visible
 if(drops.visible){
  drops.position.copy(cam.position)
  rainSeed.forEach(([x,y,z],i)=>{
   let h=(y+27-(t*19)%27)%27-11,u=x+h*(.073*U.gust.value+.038*sin(t*1.72+z*.17))
   rainPos.set([u,h,z,u+.06,h+.72,z+.04],6*i)
  })
  rainGeo.attributes.position.needsUpdate=true
  drops.material.opacity=(light>1?.13:.27)*clamp((rain-.8)*5,0,1)
 }
 simulate(t,light,driving,season,rain,wet)
 let p=cam.position
 // Focal length in pixels relative to a 720p reference, bounded to keep
 // important street details and protect the telephoto rendering budget.
 const focal=R.getDrawingBufferSize(bufferSize).y/(2*Math.tan(cam.fov*PI/360))
 const zoom=clamp(focal/830,.76,1.48)
 for(const selectDetail of heritageDetails)if(selectDetail(p,zoom)){lastExtent=0;reflectedAt=-100}
 westRockDetails(p,zoom);selectBlocks(p,zoom);tileDetails(p,U.quality.value,zoom)
 for(let {g,far,center,half} of tileMeshes){
  const dx=max(0,abs(p.x-center.x)-half),dz=max(0,abs(p.z-center.z)-half)
  const d=hypot(dx,dz)
  const r=[880,950,4300][U.quality.value]*(far?1.4:1)
  g.setIndex(grid(d<r?1:d<r*2.55?2:d<r*4||U.quality.value>1?4:8))
 }
 residential(p,U.quality.value,past)
 garden(t,season,p)
 exterior.update(p,U.quality.value,past,cam)
 lights.visible=light>.37&&!past
 windfall(p,season);grove.update(p);beds(p);ridges(p)
 leaves(p,U.quality.value)
 for(let obj of trees)obj.visible=p.distanceTo(obj.geometry.boundingSphere.center)<[2750,4080,5550][U.quality.value]
 cam.updateMatrixWorld()
 scene.updateMatrixWorld()
 sunlight(light,t,dawn,solar)
 cam.getWorldDirection(ray)
 if(light>.36){
  const lead=clamp((p.y-height(p.x,p.z))*.64,5,38)
  facadeLamps.update(p,lampTarget.copy(p).addScaledVector(ray,lead),past)
 }
 const detailed=U.quality.value>1.5||settings.photo
 const near=atWater(p),wetRoad=wet>.015&&season<2.7
 const projection=cam.projectionMatrix.elements,projectX=projection[0],projectY=projection[5]
 const projectionChanged=abs(reflectionWidth-projectX)>.018||abs(reflectionFocal-projectY)>.018
 if(needsReflection({age:t-reflectedAt,detail:detailed,near,wet:wetRoad,
    angle:ray.distanceTo(prevRay),travel:p.distanceTo(prevReflection),light:abs(light-reflectionLight),
    cut:priorCut!==U.cut||past!==priorPast||projectionChanged||reflectedSun.distanceToSquared(sun)>.003,visible:detailed||near||wetRoad||seesWater()})){
 settings.mirrors++;reflectedSun.copy(sun);reflectionFocal=projectY;reflectionWidth=projectX
 priorCut=U.cut;priorPast=past;reflectionLight=light;reflectedAt=t;prevReflection.copy(p);prevRay.copy(ray)
 mirrorCam.projectionMatrix.copy(cam.projectionMatrix)
 const above=p.dot(n)+planeOffset
 mirrorCam.position.copy(p).addScaledVector(n,-2*above)
 mirrorCam.up.setFromMatrixColumn(cam.matrixWorld,1).reflect(n)
 mirrorCam.lookAt(mirrorCam.position.clone().add(ray.clone().reflect(n)))
 mirrorCam.updateMatrixWorld()
 U.reflM.value.multiplyMatrices(mirrorCam.projectionMatrix,mirrorCam.matrixWorldInverse)
 mirrorCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
 if(above>.38)clipReflection(mirrorCam,waterPlane.set(n,planeOffset+.09).applyMatrix4(mirrorCam.matrixWorldInverse))
 U.mirror.value=1
 U.wetTex.value=null
 water.visible=false;R.setRenderTarget(refRT);R.render(scene,mirrorCam)
 U.mirror.value=0
 water.visible=true;U.wetTex.value=refRT.texture;U.refReady.value=1
 }
 grade(scene,cam,light,focus)
}
return {scene,cam,render,height,road,navIndex,backgroundRoutes,player,quality,settings,rear:rearView(R,scene)}
}
