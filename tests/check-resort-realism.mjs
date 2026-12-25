import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Mesh,Vector3} from 'three'
import {unzlibSync} from 'fflate'
import skyOcclusion from '../src/buildings/models/resortOcclusion.js'
import {gardenFloor,floorOrigin,floorSize} from '../src/environment/gardenFloor.js'
import {ruyiPoint} from '../src/buildings/ruyiSite.js'
import {gardenShoals} from '../src/terrain/banks.js'
import {yanyuShore,yanyuWater} from '../src/buildings/yanyuBank.js'
import {placeQingchui} from '../src/terrain/qingchui.js'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {worldIndex} from '../src/explore/network.js'
import {alignment} from '../src/traffic/avenue.js'

const readAsset=n=>JSON.parse(readFileSync(n+'.json'))
const data=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(data.buffer,data.byteOffset,data.byteLength/2))
const city=composeCity(readAsset)
city.water=yanyuWater(city.water)
const index=worldIndex(city,alignment(city.boulevard),readAsset('paths-test'),height)
const beds=gardenShoals(city.water,yanyuShore)
assert(beds.length>10)
assert.deepEqual(beds,gardenShoals(city.water,yanyuShore))
for(const [x,z] of beds){
 assert(index.wet(x,z),'dry bed '+[x,z])
 assert(!yanyuShore(x,z),'terrace '+[x,z])
 assert(!(Math.abs(z+799)<13&&x> -163&&x< -68),'crossing '+[x,z])
 assert(!(Math.abs(z+856)<40&&Math.abs(x-53)<37),'landing '+[x,z])
}
const floor=gardenFloor([['garden',[[-260,8,-800,10],[],[19],[1,1,0,.5]]]])
const sample=([x,z],k)=>floor[4*(Math.floor(2*(x-floorOrigin[0]))+floorSize*Math.floor(2*(z-floorOrigin[1])))+k]
assert.equal(floor.length,4*floorSize**2)
assert(sample([-260,-800],0)>180&&sample([-260,-800],1)>180)
assert.equal(sample([-267,-800],0),0)
assert(sample(ruyiPoint(0,.34),2)>200)
assert(sample(ruyiPoint(0,24),3)>200)
assert.equal(sample(ruyiPoint(-6,24),3),0)
for(const asset of ['meadowAerial','meadowDry','redCliff','shoalSand']){
 for(const suffix of ['','Surface']){
  const bytes=readFileSync('../src/environment/'+asset+suffix+'.webp')
  assert.equal(bytes.toString('ascii',8,12),'WEBP')
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
 }
}
const models={
 ruyiHalls:'Ruyi Isle Blender halls',jinshanPavilion:'Jinshan Blender pavilion',
 wenjinLibrary:'Wenjin Blender library',shuixinBridge:'Shuixin Blender bridge',
 lizhengGate:'Lizheng Blender gate',nanmuHall:'Nanmu Blender hall',putuoTerrace:'Putuo Blender terrace'
}
for(const [file,name] of Object.entries(models)){
 const source=readFileSync('../src/buildings/models/'+file+'Mesh.js','utf8')
 const groups=JSON.parse(source.split('export default ')[1].trim().replace(/,\s*\]$/g,']'))
 const cover=unzlibSync(Uint8Array.from(atob(skyOcclusion[name]),c=>c.charCodeAt(0)))
 assert.equal(cover.length,groups.reduce((n,row)=>n+row[3],0),name)
 assert(cover.some(v=>v>150)&&cover.some(v=>v===0))
}
let mesh
const update=placeQingchui((g,m)=>mesh=new Mesh(g,m),{},height)
const g=mesh.geometry,far=g.drawRange.count
assert(g.attributes.position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<g.attributes.position.count))
g.computeBoundingBox()
assert(Math.abs(g.boundingBox.max.y-37.6)<.05)
assert(update(mesh.position,1))
const near=g.drawRange.count
assert(near>far*4&&far>3000&&g.drawRange.start===0)
assert(update(new Vector3(0,500,0),1))
assert.equal(g.drawRange.count,far)
console.log(beds.length,'shore beds, 7 occlusion maps, Qingchui triangles',near/3,far/3)
