import * as T from 'three'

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
export function packStatic(scene,material){
 const tiles=[]
 material.defaultAttributeValues.features=[0,0]
 const touched=new Uint32Array(65536)
 for(const o of scene.children.slice()){
  if(o.material!==material||o.scale.x!==1||o.position.length()||o.children.length)continue
  const original=o.geometry,{position,paint,features}=original.attributes
  if(!original.index||!paint||position.count<1000)continue
  const P=position.array,C=paint.array,F=features?.array,I=original.index.array
  const groups=new Map(),table=new Int32Array(position.count).fill(-1)
  const split=position.count>18000
  for(let i=0;i<I.length;i+=3){
   const k=I[i]*3
   // Textured road strips and walls share batches with thousands of
   // untextured rails and ledges. Only the former need two extra channels.
   const kind=C[4*I[i]+3]
   const mapped=F&&(kind===1||kind===2||kind===6||kind===10)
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
     if(k===1||k===2||k===6||k===10)mapped=true
    }
    for(let i=start,m=0;i<next;i++){
     const j=list[i]
     idx[m++]=table[I[j]];idx[m++]=table[I[j+1]];idx[m++]=table[I[j+2]]
    }
    const g=new T.BufferGeometry(),mesh=new T.Mesh(g,material)
    if(mapped){
     const f=new F.constructor(n*2)
     for(let i=0;i<n;i++){f[2*i]=F[2*touched[i]];f[2*i+1]=F[2*touched[i]+1]}
     g.setAttribute('features',features.isFloat16BufferAttribute?new T.Float16BufferAttribute(f,2):new T.BufferAttribute(f,2))
    }
    for(let i=0;i<n;i++)table[touched[i]]=-1
    g.setAttribute('paint',new T.BufferAttribute(rgba,4,true))
    g.setAttribute('position',new T.BufferAttribute(pos,3))
    const coarse=idx.length>4500?partition(idx,pos):idx.length
    g.setIndex(new T.BufferAttribute(idx,1))
    g.boundingBox=new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1))
    const mid=g.boundingBox.getCenter(new T.Vector3()).round(),size=g.boundingBox.getSize(new T.Vector3())
    const range=Math.max(size.x,size.y,size.z)
    const unit=range<326?.005:range<652?.01:range<1305?.02:0
    if(unit){
     const a=mid.toArray(),packed=new Int16Array(pos.length)
     for(let i=0;i<pos.length;i++)packed[i]=Math.round((pos[i]-a[i%3])/unit)
     g.setAttribute('position',new T.BufferAttribute(packed,3))
     mesh.position.copy(mid);mesh.scale.setScalar(unit)
     for(const v of [g.boundingBox.min,g.boundingBox.max])v.sub(mid).divideScalar(unit).round()
    }
    mesh.matrixAutoUpdate=false;mesh.updateMatrix();g.boundingSphere=g.boundingBox.getBoundingSphere(new T.Sphere())
    tiles.push({mesh,g,coarse,fine:idx.length,s:g.boundingSphere.clone().applyMatrix4(mesh.matrix)})
    o.add(mesh)
   }
  }
  o.geometry=new T.BufferGeometry();o.isMesh=false;original.dispose()
 }
 return (p,tier,zoom)=>{
  for(const {mesh,g,s,coarse,fine} of tiles){
   const d=s.distanceToPoint(p)
   mesh.visible=d<Math.min([2750,4800,16500][tier],Math.max(220,s.radius*[82,155,900][tier])*zoom)+(mesh.visible?90:0)
   const limit=[430,740,3000][tier]*zoom+(g.drawRange.count===fine?75:0)
   g.setDrawRange(0,d>limit?coarse:fine)
  }
 }
}
