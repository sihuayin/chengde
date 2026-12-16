import {Vector4} from 'three'

const capacity=8,cell=32
export function lampField(fixtures){
 const cells=new Map(),uniform=Array.from({length:capacity},()=>new Vector4())
 const values=new Float32Array(capacity)
 const key=(x,z)=>x+1024*z
 for(const fixture of fixtures){
  const [x,,z]=fixture,k=key(Math.floor(x/cell),Math.floor(z/cell))
  let list=cells.get(k)
  if(!list)cells.set(k,list=[])
  list.push(fixture)
 }
 const selected=Array(capacity)
 function update(eye,target,past){
  values.fill(0);selected.fill(null)
  const a=Math.floor(target.x/cell),b=Math.floor(target.z/cell)
  for(let u=a-2;u<=a+2;u++)for(let v=b-2;v<=b+2;v++)for(const lamp of cells.get(key(u,v))||[]){
   const [x,y,z,power,historic]=lamp
   if(past&&!historic)continue
   const distance=(x-target.x)**2+(z-target.z)**2+(y-eye.y)**2*.66
   const score=power/(26+distance)
   if(score<values[capacity-1]||distance>68**2)continue
   let i=capacity-1
   while(i>0&&score>values[i-1]){
    values[i]=values[i-1];selected[i]=selected[i-1];i--
   }
   values[i]=score;selected[i]=lamp
  }
  for(let i=0;i<capacity;i++){
   const lamp=selected[i]
   if(lamp){
    const [x,y,z,power]=lamp
    uniform[i].set(x,y,z,power)
   }else{
    uniform[i].set(0,0,0,0)
   }
  }
 }
 return {uniform,update}
}
