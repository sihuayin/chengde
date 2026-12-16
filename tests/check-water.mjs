import assert from 'node:assert/strict'
import {PerspectiveCamera,Plane,Vector3,Vector4} from 'three'
import {clipReflection} from '../src/core/reflections.js'
import {bankJoins,shoreCell,shoreDistanceField,shoreRange,shoreTile} from '../src/terrain/shore.js'

const square=[[5,0],[135,0],[135,96],[5,96],[5,0]]
const corners=bankJoins(square,false)
assert.equal(corners.length,4)
assert.deepEqual([corners.at(-1).dx,corners.at(-1).dz],[-1,-1])
const hole=bankJoins(square,true)
assert.deepEqual([hole.at(-1).dx,hole.at(-1).dz],[1,1])
assert(bankJoins([...square].reverse(),false).some(({x,z,dx,dz})=>x===5&&z===0&&dx===-1&&dz===-1))

const field=shoreDistanceField([[square]])
function read(x,z,tileX=Math.floor(x/shoreCell)){
 const tileZ=Math.floor(z/shoreCell)
 const i=4*((tileZ-field.minV)*field.width+tileX-field.minU)
 assert.equal(field.index[i+2],255)
 const u=x-tileX*shoreCell+.5,v=z-tileZ*shoreCell+.5
 const col=Math.floor(u),row=Math.floor(v),a=u-col,b=v-row
 const offset=(field.index[i+1]*shoreTile+row)*field.stride+field.index[i]*shoreTile+col
 const data=field.distance
 return shoreRange/255*((data[offset]*(1-a)+data[offset+1]*a)*(1-b)+
  (data[offset+field.stride]*(1-a)+data[offset+field.stride+1]*a)*b)
}
assert(Math.abs(read(63.65,5.4)-5.4)<.09)
assert(Math.abs(read(64,10,0)-read(64,10,1))<1e-7)
assert(Math.abs(read(12,33)-7)<.09)
assert.equal(read(38,31),shoreRange)
assert.equal(shoreDistanceField([],32),null)

const camera=new PerspectiveCamera(42,16/9,.2,2000)
camera.position.set(0,-3,0)
camera.lookAt(0,0,-16)
camera.updateMatrixWorld()
const plane=new Plane(new Vector3(0,1,0),0).applyMatrix4(camera.matrixWorldInverse)
const before=camera.projectionMatrix.clone()
clipReflection(camera,plane)
const projected=(y,matrix)=>new Vector4(0,y,-20,1).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(matrix)
const at=projected(0,camera.projectionMatrix)
const original=projected(0,before)
assert(Math.abs(at.z+at.w)<1e-6)
assert.equal(at.x,original.x)
assert.equal(at.y,original.y)
const above=projected(1,camera.projectionMatrix),below=projected(-1,camera.projectionMatrix)
assert(above.z> -above.w)
assert(below.z< -below.w)
console.log('Shore joins, distance-field tile seams and planar reflection clipping verified')
