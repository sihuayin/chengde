import {composeCity,terrainHeight} from '../../v348/src/core/dataset.js'
import {readFileSync} from 'node:fs'
import {alignment} from '../../v348/src/traffic/avenue.js'
import {worldIndex} from '../../v348/src/explore/network.js'
const read=k=>JSON.parse(readFileSync(k+'.json','utf8')),d=composeCity(read)
const road=alignment(d.boulevard)
const paths=JSON.parse(readFileSync('paths-test.json'))
read('links48').forEach(([a,b,w,name],i)=>paths.push({id:-20-i,name,w,kind:'link',points:[a,b].map(([x,y,z])=>[x,y+.036,z])}))
const data=readFileSync('graded.bin'),a=new Int16Array(data.buffer,data.byteOffset,data.length/2)
const height=terrainHeight(a)
import {cityStreet} from '../../v348/tests/fixtures.mjs'
const {objects}=cityStreet(paths)
const index=worldIndex(d,road,paths,height,objects)
import {shots} from '../../v348/src/cinema/shots.js'
import {planner} from '../../v348/src/explore/roads.js'
import {walkingRoute,landing} from '../../v348/src/explore/ground.js'
const destination=(id,name,p)=>({id,name,x:p[3],z:p[5]})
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
 row.clear=true
 outer: for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],n=Math.max(1,Math.ceil(dist(a,b)/.25))
  for(let j=1;j<=n;j++){
   const x=a.x+(b.x-a.x)*j/n,z=a.z+(b.z-a.z)*j/n
   const q=index.floor(x,y,z,false)
   if(q.error){row.clear=false;break outer}
   y=q.y
  }
 }
}
console.log(JSON.stringify(results,null,1))
