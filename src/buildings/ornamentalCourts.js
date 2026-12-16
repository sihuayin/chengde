// Interpretive craft details, in local metres. No surveyed ornament positions.
import * as T from 'three'
import {architecturalLight,dressedFoundation,paintedPost,paintedBracket} from '../core/surfaceKinds.js'
import {bridgePoint,bridgeBays} from './gardenBridge.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export function courts({box,line,quad,drum,height,scene,placeLamp,plaque,roof,flush,water}){
 const {sin,cos,PI}=Math,stone=0xd7c6a6,deep=0x72271b,metal=0xdfa33e
 function finial(x,y,z,k){
  let p=y
  for(const [a,b,h,c] of [[.88,1,.31,0x866445],[.89,.5,.51,metal],[.32,.96,.62,metal],[.96,.44,.79,0xf3bc56],[.39,.09,1.6,metal]]){
   drum(x,p,z,a*k,b*k,h*k,10,c,5);p+=h*k
  }
 }
 function lantern(x,y,z){
  drum(x,y,z,.17,.072,.4,6,metal,5)
  drum(x,y+.38,z,.18,.46,.31,8,0xc53018,architecturalLight)
  drum(x,y+.68,z,.46,.4,.55,8,0xe64621,architecturalLight)
  drum(x,y+1.23,z,.42,.21,.19,8,metal,5)
  drum(x,y+1.4,z,.062,.062,.67,5,deep)
  placeLamp(x,y+.83,z,.96)
 }
 for(let j=1;j<7;j++){
  const a=-362,b=-54-38*j,y=height(a,b),front=b+(j?6.5:9)
  // Hand-laid limestone paving, brass edging and openwork timber screens.
  for(let s of [-1,1]){
   for(let i=0;i<10;i++){
    let z=front+4+i*1.58,x=a+s*12.2
    const q=(u,v)=>[u,height(u,v)+.132,v]
    let l=x-7,r=x+7
    quad(q(l,z),q(r,z),q(r,z+1.556),q(l,z+1.556),[0xb6a996,0xb7ac9a,0xc3b8a4][(i+j)%3],7)
    if(i%3===1){
     box(a+19.67*s,height(a+19.67*s,z)+.31,z,.16,2.82,3.86,deep)
     for(let t=-3;t<=3;t++)box(a+19.45*s,height(a+19.67*s,z)+.74,z+t*.43,.21,1.86,.07,0xb46c32)
     for(let t=0;t<5;t++)box(a+19.45*s,height(a+19.67*s,z)+.74+t*.45,z,.23,.068,3.47,0xc68641)
    }
   }
   for(let i=0;i<6;i++){
    const x=a+s*4.72,z=front+1.1+i*.56,h=y+.94-i*.155
    box(x,h-.42,z,.54,.5,.58,stone)
    if(i%2===0||i===5){drum(x,h,z,.13,.13,1,8,stone);drum(x,h+.96,z,.2,.061,.33,8,stone)}
    if(i<5)for(let dy of [.36,.96])line([x,h+dy,z],[x,h+dy-.155,z+.56],.143,.148,stone)
   }
   if(j>0)lantern(a+s*10.46,y+4.46,front+1.48)
   if(j>0)for(let i=0;i<5;i++){
    const x=a+s*(4+i*2.39)
    box(x,y+5.45,front+.29,2.28,.45,.3,0x155357)
    for(let t of [-1,1])line([x-1.04,y+5.69,front+.48],[x,y+5.69+t*.179,front+.48],.07,.057,metal)
    box(x,y+5.55,front+.49,.22,.26,.088,0xb43d2b)
   }
  }
 }
 flush()
 // Covered central bay of the garden crossing. Two arch spandrels follow its curved path.
 for(let i=0;i<bridgeBays;i++){
  const at=bridgePoint
  for(let s of [-1,1]){
   const q=i=>-3.11+1.99*sin(PI*(i%13)/13)
   quad(at(i,s*2.24,-.39),at(i+1,s*2.24,-.39),at(i+1,s*2.24,q(i+1)),at(i,s*2.24,q(i)),0xa59479,dressedFoundation)
   line(at(i,s*2.27,q(i)),at(i+1,s*2.27,q(i+1)),.34,.26,stone)
   if(i>=10&&i<=16){
    box(...at(i,s*2.16,0),.22,3.63,.22,deep,paintedPost)
    if(i<16)line(at(i,s*2.16,3.57),at(i+1,s*2.16,3.57),.4,.39,0x34605b,paintedBracket)
   }
  }
 }
 roof(-115.44,12.6,-799.2,23,7.6,2.7,0x495451)
 for(let s of [-1,1])lantern(-115+s*8.85,10.34,-795.97)
 // Gilt ridge ornaments, parasols and bells on three temple groups.
 for(const [x,z,y,w] of [[-1008,-3630,161,23],[-357,-3245,97.3,27],[502,-3910,height(502,-3910)+26.3,25]]){
  const l=x===-1008?21:x===-357?18:19
  for(const s of [-1,1]){
   finial(x+s*(w-l*.96)*.5,y+l*.36-.23,z,.72)
   for(const t of [-1,1]){
    let a=x+s*(w*.5+1.94),b=z+t*(l*.5+1.92),h=y+l*.072
    drum(a,h-1.1,b,.48,.13,.62,8,0xc0893d,5)
    drum(a,h-.55,b,.06,.06,.72,5,metal)
    finial(a,h,b,.53)
   }
  }
 }
 for(const [x,z,y,w] of [[-1008,-3591.5,151.4,46],[-357,-3224,85.5,29]]){
  for(let j=-8;j<=8;j++){
   let u=x+w*j/8.3
   box(u,y,z,1.44,.61,.88,0xb06b2e,5)
   box(u,y-.51,z,.69,.54,.93,0x783329)
   for(const s of [-1,1])box(u+s*.49,y-.44,z,.13,.42,1,metal,5)
  }
  for(let s of [-1,1])finial(x+s*(w-1),y+2.92,z-1.45,1.24)
 }
 for(let s of [-1,1])for(let i=0;i<4;i++){
  const x=502+s*15,z=-3886+i*13,y=height(x,z)
  drum(x,y-.4,z,1.23,.84,1.36,8,stone)
  drum(x,y+.96,z,.58,.42,4.04,8,0xb37742,5)
  for(let j=0;j<5;j++)drum(x,y+4.9+j*.37,z,1.1-.13*j,.83-.13*j,.31,8,metal,5)
  finial(x,y+6.75,z,.46)
 }
 flush()
 // Clip flower beds to the mapped water polygon, including its islands.
 const wet=(x,z)=>water.some(poly=>poly.reduce((inside,r)=>{
  for(let j=0,i=r.length-1;j<r.length;i=j++){
   const [a,b]=r[i],[c,d]=r[j]
   if((b>z)!=(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside
  }return inside
 },false))
 let seed=7261
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Raised leaf margins and tapered, cupped petals hold detail at water level.
 const leaf=new T.RingGeometry(.013,1,30,5,.10,5.95).rotateX(-PI*.5)
 const pos=leaf.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z),a=Math.atan2(x,z)
  const veins=Math.cos(a*12+.55*r)
  pos.setY(i,r*r*(.045+.023*Math.sin(a*5)+.014*Math.cos(a*9))-.018+.005*veins*r)
 }
 leaf.computeVertexNormals()
 const petal=new T.SphereGeometry(1,8,6)
 const skin=petal.attributes.position,gradient=[]
 for(let i=0;i<skin.count;i++){
  const x=skin.getX(i),y=skin.getY(i),z=skin.getZ(i)
  skin.setXYZ(i,x*(.87-.27*y),y,z*.78+.69*y*y+.66*y)
  const tip=Math.max(0,y)
  gradient.push(1.,.88-.21*tip,.83-.07*tip)
 }
 petal.setAttribute('color',new T.Float32BufferAttribute(gradient,3))
 petal.computeVertexNormals()
 const pads=new T.InstancedMesh(leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),1300)
 const petals=new T.InstancedMesh(petal,new T.MeshLambertMaterial({vertexColors:true}),3600)
 const centres=new T.InstancedMesh(new T.SphereGeometry(1,8,5),new T.MeshLambertMaterial(),200)
 pads.count=petals.count=centres.count=0
 const o=new T.Object3D(),C=new T.Color()
 function put(mesh,x,y,z,a,b,w,h,l,c){
  o.position.set(x,y,z);o.rotation.set(a,b,0,'YXZ');o.scale.set(w,h,l);o.updateMatrix()
  mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,C.setHex(c).convertLinearToSRGB())
 }
 const wh=z=>3.12-.00265*z
 const padsPalette=[0x567349,0x436940,0x819053,0x587943,0x386747]
 for(let [X,Z] of [[-52,-766],[-68,-748],[-61,-779],[20,-827],[15,-854],[-205,-739],[-107,-713],[-108,-686],[-166,-654],[-52,-799]]){
  for(let k=0;k<122;k++){
   const x=X+16*(rand()-.5),z=Z+9*(rand()-.5),y=wh(z)+.041+rand()*.112
   if(!wet(x,z))continue
   const r=.15+rand()*.39
   put(pads,x,y,z,rand()*.25,rand()*6.28,r,1,r*.91,padsPalette[k%5])
   if(k%7)continue
   const h=.27+rand()*.55,turn=rand()*6.28
   box(x+.064,y-.17,z-.028,.024,h+.17,.024,0x4f693e)
   for(let row=0;row<2;row++){
    const n=row===0?8:6,d=row===0?.109:.057,tilt=row===0?.93:.47
    for(let j=0;j<n;j++){
     const a=turn+j*2*PI/n+row*.47
     put(petals,x+.064+sin(a)*d,y+h,z-.028+cos(a)*d,tilt,a,.061,.136,.037,
      row===0?k%2?0xf4a9bc:0xe68ba9:0xffdfda)
    }
   }
   put(centres,x+.064,y+h+.071,z-.028,0,turn,.056,.061,.056,0xffcb67)
  }
 }
 // Blades cluster on the shallows, leaving the navigated bridge and its approaches clear.
 const reeds=[]
 for(const poly of water)for(const ring of poly)for(let i=0;i<ring.length;i++){
  const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length],length=Math.hypot(u-x,v-z)
  if(z> -690||z< -899||x< -225||x>72||length<.7)continue
  for(let d=1;d<length;d+=2.7){
   const px=x+(u-x)*d/length,pz=z+(v-z)*d/length
   if(Math.abs(pz+800)<7&&px>-164&&px< -63||rand()>.49)continue
   for(let j=0;j<7;j++){
    const a=rand()*2*PI,r=rand()*1.09
    const bx=px+r*sin(a),bz=pz+r*cos(a)
    if(!wet(bx,bz))continue
    const y=wh(bz),h=.28+rand()*.64,w=.052+rand()*.048,dx=.27*sin(a),dz=.27*cos(a)
    const points=[[bx-w,y-.04,bz],[bx+w,y-.04,bz],[bx+dx*.49+w*.5,y+h*.63,bz+dz*.49],[bx+dx*.49-w*.5,y+h*.63,bz+dz*.49]]
    reeds.push([points,[bx+dx,y+h,bz+dz],padsPalette[(i+j)%padsPalette.length]])
   }
  }
 }
 const stalks=flush()
 for(const [points,tip,colour] of reeds){
  quad(...points,colour)
  quad(points[3],points[2],tip,tip,colour)
 }
 const shorePlants=flush()
 scene.add(pads,petals,centres)
 // Small roofed skiff travelling on a closed track in open water.
 const skiff=new T.Group(),parts=new Map()
 function part(geometry,colour){
  if(!parts.has(colour))parts.set(colour,[])
  parts.get(colour).push(geometry)
 }
 function piece(x,y,z,w,h,d,c,a=0){
  part(new T.BoxGeometry(w,h,d).rotateZ(a).translate(x,y,z),c)
 }
 const hull=new T.BufferGeometry(),hullVertices=[],hullIndices=[]
 // Tapered bow and stern. Successive strips model the chine and timber gunwale.
 for(let i=0;i<=18;i++){
  const t=i/9-1,z=t*4.32,beam=1.12*(1-.91*t**4),rise=.55*t**4
  hullVertices.push(-beam,.49+rise,z,-beam*.83,-.06+rise,z,beam*.83,-.06+rise,z,beam,.49+rise,z)
  if(i<18)for(let j=0;j<3;j++){
   const a=i*4+j
   hullIndices.push(a,a+1,a+5,a,a+5,a+4)
  }
  if(i<18)for(const side of [-1,1]){
   const q=(i+1)/9-1,d=q*4.32,b=1.12*(1-.91*q**4)
   const w=Math.hypot(d-z,b-beam)
   const edge=new T.BoxGeometry(.10,.104,w)
   edge.rotateY(Math.atan2(side*(b-beam),d-z)).translate(side*(beam+b)*.5,.51+.275*(q**4+t**4),.5*(d+z))
   part(edge,0x51382d)
  }
 }
 hull.setAttribute('position',new T.Float32BufferAttribute(hullVertices,3))
 hull.setIndex(hullIndices);hull.computeVertexNormals()
 const timber=new T.MeshLambertMaterial({color:new T.Color(0x80563c).convertLinearToSRGB(),side:T.DoubleSide})
 skiff.add(new T.Mesh(hull,timber))
 for(let i=-5;i<=5;i++)piece(0,.28,i*.61,2.08-1.09*(i/5)**4,.12,.57,0x886444)
 for(const s of [-1,1]){
  for(let j=-1;j<=1;j++)piece(s*.91,1.48,j*2.06,.103,2.12,.135,0x714134)
  piece(s*.96,1.06,0,.10,.09,4.57,0x634935)
  piece(s*.68,2.59,0,1.50,.16,5.18,0x3f5c52,-s*.31)
  piece(s*1.41,2.35,0,.12,.16,5.21,0x55483a)
  for(let j=-5;j<=5;j++)piece(s*.71,2.66,j*.458,1.50,.065,.055,0x596e5b,-s*.31)
 }
 for(const v of [-1.86,1.86])piece(0,.55,v,1.82,.105,.38,0x61462f)
 piece(0,2.89,0,.141,.125,5.36,0x534539)
 for(const [colour,geometries] of parts){
  const material=new T.MeshLambertMaterial({color:new T.Color(colour).convertLinearToSRGB()})
  skiff.add(new T.Mesh(mergeGeometries(geometries),material))
 }
 scene.add(skiff)
 return (t,season,p)=>{
  const near=Math.hypot(p.x+80,p.z+780,p.y)<920
  stalks.visible=pads.visible=petals.visible=centres.visible=near&&season>.37&&season<1.69
  shorePlants.visible=near&&season<2.66
  const a=t*.057,z=-777+26*sin(a)
  skiff.position.set(-8+12*cos(a),wh(z)+.054*sin(t*1.8),z)
  skiff.rotation.set(.018*sin(2*t),Math.atan2(-12*sin(a),26*cos(a)),.035*cos(t*1.47),'YXZ')
  skiff.visible=near&&season<2.65&&Math.hypot(p.x-skiff.position.x,p.z-skiff.position.z,p.y-skiff.position.y)>5
 }
}
