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
const index=worldIndex(d,road,paths,height)
import {journey} from '../src/explore/journey.js'
const elements=new Map(),fake=()=>({setAttribute(){},append(){},scrollIntoView(){},classList:{add(){},remove(){}}})
const el=id=>{if(!elements.has(id))elements.set(id,fake());return elements.get(id)}
globalThis.document={getElementById:el,body:fake(),createElement:fake}
for(let rate of [10,24,60]){
 let mode="",pos=null,t=0,yaw=0,blocked=0,down=false,walk=0
 const free={enter(q,drive){pos={...q,drive}},position:()=>pos,enabled:()=>!!pos,leave(){pos=null}}
 let tour=journey({free,road,index,change(kind){mode=kind},pressed:new Set(),clock:()=>t})
 tour.key('l');let prev=-1
 for(let k=0;k<1500*rate;k++){
  t+=1/rate
  tour.tick(1/rate)
  assert.ok([pos.x,pos.y,pos.z,pos.speed,pos.h,pos.odometer].every(Number.isFinite))
  assert.ok(pos.odometer>=prev)
  prev=pos.odometer
  if(pos.drive&&index.collides(pos.x,pos.y,pos.z,.85))blocked++
  if(pos.drive&&el('guide84').textContent==='下车入庄'){tour.key('f');down=true}
  if(!pos.drive)walk++
  if(el('guide84').textContent==='自由步行')break
 }
 assert.ok(!blocked&&mode==="walk"&&t<1500&&down&&walk&&Math.abs(pos.z+29.8)<.01)
 tour.key('escape')
 assert.ok(!tour.active()&&el('moveHint').textContent.includes('W A S D'))
 console.log('Tour',rate,'Hz driving & walking complete',t.toFixed(2),'s, overlaps',blocked)
}
{
 let pos,t=0,blocked=0
 const free={enter(q,drive){pos={...q,drive}},position:()=>pos,enabled:()=>!!pos,leave(){pos=null}}
 let tour=journey({free,road,index,change(){},pressed:new Set(),clock:()=>t})
 tour.start(true)
 for(let i=0;i<36000;i++){
  t+=1/24;tour.tick(1/24)
  if(index.collides(pos.x,pos.y,pos.z,.85))blocked++
  if(el('guide84').textContent==='自由驾驶')break
 }
 assert.ok(pos.drive&&pos.commute&&pos.odometer===13750&&blocked===0)
 console.log('Commute',t.toFixed(2),'s',pos.odometer,'m, overlaps',blocked)
}
