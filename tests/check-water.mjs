import {waterNormalTile} from '../src/environment/waterNormals.js'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Plane,Vector3,Vector4} from 'three'
import {clipReflection} from '../src/core/reflections.js'
import {bankJoins,shoreCell,shoreDistanceField,shoreRange,shoreTile} from '../src/terrain/shore.js'
import {shorelineBank} from '../src/terrain/banks.js'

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
// Coping blocks can be separate, but the bank beneath them must remain sealed
// through subdivisions and around mitered corners beside the Jinshan island.
const faces=[]
shorelineBank([[25,-880],[85,-880],[85,-815],[25,-815]],true,()=>7.7,
 (x,z)=>3.12-.00265*z,(...args)=>faces.push(args),()=>false)
assert(faces.every(args=>args.flat(Infinity).every(Number.isFinite)))
assert.equal(faces.length%13,0)
for(let i=0;i<faces.length;i+=13){
 const next=(i+13)%faces.length
 for(let side=0;side<4;side++){
  const near=(a,b)=>a.every((v,k)=>Math.abs(v-b[k])<1e-8)
  assert(near(faces[i+side][1],faces[next+side][0]),'Bank subdivisions and joins must meet')
  assert(near(faces[i+side][2],faces[next+side][3]),'Both sides of each bank strip must meet')
 }
}
const lakeFaces=[]
shorelineBank([[-180,-840],[-110,-840],[-110,-760],[-180,-760]],true,()=>7.7,
 (x,z)=>3.12-.00265*z,(...args)=>lakeFaces.push(args),()=>false)
assert.equal(lakeFaces.length%4,0)
for(let i=0;i<lakeFaces.length;i+=4)for(let side=0;side<4;side++){
 const next=(i+4)%lakeFaces.length
 assert(lakeFaces[i+side][1].every((v,k)=>Math.abs(v-lakeFaces[next+side][0][k])<1e-8))
 assert(lakeFaces[i+side][2].every((v,k)=>Math.abs(v-lakeFaces[next+side][3][k])<1e-8))
}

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

const size=128,tile=waterNormalTile(size)
assert.equal(tile.length,size*size*4)
assert.deepEqual(tile,waterNormalTile(size))
const sample=(x,y,k)=>tile[((y%size)*size+x%size)*4+k]
for(const k of [0,1,2,3]){
 let total=0,wrap=0,regular=0
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const value=sample(x,y,k)
  total+=value
  regular+=Math.abs(value-sample(x+1,y,k))+Math.abs(value-sample(x,y+1,k))
  if(x===size-1)wrap+=Math.abs(value-sample(0,y,k))
  if(y===size-1)wrap+=Math.abs(value-sample(x,0,k))
 }
 assert(Math.abs(total/(size*size)-127.5)<1)
 assert(regular/(2*size*size)<9)
 assert(wrap/(2*size)<10)
}
console.log('Shore seams, planar reflection clipping and periodic water normals verified')
