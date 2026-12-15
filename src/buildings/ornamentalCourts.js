// Interpretive craft details, in local metres. No surveyed ornament positions.
import * as T from 'three'
export function courts({box,line,quad,drum,height,scene,placeLamp,plaque,roof,flush,water}){
 const {sin,cos,PI}=Math,stone=0xd7c6a6,deep=0x72271b,metal=0xdfa33e
 function finial(x,y,z,k){
  let p=y
  for(const [a,b,h,c] of [[.88,1,.31,0x866445],[.89,.5,.51,metal],[.32,.96,.62,metal],[.96,.44,.79,0xf3bc56],[.39,.09,1.6,metal]]){
   drum(x,p,z,a*k,b*k,h*k,10,c,5);p+=h*k
  }
 }
 function lantern(x,y,z){
  drum(x,y,z,.17,.072,.4,6,metal,3)
  drum(x,y+.38,z,.18,.46,.31,8,0xc53018)
  drum(x,y+.68,z,.46,.4,.55,8,0xe64621)
  drum(x,y+1.23,z,.42,.21,.19,8,metal,5)
  drum(x,y+1.4,z,.062,.062,.67,5,deep)
  placeLamp(x,y+.83,z)
 }
 for(let j=0;j<7;j++){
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
   lantern(a+s*10.46,y+4.46,front+1.48)
   for(let i=0;i<5;i++){
    const x=a+s*(4+i*2.39)
    box(x,y+5.45,front+.29,2.28,.45,.3,0x155357)
    for(let t of [-1,1])line([x-1.04,y+5.69,front+.48],[x,y+5.69+t*.179,front+.48],.07,.057,metal)
    box(x,y+5.55,front+.49,.22,.26,.088,0xb43d2b)
   }
  }
 }
 for(const s of [-1,1]){
  let x=-361+s*19.4,z=1.5,y=height(x,z)
  drum(x,y-1,z,.51,.28,6.2,8,0x792d1c)
  line([x-1.48,y+4.91,z],[x+1.48,y+4.91,z],.23,.24,deep)
  for(const u of [-1,1])lantern(x+u*1.13,y+2.84,z)
  finial(x,y+5.2,z,.54)
 }
 flush()
 // Covered central bay of the garden crossing. Two arch spandrels follow its curved path.
 for(let i=0;i<26;i++){
  const at=(i,v,h)=>[-156+i*3.12,7.2+1.72*sin(i*PI/26)+h,-799-3.4*sin(i*.235)+v]
  for(let s of [-1,1]){
   const q=i=>-3.11+1.99*sin(PI*(i%13)/13)
   quad(at(i,s*2.24,-.39),at(i+1,s*2.24,-.39),at(i+1,s*2.24,q(i+1)),at(i,s*2.24,q(i)),0xa59479,7)
   line(at(i,s*2.27,q(i)),at(i+1,s*2.27,q(i+1)),.34,.26,stone)
   if(i>=10&&i<=16){
    box(...at(i,s*2.16,0),.22,3.63,.22,deep)
    if(i<16)line(at(i,s*2.16,3.57),at(i+1,s*2.16,3.57),.4,.39,0x34605b)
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
 // Recessed centres and irregular raised margins keep neighbouring pads distinct.
 const leaf=new T.RingGeometry(.015,1,24,3,.16,5.88).rotateX(-PI*.5)
 const pos=leaf.attributes.position
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=pos.getZ(i),r=Math.hypot(x,z),a=Math.atan2(x,z)
  pos.setY(i,r*r*(.038+.017*Math.sin(a*5)+.009*Math.cos(a*9))-.015)
 }
 leaf.computeVertexNormals()
 const pads=new T.InstancedMesh(leaf,new T.MeshLambertMaterial({side:T.DoubleSide}),1300)
 const petals=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshLambertMaterial(),3600)
 pads.count=petals.count=0
 const o=new T.Object3D(),C=new T.Color()
 function put(mesh,x,y,z,a,b,w,h,l,c){
  o.position.set(x,y,z);o.rotation.set(a,b,0,'YXZ');o.scale.set(w,h,l);o.updateMatrix()
  mesh.setMatrixAt(mesh.count,o.matrix);mesh.setColorAt(mesh.count++,C.setHex(c).convertLinearToSRGB())
 }
 const wh=z=>3.12-.00265*z
 for(let [X,Z] of [[-52,-766],[-68,-748],[-61,-779],[20,-827],[15,-854],[-205,-739],[-107,-713],[-108,-686],[-166,-654],[-52,-799]]){
  for(let k=0;k<122;k++){
   const x=X+16*(rand()-.5),z=Z+9*(rand()-.5),y=wh(z)+.052+rand()*.095
   if(!wet(x,z))continue
   let r=.19+rand()*.28
   put(pads,x,y,z,rand()*.34,rand()*6.28,r,1,r*.91,[0x597f46,0x467347,0x8f9f50,0x537849][k%4])
   if(k%7)continue
   const h=.32+rand()*.51
   box(x,y-.28,z,.026,h+.29,.026,0x46733f)
   for(let j=0;j<12;j++){
    const a=j*PI/3+(j>5?.5:0),d=j>5?.054:.119
    put(petals,x+sin(a)*d,y+h,z+cos(a)*d,j>5?.36:.95,a,.064,.148,.038,j>5?0xffdada:k%2?0xed86a4:0xffb1bb)
   }
   put(petals,x,y+h+.072,z,0,0,.065,.063,.065,0xffb94a)
  }
 }
 const stalks=flush();scene.add(pads,petals)
 // Small roofed skiff travelling on a closed track in open water.
 const skiff=new T.Group()
 function piece(x,y,z,w,h,d,c,a=0){
  const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshLambertMaterial({color:new T.Color(c).convertLinearToSRGB()}))
  m.position.set(x,y,z);m.rotation.z=a;skiff.add(m)
 }
 piece(0,.11,0,2.46,.61,7.44,0x844325)
 for(let s of [-1,1]){
  piece(0,.18,s*3.89,1.77,.48,.51,0xd69b50)
  piece(s*1.22,.54,0,.13,.31,7.46,0x64372a)
  for(let j=-1;j<=1;j++)piece(s*1.01,1.43,j*2.18,.13,2.21,.14,0x963622)
  piece(s*.69,2.63,0,1.57,.18,5.33,0x325657,-s*.31)
  piece(s*1.02,1.01,0,.13,.11,4.63,metal)
 }
 piece(0,2.93,0,.17,.17,5.77,0x543832)
 scene.add(skiff)
 return (t,season,p)=>{
  const near=Math.hypot(p.x+80,p.z+780,p.y)<920
  stalks.visible=pads.visible=petals.visible=near&&season>.37&&season<1.69
  skiff.visible=near&&season<2.65&&Math.hypot(p.x-skiff.position.x,p.z-skiff.position.z,p.y-skiff.position.y)>5
  const a=t*.057,z=-781+27*sin(a)
  skiff.position.set(-18+11*cos(a),wh(z)+.054*sin(t*1.8),z)
  skiff.rotation.set(.018*sin(2*t),Math.atan2(-11*sin(a),27*cos(a)),.035*cos(t*1.47),'YXZ')
 }
}
