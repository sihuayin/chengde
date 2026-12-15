// V69–70. Tapered branch skeletons with crossed sprays. Geometry in metres per metre of crown height.
import * as T from 'three'
import {common} from './shaders.js'
const {sin,cos,PI}=Math
export function nearby(scene,U,batches){
 let seed=33565
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const atlas=document.createElement('canvas');atlas.width=1024;atlas.height=256
 const c=atlas.getContext('2d')
 for(let j=0;j<4;j++){
  c.save();c.translate(j*256+128,242)
  function spray(x,y,length,angle,depth){
   const dx=sin(angle),dy=-cos(angle),X=x+length*dx,Y=y+length*dy
   c.strokeStyle='#6e694a';c.lineWidth=depth*1.25+.7;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
   for(let k=0;k<10;k++){
    const f=.13+k*.087,sg=k%2?1:-1,a=angle+sg*(.52+rnd()*.64),b=x+dx*f*length,h=y+dy*f*length
    if(depth>0&&k%2===depth%2)spray(b,h,length*(.37+rnd()*.23),a,depth-1)
    if(depth>0)continue
    for(let m=0;m<8;m++){
     const q=a+(rnd()-.5)*1.7,l=rnd()*17,v=108+Math.floor(rnd()*136)
     c.fillStyle='rgb('+v+','+v+','+v+')';c.beginPath()
     c.ellipse(b+sin(q)*l,h-cos(q)*l,j===1?1.5:j===2?2.7:4.9+rnd()*2,6+rnd()*8,q,0,PI*2);c.fill()
    }
   }
  }
  for(const a of [-.33,.08,.38])spray(0,0,152+rnd()*23,a,2)
  c.restore()
 }
 const sprayMap=new T.CanvasTexture(atlas);sprayMap.anisotropy=2
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...U,sprayMap:{value:sprayMap}},
 vertexShader:`attribute vec4 root;attribute vec3 paint,tag;varying vec3 coord,A,tex,N;uniform float clockT,weather;
 void main(){
  float angle=root.x*.631+root.z*.237;
  mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 p=position;
  float form=fract(sin(angle)*524.91);
  p.xz*=.78+.42*form;
  p.x+=(form-.5)*.19*p.y*p.y;
  p.xz=turn*p.xz;N=normal;N.xz=turn*normal.xz;
  float breeze=sin(clockT*1.56+root.z*.063)+.37*sin(2.24*clockT+p.z*4.+angle);
  p.x+=(.011+.018*weather)*p.y*p.y*breeze;
  if(tag.z>=0.)p.y+=tag.y*.012*sin(p.x*17.+clockT*2.3+angle);
  tex=tag;A=paint;coord=p*root.w+root.xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
 }`,fragmentShader:common+`uniform sampler2D sprayMap;varying vec3 coord,A,tex,N;
 void main(){
  vec3 n=normalize(N),al=vec3(.303,.235,.17)*(.73+.47*noise(coord.xz*37.+coord.y*1.2));
  if(tex.z<0.&&tex.z< -1.5){
   float mark=smoothstep(.68,.77,noise(vec2(coord.x*.94+coord.z*.7,coord.y*8.)));
   al=mix(vec3(.792,.771,.663),vec3(.187,.157,.143),mark);
  }
  if(tex.z>=0.){
   float typ=tex.z;
   vec4 pix=texture2D(sprayMap,vec2((clamp(tex.x,.01,.99)+min(3.,typ))*.25,tex.y));
   if(pix.a<.32+snow()*.29*(1.-step(.5,typ)*step(typ,1.5)))discard;
   float pine=step(.5,typ)*step(typ,1.5);
   al=mix(A,vec3(.151,.318,.204),pine*.72);
   al=mix(al,vec3(.55,.712,.263),spring()*(1.-pine)*.68);
   al=mix(al,mix(vec3(.743,.406,.121),vec3(.974,.73,.12),step(2.5,typ)*step(typ,3.5)),autumn()*(1.-pine)*(.51+.31*noise(coord.xz*.071)));
   al=mix(al,vec3(.84,.866,.873),snow()*smoothstep(.32,.84,pix.r));
   al*=.47+.85*pix.r+.12*tex.y;
   n=normalize(vec3(n.x,.56+pix.r*.3,n.z));
  }
  vec3 light=lighting(al,.27+.73*max(0.,dot(n,sun)),shadow(coord+vec3(0.,.32,0.)));
  gl_FragColor=vec4(haze(light,coord),1.);
 }`})
 function build(id){
  const point=[],norm=[],tag=[],index=[]
  const pine=id===1,willow=id===2,poplar=id===0,bush=id===4
  const V=(...xyz)=>new T.Vector3(...xyz)
  function stem(a,b,r,d){
   const v=b.clone().sub(a).normalize(),l=V(0,0,1).cross(v).normalize(),o=l.clone().cross(v),start=point.length/3
   for(let k=0;k<5;k++){
    let t=2*PI*k/5,q=l.clone().multiplyScalar(cos(t)).addScaledVector(o,sin(t))
    point.push(...a.clone().addScaledVector(q,r).toArray(),...b.clone().addScaledVector(q,d).toArray())
    for(let m=0;m<2;m++){norm.push(...q.toArray());tag.push(0,0,id===3?-2:-1)}
    const i=start+2*k,j=start+2*((k+1)%5);index.push(i,j,j+1,i,j+1,i+1)
   }
  }
  function spray(a,b,w,turn){
   const v=b.clone().sub(a).normalize(),side=V(0,0,1).cross(v).normalize().applyAxisAngle(v,turn),n=side.clone().cross(v)
   const k=point.length/3
   for(const [u,h] of [[0,0],[1,0],[1,1],[0,1]]){
    point.push(...a.clone().lerp(b,h).addScaledVector(side,w*(u-.5)).toArray())
    norm.push(...n.toArray());tag.push(u,h,id)
   }
   index.push(k,k+1,k+2,k,k+2,k+3)
  }
  let top=V(0,-.04,0)
  for(let j=0;j<5;j++){
   const next=V(.014*sin(3*j),.172*(j+1),.015*cos(j))
   stem(top,next,.023-j*.004,.019-j*.004);top=next
  }
  // Exposed roots, branch forks and hanging sprays; independent of the forest seed.
  if(!bush)for(let i=0;i<6;i++){
   const a=i*2.399
   stem(V(0,.064,0),V(.087*sin(a),-.022,.077*cos(a)),.015,.004)
  }
  const count=pine?39:bush?13:23
  for(let j=0;j<count;j++){
   const a=j*2.399,b=j/count,r=(poplar?.137:pine?.29:willow?.312:bush?.47:.265)*(.74+.31*rnd())*(1-b*(pine?.91:.39))
   const y=(bush?.06:pine?.18:.33)+b*(pine?.69:.48)
   const at=(u,h,t=a)=>V(u*sin(t),h,u*cos(t)),tip=at(r,y+(pine?-.026:.1)+.06*rnd())
   const joint=at(r*.47,y+(pine?-.012:.087))
   stem(at(0,y),joint,.009,.005);stem(joint,tip,.005,.0018)
   for(let s of [-1,0,1]){
    const z=at(r*1.31,tip.y+(willow?-.31-rnd()*.17:pine?.046:poplar?.238:.143),a+s*.45)
    const start=willow?tip:joint.clone().lerp(tip,.2)
    if(s!==0&&j%2===0){
     const fork=start.clone().lerp(z,.59)
     stem(start,fork,.0039,.001)
     if(willow)spray(fork,at(r*1.42,z.y-.15,a+s*.36),.073,a+s)
     else if(pine)spray(fork,at(r*1.49,z.y+.056,a+s*.66),.077,a+s*.67)
    }
    if(pine&&s===0)spray(joint,at(r*1.42,tip.y+.083,a+.23),.125,a-1.1)
    spray(start,z,willow?.166:pine?.203:.273,a+s*1.7)
    if(s===0||willow)spray(start,z,willow?.173:.279,a+s*1.7+1.51)
   }
  }
  const g=new T.InstancedBufferGeometry(),max=2400
  for(const [key,arr] of Object.entries({position:point,normal:norm,tag}))g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  g.setIndex(index)
  const roots=new T.InstancedBufferAttribute(new Float32Array(4*max),4),colors=new T.InstancedBufferAttribute(new Float32Array(3*max),3)
  g.setAttribute('root',roots);g.setAttribute('paint',colors)
  const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m)
  return {g,m,roots,colors,max}
 }
 const groups=Array.from({length:5},(_,i)=>build(i)),last=new T.Vector3(0,1e6,0)
 let previous=-1
 return function(p){
  const tier=U.quality.value
  if(p.distanceToSquared(last)<9&&tier===previous)return
  previous=tier;last.copy(p)
  for(const o of groups)o.g.instanceCount=0
  for(let [key,[arr,col]] of batches){
   const [u,v]=key.split('_').map(Number)
   if(Math.abs((u+.5)*768-p.x)>635||Math.abs((v+.5)*768-p.z)>635)continue
   for(let i=0;i<arr.length;i+=4){
    let x=arr[i],y=arr[i+1],z=arr[i+2],h=arr[i+3]
    if((x-p.x)**2+(z-p.z)**2+(y-p.y)**2>([94,151,201][tier]+3)**2)continue
    let id=Math.floor(Math.abs(x))%4
    if(h<3.31)id=4
    else if(y<21&&Math.abs(x)<430)id=2
    else if(y>52&&(Math.sin(x*.033+z*.017)+Math.cos(z*.024-x*.009)>.41||y>155&&id<2))id=1
    else if(y>61&&Math.sin(x*.007-z*.014)>.31)id=3
    else if(z>482&&z<712&&Math.abs(x+772)<43)id=(Math.floor(z/11)%3===2?0:3)
    const {g,roots,colors,max}=groups[id],idx=g.instanceCount
    if(idx>=max)continue
    roots.setXYZW(idx,x,y,z,h);let j=i/4*3;colors.setXYZ(idx,col[j],col[j+1],col[j+2]);g.instanceCount++
   }
  }
  for(const {g,m,roots,colors} of groups){m.visible=!!g.instanceCount;roots.needsUpdate=colors.needsUpdate=true}
 }
}
