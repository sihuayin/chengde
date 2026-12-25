import assert from 'node:assert/strict'
import {Mesh,Vector3} from 'three'
import {nanmuHall} from '../src/buildings/nanmuHall.js'
import {placeNanmuModel} from '../src/buildings/nanmuModel.js'
import {carving,chamberWood,historicTile,lacquerRelief,nanmuPhoto} from '../src/core/surfaceKinds.js'
import regions from '../src/buildings/nanmuPhotoRegions.json' with {type:'json'}

function capture(blenderModel){
 const boxes=[],quads=[]
 const skip=()=>{}
 nanmuHall({height:()=>16,blenderModel,box:(...args)=>boxes.push(args),quad:(...args)=>quads.push(args),line:skip,drum:skip,flush:skip})
 return {boxes,quads}
}
const original=capture()
let hall,selectDetail
const revised=capture((x,y,z)=>{
 assert.equal(hall,undefined)
 assert.deepEqual([x,y,z],[-362,16.76,-54])
 selectDetail=placeNanmuModel((g,m)=>(hall=new Mesh(g,m)),undefined,x,y,z)
})
const plaques=revised.quads.filter(q=>q[5]===nanmuPhoto)
assert.equal(plaques.length,1)
const [u,v,w,h]=regions.inscription
assert.deepEqual(plaques[0].slice(6),[w,h,u,v])
assert.deepEqual(revised.quads.filter(q=>q[5]===lacquerRelief),original.quads.filter(q=>q[5]===lacquerRelief))
assert.equal(original.quads.filter(q=>q[5]===carving).length,revised.quads.filter(q=>q[5]===carving).length+1)
assert(!revised.quads.some(q=>q[5]===historicTile))
assert(!revised.boxes.some(([x,y,z,w,h,d])=>Math.abs(x+362)<w/2&&y<20&&y+h>17.2&&z+d/2>=-48&&z-d/2<=-45))

const g=hall.geometry,p=g.attributes.position,t=g.attributes.features
assert(p.array.every(Number.isFinite))
assert(g.index.array.every(i=>i<p.count))
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(min.x>-20.3&&max.x>20&&max.x<20.3)
assert(min.y>=-.02&&max.y>9.25&&max.y<9.65)
assert(min.z>-11.35&&max.z>11&&max.z<11.35)
let texels=0
for(let i=0;i<p.count;i++){
 if(g.attributes.paint.array[i*4+3]!==nanmuPhoto)continue
 const s=t.getX(i),v=t.getY(i)
 assert(s>0&&s<1&&v>0&&v<1)
 texels++
}
assert(texels>6000,'Photographed beam faces and inset ceiling boards must be present')
assert(g.attributes.paint.array.some((v,i)=>i%4===3&&v===chamberWood))
const coarse={...g.drawRange}
assert(coarse.start>0&&coarse.start+coarse.count===g.index.count)
assert(selectDetail(new Vector3(-362,18.5,-47.5),1))
assert(g.drawRange.start===0&&g.drawRange.count>coarse.count)
assert(selectDetail(new Vector3(-450,77,33),1))
assert.deepEqual(g.drawRange,coarse)
console.log('Blender hall roof and ceiling, photo UVs, original carved screen and doorway checked')
