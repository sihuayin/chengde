import * as T from 'three'
import {common} from '../environment/shaders.js'
// Small instanced clusters. Only upload the river reach near the viewer.
export function shallows(scene,U,places){
 let seed=32031
 const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const pos=[],index=[],color=[]
 for(let j=0;j<48;j++){
  const a=j*2.4,b=r()**.5*2.15,x=b*Math.sin(a),z=b*Math.cos(a),h=.11+r()*.61
  const push=(u,y,v,c)=>{pos.push(x+u,y,z+v);color.push(...c)}
  const i=pos.length/3
  if(j<20){
   const s=r()*.47+.16
   for(let k=0;k<7;k++){
    const dx=Math.sin(k*.898),dz=Math.cos(k*.898),t=.25+r()*.18
    push(dx*s,-.23,dz*s*.71,[t,t*.94,t*.75])
    push(dx*s*.69,s*.34*r(),dz*s*.54,[t+.16,t+.12,t+.06])
    const l=i+k*2,n=i+((k+1)%7)*2
    index.push(l,n,n+1,l,n+1,l+1,l+1,n+1,i+14)
   }
   push(.04,s*.38,.03,[.52,.47,.36])
  }else{
   for(let k=0;k<5;k++){
    let t=k*1.257,dx=Math.cos(t),dz=Math.sin(t),v=h*(.63+r())
    push(-.047*dx,-.16,-.047*dz,[.15,.23,.13])
    push(.047*dx,-.16,.047*dz,[.24,.31,.09])
    push(.34*dz,v,-.34*dx,[.49,.58,.18])
    index.push(i+k*3,i+k*3+1,i+k*3+2)
   }
  }
 }
 const g=new T.InstancedBufferGeometry(),roots=new T.InstancedBufferAttribute(new Float32Array(640*3),3)
 g.setIndex(index);g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('tint',new T.Float32BufferAttribute(color,3));g.setAttribute('base',roots)
 const m=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,
 vertexShader:`attribute vec3 tint,base; varying vec3 c,P;uniform float clockT;
 void main(){
  float a=base.x*.57;vec3 v=position;
  if(base.z< -670.&&base.z> -975.&&base.x> -349.&&base.x<99.){
   v*=.51+.21*sin(a*3.2);
   v.y+=.062;
  } v.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*v.xz;
  if(tint.g>tint.r)v.x+=.139*sin(a+clockT*2.6)*max(v.y,0.);
  P=v+base;c=tint;gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:common+`varying vec3 c,P;
 void main(){
  vec3 a=mix(c,vec3(.64,.43,.19),autumn()*.75*step(c.r,c.g));
  a=mix(a,vec3(.76,.84,.89),snow()*.84);
  gl_FragColor=vec4(haze(lighting(a,.51,shadow(P)),P),1.);
 }`}))
 scene.add(m);m.frustumCulled=false
 const last=new T.Vector3(1e6,0,0)
 return p=>{
  if(last.distanceToSquared(p)<36)return
  last.copy(p);let count=0
  for(let [x,z] of places){
   const y=3.04-.00265*z
   if((p.x-x)**2+(p.z-z)**2+(p.y-y)**2>490**2)continue
   roots.setXYZ(count++,x,y,z)
   if(count===640)break
  }
  m.visible=count>0;g.instanceCount=count;roots.needsUpdate=true
 }
}
