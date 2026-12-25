import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Vector3,Raycaster} from 'three'
import {placeDehuiModel} from '../src/buildings/dehuiModel.js'
import {dehuiSite,dehuiMasonry,dehuiPoint,isDehuiFootprint,isDehuiAuxiliary} from '../src/buildings/dehuiSite.js'
import {dehuiPhoto} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'

const footprint=[[-102.8,-115.8],[-125.2,-110.7],[-123.6,-103.5],[-101.1,-108.5]]
assert(isDehuiFootprint(2,footprint))
assert(!isDehuiFootprint(1,footprint))
assert(!isDehuiFootprint(2,footprint.map(([x,z])=>[x+30,z])))
const west=[[-129,-101.5],[-137.9,-101.9],[-138.1,-96.5],[-129.2,-96.2]]
const east=[[-90.8,-109.3],[-103.7,-106.7],[-102.6,-101],[-89.7,-103.6]]
assert(isDehuiAuxiliary(2,west)&&isDehuiAuxiliary(2,east))
assert(!isDehuiAuxiliary(2,footprint))
const site=mapSites().get('德汇门')
assert.equal(site.kind,'building')
assert.deepEqual([site.pin.x,site.pin.z],[dehuiSite.x,dehuiSite.z])
const ground=8.4
let gate
const update=placeDehuiModel((g,m)=>(gate=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),()=>ground)
const {position,paint,features}=gate.geometry.attributes
assert(position.array.every(Number.isFinite))
assert(gate.geometry.index.array.every(i=>i<position.count))
assert.deepEqual(gate.position.toArray(),[dehuiSite.x,ground,dehuiSite.z])
const far={...gate.geometry.drawRange}
assert(far.start>0&&far.count>24000)
assert(update(gate.position.clone().add(new Vector3(8,12,19)),1))
assert.equal(gate.geometry.drawRange.start,0)
assert(gate.geometry.drawRange.count>far.count)
let photo=0,inscription=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==dehuiPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 if(u>.5&&v>.4883&&v<.6667)inscription++
 photo++
}
assert(photo>15000&&inscription>=4)
gate.updateMatrixWorld(true)
function through(u,offset){
 const [x,z]=dehuiPoint(u,6)
 const direction=new Vector3(-Math.sin(dehuiSite.angle),0,-Math.cos(dehuiSite.angle))
 return new Raycaster(new Vector3(x,ground+offset,z),direction,0,11).intersectObject(gate)
}
assert.equal(through(0,1.55).length,0,'The open center admits a clear sightline')
for(const u of [-6,6])assert(through(u,1.55)[0]?.distance<4,'Side leaves are recessed inside the portals')
assert(through(0,4.94)[0]?.distance<2,'Continuous masonry spans the middle opening')
for(const u of [-9,9])assert(through(u,2)[0]?.distance<2,'Full-depth terrace piers flank the portals')
assert(update(gate.position.clone().add(new Vector3(220,180,240)),1))
assert.deepEqual(gate.geometry.drawRange,far)
assert.equal(dehuiMasonry.length,4)
console.log('Dehui three rectangular portals, crenellated platform, plaque UVs, aligned approach and roof LOD checked')
