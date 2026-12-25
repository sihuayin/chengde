import assert from 'node:assert/strict'
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three'
import {bridgeSluices,bridgeBay,bridgeBays,bridgePoint,bridgeGates,bridgeFeet,bridgeLanterns,bridgeHalls,hallPoint,bridgeSeats} from '../src/buildings/gardenBridge.js'
import {placeShuixinModel} from '../src/buildings/shuixinModel.js'
import regions from '../src/buildings/shuixinPhotoRegions.json'
import {architecturalLight,shuixinStone,shuixinPaint} from '../src/core/surfaceKinds.js'

import {inShuixinInlet} from '../src/terrain/shuixinInlet.js'
import {readFileSync} from 'node:fs'
import {composeCity,terrainHeight} from '../src/core/dataset.js'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'

const read=k=>JSON.parse(readFileSync(k+'.json','utf8'))
const city=composeCity(read),grid=readFileSync('graded.bin')
const height=terrainHeight(new Int16Array(grid.buffer,grid.byteOffset,grid.length/2))
const walk=worldIndex(city,alignment(city.boulevard),read('paths-test'),height)
for(const {outline,y} of bridgeSeats){
 const [x,z]=outline.reduce(([a,b],[u,v])=>[a+u/4,b+v/4],[0,0])
 assert(walk.collides(x,y,z),'Pavilion seats should block pedestrians')
}

let bridge
const selectDetail=placeShuixinModel((g,m)=>(bridge=new Mesh(g,m)),new MeshBasicMaterial({side:DoubleSide}))
assert.deepEqual(bridge.position.toArray(),bridgePoint(bridgeBays/2))
const g=bridge.geometry,p=g.attributes.position,uv=g.attributes.features
assert(p.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<p.count))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x<-40&&min.x>-41.3&&max.x>40&&max.x<41.3)
assert(min.y<-6&&max.y>7&&max.y<9)
// Include the flying eaves of the two 6.38 m square pavilions.
assert(min.z>-7.8&&min.z<-7.5&&max.z>8.1&&max.z<8.4)
const far={...g.drawRange}
assert(far.start>0&&far.start+far.count===g.index.count)
assert(selectDetail(new Vector3(-132,10,-802),1))
assert(g.drawRange.start===0&&g.drawRange.count>far.count)
let stone=0,painted=0
for(let i=0;i<p.count;i++){
 const k=g.attributes.paint.array[i*4+3]
 if(k!==shuixinStone&&k!==shuixinPaint)continue
 assert(uv.getX(i)>0&&uv.getX(i)<1&&uv.getY(i)>0&&uv.getY(i)<1)
 if(k===shuixinStone)stone++
 else painted++
}
assert(stone>=600&&painted>=100)
// A sleeve may meet another clay swatch across a lap, but the lip must
// never interpolate between unrelated photographs in the shared atlas.
const sleeves=['stampedClay','ashClay','smokedClay'].map(name=>regions[name])
const clayRegion=i=>sleeves.findIndex(([x,y,w,h])=>
 uv.getX(i)>=x-.00055&&uv.getX(i)<=x+w+.00055&&uv.getY(i)>=y-.00055&&uv.getY(i)<=y+h+.00055)
