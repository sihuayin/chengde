import assert from 'node:assert/strict'
import {westWindow,yanyuCourt,yanyuWalkHeight,yanyuPath,pathAxis,yanyuRocks,yanyuCrags} from '../src/buildings/yanyuSite.js'
import {yanyuWater} from '../src/buildings/yanyuBank.js'
import veranda from '../src/buildings/yanyuVerandaRegions.json' with {type:'json'}
import stone from '../src/buildings/shuixinPhotoRegions.json' with {type:'json'}
import eaves from '../src/buildings/yanyuEavesRegions.json' with {type:'json'}
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {lakeTower,lakeTowerBase,lakeTowerBays} from '../src/buildings/gardenBridge.js'
import {placeYanyuModel} from '../src/buildings/yanyuModel.js'
import {galleryRoom,gardenWindowBays,westDoor,yanyuTower} from '../src/buildings/yanyuTower.js'
import {limewash,paintedBracket,verandaFinish,mossRock,lilyPad,lilyPetal,gardenSedge,carving,historicTile,lattice,yanyuPane,yuePhoto,shuixinStone,stoneCoping,jinshanPainting,exteriorBrass,hasSurfaceCoordinates} from '../src/core/surfaceKinds.js'

function capture(blenderModel){
 const boxes=[],quads=[],lamps=[]
 const noOp=()=>{}
 yanyuTower({height:()=>6.8,box:(...args)=>boxes.push(args),quad:(...args)=>quads.push(args),
  line:noOp,drum:noOp,flush:noOp,placeLamp:(...args)=>lamps.push(args),blenderModel})
 return {boxes,quads,lamps}
}

const previous=capture()
let tower,selectDetail
const current=capture((x,y,z)=>{
 assert.equal(tower,undefined)
 assert.deepEqual([x,y,z],[lakeTower.x,lakeTowerBase(()=>6.8),lakeTower.z])
 selectDetail=placeYanyuModel((g,m)=>(tower=new Mesh(g,m)),undefined,x,y,z)
})
const filter=(data,kind)=>data.quads.filter(p=>p[5]===kind)
assert.equal(filter(current,carving).length,0,'Blender owns the tablet, no overlapping legacy plaque')
const [oldTablet]=filter(previous,carving)
assert(oldTablet)
assert.deepEqual(current.lamps,previous.lamps)
const panes=filter(current,yanyuPane)
const westLower=([a,b])=>a[0]===b[0]&&a[0]<lakeTower.x-12.5&&a[1]<tower.position.y+5
const lakePanes=panes.filter(westLower)
assert.equal(filter(previous,lattice).filter(westLower).length,5)
const localZ=([a])=>a[2]-lakeTower.z
const rearScreens=panes.filter(q=>Math.abs(localZ(q)-galleryRoom.back-.031)<.001)
assert.equal(rearScreens.length,3)
const upperPanes=panes.filter(q=>Math.abs(localZ(q)-5.235)<.001&&q[0][1]>tower.position.y+5)
assert.equal(upperPanes.length,28)
assert(upperPanes.every(([a,b])=>a[0]>lakeTower.x+galleryRoom.door||b[0]<lakeTower.x-galleryRoom.door))
const gardenPanes=panes.filter(q=>Math.abs(localZ(q)-5.235)<.001&&q[0][1]<tower.position.y+5)
assert.equal(gardenPanes.length,17,'Six main doors and eleven casements')
const westPanes=panes.filter(q=>Math.abs(localZ(q)-5.235+westDoor.setback)<.001)
assert.equal(westPanes.length,1,'Single recessed light above the west skirt')
const [wp0,wp1]=westPanes[0]
assert(Math.abs((wp0[0]+wp1[0])*.5-lakeTower.x-westDoor.center)<.001)
assert(Math.abs(wp1[0]-wp0[0]-.814*westDoor.width)<.001)
assert.equal(panes.length-lakePanes.length-rearScreens.length-upperPanes.length-gardenPanes.length-westPanes.length,75)
assert.equal(gardenWindowBays.filter(Boolean).length,4)
for(const bay of gardenWindowBays.filter(Boolean)){
 assert.equal(bay.centers.length,bay===gardenWindowBays[0]?2:3)
 for(const x of bay.centers){
  const pane=gardenPanes.find(([a,b])=>Math.abs((a[0]+b[0])/2-lakeTower.x-x)<.001)
  assert(pane,'A single pane behind each grille')
  assert(Math.abs(pane[1][0]-pane[0][0]-bay.clear-.024)<.001,'Glass returns into both jambs')
 }
}
for(const [x,y,z,w,h,d] of current.boxes){
 const dx=x-lakeTower.x,dy=y-tower.position.y,dz=z-lakeTower.z
 if(dy>8.3||dy+h<5.8||dz+d/2<=galleryRoom.back+.001||dz-d/2>=5.45)continue
 assert(Math.abs(dx)-w/2>galleryRoom.door-.05,'No backing across the open gallery')
}
assert.equal(lakePanes.length,16)
const boundaries=[-5.12,-3.45,0,3.45,5.12]
for(const [i,count] of [2,6,6,2].entries()){
 const group=lakePanes.filter(([a,b])=>a[2]>lakeTower.z+boundaries[i]&&b[2]<lakeTower.z+boundaries[i+1])
 assert.equal(group.length,count,'West window bay '+i)
 assert(group.every(([a,b])=>b[2]-a[2]>.4&&b[2]-a[2]<.42))
}
assert(hasSurfaceCoordinates(yanyuPane))
assert(new Set(panes.map(p=>p[4])).size>=5,'Vary illumination by room')
for(const [a,b,c,d] of panes){
 const normal=new Vector3().subVectors(new Vector3(...b),new Vector3(...a))
  .cross(new Vector3().subVectors(new Vector3(...d),new Vector3(...a)))
 assert(normal.dot(new Vector3(a[0]-lakeTower.x,0,a[2]-lakeTower.z))>0,'Pane faces outwards')
 assert(c[1]>a[1]&&c[1]-a[1]<2.32)
}
assert.equal(filter(current,historicTile).length,0,'The site draws a single roof')
const terrace=scene=>scene.boxes.filter(p=>p[1]<7.7&&p[3]>=lakeTower.width)
assert.equal(terrace(current).length,3)
assert.deepEqual(terrace(current),terrace(previous),'Keep the same terrace core and paving')
assert.equal(current.boxes.filter(p=>p[1]<7.7).length,3,'No overlapping legacy ashlar')

