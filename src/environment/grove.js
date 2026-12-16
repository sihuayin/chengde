// V69–70. Tapered branch skeletons with crossed sprays. Geometry in metres per metre of crown height.
import * as T from 'three'
import {common,treeDetail,vegetationMaterial} from './shaders.js'
const {sin,cos,PI}=Math
// Take the first branch lower on leaning trees and leave a gap opposite the long arm.
const pineProfiles=[
 {lean:.091,bend:-.026,start:.49,reach:.295,empty:.08,arms:19},
 {lean:-.13,bend:.034,start:.39,reach:.331,empty:2.34,arms:17},
 {lean:.025,bend:.047,start:.62,reach:.256,empty:4.14,arms:18}
]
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
  if(j===2){
   // Willow leaves hang from narrow, uneven twigs with air between the sprays.
   for(let k=0;k<10;k++){
    const side=(k-4.5)*18,length=114+rnd()*104,curve=(rnd()-.5)*31
    const twig=t=>[side*(.16+.84*t)+curve*Math.sin(t*Math.PI),-length*t]
    c.beginPath();c.moveTo(...twig(0));c.strokeStyle='#777963';c.lineWidth=1.2
    for(let i=1;i<=10;i++)c.lineTo(...twig(i/10))
    c.stroke()
    for(let i=0;i<26;i++){
     const t=.10+.88*i/26,[x,y]=twig(t),spread=6+rnd()*6
     const tone=112+Math.floor(134*rnd())
     c.fillStyle='rgb('+tone+','+tone+','+tone+')'
     for(const direction of [-1,1]){
      c.beginPath()
      c.ellipse(x+direction*spread*.48,y+(rnd()-.5)*9,1.4+rnd()*1.25,4.+rnd()*4.,direction*(.38+rnd()*.42),0,2*PI)
      c.fill()
     }
    }
   }
  }else for(const a of [-.33,.08,.38])spray(0,0,152+rnd()*23,a,2)
  c.restore()
 }
 // Needle fans have gaps between their sprays and a finer silhouette than broad foliage.
 const needles=document.createElement('canvas')
 needles.width=256;needles.height=256
 const ctx=needles.getContext('2d'),savedSeed=seed
 for(let b=0;b<12;b++){
  const fraction=b/12,x=128+Math.sin(b*.29)*9,y=237-fraction*168
  const reach=(1-fraction*.75)*(35+35*rnd())
  for(const side of [-1,1]){
   const end=x+side*reach,top=y-29-21*rnd()
   ctx.strokeStyle='#746948';ctx.lineWidth=1.35
   ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(end,top);ctx.stroke()
   for(let j=0;j<22;j++){
    const m=.14+.86*rnd(),u=x+(end-x)*m,v=y+(top-y)*m
    const a=(rnd()-.5)*2.5+.38*side,length=9+30*rnd(),shade=Math.round(97+152*rnd())
    ctx.strokeStyle='rgb('+shade+','+shade+','+shade+')';ctx.lineWidth=.85+.8*rnd()
    ctx.beginPath();ctx.moveTo(u,v);ctx.quadraticCurveTo(u+Math.sin(a)*length*.32,v-length*.62,
     u+Math.sin(a)*length,v-Math.cos(a)*length);ctx.stroke()
   }
  }
 }
 seed=savedSeed
 const sprayMap=new T.CanvasTexture(atlas);sprayMap.anisotropy=2
 const pineMap=new T.CanvasTexture(needles);pineMap.anisotropy=4
 const vertexShader=treeDetail+`attribute vec4 root,traits;attribute vec3 paint,tag;
 varying vec3 coord,A,tex,N;varying float variant;uniform float gust,clockT,quality;
 void main(){
  if(distance(root.xyz,treeEye)>=treeDetailRange(quality)){
   gl_Position=vec4(3.,3.,3.,1.);return;
  }
  float angle=traits.z;
  variant=traits.w;
  mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 p=position;
  p.xz*=traits.xy;
  p.x+=(variant-.5)*.12*p.y*p.y;
  p.xz=turn*p.xz;N=normal;N.xz=turn*(normal.xz/traits.xy);
  float breeze=sin(clockT*1.56+root.z*.063)+.37*sin(2.24*clockT+p.z*4.+angle);
  p.x+=.017*gust*p.y*p.y*breeze;
  if(tag.z>=0.)p.y+=tag.y*.012*sin(p.x*17.+clockT*2.3+angle);
  tex=tag;A=paint;coord=p*root.w+root.xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
 }`
 const uniforms={...U,sprayMap:{value:sprayMap},pineMap:{value:pineMap}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader,fragmentShader:common+vegetationMaterial+`
 uniform sampler2D sprayMap,pineMap;
 varying vec3 coord,A,tex,N;
 varying float variant;
 void main(){
  vec3 n=normalize(N),al=vec3(.303,.235,.17)*(.73+.47*noise(coord.xz*37.+coord.y*1.2));
  if(tex.z< -2.5){
   float grain=noise(vec2(dot(coord.xz,vec2(24.,31.)),coord.y*5.));
   al=vec3(.42,.328,.254)*(.62+.46*grain+.33*noise(coord.xz*32.+coord.y*7.));
  }else if(tex.z< -1.5){
   float mark=smoothstep(.68,.77,noise(vec2(coord.x*.94+coord.z*.7,coord.y*8.)));
   al=mix(vec3(.792,.771,.663),vec3(.187,.157,.143),mark);
  }
  float tone=0.,pine=0.;
  if(tex.z>=0.){
   float typ=tex.z;pine=evergreen(typ);
   float tile=typ>3.5?3.:typ;
   vec4 pix=typ>4.5?texture2D(pineMap,tex.xy):
    texture2D(sprayMap,vec2((clamp(tex.x,.01,.99)+tile)*.25,tex.y));
   float cutoff=typ>4.5?mix(.28,.17,smoothstep(14.,62.,distance(cameraPosition,coord))):.32;
   if(pix.a<cutoff)discard;
   float drop=noise(tex.xy*77.+vec2(39.,51.)*variant);
   if(drop<bareCrown(pine,variant))discard;
   tone=clamp(pix.r/max(.67,pix.a),.12,1.);
   al=leafColor(A,typ,variant,tone,tex.y);
   n=normalize(vec3(n.x,.46+tone*.35,n.z));
  }
  float shade=shadow(coord+vec3(0.,.32,0.));
  vec3 light=lighting(al,.27+.73*max(0.,dot(n,sun)),shade);
  if(tex.z>=0.)light+=leafGlint(n,coord,pine,tone,shade);
  gl_FragColor=vec4(haze(light,coord),1.);
 }`})
 const pineDepth=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader,colorWrite:false,fragmentShader:`
  uniform sampler2D pineMap;
  varying vec3 tex;
  void main(){
   if(tex.z>=0.&&texture2D(pineMap,tex.xy).a<.32)discard;
   gl_FragColor=vec4(0.);
  }
 `})
 pineDepth.allowOverride=false
 function build(id){
  const point=[],norm=[],tag=[],index=[]
  const courtPine=id>=5,pine=id===1,willow=id===2,poplar=id===0,bush=id===4
  const V=(...xyz)=>new T.Vector3(...xyz)
  function stem(a,b,r,d){
   const v=b.clone().sub(a).normalize(),l=V(0,0,1).cross(v).normalize(),o=l.clone().cross(v),start=point.length/3
   for(let k=0;k<5;k++){
    let t=2*PI*k/5,q=l.clone().multiplyScalar(cos(t)).addScaledVector(o,sin(t))
    point.push(...a.clone().addScaledVector(q,r).toArray(),...b.clone().addScaledVector(q,d).toArray())
    for(let m=0;m<2;m++){norm.push(...q.toArray());tag.push(0,0,courtPine?-3:id===3?-2:-1)}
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
  const profile=courtPine?pineProfiles[id-5]:null
  const axis=h=>V(profile.lean*h*h+.012*sin(h*13+id)*h,h,
   profile.bend*(h**1.7)+.019*sin(h*8)*h)
  const segments=courtPine?10:bush?0:5
  let top=V(0,-.04,0)
  for(let j=0;j<segments;j++){
   const h=(j+1)*(courtPine?1:.86)/segments
   const next=courtPine?axis(h):V(.014*sin(3*j),h,.015*cos(j))
   const radius=courtPine?.004+.024*(1-j/segments)**1.15:.023-j*.004
   stem(top,next,radius,Math.max(.002,radius-(courtPine?.003:.004)));top=next
  }
  if(!bush)for(let i=0;i<6;i++){
   const a=i*2.399,reach=courtPine?.044+.043*rnd():.087
   const d=(r,y,t)=>V(r*sin(t),y,r*cos(t))
   if(courtPine){
    const direction=a+.23*rnd(),elbow=d(reach*.46,.008,direction+.16)
    stem(d(.012,.067,direction),elbow,.014,.008)
    stem(elbow,d(reach,-.012,direction),.008,.0016)
   }else stem(V(0,.064,0),d(reach,-.022,a),.015,.004)
  }
  const count=profile?.arms??(pine?39:bush?13:willow?18:23)
  for(let j=0;j<count;j++){
   const a=j*2.399,b=j/count
   if(courtPine){
    const direction=a+.11*sin(j*4.3+id)
    const y=profile.start+(.96-profile.start)*b+(rnd()-.5)*.058
    const trunk=axis(y)
    const opening=Math.pow(Math.max(0,cos(direction-profile.empty)),4)
    const reach=profile.reach*(.57+.55*rnd())*(1-.69*b)*(1-.55*opening)
    const at=(r,h,d=direction)=>V(trunk.x+r*sin(d),y+h,trunk.z+r*cos(d))
    const bend=at(reach*.44,-.024,a+.17),tip=at(reach,.013+.051*rnd(),a-.16)
    stem(trunk,bend,.011*(1-.74*b),.0053)
    stem(bend,tip,.0053,.0013)
    const forks=opening>.60?3:5
    for(let k=0;k<forks;k++){
     const side=k%2===0?-1:1,angle=a+side*(.23+rnd()*.46)
     const start=bend.clone().lerp(tip,.21+k*.148)
     const end=at(reach*(.78+k*.086),.028+.058*rnd(),angle)
     stem(start,end,.0026,.0007)
     const tips=k===0?2:3
     for(let t=0;t<tips;t++){
      const turn=(t-1)*.86+side*.41
      const anchor=start.clone().lerp(end,.19+t*.2)
      const peak=end.clone().add(V(.039*sin(angle+turn),.025+rnd()*.031,.036*cos(angle+turn)))
      spray(anchor,peak,.052+.035*rnd(),angle+turn)
     }
    }
    continue
   }
   const r=(poplar?.137:pine?.29:willow?.312:bush?.47:.265)*(.74+.31*rnd())*(1-b*(pine?.91:.39))
   const y=(bush?.04:pine?.18:.33)+b*(pine?.69:bush?.43:.48)
   const at=(u,h,t=a)=>V(u*sin(t),h,u*cos(t)),tip=at(r,y+(pine?-.026:.1)+.06*rnd())
   const joint=at(r*.47,y+(pine?-.012:.087))
   stem(at(0,bush?-.035:y),joint,.009,.005);stem(joint,tip,.005,.0018)
   if(willow){
    for(let k=-2;k<=2;k++){
     const direction=a+k*.25,bud=at(r*(.84+.061*k),tip.y-.034*(k+2),direction)
     const shoulder=at(r*(1.20+.14*rnd()),bud.y-.046,direction+.06)
     const droop=at(r*(1.19+.22*rnd()),bud.y-.23-.24*rnd(),direction+.14)
     stem(bud,shoulder,.0035,.0012);stem(shoulder,shoulder.clone().lerp(droop,.42),.0012,.00045)
     spray(bud,droop,.094+.037*rnd(),direction+k)
     spray(shoulder,droop,.077+.033*rnd(),direction+k+1.34)
    }
    continue
   }
   for(let s of [-1,0,1]){
    const z=at(r*1.31,tip.y+(pine?.046:poplar?.238:.143),a+s*.45)
    const start=joint.clone().lerp(tip,.2)
    if(s!==0&&j%2===0){
     const fork=start.clone().lerp(z,.59)
     stem(start,fork,.0039,.001)
     if(pine)spray(fork,at(r*1.49,z.y+.056,a+s*.66),.077,a+s*.67)
    }
    if(pine&&s===0)spray(joint,at(r*1.42,tip.y+.083,a+.23),.125,a-1.1)
    spray(start,z,pine?.203:.273,a+s*1.7)
    if(s===0)spray(start,z,.279,a+s*1.7+1.51)
   }
  }
  const g=new T.InstancedBufferGeometry(),max=courtPine?64:2400
  for(const [key,arr] of Object.entries({position:point,normal:norm,tag}))g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
  g.setIndex(index)
  const roots=new T.InstancedBufferAttribute(new Float32Array(4*max),4),colors=new T.InstancedBufferAttribute(new Float32Array(3*max),3)
  const traits=new T.InstancedBufferAttribute(new Float32Array(4*max),4)
  g.setAttribute('root',roots);g.setAttribute('paint',colors);g.setAttribute('traits',traits)
  const m=new T.Mesh(g,mat);m.frustumCulled=false;scene.add(m)
  return {g,m,roots,colors,traits,max}
 }
 const groups=Array.from({length:8},(_,i)=>build(i)),last=new T.Vector3(0,1e6,0)
 let previous=-1
 function update(p){
  const tier=U.quality.value
  if(p.distanceToSquared(last)<9&&tier===previous)return
  previous=tier;last.copy(p)
  for(const o of groups)o.g.instanceCount=0
  const range=([94,151,201][tier]+3)**2
  for(const [key,[arr,col,types,profiles]] of batches){
   const [u,v]=key.split('_').map(Number)
   if(Math.abs((u+.5)*768-p.x)>635||Math.abs((v+.5)*768-p.z)>635)continue
   for(let i=0;i<arr.length;i+=4){
    const x=arr[i],y=arr[i+1],z=arr[i+2],h=arr[i+3]
    if((x-p.x)**2+(z-p.z)**2+(y-p.y)**2>range)continue
    const {g,roots,colors,traits,max}=groups[types[i/4]],idx=g.instanceCount
    if(idx>=max)continue
    roots.setXYZW(idx,x,y,z,h)
    const j=i/4*3
    colors.setXYZ(idx,col[j],col[j+1],col[j+2])
    traits.setXYZW(idx,profiles[i],profiles[i+1],profiles[i+2],profiles[i+3])
    g.instanceCount++
   }
  }
  for(const {g,m,roots,colors,traits} of groups){
   m.visible=!!g.instanceCount;roots.needsUpdate=colors.needsUpdate=traits.needsUpdate=true
  }
 }
 return {update,pines:groups.slice(5).map(group=>group.m),pineDepth}
}
