// The two mapped cliff points at Shuangta Mountain are about 21 m apart.
import * as T from 'three'
export const twin=[(117.79899-117.79)*111319.49*Math.cos(40.96*Math.PI/180),(40.96-40.95733)*111319.49]
export function pagodas(scene,height){
 const [x,z]=twin
 // Inferred talus and scrub below the two pillars, in four shared batches.
 let seed=64123
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const group=(geo,n)=>{
  const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial({flatShading:true}),n)
  mesh.count=0;scene.add(mesh);return mesh
 }
 const gravel=group(new T.DodecahedronGeometry(1,0),900),canopy=group(new T.IcosahedronGeometry(1,1),880)
 const bark=group(new T.CylinderGeometry(.11,.21,1,6),550),pine=group(new T.ConeGeometry(1,1,9),1650)
 const node=new T.Object3D()
 const part=(target,u,y,v,w,h,d,color,pitch=.03)=>{
  node.position.set(u,y,v);node.scale.set(w,h,d);node.rotation.set((random()-.5)*pitch,random()*6.28,random()*pitch)
  node.updateMatrix()
  target.setColorAt(target.count,new T.Color(color).multiplyScalar(.73+.43*random()))
  target.setMatrixAt(target.count++,node.matrix)
 }
 for(let i=0;i<870;i++){
  const angle=random()*6.28,r=10+random()**1.4*27
  const side=i%2===0?1:-1,u=x+5.5*side+r*Math.cos(angle),v=z+9.46*side+r*Math.sin(angle)
  const y=height(u,v),w=(.42+random()**2*1.73)*(1.37-.028*r)
  part(gravel,u,y+w*.08,v,w,w*(.35+random()*.6),w*.86,i%5===0?0x7c8154:0xb28864,.63)
 }
 for(let i=0;i<544;i++){
  const t=random()*Math.PI*2,r=14+random()**1.66*73,u=x+Math.cos(t)*r,v=z+Math.sin(t)*r
  if(Math.abs(v-z-(u-x)*.54)<1.8||Math.hypot(u-x-5.5,v-z-9.46)<11||Math.hypot(u-x+5.5,v-z+9.46)<11)continue
  const y=height(u,v),h=1.84+random()*Math.min(9,r*.197),size=h*.31
  part(bark,u,y+h*.26-.31,v,.89,h*.63,.88,0x563b27)
  if(Math.sin(u*.3+v*.42)>.25){
   for(let j=0;j<3;j++){
    const R=size*(1-.22*j)
    part(pine,u,y+h*(.5+.17*j),v,R,h*.49,R*.94,j===0?0x233d26:0x375b37,.11)
   }
  }else{
   part(canopy,u,y+h*.62,v,size,h*.35,size*1.14,i%3?0x49672e:0x728238,.46)
   if(i%2===0)part(canopy,u+.79*size,y+h*.76,v,size*.87,h*.29,size*.83,0x647d35,.37)
  }
 }
 for(const sign of [-1,1]){
  const a=x+sign*5.5,b=z+sign*9.46,y=height(a,b),h=sign===1?35:40
  const pillar=new T.CylinderGeometry(9.5,10.3,h+10,80,94)
  const p=pillar.attributes.position,colors=[]
  const {sin,cos,atan2,exp,abs,max,min}=Math
  const profile=sign>0?[1.24,1.17,1.066,.995,.921,.89,.955,.901,.922,.853,.813]:[1.32,1.18,1.046,.935,.886,.947,.919,.973,.93,.966,.84]
  const sample=q=>{
   const k=min(9,Math.floor(q*10)),u=q*10-k
   return profile[k]+(profile[k+1]-profile[k])*u*u*(3-2*u)
  }
  for(let i=0;i<p.count;i++){
   let X=p.getX(i),Z=p.getZ(i),Y=p.getY(i),q=max(0,min(1,Y/(h+10)+.5)),u=atan2(Z,X)
   const A=u+sign*1.9,e=Y+.24*sin(2*A+sign)+.14*cos(A*3.0-Y*.095)
   const joint=exp(-abs(sin(A*4+.031*Y+.27*cos(5*A)+.09*sin(Y*.38)))*11)
   const crack=exp(-abs(sin(9*A+.021*Y+sin(A*3)*.43))*17)
   const ledge=.6*sin(e*1.28+.72*sin(e*.62))+.32*cos(e*2.66+sin(3*A))+.17*sin(e*3.76+A)
   const roughness=sin(11*A+Y*.29)*cos(7*A-Y*.13)*.018+cos(21*A+.64*Y)*.008
   const r=sample(q)+.05*sin(3*A+.029*Y)+.03*cos(7*A)+.014*ledge+roughness-.076*joint-.033*crack
   const strata=.91+.064*ledge+.09*sin(e*.48+sign)+.07*cos(2*A+.17*Y)-.38*joint-.28*crack+.07*sin(e*2.42+.3*X)
   const paint=new T.Color(0xb76f50).lerp(new T.Color(0xd9a880),.43+.19*sin(e*.267+A)+.22*cos(2*A+Y*.054))
   if(q>.985)paint.set(0x776746)
   colors.push(...paint.multiplyScalar(strata).toArray())
   p.setXYZ(i,X*r+q*1.15+.45*sin(q*5.1),Y+.19*sin(Z*.47)+.13*cos(X*.42),Z*r*(.808+.028*sign))
  }
  pillar.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  pillar.computeVertexNormals()
  const m=new T.Mesh(pillar,new T.MeshLambertMaterial({vertexColors:true,flatShading:true}));m.position.set(a,y+h/2-5,b);scene.add(m)
  function part(w,t,u,c,r=1){
   let m=new T.Mesh(new T.CylinderGeometry(w*r,w,t,4),new T.MeshLambertMaterial({color:c,flatShading:true}))
   m.position.set(a+1,y+h+u+t/2,b);m.rotation.y=Math.PI/4;scene.add(m)
  }
  part(3.7,1.4,-.65,0x846b54)
  part(3.1,4.1,.72,0x845641,.81)
  for(let i=0;i<12;i++)part(3.122-i*.049,.071,.74+i*.338,0x613f2e)
  for(let k=0;k<3;k++)part(2.66+.21*k,.18,4.34+k*.17,0x83543d,1.06)
  for(let j=0;j<13;j++){
   const t=j*2.4+sign,r=4.16+Math.sin(j*8)*1.07
   const bush=new T.Mesh(new T.IcosahedronGeometry(.77+j%3*.26,0),new T.MeshLambertMaterial({color:j%2?0x55652e:0x455535}))
   bush.scale.set(1.38,.63+.41*Math.sin(j*3.53),1);bush.position.set(a+1+Math.sin(t)*r,y+h+.23,b+Math.cos(t)*r);scene.add(bush)
  }
  for(let i=0;i<5;i++){part(3.26-i*.41,.45,4.82+i*.82,0x604332,.87);part(2.61-i*.4,.4,5.27+i*.82,0xab7647)}
  for(let j=0;j<4;j++){
   const u=j*Math.PI/2
   const niche=new T.Mesh(new T.BoxGeometry(.71,1.44,.29),new T.MeshLambertMaterial({color:0x392719}))
   niche.position.set(a+1+Math.sin(u)*2.01,y+h+2.54,b+Math.cos(u)*2.01);niche.rotation.y=u;scene.add(niche)
  }
  for(let i=0;i<5;i++)part(1.22-i*.183,.102,8.92+i*.262,0x9c6438)
  for(let j=0;j<22;j++){
   const t=j*2.4,dist=9+Math.sin(t*3)*2.21
   const slab=new T.Mesh(new T.DodecahedronGeometry(1,0),new T.MeshLambertMaterial({color:j%2?0xa27555:0x794d35,flatShading:true}))
   slab.scale.set(2.2,4.3+Math.sin(t)*2.5,1.75)
   slab.position.set(a+Math.cos(t)*dist,y+1.4,b+Math.sin(t)*dist);scene.add(slab)
  }
  part(.76,1.5,8.85,0x66462e,.11)
 }
}