const g=tower.geometry,p=g.attributes.position
assert(p.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<p.count))
assert.equal(g.attributes.features.count,p.count)
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x>-17.3&&min.x< -17.2&&max.x>24&&max.x<26)
assert(min.y>=-3.3&&min.y< -3&&max.y>14.5&&max.y<15)
assert(min.z>-10.3&&min.z< -10.2)
assert(max.z>34.3&&max.z<35)
const materialAt=i=>g.attributes.paint.array[4*g.index.getX(i)+3]
const aerial={...g.drawRange}
let pads=0,petals=0,iris=0,scanned=0
for(let i=0;i<g.index.count;i+=3){
 const kind=materialAt(i)
 if(kind===mossRock){
  assert(i<aerial.start,'Scan reserved for close ranges')
  for(let k=i;k<i+3;k++){
   const j=g.index.getX(k),u=g.attributes.features.getX(j),v=g.attributes.features.getY(j)
   const rgb=g.attributes.paint.array.subarray(j*4,j*4+3)
   const length=Math.hypot(...Array.from(rgb,c=>(c-128)/127))
   assert(Math.abs(length-1)<.009,'Unit surface normals in rock colour attribute')
   assert(u>.007&&u<.993&&v>.007&&v<.993,'Scan leaves space for both filtered channels')
  }
  scanned++
 }
 if(![lilyPad,lilyPetal,gardenSedge].includes(kind))continue
 assert(i<aerial.start,'Fine plant geometry is excluded at aerial range')
 const j=g.index.getX(i)
 if(kind===gardenSedge){
  if(p.getZ(j)>22)iris++
  continue
 }
 for(let k=i;k<i+3;k++){
  const index=g.index.getX(k)
  const z=p.getZ(index)+tower.position.z
  const rise=p.getY(index)+tower.position.y-(3.12-.00265*z)
  assert(rise>.009&&rise<(kind===lilyPad?.061:.15),'Leaf or flower follows sloping water')
  if(kind===lilyPad){
   const uv=g.attributes.features,r=Math.hypot(uv.getX(index),uv.getY(index))
   assert(k===i?r<.01:Math.abs(r-1)<.01,'Pad fan and radial veins')
  }
 }
 if(kind===lilyPad)pads++
 else petals++
}
// The shoreline rock pass now includes the extra half-submerged stones and
// AO support around the lake return. Keep a generous upper bound while still
// catching accidental loss or runaway duplication of the scan mesh.
assert(scanned>15000&&scanned<30000)
assert(pads>=16*60&&petals>800&&iris>500)
let panels=0,westPanels=0,hardware=0
for(let i=0;i<g.index.count;i+=3){
 if(materialAt(i)===exteriorBrass){
  assert(i<aerial.start,'Door pulls are close detail')
  hardware++
 }
 if(materialAt(i)!==yuePhoto)continue
 const vertex=g.index.getX(i)
 const u=g.attributes.features.getX(vertex),v=g.attributes.features.getY(vertex)
 assert(u>0&&u<1&&v>0&&v<1)
 if(u>.375&&u<.445&&v>.88){
  if(Math.abs(p.getX(vertex)-westDoor.center)<westDoor.width/2){
   assert(Math.abs(p.getZ(vertex)-5.337+westDoor.setback)<.001)
   westPanels++
  }else{
   assert(p.getZ(vertex)>5.33&&Math.abs(p.getX(vertex))<2.72)
   panels++
  }
 }
}
assert.equal(panels,12,'Six gilded door panels')
assert.equal(westPanels,2,'Seventh narrow skirt on the west return')
assert(hardware>0)
assert(aerial.start>0&&aerial.start+aerial.count===g.index.count)
assert(selectDetail(new Vector3(-270,10,-795),1))
assert(g.drawRange.start===0&&g.drawRange.count>aerial.count&&g.drawRange.count<g.index.count)
// Only the eighth (previously unused) cell above the eaves is reserved
// for column paint. A seam through a side triangle would smear the loss.
const lacquerFeet=new Set()
const counts=new Map(Object.keys(eaves).map(key=>[key,0]))
for(let i=0;i<g.drawRange.count;i+=3){
 if(materialAt(i)!==jinshanPainting)continue
 const patch=Object.entries(eaves).find(([key, [x,y,w,h]])=>[0,1,2].every(offset=>{
  const j=g.index.getX(i+offset),u=g.attributes.features.getX(j),v=g.attributes.features.getY(j)
  return u>x-.001&&u<x+w+.001&&v>y-.001&&v<y+h+.001&&
   (key==='yanyuLacquer'?u>.75&&v>.5&&v<.75:v<.5)
 }))
 assert(patch,'Paint stays inside its rectified sample')
 const key=patch[0]
 counts.set(key,counts.get(key)+1)
 if(key==='yanyuTablet'&&i<aerial.start){
  const vertices=[0,1,2].map(k=>new Vector3().fromBufferAttribute(p,g.index.getX(i+k)))
  if(vertices.every(q=>Math.abs(q.z-7.101)<.0002)){
   const [a,b,c]=vertices
   assert(b.sub(a).cross(c.sub(a)).z>0,'Brush tips retain their winding after compression')
  }
 }
 if(key==='yanyuLacquer'){
  assert(i>=aerial.start)
  const js=[0,1,2].map(k=>g.index.getX(i+k))
  const u=js.map(j=>g.attributes.features.getX(j)),y=js.map(j=>p.getY(j))
  if(Math.max(...y)-Math.min(...y)>.001)assert(Math.max(...u)-Math.min(...u)<.021,'Continuous column unwrap')
  for(const j of js)if(g.attributes.features.getY(j)<eaves.yanyuLacquer[1]+.012){
   assert(Math.abs(p.getX(j)-2.72)<.33&&Math.abs(p.getZ(j)-6.6)<.33&&p.getY(j)<.25,
    'Exposed wood limited to the right entrance column')
   lacquerFeet.add(j)
  }
 }
 if(i>=aerial.start)assert(['yanyuLacquer','yanyuBeam','yanyuEnd','yanyuFlower','yanyuScroll','yanyuTablet','yanyuGable'].includes(key))
}
assert(lacquerFeet.size>0)
assert([...counts.values()].every(n=>n>0))
tower.material=new MeshBasicMaterial({side:DoubleSide})
tower.updateMatrixWorld(true)
function cast(x,y,depth=9){
 const origin=tower.position.clone().add(new Vector3(x,y,depth))
 return new Raycaster(origin,new Vector3(0,0,-1),0,depth-6.31).intersectObject(tower)[0]
}
// Outer and inner faces share the same shaped member. Keep the panel below
// the through-opening and check both the head and the narrow waist.
function checkPhoto(hit,key){
 assert(hit&&materialAt(hit.faceIndex*3)===jinshanPainting,key)
 const [u,v,w,h]=eaves[key]
 for(const i of [hit.face.a,hit.face.b,hit.face.c]){
  const s=g.attributes.features.getX(i),t=g.attributes.features.getY(i)
  assert(s>=u-.001&&s<=u+w+.001&&t>=v-.001&&t<=v+h+.001,key)
 }
}
function checkColumns(detailed){
 for(const x of [-13.1,-8.2,-2.72,2.72,8.2,13.1]){
  for(const y of [.44,3.27,7.12,8.66])checkPhoto(cast(x,y),'yanyuLacquer')
 }
 // Probe both galleries at the widest part of the carved band and
 // immediately above the bed where the lacquer must still be visible.
 function probe(x,side,height,angle){
  const dir=new Vector3(-Math.cos(angle),0,-Math.sin(angle))
  const eye=tower.position.clone().add(new Vector3(x,height,side*6.6)).addScaledVector(dir,-.6)
  const hit=new Raycaster(eye,dir,0,.5).intersectObject(tower)[0]
  assert(hit,'Unbroken stone and post profile')
  return hit
 }
 for(const side of [-1,1])for(const x of [-8.2,-2.72,2.72,8.2,13.1]){
  const a=side*Math.PI/2
  checkPhoto(probe(x,side,.142,a),'yanyuLacquer')
  const hit=probe(x,side,.076,a)
  assert.equal(materialAt(hit.faceIndex*3),detailed?shuixinStone:stoneCoping)
  assert(.6-hit.distance>.386&&.6-hit.distance<.41,'Low column stone radius')
  if(detailed){
   const [u,v,w,h]=stone.shoe
   for(const i of [hit.face.a,hit.face.b,hit.face.c]){
    const s=g.attributes.features.getX(i),t=g.attributes.features.getY(i)
    assert(s>=u&&s<=u+w&&t>=v&&t<=v+h,'Stone UV stays in the shoe swatch')
   }
  }
 }
 // Sample a full petal on the entrance post. The far silhouette is plain.
 const radii=Array.from({length:17},(_,i)=>.6-probe(2.72,1,.076,1.3+i*Math.PI/96).distance)
 const relief=Math.max(...radii)-Math.min(...radii)
 assert(detailed?relief>.009:relief<.006,'Petal relief follows the detail level')
}
// A shackle through two eyes, clear apertures in the lower grille, and
// fine gilding on the six apron panels. Only the photo survives at distance.
function checkEntrance(detailed){
 function hit(x,y){
  const eye=tower.position.clone().add(new Vector3(x,y,5.6))
  const h=new Raycaster(eye,new Vector3(0,0,-1),0,.33).intersectObject(tower)[0]
  return h&&materialAt(h.faceIndex*3)
 }
 assert.equal(hit(0,1.039)===exteriorBrass,detailed,'Padlock case')
 assert.equal(hit(.023,1.084)===exteriorBrass,detailed,'Bow')
 assert.notEqual(hit(0,1.084),exteriorBrass,'Opening below the two eyes')
 const w=5.44/6
 for(let i=0;i<6;i++){
  const x=(i-2.5)*w
  for(const level of [.235,1.095]){
   assert.equal(hit(x+.081,level+.047)===exteriorBrass,detailed,'Gilded tablet line')
  }
  assert.equal(hit(x+.025,.915),detailed?exteriorBrass:yuePhoto,'Near stroke replaces the photographed border')
  assert.notEqual(hit(x+.025,.664),exteriorBrass,'Open lacquer field')
  for(const k of [-1.5,.5,1.5]){
   const cx=x+k*w*.131
   assert(!hit(cx,1.34),'Open lower ring')
   assert.equal(hit(cx+.036,1.378)===paintedBracket,detailed,'Rounded ring edge')
  }
 }
}
function checkTransom(detailed){
 const hit=(x,y)=>new Raycaster(tower.position.clone().add(new Vector3(x,y,5.61)),
  new Vector3(0,0,-1),0,.34).intersectObject(tower)[0]
 const pitch=.097
 for(const side of [-1,1]){
  const x=side*5.44/12
  assert(hit(x,2.78),'Door bar below transom')
  for(let i=0;i<6;i++){
   const y=3.245+(i-2.5)*pitch
   assert(!hit(x,y),'Leaf bars end at the transom sill')
   for(const [centre,direction] of [[.006,1],[.86,-1]]){
    const hook=hit(side*(centre+direction*.067),y)
    assert.equal(!!hook,detailed,'Carved return follows detail range')
    if(hook)assert.equal(materialAt(hook.faceIndex*3),paintedBracket)
    assert(!hit(side*(centre+direction*.048),y+.016),'Pierced return')
   }
  }
  for(let j=-2;j<=2;j++){
   const h=hit(x,3.245+j*pitch)
   assert.equal(!!h,detailed||j%2===0,'Horizontal lath')
   if(h)assert(h.distance>.205&&h.distance<.22)
  }
  // Probe just inside the stiles, clear of the side bead and scroll tips.
  for(const u of [.047,.817])assert(!hit(side*u,2.978),'No stile protrudes above the sill')
  const ring=hit(3*x+.059,3.405)
  assert.equal(!!ring,detailed,'Top roundel on full-height leaves')
  assert(!hit(3*x+.059,3.454),'Open upper ring')
 }
}
checkTransom(true)
checkEntrance(true)
checkColumns(true)
// Grip projects past the backplate, with space for a hand behind it.
for(const side of [-1,1]){
 const x=side*.06*5.44/6
 const hitAt=y=>new Raycaster(tower.position.clone().add(new Vector3(x,y,5.62)),
  new Vector3(0,0,-1),0,.28).intersectObject(tower)[0]
 const grip=hitAt(1.513),plate=hitAt(1.36),stud=hitAt(1.699)
 for(const hit of [grip,plate,stud])assert(hit&&materialAt(hit.faceIndex*3)===exteriorBrass)
 assert(plate.distance-grip.distance>.077&&plate.distance-stud.distance>.01)
}
checkPhoto(cast(0,6.2),'yanyuVase')
checkPhoto(cast(.116,6.359),'yanyuLotus')
checkPhoto(cast(2.347,6.626),'yanyuPeach')
assert(!cast(.068,6.014)&&cast(.068,6.2),'Baluster narrows at the foot')
assert(!cast(.244,6.23),'Unobstructed view between balusters')
// The vine fills the opening and sits behind the red/green lip from
// either viewing direction. A solid backing here used to break up at 16 m.
for(const direction of [-1,1]){
 const x=direction*.13
 function railDepth(y){
  const origin=tower.position.clone().add(new Vector3(x,y,6.814+direction*.4))
  return new Raycaster(origin,new Vector3(0,0,-direction),0,.6).intersectObject(tower)[0]
 }
 const scroll=railDepth(5.774),lip=railDepth(5.836)
 assert.equal(materialAt(scroll.faceIndex*3),yuePhoto)
 assert(scroll.distance-lip.distance>.012,'Inset scroll is behind the frame edge')
}
const inside=new Raycaster(tower.position.clone().add(new Vector3(0,6.167,6.42)),new Vector3(0,0,1),0,.6)
checkPhoto(inside.intersectObject(tower)[0],'yanyuVase')
for(const sign of [-1,1]){
 const dir=new Vector3(-sign,0,0)
 for(const z of [-.27,0,.27]){
  const origin=tower.position.clone().add(new Vector3(sign*14,6.45,z))
  assert(new Raycaster(origin,dir,0,1).intersectObject(tower).length,'Continuous end handrail')
 }
}
// Both ranges keep the photo at its original corners. In the near range
// some probes now hit the raised inscription in front of this same board.
function checkTablet(detailed){
 const [u,v,w,h]=eaves.yanyuTablet
 for(const x of [-1.73,0,1.73])for(const y of [9.36,9.88,10.35]){
  const eye=tower.position.clone().add(new Vector3(x,y,9))
  const hits=new Raycaster(eye,new Vector3(0,0,-1),0,2).intersectObject(tower)
  const hit=hits.find(hit=>Math.abs(hit.distance-(9-7.058))<.001)
  assert(hit,'Keep the registered tablet backing')
  for(const j of [hit.face.a,hit.face.b,hit.face.c]){
   const pt=new Vector3().fromBufferAttribute(p,j).add(tower.position)
   assert(oldTablet.slice(0,4).some(c=>pt.distanceTo(new Vector3(...c))<.001))
   assert(Math.abs(g.attributes.features.getX(j)-u-(p.getX(j)>0?w:0))<.001)
   assert(Math.abs(g.attributes.features.getY(j)-v-(p.getY(j)>10?h:0))<.001)
  }
 }
 function atPixel(x,y,lift){
  const hit=cast((x/619-.5)*3.66,9.30+(1-y/169)*1.11)
  checkPhoto(hit,'yanyuTablet')
  assert(Math.abs(9-hit.distance-7.058-(detailed?lift:0))<.001,'Relief at '+[x,y])
  if(detailed&&lift===.043)for(const j of [hit.face.a,hit.face.b,hit.face.c]){
   // The web mesh stores millimetre positions and half-float UVs. At
   // u>=.5 a half-float step is .000488, or half an atlas texel.
   assert(Math.abs(g.attributes.features.getX(j)-u-w*(p.getX(j)/3.66+.5))<.00061)
   assert(Math.abs(g.attributes.features.getY(j)-v-h*(p.getY(j)-9.30)/1.11)<.0003)
  }
 }
 for(const [x,y] of [[92,75],[281,72],[440,69]])atPixel(x,y,.043)
 atPixel(277,22,.022)
 for(const [x,y] of [[101,132],[266,94],[309,101],[267,74],[449,95],[472,75],
                     [499,70],[478,110],[496,95]])atPixel(x,y,0)
}
checkTablet(true)
function checkUpperGallery(detailed){
 function probe(x,y){
  const eye=tower.position.clone().add(new Vector3(x,y,6.08))
  return new Raycaster(eye,new Vector3(0,0,-1),0,4.56).intersectObject(tower)[0]
 }
 for(const x of [-.74,0,.74]){
  assert(probe(x,5.63)?.distance<.7,'Threshold spans the door')
  assert(probe(x,8.43)?.distance<.7,'Header spans the door')
  for(const y of [6.05,7.2,8.21]){
   const hit=probe(x,y)
   assert(!hit||hit.distance>4.25,'Open view through the door to rear screens')
  }
 }
 for(const side of [-1,1]){
  assert(probe(side*galleryRoom.door,7.83)?.distance<.7,'Both jambs stand proud')
  const x=side*galleryRoom.door*2.06
  const handle=probe(x,7.298)
  assert(handle,'Gallery stile or handle')
  if(detailed)assert.equal(materialAt(handle.faceIndex*3),exteriorBrass)
  const eye=tower.position.clone().add(new Vector3(0,6.11,4.62))
  const leaf=new Raycaster(eye,new Vector3(side,0,0),0,1.2).intersectObject(tower)[0]
  assert(leaf&&leaf.distance>.89&&leaf.distance<1.03,'Doors open into the room')
 }
 const pitch=galleryRoom.door*.131
 const x=1.5*galleryRoom.door+.5*pitch
 // The solid return sits behind the glass. Test only the grille plane.
 const ringHit=x=>(probe(x,7.79+pitch*.535)?.distance??Infinity)<.78
 assert(!ringHit(x),'Open centre of ring')
 assert.equal(ringHit(x+.43*pitch),detailed,'Near-only circular lattice')
}
checkUpperGallery(true)
for(const x of [-10.5,-5.4,5.4,10.5]){
 const hit=cast(x,10.11)
 assert(hit&&g.attributes.paint.array[4*hit.face.a+3]===jinshanPainting)
 assert(!cast(x,9.43),'Transom has an open sightline')
}
// Test the lower screens from both elevations, including the reveal behind
// the four vent slats and the sightline through the paired hooks.
for(const side of [-1,1]){
 function lowerHit(x,y,depth=7.2,limit=.95){
  const origin=tower.position.clone().add(new Vector3(x,y,side*depth))
  return new Raycaster(origin,new Vector3(0,0,-side),0,limit).intersectObject(tower)[0]
 }
 for(const mid of [-10.65,-5.46,0,5.46,10.65]){
  assert(lowerHit(mid,4.59),'Fret centre spine')
  assert(lowerHit(mid+.08,4.62),'Curved side of the fret')
  assert(!lowerHit(mid+.049,4.63),'Pierced fret opening')
  assert(!lowerHit(mid+.26,4.539),'Open view between rails')
  assert(lowerHit(mid+.26,4.603),'Continuous middle rail')
  const origin=tower.position.clone().add(new Vector3(mid+.34,4.1,side*5.6))
  const flower=new Raycaster(origin,new Vector3(0,1,0),0,.9).intersectObject(tower)[0]
  assert(flower&&materialAt(flower.faceIndex*3)===verandaFinish,'Inset painted ceiling panel')
  assert(Math.abs(flower.distance-.789)<.002)
 }
 const vent=(x,y)=>lowerHit(x,y,5.6,.46)
 // Five wider openings over the entrance, six over the rear elevation.
 const count=side>0?5:6
 for(let i=0;i<count;i++){
  const x=5.44*((i+.5)/count-.5)
  const recess=vent(x,3.854)
  assert(recess&&Math.abs(recess.distance-.339)<.002)
  for(let row=0;row<4;row++){
   const slat=vent(x,3.854+(row-1.5)*.057)
   assert(slat&&recess.distance-slat.distance>.048,'Slats stand clear of the recessed backing')
   assert(slat.distance>vent(x,4.01).distance+.014,'Red frame stands proud of the louvers')
  }
 }
}
// Inspect all four padded islands, including the row towards the lake.
const coffers=Object.entries(veranda).filter(([name])=>name.startsWith('Coffer '))
assert.equal(coffers.length,4)
const panelsByFinish=new Map(coffers.map(([name])=>[name,0]))
for(let i=0;i<g.index.count;i+=3){
 const j=g.index.getX(i)
 if(materialAt(i)!==verandaFinish||p.getY(j)<4.8)continue
 assert(i<aerial.start,'Ceiling stays out of the aerial range')
 const tile=coffers.find(([, [u,v,w,h]])=>[0,1,2].every(k=>{
  const vertex=g.index.getX(i+k),s=g.attributes.features.getX(vertex),t=g.attributes.features.getY(vertex)
  return s>=u-.001&&s<=u+w+.001&&t>=v-.001&&t<=v+h+.001&&
   s>.5625&&s<.875&&t<.418&&Math.abs(p.getY(vertex)-4.889)<.001
 }))
 assert(tile,'Each ceiling triangle fits one padded painting')
 panelsByFinish.set(tile[0],panelsByFinish.get(tile[0])+1)
}
assert.equal([...panelsByFinish.values()].reduce((sum,n)=>sum+n,0),240)
assert([...panelsByFinish.values()].every(n=>n>0))
for(const side of [-1,1]){
 const heightAt=offset=>{
  const eye=tower.position.clone().add(new Vector3(offset,4.1,side*5.6))
  const hit=new Raycaster(eye,new Vector3(0,1,0),0,.92).intersectObject(tower)[0]
  assert(hit,'Closed frame into the painting')
  return hit.distance
 }
 const rib=heightAt(.015),bevel=heightAt(.041),bead=heightAt(.059),paint=heightAt(.23)
 assert(rib<bevel&&bevel<bead&&bead<paint&&paint-rib>.055,'Stepped mitred ceiling reveal')
}
// Yanyu 5/6 show continuous rolled tiles across the top, with ornaments
// on the hips. Verify the actual web ranges from above at both LODs.
function checkRoof(){
 function heightAt(x,z){
  const origin=tower.position.clone().add(new Vector3(x,17,z))
  const hit=new Raycaster(origin,new Vector3(0,-1,0),0,7).intersectObject(tower)[0]
  assert(hit,'Roof covers '+x+', '+z)
  return {height:17-hit.distance,kind:materialAt(hit.faceIndex*3)}
 }
 for(const x of [-9.6,-2.04,0,2.04,9.6]){
  const top=heightAt(x,0)
  assert(top.kind===historicTile&&top.height>14.31&&top.height<14.43,'Continuous tiled crown')
  for(const sign of [-1,1]){
   const shoulder=heightAt(x,sign*.263),pitch=heightAt(x,sign*.52)
   assert(shoulder.height<top.height&&pitch.height<shoulder.height)
   assert(top.height-shoulder.height<.052,'Soft transition at the apex')
   assert(shoulder.height-pitch.height>.07,'Roll meets the pitch')
  }
 }
 for(const s of [-1,1])for(const t of [-1,1]){
  assert(heightAt(14.78*s,8.36*t).height>11.93,'Raised corner beast')
  for(const u of [.1,.25,.6,.9]){
   const x=s*(15.1-2.41*u),z=t*8.75*(1-.34*u)
   assert(heightAt(x,z).height>11.49,'Closed hip junction')
  }
 }
 const pitch=30.2/81
 for(const z of [-8.4,-3,0,3,8.4]){
  const cap=heightAt(12*pitch,z),pan=heightAt(12.5*pitch,z)
  assert(cap.height-pan.height>.055,'Aligned parallel tile rolls')
 }
}
// Probe each face close to both mitres. The coping projects beyond
// the panel and the drip is recessed, even after distance switching.
function checkFascia(){
 for(const end of [false,true])for(const side of [-1,1]){
  const [half,depth]=end?[7.32,13.96]:[13.96,7.32]
  const dir=end?new Vector3(-side,0,0):new Vector3(0,0,-side)
  for(const u of [-half+.035,.34,half-.035]){
   function hit(y){
    const start=end?new Vector3(side*(depth+.4),y,u):new Vector3(u,y,side*(depth+.4))
    const result=new Raycaster(start.add(tower.position),dir,0,.5).intersectObject(tower)[0]
    assert(result,'Continuous gallery edge')
    return result
   }
   const panel=hit(5.2),cap=hit(5.52),drip=hit(4.95)
   assert(Math.abs(panel.distance-.4)<.005)
   assert(Math.abs(cap.distance-.352)<.002)
   assert(Math.abs(drip.distance-.415)<.002)
   assert.equal(materialAt(drip.faceIndex*3),paintedBracket)
   for(const [sample,keys] of [[panel,Object.keys(stone).filter(k=>/^flag[0-5]$/.test(k))],[cap,['arris']]]){
    assert.equal(materialAt(sample.faceIndex*3),shuixinStone)
    assert(keys.some(key=>{
     const [x,y,w,h]=stone[key]
     return [sample.face.a,sample.face.b,sample.face.c].every(j=>{
      const s=g.attributes.features.getX(j),t=g.attributes.features.getY(j)
      return s>=x-.001&&s<=x+w+.001&&t>=y-.001&&t<=y+h+.001
     })
    }),'One stone swatch per triangle')
   }
  }
 }
}
// View the wall from the lake. Both apertures must be open, with the
// lower apron continuous and every handrail seated between real posts.
function checkBank(detailed){
 function fromLake(y,z){
  const origin=tower.position.clone().add(new Vector3(-18,y,z))
  return new Raycaster(origin,new Vector3(1,0,0),0,1.45).intersectObject(tower)[0]
 }
 for(const z of [-9.9,-1.98,0,1.98,9.9])assert(fromLake(1.03,z),'Newel above the rail')
 for(const z of [.53,1.45]){
  assert(!fromLake(.465,z),'Pierced stone panel')
  assert(fromLake(.228,z)&&fromLake(.702,z),'Continuous sill and handrail')
 }
 if(detailed)assert(fromLake(.48,.99),'Pendant separates the two lobes')
 for(const z of [-9.13,.53,7.83]){
  const water=3.12-.00265*(lakeTower.z+z)-tower.position.y
  const foot=fromLake(water+.06,z)
  assert(foot&&foot.distance<.86,'Wall reaches the water')
  if(detailed){
   assert.equal(materialAt(foot.faceIndex*3),shuixinStone)
   const [u,v,w,h]=stone.tide
   for(const j of [foot.face.a,foot.face.b,foot.face.c]){
    const s=g.attributes.features.getX(j),t=g.attributes.features.getY(j)
    assert(s>=u-.001&&s<=u+w+.001&&t>=v-.001&&t<=v+h+.001,'Tide texture')
   }
  }
 }
 for(const x of [-7.13,-5,0,5,7.13]){
  const eye=tower.position.clone().add(new Vector3(x,.704,11))
  assert(!new Raycaster(eye,new Vector3(0,0,-1),0,2).intersectObject(tower).length,'Clear garden entrance')
 }
}
const island=[[-277.5,-792.9],[-284.2,-811.9],[-285.6,-839.4],[-220,-807]]
const water=[[[],island]],rendered=yanyuWater(water)
assert.equal(island.length,4,'Preserve the navigation ring')
assert(rendered[0][1].some(([x,z],i,r)=>x>-280&&z>-798.9&&r[i+1]?.[1]<-815&&r[i+1]?.[0]>-280),
 'Lake surface reaches behind the west terrace')
