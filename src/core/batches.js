import * as T from 'three'
// Partition large static triangle lists, keep mesh visibility and layer switches.
// Small geometry uses the same 1/100 m lattice across neighbouring tiles.
export function packStatic(scene,material){
 const tiles=[]
 function create(P,C,F,I,wide,src){
  const g=new T.BufferGeometry(),p=new T.Mesh(g,material)
  g.setAttribute('position',new T.Float32BufferAttribute(P,3))
  g.setAttribute('paint',new T.Uint8BufferAttribute(C,3,true))
  g.setAttribute('features',wide?new T.Float32BufferAttribute(F,3):new T.Float16BufferAttribute(new Uint16Array(F),3))
  g.setIndex(I)
  g.computeBoundingBox()
  const mid=g.boundingBox.getCenter(new T.Vector3()).round(),size=g.boundingBox.getSize(new T.Vector3())
  const range=Math.max(size.x,size.y,size.z)
  const unit=range<326?.005:range<652?.01:range<1305?.02:0
  if(unit){
   const a=mid.toArray(),packed=new Int16Array(P.length)
   for(let i=0;i<P.length;i++)packed[i]=Math.round((P[i]-a[i%3])/unit)
   g.setAttribute('position',new T.BufferAttribute(packed,3))
   p.position.copy(mid);p.scale.setScalar(unit);g.computeBoundingBox()
  }
  p.matrixAutoUpdate=false;p.updateMatrix();g.computeBoundingSphere()
  if(src===null)return
  if(I.length>4500){
   const lod=[]
   // Keep large silhouette triangles. Only use this set below pixel scale.
   for(let i=0;i<I.length;i+=3){
    const a=I[i]*3,b=I[i+1]*3,c=I[i+2]*3
    if(Math.abs(P[a]-P[b])+Math.abs(P[a+1]-P[b+1])+Math.abs(P[a+2]-P[b+2])>1.3||
       Math.abs(P[a]-P[c])+Math.abs(P[a+1]-P[c+1])+Math.abs(P[a+2]-P[c+2])>1.3)lod.push(I[i],I[i+1],I[i+2])
   }
   if(lod.length<I.length*.84){
    const coarse=new T.Uint16BufferAttribute(lod,1)
    g.userData.indices148=[coarse,g.index]
    tiles.push({p,g,coarse,fine:g.index,s:g.boundingSphere.clone().applyMatrix4(p.matrix)})
   }
  }
  src.add(p)
 }
 const empty=new T.BufferGeometry();empty.setAttribute('position',new T.Float32BufferAttribute([],3));empty.setIndex([])
 for(const o of scene.children.slice()){
  if(o.material!==material||o.scale.x!==1||o.position.length()||o.children.length)continue
  const g=o.geometry
  if(!g.index||!g.attributes.features||g.attributes.position.count<1000)continue
  const {position,paint,features}=g.attributes,P=position.array,C=paint.array,F=features.array,I=g.index.array
  const groups=new Map(),wide=F.BYTES_PER_ELEMENT===4
  for(let i=0;i<I.length;i+=3){
   const k=I[i]*3
   const key=position.count<65000?0:Math.floor(P[k]/1110)*1024+Math.floor(P[k+2]/1110)
   let list=groups.get(key)
   if(!list)groups.set(key,list=[])
   list.push(i)
  }
  const table=new Int32Array(position.count).fill(-1)
  for(const list of groups.values()){
   let p=[],c=[],f=[],idx=[],touched=[]
   function send(){
    create(p,c,f,idx,wide,o)
    for(const k of touched)table[k]=-1
    p=[];c=[];f=[];idx=[];touched=[]
   }
   for(const i of list){
    if(touched.length>65000)send()
    for(let j=i;j<i+3;j++){
     const k=I[j]
     if(table[k]<0){
      table[k]=touched.length;touched.push(k)
      for(let m=k*3;m<k*3+3;m++){p.push(P[m]);c.push(C[m]);f.push(F[m])}
     }
     idx.push(table[k])
    }
   }
   if(idx.length)send()
  }
  o.geometry=empty;o.isMesh=false;g.dispose()
 }
 // Store the material code in alpha. Omit texture coordinates on untextured batches.
 material.defaultAttributeValues.features=[0,0]
 scene.traverse(o=>{
   if(o.material!==material||!o.isMesh)return
   const g=o.geometry, {paint,features}=g.attributes
   if(!paint||!features)return
   const n=paint.count,rgba=new Uint8Array(n*4),f=features.array,c=paint.array
   const half=features.isFloat16BufferAttribute
   let mapped=false
   for(let i=0;i<n;i++){
     const v=f[3*i+2],k=half?T.DataUtils.fromHalfFloat(v):v
     if(!Number.isInteger(k)||k<0||k>255)throw new Error('Unknown material code '+k)
     rgba[4*i]=c[3*i];rgba[4*i+1]=c[3*i+1];rgba[4*i+2]=c[3*i+2];rgba[4*i+3]=k
     if(k===1||k===2||k===6||k===10)mapped=true
   }
   g.setAttribute('paint',new T.BufferAttribute(rgba,4,true))
   if(mapped){
     const uv=half?new Uint16Array(n*2):new Float32Array(n*2)
     for(let i=0;i<n;i++){uv[2*i]=f[i*3];uv[2*i+1]=f[i*3+1]}
     g.setAttribute('features',half?new T.Float16BufferAttribute(uv,2):new T.BufferAttribute(uv,2))
   }else g.deleteAttribute('features')
 })
 return (p,tier,zoom)=>{
  for(const {p:obj,g,s,coarse,fine} of tiles){
   const d=s.distanceToPoint(p)
   obj.visible=d<[2400,4200,12000][tier]+(obj.visible?120:0)
   const idx=d>[530,950,3000][tier]*zoom+(g.index===fine?75:0)?coarse:fine
   if(g.index!==idx)g.setIndex(idx)
  }
 }
}
