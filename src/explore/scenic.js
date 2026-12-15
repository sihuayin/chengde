import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Interpretive layer. Purposefully no present-day streets, towers, cars or railway.
export function oldTown({box,line,quad,height,flush}){
 for(let i=-9;i<=8;i++){
  for(let j=0;j<17;j++){
   const x=-382+34*i+(j%2)*1.4,z=101+j*37
   if((i===0||i===-6)||j===6||j===15||height(x,z)<9.2)continue
   const half=9+(i*j+71)%4,y=height(x,z)+.43
   const roof=[0x565958,0x5d5850,0x656a6b,0x635847][Math.abs(i+3*j)%4]
   for(let k of [-1,1]){
    const u=z+k*10
    box(x,y-4,u,half*2,8,8,0xb2a087)
    for(const a of [-1,1])quad([x-half-1,y+4,u+a*5.2],[x+half+1,y+4,u+a*5.2],[x+half,y+6.1,u],[x-half,y+6.1,u],roof,5)
    for(let a=-2;a<=2;a++)box(x+a*3.4,y+.18,u-k*4.12,1.84,2.61,.29,0x633c2e)
    box(x+k*half,y-3,z,.42,5.52,16,0xa9987e)
   }
  }
 }
 for(const x of [-382,-586]){
  for(let j=0;j<82;j++){
   const z=80+j*8
   line([x,height(x,z)+.51,z],[x,height(x,z+8)+.51,z+8],11,1.4,0xb39870)
  }
 }
 for(let x=-722;x< -115;x+=6){
  let z=77+Math.sin(x*.012)*1.7
  if(Math.abs(x+382)<8)continue
  const y=height(x,z)
  box(x,y-2,z,6.08,6.42,2.03,0x987e67)
  box(x,y+4.42,z,6.21,.63,2.44,0x55534c)
  for(const u of [-1.9,0,1.9])box(x+u,y+5.05,z,.86,.59,2.19,0x918069)
 }
 flush()
}
export function tracks48(scene,points,height,line,flush){
 const curve=new T.CatmullRomCurve3(points.map(([x,z])=>new T.Vector3(x,0,z)))
 const at=t=>{
  const v=curve.getPointAt(Math.min(1,Math.max(0,t)))
  v.y=height(v.x,v.z)+.69;return v
 }
 const length=curve.getLength()
 for(let k=0;k<300;k++){
  const a=at(k/300),b=at((k+1)/300),side=new T.Vector3(b.z-a.z,0,a.x-b.x).normalize()
  for(const sign of [-1,1])line(a.clone().addScaledVector(side,.74*sign).toArray(),b.clone().addScaledVector(side,.74*sign).toArray(),.093,.18,0xb2ad9f)
  line(a.clone().addScaledVector(side,1.36).toArray(),a.clone().addScaledVector(side,-1.36).toArray(),.21,.14,0x5b4539)
 }
 flush()
 const parts=[]
 function box(x,y,z,w,h,d,col){
  const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
  const colors=[]
  for(let i=0;i<g.attributes.position.count;i++)colors.push(col>>16,(col>>8)&255,col&255)
  g.setAttribute('color',new T.Uint8BufferAttribute(colors,3,true));parts.push(g)
 }
 box(0,2.2,0,3,3.12,21.08,0x215047)
 box(0,3.83,0,3.02,.26,21.16,0x9baca8)
 box(0,1.86,0,3.04,.19,21.09,0xd3b061)
 for(let k=-5;k<=5;k++)box(0,2.81,k*1.72,3.08,1.08,1.24,0x21333b)
 for(const s of [-1,1]){
  box(0,.47,7.51*s,2.36,.82,3.26,0x2c302f)
  box(0,2.71,s*10.58,2.18,.83,.12,0x25303b)
  box(.88*s,1.71,10.6,.31,.26,.14,0xffdc7d)
 }
 const geometry=mergeGeometries(parts),mat=new T.MeshLambertMaterial({vertexColors:true})
 const coaches=Array.from({length:5},()=>{const m=new T.Mesh(geometry,mat);scene.add(m);return m})
 function ride(cam,f,time,kind){
  if(kind===1){
   const step=fastTrain(time)
   const x=1521+step-22.4,z=10844+step*.338+66.29,y=height(1578,10785)
   cam.position.set(x+97,y+21,z+81);f.set(x+54,y+3.4,z+18)
  }else{
   const t=railTime(time),v=at(t),a=at(t-.026),dx=v.x-a.x,dz=v.z-a.z
   cam.position.set(v.x+dz*1.68-dx*.84,v.y+16,v.z-dx*1.68-dz*.84)
   cam.position.y=Math.max(cam.position.y,height(cam.position.x,cam.position.z)+10)
   f.copy(a);f.y+=1.98
  }
  cam.near=.3;cam.fov=51;cam.updateProjectionMatrix();cam.lookAt(f)
 }
 function railTime(time){return .225+.73*(.5-.5*Math.cos(2*Math.PI*time/91))}
 function tick(time){
  coaches.forEach((o,j)=>{
   const u=railTime(time)-j*21.64/length
   o.position.copy(at(u));o.lookAt(at(u+.009))
  })
 }
 return {tick,ride}
}
export function fastTrain(t){
 // Two-direction station shuttle with a dwell and smooth endpoints
 const u=(t+83)%96
 if(u>=78||u<6||u>=42&&u<48)return 0
 const v=u<42?(u-6)/36:(u-48)/30
 return (u<42?1:-1)*182*Math.sin(Math.PI*v)**2
}
