import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeWenjinModel} from '../src/buildings/wenjinModel.js'
import {isWenjinFootprint,wenjinAccess,wenjinGate,wenjinSite} from '../src/buildings/wenjinSite.js'
import {wenjinPhoto,wenjinWater} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'

const footprint=[[-498,-1405.4],[-522.5,-1404.3],[-522,-1391.6],[-497.4,-1392.7]]
assert(isWenjinFootprint(2,footprint))
assert(!isWenjinFootprint(1,footprint))
assert(!isWenjinFootprint(2,footprint.map(([x,z])=>[x+20,z])))
const site=mapSites().get('文津阁')
assert.equal(site.kind,'building')
assert.deepEqual([site.pin.x,site.pin.z],[wenjinSite.x,wenjinSite.z])
assert.deepEqual([site.x,site.z],[wenjinAccess.x,wenjinAccess.z])

const level=18.5
let hall
const update=placeWenjinModel((g,m)=>(hall=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),()=>level)
const g=hall.geometry,{position,features,paint}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
assert.deepEqual(hall.position.toArray(),[wenjinSite.x,level,wenjinSite.z])
const far={...g.drawRange}
assert(far.start>0&&far.count>28000)
assert(update(hall.position.clone().add(new Vector3(4,10,20)),1))
assert.equal(g.drawRange.start,0)
assert(g.drawRange.count>far.count&&g.drawRange.count<g.index.count)
assert(far.count<g.index.count*.62)

const atlasSlots=new Set()
let photoCount=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==wenjinPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 if(u<.375&&v>.432&&v<.667)atlasSlots.add('gate plaque')
 if(u>.375&&u<.53125&&v<.17&&v>.09)atlasSlots.add('library plaque')
 photoCount++
}
assert(photoCount>16000)
assert.deepEqual(atlasSlots,new Set(['gate plaque','library plaque']))

hall.updateMatrixWorld(true)
function top(x,z){
 return new Raycaster(new Vector3(x,level+24,z),new Vector3(0,-1,0),0,36).intersectObject(hall)[0]
}
const roof=top(wenjinSite.x,wenjinSite.z)
assert(roof.point.y>level+13&&roof.point.y<level+14.2)
const gate=top(wenjinGate.x,wenjinGate.z)
assert(gate.point.y>level+4&&gate.point.y<level+6)
const pond=top(wenjinSite.x,wenjinSite.z+16)
assert.equal(paint.array[pond.face.a*4+3],wenjinWater)
assert(pond.point.y<level+.3)
assert(update(hall.position.clone().add(new Vector3(220,180,240)),1))
assert.deepEqual(g.drawRange,far)
console.log('Wenjin aligned library and gate, map access, both plaque UVs, pond and roof LOD checked')
