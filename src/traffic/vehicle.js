import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
export async function loadFleet(bytes){
 const {scene}=await new GLTFLoader().parseAsync(bytes,'')
 const fleet={}
 for(const mesh of scene.children){
  const g=mesh.geometry;g.setAttribute('section',g.getAttribute('_section'));g.deleteAttribute('_section')
  fleet[mesh.name]=g
 }
 return fleet
}
export function playerVehicle(scene,fleet){
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0x514337,side:T.DoubleSide})
 const body=new T.Mesh(fleet.Touring,material),car=new T.Group(),wheels=[]
 car.add(body)
 for(let k of [-1,1])for(let j of [-1,1]){
  const p=new T.Object3D(),m=new T.Mesh(fleet.Wheel,material)
  p.position.set(k*.873,.35,j*1.424);m.position.y=-.35;p.add(m);car.add(p);wheels.push(p)
 }
 function roll(d,angle){
  for(let p of wheels){p.rotation.order='YXZ';p.rotation.x=-d/.345;p.rotation.y=p.position.z<0?-angle*.32:0}
 }
 const cv=document.createElement('canvas');cv.width=cv.height=64
 const ctx=cv.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
 g.addColorStop(0,'#000b');g.addColorStop(.67,'#0007');g.addColorStop(1,'#0000')
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
 const shadow=new T.Mesh(new T.PlaneGeometry(3.86,6.5).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false}))
 shadow.position.y=.068;car.add(shadow);car.visible=false;scene.add(car)
 const lamps=[]
 for(const sign of [-1,1]){
  for(const k of [0,1]){
   const m=new T.Mesh(new T.BoxGeometry(k?.16:.364,.122,.045),new T.MeshBasicMaterial({color:k?0xffac16:0xff2521}))
   m.position.set(sign*(k?.82:.612),.844,2.256);m.visible=false;body.add(m);lamps.push([m,k,sign])
  }
 }
 function dynamics(p,dt,keys){
  const side=Number(keys.has('d'))-Number(keys.has('a')),now=performance.now()*.001
  p.steer=(p.steer||0)+(side-(p.steer||0))*Math.min(1,dt*10)
  if(side){p.signal=side;p.until=now+.51}
  const braking=p.acceleration< -1.4||keys.has(' ')||keys.has('s')&&p.speed>=0||!p.guided&&Math.abs(p.speed)>1&&!keys.has('w')&&!keys.has('s')
  car.userData.active=p.drive
  for(const [m,k,sign] of lamps)m.visible=k?p.until>now&&p.signal===sign&&now%1<.57:braking
  roll(p.odometer,p.steer)
  const target=(p.heave||0)+Math.sin(p.odometer*1.8)*.014*Math.min(1,Math.abs(p.speed)/6)
  p.springV=((p.springV||0)+((target-body.position.y)*136)*dt)*Math.exp(-12*dt)
  body.position.y+=p.springV*dt
  body.rotation.z=(p.bank||0)-p.steer*.032*Math.min(1,Math.abs(p.speed)/7)
  body.rotation.x+=((p.acceleration||0)*.0032-body.rotation.x)*(1-Math.exp(-7*dt))
 }
 return {car,roll,dynamics,setLight:light=>material.color.setScalar(.88-light*.159)}
}
