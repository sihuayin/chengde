import {hasSurfaceCoordinates} from './surfaceKinds.js'

// Store the distant silhouette as a prefix of the full index buffer.
// Reordering whole triangles preserves their winding and all material seams.
export function partition(index,P){
 let last=index.length
 for(let i=0;i<last;){
  const a=index[i]*3,b=index[i+1]*3,c=index[i+2]*3
  if(Math.abs(P[a]-P[b])+Math.abs(P[a+1]-P[b+1])+Math.abs(P[a+2]-P[b+2])>1.3||
     Math.abs(P[a]-P[c])+Math.abs(P[a+1]-P[c+1])+Math.abs(P[a+2]-P[c+2])>1.3){i+=3;continue}
  last-=3
  for(let j=0;j<3;j++){
   const k=index[i+j];index[i+j]=index[last+j];index[last+j]=k
  }
 }
 return last<index.length*.84?last:index.length
}
const touched=new Uint32Array(65536)
export function packGeometry({P,C,F,I}){
  const count=P.length/3,tiles=[]
  const groups=new Map(),table=new Int32Array(count).fill(-1)
  const split=count>18000
  for(let i=0;i<I.length;i+=3){
   const k=I[i]*3
   // Textured road strips and walls share batches with thousands of
   // untextured rails and ledges. Only the former need two extra channels.
   const kind=C[4*I[i]+3]
   const mapped=F&&hasSurfaceCoordinates(kind)
   const key=(split?Math.floor(P[k]/720)*1024+Math.floor(P[k+2]/720):0)*2+(mapped?1:0)
   let list=groups.get(key)
   if(!list)groups.set(key,list=[])
   list.push(i)
  }
  for(const list of groups.values()){
   let next=0
   while(next<list.length){
    const start=next
    let n=0
    while(next<list.length&&n<65530){
     const j=list[next++]
     for(let i=j;i<j+3;i++){
      const k=I[i]
      if(table[k]===-1){table[k]=n;touched[n++]=k}
     }
    }
    const pos=new Float32Array(3*n),rgba=new Uint8Array(n*4),idx=new Uint16Array(3*(next-start))
    let mapped=false,x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity
    for(let i=0;i<n;i++){
     const j=touched[i],k=C[4*j+3]
     const x=P[3*j],y=P[3*j+1],z=P[3*j+2]
     pos[3*i]=x;pos[3*i+1]=y;pos[3*i+2]=z
     x0=Math.min(x0,x);x1=Math.max(x1,x)
     y0=Math.min(y0,y);y1=Math.max(y1,y)
     z0=Math.min(z0,z);z1=Math.max(z1,z)
     rgba[4*i]=C[4*j];rgba[4*i+1]=C[4*j+1];rgba[4*i+2]=C[4*j+2]
     rgba[4*i+3]=k
     if(hasSurfaceCoordinates(k))mapped=true
    }
    for(let i=start,m=0;i<next;i++){
     const j=list[i]
     idx[m++]=table[I[j]];idx[m++]=table[I[j+1]];idx[m++]=table[I[j+2]]
    }
    let uv
    if(mapped){
     uv=new F.constructor(n*2)
     for(let i=0;i<n;i++){uv[2*i]=F[2*touched[i]];uv[2*i+1]=F[2*touched[i]+1]}
    }
    for(let i=0;i<n;i++)table[touched[i]]=-1
    const coarse=idx.length>4500?partition(idx,pos):idx.length
    const range=Math.max(x1-x0,y1-y0,z1-z0)
    const unit=range<326?.005:range<652?.01:range<1305?.02:0
    let positions=pos
    const center=[Math.round((x0+x1)/2),Math.round((y0+y1)/2),Math.round((z0+z1)/2)]
    if(unit){
     positions=new Int16Array(pos.length)
     for(let i=0;i<pos.length;i+=3){
      positions[i]=Math.round((pos[i]-center[0])/unit)
      positions[i+1]=Math.round((pos[i+1]-center[1])/unit)
      positions[i+2]=Math.round((pos[i+2]-center[2])/unit)
     }
    }
    tiles.push({positions,rgba,idx,uv,coarse,unit,center,min:[x0,y0,z0],max:[x1,y1,z1]})
   }
  }
  return tiles
}
