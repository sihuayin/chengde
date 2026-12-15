import {module93} from './built.js'
import * as T from 'three'
import {common} from '../environment/shaders.js'
// Window elements are instanced only on visible nearby facades. Dimensions in metres.
export function facades(scene,U){
 const bins=new Map(),G=140,key=(x,z)=>Math.floor(x/G)*1024+Math.floor(z/G)
 function register(x,z,u,v,cx,cz,y,f,office,id){
  const l=Math.hypot(u-x,v-z)
  if(l<6||l>180||f<2)return
  const tx=(u-x)/l,tz=(v-z)/l,nx=(x-cx)*tz-(z-cz)*tx>0?tz:-tz,nz=nx===tz?-tx:tx
  const col=Math.round(l/(office?2.45:3.28)),w=l/col
  const k=key((x+u)/2,(z+v)/2)
  if(!bins.has(k))bins.set(k,[])
  bins.get(k).push({x,z,tx,tz,nx,nz,y,f,office,id,col,w})
 }
 const material=new T.ShaderMaterial({uniforms:U,vertexShader:`
 varying vec3 pt,albedo,N;
 void main(){
  pt=(instanceMatrix*vec4(position,1.)).xyz;
  N=normalize(mat3(instanceMatrix)*normal);
  albedo=instanceColor;
  gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);
 }`,fragmentShader:common+`
 varying vec3 pt,albedo,N;
 void main(){
  vec3 c=lighting(albedo,.14+.86*max(dot(normalize(N),sun),0.),shadow(pt+N*.37));
  if(distance(albedo,vec3(.196,.333,.42))<.011){
   vec3 reflected=reflect(normalize(pt-cameraPosition),normalize(N));
   float ridge=.07+.26*noise(reflected.xz*11.)+.081*noise(reflected.xz*43.);
   vec3 sky=mix(vec3(.159,.214,.218),mix(air(),vec3(.29,.46,.57),smoothstep(.14,.66,reflected.y)),smoothstep(ridge-.026,ridge+.026,reflected.y));
   float home=hash(floor(pt.xz*.326)+floor(pt.y*.308));
   c=mix(c,sky,.39+.18*home);
   c=mix(c,vec3(.994,.728,.41),night*.72*step(.68,home));
  }
  if(albedo.r>.98&&albedo.g>.81)c+=albedo*(.28+.65*night);
  gl_FragColor=vec4(haze(c,pt),1.);
 }`})
 const capacity=38000,mesh=new T.InstancedMesh(new T.BoxGeometry(),material,capacity)
 mesh.instanceColor=new T.InstancedBufferAttribute(new Uint8Array(capacity*3),3,true);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
 const m=new T.Matrix4(),color=new T.Color(),last=new T.Vector3(1e6,0,0)
 let tier=-1
 mesh.count=0;scene.add(mesh)
 const facing=new T.Vector3(),direction=new T.Vector3(),sphere=new T.Sphere()
 const frustum=new T.Frustum(),projection=new T.Matrix4()
 function update(p,q,past=false,cam){
  if(past){mesh.visible=false;tier=-1;return}
  cam.getWorldDirection(direction)
  if(q===tier&&last.distanceToSquared(p)<25&&direction.dot(facing)>.992)return
  facing.copy(direction)
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  last.copy(p);tier=q
  const radius=[48,91,128][q],budget=[8400,23700,capacity][q]
  const list=[],k=key(p.x,p.z)
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
   const set=bins.get(k+i*1024+j)
   if(!set)continue
   for(const a of set){
    const x=p.x-a.x,z=p.z-a.z
    const dx=x*a.nx+z*a.nz,dy=Math.max(0,a.y-p.y,p.y-a.y-a.f*3.25)
    const s=x*a.tx+z*a.tz,d=Math.hypot(dx,dy,Math.max(0,-s,s-a.w*a.col))
    if(dx<=-.1||d>=radius)continue
    const half=a.w*a.col*.5
    sphere.center.set(a.x+a.tx*half,a.y+a.f*1.625,a.z+a.tz*half)
    sphere.radius=Math.hypot(half,a.f*1.625)+8+.16*d
    if(q===2||frustum.intersectsSphere(sphere))list.push({a,d})
   }
  }
  list.sort((a,b)=>a.d-b.d)
  let count=0
  outer:for(const {a,d} of list){
   const {x,z,tx,tz,nx,nz,y,f,office,id,col,w}=a
   const sign=tx*nz-tz*nx<0?-1:1
   const add=(u,v,o,W,H,D,c)=>{
    m.set(sign*tx*W,0,nx*D,x+tx*u+nx*o,0,H,0,v,sign*tz*W,0,nz*D,z+tz*u+nz*o,0,0,0,1)
    mesh.setMatrixAt(count,m);color.setHex(c).convertLinearToSRGB();mesh.instanceColor.setXYZ(count++,color.r,color.g,color.b)
   }
   if(d<radius*.82&&count<budget-140&&col>=4&&f>=3){
    const m=Math.max(1,Math.floor(col/2))*w-.5*w
    if(office){
     // Shop bays, reflective bronze trims, canopy tie rods and lighting trays.
     for(let s of [-1,1]){
      add(m+s*1.38,y+1.43,.27,2.66,2.78,.29,0x17363e)
      add(m+s*2.84,y+1.47,.39,.23,3.05,.42,0xad9170)
      add(m+s*.21,y+1.21,.53,.055,.68,.072,0xd3b58a)
      add(m+s*1.77,y+3.14,1.31,3.54,.13,2.49,0x425e68)
      add(m+s*1.77,y+3.08,2.55,3.54,.13,.18,0xbd9868)
      for(let i=0;i<4;i++)add(m+s*(.44+i*.86),y+3.24,1.33,.082,.075,2.37,0x999487)
     }
     add(m,y+1.34,.44,.1,2.72,.18,0xcca76e)
    }else{
     add(m,y+1.32,.19,2.52,2.78,.4,0xb29d83)
     add(m,y+1.21,.41,1.83,2.46,.16,0x384946)
     add(m,y+1.17,.54,.047,2.2,.08,0xbfa77c)
     for(const s of [-1,1]){
      add(m+s*.43,y+1.74,.517,.67,.88,.076,0x576f79)
      add(m+s*.12,y+1.09,.604,.036,.35,.09,0xe4d9bc)
      add(m+s*1.24,y+1.38,.54,.21,2.91,.87,0xbfa78b)
     }
     add(m,y+2.87,.92,3.23,.22,1.93,0x726858)
     add(m,y+2.68,1.86,3.22,.23,.10,0x665342)
     for(let j=0;j<3;j++)add(m,y+.1-.125*j,.84+.29*j,2.51+.24*j,.19,.57,0xc6bdad)
     add(m+1.57,y+1.39,.26,.38,.48,.19,0x324653)
     for(let k=0;k<4;k++)add(m+1.57,y+1.26+k*.087,.37,.29,.025,.04,0xb4b8af)
    }
   }
   const trim=office?0x425961:0xe0d8c8
   for(let j=0;j<col;j++)for(let l=0;l<f;l++){
    if(count>budget-64)break outer
    const u=(j+.49)*w,v=y+l*3.25
    if(Math.hypot(x+u*tx-p.x,z+u*tz-p.z,(v+1.6-p.y)*.78)>radius)continue
    const bottom=office?.42:.61,top=office?3.10:2.69,r=w*(office?.452:.341)
    if(module93(add,a,j,l,u,v,r,d))continue
    if(d>radius*.79){
     add(u,v+bottom,.096,2*r+.14,.105,.21,trim)
     continue
    }
    for(const h of [bottom,top])add(u,v+h,.096,2*r+.14,.105,.21,trim)
    for(const side of [-1,0,1])add(u+side*r,v+(top+bottom)/2,.088,.066,top-bottom,.135,side?trim:0x626c6d)
    if(!office&&l<2&&d<42&&(id+j)%4!==0){
     for(let k=-3;k<=3;k++)add(u+.25*r*k,v+1.64,.271,.025,2.02,.025,0x4f5957)
     for(let k of [1.16,1.91])add(u,v+k,.28,2*r,.04,.037,0x41484a)
    }
    if(!office&&d<63&&j%3===0&&l>0){
     const pipe=u-w*.463
     add(pipe,v+1.62,.161,.094,3.27,.099,0x736c63)
     for(const h of [.65,2.38])add(pipe,v+h,.167,.166,.056,.159,0xc5bfb3)
     if((l+id)%4===2){
      add(u,v+2.83,.37,r*2+.17,.069,.79,0x645344)
      for(let j=-2;j<=2;j++)add(u+.4*r*j,v+2.87,.38,.035,.043,.75,0x907455)
     }
    }
    if(office){
     add(u,v+2.45,.114,r*2,.043,.078,0x97b4b9)
     if(!l&&j%3===1)add(u,v+3.28,.81,w*2,.13,1.73,0x597278)
    }else if(l>0&&(id+j)%4===0&&nz>-.53){
     add(u,v+.18,.64,r*2+.4,.18,1.23,0xbab2a3)
     add(u,v+1.26,1.2,r*2+.42,.065,.07,0x444e50)
     for(let k=-3;k<=3;k++)add(u+(r+.15)*k/3,v+.74,1.2,.045,.97,.055,0x596363)
     for(const s of [-1,1])add(u+s*(r+.15),v+1.26,.63,.061,.061,1.16,0x445051)
     if(d<55&&l%3===2){
      add(u,v+2.36,.84,2*r,.044,.044,0x5b6867)
      for(const s of [-1,1])add(u+s*.44,v+1.98,.846,.6,.72,.046,s===1?0xd5a977:0x7195a7)
     }
     if((l+id)%3===1){add(u+.35,v+.45,.77,.76,.41,.38,0x854a39);add(u+.35,v+.77,.77,.81,.29,.41,0x627d35)}
    }else if(l>0&&(j+id)%3===1){
     add(u-r*.67,v+.35,.28,.82,.55,.48,0xd5d5ca)
     for(let k=0;k<4;k++)add(u-r*.67,v+.2+.097*k,.53,.66,.042,.04,0x5d6262)
     if(d<43)for(let s of [-1,1]){
      add(u-r*.67+s*.32,v+.054,.346,.077,.052,.582,0x504d44)
      add(u-r*.67+s*.32,v+.279,.57,.031,.46,.032,0xaeb4ac)
     }
     add(u-r*.67+.44,v+.76,.1,.064,.89,.062,0x8a918a)
    }
   }
  }
  mesh.count=count;mesh.visible=count>0
  if(count){
   for(const [attr,size] of [[mesh.instanceMatrix,16],[mesh.instanceColor,3]]){
    attr.clearUpdateRanges();attr.addUpdateRange(0,count*size)
   }
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
 }
 return {register,update,mesh}
}
