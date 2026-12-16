import * as T from 'three'
import {hasSurfaceCoordinates} from './surfaceKinds.js'

// Reuse the scratch arrays across districts. Only textured surfaces need UV storage.
export function meshWriter(add,material){
 let n=0,t=0,wide=false,mapped=false
 let p=new Float32Array(3*65536),c=new Uint8Array(4*65536),uv=new Float32Array(2*65536),indices=new Uint32Array(262144)
 const grow=a=>{const b=new a.constructor(a.length*2);b.set(a);return b}
 function vertex(v,col,k,u=0,w=0){
  if(n*3===p.length){p=grow(p);c=grow(c);uv=grow(uv)}
  p[n*3]=v[0];p[n*3+1]=v[1];p[n*3+2]=v[2]
  c[n*4]=col>>16;c[n*4+1]=col>>8;c[n*4+2]=col;c[n*4+3]=k
  const use=hasSurfaceCoordinates(k)
  if(use){mapped=true;if(Math.abs(u)>240||Math.abs(w)>240)wide=true}
  uv[2*n]=use?u:0;uv[2*n+1]=use?w:0
  n++
 }
 function triangle(a,b,d){
  if(t+3>indices.length)indices=grow(indices)
  indices[t++]=a;indices[t++]=b;indices[t++]=d
 }
 function quad(a,b,d,e,col,k=0,w=1,h=1,x=0,y=0,corners){
  const i=n
  if(corners){
   const points=[a,b,d,e]
   for(let j=0;j<4;j++)vertex(points[j],col,k,...corners[j])
  }else{
   vertex(a,col,k,x,y);vertex(b,col,k,x+w,y);vertex(d,col,k,x+w,y+h);vertex(e,col,k,x,y+h)
  }
  triangle(i,i+1,i+2);triangle(i,i+2,i+3)
 }
 function prism(bottom,top,col,k,cap=true){
  const i=n
  for(let j=0;j<4;j++)vertex(bottom[j],col,k)
  for(let j=0;j<4;j++)vertex(top[j],col,k)
  for(let j=0;j<4;j++){
   const u=i+j,v=i+(j+1)%4
   triangle(u,v,v+4);triangle(u,v+4,u+4)
  }
  if(cap){triangle(i+4,i+5,i+6);triangle(i+4,i+6,i+7)}
 }
 function flush(mat=material){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p.slice(0,3*n),3))
  if(mat===material){
   g.setAttribute('paint',new T.BufferAttribute(c.slice(0,4*n),4,true))
   if(wide)g.setAttribute('features',new T.BufferAttribute(uv.slice(0,n*2),2))
   else if(mapped){
    const half=new Uint16Array(2*n)
    for(let j=0;j<half.length;j++)half[j]=T.DataUtils.toHalfFloat(uv[j])
    g.setAttribute('features',new T.Float16BufferAttribute(half,2))
   }
  }
  g.setIndex(new T.BufferAttribute(n<65535?new Uint16Array(indices.subarray(0,t)):indices.slice(0,t),1))
  n=t=0;wide=mapped=false
  return add(g,mat)
 }
 return {get count(){return n},vertex,triangle,quad,prism,flush}
}
