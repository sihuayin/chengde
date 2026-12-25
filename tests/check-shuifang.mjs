import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeShuifangModel} from '../src/buildings/shuifangModel.js'
import {isShuifangFootprint,shuifangAccess,shuifangPoint,shuifangSite,shuifangWalls} from '../src/buildings/shuifangSite.js'
import {shuifangPhoto} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'
import regions from '../src/buildings/shuifangPhotoRegions.json'

const footprint=[[-173.6,-871.4],[-189.5,-871],[-189.4,-865.5],[-196.8,-865.3],
 [-196.5,-853.1],[-164.5,-853.9],[-164.8,-866.1],[-173.5,-865.9]]
assert(isShuifangFootprint(2,footprint))
assert(!isShuifangFootprint(0,footprint))
assert(!isShuifangFootprint(2,footprint.map(([x,z])=>[x,z-16])))
assert.equal(shuifangWalls.length,3)
const places=mapSites()
const landmark=places.get('水芳岩秀')
assert.deepEqual([landmark.pin.x,landmark.pin.z],[shuifangSite.x,shuifangSite.z])
assert.equal(landmark.kind,'building')
assert.deepEqual([landmark.x,landmark.z],shuifangAccess)
assert.deepEqual([places.get('乐寿堂内').x,places.get('乐寿堂内').z],shuifangAccess)

let hall
const ground=7.7
const select=placeShuifangModel((geometry,material)=>(hall=new Mesh(geometry,material)),
 new MeshBasicMaterial({side:DoubleSide}),()=>ground)
const geometry=hall.geometry,{position,features,paint}=geometry.attributes
assert.deepEqual(hall.position.toArray(),[shuifangSite.x,ground,shuifangSite.z])
assert(position.array.every(Number.isFinite))
assert(geometry.index.array.every(i=>i<position.count))

const far={...geometry.drawRange}
assert(far.start>0&&far.count>40000)
assert(select(hall.position.clone().add(new Vector3(8,11,17)),1))
assert.equal(geometry.drawRange.start,0)
assert(far.count<geometry.drawRange.count*.48)

const hits={frontSign:0,innerSign:0,coffer:0}
for(let i=0;i<position.count;i++){
 if(paint.array[4*i+3]!==shuifangPhoto)continue
 const u=features.getX(i),v=features.getY(i)
 assert(u>0&&u<1&&v>0&&v<1)
 for(const key of Object.keys(hits)){
  const [x,y,w,h]=regions[key],t=.0006
  if(u>=x-t&&u<=x+w+t&&v>=y-t&&v<=y+h+t)hits[key]++
 }
}
assert(hits.frontSign>=4&&hits.innerSign>=4&&hits.coffer>=120)

hall.updateMatrixWorld(true)
function hit(u,v,y,dir){
 const [x,z]=shuifangPoint(u,v)
 return new Raycaster(new Vector3(x,ground+y,z),dir,0,25).intersectObject(hall)[0]
}
const forward=new Vector3(-Math.sin(shuifangSite.angle),0,-Math.cos(shuifangSite.angle))
const down=new Vector3(0,-1,0)
const entrance=hit(0,10,2.27,forward)
const adjacent=hit(3.2,10,2.27,forward)
assert(entrance.distance>adjacent.distance+3,'Central casements reveal the chamber')
const rear=hit(0,-10.5,12,down)
const wing=hit(10.7,-10.5,12,down)
assert(rear.point.y>ground+5.1&&(!wing||wing.point.y<ground+1),'Only the central wing projects to the rear')
assert(select(hall.position.clone().add(new Vector3(230,150,232)),1))
assert.deepEqual(geometry.drawRange,far)
console.log('Shui Fang Yan Xiu footprint, casement sightline, rear outshot, plaques, decorated ceiling and roof LOD checked')
