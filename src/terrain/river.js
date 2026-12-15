import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// Decorative boating routes confined to individual reaches, with time-varying bow and wake.
export function riverfront({scene,box,line,quad,placeLamp,water,d,flush}){
 const flotilla=[],level=z=>3.12-.00265*z
 const hull=(tint)=>{
  const pieces=[]
  function part(geo,c,x,y,z,turn=0){
   const g=geo.index?geo.toNonIndexed():geo
   g.deleteAttribute('uv');g.rotateZ(turn).translate(x,y,z)
   const col=[]
   for(let i=0;i<g.attributes.position.count;i++)col.push(c>>16,(c>>8)&255,c&255)
   g.setAttribute('color',new T.Uint8BufferAttribute(col,3,true));pieces.push(g)
  }
  const beam=(x,y,z,w,h,l,c,r)=>part(new T.BoxGeometry(w,h,l),c,x,y,z,r)
  const stack=[]
  for(let i=0;i<=18;i++){
   const v=i/9-1,b=1.38*(1-.91*v**4)
   stack.push([[-b,.72+.61*v**6,v*6],[-b*.73,-.29,v*6],[b*.73,-.29,v*6],[b,.72+.61*v**6,v*6]])
  }
  let verts=[]
  for(let i=1;i<stack.length;i++)for(let j=0;j<4;j++){
   const a=stack[i-1],b=stack[i],k=(j+1)%4
   verts.push(...a[j],...a[k],...b[k],...a[j],...b[j],...b[k])
  }
  const shell=new T.BufferGeometry()
  shell.setAttribute('position',new T.Float32BufferAttribute(verts,3));shell.computeVertexNormals()
  part(shell,0x753527,0,0,0)
  beam(0,.78,0,2.52,.15,8.2,0xd8aa60)
  for(const s of [-1,1]){
   beam(1.18*s,1.13,0,.1,.48,7.44,0xb8492a)
   beam(1.23*s,1.42,0,.11,.12,7.49,0xeeb458)
   for(let k=-3;k<=3;k++){
    beam(1.18*s,1.83,k,.108,2.06,.114,0x883621)
    if(Math.abs(k)===3)part(new T.SphereGeometry(.225,9,6),0xf7542a,1.27*s,2.32,k*1.16)
   }
   beam(.8*s,2.93,0,1.91,.22,8.22,tint,-s*.293)
   beam(1.61*s,2.71,0,.26,.25,8.31,0xf5c566)
   beam(.69*s,1,0,.36,.36,6,0xc08a4d)
  }
  beam(0,3.22,0,.27,.27,8.35,0xdeb152)
  return mergeGeometries(pieces)
 }
 const wakeGeo=new T.PlaneGeometry(5.3,13).rotateX(-Math.PI/2).translate(0,.065,-9)
 const wakeMat=new T.ShaderMaterial({uniforms:{clock:{value:0}},transparent:true,depthWrite:false,vertexShader:`varying vec2 V;void main(){V=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`
 varying vec2 V;uniform float clock;
 void main(){
  float w=1.-V.y,x=abs(V.x-.5);
  float r=abs(x-.137-.328*w+.018*sin(clock*5.+w*48.));
  float stripe=.39+.32*sin(110.*w-9.*clock+17.*x);
  gl_FragColor=vec4(.91,.98,.96,(1.-smoothstep(.018,.098,r))*stripe*smoothstep(.03,.21,w)*(1.-smoothstep(.42,1.,w)));
 }`})
 for(const [x,z,a,b,phase,c] of [[-127,1665,35,98,0,0x247575],[-132,1665,35,98,3.14,0xa65a31],[-108,1063,32,94,2.5,0x347568],[-65,-1026,49,42,.8,0x365b60],[-300,-706,28,33,.31,0x31505f],[-142,-462,29,31,4,0x45666b]]){
  const ship=new T.Mesh(hull(c),new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  const wake=new T.Mesh(wakeGeo,wakeMat)
  const root=new T.Group();root.add(ship,wake);scene.add(root)
  flotilla.push({root,ship,wake,x,z,a,b,phase})
 }
 const shore=d.water.find(p=>p[0].some(([x,z])=>x<0&&z>1350&&z<2000&&x>-330))
 const edge=shore[0]
 function bank(z){
  let x=Infinity
  for(let i=0;i<edge.length;i++){
   const [a,b]=edge[i],[u,v]=edge[(i+1)%edge.length]
   if((b<=z&&v>z)||(v<=z&&b>z))x=Math.min(x,a+(u-a)*(z-b)/(v-b))
  }
  return x
 }
 // Sweep deck, lane, timber edging and seating along the mapped west bank.
 for(let i=0;i<94;i++){
  const z=1548+i*4,x=bank(z),u=bank(z+4)
  if(!isFinite(x+u))continue
  const p=(o,h)=>[x+o,level(z)+h,z],q=(o,h)=>[u+o,level(z+4)+h,z+4]
  for(const [a,b,y,c] of [[-6.7,-2.3,1.24,0xa99372],[-2.3,.92,1.24,0x477965],[-2.35,-2.22,1.26,0xf0e8c7],[.89,1.46,1.24,0xc1b7a3]]){
   quad(p(a,y),p(b,y),q(b,y),q(a,y),c,7)
  }
  line(p(1.38,1.25),q(1.38,1.25),.48,2.05,0x968775)
  if(![21,53,79].includes(i))for(let h of [1.71,2.25])line(p(1.46,h),q(1.46,h),.12,.115,0x4d5e56)
  box(...p(1.43,1.23),.18,1.1,.18,0x596c67)
  if(i%7<3&&i>2&&![21,53,79].includes(i)){
   // Bent reed blades and seed heads at the waterline.
   for(let j=0;j<12;j++){
    const a=z+j*.31,b=bank(a)+1.93+1.18*Math.sin(j*1.57+i)**2
    if(!isFinite(b))continue
    const h=level(a),top=h+.58+.57*Math.sin(j*.86)**2
    for(let t=-1;t<=1;t++){
     const u=.23*t+.12*Math.sin(j*.75),v=.26*Math.cos(i+t)
     quad([b-.04,h-.11,a],[b+.04,h-.11,a],[b+u*.43+.027,top-.25,a+v*.53],[b+u*.43-.027,top-.25,a+v*.53],0x697e40)
     quad([b+u*.43-.027,top-.25,a+v*.53],[b+u*.43+.027,top-.25,a+v*.53],[b+u,top,a+v],[b+u-.01,top,a+v],0x909347)
     if(!t&&j%3===0)box(b+u,top-.07,a+v,.048,.25,.047,0x825d34)
    }
   }
  }
  if(i===21||i===53||i===79){
   for(let side of [-1,1]){
    const v=z+side*5.5,u=bank(v)+5,h=level(v)+1.2
    for(let m=0;m<6;m++)box(u,h+.078*m,v,.49,.084,.42,m%2?0x956948:0x775036)
    for(let k of [-1,1])box(u+.17*k,h-.038,v,.071,.56,.55,0x38494c)
   }
   for(let k=0;k<14;k++){
    const t=z+k-6.5,m=bank(t),h=level(t)
    const arc=4+Math.sqrt(52-(k-6.5)**2)
    box(m+arc*.5,h+.71,t,arc,.42,1.02,0x886348)
    for(let n=0;n<3;n++)box(m+arc*.5,h+1.13,t+n*.33-.33,arc,.061,.315,n===1?0xaf8460:0xa57856)
    box(m+arc,h+.1,t,.17,2,.16,0x45372c)
    if(k<13)line([m+arc,h+2.12,t],[bank(t+1)+4+Math.sqrt(52-(k-5.5)**2),h+2.12,t+1],.14,.13,0x5d4131)
    if(k===0||k===13)line([m+1.4,h+2.12,t],[m+arc,h+2.12,t],.13,.13,0x5d4131)
   }
  }
  if(i%6===1){
   // Willow beds and irregular flowering ground cover behind the bench line.
   for(let j=0;j<7;j++){
    const v=z+.51*j,u=bank(v)-7.2-.37*Math.sin(i+j),h=level(v)
    if(!Number.isFinite(u))continue
    box(u,h+.67,v,.91,.93,.84,j%2?0x67713e:0x505f3c,0,.67)
    for(let k=0;k<3;k++)box(u+.18*Math.cos(k*2),h+1.48+.24*Math.sin(i*j+k)**2,v+.22*Math.sin(k*2),.23,.19,.21,k?0x91954d:0xc19a6e,0,.43)
   }
   for(let j=0;j<4;j++)box(...p(-5.8+.18*j,1.71),.14,.12,2.3,0x966140)
   box(...p(-5.83,1.74),.16,.52,2.3,0x955a3d)
   box(...p(-5.48,1.24),.41,.48,1.7,0x525f57)
   box(...p(-3.46,1.25),.18,4.25,.18,0x36494d)
   box(...p(-3.46,5.52),.53,.72,.53,0xffdea0,3);placeLamp(...p(-3.46,5.76))
  }
  for(let m=0;m<9;m++){
   let r=.21+.25*Math.sin(i*31+m)**2
   let t=z+.4*m
   box(bank(t)+1.6+Math.cos(i*12+m)*.54,level(t)-.19,t,r*1.6,.1+.67*r,r*1.7,m%3===0?0x8c8267:0x797663,0,.62)
  }
  if(i%11<4)for(let j=0;j<24;j++){
   let a=1.92+Math.sin(j*81)*.49+Math.sin(j*7)*.3
   let t=j/24,h=.4+Math.sin(37*j)*.48
   let X=x+(u-x)*t+a,Y=level(z)-.18,Z=z+4*t
   quad([X,Y,Z],[X+.089,Y,Z],[X+.21,Y+.43+h,Z+.18],[X+.19,Y+.43+h,Z+.18],j%3===1?0x76813d:0x647944)
  }
 }
 flush()
 return function(t,cam,season,light){
  wakeMat.uniforms.clock.value=t
  for(const {root,ship,wake,x,z,a,b,phase} of flotilla){
   const u=t*2.87/Math.max(a,b)+phase,h=z+b*Math.sin(u)
   root.position.set(x+a*Math.cos(u),level(h),h)
   root.visible=season<2.78&&root.position.distanceToSquared(cam.position)<2100**2
   if(!root.visible)continue
   const speed=Math.hypot(a*Math.sin(u),b*Math.cos(u))/Math.max(a,b)
   wake.scale.set(.66+.39*speed,1,.65+.51*speed)
   wake.position.x=.18*Math.sin(t*.81+phase)
   root.rotation.y=Math.atan2(-a*Math.sin(u),b*Math.cos(u))
   ship.rotation.x=.018*Math.cos(t*1.97+phase);ship.rotation.z=.029*Math.sin(t*1.27+phase)
   ship.position.y=.057*Math.sin(t*2.14+phase);ship.material.color.setScalar(.84+.14*light)
  }
 }
}
