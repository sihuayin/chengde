import {BufferAttribute} from 'three'
import courtyardLight from './models/courtyardLight.js'
import skyOcclusion from './models/resortOcclusion.js'
import {unzlibSync} from 'fflate'
import {meshWriter} from '../core/meshWriter.js'
import {beamX,beamZ,cutStone,dressedFoundation,limewash,grayBrick,historicTile,nanmu,nanmuPhoto,shuixinStone,shuixinPaint,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto,xumiPhoto,anyuanPhoto,shuxiangPhoto,purenPhoto,wenjinPhoto,wenjinWater,dehuiPhoto,ruyiPhoto,shuifangPhoto,shuiliuPhoto,yuePhoto,jinshanPainting,gardenPane,exteriorBrass,architecturalLight,chamberWood,chamberBeamX,chamberBeamZ,paintedBracket,paintedPost,roundLacquerPost,stoneCoping,gardenSedge,courtSoil,lilyPad,lilyPetal,mossRock,verandaFinish} from '../core/surfaceKinds.js'

const kinds={danxiaStone:4,beamX,beamZ,cutStone,dressedFoundation,limewash,grayBrick,historicTile,nanmu,nanmuPhoto,shuixinStone,shuixinPaint,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto,xumiPhoto,anyuanPhoto,shuxiangPhoto,purenPhoto,wenjinPhoto,wenjinWater,dehuiPhoto,ruyiPhoto,shuifangPhoto,shuiliuPhoto,yuePhoto,jinshanPainting,gardenPane,exteriorBrass,architecturalLight,chamberWood,chamberBeamX,chamberBeamZ,paintedBracket,paintedPost,roundLacquerPost,stoneCoping,gardenSedge,courtSoil,lilyPad,lilyPetal,mossRock,verandaFinish}

// The scan supplies the colour. Reuse RGB for the averaged rock normal,
// welding coincident vertices along the UV cuts before accumulating areas.
function rockNormals(p,indices){
 const byPosition=new Map(),normals=[]
 for(let i=0;i<p.length;i+=5){
  const key=(p[i]*65536+p[i+1])*65536+p[i+2]
  if(!byPosition.has(key))byPosition.set(key,[0,0,0])
  normals.push(byPosition.get(key))
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*5,b=indices[i+1]*5,c=indices[i+2]*5
  const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2]
  const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2]
  for(let j=i;j<i+3;j++){
   const n=normals[indices[j]]
   n[0]+=y*w-z*v;n[1]+=z*u-x*w;n[2]+=x*v-y*u
  }
 }
 return normals.map(([x,y,z])=>{
  const scale=127/(Math.hypot(x,y,z)||1)
  const byte=v=>128+Math.round(v*scale)
  return (byte(x)<<16)|(byte(y)<<8)|byte(z)
 })
}

export function placeBlenderBuilding(add,material,x,y,z,groups,name,detailBounds){
 const writer=meshWriter(add,material)
 const counts={near:0,shared:0,far:0}
 for(const [level,surface,color,vertices,payload,positionScale=1000] of groups){
  const kind=kinds[surface],photo=kind===verandaFinish||kind===mossRock||kind===nanmuPhoto||kind===shuixinStone||kind===shuixinPaint||kind===yongyouPhoto||kind===putuoPhoto||kind===pulePhoto||kind===puningPhoto||kind===xumiPhoto||kind===anyuanPhoto||kind===shuxiangPhoto||kind===purenPhoto||kind===wenjinPhoto||kind===dehuiPhoto||kind===ruyiPhoto||kind===shuifangPhoto||kind===shuiliuPhoto||kind===yuePhoto||kind===jinshanPainting
  const stride=kind===historicTile||kind===lilyPad||photo?5:3,uvScale=photo?16384:256
  const bytes=unzlibSync(Uint8Array.from(atob(payload),c=>c.charCodeAt(0)))
  const p=new Int16Array(bytes.buffer,bytes.byteOffset,vertices*stride)
  const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+p.byteLength,(bytes.byteLength-p.byteLength)/2)
  const normals=kind===mossRock?rockNormals(p,indices):null
  const base=writer.count
  for(let i=0;i<p.length;i+=stride){
   writer.vertex([p[i]/positionScale,p[i+1]/positionScale,p[i+2]/positionScale],normals?normals[i/stride]:color,kind,
    stride===5?p[i+3]/uvScale:0,stride===5?p[i+4]/uvScale:0)
  }
  for(let i=0;i<indices.length;i+=3)writer.triangle(base+indices[i],base+indices[i+1],base+indices[i+2])
  counts[level]+=indices.length
 }
 const mesh=writer.flush(),g=mesh.geometry
 // Same ordering as the near/shared/far groups in the Blender bake.
 const baked=skyOcclusion[name]
 if(baked){
  const occlusion=unzlibSync(Uint8Array.from(atob(baked),c=>c.charCodeAt(0)))
  if(occlusion.length===g.attributes.position.count)
   g.setAttribute('skyCover',new BufferAttribute(occlusion,1,true))
 }
 const indirect=courtyardLight[name]
 if(indirect){
  const rgb=unzlibSync(Uint8Array.from(atob(indirect),c=>c.charCodeAt(0)))
  if(rgb.length===3*g.attributes.position.count)
   g.setAttribute('bakedLight',new BufferAttribute(rgb,3,true))
 }
 mesh.name=name
 mesh.position.set(x,y,z)
 mesh.updateMatrix()
 mesh.matrixAutoUpdate=false
 g.computeBoundingSphere()
 // An extended approach may lie outside the landmark that sets the
 // detail range. Frustum culling always uses the full geometry.
 const bounds=g.boundingSphere.clone()
 if(detailBounds){
  bounds.center.fromArray(detailBounds.center)
  bounds.radius=detailBounds.radius
 }
 bounds.applyMatrix4(mesh.matrix)
 // The near and far index ranges overlap on the shared building geometry.
 let detailed=false
 g.setDrawRange(counts.near,counts.shared+counts.far)
 return (eye,zoom)=>{
  const next=bounds.distanceToPoint(eye)<(detailed?64:49)*zoom
  if(next===detailed)return false
  detailed=next
  g.setDrawRange(next?0:counts.near,counts.shared+(next?counts.near:counts.far))
  return true
 }
}
