import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeRuyiModel} from '../src/buildings/ruyiModel.js'
import {ruyiGate,ruyiPoint,ruyiSite,ruyiWalls} from '../src/buildings/ruyiSite.js'
import {ruyiPhoto} from '../src/core/surfaceKinds.js'
import regions from '../src/buildings/ruyiPhotoRegions.json'
import {mapSites} from '../src/ui/mapPlaces.js'

const places=mapSites()
for(const [name,anchor] of [['无暑清凉',ruyiGate],['延薰山馆',ruyiSite]]){
 const p=places.get(name)
 assert.equal(p.kind,'building')
 assert.deepEqual([p.pin.x,p.pin.z],[anchor.x,anchor.z])
 assert(p.z>p.pin.z)
}
assert.equal(ruyiWalls.length,3)

let model
const base=7.7
const select=placeRuyiModel((g,m)=>(model=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),()=>base)
assert.deepEqual(model.position.toArray(),[ruyiSite.x,base,ruyiSite.z])
const g=model.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))

const far={...g.drawRange}
assert(far.start>0&&far.count>35000)
assert(select(model.position.clone().add(new Vector3(5,14,29)),1))
assert.equal(g.drawRange.start,0)
assert(far.count<g.drawRange.count*.45)

function inRegion(u,v,[x,y,w,h]){
 const tolerance=.00055
 return u>=x-tolerance&&u<=x+w+tolerance&&v>=y-tolerance&&v<=y+h+tolerance
}
let photo=0,gatePlaque=0,hallPlaque=0
for(let i=0;i<position.count;i++){
 if(paint.array[i*4+3]!==ruyiPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 if(inRegion(u,v,regions.gateSign))gatePlaque++
 if(inRegion(u,v,regions.hallSign))hallPlaque++
 photo++
}
assert(photo>25000&&gatePlaque>=4&&hallPlaque>=4)

model.updateMatrixWorld(true)
const longitudinal=new Vector3(-Math.sin(ruyiSite.angle),0,-Math.cos(ruyiSite.angle))
function through(u,v,y,distance){
 const [x,z]=ruyiPoint(u,v)
 return new Raycaster(new Vector3(x,base+y,z),longitudinal,0,distance).intersectObject(model)
}
assert.equal(through(0,46,2.4,11).length,0,'Gate keeps the center open to the northern court')
assert(through(5,46,2.4,11).length>0,'Red screen doors frame that opening')
const recess=through(0,10,2.25,16)[0]
const adjacent=through(4.9,10,2.25,16)[0]
assert(recess.distance>adjacent.distance+2.4,'Main hall has a genuine shadowed central recess')
assert(select(model.position.clone().add(new Vector3(240,180,240)),1))
assert.deepEqual(g.drawRange,far)
console.log('Both Ruyi halls, clear gate axis, recessed main bay, mapped plaques and roof LOD checked')
