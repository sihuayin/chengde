// V16. Sweep the same graded centerline for the mesh, vehicles and cameras.
import * as T from 'three'
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
export function alignment({p,stops,intersections}){
 let length=0
 const rows=p.map(([x,y,z,wet],i)=>{
  const A=p[Math.max(i-1,0)],B=p[Math.min(i+1,p.length-1)]
  if(i)length+=Math.hypot(x-A[0],z-A[2])
  const l=Math.hypot(B[0]-A[0],B[2]-A[2])
  return {x,y,z,s:length,nx:(A[2]-B[2])/l,nz:(B[0]-A[0])/l,wet}
 })
 const at=(r,u=0,h=0)=>[r.x+r.nx*u,r.y+h,r.z+r.nz*u]
 function loc(s,side=0,eye=0){
  s=clamp(s,0,length)
  let i=Math.min(rows.length-2,Math.floor(s/length*(rows.length-1)))
  while(i<rows.length-2&&rows[i+1].s<s)i++
  while(i>0&&rows[i].s>s)i--
  const a=rows[i],b=rows[i+1],t=(s-a.s)/(b.s-a.s)
  const m=k=>a[k]+(b[k]-a[k])*t
  const nx=m('nx'),nz=m('nz')
  return {x:m('x')+side*nx,y:m('y')+eye,z:m('z')+side*nz,nx,nz,angle:Math.atan2(nz,nx),s}
 }
 function index(s){
  let i=0
  while(i<stops.length-1&&s>=(stops[i+1][1]+stops[i][1])/2)i++
  return i
 }
 // Local 32 m buckets for bridge spans and roadside furniture.
 const buckets=new Map()
 const cell=(x,z)=>Math.floor(x/32)+1024*Math.floor(z/32)
 for(const r of rows){
  const id=cell(r.x,r.z)
  if(!buckets.has(id))buckets.set(id,[])
  buckets.get(id).push(r)
 }
 function nearest(x,z,limit=16){
  let ref=null,d2=limit*limit
  const c=cell(x,z),count=Math.ceil(limit/32)
  for(let i=-count;i<=count;i++)for(let j=-count;j<=count;j++){
   const items=buckets.get(c+i+1024*j)
   if(items)for(const a of items){
    const ds=(a.x-x)**2+(a.z-z)**2
    if(ds<d2){d2=ds;ref=a}
   }
  }
  return ref?{a:ref,d:Math.sqrt(d2)}:null
 }
 return {length,rows,at,loc,index,stops,intersections,nearest}
}
export function avenue({road,box,line,quad,placeLamp,flush,scene,forecourt}){
 const {rows,at,stops,intersections}=road
 const sign=(r,message,off,h,w,l,bg)=>{
  const cv=document.createElement('canvas');cv.width=512;cv.height=128
  const c=cv.getContext('2d')
  c.fillStyle=bg;c.fillRect(0,0,512,128);c.strokeStyle='#eff2ed';c.lineWidth=4;c.strokeRect(6,6,500,116)
  c.fillStyle='#fff9e6';c.font='600 67px "PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(message,256,65,470)
  const o=new T.Mesh(new T.PlaneGeometry(w,l),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),side:T.DoubleSide}))
  o.position.set(...at(r,off,h));o.rotation.y=-Math.atan2(r.nz,r.nx);scene.add(o)
 }
 const cross=new Set(intersections)
 const stripe=0xeee8d9
 for(let i=0;i<rows.length-1;i++){
  let a=rows[i],b=rows[i+1],bridge=a.wet>.12,high=a.wet>.65
  const exit=road.ports?.some(p=>Math.abs(p[2]-a.s)<8)
  const mall=a.z>490&&a.z<707&&a.x<-658
  const ribbon=(u,v,y,h,c,k=0)=>quad(at(a,u,y),at(a,v,h),at(b,v,h),at(b,u,y),c,k,v-u,b.s-a.s,u,a.s)
  ribbon(-7.28,7.28,0,0,0x55595c,10)
  ribbon(-7.28,-7.28,-1.97,0,0x77716a)
  ribbon(7.28,7.28,-1.97,0,0x77716a)
  if(!mall&&!bridge&&!exit&&i%36===18&&a.s>800){
   const h=a.s<9000?'高新区':a.s<12600?'武烈河':'双桥区'
   sign(a,h+'  ↑',8.24,3.62,3.64,1.09,'#146b61')
   box(...at(a,8.24,.1),.134,3.56,.134,0x696f71)
  }
  if(!mall)for(let j of [-1,1]){
   if(exit&&!bridge){
    ribbon(7.28*j,10.55*j,0,0,0x626567)
    continue
   }
   ribbon(7.28*j,10.55*j,.16,.16,0xbab1a2,7)
   ribbon(7.28*j,7.28*j,.16,-.7,0xe5ddc9)
   ribbon(10.55*j,10.55*j,.16,-3.8,0x777670)
   ribbon(7.29*j,7.54*j,.17,.17,0xe3d8c2)
   ribbon(8.04*j,8.39*j,.175,.175,0xc7a152)
   if(bridge||(!exit&&!cross.has(i)&&a.s>980&&a.s<9100&&i%42<18)){
    line(at(a,j*7.56,.84),at(b,j*7.56,.84),.147,.23,0x898e90)
    box(...at(a,j*7.56,.14),.124,.79,.156,0x6d777c)
    box(...at(a,j*7.56,.89),.18,.143,.17,0xffbd56,3)
   }
   if(bridge){
    if(a.z<1440&&a.z>1320){
     for(let k=0;k<5;k++){
      const p=at(a,j*10.31,.17),q=at(b,j*10.31,.17)
      const t=(k+.5)/5
      const x=p[0]*(1-t)+q[0]*t,z=p[2]*(1-t)+q[2]*t,y=p[1]*(1-t)+q[1]*t
      box(x,y,z,.077,1.16,.077,0x536368)
      if(k===2&&i%3===0)box(x,y+.63,z,.15,.28,.15,0xeba95d,3)
     }
     for(let off of [.38,.98,1.34])line(at(a,j*10.37,off),at(b,j*10.37,off),.082,.082,off===1.34?0xffbb6a:0x526061,off===1.34?3:0)
     line(at(a,j*10.17,-.53),at(b,j*10.17,-.53),.54,.39,0xb59f84)
     line(at(a,j*10.46,-.36),at(b,j*10.46,-.36),.11,.109,0xfab368,3)
     if(high&&i%7===0){
      box(...at(a,j*6.2,-4.11),3.17,.74,3.1,0x847961)
      box(...at(a,j*6.2,-2.84),4.59,.14,3.65,0xffae68,3)
     }
    }
    line(at(a,j*10.28,1.48),at(b,j*10.28,1.48),.16,.16,0x45535b)
    line(at(a,j*10.28,.77),at(b,j*10.28,.77),.12,.12,0x747b78)
    box(...at(a,j*10.28,.13),.28,1.42,.28,0xc1baaa)
    if(high&&i%7===0){
     box(...at(a,j*6.2,-21),2.55,19.42,2.55,0xb1aa98,0,.81)
     box(...at(a,j*6.2,-3.1),4.73,2.41,3.1,0xa49b8d,0,1.32)
     box(...at(a,j*6.2,-.93),6.95,.44,4.65,0xd3caba)
     line(at(a,-7,-.47),at(a,7,-.47),2.92,.99,0xbab6a7)
    }
    if(a.z<1440&&a.z>1320&&i%3===0)box(...at(a,j*10.29,1.59),.32,.18,.32,0xffcf8d,3)
   }
   if(i%10===0){
    box(...at(a,7.72*j,.12),.18,7.58,.18,0x414c51)
    line(at(a,7.72*j,7.66),at(a,5.27*j,8.26),.19,.21,0x616968)
    box(...at(a,5.15*j,8.06),.58,.21,.57,0xfff2cd,3)
    placeLamp(...at(a,5.15*j,8))
    box(...at(a,7.72*j,.16),.32,.62,.32,0x363e44)
    line(at(a,7.72*j,7.1),at(a,6.39*j,8),.09,.095,0x52636a)
   }
   if(!bridge&&i%4===2&&!cross.has(i)&&a.s>435&&a.s<road.length-220){
    forecourt.push([...at(a,j*10.02,.12),6.5+1.4*Math.sin(i*j*1.28)])
   }
  }
  if(!mall&&cross.has(i)){
   for(let j=-7;j<=7;j++)ribbon(j*.93-.225,j*.93+.225,.04,.04,stripe)
   const p=rows[Math.max(0,i-1)]
   line(at(p,.25,.027),at(p,7.07,.027),.29,.04,stripe)
   box(...at(a,7.59,.2),.21,6.6,.21,0x50565a)
   line(at(a,7.59,6.66),at(a,2.46,6.66),.19,.22,0x4c555c)
   box(...at(a,2.76,4.67),.76,1.95,.76,0x1d2829)
   for(let q=0;q<3;q++)box(...at(a,2.76,6.04-.56*q),.79,.36,.79,[0x752e21,0x746432,0x169943][q],11+q)
  }
  if(i%140===139)flush()
 }
 for(let j=0;j<stops.length;j++){
  const [name,s]=stops[j]
  const i=rows.findIndex(a=>a.s>=Math.max(20,s-62))
  const a=rows[i]
  box(...at(a,7.78,.2),.22,7.8,.22,0x747b77)
  line(at(a,7.78,7.75),at(a,1.22,7.75),.19,.22,0x56646a)
  sign(a,'↑  '+name,4.52,6.91,6.65,1.63,'#185478')
  if(j===5)continue
  const r=rows[i+5],b=rows[i+7]
  line(at(r,-9.55,3.25),at(b,-9.55,3.25),2.4,.29,0x1f5452)
  for(const k of [r,b])box(...at(k,-10.06,.13),.17,3.05,.17,0x2b494d)
  line(at(r,-9.97,1.12),at(b,-9.97,1.12),.4,.54,0x8d6752)
 }
 flush()
}
