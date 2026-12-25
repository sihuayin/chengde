import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {meshWriter} from '../src/core/meshWriter.js'
import {composeCity} from '../src/core/dataset.js'
import {historicTile,paintedPost,stoneCoping} from '../src/core/surfaceKinds.js'
import {islandMeadow} from '../src/environment/islandMeadow.js'
import {rootFlare} from '../src/environment/rootFlare.js'
import {lakeTower} from '../src/buildings/gardenBridge.js'
import {yanyuPath,pathAxis,yanyuRocks,yanyuCrags} from '../src/buildings/yanyuSite.js'
import {lakeRoofPlan,lakeRoof} from '../src/buildings/lakeRoofs.js'

const terrain=(x,z)=>8+.03*x-.008*z
const grass=islandMeadow(terrain)
assert.deepEqual(grass,islandMeadow(terrain))
assert(grass.length>=350&&grass.length<=650)
for(const [x,y,z,size,seed] of grass){
 const u=x-lakeTower.x,v=z-lakeTower.z
 assert(Math.abs(y+.023-terrain(x,z))<1e-6)
 assert(size>0&&size<.65&&seed>=0&&seed<1)
 assert(Math.abs(u)>3.4||v>=20.5)
 assert(Math.abs(u)>7.3||v>=13.66)
 assert(u<=yanyuPath.start-.55||Math.abs(v-pathAxis(u))>=yanyuPath.half+.48)
 for(const [sx,sz,w,d] of [...yanyuRocks,...yanyuCrags])
  assert(Math.hypot((sx-u)/w,(sz-v)/d)>=.9)
}
for(const willow of [false,true]){
 const roots=rootFlare(willow)
 assert.deepEqual(roots,rootFlare(willow))
 assert.equal(roots.length,willow?7:6)
 for(const root of roots){
  assert(root.at(-1).every(p=>p[1]<0))
  assert(root[0].some(p=>p[1]>.04))
  for(const ring of root){
   assert(ring.flat().every(Number.isFinite))
   const heights=ring.map(p=>p[1])
   assert(Math.max(...heights)-Math.min(...heights)>.009)
   assert(Math.hypot(...ring[0].map((v,i)=>v-ring[4][i]))>.004)
  }
 }
}
const city=composeCity(name=>JSON.parse(readFileSync(name+'.json')))
assert(!lakeRoofPlan(city.buildings[11404][2][0]),'Keep the existing T-shaped hall')
assert(!lakeRoofPlan([[0,0],[0,8],[10,8],[10,0]]))
const halls=city.buildings.filter(([,kind,rings])=>kind===2&&rings.length===1&&lakeRoofPlan(rings[0]))
assert.equal(halls.length,7)
for(const [floors,,[ring]] of halls){
 const writer=meshWriter(g=>g,null)
 const base=7,y=base+floors*3.25+1.8
 const materials=new Set()
 const line=(a,b,w,h,color,k)=>{
  assert([...a,...b].every(Number.isFinite))
  assert(w>0&&h>0&&Math.hypot(a[0]-b[0],a[2]-b[2])>.001)
  materials.add(k)
 }
 const before=structuredClone(ring)
 lakeRoof(ring,y,base,floors,line,writer)
 assert.deepEqual(ring,before)
 const g=writer.flush(),{position,paint}=g.attributes
 const pt=i=>new Vector3().fromBufferAttribute(position,g.index.getX(i))
 for(let i=0;i<g.index.count;i+=3){
  const a=pt(i),b=pt(i+1),c=pt(i+2)
  assert(b.sub(a).cross(c.sub(a)).length()>1e-6,'Every roof and window face has area')
  materials.add(paint.array[g.index.getX(i)*4+3])
 }
 for(const kind of [historicTile,paintedPost,stoneCoping])assert(materials.has(kind))
 g.computeBoundingBox()
 assert(g.boundingBox.max.y>y+1&&g.boundingBox.min.y>base)
 g.dispose()
}
console.log(grass.length,'grass clusters, pine and willow roots,',halls.length,'lake halls')
