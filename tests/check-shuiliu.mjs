import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeShuiliuModel} from '../src/buildings/shuiliuModel.js'
import {shuiliuAccess,shuiliuPoint,shuiliuScreens,shuiliuSite} from '../src/buildings/shuiliuSite.js'
import {shuiliuPhoto} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'
import regions from '../src/buildings/shuiliuPhotoRegions.json'

const place=mapSites().get('水流云在')
assert.equal(place.kind,'building')
assert.deepEqual([place.pin.x,place.pin.z],[shuiliuSite.x,shuiliuSite.z])
assert.deepEqual([place.x,place.z],shuiliuAccess)
assert.equal(shuiliuScreens.length,2)

let pavilion
const ground=5.1
const select=placeShuiliuModel((g,m)=>(pavilion=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),()=>ground)
assert.deepEqual(pavilion.position.toArray(),[shuiliuSite.x,ground,shuiliuSite.z])
const g=pavilion.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
const far={...g.drawRange}
assert(far.start>0&&far.count>36000)
assert(select(pavilion.position.clone().add(new Vector3(4,8,14)),1))
assert.equal(g.drawRange.start,0)
assert(far.count<g.drawRange.count*.62)

const [u0,v0,w,h]=regions.plaque
const plaque=new Set()
for(let i=0;i<position.count;i++){
 if(paint.array[4*i+3]!==shuiliuPhoto)continue
 const u=features.getX(i),v=features.getY(i),pad=.0006
 assert(u>0&&u<1&&v>0&&v<1)
 if(u>=u0-pad&&u<=u0+w+pad&&v>=v0-pad&&v<=v0+h+pad)plaque.add(i)
}
assert.equal(plaque.size,4)
pavilion.updateMatrixWorld(true)
const front=new Vector3(-Math.sin(shuiliuSite.angle),0,-Math.cos(shuiliuSite.angle))
function enter(u,v,y,ray=front,distance=19){
 const [x,z]=shuiliuPoint(u,v)
 return new Raycaster(new Vector3(x,ground+y,z),ray,0,distance).intersectObject(pavilion)
}
assert.equal(enter(0,9,2.4).length,0,'A clear view continues through the middle')
assert(enter(3.5,8,1.26)[0]?.distance<5,'A low brick wall crosses the side bay')
const sign=enter(0,10,3.62)[0]
assert(plaque.has(sign.face.a),'The original plaque remains visible below the eave')
const down=new Vector3(0,-1,0)
const core=enter(0,0,10,down)[0]?.point.y
const wing=enter(5.6,3.2,10,down)[0]?.point.y
assert(core-ground>7&&core-wing>1.7,'The upper roof rises over the lower wings')
assert(select(pavilion.position.clone().add(new Vector3(210,140,210)),1))
assert.deepEqual(g.drawRange,far)
console.log('Shui Liu location, original photo plaque sightline, open center, low wings, stepped roofs and distance geometry checked')
