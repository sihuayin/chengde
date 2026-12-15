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
  const p={...start,speed:0,drive:false,odometer:0},keys=new Set(['w'])
  for(const b of line){
   p.h=Math.atan2(b.x-p.x,p.z-b.z)
   const n=Math.ceil(dist(p,b)/.12)
   for(let j=n;j>0;j--)motor(p,dist(p,b)/j/2.07,keys,index)
   assert(dist(p,b)<.01,name+' failed controller '+JSON.stringify([p,b]))
  }
  row.motor=true
 }
}
console.log('NETWORK '+JSON.stringify(results))
console.log(results.length,'destinations, landings',results.filter(q=>q.landing).length,'routes',results.filter(q=>q.m!=null).length,'controller',results.filter(q=>q.motor).length)
assert(results.every(r=>r.landing))
assert(results.filter(r=>r.m!=null).length===120)
assert.equal(results.filter(r=>r.motor).length,10)
for(const id of [6,27,41]){
 const [, , , p]=shots[id]
 const r=walkingRoute(index,start,destination(id,shots[id][0],p),true)
 assert(r?.bike&&r.foot)
}
