import {composeCity,terrainHeight} from '../src/core/dataset.js'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {alignment} from '../src/traffic/avenue.js'
import {worldIndex} from '../src/explore/network.js'
import {motor} from '../src/explore/explore.js'
const read=k=>JSON.parse(readFileSync(k+'.json','utf8')),d=composeCity(read)
import {pattern136} from '../src/buildings/built.js'
import {studies} from '../src/buildings/architecture.js'
const set=new Set()
for(const [i,[f,k,[r]]] of d.buildings.entries()){
 if(f<3||k===2||d.districts.use[i]>1||d.boulevard.hide.includes(i))continue
 if(r.some(([x,z],j)=>{const [u,v]=r[(j+1)%r.length],L=Math.hypot(x-u,z-v);return L>18&&L<180}))set.add(pattern136(i,f))
}
console.log('Residential schemes',set.size,'/128. Landmark details',studies.length)
assert.equal(set.size,128);assert.equal(studies.length,12)
