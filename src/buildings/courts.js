// Residential side courts fit inside measured clear strips. All positions in metres.
import * as T from 'three'
export function frame92(row){
 const [x,z,a,b,nx,nz]=row,L=Math.hypot(a-x,b-z),tx=(a-x)/L,tz=(b-z)/L
 return {L,nx,nz,tx,tz,pt:(u,v)=>[x+u*tx+v*nx,z+u*tz+v*nz]}
}
export function stalls92(row,i){
 const {L,pt}=frame92(row),cars=[]
 for(let j=1.8;j<L-1.4;j+=2.72)if(Math.abs(j-L/2)>4.1&&Math.floor(j*2+i)%5>1)cars.push(j)
 return cars
}
export function courtYards({scene,d,line,box,height,flush,forecourt,geo,material}){
 const groups=new Map(),M=new T.Object3D(),paint=new T.Color(),swatches=[0xbac3c6,0x36404b,0xdfd9cd,0x516878,0x95392b]
 for(let i=0;i<d.courts.length;i++){
  const row=d.courts[i],cell=Math.floor(row[0]/380)*1024+Math.floor(row[1]/380)
  if(!groups.has(cell))groups.set(cell,[])
  groups.get(cell).push(i)
 }
 const tiles=[]
 for(let ids of groups.values()){
  let poses=[]
  for(let i of ids){
   const row=d.courts[i],{pt,L,nx,nz}=frame92(row)
   function p(u,v,h){let [x,z]=pt(u,v);return [x,height(x,z)+h,z]}
   function bar(u,v,U,V,w,h,t,c,k=0){line(p(u,v,h),p(U,V,h),w,t,c,k)}
   for(let j=0;j<L;j+=4){
    const t=Math.min(j+4,L)
    bar(j,5.2,t,5.2,5.18,.17,.21,0x74716b,6)
    bar(j,10.23,t,10.23,4.95,.156,.18,0x938f83,7)
    bar(j,2.24,t,2.24,.43,.35,.36,0x5e7844)
   }
   bar(L/2,5,L/2,14,4.8,.21,.25,0x85817a,6)
   for(let j=0;j<L-.16;j+=2.72){
    if(Math.abs(j-L/2)>3)bar(j,8,j,12.26,.095,.245,.018,0xf5e6bf)
    if(Math.abs(j-L/2)>3.6)box(...p(j,13.14,-.4),.26,1.94,.26,0x756755)
    if(j%8.16<1&&Math.abs(j-L/2)>4)forecourt.push(p(j,1.91,.19).concat(4.9+i%4))
   }
   for(let s of [-1,1]){
    let u=L*.5+3.1*s
    box(...p(u,13.14,-.33),.64,2.68,.69,0x956c4c);box(...p(u,13.14,2.27),.82,.18,.81,0x534737)
    for(let y of [.72,1.43])bar(u,13.14,s<0?0:L,13.14,.13,y,.17,0x62594e)
   }
   for(let j of stalls92(row,i)){
    M.position.set(...p(j,10.2,1.06));M.rotation.y=Math.atan2(nx,nz)+(j%8<4?Math.PI:0);M.updateMatrix()
    poses.push([M.matrix.clone(),swatches[(i+Math.floor(j))%5]])
   }
  }
  const obj=flush(),m=new T.InstancedMesh(geo,material,poses.length)
  for(let i=0;i<poses.length;i++){m.setMatrixAt(i,poses[i][0]);m.setColorAt(i,paint.setHex(poses[i][1]).convertLinearToSRGB())}
  if(poses.length)scene.add(m)
  obj.geometry.computeBoundingSphere();tiles.push({obj,m,b:obj.geometry.boundingSphere})
 }
 return (eye,q,past)=>{for(let {obj,m,b} of tiles){
  const dist=eye.distanceTo(b.center)-b.radius
  obj.visible=!past&&dist<[450,760,1290][q];m.visible=obj.visible&&dist<490
 }}
}
