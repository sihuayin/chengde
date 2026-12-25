import {readFileSync} from 'node:fs'
import {shoreSections} from '../src/buildings/yanyuBank.js'
import {terrainHeight} from '../src/core/dataset.js'
import {scenicPine} from '../src/environment/scenicPine.js'
import {lakeTrees,lakeBroadleaf} from '../src/environment/lakeTrees.js'
import {rootFlare} from '../src/environment/rootFlare.js'
import {weepingWillow} from '../src/environment/weepingWillow.js'
import {plantForm} from '../src/environment/vegetation.js'
import {westWindow,yanyuPine,yanyuWillow,yanyuCrags,yanyuCourt,yanyuPath,pathAxis,yanyuRocks} from '../src/buildings/yanyuSite.js'
import {lakeTowerBays} from '../src/buildings/gardenBridge.js'
import {yanyuTower,lakeWindowBays,gardenWindowBays,westDoor,galleryRoom} from '../src/buildings/yanyuTower.js'

let origin
const box=[],quad=[]
yanyuTower({
 height:()=>7.06,blenderModel:(...point)=>{origin=point},
 box:(...args)=>box.push(args),quad:(...args)=>quad.push(args),
 drum(){},line(){},flush(){},placeLamp(){}
})
// Sample the same triangulated height field as the renderer and walker.
// Supply corners rather than assuming that this island is a flat plane.
const grid=readFileSync(new URL('../assets/graded.bin',import.meta.url))
const height=terrainHeight(new Int16Array(grid.buffer,grid.byteOffset,grid.length/2))
const ground=(x,z)=>height(x+origin[0],z+origin[2])-origin[1]
const {start,end,half,lift}=yanyuPath
let seed=411
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const stones=[],tufts=[]
const cross=[-half,-.84,-.28,.28,.84,half]
for(let row=0;row<5;row++){
 const border=row===0||row===4
 const count=border?20:26
 const point=(x,j)=>{
  const z=pathAxis(x)+cross[j]
  return [x,ground(x,z)+lift,z]
 }
 let a=start
 for(let i=1;i<=count;i++){
  const b=i===count?end:start+(end-start)*(i+(row%2?.22:-.22)+.16*(rand()-.5))/count
  stones.push([point(a,row),point(a,row+1),point(b,row+1),point(b,row)])
  a=b
 }
}
function tuft(x,z,size){
 if(x>start-.16&&x<end+.16&&Math.abs(z-pathAxis(x))<half+.12)return
 if(Math.abs(x)<3.15&&z<pathAxis(0)||z<10.47||Math.abs(x)<7.07&&z<13.48)return
 if(yanyuRocks.some(([a,b,w,d])=>Math.hypot((a-x)/w,(b-z)/d)<.85))return
 tufts.push([x,ground(x,z),z,size])
}
for(const [x,z,w,d] of yanyuRocks){
 for(let i=0;i<16;i++){
  const t=rand()*Math.PI*2,r=.9+.85*rand()
  tuft(x+w*r*Math.sin(t),z+d*r*Math.cos(t),.23+rand()*.39)
 }
}
for(let i=0;i<85;i++){
 const x=start+(end-start)*rand(),side=rand()<.5?1:-1
 if(Math.sin(1.84*x+side)>.42)continue
 tuft(x,pathAxis(x)+side*(half+.16+.41*rand()),.12+.24*rand())
}
const chips=[]
for(const [x,z,w,d] of yanyuRocks){
 for(let i=0;i<6;i++){
  const a=rand()*2*Math.PI,r=1.04+.57*rand()
  const X=x+Math.cos(a)*w*r,Z=z+Math.sin(a)*d*r
  if(X>start-.32&&Math.abs(Z-pathAxis(X))<half+.28)continue
  const size=.07+.18*rand()
  chips.push([X,ground(X,Z),Z,size,size*(.42+.48*rand()),size*(.36+.41*rand())])
 }
}
const rocks=yanyuRocks.map(([x,z,w,d,h])=>[x,ground(x,z),z,w,d,h])
const {water}=JSON.parse(readFileSync(new URL('../assets/urban.json',import.meta.url),'utf8'))
const shore=shoreSections(water,height)
const crags=yanyuCrags.map(([x,z,...shape])=>[x,ground(x,z),z,...shape])
const grove=[yanyuPine,yanyuWillow].map(([x,z,h],i)=>{
 const a=x-origin[0],b=z-origin[2],y=ground(a,b)
 const {profile,height}=plantForm(x,y+origin[1],z,h,{},i?'willow':'pine')
 return {base:[a,y,b],height,profile,roots:rootFlare(i===1),...(i?weepingWillow():scenicPine(3))}
})
for(const [x,z,h,model,angle] of lakeTrees.slice(0,2)){
 const a=x-origin[0],b=z-origin[2]
 grove.push({base:[a,ground(a,b),b],height:h,profile:[1,1,angle,.5],roots:rootFlare(false),...lakeBroadleaf(model)})
}
const understory=[]
for(const [x,z,w,d] of [...yanyuCrags,[-1,27.5,1.2,.91]]){
 for(let j=0;j<16;j++){
  const a=rand()*Math.PI*2,r=1.02+rand()*.83
  const X=x+w*r*Math.cos(a),Z=z+d*r*Math.sin(a)
  if(yanyuCrags.some(([u,v,s,t])=>Math.hypot((u-X)/s,(v-Z)/t)<.93))continue
  understory.push([X,ground(X,Z),Z,.18+.52*rand()])
 }
}
console.log(JSON.stringify({westWindow,galleryRoom,gardenWindowBays,westDoor,crags,grove,understory,origin,shore,yanyuCourt,lakeWindowBays,bays:lakeTowerBays,box,quad,stones,rocks,tufts,chips}))
