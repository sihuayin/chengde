import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeYueModel} from '../src/buildings/yueModel.js'
import {yuePoint,yueGate,yueHall,yueSite,yueGrass,yueArcadeLights} from '../src/buildings/yueSite.js'
import regions from '../src/buildings/yuePhotoRegions.json'
import {architecturalLight,gardenPane,paintedBracket,yuePhoto} from '../src/core/surfaceKinds.js'
import {mapSites} from '../src/ui/mapPlaces.js'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'

const read=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const d=composeCity(read),grid=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(grid.buffer,grid.byteOffset,grid.length/2))
const index=worldIndex(d,alignment(d.boulevard),read('paths-test'),height)
const sites=mapSites()
for(const [name,id,pin] of [['月色江声',88,yueGate],['静寄山房',127,yueHall]]){
 const site=sites.get(name)
 assert.equal(site.kind,'building')
 assert.equal(site.id,id)
 assert.deepEqual([site.pin.x,site.pin.z],pin)
 assert(!index.floor(site.x,height(site.x,site.z),site.z,false).error)
}

let model
const select=placeYueModel((g,m)=>(model=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),height)
const g=model.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
const far={...g.drawRange}
assert(far.start>0&&far.count>0)
assert(select(model.position.clone(),1))
assert.equal(g.drawRange.start,0)
assert(far.count<g.drawRange.count*.5)
model.updateMatrixWorld(true)
const {gate,hall,angle}=yueSite
const front=new Vector3(-Math.sin(angle),0,-Math.cos(angle))
function trace(u,v,y,dir=front,limit=40){
 const [x,z]=yuePoint(u,v)
 return new Raycaster(new Vector3(x,model.position.y+y,z),dir,0,limit).intersectObject(model)[0]
}
function checkPhoto(name,z,y,x=0,dir=front){
 const [a,b,w,h]=regions[name],hit=trace(x,z,y,dir)
 assert(hit)
 for(const i of [hit.face.a,hit.face.b,hit.face.c]){
  assert.equal(paint.array[i*4+3],yuePhoto)
  const u=features.getX(i),v=features.getY(i)
  assert(u>=a-.001&&u<=a+w+.001&&v>=b-.001&&v<=b+h+.001)
 }
}
checkPhoto('gate',gate+9,3.76)
// Sightlines from just beyond the eaves to the upper edge of the tablet.
for(const x of [-.85,0,.85]){
 const toward=new Vector3(0,4.24-2.28,0).addScaledVector(front,4.8-.372).normalize()
 checkPhoto('gate',gate+4.8,2.28,x,toward)
}
for(const side of [-1,1]){
 const leaf=side*(7.075+.5*(3.28-.18)/6)
 checkPhoto('dragonRail',gate+6,1.836,leaf)
 checkPhoto('dragonRail',gate-6,1.836,leaf,front.clone().negate())
 checkPhoto('chasedRim',gate+1,2.21,side*2.412)
 const kind=hit=>paint.array[hit.face.a*4+3]
 const glass=trace(leaf,gate+6,2.49)
 const bar=trace(leaf+.05,gate+6,2.49)
 assert.equal(kind(glass),gardenPane)
 assert.equal(kind(bar),paintedBracket)
 assert(glass.distance-bar.distance>.028,'Lattice projects beyond glass')
 for(const u of [3.02,4.67]){
  assert.equal(kind(trace(side*u,gate-.17,2.99)),architecturalLight)
  const up=trace(side*u+.084,gate-.68,3.31,new Vector3(0,1,0))
  assert(up&&up.distance<.5,'Lamp beam')
 }
}
checkPhoto('hall',hall+12,4.99)
// The sign hangs on the outer transom. Check both bands of paint, the
// recessed ties between them and the view from the foot of the stairs.
for(const u of [-.98,0,.98]){
 const sight=new Vector3(0,4.82-1.86,0).addScaledVector(front,7.52-4.711).normalize()
 checkPhoto('hall',hall+7.52,1.86,u,sight)
}
checkPhoto('tendril',hall+9,5.72)
checkPhoto('phoenix',hall+9,5.25)
checkPhoto('keyEnd',hall+9,5.48)
for(const sign of [-1,1]){
 checkPhoto('spray',hall+9,5.72,sign*1.44)
 const back=trace(sign*1.44,hall+9,5.48)
 assert(back&&back.distance>4.35,'Spacers recess between the two painted beams')
 const heights=[]
 for(let i=0;i<30;i++){
  const stone=trace(sign*(3.12+i*.23),hall+7,.64)
  assert(stone&&stone.distance<1.831&&stone.distance>1.75,'Stone face sits on the plinth')
  heights.push(stone.distance)
 }
 assert(Math.max(...heights)-Math.min(...heights)>.019,'Stepped stone relief')
 const seat=trace(sign*8.72,hall+4.53,2.2,new Vector3(0,-1,0),.5)
 assert(seat&&Math.abs(seat.distance-.337)<.003,'Window bench height')
}
for(const u of [-3.6,0,3.6]){
 assert(!trace(u,gate+6,2,front,12),'Open middle three bays')
}
for(const u of [-7,7]){
 const [x,z]=yuePoint(u,gate)
 assert(index.collides(x,height(x,z),z))
 assert(trace(u,gate+6,2,front,12),'Glazed end bay')
}
let walk=height(...yueGate)
for(let v=gate+9;v>hall+5;v-=.19){
 const [x,z]=yuePoint(0,v)
 assert(!index.wet(x,z)&&!index.collides(x,height(x,z),z))
 const paving=trace(0,v,1.7,new Vector3(0,-1,0),2)
 assert(paving&&paving.point.y>height(x,z),'Exposed axial paving at '+v)
 const step=index.floor(x,walk,z,false)
 assert(!step.error&&Math.abs(step.y-paving.point.y)<.06,'Walking height at '+v)
 walk=step.y
}
checkPhoto('pendant',hall+7,1.96,.36)
assert(!trace(.41,hall+7,3.30,front,13),'See through the front and back lattice')
const down=new Vector3(0,-1,0)
// The walking slope must agree across the central stones and both brick edgings.
for(const u of [-1.51,-1.12,-.56,0,.56,1.12,1.51]){
 for(let i=0;i<85;i++){
  const v=hall+7.05+i*.215
  const hit=trace(u,v,1.6,down,2)
  const expected=.24-.0073*(v-hall-6.99)
  assert(hit&&Math.abs(hit.point.y-model.position.y-expected)<.015,'Paving joint at '+[u,v])
 }
}
checkPhoto('path',.4,1.4,1.552,down)
assert.equal(yueArcadeLights.length,8)
for(const [x,z] of yueArcadeLights){
 const origin=new Vector3(x,model.position.y+2.6,z)
 const paneDirection=front.clone().applyAxisAngle(new Vector3(0,1,0),Math.PI/8)
 const shade=new Raycaster(origin,paneDirection,0,.15).intersectObject(model)[0]
 assert(shade&&paint.array[shade.face.a*4+3]===architecturalLight,'Lamplight inside paper shade')
 const headroom=new Raycaster(origin.clone().setY(model.position.y+.36),new Vector3(0,1,0),0,2.2).intersectObject(model)[0]
 assert(headroom&&headroom.distance>1.97,'Lantern above path')
}
function checkDeck(u,v,last){
 const [x,z]=yuePoint(u,v),here=height(x,z)
 assert.equal(yueGrass(x,z),0)
 assert(!index.collides(x,here,z),'Arcade passage at '+[u,v])
 const hit=trace(u,v,1.97,down,2.1),step=index.floor(x,last??here,z,false)
 assert(hit&&!step.error&&Math.abs(hit.point.y-step.y)<.054,'Deck height at '+[u,v]+' '+[hit?.point.y,step.y,step.error])
 return step.y
}
for(const sign of [-1,1]){
 const across=new Vector3(sign*Math.cos(angle),0,-sign*Math.sin(angle))
 checkPhoto('tendril',3.31,2.81,sign*13.8,across)
 checkPhoto('tendril',3.31,2.81,sign*16.24,across.clone().negate())
 assert(!trace(sign*14,.76,1.72,across,4),'Keep the meadow entrance open')
 for(let v=gate;v>hall+1.52;v-=.14)checkDeck(sign*16.24,v)
 let prev
 for(const u of [14.1,13.78,13.42,13.06,12.7,12.34,11.84])prev=checkDeck(sign*u,hall+1.52,prev)
 prev=undefined
 for(const u of [10.47,10.03,9.67,9.25])prev=checkDeck(sign*u,gate,prev)
 for(const u of [14.796,15.24])checkDeck(sign*u,.76)
 const [x,z]=yuePoint(sign*15.24,3)
 assert(index.collides(x,height(x,z),z),'Solid gallery bench')
}
assert(yueGrass(...yuePoint(8,2))>0)
assert(select(new Vector3(0,200,0),1))
assert.deepEqual(g.drawRange,far)
console.log('Moon Island access, three open bays, both signs, lattice, gallery walks and stairs, paving and distance geometry checked')
