import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {placeYingModel} from '../src/buildings/yingModel.js'
import {yingPoint,yingHall,hushanHall,yingSite,wingPath,westWing,wingAccess,isHushanFootprint,yingGrass} from '../src/buildings/yingSite.js'
import layout from '../src/buildings/yingLayout.json'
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
const sites=mapSites()
for(const [name,id,pin] of [['莹心堂',89,yingHall],['湖山罨画',128,hushanHall],['莹心堂西廊',130,westWing]]){
 const site=sites.get(name)
 assert.equal(site.kind,'building')
 assert.equal(site.id,id)
 assert.deepEqual([site.pin.x,site.pin.z],pin)
 assert(!index.floor(site.x,height(site.x,site.z),site.z,false).error)
}

let model
const select=placeYingModel((g,m)=>(model=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}),height)
const g=model.geometry,{position,paint,features}=g.attributes
assert(position.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<position.count))
const far={...g.drawRange}
assert(far.start>0&&far.count>0)
assert(select(model.position.clone(),1))
assert.equal(g.drawRange.start,0)
assert(far.count<g.drawRange.count*.5)
model.updateMatrixWorld(true)
const {rear,angle,cross}=yingSite
const front=new Vector3(-Math.sin(angle),0,-Math.cos(angle))
function trace(u,v,y,dir=front,limit=40){
 const [x,z]=yingPoint(u,v)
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
checkPhoto('ying',10,4.13)
checkPhoto('rosette',8,4.79)
checkPhoto('chasedRim',8,3.815)
assert(Math.abs(trace(0,8,4.13).distance-3.616)<.003,'Tablet sits at the outer transom')
for(const sign of [-1,1]){
 checkPhoto('spray',8,4.79,sign*.77)
 checkPhoto('vine',8,4.53,sign*1.47)
 const ring=sign*1.524
 assert(!trace(ring,5,4.095,front,1.2),'Pierced centre beside tablet')
 const rail=trace(ring+sign*.18,5,4.095,front,1.2)
 assert(rail&&Math.abs(rail.distance-.786)<.003,'Relief on petal rim')
}
checkPhoto('hushan',rear+10,3.92)
assert(Math.abs(trace(0,rear+10,3.92).distance-6.347)<.004,'Hushan sign on outer posts')
checkPhoto('tendril',rear+7,4.568)
const leafWidth=(layout.rearBays[3]-layout.rearBays[2]-.224)/6
for(const side of [-1,1]){
 const u=side*leafWidth/2
 checkPhoto('landscape',rear+6,1.727,u)
 checkPhoto('bouquet',rear+6,1.727,3*u)
 checkPhoto('roundel',rear+6,1.727,5*u)
 checkPhoto('indigo',rear+6,1.277,u)
 const face=trace(u,rear+6,1.727)
 assert(Math.abs(face.distance-3.584)<.004,'Unobstructed mountain inlay')
 const back=trace(u,rear+2.21,1.727,front.clone().negate(),.25)
 assert(back&&Math.abs((face.point.distanceTo(back.point))-.1415)<.003,'Recess behind gilded panels')
}
checkPhoto('phoenix',9,4.54)
checkPhoto('cranes',rear+9,4.26)
checkPhoto('apron',7,1.51,.36)
for(const [v,x,y] of [[0,.39,2.60],[rear,.33,2.46]]){
 assert(!trace(x,v+5,y,front,10),'Light passes through both rows of openwork at '+v)
 assert(trace(.36,v+5,1.40,front,4),'Lower apron remains solid at '+v)
 assert(trace(.037,v+5,y,front,4),'Centre door stile remains solid at '+v)
}
checkPhoto('east',9,2.84,2.28)
checkPhoto('west',9,2.84,-2.28)
assert.equal(d.buildings.filter(([,style,[ring]])=>isHushanFootprint(style,ring)).length,1)
for(const point of [yingHall,hushanHall, ...[-1,1].flatMap(s=>[yingPoint(s*21,cross),yingPoint(s*18,-15)])]){
 const [x,z]=point
 assert(index.collides(x,height(x,z),z))
}
for(const [u,start,end] of [[0,cross,4.16],[4.57,5.81,4.16],[-4.57,5.81,4.16],[0,-15.73,rear+3.48]]){
 let walk=height(...yingPoint(u,start))
 for(let v=start;v>end;v-=.17){
  const [x,z]=yingPoint(u,v)
  assert(!index.wet(x,z)&&!yingGrass(x,z))
  const paving=trace(u,v,1.7,new Vector3(0,-1,0),2)
  assert(paving&&paving.point.y>height(x,z),'Exposed paving at '+v)
  const step=index.floor(x,walk,z,false)
  assert(!step.error&&Math.abs(step.y-paving.point.y)<.06,'Walking height at '+v)
  walk=step.y
 }
}
for(let u=-15;u<15;u+=.5)assert(!yingGrass(...yingPoint(u,cross)))
assert.deepEqual([sites.get('莹心堂西廊').x,sites.get('莹心堂西廊').z],wingAccess)
const down=new Vector3(0,-1,0)
// The two main rolled roofs share an atlas but have distinct spans.
for(const [z,w,d,y,rise] of [[0,12.52,5.61,5.4,2.51],[rear,11.03,4.87,5.13,2.13]]){
 const n=Math.round(2*w/.254)
 const center=(2*Math.floor(n/2)+1)/n-1
 checkPhoto('disc',z+d+1,y+.01,w*center)
 checkPhoto('drip',z+d+1,y-.077,w*(center-1/n))
 for(const t of [.12,.3,.57,.83]){
  const x=(w-d*Math.min(t,.46))*center
  checkPhoto('clay',z+d*(1-t),10,x,down)
  const hit=trace(x,z+d*(1-t),10,down)
  const bed=y+rise*(.46*t+.54*t*t-.105*t**15)
  assert(Math.abs(10-hit.distance-bed-.106)<.023,'Rolled clay follows roof slope')
 }
 const base=y+rise*(.46*.46+.54*.46**2-.105*.46**15)
 for(const side of [-1,1]){
  const dir=new Vector3(-side*Math.cos(angle),0,side*Math.sin(angle))
  checkPhoto('tendril',z+.55,base+.16,side*(w+1),dir)
  checkPhoto('barge',z+.32,base+.34,side*(w+1),dir)
 }
}
function surface(u,v,walking){
 const [x,z]=yingPoint(u,v)
 const pavement=trace(u,v,1.56,down,2)
 assert(pavement&&!index.wet(x,z)&&!yingGrass(x,z),'Clear dry paving at '+[u,v])
 const step=index.floor(x,walking,z,false)
 assert(!step.error&&Math.abs(step.y-pavement.point.y)<.044,'Wing deck and step height at '+[u,v])
 return step.y
}
// The transverse stone apron ties all three stair flights to the axial walk.
for(const u of [-6.41,-4.57,-2.95,-1.53,0,1.53,2.95,4.57,6.41]){
 let h=height(...yingPoint(u,6.34))
 for(const v of [6.34,6.21,6.07,5.93,5.65,5.29,4.91,4.62]){
  const next=surface(u,v,h)
  assert(Math.abs(next-h)<.19,'Even risers across three flights')
  h=next
 }
}
for(const u of [-1.46,-.74,.74,1.46]){
 let walking=height(...yingPoint(u,rear+7))
 for(let i=0;i<=21;i++){
  const next=surface(u,rear+7-i*.15,walking)
  assert(Math.abs(next-walking)<.21,'Hushan path to staircase')
  walking=next
 }
}
for(const side of [-1,1]){
 let walking=height(...yingHall)
 for(let i=17;i<=189;i++){
  const u=side*i/10
  walking=surface(u,wingPath(u),walking)
 }
 for(const v of [cross-3.54,cross+3.54]){
  const [x,z]=yingPoint(side*18.75,v)
  assert(index.collides(x,walking,z))
 }
 for(let i=66;i>=16;i--)walking=surface(20.45*side,i/10,walking)
 for(let i=204;i>=126;i--)walking=surface(i/10*side,1.54,walking)
 const dir=new Vector3(side*Math.cos(angle),0,-side*Math.sin(angle))
 assert(!trace(16*side,cross+.348,2.09,dir,9),'True openings in both sets of screens')
 const inset=trace(16*side,cross+.348,1.01,dir,5)
 assert(inset)
 for(const i of [inset.face.a,inset.face.b,inset.face.c]){
  const [a,b,w,h]=regions.roundel
  assert.equal(paint.array[i*4+3],yuePhoto)
  assert(features.getX(i)>=a-.001&&features.getX(i)<=a+w+.001)
  assert(features.getY(i)>=b-.001&&features.getY(i)<=b+h+.001)
 }
}
// Walk the four mitred turns, the raised side verandas and centre thresholds.
const {wings}=layout
for(const side of [-1,1]){
 const toward=new Vector3(side*Math.cos(angle),0,-side*Math.sin(angle))
 let y=height(...yingHall)
 for(let i=12;i<=159;i++)y=surface(side*i/10,wings.z,y)
 const u=side*12.63,v=wings.z+.37
 assert(!trace(u,v,2.377,toward,10),'Two open elevations in the side wing')
 for(const [key,h] of [['pine',1.124],['wave',3.423],['vine',3.129]]){
  checkPhoto(key,v,h,u,toward)
 }
 const panelDepth=wings.x-1.86-.085-Math.abs(u)
 assert(Math.abs(trace(u,v,1.124,toward).distance-panelDepth)<.004,'Pine panel is recessed inside its gilt border')
 checkPhoto('giltPanel',wings.z+1.665,1.124,u,toward)
 checkPhoto('rosette',wings.z+.17,3.68,u,toward)
 checkPhoto('clay',wings.z,8,side*(wings.x-2.46),down)
 checkPhoto('brick',wings.z+3.81,wings.floor+.06,u,toward)
 for(const [z,start,top] of wings.returns){
  const direction=Math.sign(wings.z-z)
  // Sample the first bay facing into the court from both sides. The
  // chamfered openings and the lamp must stay clear of the walk camera.
  const span=(wings.turn-start-1-.164)/2
  const centre=side*(wings.turn-1-span/2)
  const outward=front.clone().multiplyScalar(-direction)
  checkPhoto('bamboo',z,2.784,centre,outward)
  checkPhoto('bamboo',z+direction*1.75,2.784,centre,outward.clone().negate())
  checkPhoto('cloudEnd',z,2.404,side*(wings.turn-1.27),outward)
  checkPhoto('slate',z+.12,1.36,side*(wings.turn-.31),down)
  // The timber lining used to poke through below the first course.
  // Aim down the centre of a channel, clear of both adjoining cover tiles.
  const run=wings.turn-start
  const f=1-1.43/1.49
  const pitch=(run-1.43)/Math.round((run-1.49)/.269)
  const eave=trace(side*(wings.turn-1.43-3*pitch),z+direction*1.43,4.4,down,2)
  const bed=3.065+.641*(.51*f+.49*f*f)
  assert(eave&&Math.abs(4.4-eave.distance-bed)<.005,'Clay bed over gallery ceiling')
  assert.equal(paint.array[eave.face.a*4+3],yuePhoto)
  const lamp=trace(side*wings.turn,z,wings.deck,down.clone().negate(),2.4)
  assert(lamp&&Math.abs(lamp.distance-(2.493-wings.deck))<.003,'Gallery lantern clearance')
  assert.equal(paint.array[lamp.face.a*4+3],architecturalLight)
  let walk=height(...yingHall)+top
  for(let x=start-.32;x<wings.turn;x+=.142)walk=surface(side*x,z,walk)
  for(let d=0;d<Math.abs(z-wings.z);d+=.142)walk=surface(side*wings.turn,z+d*direction,walk)
  const [x,v]=yingPoint(side*(wings.turn+1),z+direction*1.86)
  assert(index.collides(x,walk,v),'Corner bench blocks sideways motion')
 }
}
assert(select(new Vector3(0,200,0),1))
assert.deepEqual(g.drawRange,far)
assert(trace(.39,5,2.60,front,4),'Simplified distant window closes the opening')
console.log('Hushan wing thresholds, gallery lamps, eave beds, painted corbels, pierced main halls, painted beams, north court signs, curved stone path, two pierced wings, gold roundels, gallery turns and LOD checked')
