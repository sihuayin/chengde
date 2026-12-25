import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeLengModel} from '../src/buildings/lengModel.js'
import {lengPoint,lengCenter,lengGrass,lengAccess} from '../src/buildings/lengSite.js'
import {yueSite} from '../src/buildings/yueSite.js'
import regions from '../src/buildings/yuePhotoRegions.json'
import {architecturalLight,yuePhoto} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'

const read=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const d=composeCity(read),grid=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(grid.buffer,grid.byteOffset,grid.length/2))
const index=worldIndex(d,alignment(d.boulevard),read('paths-test'),height)
const site=mapSites().get('冷香亭')
assert.equal(site.kind,'building')
assert.equal(site.id,129)
assert.deepEqual([site.pin.x,site.pin.z],lengCenter)
assert.deepEqual([site.x,site.z],lengAccess)

let model
const select=placeLengModel((g,m)=>(model=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),height)
const g=model.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
const far={...g.drawRange}
assert(far.start>0&&far.count>0)
assert(select(model.position.clone(),1))
assert.equal(g.drawRange.start,0)
assert(far.count<g.drawRange.count*.5)
model.updateMatrixWorld(true)
const {angle}=yueSite
const front=new Vector3(-Math.sin(angle),0,-Math.cos(angle))
function trace(u,v,y,dir=front,limit=40){
 const [x,z]=lengPoint(u,v)
 return new Raycaster(new Vector3(x,model.position.y+y,z),dir,0,limit).intersectObject(model)[0]
}
function checkPhoto(name,hit){
 const [a,b,w,h]=regions[name]
 assert(hit)
 for(const i of [hit.face.a,hit.face.b,hit.face.c]){
  assert.equal(paint.array[i*4+3],yuePhoto)
  const u=features.getX(i),v=features.getY(i)
  assert(u>=a-.001&&u<=a+w+.001&&v>=b-.001&&v<=b+h+.001)
 }
}
checkPhoto('leng',trace(0,8,4.12))
checkPhoto('honeycomb',trace(1.44,8,4.24))
const up=new Vector3(0,1,0)
const heart=trace(0,0,2,up)
checkPhoto('indigo',heart)
assert(heart.distance>3.3&&heart.distance<3.32)
checkPhoto('bouquet',trace(0,1.192,2,up))
checkPhoto('vine',trace(3.45,.36,2,up))
for(const s of [-1,1]){
 const lamp=trace(1.72*s,1.54,3.69,front,1)
 assert(lamp&&lamp.distance>.18&&lamp.distance<.23)
 assert.equal(paint.array[lamp.face.a*4+3],architecturalLight)
 const aisle=trace(.8*s,1.6,2,up)
 assert(aisle.distance>2.5)
}
assert(!trace(0,5,2,front,10),'The centre of the pavilion is open')
for(const u of [-2.18,2.18])for(const v of [-2.18,2.18]){
 const [x,z]=lengPoint(u,v)
 assert(index.collides(x,height(x,z)+.68,z))
 assert(trace(u,v,4,new Vector3(0,-1,0),4))
}
let walk=height(...lengAccess)
const down=new Vector3(0,-1,0)
for(let i=-121;i<=61;i++){
 const u=Math.max(0,i/10),v=Math.max(0,-i/10)
 const [x,z]=lengPoint(u,v)
 assert(!index.wet(x,z)&&!lengGrass(x,z))
 const paving=trace(u,v,1.7,down,2)
 assert(paving&&paving.point.y>height(x,z),'Exposed deck at '+[u,v])
 const step=index.floor(x,walk,z,false)
 assert(!step.error&&Math.abs(step.y-paving.point.y)<.06,'Walking height at '+[u,v])
 walk=step.y
}
assert(select(new Vector3(0,200,0),1))
assert.deepEqual(g.drawRange,far)
console.log('Lengxiang plaque, beams, lotus, lamps, two open approaches, seat collisions, stair heights and roof LOD checked')
