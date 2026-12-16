import {crownKinds} from './crownForms.js'
import * as T from 'three'
// A small instanced set of folded leaves, released from actual street and park trees.
export function leaffall(scene,U,batches){
 const g=new T.InstancedBufferGeometry()
 const seed=new Float32Array(480*4)
 g.setAttribute('position',new T.Float32BufferAttribute([0,.102,0,-.057,.008,.01,0,0,.034,.057,.008,.01,0,-.097,0],3))
 g.setIndex([0,1,2,0,2,3,1,4,2,2,4,3])
 const origin=new T.InstancedBufferAttribute(seed,4)
 g.setAttribute('source428',origin)
 const mesh=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:U,vertexShader:`
 attribute vec4 source428;
 uniform float clockT,gust;
 varying float age,tone;
 void main(){
  float seed=fract(source428.x*12.017+source428.z*41.1+float(gl_InstanceID)*.728);
  age=fract(clockT*(.123+seed*.064)+seed);
  float t=age*6.2832+seed*31.;
  vec3 p=source428.xyz;
  p.y+=source428.w*(1.-age*age*.31-age*.69)+.14*sin(4.*t);
  p.xz+=vec2(gust*age*3.2+sin(t*2.5),cos(t*2.1)+seed-.5);
  vec3 a=vec3(cos(3.*t),0.,sin(3.*t)),b=vec3(-a.z*sin(4.*t),cos(4.*t),a.x*sin(4.*t));
  p+=(a*position.x+b*position.y+cross(a,b)*position.z)*smoothstep(0.,.06,age)*(1.-smoothstep(.89,1.,age));
  tone=seed;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:`
 varying float age,tone;uniform float night,season;
 void main(){
  float k=1.-smoothstep(.08,.48,abs(season-2.));
  if(k<fract(tone*7.3))discard;
  gl_FragColor=vec4(mix(vec3(.68,.19,.049),vec3(.97,.71,.18),tone)*(.82+.15*sin(age*21.))*(1.-night*.71),1.);
 }`}))
 mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
 const centre=new T.Vector3(1e6,0,0)
 return (p,season)=>{
  mesh.visible=Math.abs(season-2)<.48
  if(!mesh.visible||centre.distanceToSquared(p)<25**2)return
  centre.copy(p)
  let count=0
  const x=Math.floor(p.x/768),z=Math.floor(p.z/768)
  outer:for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++){
   const batch=batches.get(i+'_'+j)
   if(!batch)continue
   const [list,,types]=batch
   for(let k=0;k<list.length;k+=4){
    const a=list[k],b=list[k+1],c=list[k+2],h=list[k+3]
    const kind=crownKinds[types[k/4]]
    if(kind===1||kind>=4||(p.x-a)**2+(p.z-c)**2+(p.y-b)**2>115**2)continue
    for(let n=0;n<3;n++){
     seed.set([a+.51*n,b+.45,c-.35*n,.74*h],count*4)
     if(++count===seed.length/4)break outer
    }
   }
  }
  g.instanceCount=count;origin.needsUpdate=true
 }
}