const courses=new Set()
const v0=new Vector3(),v1=new Vector3(),v2=new Vector3()
for(let i=0;i<g.drawRange.count;i+=3){
 const a=g.index.array[i],b=g.index.array[i+1],c=g.index.array[i+2]
 // Test the decoded web positions, including the narrow tiles at the ridge.
 v0.fromBufferAttribute(p,a)
 v1.fromBufferAttribute(p,b).sub(v0)
 v2.fromBufferAttribute(p,c).sub(v0)
 if(v1.cross(v2).lengthSq()===0)assert.fail('Collapsed near triangle at '+i/3)
 if(g.attributes.paint.array[a*4+3]!==shuixinPaint)continue
 const tile=clayRegion(a)
 if(tile<0)continue
 assert(clayRegion(b)===tile&&clayRegion(c)===tile,'Sleeve crosses atlas regions')
 courses.add(tile)
}
assert.equal(courses.size,sleeves.length)
bridge.updateMatrixWorld(true)
const origin=(i,up)=>new Vector3(...bridgePoint(i,0,up))
for(let i=.19;i<bridgeBays;i+=.43){
 const floor=walk.floor(...bridgePoint(i),false)
 assert.equal(floor.surface?.path.id,-501,'Walkable bridge at '+i)
 const down=new Raycaster(origin(i,1.2),new Vector3(0,-1,0),0,1.5)
 const [x,,z]=bridgePoint(i)
 const up=new Raycaster(new Vector3(x,floor.y+.10,z),new Vector3(0,1,0),0,2.3)
 const [deck]=down.intersectObject(bridge)
 assert(deck&&Math.abs(deck.point.y-floor.y)<.035,'Paving should follow the bridge alignment')
 assert.equal(up.intersectObject(bridge).length,0,'Centre walkway stays open through each pavilion')
}
// Raycast both approach portals and both faces. Test lettering order in the
// viewer's horizontal direction and keep the other three panels unlettered.
function checkImage(hit,name,material=shuixinPaint){
 assert(hit,name)
 const [x,y,w,h]=regions[name]
 for(const i of [hit.face.a,hit.face.b,hit.face.c]){
  assert.equal(g.attributes.paint.array[i*4+3],material)
  assert(uv.getX(i)>=x-.00055&&uv.getX(i)<=x+w+.00055&&
         uv.getY(i)>=y-.00055&&uv.getY(i)<=y+h+.00055,name)
 }
}
// Verify the void, timber closure and stone shoulder at each opening.
// Cast at both LODs, above and below the shutter head.
assert.equal(bridgeSluices.length,8)
for(const [offset,width] of bridgeSluices){
 const [x,y,z]=bridgePoint(bridgeBays/2+offset/bridgeBay)
 const water=3.12-.00265*z
 assert(inShuixinInlet(x,z)&&walk.wet(x,z))
 const cast=(dx,h)=>new Raycaster(new Vector3(x+dx,h,z+4),new Vector3(0,0,-1),0,8).intersectObject(bridge)[0]
 for(const detail of [far,{start:0,count:g.drawRange.count}]){
  g.setDrawRange(detail.start,detail.count)
  assert(!cast(0,water+1.02),'Clear opening above the stop planks')
  checkImage(cast(0,water+.06),'stopBoard')
  assert(Math.abs(cast(0,water+.06).distance-3.913)<.02)
  assert(cast(width/2+.46,water+1.02).distance<2,'Masonry separates channels')
 }
 checkImage(cast(0,y-.76),'nosing',shuixinStone)
 for(const side of [-1,1]){
  const clamp=side*(width/2-.26)
  checkImage(cast(clamp,water+.034),'ironBand')
  checkImage(cast(clamp+.035,water+.064),'ironBand')
  checkImage(cast(side*(width/2+.36),water+.12),'tide',shuixinStone)
  for(const bank of [-1,1]){
   // Use the station at the reveal. At the ends of the curved
   // bridge a ray at the opening centre can land on a chamfer.
   const reveal=bridgePoint(bridgeBays/2+(offset+side*width/2)/bridgeBay)
   const ray=new Raycaster(new Vector3(x,water+.09,reveal[2]+bank*.78),new Vector3(side,0,0),0,width/2+.1)
   const [hit]=ray.intersectObject(bridge)
   checkImage(hit,'tide',shuixinStone)
   assert(Math.abs(hit.distance-(width/2-.026))<.005,`Recessed return at ${offset} / ${side} / ${bank} measured ${hit.distance}`)
  }
 }
}
// The eight projecting legs follow their own hall frame. Check three
// heights from the lake towards the hall, including the submerged spread.
for(const hall of bridgeHalls.filter(h=>h.square)){
 const w=hall.axes.at(-1)+.51
 for(const side of [-1,1])for(const end of [-1,1]){
  const u=end*w*(1-3/Math.round(2*w/.71)),v=side*(hall.cross.at(-1)-.062)
  const centre=new Vector3(...hallPoint(hall,u,0,v))
  const eye=new Vector3(...hallPoint(hall,u,0,v+side*1.5))
  const dir=centre.clone().sub(eye).normalize()
  const water=3.12-.00265*centre.z
  for(const [h,width,key] of [[-.5,.466,'quay'],[.09,.404,'tide'],[.56,.344,null]]){
   eye.y=water+h
   const [hit]=new Raycaster(eye,dir,0,1.5).intersectObject(bridge)
   assert(hit&&Math.abs(1.5-hit.distance-width)<.006,'Pavilion leg shoulder')
   if(key)checkImage(hit,key,shuixinStone)
  }
 }
}
for(const [x,z] of [[-120,-790],[-133,-810],[-118,-785]]){
 assert(inShuixinInlet(x,z)&&walk.wet(x,z))
 assert(walk.floor(x,height(x,z),z,false).error,'No walking on the inlet')
}
for(const [x,z] of [[-145,-786],[-106,-808],[-155,-799],[-76,-799]]){
 assert(!inShuixinInlet(x,z)&&!walk.wet(x,z),'Dry courtyards and bridge approaches')
}
assert.equal(bridgeGates.length,2)
for(const [index,{x,y,z,angle,halfSpan}] of bridgeGates.entries()){
 const c=Math.cos(angle),s=Math.sin(angle)
 const ray=(u,h,f=1)=>new Raycaster(new Vector3(x-s*u-c*f,y+h,z+c*u-s*f),
  new Vector3(c*f,0,s*f),0,2).intersectObject(bridge)[0]
 for(const f of [-1,1]){
  for(const u of [-1.15,0,1.15])for(const h of [.28,1.62,2.43,3.42]){
   assert(!ray(u,h,f),'Portal passage must remain clear')
  }
  checkImage(ray(.04,4.412,f),index===0&&f===1?'tablet':'timber')
  checkImage(ray(.15,4.756,f),'goldTie')
  checkImage(ray(-.14,4.069,f),'greenTie')
  checkImage(ray(-1.57,3.818,f),'scroll')
  checkImage(ray(2.45,4.06,f),'shortTie')
  assert(!ray(1.287+.104,4.413,f),'Openwork beside the plaque')
  assert(ray(1.287,4.413,f),'Central flower knot')
 }
 for(const side of [-1,1]){
  const foot=bridgeFeet[index*2+(side+1)/2]
  const u=side*halfSpan
  const centre=foot.outline.reduce(([a,b],[i,j])=>[a+i/4,b+j/4],[0,0])
  assert(Math.hypot(centre[0]-x+s*u,centre[1]-z-c*u)<.001)
  const stone=ray(u,.36)
  assert(stone&&Math.abs(stone.distance-.61)<.004,'Carved stone shoe')
 }
 if(!index){
  const face=ray(.21,4.41).face
  const points=[face.a,face.b,face.c].map(i=>[-s*p.getX(i)+c*p.getZ(i),uv.getX(i)])
  points.sort((a,b)=>a[0]-b[0])
  assert(points[0][1]<points[2][1],'Calligraphy must not be mirrored')
 }
}
assert.deepEqual(bridgeHalls.map(h=>h.square),[true,false,true])
assert.equal(bridgeSeats.length,14)
for(const hall of bridgeHalls){
 const {square,eave,axes,cross,slope}=hall
 const inward=new Vector3(-slope,0,1).normalize()
 const cast=(u,h,v,dir=inward,limit=5)=>new Raycaster(
  new Vector3(...hallPoint(hall,u,h,v)),dir,0,limit).intersectObject(bridge)[0]
 const depth=square?1.72:1.437
 const count=square?3:5
 const pitch=(2*(square?1.72:3.42)-.242)/count
 const bar=cast(.047*(pitch-.08),eave+1.278,-depth-.5)
 const paper=cast(.156*pitch,eave+1.278,-depth-.5)
 assert(bar&&paper&&paper.distance-bar.distance>.05,'Raised lattice over recessed paper')
 checkImage(bar,'sashWood')
 checkImage(paper,'screenPaper')
 checkImage(cast(0,eave+1.278+.032,-depth-.5),'screenPaper')
 checkImage(cast(0,eave+1.278,-depth-.5),'sashWood')
 const painting=square?'upperBeam':'hallInlay'
 const centre=cast(.01,eave+.964,-depth-.5)
 const border=cast(0,eave+.964+.081,-depth-.5)
 if(!square){
  for(const side of [-1,1]){
   const wing=cast(side*pitch*5/3,eave+.964,-depth-.5)
   checkImage(wing,painting)
   assert(Math.abs(wing.distance-centre.distance)<.002,'Three aligned painted reserves')
  }
 }
 checkImage(centre,painting)
 checkImage(border,painting)
 assert(centre.distance-border.distance>.006,'Projected moulding on painted panel')
 checkImage(cast(.21,eave+1.729,-depth-.5),square?'paleTie':'hallTie')
 const tie=square?'squareTie':'lowerBeam'
 checkImage(cast(.31,eave-.51,-cross.at(-1)-.65),tie)
 checkImage(cast(.31,eave-.51,-cross.at(-1)+.65,inward.clone().negate()),tie)
 const upperBand=square?'squareBand':'cloudBand'
 checkImage(cast(.53,eave-.31,-cross.at(-1)-.26),upperBand)
 checkImage(cast(.53,eave-.31,-cross.at(-1)+.26,inward.clone().negate()),upperBand)
 checkImage(cast(axes[1],eave-.49,-cross.at(-1)-.66),'lotusBlock')
 // A ray through each cut should reach the other side of the carving.
 // Stop short of the far side of the hall and the suspended lantern.
 for(const side of [-1,1]){
  const cut=(u,v)=>cast(side*(axes[2]-.17-.615*u/153),eave-.85-.615*.405*v/51,
                         -cross.at(-1)-.3,inward,.6)
  checkImage(cut(56,8),'piercedLeaf')
  for(const [u,v] of [[16,11],[17,32],[41,22],[77,20],[105,11]]){
   assert(!cut(u,v),'Open leaf at '+[hall.station,side,u,v])
  }
 }
 if(!square){
  const crest=eave+2.23+1.29
  for(const s of [-1,1]){
   const out=new Vector3(-s,0,-s*slope).normalize()
   const cv=(v,y)=>cast(3*s,crest+y,v,out,1)
   const bud=cv(0,.158),back=cv(.076,.061)
   assert(bud&&back&&bud.distance<back.distance-.045,'Raised flower at each ridge end')
   checkImage(back,'turtle')
  }
 }
 const length=axes.at(-1)+1.126
 const tiles=Math.ceil(length*2/.259)
 const u=length*((2*Math.floor(tiles/2)+1)/tiles-1)
 // Both eave levels need physical relief, including the water throw.
 for(const upper of [false,true]){
  const span=upper?(square?1.72:3.42)+1.126:length
  const count=upper?Math.ceil(span*2/.259):tiles
  const mid=upper?span*((2*Math.floor(count/2)+1)/count-1):u
  const y=eave+(upper?2.23:0),z=-(upper?depth:cross.at(-1))-1.58
  // Probe the first cap on both sides, away from the upper wire.
  // Both roof tiers must have a tiled ridge above the adjacent barrels.
  const run=(upper?depth:cross.at(-1))+1.126
  const dw=span-(upper?(square?.135:2.47):(square?1.72:3.42))
  const dz=run-(upper?(square?.135:.027):depth)
  const len=Math.hypot(dw,dz),t=.174/len
  for(const side of [-1,1]){
   const x=side*(span-dw*t-.046*dz/len),v=-(run-dz*t+.046*dw/len)
   const cap=cast(x,y+1,v,new Vector3(0,-1,0),1)
   assert(cap&&cap.distance>.21&&cap.distance<.44,'Capped hip at the upturn')
   assert(clayRegion(cap.face.a)>=0,'Hip uses a fired tile patch')
  }
  const end=(x,h)=>cast(mid+x,y+h,z)
  const centre=end(0,.012),rim=end(0,.088),recess=end(0,.074)
  const index=Math.floor(count/2)
  const seal=i=>[1,4].includes((i-1+count)%5)?'curledEnd':'lotusEnd'
  for(const hit of [centre,rim,recess])checkImage(hit,seal(index))
  for(let j=-2;j<=2;j++){
   const x=j*2*span/count
   const bend=.366*((mid+x)/span)**6
   checkImage(end(x,bend+.012),seal(index+j))
   const top=end(x,bend-.195),lower=end(x,bend-.297)
   checkImage(top,(index+j+count)%3===0?'rafterCloud':'rafter')
   checkImage(lower,'eaveFlower')
   // Look up just ahead of and just behind the recessed lower ends.
   if(j===0){
    const underneath=v=>cast(mid,y-.49,-run+v,new Vector3(0,1,0),.36)
    for(const [v,key] of [[-.04,'flyingWood'],[.14,'soffitWood']]){
     const timber=underneath(v)
     checkImage(timber,key)
     assert(timber.face.normal.y<-.8,'Downward-facing rafter cheek')
    }
   }
   assert(Math.abs(lower.distance-top.distance-.149)<.004,'Stepped rafter ends')
  }
  assert(recess.distance-rim.distance>.006&&recess.distance-centre.distance>.002,'Recessed rosette')
  assert(centre.distance<recess.distance-.007,'Raised centre inside the sleeve')
  const drip=end(-span/count,-.072),tip=end(-span/count,-.126)
  for(const hit of [drip,tip])checkImage(hit,'drip')
  assert(drip.distance-tip.distance>.003&&tip.distance>rim.distance,'Cupped drip behind the rim')
 }
 for(const side of [-1,1]){
  const place=cast(side*.42,hall.platform+.854,-cross.at(-1),new Vector3(0,-1,0),1)
  assert(place&&Math.abs(place.distance-.309)<.005,'Rounded bench crown')
  checkImage(place,'seat0')
  const edge=cast(side*.42,hall.platform+.854,-cross.at(-1)+.171,new Vector3(0,-1,0),1)
  assert(edge&&edge.distance>place.distance+.004,'Rounded rather than square seat edge')
 }
 // Sample a panel away from both the dividing stile and the small keys.
 const bay=axes[2]-axes[1]-.256,panels=Math.round(bay/1.07)
 const sample=-bay/2+.40*bay/panels
 const rail=h=>cast(sample,hall.platform+h,-cross.at(-1)-.5,inward,1)
 assert(rail(.242)&&!rail(.21)&&!rail(.275),'Openwork above and below the central rail')
 checkImage(rail(.242),'lattice')
 // Raycast between the slats and the ground on the inside of the post.
 const baseAt=offset=>cast(axes[1],hall.platform+.3,-cross.at(-1)+offset,new Vector3(0,-1,0),.4)
 const fillet=baseAt(.193),pad=baseAt(.264)
 checkImage(fillet,'shoe',shuixinStone)
 checkImage(pad,'shoe',shuixinStone)
 assert(Math.abs(fillet.distance-.229)<.004&&Math.abs(pad.distance-.268)<.004,'Low shoe and square bed')
 checkImage(cast(axes[1],eave-.706,-cross.at(-1)-.5),'collar')
 checkImage(cast(axes[1],hall.platform+1.11,-cross.at(-1)-.5),'vermilion1')
 for(const {side,rise} of hall.ends){
  assert(rise>.07&&rise<.21)
  for(const j of [0,1,2]){
   const u=side*(hall.landing+(j-.5)*hall.run)
   const h=hall.platform-j*rise
   const floor=walk.floor(...hallPoint(hall,u,h,.25),false)
   const surface=cast(u,h+.3,.25,new Vector3(0,-1,0),.6)
   assert.equal(floor.surface?.path.id,-501)
   assert(Math.abs(floor.y-hall.y-h)<.001,'Step height matches the walking path')
   assert(surface&&Math.abs(surface.distance-.3)<.01,'Each tread supports the walker')
  }
 }
 if(square){
  const seat=eave+3.52
  const terminal=cast(0,9,0,new Vector3(0,-1,0))
  assert(terminal&&Math.abs(9-terminal.distance-seat-1.145)<.003,'Terminal above coping')
  for(const side of [-1,1]){
   const detail=(y)=>cast(.043,seat+y,.53*side,inward.clone().multiplyScalar(-side),.55)
   const neck=detail(.337),cap=detail(.625),foot=detail(.132)
   checkImage(neck,'finialNeck',shuixinStone)
   checkImage(cap,'ridgedStone',shuixinStone)
   checkImage(foot,'parapet',shuixinStone)
   assert(neck.distance>foot.distance+.09&&neck.distance>cap.distance+.1,'Recessed square neck')
  }
 }
 const roof=cast(square?.085:0,9,square?.045:0,new Vector3(0,-1,0))
 assert(roof&&Math.abs(9-roof.distance-eave-(square?4.275:3.775))<.022,'Separate pavilion and hall ridges')
}
assert.equal(bridgeLanterns.length,3)
for(const [x,y,z] of bridgeLanterns){
 const side=new Raycaster(new Vector3(x,y,z),new Vector3(-1,0,0),0,.55).intersectObject(bridge)
 assert(side.every(hit=>hit.distance>.30&&hit.distance<.36),'Lantern stays clear of post')
 const hit=new Raycaster(new Vector3(x,y,z),new Vector3(Math.sin(Math.PI/12),0,-Math.cos(Math.PI/12)),0,.4).intersectObject(bridge)[0]
 assert(hit&&Math.abs(hit.distance-.331)<.005)
 checkImage(hit,'lanternSilk')
 for(let i=0;i<12;i++){
  const a=(i+.5)*Math.PI/6
  const dir=new Vector3(Math.cos(a),0,Math.sin(a))
  const [panel]=new Raycaster(new Vector3(x,y,z),dir,0,.4).intersectObject(bridge)
  checkImage(panel,'lanternSilk')
  assert(Math.abs(panel.distance-.331)<.005&&panel.face.normal.dot(dir)>.97)
 }
}
assert(selectDetail(new Vector3(-162,77,-730),1))
assert.deepEqual(g.drawRange,far)
for(const hall of bridgeHalls.filter(h=>h.square)){
 const ray=new Raycaster(new Vector3(...hallPoint(hall,0,9,0)),new Vector3(0,-1,0),0,2)
 const [roof]=ray.intersectObject(bridge)
 assert(roof&&Math.abs(9-roof.distance-hall.eave-4.275)<.022,'Distant coping height')
}
for(const pos of bridgeLanterns){
 const dir=new Vector3(Math.sin(Math.PI/12),0,-Math.cos(Math.PI/12))
 const [hit]=new Raycaster(new Vector3(...pos),dir,0,.4).intersectObject(bridge)
 assert(hit&&Math.abs(hit.distance-.331)<.005)
 assert.equal(g.attributes.paint.array[hit.face.a*4+3],architecturalLight)
}
console.log('Shuixin inlet and eight sluice channels, bridge path, two gateways, square finials, long ridge, raised lattice, paired painted rafters, flower reliefs, three fitted lanterns, three clear pavilions, six stair flights, openwork seats, pierced spandrels, inner and outer beams, embedded photo UVs and distance ranges checked')
