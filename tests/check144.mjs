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
import {pilot} from '../src/explore/roam.js'
for(let k=0;k<3;k++){
 let step=pilot(k,road,index,height),pos
 for(let i=0;i<180;i++)pos=step(.05,new Set(['w']))
 console.log(k,pos.d,pos.msg)
 assert(pos.d>[32,17,11][k])
 let s=pos.d,dir=pos.X
 for(let i=0;i<14;i++)pos=step(.05,new Set(['d',' ']))
 assert(pos.d===s&&Math.abs(pos.X-dir)>1)
 for(let i=0;i<1900;i++){
  pos=step(.055,new Set(i%137<13?['w','d']:['w']))
  assert(Number.isFinite(pos.h));if(k===1){assert(index.wet(pos.x,pos.z));assert(Math.hypot(pos.x+28,pos.z+827)>10)}
 }
}
