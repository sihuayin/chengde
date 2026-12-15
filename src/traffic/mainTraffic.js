import {fastTrain} from '../explore/scenic.js'
import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// V19. A six-car EMU on the southern station alignment, local tourist buses and trunk traffic.
export function transit20({scene,road,height,bus,carGeo,carMat}){
 const fwd=new T.Object3D(),train=new T.Group(),buses=[]
 const level=height(1578,10785)+.75
 const build=(first,last)=>{
  let parts=[]
  function part(x,y,z,w,h,d,c,yaw=0){
   const g=new T.BoxGeometry(w,h,d).rotateZ(yaw).translate(x,y,z)
   const attrs=[]
   for(let i=0;i<g.attributes.position.count;i++)attrs.push((c>>16)/255,((c>>8)&255)/255,(c&255)/255)
   g.setAttribute('color',new T.Float32BufferAttribute(attrs,3));parts.push(g)
  }
  part(0,2.12,0,23.9,2.94,3.08,0xe6ebe8)
  part(0,3.66,0,23.6,.25,2.75,0xb2b6b5)
  part(0,.73,0,22.7,.66,2.89,0x454849)
  part(0,2.83,0,23.9,.98,3.14,0x1e3945)
  part(0,1.44,0,23.9,.28,3.17,0x2668a3)
  for(let i=-6;i<=6;i++)part(i*1.58,2.83,0,.26,.99,3.15,0xb7c5c6)
  for(let s of [-1,1]){
   part(10.82*s,2.06,0,1.38,2.71,3.19,0xc8d2d3)
   part(10.82*s,2.61,0,.79,1,3.21,0x14333b)
   part(8.3*s,.41,0,3.21,.64,2.27,0x323438)
   if((s<0&&last)||(s>0&&first)){
    part(s*13.31,1.49,0,3.2,1.61,3,0xe9eee5)
    part(s*13.02,2.69,0,3.73,.52,2.82,0x273e49,-s*.6)
    part(s*15,1.11,0,1.5,.66,2.68,0xdee5df)
    for(let q of [-1,1])part(s*14.9,1.68,q*.81,.42,.32,.43,0xffecbc)
   }else part(s*12.1,2.09,0,.64,2.57,2.61,0x494b4b)
  }
  return mergeGeometries(parts)
 }
 const trainMat=new T.MeshBasicMaterial({vertexColors:true})
 for(let i=0;i<6;i++){
  const o=new T.Mesh(build(i===0,i===5),trainMat);o.position.x=60.93-i*24.38;train.add(o)
 }
 train.rotation.y=-Math.atan(.338);scene.add(train)
 const schedule=[]
 let time=0,ground=0
 for(const [name,dist] of road.stops.slice(1)){
  const end=dist-60,len=end-ground
  const ramp=3.7,duration=len/12.5+ramp
  schedule.push({time,dist:ground,end,len,ramp,duration})
  time+=duration+7;ground=end
 }
 function where(t){
  const seg=schedule.find(a=>a.time+a.duration+7>t)||schedule.at(-1)
  const {time,dist,end,len,ramp,duration}=seg,u=t-time,v=duration-u
  return u>duration?end:dist+12.5*(u<ramp?u*u/(2*ramp):v<ramp?duration-ramp-v*v/(2*ramp):u-.5*ramp)
 }
 for(let i=0;i<11;i++){
  const newBus=bus.clone()
  scene.add(newBus);buses.push(newBus)
 }
 const count=Math.floor(road.length/68)
 const stream=new T.InstancedMesh(carGeo,carMat,count)
 stream.frustumCulled=false;scene.add(stream)
 for(let i=0;i<count;i++)stream.setColorAt(i,new T.Color([0xd8dce8,0x2f3c46,0xd5c9ac,0x98aea9,0x4a6f8a,0x9a4835,0xf1efee][i%7]).convertLinearToSRGB())
 function place(obj,s,offset,dir,up){
  const t=road.loc(s,offset,up),a=road.loc(s-2),b=road.loc(s+2)
  obj.position.set(t.x,t.y,t.z)
  obj.rotation.order='YXZ';obj.rotation.set(-dir*Math.atan2(b.y-a.y,4),Math.atan2(t.nz*dir,-t.nx*dir),0)
 }
 return function(t,light,cam,driving,car){
  const step=fastTrain(t)
  train.position.set(1521+step-.32*70,level,10844+step*.338+70*.947)
  trainMat.color.setScalar(.98-light*.26)
  train.visible=cam.position.distanceToSquared(train.position)<3000**2
  buses.forEach((o,i)=>{
   const u=(t+time*i/buses.length+9)%time,s=where(u)
   const seg=schedule.find(v=>v.time+v.duration+7>u)||schedule.at(-1)
   const still=u-seg.time-seg.duration,f=Math.min(1,Math.max(0,Math.min(still,7-still)*1.6))
   for(const m of o.children)if(m.userData.slide){
    const [x,d]=m.userData.slide
    m.position.set(1.314+f*.13,0,x+d*(.317+.585*f))
   }
   place(o,s,5.62,-1,0)
   o.visible=cam.position.distanceToSquared(o.position)<1100**2&&Math.abs(s-road.stops[5][1])>242&&(!driving||cam.position.distanceToSquared(o.position)>105&&(!car.visible||car.position.distanceToSquared(o.position)>61))
  })
  let k=0
  for(let i=0;i<count;i++){
   const dir=i%2?1:-1,s=(road.length+(i+.23)*road.length/count+(dir*t*(dir<0?10.6:12.6))%road.length)%road.length
   if(Math.abs(s-road.stops[5][1]-88)<133)continue
   place(fwd,s,dir*(i%4<2?1.77:5.16),dir,.89)
   const d=cam.position.distanceToSquared(fwd.position)
   if(d>3000**2||d<(driving?79:4)||driving&&car.visible&&car.position.distanceToSquared(fwd.position)<30)continue
   fwd.updateMatrix();stream.setMatrixAt(k++,fwd.matrix)
  }
  stream.count=k;stream.instanceMatrix.needsUpdate=true
 }
}
