import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
// A single draw per pedestrian. Local pivot bones, including elbows, knees and ankles.
const templates=new Map(),material=new T.MeshLambertMaterial({vertexColors:true})
export function walker(i){
 const bones=[],pieces=[],skin=[0xe1b493,0xc99066,0xdca077][i%3],hair=[0x2c211e,0x3d2d29,0x202129][i%3],
  coat=[0xb04b37,0x345a71,0xe7d3a7,0x2a4650,0x658768,0xe79c36,0x7b839b][i%7],pants=[0x2a394b,0x4a3e34,0x31353b][i%3]
 const id=i%21
 function bone(parent,x,y,z){
  const b=new T.Bone();b.position.set(x,y,z);if(parent)parent.add(b)
  b.userData.k=bones.length;bones.push(b);return b
 }
 const root=bone(null,0,0,0),chest=bone(root,0,.853,0),head=bone(chest,0,.578,0),limbs=[]
 for(let k of [-1,1]){
  const hip=bone(root,k*.098,.857,0),knee=bone(hip,0,-.396,0),ankle=bone(knee,0,-.393,0)
  const shoulder=bone(chest,k*.215,.461,0),arm=bone(shoulder,0,-.302,0)
  limbs.push({hip,knee,ankle,shoulder,arm,k})
 }
 root.updateMatrixWorld(true)
 if(!templates.has(id)){
  function part(b,g,c,x=0,y=0,z=0){
   g=g.toNonIndexed();g.translate(x,y,z).applyMatrix4(b.matrixWorld);g.deleteAttribute('uv')
   let n=g.attributes.position.count,C=new Uint8Array(n*3),I=new Uint16Array(n*4),W=new Float32Array(n*4)
   for(let i=0;i<n;i++){C.set([c>>16,(c>>8)&255,c&255],i*3);I[i*4]=b.userData.k;W[i*4]=1}
   g.setAttribute('color',new T.BufferAttribute(C,3,true));g.setAttribute('skinIndex',new T.BufferAttribute(I,4));g.setAttribute('skinWeight',new T.BufferAttribute(W,4))
   pieces.push(g)
  }
  const oval=(b,c,x,y,z,w,h,d)=>part(b,new T.SphereGeometry(1,8,6).scale(w,h,d),c,x,y,z)
  const tube=(b,c,a,d,h,y)=>part(b,new T.CylinderGeometry(a,d,h,8),c,0,y)
  part(chest,new T.CylinderGeometry(.223,.184,.486,10).scale(1,1,.72),coat,0,.22)
  oval(chest,coat,0,.455,0,.239,.092,.155)
  tube(chest,skin,.075,.082,.166,.536)
  oval(head,skin,0,.128,.01,.124,.158,.132);oval(head,hair,0,.187,-.025,.137,.125,.145)
  oval(head,skin,0,.102,.143,.018,.028,.02)
  if(i%3===1){tube(head,0xe1c692,.124,.147,.102,.281);part(head,new T.CylinderGeometry(.192,.191,.02,14),0xb3663c,0,.234,.023)}
  if(i%3===0)oval(chest,0x81402d,0,.262,-.177,.17,.237,.115)
  for(const {hip,knee,ankle,shoulder,arm,k} of limbs){
   oval(head,hair,k*.048,.134,.13,.012,.009,.009)
   if(i%3===0)part(chest,new T.BoxGeometry(.045,.41,.33),0x44312b,k*.129,.312,-.027)
   tube(hip,pants,.103,.082,.43,-.163);tube(knee,pants,.082,.059,.41,-.185)
   oval(knee,pants,0,0,0,.083,.082,.084)
   oval(ankle,0x433938,0,.004,.061,.077,.065,.135)
   part(ankle,new T.BoxGeometry(.129,.023,.226),0xb5ad99,0,-.046,.057)
   tube(shoulder,coat,.074,.065,.343,-.126)
   tube(arm,i%3?coat:skin,.065,.044,.261,-.124);oval(arm,skin,0,-.297,0,.047,.073,.049)
  }
  templates.set(id,mergeGeometries(pieces))
 }
 const group=new T.SkinnedMesh(templates.get(id),material)
 group.add(root);group.bind(new T.Skeleton(bones))
 group.boundingSphere=new T.Sphere(new T.Vector3(0,.91,0),1.25)
 let device=null
 function pose(phase,photo=false){
  if(photo&&!device){
   device=new T.Mesh(new T.BoxGeometry(.226,.139,.035),new T.MeshBasicMaterial({color:0x182535}))
   device.position.set(0,1.5,.382);group.add(device)
  }
  if(device)device.visible=photo
  const w=phase===0?0:1
  for(let {hip,knee,ankle,shoulder,arm,k} of limbs){
   const a=Math.sin(phase)*k,b=Math.cos(phase)*k
   hip.rotation.x=a*.365-.087*w;knee.rotation.x=w*(.113+.51*Math.max(0,-b))
   ankle.rotation.x=-.55*(hip.rotation.x+knee.rotation.x)
   shoulder.rotation.x=photo?-1.15:-a*.33+.106;arm.rotation.x=photo?-1.42:-.289-.14*a;shoulder.rotation.z=photo?-.18*k:0
  }
  chest.rotation.y=.096*Math.sin(phase);head.rotation.y=-.07*Math.sin(phase)
  root.position.y=.029*Math.abs(Math.cos(phase))*w
 }
 return {group,pose}
}
