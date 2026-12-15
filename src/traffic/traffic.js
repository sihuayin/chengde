import {streetClock} from './streetClock.js'
import * as T from 'three'
import {center} from '../buildings/sidewalk.js'
// Autonomous vehicles plan routes on the same graph as the map. Speeds in m/s.
export function flow(scene,index,road,geo,material){
 const car=new T.Object3D()
 const batch=(geo,mat,n)=>{
  const m=new T.InstancedMesh(geo,mat,n);m.frustumCulled=false;scene.add(m)
  m.setColorAt(0,new T.Color(1,1,1));m.count=0;return m
 }
 const [traffic,taxi]=[geo.Saloon,geo.Taxi].map(g=>batch(g.clone().rotateY(Math.PI).translate(0,-.88,0),material,24))
 const lamps=batch(new T.BoxGeometry(.26,.084,.047),new T.MeshBasicMaterial(),48)
 const colors=[0x476787,0x914134,0xe6e2d1,0x415054,0x827871]
 const shadow=new T.InstancedMesh(new T.PlaneGeometry(2.74,5.51).rotateX(-Math.PI/2),
  new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;void main(){gl_FragColor=vec4(.05,.06,.09,.49*(1.-smoothstep(.42,1.,length((v-.5)*2.))));}`}),24)
 shadow.frustumCulled=false;scene.add(shadow)
 const targets=[[973,13],[926,145],[977,94],[-1,13120],[-1,13530],[-1,13750],[344,315],[345,95],[-1,12350],[-1,13930]]
 const axes=targets.map(x=>index.at(...x))
 const agents=Array.from({length:23},(_,i)=>({start:i%axes.length,k:i,s:0,v:0}))
 function reroute(a,first){
  const next=(a.start+1+(a.k*5+Math.floor(a.k/3))%8)%axes.length
  const route=index.graph.path(axes[a.start],axes[next])
  a.start=next;a.k++;a.line=route?.line||[];a.l=route?.length||0;a.j=0;a.s=first?(a.k*.173%1)*a.l:0
 }
 let initialized=false
 index.actors=agents
 let last=0
 return (time,cam,player)=>{
  if(!initialized){
   if(Math.abs(cam.position.x+765)>2800||Math.abs(cam.position.z-620)>3000||cam.position.y>650)return
   agents.forEach(a=>reroute(a,true));initialized=true
  }
  const dt=Math.max(0,Math.min(.12,time-last));last=time
  const clock=streetClock(time)
  let n=0,cabs=0,ind=0
  for(const [id,a] of agents.entries()){
   if(a.s>=a.l)reroute(a,false)
   if(a.line.length<2)continue
   while(a.j<a.line.length-2&&a.line[a.j+1].s<=a.s)a.j++
   const v=a.line[a.j],b=a.line[a.j+1],l=b.s-v.s||.01,t=(a.s-v.s)/l
   const dx=(b.x-v.x)/l,dz=(b.z-v.z)/l,w=Math.min(2.02,v.w*.22)+(a.lane||0)
   const x=v.x+t*(b.x-v.x)-dz*w,z=v.z+t*(b.z-v.z)+dx*w,y=v.y+(b.y-v.y)*t
   const aim=Math.atan2(dx,dz)
   if(a.h==null||a.j===0)a.h=aim
   a.h+=Math.atan2(Math.sin(aim-a.h),Math.cos(aim-a.h))*Math.min(1,dt*9)
   let space=60,leader=0
   function check(p){
    const u=p.x-x,q=p.z-z,r=u*dx+q*dz
    if(r>.13&&Math.abs(u*dz-q*dx)<1.76&&Math.abs(y-p.y)<2.8&&r<space){space=r;leader=p.speed||0}
   }
   if(player.userData.active)check(player.position)
   for(const o of agents)if(a!==o&&o.pos)check(o.pos)
   // Slow before a bend. Give way to vehicles already entering a crossing.
   let ahead=a.j+1
   const wet=index.wetness||0
   while(ahead<a.line.length-1&&a.line[ahead].s<a.s+5+a.v*(1.1+.5*wet))ahead++
   const target=a.line[ahead]
   const bend=Math.abs(Math.sin(Math.atan2(target.x-x,target.z-z)-aim))
   for(let h=0;h<id;h++){
    const o=agents[h]
    if(!o.pos||Math.abs(o.pos.y-y)>2.4||Math.abs(Math.cos(o.h-aim))>.63)continue
    const px=o.pos.x+Math.sin(o.h)*o.v*.75-x,pz=o.pos.z+Math.cos(o.h)*o.v*.75-z
    const gap=px*dx+pz*dz
    if(gap>1&&gap<14&&Math.abs(px*dz-pz*dx)<2.55)space=Math.min(space,gap+1.15)
   }
   const phase=clock.cycle,local=Math.abs(x+772)<22&&Math.abs(z-584)<42
   if(local&&Math.abs(dx)>.74&&phase>=9.7){
    const gap=(-772-x)*dx
    if(gap>8.2)space=Math.min(space,gap-3.4)
   }
   if(clock.stop&&Math.abs(x+772)<7.6&&Math.abs(z-584)<47){
    const ahead=(584-z)*dz
    if(ahead>6)space=Math.min(space,ahead-1)
   }
   // The stopped bus occupies the right lane. Queue behind it until it departs.
   if(clock.occupied&&x>-769&&x< -764&&z>640.7&&z<693&&dz<0)space=Math.min(space,z-640.2)
   // Pass only when a second lane fits and both front and rear gaps are clear.
   const roomy=v.w>=13.9&&bend<.105&&!local&&Math.abs(z-584)>66
   const clear=lane=>agents.every(o=>{
    if(o===a||!o.pos||Math.abs(o.pos.y-y)>2.5)return true
    const u=o.pos.x-x,q=o.pos.z-z,r=u*dx+q*dz
    return r>22||r< -13||Math.abs(-u*dz+q*dx+(a.lane||0)-lane)>2.25
   })
   if(roomy&&space<21&&space>7&&leader<6.4&&clear(3.12)&&time>(a.cool||0)){a.pass=time+5.3;a.cool=time+9}
   let lane=roomy&&(time<a.pass||(a.lane>1.8&&!clear(0)))?3.12:0
   a.lane=(a.lane||0)+Math.max(-dt*1.36,Math.min(dt*1.36,lane-(a.lane||0)))
   const gap=5.86+(1.13+.55*wet)*a.v+Math.max(0,a.v*(a.v-leader)/6.2)
   const safe=space<gap?Math.max(0,leader+(space-gap)*.59):leader+(space-gap)*.79
   const desired=Math.min((10.6-6.4*bend)*(1-.08*Math.min(1,index.fog||0))*(1-.21*wet),v.w<=7?6.7:10.3,safe,Math.max(0,(space-5.68)*.93))
   const braking=desired<a.v-.18||desired<.33
   const accel=Math.max(-7.1,Math.min(2.1,(desired-a.v)*1.98))
   a.acc=(a.acc||0)+(accel-(a.acc||0))*Math.min(1,dt*6.9)
   a.v=Math.max(0,a.v+dt*a.acc)
   if(space<5.46)a.v=0
   a.s+=Math.max(0,Math.min(a.v*dt,space-5.3))
   a.pos={x,y,z,speed:a.v}
   if(cam.position.distanceToSquared(a.pos)>1200**2||cam.position.distanceToSquared(a.pos)<58||player.userData.active&&player.position.distanceToSquared(a.pos)<29)continue
   car.position.set(x,y+.047,z);car.rotation.y=a.h;car.updateMatrix();shadow.setMatrixAt(n,car.matrix)
   car.position.set(x,y+.88,z);car.rotation.y=a.h;car.rotation.z=Math.sin(aim-a.h)*.041;car.updateMatrix()
   const cab=id%4===0,mesh=cab?taxi:traffic,slot=cab?cabs++:n-cabs
   mesh.setMatrixAt(slot,car.matrix);mesh.setColorAt(slot,new T.Color(cab?0xeac255:colors[a.k%5]).convertLinearToSRGB())
   if(braking||bend>.28&&time%1<.53)for(let side of [-1,1]){
    const turn=bend>.28&&time%1<.53&&side===Math.sign((target.x-x)*dz-(target.z-z)*dx)
    if(!turn&&!braking)continue
    car.position.set(x-2.27*dx+side*.672*dz,y+.846,z-2.27*dz-side*.672*dx);car.updateMatrix()
    lamps.setMatrixAt(ind,car.matrix);lamps.setColorAt(ind++,new T.Color(turn?0xffaa13:0xff2511))
   }
   car.rotation.z=0;n++
  }
  lamps.count=ind;lamps.instanceMatrix.needsUpdate=lamps.instanceColor.needsUpdate=true
  taxi.instanceColor.needsUpdate=true
  shadow.count=n;shadow.instanceMatrix.needsUpdate=true
  taxi.count=cabs;taxi.instanceMatrix.needsUpdate=true
  traffic.count=n-cabs;traffic.instanceMatrix.needsUpdate=true
  if(traffic.instanceColor)traffic.instanceColor.needsUpdate=true
 }
}
export function cycles(scene){
 const riders=[]
 const mat=c=>new T.MeshLambertMaterial({color:new T.Color(c).convertLinearToSRGB()})
 for(let i=0;i<4;i++){
  const group=new T.Group(),pedals=[]
  const add=(geo,c,x,y,z)=>{const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);group.add(m);return m}
  for(let k of [-1,1]){
   add(new T.TorusGeometry(.338,.034,5,25).rotateY(Math.PI/2),0x252930,0,.36,k*.57)
   add(new T.BoxGeometry(.056,.74,.054).rotateX(-k*.76),0xa7422d,0,.61,k*.33)
   const thigh=add(new T.CylinderGeometry(.084,.069,.424,7).translate(0,-.212,0),0x30465a,k*.118,1.008,-.11)
   const calf=add(new T.CylinderGeometry(.068,.051,.416,7).translate(0,-.208,0),0x344356,k*.118,0,0)
   const pedal=add(new T.BoxGeometry(.155,.082,.266),0x251921,k*.118,0,0)
   pedals.push({thigh,calf,pedal})
   add(new T.CylinderGeometry(.053,.042,.56,7).rotateX(-.93),0x937456,k*.16,1.221,.31)
  }
  add(new T.BoxGeometry(.056,.07,1.08),0xdd9c4d,0,.72,0)
  add(new T.BoxGeometry(.49,.047,.05),0x293333,0,1.08,.56)
  add(new T.CylinderGeometry(.19,.15,.54,8).rotateX(.4),[0xba5232,0x306787,0x477667,0xeeb858][i],0,1.256,.02)
  add(new T.SphereGeometry(.147,8,6),0xc6835e,0,1.634,.178)
  add(new T.SphereGeometry(.18,8,6),0xe2c890,0,1.725,.176).scale.y=.62
  if(i>=2){
   if(i===2){
    add(new T.BoxGeometry(.51,.41,.48),0xf6af25,0,1.12,-.66)
    add(new T.BoxGeometry(.53,.074,.49),0x333431,0,1.27,-.66)
   }
   const tint=i===2?0x326573:0xf2e6cb
   add(new T.BoxGeometry(.38,.31,.89),tint,0,.43,-.11)
   add(new T.BoxGeometry(.39,.21,.69),0x1b282c,0,.84,-.21)
   add(new T.BoxGeometry(.38,.61,.18).rotateX(.16),tint,0,.71,.52)
   add(new T.BoxGeometry(.29,.13,.086),0xffdeb2,0,.97,.676)
   add(new T.BoxGeometry(.43,.32,.366),tint,0,1.02,-.62)
  }
  scene.add(group);riders.push({group,pedals})
 }
 return (time,cam)=>{
  riders.forEach(({group,pedals},i)=>{
   const s=i%2?1:-1,z=498+(time*(3.34+.14*i+(i>=2?1.73:0))+i*48)%192
   const actualZ=s>0?1188-z:z
   group.position.set(center(actualZ)+s*6.67,14.96,actualZ)
   group.rotation.y=s>0?Math.PI:0
   group.visible=cam.position.distanceToSquared(group.position)<390**2
   pedals.forEach(({thigh,calf,pedal},j)=>{
    const u=i>=2?.46:time*5+Math.PI*j,dy=.586+.156*Math.cos(u),dz=.17+.156*Math.sin(u)
    const a=Math.atan2(dz,dy),b=Math.acos(Math.min(1,Math.hypot(dy,dz)/.84))
    thigh.rotation.x=-a-b;calf.rotation.x=-a+b
    calf.position.set(thigh.position.x,1.008-.42*Math.cos(a+b),-.11+.42*Math.sin(a+b))
    pedal.position.set(thigh.position.x,1.008-dy,-.06+dz)
   })
  })
 }
}
