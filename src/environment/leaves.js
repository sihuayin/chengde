const {cos,sin}=Math
import * as T from 'three'
import {common} from './shaders.js'
import {jinshanMeadow} from './jinshanMeadow.js'
// Tapered twigs, sprays of leaves and meadow grass. Each crown shares one mesh.
export function foliage(scene,U,batches,height,road){
 let seed=75292
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const vert=`
 attribute vec4 root;attribute vec3 tint;attribute float kind;
 uniform float gust,clockT,weather,season;
 varying vec3 Albedo,P;varying float typ,meadow,bladeHeight;
 void main(){
  typ=kind;
  meadow=kind>1.5&&kind<2.5&&root.x>=24.&&root.x<=82.&&root.z>=-890.&&root.z<=-810.?1.:0.;
  bladeHeight=position.y;
  vec3 p=position;
  if(kind>1.5&&kind<2.5&&root.x>=24.&&root.x<=82.&&root.z>=-890.&&root.z<=-810.)p.xz*=1.55;
  float t=root.x+root.z*.32;
  float w=sin(t);
  mat2 r=mat2(cos(t),w,-w,cos(t));
  if(kind>4.5&&abs(season-2.)>.7)p.y-=1.;
  p.xz=r*p.xz;
  if(kind<3.5)p.x+=(.068+.057*gust)*p.y*p.y*sin(clockT*1.74+root.z*.11+position.x*2.);
  if(typ>1.5)p.y*=1.-max(0.,season-2.)*.84;
  P=root.xyz+p*root.w;
  Albedo=color*mix(tint,vec3(1.),step(2.5,kind));
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
 const frag=common+`
 varying vec3 Albedo,P;varying float typ,meadow,bladeHeight;
 void main(){
  vec3 n=normalize(cross(dFdx(P),dFdy(P)));
  float seed=hash(floor(Albedo.rg*157.));
  vec3 c=Albedo;
  if(typ<2.5){
   c=mix(c,mix(vec3(.54,.72,.24),vec3(.945,.724,.731),smoothstep(.88,.91,seed)),spring()*.68);
   c=mix(c,mix(vec3(.59,.195,.024),vec3(.94,.63,.103),seed),autumn()*.87);
   c=mix(c,vec3(.81,.862,.886),snow()*smoothstep(-.2,.43,n.y));
  }
  if(meadow>.5)c*=mix(.81,1.025,smoothstep(.015,.37,bladeHeight));
  vec3 col=lighting(c,.31+.69*abs(dot(n,sun)),shadow(P+vec3(0.,.58,0.)));
  gl_FragColor=vec4(haze(col,P),1.);
 }`
 const mat=new T.ShaderMaterial({vertexShader:vert,fragmentShader:frag,uniforms:U,side:T.DoubleSide,vertexColors:true})
 function build(type,max){
  const g=new T.InstancedBufferGeometry(),pos=[],rgb=[],kind=[]
  function tri(a,b,c,s,t){
   pos.push(...a,...b,...c)
   for(let i=0;i<3;i++){rgb.push(...s);kind.push(t)}
  }
  if(type===1){
   for(let i=0;i<12;i++){
    const a=2.4*i,r=.19+rnd()*.7,x=cos(a)*r,z=sin(a)*r
    if(i%3===0){
     const h=.23+rnd()*.22
     tri([x-.014,0,z],[x+.014,0,z],[x+.06,h,z],[.22,.365,.137],3)
     for(let j=0;j<6;j++){
      const v=1.047*j,pt=k=>[x+.06+.069*cos(k),h+.036,z+.069*sin(k)]
      tri([x+.06,h,z],pt(v),pt(v+.85),i%2?[.97,.702,.16]:[.93,.825,.718],3)
     }
    }else{
     const stone=i%2===0
     for(let j=0;j<5;j++){
      const pt=k=>[x+.117*cos(k),.009,z+.061*sin(k)]
      tri(pt(j*1.257),pt((j+1)*1.257),[x,stone?.126:.025,z],stone?[.49,.417,.342]:[.639,.347,.106],stone?4:5)
     }
    }
   }
  }else for(let i=0;i<29;i++){
   const x=rnd()-.5,z=rnd()-.5,y=.12+rnd()*.36,a=rnd()*6.28,t=.18*sin(a)
   const u=[x-.013,0,z],v=[x+.015,0,z],tip=[x+t,y,z+.069],h=[x+t*.28,y*.56,z+.025]
   tri(u,v,h,[.743,.961,.656],2);tri(v,[h[0]+.017,h[1],h[2]],tip,[1.28,1.17,.92],2)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setAttribute('kind',new T.Float32BufferAttribute(kind,1))
  const roots=new T.InstancedBufferAttribute(new Float32Array(max*4),4),tints=new T.InstancedBufferAttribute(new Float32Array(max*3),3)
  g.setAttribute('root',roots);g.setAttribute('tint',tints)
  const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;scene.add(mesh)
  return {g,roots,tints,mesh,max}
 }
 const sprays=build(1,244),grass=build(2,3400),last=new T.Vector3(1e5,0,0)
 const flakes=new T.BufferGeometry(),v=[]
 for(let j=0;j<510;j++)v.push(rnd(),rnd(),rnd())
 flakes.setAttribute('position',new T.Float32BufferAttribute(v,3))
 const leaves=new T.Points(flakes,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`
  uniform float clockT,season;
  varying float fade,tone,angle;
  void main(){
   float t=clockT*(.57+position.x*.42);
   vec3 pos=vec3(position.x*46.-23.+sin(t*2.3+position.z*311.)*.81,mod(position.y*12.-t,12.)-2.5,position.z*46.-23.+sin(t*1.13)*1.55);
   vec4 q=viewMatrix*vec4(pos+cameraPosition,1.);
   gl_Position=projectionMatrix*q;gl_PointSize=clamp(49./max(1.,-q.z),1.8,23.);
   fade=max(0.,1.-abs(season-2.))*smoothstep(-2.4,-1.4,pos.y)*(1.-smoothstep(9.,11.,pos.y))*.93;
   tone=position.x;angle=t*4.+position.z*73.;
  }`,fragmentShader:`
  varying float fade,tone,angle;
  void main(){
   vec2 p=gl_PointCoord-.5;
   p=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*p;
   if(abs(p.x)*2.+abs(p.y)>.49)discard;
   gl_FragColor=vec4(mix(vec3(.68,.24,.063),vec3(.98,.694,.18),tone),fade);
  }`}))
 leaves.frustumCulled=false;scene.add(leaves)
 let lastTier=-1
 return (p,tier)=>{
  leaves.visible=U.season.value>1.33&&U.season.value<2.67&&tier>0&&sprays.g.instanceCount>1&&p.y-height(p.x,p.z)<10
  if(lastTier===tier&&p.distanceToSquared(last)<13)return
  last.copy(p);lastTier=tier
  let n=0,m=0
  const x0=Math.floor(p.x/768),z0=Math.floor(p.z/768)
  const near=[21,48,67][tier]
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const pair=batches.get((x0+i)+'_'+(z0+j))
   if(!pair)continue
   const [arr,col]=pair
   for(let k=0;k<arr.length;k+=4){
    const x=arr[k],y=arr[k+1],z=arr[k+2],h=arr[k+3],c=k/4*3
    if((p.x-x)**2+(p.y-y)**2+(p.z-z)**2>near*near)continue
    if(Math.abs(x+362)<20&&z> -45&&z< -19)continue // paved palace forecourt
    if(n<sprays.max&&!road.nearest(x,z,13)&&y>7){
     sprays.roots.setXYZW(n,x+.68,height(x+.68,z)+.019,z,1.3);sprays.tints.setXYZ(n++,col[c],col[c+1],col[c+2])
    }
    if(tier<1||road.nearest(x,z,13))continue
    const amount=tier===2?24:15
    for(let f=0;f<amount&&m<grass.max;f++){
     const a=7.08*f+x,r=1+Math.abs(Math.sin(z+f))*3
     const u=x+r*Math.cos(a),w=z+r*Math.sin(a)
     const scale=jinshanMeadow(u,w,.72+Math.abs(Math.sin(a*1.54)))
     if(!scale)continue
     const local=u>=24&&u<=82&&w>=-890&&w<=-810
     grass.roots.setXYZW(m,u,height(u,w)-(local?.018:.036),w,scale)
     grass.tints.setXYZ(m++,.315+.05*Math.cos(a),.438,.145)
    }
    if(n>=sprays.max&&m>=grass.max)break
   }
  }
  for(const [obj,count] of [[sprays,n],[grass,m]]){
   obj.mesh.visible=count>0;obj.g.instanceCount=count;obj.roots.needsUpdate=obj.tints.needsUpdate=true
  }
 }
}