function checkLakeWindows(detailed){
 function hit(y,z){
  const origin=tower.position.clone().add(new Vector3(-14,y,z))
  return new Raycaster(origin,new Vector3(1,0,0),0,1.55).intersectObject(tower)[0]
 }
 for(const [a,b] of lakePanes){
  const z=(a[2]+b[2])/2-lakeTower.z
  const bar=hit(1.95,z),rail=hit(2.55,z)
  assert(bar&&rail&&rail.distance<bar.distance,'Waist rail stands ahead of the grille')
  assert(Math.abs(14-bar.distance-(lakeTower.x-a[0])-.074)<.002,'Glass behind bars')
  assert(hit(3.21,z+.031).distance>bar.distance+.08,'Open space between bars')
  if(detailed){
   assert.equal(materialAt(hit(1.33,z).faceIndex*3),exteriorBrass)
   assert.equal(materialAt(hit(.52,z).faceIndex*3),yuePhoto,'Photo brick under sill')
  }
 }
 for(const z of boundaries)assert(hit(.09,z).distance<hit(1.95,z).distance,'Projecting jamb shoe')
 for(const z of [-6.6,6.6]){
  assert(hit(.07,z).distance<hit(.15,z).distance)
  assert(hit(.15,z).distance<hit(.4,z).distance,'Stone collar under column')
 }
}
// The west leaf replaces the leftmost pane and its apron. Probe from
// the gallery to detect a brick, return or bead covering the new fittings.
function checkWestEnd(detailed){
 const {center:x,width,setback,divider}=westDoor
 function cast(u,y){
  const eye=tower.position.clone().add(new Vector3(u,y,5.65))
  return new Raycaster(eye,new Vector3(0,0,-1),0,.456).intersectObject(tower)[0]
 }
 const kind=h=>h&&materialAt(h.faceIndex*3)
 const field=cast(x,.664)
 assert(field&&Math.abs(5.65-field.distance+setback-(detailed?5.3345:5.337))<.002,'Recessed apron clear of sill')
 assert.equal(kind(cast(x+.03,.664+.251*1.054)),detailed?exteriorBrass:yuePhoto,'West gilt scroll')
 const pull=x+width/2-.098
 const ring=cast(pull,1.028)
 assert.equal(kind(ring)===exteriorBrass,detailed,'Visible ring below the boss')
 assert.notEqual(kind(cast(pull,1.063)),exteriorBrass,'Open inside the ring')
 if(detailed){
  // Cast through the ring itself to the stile at the same height.
  // The edge chamfer gives slightly more clearance than the flat face.
  const eye=tower.position.clone().add(new Vector3(pull,1.028,5.65))
  const hits=new Raycaster(eye,new Vector3(0,0,-1),0,.456).intersectObject(tower)
  const wood=hits.find(h=>kind(h)!==exteriorBrass)
  const back=hits.filter(h=>kind(h)===exteriorBrass).at(-1)
  assert(back.distance-ring.distance>.010,'Solid pull section')
  assert(wood.distance-back.distance>.025,'Clear air behind the pull')
 }
 assert(cast(x,.077).distance<field.distance-.13,'Stone threshold in front of leaf')
 assert(cast(divider+.066,.66).distance<field.distance-.14,'Projecting brick stop')
 assert.equal(kind(cast(divider+.26,.66))===verandaFinish,detailed,'Brick resumes after jamb')
 assert(!cast(x+.05,1.86),'Clear view through the upper grille')
 assert(cast(x,1.86),'Central bar retained')
 assert(Math.abs(cast(x,3.854).distance-.389)<.002,'Vent centred over the door')
}
// Garden wall, from the gallery towards the facade. The projecting sill
// shelters 12 courses of brick. No fine grille geometry at aerial distance.
function checkGardenSills(detailed){
 const [u,v,w,h]=veranda['Sill brick']
 const samples=new Set()
 function hit(x,y){
  const eye=tower.position.clone().add(new Vector3(x,y,5.57))
  return new Raycaster(eye,new Vector3(0,0,-1),0,.27).intersectObject(tower)[0]
 }
 for(const [i,a] of lakeTowerBays.slice(0,-1).entries()){
  const b=lakeTowerBays[i+1]
  if(a<0&&b>0)continue
  const x=gardenWindowBays[i].left+.219
  const sill=hit(x,1.13)
  assert(sill,'Timber sill')
  for(const row of [0,4,8,11]){
   const y=.017+(row+.5)*.084
   const wall=hit(x,y)
   assert(wall&&wall.distance-sill.distance>.10,'Recess below timber sill')
   if(!detailed)assert.notEqual(materialAt(wall.faceIndex*3),verandaFinish)
   else assert.equal(materialAt(wall.faceIndex*3),verandaFinish)
  }
  const bay=gardenWindowBays[i],pitch=bay.clear/12
  for(const cx of bay.centers){
   const centre=cx+.5*pitch
   assert(hit(cx,1.77),'Central bar preserved at both detail levels')
   assert(!hit(centre,1.77),'No legacy mullion across a clear opening')
   assert(hit(centre,2.392),'Waist rail')
   assert.equal(Boolean(hit(cx+pitch,1.77)),detailed,'Alternate bars only at street level')
   assert(!hit(cx+pitch*.5,1.316),'Opening between curls')
  }
  const centre=bay.centers[1]+2.5*pitch
  for(const [y,direction] of [[1.281,1],[2.402,1],[2.382,-1],[3.519,-1]]){
   const crown=hit(centre,y+direction*.067)
   assert.equal(Boolean(crown),detailed,'Four scroll bands at close range')
   if(crown)assert.equal(materialAt(crown.faceIndex*3),paintedBracket)
   assert(!hit(centre,y+direction*.035),'Pierced scroll')
   for(const sign of [-1,1]){
    const tip=hit(centre+sign*.185*pitch,y+direction*.029)
    assert.equal(Boolean(tip),detailed,'Two inward tips per curl')
   }
  }
 }
 if(!detailed)return
 for(let i=0;i<g.drawRange.count;i+=3){
  if(materialAt(i)!==verandaFinish)continue
  const j=g.index.getX(i)
  // Timber and the ceiling share this atlas with the four low aprons.
  if(p.getZ(j)>6||p.getY(j)>4.8)continue
  const cells=new Set()
  for(let k=0;k<3;k++){
   const index=g.index.getX(i+k)
   const s=(g.attributes.features.getX(index)-u)/w
   const t=1-(g.attributes.features.getY(index)-v)/h
   assert(s>0&&s<1&&t>0&&t<1,'Wall UVs stay inside the brick swatches')
   const cell=Math.floor(s*2)+2*Math.floor(t*12)
   cells.add(cell)
   samples.add(cell)
  }
  assert.equal(cells.size,1,'Brick UVs do not cross tile boundaries')
 }
 assert.equal(samples.size,24)
}
function checkCourt(detailed){
 const c=yanyuCourt
 function hitAt(x,z){
  const eye=tower.position.clone().add(new Vector3(x,.54,z))
  const hit=new Raycaster(eye,new Vector3(0,-1,0),0,3).intersectObject(tower)[0]
  assert(hit,'Continuous court floor at '+[x,z])
  const walk=yanyuWalkHeight(eye.x,eye.z,tower.position.y)
  assert(Math.abs(hit.point.y-walk)<(detailed?.005:.021),'Walk surface follows the stone at '+[x,z])
  if(!detailed)return
  const deck=z>c.terraceEnd&&z<c.landingEnd&&Math.abs(x)>c.stairHalf+c.cheek
  if(deck){
   assert.equal(materialAt(hit.faceIndex*3),verandaFinish)
   assert(Object.entries(veranda).some(([key,[u,v,w,h]])=>key.startsWith('Deck ')&&
    [hit.face.a,hit.face.b,hit.face.c].every(i=>{
     const a=g.attributes.features.getX(i),b=g.attributes.features.getY(i)
     return a>u-.001&&a<u+w+.001&&b>v-.001&&b<v+h+.001
    })),'Plank retains one timber strip')
   return
  }
  assert.equal(materialAt(hit.faceIndex*3),shuixinStone)
  assert(Object.entries(stone).some(([key,[u,v,w,h]])=>key.startsWith('flag')&&[hit.face.a,hit.face.b,hit.face.c].every(i=>{
   const a=g.attributes.features.getX(i),b=g.attributes.features.getY(i)
   return a>u-.001&&a<u+w+.001&&b>v-.001&&b<v+h+.001
  })),'Paver UV island')
 }
 const [px,pz]=c.lectern
 const dir=new Vector3(0,Math.cos(34*Math.PI/180),Math.sin(34*Math.PI/180))
 const centre=new Vector3(px,c.paving-c.rise+.89,pz).add(tower.position)
 for(const dx of [-.43,0,.43]){
  const origin=centre.clone().add(dir)
  origin.x+=dx
  const panel=new Raycaster(origin,dir.clone().negate(),0,1.08).intersectObject(tower)[0]
  if(!detailed){assert(!panel,'No sign at aerial range');continue}
  assert(panel&&Math.abs(panel.distance-.982)<.002,'Inclined reading surface')
  assert.equal(materialAt(panel.faceIndex*3),verandaFinish)
  for(const j of [panel.face.a,panel.face.b,panel.face.c]){
   assert(g.attributes.features.getY(j)>.42)
   assert(p.getX(j)>c.stairHalf+c.cheek,'Keep the arrival open')
   assert((p.getX(j)-px)*(g.attributes.features.getX(j)-.5)>0,'Text reads left to right')
  }
 }
 for(const side of [-1,1])for(const row of [0,8,c.deckRows-1])
  hitAt(5.3*side,c.terraceEnd+(row+.5)*(c.landingEnd-c.terraceEnd)/c.deckRows)
 for(let i=0;i<c.steps;i++)hitAt(.51,c.landingEnd+(i+.5)*c.run)
 for(const [x,z] of [[.23,7.59],[-14.4,2.06],[.54,11.17],[5.631,11.63],[8.964,6.10]])hitAt(x,z)
}
function checkGarden(detailed){
 function probe(x,z){
  const eye=tower.position.clone().add(new Vector3(x,.1,z))
  return new Raycaster(eye,new Vector3(0,-1,0),0,3.6).intersectObject(tower)[0]
 }
 for(const x of [-2.34,.17,3.42,7.64,11.37,15.22,17.08]){
  const hit=probe(x,pathAxis(x))
  assert(hit,'Path continues through the approach')
  if(detailed)assert.equal(materialAt(hit.faceIndex*3),shuixinStone)
 }
 for(const [x,z,w,d,h] of yanyuCrags){
  const eye=tower.position.clone().add(new Vector3(x,5,z))
  const hit=new Raycaster(eye,new Vector3(0,-1,0),0,7).intersectObject(tower)[0]
  assert(hit&&hit.point.y>tower.position.y+h*.42-.84,'Rockery present at both detail levels')
  assert(x-w>17.3&&z+d<pathAxis(x)-yanyuPath.half,'Clear of gallery and walk')
  if(detailed)assert.equal(materialAt(hit.faceIndex*3),mossRock)
 }
 for(const [x,z] of yanyuRocks){
  const hit=probe(x,z)
  assert(hit,'Visible outcrop in both draw ranges')
  if(detailed)assert.equal(materialAt(hit.faceIndex*3),mossRock)
 }
}
function checkWestCorridor(detailed){
 function cast(x,y,z,dx,dy,dz,limit){
  const origin=tower.position.clone().add(new Vector3(x,y,z))
  return new Raycaster(origin,new Vector3(dx,dy,dz),0,limit).intersectObject(tower)[0]
 }
 const surface=hit=>hit&&materialAt(hit.faceIndex*3)
 for(const z of [6.44,8.48]){
  for(const side of [-1,1]){
   const hit=(dz,y)=>cast(-16.42+side*.255,y,z+dz,-side,0,0,.51)
   const {centre,halfWidth,halfHeight}=westWindow
   for(const dx of [-.20,0,.20])for(const dy of [-.23,0,.23])
    assert(!hit(dx,centre+dy),'Open lake view from both faces')
   const frame=hit(halfWidth-.034,centre),wall=hit(.59,centre)
   assert.equal(surface(frame),paintedBracket)
   assert.equal(surface(wall),limewash)
   assert(frame.distance+.03<wall.distance,'Raised moulding stands clear of plaster')
   for(const sign of [-1,1]){
    assert(!hit(sign*(halfWidth-.168),centre)&&hit(sign*(halfWidth-.154),centre))
    assert(!hit(0,centre+sign*(halfHeight-.168))&&hit(0,centre+sign*(halfHeight-.154)))
    assert(hit(sign*(halfWidth-.2),centre+halfHeight-.17),'Shoulder frames the corner')
    const inner=hit(sign*(halfWidth-.124),centre)
    const cove=hit(sign*(halfWidth-.079),centre)
    assert.equal(surface(inner),paintedBracket)
    if(detailed)assert(cove.distance-inner.distance>.026,'Raised inner roll')
    else assert(Math.abs(cove.distance-inner.distance)<.002,'Simplified casing at distance')
   }
   const throat=cast(-16.42,centre,z,0,0,side,.35)
   assert.equal(surface(throat),limewash)
   assert(Math.abs(throat.distance-halfWidth+.146)<.001,'Splayed reveal behind the lips')
   assert.equal(surface(hit(.12,.57))===yuePhoto,detailed,'Photo brick at close range')
  }
  for(const x of [-16.08,-14.23]){
   const roof=cast(x,4.63,z,0,-1,0,1.35)
   assert.equal(surface(roof),historicTile,'Low roof remains tiled at both ranges')
  }
 }
 // The short roof meets a single ridge saddle. Compare the centres
 // and valleys of a pair of rolls on each slope, independent of sunlight.
 const ridge=-15.18,mid=7.46,pitch=4.86/22
 const down=(x,z)=>cast(x,4.65,z,0,-1,0,1.42)
 const level=hit=>hit.point.y-tower.position.y
 for(const side of [-1,1]){
  const x=ridge+side*.84
  const roll=down(x,mid+.5*pitch),valley=down(x,mid)
  assert.equal(surface(roll),historicTile)
  assert.equal(surface(valley),historicTile)
  assert.equal(level(roll)-level(valley)>.065,detailed,'Individual clay rolls only in the close range')
  const z=mid+side*2.43
  const tip=cast(ridge,4.208,z+side*.32,0,0,-side,.52)
  assert(tip,'Both ridge ends closed')
  if(detailed){
   assert.equal(surface(tip),yuePhoto)
   const at=angle=>cast(ridge+.043*Math.cos(angle),4.208+.043*Math.sin(angle),z+side*.32,0,0,-side,.52)
   const petal=at(0),flute=at(Math.PI/8)
   assert.equal(surface(petal),yuePhoto)
   assert.equal(surface(flute),yuePhoto)
   assert(flute.distance-petal.distance>.007,'Crest petals are raised above the stamp')
  }
  for(const t of [.19,.57,.88]){
   const rake=down(ridge+side*1.664*(1-t),z+side*.05)
   assert.equal(surface(rake),stoneCoping,'Gable weathering covers the bargeboard')
  }
 }
 const top=down(ridge,mid+.20),shoulder=down(ridge+.084,mid+.20)
 assert(level(top)>4.22&&level(top)<4.26)
 assert(level(top)-level(shoulder)>.03,'Crest rolls over the saddle')
 for(const h of [.29,1.68,2.13]){
  assert(!cast(-15.13,h,4.74,0,0,1,4.81),'Continuous covered lakeside walk')
  assert(!cast(-15.13,h,5.98,1,0,0,2.91),'Clear turn to the front veranda')
 }
 // Each of the three returns has two clear slots, seen from both sides.
 const post=-13.94,seatX=post-.041,seatZ=8.48
 for(const i of [-1,0,1]){
  for(const side of [-1,1]){
   const through=y=>cast(post+side*.32,y,seatZ+i*.582,-side,0,0,.64)
   for(const y of [.237,.30,.363]){
    const bar=through(y)
    if(detailed)assert.equal(surface(bar),paintedBracket,'Continuous fret crosspiece')
    else assert(!bar,'Openwork omitted in the distant model')
   }
   for(const y of [.268,.332])assert(!through(y),'Fret opening remains clear')
  }
  const board=cast(seatX+i*.115,.84,seatZ,0,-1,0,.5)
  assert(Math.abs(level(board)-.538)<.001,'Consistent seat height')
  if(detailed){
   assert.equal(surface(board),verandaFinish)
   const [u,v,w,h]=veranda['Deck '+(4+2*i)]
   for(const j of [board.face.a,board.face.b,board.face.c]){
    const a=g.attributes.features.getX(j),b=g.attributes.features.getY(j)
    assert(a>u&&a<u+w&&b>v&&b<v+h,'Seat plank stays inside its wood strip')
   }
  }
 }
 for(const side of [-1,1]){
  const seam=cast(seatX+side*.0575,.84,seatZ,0,-1,0,.5)
  assert(Math.abs(level(seam)-(detailed?.478:.538))<.001,'Backing below board joint')
 }
 const foot=y=>cast(-13.5,y,7.46,-1,0,0,.50).distance
 assert.equal(foot(.12)-foot(.035)>.015,detailed,'Stepped stone plinth at close range')
 assert(cast(-13.43,.50,8.47,-1,0,0,.8),'Seat in the southern bay')
 assert(!cast(-13.43,.50,6.43,-1,0,0,.8),'No seat in the access bay')
 // View both faces of the hanging grille, avoiding the diagonal roof braces.
 for(const z of [6.44,8.48])for(const side of [-1,1]){
  const grille=(dz,y)=>cast(post+.022+side*.24,y,z+dz,-side,0,0,.48)
  for(const y of [2.557,2.85])assert.equal(surface(grille(0,y)),paintedBracket)
  for(const y of [2.66,2.752])
   assert.equal(Boolean(grille(0,y)),detailed,'Fine grille only at close range')
  for(const sign of [-1,1]){
   for(const gap of [.355,.407,.835])
    assert.equal(Boolean(grille(sign*gap,2.705)),detailed,'Dividers stop below the lintel')
   assert(!grille(sign*.381,2.705),'Daylight between the paired stiles')
   const corner=(u,v)=>grille(sign*(.873-u),2.536-v)
   for(const [u,v] of [[.112,.087],[.193,.066],[.246,.109],[.333,.089]]){
    const stroke=corner(u,v)
    if(detailed)assert.equal(surface(stroke),exteriorBrass,'Gilt leaf and stepped lip')
    else assert(!stroke,'Distant grille omits the carving')
   }
   for(const [u,v] of [[.072,.062],[.235,.054],[.248,.176]])
    assert(!corner(u,v),'Pierced hooks, leaf and space beneath the carving')
  }
 }
}
checkWestCorridor(true)
checkGarden(true)
checkWestEnd(true)
checkGardenSills(true)
checkCourt(true)
checkLakeWindows(true)
checkFascia()
checkBank(true)
checkRoof()
// At 1080p the 44 degree aerial camera reaches the 1.48 zoom cap.
// Extending the forecourt should not keep the close range active here.
assert(selectDetail(new Vector3(-313,77,-720),1.48))
assert.deepEqual(g.drawRange,aerial)
checkColumns(false)
checkEntrance(false)
checkTransom(false)
checkTablet(false)
checkUpperGallery(false)
checkRoof()
checkFascia()
checkBank(false)
checkLakeWindows(false)
checkWestEnd(false)
checkGardenSills(false)
checkCourt(false)
checkWestCorridor(false)
checkGarden(false)
console.log('Yanyu roof and joinery ranges, preserved plaque, platform and window backings checked')
