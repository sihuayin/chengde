// Original vehicle meshes in metres, forward -Z. No external asset dependency.
import * as T from 'three'
import {GLTFExporter} from 'three/examples/jsm/exporters/GLTFExporter.js'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {writeFileSync} from 'node:fs'
globalThis.FileReader=class{async readAsArrayBuffer(blob){this.result=await blob.arrayBuffer();this.onloadend()}}
const scene=new T.Scene()
let pieces=[]
function part(g,c,k=0){
 if(g.index)g=g.toNonIndexed()
 g.deleteAttribute('uv')
 const n=g.attributes.position.count,a=new Uint8Array(3*n)
 for(let i=0;i<n;i++)a.set([c>>16,(c>>8)&255,c&255],3*i)
 g.setAttribute('color',new T.BufferAttribute(a,3,true))
 g.setAttribute('section',new T.BufferAttribute(new Float32Array(n).fill(k),1));pieces.push(g)
}
function mesh(name){
 let m=new T.Mesh(mergeGeometries(pieces),new T.MeshStandardMaterial({vertexColors:true,metalness:.23,roughness:.39,side:T.DoubleSide}))
 m.name=name;scene.add(m);pieces=[]
}
function box(x,y,z,w,h,l,c,k=0,tilt=0){part(new T.BoxGeometry(w,h,l).rotateX(tilt).translate(x,y,z),c,k)}
function shell(rows,c,k){
 const coords=[]
 for(let j=0;j<rows.length;j++){
  const [z,w,b,t]=rows[j]
  const p=[[0,t+.026],[.71*w,t+.018],[.94*w,t],[w,t-.067],[w*.992,b+.059],[.9*w,b],[0,b]]
  const r=p.concat(p.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
  coords.push(...r.flatMap(([x,y])=>[x,y,z]))
 }
 const ix=[]
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<12;i++){
  let a=j*12+i,b=j*12+(i+1)%12
  ix.push(a,b+12,b,a,a+12,b+12)
 }
 for(let j=1,t=(rows.length-1)*12;j<11;j++)ix.push(0,j,j+1,t,t+j+1,t+j)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(coords,3));g.setIndex(ix);g.computeVertexNormals();part(g,c,k)
}
const glass=0x19303c,black=0x192127,steel=0xb1bbc0
function wheel(X=0,Z=0,full=true){
 for(const [r,w,c,k] of [[.345,.237,0x14171b,2],[.237,.25,steel,5],[.211,.26,black,2],[.078,.28,steel,5]]){
  part(new T.CylinderGeometry(r,r,w,full?28:12).rotateZ(Math.PI/2).translate(X,.35,Z),c,k)
 }
 if(full)for(let i=0;i<9;i++)part(new T.BoxGeometry(.27,.04,.386).rotateX(Math.PI*i/9).translate(X,.35,Z),steel,5)
}
wheel();mesh('Wheel')
for(const name of ['Touring','Saloon','Taxi']){
 const suv=name==='Touring',red=suv?0xbb3522:name==='Taxi'?0xe5b742:0x738ca3,H=suv?1.64:1.43
 shell([[-2.27,.744,.337,.79],[-2.17,.88,.29,.92],[-1.79,.957,.265,.967],[-1.23,.956,.254,1.013],[.37,.95,.25,1.032],[1.6,.966,.27,1.048],[2.1,.921,.316,1.017],[2.215,.814,.346,.945]],red,0)
 shell([[-1.36,.878,.889,1.029],[-.65,.796,.928,H-.064],[-.356,.786,.925,H],[.76,.776,.94,H],[suv?1.48:1.05,.788,.951,H-.075],[suv?1.99:1.72,.852,.917,1.047]],glass,1)
 shell([[-.73,.729,H-.114,H-.043],[-.455,.778,H-.056,H+.03],[.76,.768,H-.043,H+.03],[suv?1.57:1.125,.757,H-.085,H-.019]],red,0)
 for(let s of [-1,1]){
  for(let j of [-1,1]){
   if(!suv)wheel(.865*s,1.424*j,false)
   part(new T.TorusGeometry(.382,.049,5,16,Math.PI).rotateY(Math.PI/2).translate(.946*s,.35,1.424*j),black,2)
  }
  box(.943*s,.298,0,.065,.122,2.04,black,2)
  box(.868*s,1.009,.15,.047,.025,2.86,steel,5)
  for(let z of [-.24,.723])box(.956*s,.864,z,.024,.044,.232,steel,5)
  for(let z of [.047,1.043])box(s*.804,(H+1)/2,z,.062,H-1,.119,black,2)
  box(.964*s,1.08,-.945,.269,.132,.187,red,0)
  box(.981*s,1.083,-.845,.194,.079,.015,steel,5)
  box(.62*s,.808,-2.225,.463,.116,.08,0xfff6d3,3)
  box(.636*s,.847,2.196,.458,.136,.086,0xc51a13,4)
  box(.852*s,.806,2.15,.036,.173,.14,0xf04528,4)
  box(.62*s,.875,2.246,.448,.032,.02,0xff774a,4)
  if(suv){
   box(.611*s,H+.077,.458,.057,.063,1.81,steel,5)
   box(.677*s,.4,2.194,.24,.117,.154,steel,5)
   box(.677*s,.398,2.276,.195,.078,.012,black,2)
   box(.82*s,1.276,1.729,.092,.706,.129,red,0,.821)
  }
 }
 box(0,.586,-2.245,1.09,.301,.083,black,2)
 for(let i=-3;i<=3;i++)box(0,.594+i*.037,-2.294,.998,.01,.014,steel,5)
 box(0,.371,2.205,1.56,.134,.134,black,2)
 box(0,.419,2.28,1.493,.024,.014,steel,5)
 box(0,.869,2.227,.862,.067,.034,0x84161a,4)
 box(0,.644,2.219,.538,.192,.04,black,2)
 box(0,.649,2.256,.491,.152,.039,0x21567a,6)
 if(suv){
  for(let i=-3;i<=3;i++)box(i*.062,.651,2.279,.037,.061,.009,0xa6c9d7,5)
  box(0,H-.006,1.571,1.565,.078,.265,red,0)
  box(0,H-.057,1.69,.71,.028,.041,0xe1331d,4)
  box(-.144,1.116,1.962,.686,.032,.035,black,2)
  for(let i=1;i<6;i++)box(0,1.04+i*.081,2.012-i*.077,1.39,.005,.016,0x48585b,1)
 }
 if(name==='Taxi'){
  box(0,H+.153,.087,.736,.191,.32,0xffdc7b,3)
  for(let s of [-1,1])box(s*.955,.715,0,.019,.169,2.21,0x227063,1)
 }
 mesh(name)
}
const bytes=await new GLTFExporter().parseAsync(scene,{binary:true})
writeFileSync('fleet81.glb',new Uint8Array(bytes))
console.log('GLB',bytes.byteLength,scene.children.map(m=>[m.name,m.geometry.attributes.position.count/3]))
