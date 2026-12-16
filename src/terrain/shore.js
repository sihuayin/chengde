const {ceil,floor,hypot,max,min,round,sqrt}=Math
export const shoreCell=64,shoreTile=shoreCell+2,shoreRange=18

export function bankJoins(points,hole){
 const ring=points.filter(([x,z],i)=>{
  const [a,b]=points[(i+points.length-1)%points.length]
  return x!==a||z!==b
 })
 if(ring.length<3)return []
 const area=ring.reduce((sum,[x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length]
  return sum+x*v-u*z
 },0)
 const side=(area>0?1:-1)*(hole?-1:1)
 const normals=ring.map(([x,z],i)=>{
  const [u,v]=ring[(i+1)%ring.length],length=hypot(u-x,v-z)
  return [side*(v-z)/length,side*(x-u)/length]
 })
 return ring.map(([x,z],i)=>{
  const [a,b]=normals[(i+ring.length-1)%ring.length],[u,v]=normals[i]
  const scale=min(1.15,1/max(.45,1+a*u+b*v))
  const dx=(a+u)*scale,dz=(b+v)*scale
  return {x,z,dx,dz,nx:u,nz:v}
 })
}

// Sparse metre-resolution distance values around water polygons. Samples at
// either side of each tile border keep bilinear filtering continuous.
export function shoreDistanceField(water,textureLimit=4096){
 const bins=new Map()
 for(const polygon of water)for(const ring of polygon)for(let i=0;i<ring.length;i++){
  const [a,b]=ring[i],[c,d]=ring[(i+1)%ring.length]
  const pieces=ceil(hypot(c-a,d-b)/shoreCell)
  for(let n=0;n<pieces;n++){
   const x=a+(c-a)*n/pieces,z=b+(d-b)*n/pieces,dx=(c-a)/pieces,dz=(d-b)/pieces
   const inv=1/(dx*dx+dz*dz)
   const pad=shoreRange+1
   const x0=min(x,x+dx)-pad,z0=min(z,z+dz)-pad,x1=max(x,x+dx)+pad,z1=max(z,z+dz)+pad
   const segment={x,z,dx,dz,inv,x0,z0,x1,z1}
   for(let u=floor(x0/shoreCell);u<=floor(x1/shoreCell);u++)for(let v=floor(z0/shoreCell);v<=floor(z1/shoreCell);v++){
    const key=u+1024*v
    let bin=bins.get(key)
    if(!bin)bins.set(key,bin={u,v,segments:[]})
    bin.segments.push(segment)
   }
  }
 }
 let minU=Infinity,minV=Infinity,maxU=-Infinity,maxV=-Infinity
 for(const {u,v} of bins.values()){
  minU=min(u,minU);minV=min(v,minV);maxU=max(u,maxU);maxV=max(v,maxV)
 }
 if(!bins.size||textureLimit<shoreTile)return null
 const cols=min(ceil(sqrt(bins.size)),floor(textureLimit/shoreTile))
 const rows=ceil(bins.size/cols)
 if(shoreTile*rows>textureLimit)return null
 const width=maxU-minU+1,height=maxV-minV+1
 const index=new Uint8Array(width*height*4),stride=cols*shoreTile,atlasHeight=rows*shoreTile
 const distance=new Uint8Array(stride*atlasHeight),work=new Float32Array(shoreTile*shoreTile)
 let slot=0
 for(const {u,v,segments} of bins.values()){
  const tx=slot%cols,ty=floor(slot++/cols),offset=((v-minV)*width+u-minU)*4
  index[offset]=tx;index[offset+1]=ty;index[offset+2]=255;index[offset+3]=255
  const west=u*shoreCell-.5,south=v*shoreCell-.5
  work.fill(shoreRange**2)
  for(const s of segments){
   for(let j=max(0,ceil(s.z0-south));j<=min(shoreTile-1,floor(s.z1-south));j++){
    const z=south+j-s.z
    for(let i=max(0,ceil(s.x0-west));i<=min(shoreTile-1,floor(s.x1-west));i++){
     const x=west+i-s.x,t=min(1,max(0,(x*s.dx+z*s.dz)*s.inv))
     const sq=(x-t*s.dx)**2+(z-t*s.dz)**2,k=j*shoreTile+i
     work[k]=min(work[k],sq)
    }
   }
  }
  for(let j=0;j<shoreTile;j++){
   const dst=(ty*shoreTile+j)*stride+tx*shoreTile
   for(let i=0;i<shoreTile;i++)distance[dst+i]=round(sqrt(work[j*shoreTile+i])*255/shoreRange)
  }
 }
 return {distance,index,stride,atlasHeight,minU,minV,width,height}
}
