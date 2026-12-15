import * as T from 'three'
import {transit20} from './mainTraffic.js'
import {center} from '../buildings/street.js'
export function life(scene,road,height,carGeo,carMat){
 const bus=new T.Group(),parts=[]
 function body(x,y,z,w,h,l,c){
  const mat=new T.MeshBasicMaterial({color:new T.Color(c).convertLinearToSRGB()});parts.push([mat,mat.color.clone()])
  const part=new T.Mesh(new T.BoxGeometry(w,h,l),mat);part.position.set(x,y,z);bus.add(part)
 }
 body(0,1.54,0,2.45,2.44,10.88,0xdfe1cd)
 body(0,1.83,0,2.5,1.56,10.99,0x16353d)
 body(0,.86,0,2.5,.44,10.95,0x098779)
 body(0,2.84,0,2.54,.29,11.04,0xf7f2df)
 body(0,3.03,-1.3,1.65,.37,3.64,0x999e94)
 for(let j=-4;j<=4;j++)for(let s of [-1,1]){
  body(.69*s,1.41,1.02*j,.44,.58,.19,0x45606a)
  body(.92*s,2.634,1.03*j,.51,.064,.87,0xffe5b8)
 }
 body(0,.46,0,2.54,.19,11.04,0x3f5656)
 body(0,2.48,-5.53,1.93,.32,.05,0x161e22)
 const board=document.createElement('canvas');board.width=512;board.height=94
 const c=board.getContext('2d');c.fillStyle='#152126';c.fillRect(0,0,512,94)
 c.fillStyle='#ffbd57';c.font='bold 68px sans-serif';c.fillText('游 1  避暑山庄',26,72)
 const badge=new T.Mesh(new T.PlaneGeometry(1.9,.31),new T.MeshBasicMaterial({map:new T.CanvasTexture(board)}))
 badge.rotation.y=Math.PI;badge.position.set(0,2.48,-5.565);bus.add(badge)
 for(let s of [-1,1]){
  for(let i=-3;i<=3;i++){
   body(s*1.26,1.87,i*1.46,.06,1.55,.103,0x242f32)
   body(s*1.26,2.26,i*1.46,.019,.055,1.45,0x384d51)
  }
  body(1.266,1.34,s>0?1.52:-4.24,.08,2.25,1.28,0x18363a)
  body(s*1.36,2.13,-5.22,.24,.49,.29,0x244448)
  body(s*.89,.77,-5.53,.47,.24,.09,0xffecbe)
  body(s*1.04,1,5.52,.22,.66,.068,0xcb311e)
  for(let z of [-3.27,3.22])for(let r of [.529,.32,.225]){
   const w=new T.Mesh(new T.CylinderGeometry(r,r,.232+(1-r)*.078,18),new T.MeshBasicMaterial({color:r===.32?0x747877:0x060909}))
   w.rotation.z=Math.PI/2;w.position.set(1.15*s,.523,z);bus.add(w)
  }
 }
 bus.rotation.y=-.0123;scene.add(bus)
 const doors=[]
 for(const x of [-4.24,1.52])for(const side of [-1,1]){
  const p=new T.Group()
  for(const [y,h,w,c] of [[1.37,2.19,.615,0x294143],[1.65,1.31,.47,0x57838f],[.53,.12,.602,0xe6b551]]){
   const o=new T.Mesh(new T.BoxGeometry(.075,h,w),new T.MeshBasicMaterial({color:new T.Color(c).convertLinearToSRGB()}))
   o.position.set(y===1.65?.055:.015,y,0);p.add(o)
  }
  p.userData.slide=[x,side];bus.add(p);doors.push([p,x,side])
 }
 const N=23,geo=new T.BufferGeometry(),pos=new Float32Array(18*4*N)
 geo.setAttribute('position',new T.BufferAttribute(pos,3))
 const birds=new T.Mesh(geo,new T.MeshBasicMaterial({color:0x1e282d,side:T.DoubleSide}))
 birds.frustumCulled=false;scene.add(birds)
 const traffic=transit20({scene,road,height,carGeo,carMat,bus})
 return function(t,light,cam,drive,car){
  traffic(t,light,cam,drive,car)
  let phase=(t+7)%44
  // Smooth braking into the northbound curbside stop and ease out.
  let z=phase<6?698-9*phase:phase<8?644-9*(phase-6)+2.25*(phase-6)**2:phase<18?635:phase<20?635-2.25*(phase-18)**2:626-9*(phase-20)
  bus.visible=!car.userData.streetShot&&z>486&&(!drive||Math.abs(cam.position.z-z)>12&&(!car.visible||Math.abs(car.position.z-z)>8))&&cam.position.distanceToSquared(new T.Vector3(-770,14,590))<700**2
  bus.position.set(center(z)+5.74,14.91,z)
  const door=Math.min(1,Math.max(0,Math.min(phase-8,18-phase)*1.62))
  for(const [panel,x,s] of doors)panel.position.set(1.314+door*.132,0,x+s*(.317+.585*door))
  for(let [m,color] of parts)m.color.copy(color).multiplyScalar(.88-.28*light)
  let j=0
  for(let i=0;i<N;i++){
   let a=t*(.105+.012*Math.sin(i*7))+i*.09
   let x=395+Math.cos(a)*149+Math.sin(i)*17,y=66+Math.sin(i*.98)*8+Math.sin(a*1.8)*5,z=-695+Math.sin(a)*182+Math.cos(i*6)*12
   const pt=(r,h,k)=>[x+Math.cos(a)*r-Math.sin(a)*k,y+h,z+Math.sin(a)*r+Math.cos(a)*k]
   const flap=Math.sin(t*6.2+i*2.3)*.45
   for(let sign of [-1,1]){
    const wing=pt(sign*.53,flap*.45,.05),tip=pt(sign*1.18,flap,-.2)
    pos.set([...pt(0,0,.19),...wing,...pt(0,0,-.46),...wing,...tip,...pt(0,0,-.22)],j)
    j+=18
   }
  }
  geo.attributes.position.needsUpdate=true
  birds.visible=light<1.32&&cam.position.distanceToSquared(new T.Vector3(394,71,-690))<1550**2
 }
}
