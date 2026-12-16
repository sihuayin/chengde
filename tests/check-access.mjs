import {composeCity,terrainHeight} from '../src/core/dataset.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'
import {motor} from '../src/explore/explore.js'
const read=k=>JSON.parse(readFileSync(k+'.json','utf8')),d=composeCity(read)
const road=alignment(d.boulevard)
const paths=JSON.parse(readFileSync('paths-test.json'))
read('links48').forEach(([a,b,w,name],i)=>paths.push({id:-20-i,name,w,kind:'link',points:[a,b].map(([x,y,z])=>[x,y+.036,z])}))
const data=readFileSync('graded.bin'),a=new Int16Array(data.buffer,data.byteOffset,data.length/2)
const height=terrainHeight(a)
import {cityStreet} from './fixtures.mjs'
const {objects}=cityStreet(paths)
const index=worldIndex(d,road,paths,height,objects)
import {shots} from '../src/cinema/shots.js'
import {planner} from '../src/explore/roads.js'
import {walkingRoute,landing} from '../src/explore/ground.js'
import {destination} from '../src/explore/arrival.js'
index.graph=planner(index)
const start=landing(index,index.at(-1,13343,2.48))
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const results=[]
for(const [id,[name,,,view]] of shots.entries()){
 const dest=destination(id,name,view),spot=landing(index,dest)
 const now=performance.now(),route=walkingRoute(index,start,dest)
 const row={id,name,landing:!!spot,ms:Math.round(performance.now()-now)}
 results.push(row)
 if(!route)continue
 const {line}=route
 row.m=Math.round(route.length);row.gap=Math.round(route.walk)
 let y=start.y
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],n=Math.max(1,Math.ceil(dist(a,b)/.25))
  for(let j=1;j<=n;j++){
   const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
   const q=index.floor(x,y,z,false)
   assert(!q.error,name+' '+q.error)
   y=q.y
  }
 }
 if([1,5,6,7,10,11,26,27,41,45].includes(id)){
  replay(start,line,name)
  row.motor=true
 }
}
console.log('NETWORK '+JSON.stringify(results))
console.log(results.length,'destinations, landings',results.filter(q=>q.landing).length,'routes',results.filter(q=>q.m!=null).length,'controller',results.filter(q=>q.motor).length)
assert(results.every(r=>r.landing))
assert(results.filter(r=>r.m!=null).length===shots.length)
assert.equal(results.filter(r=>r.motor).length,10)
for(const id of [6,27,41]){
 const [, , , p]=shots[id]
 const r=walkingRoute(index,start,destination(id,shots[id][0],p),true)
 assert(r?.bike&&r.foot)
}
function replay(start,line,name){
  const p={...start,speed:0,drive:false,odometer:0},keys=new Set(['w'])
  for(const b of line){
   p.h=Math.atan2(b.x-p.x,p.z-b.z)
   const n=Math.ceil(dist(p,b)/.12)
   for(let j=n;j>0;j--)motor(p,dist(p,b)/j/2.07,keys,index)
   assert(dist(p,b)<.01,name+' failed controller '+JSON.stringify([p,b]))
  }
  return p
}
// Evaluate every adjacent pair independently. Shared entrances have no walk.
import {collections} from '../src/ui/plans.js'
import {roadTrip} from '../src/ui/travel.js'
const plans=roadTrip(index)
let count=0,walked=0,shared=0
const themes=[]
for(const [name,,ids] of collections){
 const legs=[]
 for(let k=1;k<ids.length;k++){
  count++
  const segment=plans.walk(ids,k)
  if(!segment){legs.push(null);continue}
  const {start,route}=segment
  assert(route.walk<=8)
  replay(start,route.line,name+' / '+shots[ids[k]][0])
  if(route.length>0)walked++
  else shared++
  legs.push(Math.round(route.length))
 }
 themes.push({name,stops:ids.map(i=>shots[i][0]),legs})
}
assert.equal(count,31)
assert(walked>=10&&themes[0].legs[0]>0)
console.log('THEMES '+JSON.stringify(themes))
console.log(count,'theme pairs,',walked,'controller walks,',shared,'shared stops')

// Carry the simulated traveller's actual position into the next street.
import themeWalks from '../src/ui/themeWalks.json'
async function checkWalkingOrder(){
 for(const {ids,lengths} of themeWalks){
  let from
  for(let k=1;k<ids.length;k++){
   const segment=plans.walk(ids,k,from)
   from=undefined
   if(segment)from=replay(segment.start,segment.route.line,'主题步行预检')
   assert.equal(from?Math.round(segment.route.length):null,lengths[k-1])
  }
 }
 const oldTown=collections.find(([name])=>name==='走读老城')[2]
 const order=await plans.walkingOrder(oldTown,()=>true)
 const report=await plans.inspect(order)
 assert.equal(report.prefix,5)
 assert.equal(report.missed,0)
 assert.deepEqual(new Set(order),new Set(oldTown))
 let from
 for(let k=1;k<=report.prefix;k++){
  const segment=plans.walk(order,k,from)
  from=replay(segment.start,segment.route.line,'老城连续步行')
 }
 assert(report.metres<(await plans.inspect(oldTown)).metres)
 assert.equal(plans.walk([28,6,41,27,26,17],5)?.route.walk<=8,true)
}
checkWalkingOrder().catch(err=>{console.error(err);process.exitCode=1})
