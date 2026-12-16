import assert from 'node:assert/strict'
import {roadTrip} from '../src/ui/travel.js'
import {trail} from '../src/ui/trail.js'
import {flightArc} from '../src/ui/clearance.js'
import {replanRoute} from '../src/explore/ground.js'
const leg={destination:{id:5},maxGap:8},detour={walk:12,start:0}
assert.equal(replanRoute(leg,detour),null)
assert.equal(replanRoute(leg,{...detour,walk:8}).maxGap,8)
assert.equal(replanRoute({destination:leg.destination},detour).walk,12)
async function checkTrail(){
 const records=new Map(),status=[]
 let writable=true,current
 const store={
  async write(header,changed,select){
   if(!writable)throw Error('quota')
   const previous=records.get(header.id)
   const data={route:header.route,step:header.step,arrived:header.arrived,completed:header.completed,
    lines:header.keys.map(key=>changed.get(key)??previous.data.lines[previous.keys.indexOf(key)])}
   records.set(header.id,{id:header.id,keys:header.keys,data})
   if(select)current=header.id
  },
  async latest(){return records.get(current)}
 }
 const a=trail(store,failed=>status.push(failed),()=>({getItem:()=>null}))
 a.begin([1,5,6],1)
 for(const x of [1,2,3,5,120,121])a.sample({x,y:4,z:-55},.5)
 await a.save()
 const b=trail(store,()=>{},()=>({getItem:()=>null}))
 b.begin([5,29],1);b.sample({x:8,y:9,z:10},1)
 await b.save()
 await a.stop()
 assert.deepEqual((await store.latest()).data.route,[5,29])
 assert.equal(records.size,2)
 const first=[...records.values()][0]
 assert.equal(first.data.lines.length,2)
 assert.equal(first.data.lines[0].length,3)
 assert.deepEqual(JSON.parse(a.exportJSON()).axes,['east','up','south'])
 writable=false
 a.begin([1,5,6],2,true)
 await a.arrive()
 assert.equal(a.failed,true)
 writable=true
 await a.save()
 assert.equal(a.failed,false)
 assert.equal((await store.latest()).data.completed,true)
 assert.deepEqual(status.slice(-2),[true,false])
}
checkTrail().catch(error=>{console.error(error);process.exitCode=1})
const index={height:()=>0,viewport:(x,z)=>({lots:[{x0:48,x1:52,z0:-1,z1:1,top:22}]})}
const p={x:0,z:0,y:6}
assert(flightArc(index,p,{...p,x:100})>=18)
assert.equal(flightArc(index,p,{...p,x:1200}),null)
const roads=roadTrip({graph:{path:()=>({length:120,start:2,walk:1})}})
assert.equal(roads.describe([2,3,4]).m,240)
assert.deepEqual(roads.optimize([2,3,4]).slice(0,1),[2])
console.log('Walking track restoration, gap splitting, road distances and camera clearance passed')
