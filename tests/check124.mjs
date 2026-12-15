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
import * as T from 'three'
import {passage} from '../src/explore/passage.js'
const doc=new Map(),buttons=[]
function ui(){
 const q={}
 return {classList:{add(){},remove(){}},style:{setProperty(){}},children:[],scrollIntoView(){},after(){},append(){},prepend(){},close(){},setAttribute(k,v){this[k]=v},replaceChildren(...kids){this.children=kids},cloneNode:ui,querySelector(k){if(!q[k]){q[k]=ui();if(k==='button')buttons.push(q[k])}return q[k]},click(){this.onclick()}}
}
const el=id=>{if(!doc.has(id))doc.set(id,ui());return doc.get(id)}
globalThis.document={getElementById:el,body:ui(),createElement:ui};globalThis.window={}
const cam=new T.PerspectiveCamera(),focus=new T.Vector3()
const guide=passage({cam,focus,road,index,enter(){},reset(){}})
assert.equal(buttons.length,4)
for(const [j,button] of buttons.entries()){
 button.click();assert(guide.active())
 guide.tick(.1)
 const start=cam.position.clone()
 guide.key(' ');guide.tick(.1);assert(start.equals(cam.position))
 guide.key(' ');guide.key('arrowright');assert(!start.equals(cam.position));guide.key('arrowleft')
 const rail=el('stops124').children
 const seen=new Set()
 let ticks=0,blocked=0,dwell=0,worst=0,speed=0
 const dt=.05
 while(el('pause124').textContent!=='再出发'&&ticks++<30000){
  const prev=cam.position.clone()
  guide.tick(dt)
  let step=prev.distanceTo(cam.position)
  worst=Math.max(worst,step);speed=Math.max(step/dt,speed)
  const {x,y,z}=cam.position
  if(index.collides(x,y,z,.21))blocked++
  if(el('english').textContent.includes('停靠'))dwell++
  const k=rail.findIndex(c=>c['aria-current'])
  assert(k>=0);seen.add(k)
  assert([x,y,z,...focus.toArray()].every(Number.isFinite))
 }
 assert(ticks<30000&&seen.size===rail.length)
 if(j===1)assert(Math.abs(dwell*dt-20)<.6)
 assert(worst<1.3);assert.equal(blocked,0)
 console.log(button['aria-label'],ticks*dt,'s, samples',ticks,'stops',seen.size,'dwell',dwell*dt,'max step',worst,'collision candidates',blocked)
 el('pause124').click();assert(start.distanceTo(cam.position)<.1)
 el('speed124').click();assert.equal(el('speed124').textContent,'2×')
 guide.key('escape');assert(!guide.active())
}
