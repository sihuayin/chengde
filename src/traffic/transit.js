import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export function vehicles(distant=false){
 let pieces=[]
 function add(g,code){
  let mesh=g.index?g.toNonIndexed():g
  let A=new Float32Array(mesh.attributes.position.count);A.fill(code)
  mesh.setAttribute('section',new T.BufferAttribute(A,1))
  pieces.push(mesh)
 }
 function box(x,y,z,w,h,l,c=0){add(new T.BoxGeometry(w,h,l).translate(x,y,z),c)}
 box(0,-.22,0,1.9,.64,4.47)
 box(0,.25,-.14,1.66,.55,2.69,1)
 if(distant){
  // Far vehicles retain body paint, a glass cabin and two pairs of lamps.
  for(const side of [-1,1])for(const end of [-1,1]){
   const g=new T.PlaneGeometry(.48,.165)
   if(end===-1)g.rotateY(Math.PI)
   add(g.translate(side*.614,-.11,end*2.247),end===1?3:4)
  }
  return mergeGeometries(pieces)
 }
 box(0,.56,-.15,1.66,.12,2.69)
 for(let s of [-1,1]){
  box(.846*s,.28,-.17,.066,.51,.129)
  box(1.006*s,.23,.81,.24,.112,.22)
  box(.614*s,-.113,2.246,.46,.18,.054,3)
  box(.65*s,-.13,-2.25,.45,.21,.05,4)
  for(let j of [-1,1]){
   add(new T.CylinderGeometry(.338,.338,.254,12).rotateZ(Math.PI/2).translate(.886*s,-.543,j*1.411),2)
   add(new T.CylinderGeometry(.216,.216,.262,12).rotateZ(Math.PI/2).translate(.891*s,-.543,j*1.411),5)
  }
 }
 box(0,-.24,2.25,.745,.24,.04,2);box(0,-.39,-2.26,.41,.125,.04,6)
 return mergeGeometries(pieces)
}
