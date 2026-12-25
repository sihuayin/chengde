import * as T from 'three'
import {common} from '../environment/shaders.js'
import {rockMaterial,cliffScan} from '../environment/rockMaterial.js'
// A shared eroded stone, instanced along steep contour tangents.
export function cliffs140(scene,height,U){
 let seed=41253
 const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const geo=new T.DodecahedronGeometry(1,0),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  p.setXYZ(i,x*(.91+.1*Math.sin(y*8+z*5)),y+.08*x,z+.11*Math.cos(x*14+y))
 }
 geo.computeVertexNormals()
 const mat=new T.ShaderMaterial({uniforms:U,vertexShader:`
 varying vec3 a,N,P;
 void main(){
  mat3 m=mat3(instanceMatrix);
  P=(instanceMatrix*vec4(position,1.)).xyz;
  N=normalize(m*(normal/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]))));
  a=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:common+rockMaterial+cliffScan+`
 varying vec3 a,N,P;
 void main(){
  vec3 n=normalize(N),micro;
  float footprint=max(length(dFdx(P)),length(dFdy(P)));
  vec3 c=sandstone(P,n,a,footprint,.85,micro);
  if(quality>.5)c=cliffFinish(P,n,micro,c,footprint);
  c=mix(c,vec3(.91,.93,.94),snow()*smoothstep(.15,.88,n.y));
  gl_FragColor=vec4(haze(lighting(c,max(0.,dot(micro,sun)),shadow(P+n*.33)),P),1.);
 }`})
 const cells=new Map(),m=new T.Object3D()
 for(let k=0;k<8500;k++){
  const x=random()*9500-4750,z=random()*8200-5200,y=height(x,z)
  if(y<105||Math.hypot(x-2692,z+1907)<37)continue
  const dx=height(x+8,z)-height(x-8,z),dz=height(x,z+8)-height(x,z-8),r=Math.hypot(dx,dz)
  if(r<9.4)continue
  const key=Math.floor(x/1550)*30+Math.floor(z/1550),a=Math.atan2(dx,dz)
  if(!cells.has(key))cells.set(key,[])
  for(let j=0;j<12;j++){
   let slab=j<4,along=(random()-.5)*(slab?5:26),down=slab?j*3.1:13+random()*16
   const u=x+(along*dz-down*dx)/r,v=z-(along*dx+down*dz)/r
   const s=slab?2.32+random()*1.65:.16+random()**3*1.22
   m.position.set(u,height(u,v)-s*.12,v);m.rotation.set(.15,a+random()*.2-.1,.11*random())
   m.scale.set(s*(slab?3.2:1.35),s*.8,s*1.21);m.updateMatrix()
   cells.get(key).push([m.matrix.clone(),new T.Color([0xa06e53,0x895c47,0xb48668,0x977964][Math.floor(random()*4)]).convertLinearToSRGB()])
  }
 }
 const meshes=[]
 for(const batch of cells.values()){
  const o=new T.InstancedMesh(geo,mat,batch.length)
  batch.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)})
  o.computeBoundingSphere();scene.add(o);meshes.push(o)
 }
 return p=>{for(const o of meshes)o.visible=o.boundingSphere.distanceToPoint(p)<[1100,2250,4030][U.quality.value]}
}
