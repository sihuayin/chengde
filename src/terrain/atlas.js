import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import earcut from 'earcut'
import {pagodas,twin} from './twin.js'
import {clamp} from '../core/world.js'
const $=id=>document.getElementById(id)
const vec=(...a)=>new T.Vector3(...a)
const {max,min,cos,sin,PI,abs,hypot,floor}=Math
const short=['双桥区','双滦区','承德县','滦平县','围场','塞罕坝','金山岭长城','隆化县','丰宁','平泉市','兴隆县','宽城','鹰手营子矿区','滦河谷地','高新区','双塔山南麓','武烈河上游']
const route=[0,14,13,1,15,16,12,2,10,3,7,8,11,4,9,5,6]
const colors=[0xe3dbc9,0xdfcbb5,0xf1e3cb,0xd7d1bb,0xcdbdaa,0xddd3c9]
function meshTerrain(d,scene,overview,tex){
 const {n,B,h}=d,inc=2*B/n
 const exaggeration=overview?2.2:1.16
 let H=h.map(h=>(h-d.h[floor(d.h.length/2)])*exaggeration)
 function height(x,z){
  let u=clamp((x+B)/inc,0,n-.0001),v=clamp((z+B)/inc,0,n-.0001)
  let i=floor(u),j=floor(v),f=u-i,g=v-j,k=i+j*(n+1)
  return f+g<1?H[k]*(1-f-g)+H[k+1]*f+H[k+n+1]*g:H[k+n+2]*(f+g-1)+H[k+1]*(1-g)+H[k+n+1]*(1-f)
 }
 const grid=new T.PlaneGeometry(B*2,B*2,n,n);grid.rotateX(-PI/2)
 H.forEach((h,i)=>grid.attributes.position.setY(i,h))
 grid.computeVertexNormals()
 const surface=new T.Mesh(grid,new T.MeshLambertMaterial({map:tex}))
 scene.add(surface)
 if(overview){
  const edge=[],indices=[],ring=[]
  for(let j=0;j<=n;j++)ring.push([j*inc-B,-B])
  for(let j=1;j<=n;j++)ring.push([B,j*inc-B])
  for(let j=1;j<=n;j++)ring.push([B-j*inc,B])
  for(let j=1;j<=n;j++)ring.push([-B,B-j*inc])
  for(const [x,z] of ring){
   const k=edge.length/3
   edge.push(x,height(x,z),z,x,-6300,z)
   if(k)indices.push(k-2,k-1,k,k-1,k+1,k)
  }
  indices.push(edge.length/3-2,edge.length/3-1,0,edge.length/3-1,1,0)
  const skirt=new T.BufferGeometry()
  skirt.setAttribute('position',new T.Float32BufferAttribute(edge,3));skirt.setIndex(indices)
  scene.add(new T.Mesh(skirt,new T.MeshBasicMaterial({color:0x33565a,side:T.DoubleSide})))
 }
 return height
}
function settlements(d,scene,height){
 let seed=980
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const xyz=[],color=[],st=[],idx=[]
 function vertex(x,y,z,C,u=-1,v=-1){
  xyz.push(x,y,z);color.push(...C);st.push(u,v)
 }
 function rgb(c){return [(c>>16)/255,((c>>8)&255)/255,(c&255)/255]}
 function face(a,b,c,e,C,w=-1,h=-1){
  let k=xyz.length/3
  vertex(...a,C,0,0);vertex(...b,C,w,0);vertex(...c,C,w,h);vertex(...e,C,0,h)
  idx.push(k,k+1,k+2,k,k+2,k+3)
 }
 function block(r,bottom,y,c,roof,plain=false){
  const k=xyz.length/3,T=rgb(roof),C=rgb(c)
  for(let i=0;i<r.length;i+=2)vertex(r[i],y,r[i+1],T)
  for(const i of earcut(r))idx.push(k+i)
  for(let i=0;i<r.length;i+=2){
   const j=(i+2)%r.length,x=r[i],z=r[i+1],X=r[j],Z=r[j+1]
   face([x,bottom,z],[X,bottom,Z],[X,y,Z],[x,y,z],C,plain?-1:Math.round(hypot(X-x,Z-z)/3.48),plain?-1:(y-bottom)/3.38)
  }
 }
 for(const [width,...row] of d.streets||[]){
  for(let i=2;i<row.length;i+=2){
   const x=row[i-2],z=row[i-1],dx=row[i]-x,dz=row[i+1]-z,L=hypot(dx,dz)
   if(L<.2)continue
   const N=Math.ceil(L/14),point=(t,o,h)=>{let a=x+t*dx+o*dz/L,b=z+t*dz-o*dx/L;return [a,height(a,b)+.46+h,b]}
   for(let k=0;k<N;k++){
    function strip(w,h,c){face(point(k/N,w,h),point(k/N,-w,h),point((k+1)/N,-w,h),point((k+1)/N,w,h),rgb(c))}
    strip(width*.5,0,width===4?0x785844:0x62696b)
    if(width>9&&k%2===0)strip(.21,.062,0xefd9a1)
   }
  }
 }
 let house=0
 for(const [h,...r] of d.buildings){
  let lo=Infinity,hi=-Infinity
  for(let j=0;j<r.length;j+=2){let y=height(r[j],r[j+1]);lo=min(lo,y);hi=max(hi,y)}
  const kind=d.zoning?.[house++]||0
  const top=hi+h,roof=kind===4?0x658697:h>12?0xccc3b4:rand()<.24?0xa2755d:0x6d7e81
  block(r,lo-2,top,[0,0xdccaba,0xc79173,0xf2f4ec,0x95acb0,0x7b9ba8][kind]||colors[floor(rand()*colors.length)],roof)
  if(h<=12&&r.length===8&&hypot(r[0],r[1])<2880&&kind!==4){
   const side=k=>hypot(r[k]-r[k+2],r[k+1]-r[k+3])
   const point=j=>[r[j*2%8],top,r[(j*2+1)%8]],i=side(0)<side(2)?0:1
   const mid=j=>point(j).map((a,k)=>(a+point(j+1)[k])*.5+(k===1?min(2.3,side(i*2)*.23):0))
   for(let t of [i,i+2]){
    face(point(t+1),point(t+2),mid(t+2),mid(t),rgb(t===i?roof:0x655a53))
    face(point(t),point(t+1),mid(t),mid(t),rgb(0xb5a597))
   }
  }
  if(h>12&&r.length>=8){
   let x=0,z=0
   for(let j=0;j<r.length;j+=2){x+=r[j];z+=r[j+1]}
   x*=2/r.length;z*=2/r.length
   if(hypot(x,z)<1600){
    block([x-2,z-1.4,x+2,z-1.4,x+2,z+1.4,x-2,z+1.4],hi+h,hi+h+1.87,0xafa898,0xe1dcca,true)
   }
  }
 }
 // Wall routes follow named OSM path segments. Tower spacing and sizes are illustrative.
 const box=(x,y,z,a,h,b,c)=>block([x-a,z-b,x+a,z-b,x+a,z+b,x-a,z+b],y,y+h,c,c,true)
 const towers=[]
 for(let row of d.wall){
  let along=0
  for(let j=2;j<row.length;j+=2){
   let X=row[j-2],Z=row[j-1],dx=row[j]-X,dz=row[j+1]-Z,L=hypot(dx,dz)
   if(L<1)continue
   let steps=Math.ceil(L/6),ox=dz/L,oz=-dx/L
   for(let i=0;i<steps;i++){
    const point=(off,a,b)=>{let x=X+(i+off)/steps*dx,z=Z+(i+off)/steps*dz;return [x+a*ox,height(x,z)+b,z+a*oz]}
    face(point(-.08,-3.8,9),point(1.08,-3.8,9),point(1.08,3.8,9),point(-.08,3.8,9),rgb(0xe0c697))
    for(let a of [-3.72,3.72]){
     face(point(-.08,a,-5),point(1.08,a,-5),point(1.08,a,10.28),point(-.08,a,10.28),rgb(0xbfa788))
     face(point(0,a,10.2),point(.56,a,10.2),point(.56,a,11.4),point(0,a,11.4),rgb(0xe2d3b1))
    }
    if(along<=0){
     const [x,y,z]=point(0,0,0)
     if(!towers.some(([u,v])=>hypot(x-u,z-v)<85)){
      towers.push([x,z]);box(x,y-9,z,7.8,27,7.8,0xa8937b)
      box(x,y+17,z,8.3,1.3,8.3,0x655a50)
      box(x,y+18,z,6,4,6,0xccae8c)
      box(x,y+21.8,z,6.8,1,6.8,0x655854)
      for(let s of [-1,1])for(let k of [-4,0,4]){
       box(x+k,y+12,z+s*7.85,.86,2.9,.12,0x3a3635)
       box(x+s*7.85,y+12,z+k,.12,2.9,.86,0x3a3635)
      }
     }
     along=174+rand()*108
    }
    along-=L/steps
   }
  }
 }
 const g=new T.BufferGeometry()
 for(const [key,arr,size] of [['position',xyz,3],['tint',color,3],['st',st,2]])g.setAttribute(key,new T.Float32BufferAttribute(arr,size))
 g.setIndex(idx)
 scene.add(new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 attribute vec3 tint;attribute vec2 st;varying vec3 c,p;varying vec2 uv1a;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;c=tint;uv1a=st;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec3 p,c;varying vec2 uv1a;
 void main(){vec3 n=normalize(cross(dFdx(p),dFdy(p)));
  float diff=max(0.,dot(n,normalize(vec3(-.6,.9,-.58))));
  vec3 a=c;
  if(uv1a.x>0.&&uv1a.y>0.){
   vec2 uv=abs(fract(uv1a)-.5);
   float strength=1.-smoothstep(.36,1.15,fwidth(uv1a.x)+fwidth(uv1a.y));
   vec3 glaze=mix(vec3(.155,.214,.25),vec3(.51,.592,.68),smoothstep(-.08,.53,reflect(normalize(p-cameraPosition),n).y));
   float glass=step(uv.x,.296)*step(uv.y,.283);
   float rim=step(uv.x,.34)*step(uv.y,.329)-glass;
   a=mix(c,glaze,mix(.23,glass*.94,strength));
   a+=vec3(.11,.104,.074)*rim*strength;
   a*=1.-.17*strength*step(.42,uv.y);
  }
  vec3 col=a*(vec3(.57,.62,.72)+diff*vec3(.57,.525,.44));
  gl_FragColor=vec4(mix(col,vec3(.74,.819,.843),smoothstep(1550.,6740.,distance(p,cameraPosition))*.88),1.);
 }`})))
 if(d.trees.length){
  const count=d.trees.length/2
  // Tiered crowns of conifers, drawn in one instanced call.
  const crown=new T.LatheGeometry([[0,-.49],[.78,-.42],[1,-.38],[.48,-.14],[.81,-.15],[.34,.092],[.57,.07],[0,.55]].map(p=>new T.Vector2(...p)),6)
  const pines=new T.InstancedMesh(crown,new T.MeshLambertMaterial({flatShading:true,side:T.DoubleSide}),count)
  const o=new T.Object3D()
  for(let j=0;j<count;j++){
   let x=d.trees[2*j],z=d.trees[2*j+1],h=(d.lat>42?15:8)+rand()*(d.lat>42?19:13),w=h*(.26+rand()*.19)
   o.position.set(x,height(x,z)+h*.435,z);o.scale.set(w,h,w);o.rotation.y=rand()*PI;o.updateMatrix()
   pines.setMatrixAt(j,o.matrix);pines.setColorAt(j,new T.Color([0x355a3b,0x264832,0x587539,0x698444][floor(rand()*4)]))
  }
  scene.add(pines)
 }
}
export function createAtlas(R,atlas,source,localBlock=null,districts=null){
 let lookout=false,active=-1,scene,height,markerList=[],goHome,controls,tex
 const camera=new T.PerspectiveCamera(40,innerWidth/innerHeight,1,1300000)
 const bar=document.querySelector('.districts')
 const markers=$('markers'),items=[]
 const map=()=>active===-1
 let redraw=true,viewKey=''
 function init(back){
  goHome=back
  controls=new OrbitControls(camera,R.domElement);controls.enabled=false
  controls.screenSpacePanning=false;controls.rotateSpeed=.58;controls.minPolarAngle=.035
  controls.addEventListener('change',()=>redraw=true)
  $('wide').onclick=()=>select(-1)
  $('valley148').onclick=()=>{
   if(touring){cancel();return}
   touring=true;leg=0;waiting=0
   $('valley148').textContent='结束连飞';$('valley148').setAttribute('aria-pressed',true)
   select(legs[0],false,false,true)
  }
  for(let i of route){
   const b=document.createElement('button')
   b.textContent=i===0?'双桥主城':short[i];b.title=atlas.sites[i][0];b.onclick=()=>select(i)
   items[i]=b;bar.append(b)
  }
  const peaks=document.createElement('button');peaks.textContent='双塔山';peaks.id='twin'
  peaks.onclick=()=>select(1,false,true);items[1].after(peaks)
  bar.onwheel=e=>{if(abs(e.deltaY)>abs(e.deltaX))bar.scrollLeft+=e.deltaY}
 }
 let base,detail,baseHeight,flight=null,coords,cutout={value:new T.Vector2(1e7,1e7)},flying=false
 const overview=atlas.regions[-1]
 coords=atlas.sites.map(([,x,y])=>[(x-overview.lon)*111319.49*cos(overview.lat*PI/180),(overview.lat-y)*111319.49])
 function free(root){
  root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
 }
 const recent=new Map()
 const drop=item=>{
  free(item.node);item.texture.dispose()
  if(window.full48||localBlock)for(const key of ['buildings','trees','wall','streets','zoning'])delete atlas.regions[item.index][key]
 }
 function unload(){
  if(!detail)return
  scene.remove(detail.node);recent.set(detail.index,detail)
  if(recent.size>1){
   const i=recent.keys().next().value;drop(recent.get(i));recent.delete(i)

  }
  cutout.value.set(1e7,1e7);detail=null;redraw=true
 }
 function exit(){
  cancel();controls.enabled=false;controls.removeEventListener('start',cancel);
  document.body.removeAttribute('data-district-error')
  districts?.retain([]);prepared.clear();pendingParts.clear();failedParts.clear()
  markers.replaceChildren();markerList=[];flight=null;flying=false
  if(!scene)return
  unload();recent.forEach(drop);recent.clear();free(scene);base?.dispose();scene=base=tex=height=baseHeight=null
 }
 function boot(){
  scene=new T.Scene()
  scene.background=new T.Color(0x112c35)
  scene.fog=new T.Fog(0xbacfd7,800000,1300000)
  scene.add(new T.HemisphereLight(0xfff9eb,0x95b8c3,2.21))
  const key=new T.DirectionalLight(0xfff2cd,1.79)
  key.position.set(-.6,.9,-.58);scene.add(key)
  tex=base=new T.TextureLoader().load(source(-1),()=>redraw=true)
  base.colorSpace=T.SRGBColorSpace;base.anisotropy=4
  baseHeight=meshTerrain(overview,scene,true,base)
  const mat=scene.children.find(o=>o.isMesh).material
  mat.onBeforeCompile=shader=>{
   shader.uniforms.patchCenter=cutout
   shader.fragmentShader='uniform vec2 patchCenter;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 delta=abs((vMapUv-vec2(.5))*vec2(336000.,-336000.)-patchCenter);
    if(max(delta.x,delta.y)<4460.)discard;
    #include <map_fragment>`)
  }
  height=(x,z)=>{
   if(detail&&max(abs(x-detail.x),abs(z-detail.z))<4460)return detail.y+detail.ground(x-detail.x,z-detail.z)
   return baseHeight(x,z)
  }
  controls.minDistance=100;controls.maxDistance=830000;controls.maxPolarAngle=1.355
  controls.enabled=true;controls.addEventListener('start',cancel)
  pins()
 }
 const legs=[14,13,15,1,0]
 let touring=false,leg=0,waiting=0
 function cancel(){
  flight=null;flying=false;touring=false
  $('valley148').textContent='河谷连飞';$('valley148').setAttribute('aria-pressed',false)
 }
 const prepared=new Set(),pendingParts=new Map(),failedParts=new Set()
 function retainDistricts(wanted){
  if(!districts)return
  const kept=[wanted,detail?.index,...recent.keys()]
  districts.retain(kept)
  for(const i of prepared)if(!kept.includes(i))prepared.delete(i)
  for(const i of pendingParts.keys())if(!kept.includes(i))pendingParts.delete(i)
 }
 function attach(i){
  if(districts&&!prepared.has(i)){
   if(pendingParts.has(i)||failedParts.has(i))return
   const pending=districts.prepare(i)
   pendingParts.set(i,pending)
   pending.then(()=>{
    if(pendingParts.get(i)===pending)prepared.add(i)
   }).catch(()=>{
    if(pendingParts.get(i)!==pending)return
    failedParts.add(i)
    if(scene&&active===i){
     $('english').textContent='片区数据未能载入，点选该片区可重试'
     if(document.body.dataset.guideDistrict===String(i))document.body.dataset.districtError=String(i)
    }
   }).finally(()=>{if(pendingParts.get(i)===pending)pendingParts.delete(i)})
   return
  }
  if(detail?.index===i)return
  const cached=recent.get(i)
  if(cached)recent.delete(i)
  unload()
  if(cached){
   detail=cached
   cutout.value.set(detail.x,detail.z);scene.add(detail.node);tex=detail.texture;redraw=true
   return
  }
  const [x,z]=coords[i],y=baseHeight(x,z),node=new T.Group(),d=atlas.regions[i]
  const texture=new T.TextureLoader().load(source(i),()=>redraw=true)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  const ground=meshTerrain(d,node,false,texture)
  node.position.set(x,y,z)
  const terrain=node.children[0],g=terrain.geometry,pos=g.attributes.position
  function blended(u,v){
   const q=clamp((max(abs(u),abs(v))-3960)/500,0,1),t=q*q*(3-2*q)
   return ground(u,v)*(1-t)+(baseHeight(u+x,v+z)-y+2)*t
  }
  for(let j=0;j<pos.count;j++){
   const u=pos.getX(j),v=pos.getZ(j),q=clamp((max(abs(u),abs(v))-3960)/500,0,1)
   const t=q*q*(3-2*q)
   pos.setY(j,pos.getY(j)*(1-t)+(baseHeight(u+x,v+z)-y+2)*t)
  }
  g.computeVertexNormals()
  terrain.material.onBeforeCompile=shader=>{
   shader.uniforms.globalTex={value:base}
   shader.uniforms.center={value:new T.Vector2(x,z)}
   shader.fragmentShader='uniform sampler2D globalTex;uniform vec2 center;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 m=(vMapUv-vec2(.5))*vec2(9600.,-9600.);
    float edge=max(abs(m.x),abs(m.y));
    if(edge>4461.)discard;
    vec2 gv=vec2(.5)+(center+m)/vec2(336000.,-336000.);
    diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(globalTex,gv).rgb,smoothstep(3960.,4460.,edge));`)
  }
  cutout.value.set(x,z)
  detail={index:i,node,texture,x,z,y,ground:blended,ready:false}
  requestBlock(detail)
  scene.add(node);tex=texture;redraw=true
 }
 // Associate the decoded settlement with this particular model instance.
 function requestBlock(item){
  const i=item.index,d=atlas.regions[i]
  if(d.buildings||item.loading||d.failed)return
  item.loading=true
  const read=localBlock?new Promise(resolve=>requestAnimationFrame(resolve)).then(()=>{
   if(detail===item||recent.get(i)===item)return localBlock(i)
  }):fetch('blocks-'+i+'.json').then(r=>{
   if(!r.ok)throw Error(String(r.status))
   return r.json()
  })
  const current=()=>detail===item||recent.get(i)===item
  read.then(block=>{
   if(!block||!current())return
   Object.assign(d,block)
   if(active===i)heading(i)
   redraw=true
  }).catch(()=>{
   if(!current())return
   d.failed=true;setTimeout(()=>{d.failed=false},5000)
   if(active===i)$('english').textContent='未能加载片区建筑，请检查本地服务后重新进入'
  }).finally(()=>{item.loading=false})
 }
 function lod(){
  let nearest=-1,best=Infinity,t=controls.target
  const dist=camera.position.distanceTo(t)
  for(let j=1;j<coords.length;j++){
   let [x,z]=coords[j],r=hypot(t.x-x,t.z-z)
   if(r<best){best=r;nearest=j}
  }
  const wanted=dist<31000&&best<9500?nearest:null
  if(wanted!=null)attach(wanted)
  else if(detail&&(dist>37000||best>11000))unload()
  retainDistricts(wanted)
  if(detail){
   const d=atlas.regions[detail.index]
   if(!d.buildings)requestBlock(detail)
   if(d.buildings&&!detail.ready&&dist<15500){
    const current=detail
    if(!current.queued){
     current.queued=true
     const build=()=>{
      current.queued=false
      if(detail!==current||!d.buildings||current.ready)return
      settlements(d,current.node,current.ground)
      if(current.index===1)pagodas(current.node,current.ground)
      current.ready=true;redraw=true
     }
     if(window.full48||localBlock)requestAnimationFrame(build);else build()
    }
   }
   for(let j=1;j<detail.node.children.length;j++)detail.node.children[j].visible=dist<17500
  }
  if(!flight){
   const region=dist<22000&&best<5700?nearest:-1
   if(region!==active){lookout=false;heading(region)}
  }
  const near=clamp((dist-6000)/80000,0,1)
  scene.fog.near=max(2130,dist*1.1);scene.fog.far=max(7300,dist*2.86)
  scene.background.set(0xbacfd7).lerp(new T.Color(0x112c35),near)
  camera.near=max(1.22,dist*.00045);camera.far=max(30000,dist*3.75)
  camera.updateProjectionMatrix()
  markers.style.opacity=clamp((dist-28000)/65000,0,1)
  markers.style.visibility=dist<28500?'hidden':'visible'
 }
 function heading(i){
  if(i!==active){
   $('notice48').hidden=true
   document.body.removeAttribute('data-district-error')
  }
  active=i;document.body.classList.toggle('wide',map())
  const d=atlas.regions[i]
  $('name').textContent=map()?'承德全览':atlas.sites[i][0]
  $('english').textContent=map()?'市域及周边地形　 /　 主城 · 16 个片区':i===6?'金山岭段　 /　 长城走向与敌楼示意':i===5?'森林公园片区　 /　 模拟林相':d.failed?'片区数据缺失，请检查本地服务':!d.buildings?'正在载入片区建筑与林地':'中心片区　 /　 '+d.buildings.length.toLocaleString('en-US')+' 个建筑面'
  $('wide').setAttribute('aria-current',map())
  $('twin').setAttribute('aria-current',lookout)
  if(lookout){$('name').textContent='双塔山';$('english').textContent='双滦区　 /　 丹霞石柱与塔顶示意'}
  items.forEach((b,k)=>b.setAttribute('aria-current',!lookout&&i===k))
  if(!map())bar.scrollTo({left:items[i].offsetLeft-bar.clientWidth/2+items[i].clientWidth/2,behavior:'smooth'})
  else bar.scrollTo({left:0,behavior:'instant'})
 }
 function select(i,instant=false,peaks=false,link=false){
  if(!link&&touring)cancel()
  failedParts.delete(i)
  document.body.removeAttribute('data-district-error')
  lookout=peaks
  if(i===0&&!link)return goHome()
  const fresh=!scene
  if(fresh)boot()
  if(i===0){$('name').textContent='双桥主城';$('english').textContent='沿河谷返回主城'}
  else heading(i)
  const [x,z]=map()?[0,0]:coords[i]
  const to=vec(x+(i===6?-274:0),baseHeight(x,z),z+(i===6?-34:i===5?235:0))
  if(lookout){to.x+=twin[0];to.z+=twin[1]}
  const normal=vec(677,1220*min(1.45,max(1,.96/(innerWidth/innerHeight))),1780)
  const offset=lookout?vec(97,43,-19):map()?vec(0,475000*max(1,.693/(innerWidth/innerHeight)),150000):i===6?vec(240,315,516):i===5?vec(-486,332,830):normal
  const from=controls.target.clone(),start=camera.position.clone().sub(from)
  const travel=from.distanceTo(to)
  if(instant||fresh||matchMedia('(prefers-reduced-motion:reduce)').matches||travel<30){
   if(!link)cancel()
   controls.target.copy(to);camera.position.copy(to).add(offset)
  }else{
   flight={from,start,to,offset,time:performance.now(),duration:clamp(2250+travel*.009,2600,4300),travel}
   flying=true
  }
  viewKey='';resize();update();redraw=true
 }
 function reset(){select(active,true,lookout)}
 function resize(){
  camera.aspect=innerWidth/innerHeight
  camera.clearViewOffset();camera.fov=43;camera.updateProjectionMatrix()
  redraw=true;viewKey=''
 }
 function pins(){
  const d=atlas.regions[-1],ns='http://www.w3.org/2000/svg'
  const svg=document.createElementNS(ns,'svg');svg.setAttribute('class','stem');markers.append(svg)
  for(const [i,[long,x,y]] of atlas.sites.entries()){
   if(i>12)continue
   const X=(x-d.lon)*111319.49*cos(d.lat*PI/180),Z=(d.lat-y)*111319.49
   const anchor=vec(X,height(X,Z)+240,Z)
   const line=document.createElementNS(ns,'line'),dot=document.createElementNS(ns,'circle')
   dot.setAttribute('r',3);dot.setAttribute('fill','#ffca77');svg.append(line,dot)
   const label=document.createElement('button')
   label.className='pin'+(i===0?' core':[5,6].includes(i)?' scenic':'')
   label.title=long;label.textContent=short[i];label.onclick=()=>select(i);markers.append(label)
   markerList.push({anchor,line,dot,label})
  }
 }
 function labels(){
  const W=innerWidth,H=innerHeight,narrow=W<700
  const offsets=[[64,-48],[-64,-46],[97,-9],[-86,-21],[56,-34],[-70,-27],[-132,15],[73,-25],[-79,-23],[83,-28],[-72,19],[115,22],[48,36]]
  const taken=[]
  markerList.forEach(({anchor,line,label,dot},i)=>{
   const p=anchor.clone().project(camera)
   const x=(p.x+1)*W*.5,y=(1-p.y)*H*.5
   const visible=Math.abs(p.x)<1&&abs(p.y)<1&&p.z<1&&p.z>0
   dot.style.display=line.style.display=label.style.display=visible?'':'none'
   if(!visible)return
   let [dx,dy]=offsets[i],w=label.offsetWidth,h=label.offsetHeight
   const xx=clamp(x+dx*(narrow?.67:1),w/2+8,W-w/2-68)
   const yy=clamp(y+dy,104,H-167)
   let U=xx,V=yy,score=Infinity
   for(let j=0;j<13;j++)for(let k=0;k<7;k++){
    let r=clamp(xx+Math.ceil(k/2)*(k%2?1:-1)*(w+7),w/2+5,W-w/2-68),q=clamp(yy+Math.ceil(j/2)*(j%2?1:-1)*(h+6),H<500?61:118,H-(H<500?91:145))
    const cost=hypot(xx-r,yy-q)+taken.filter(([a,b,c])=>abs(r-a)<(c+w)*.5+5&&abs(q-b)<h+4).length*400
    if(cost<score){score=cost;U=r;V=q}
   }
   taken.push([U,V,w])
   label.style.transform='translate('+Math.round(U-w/2)+'px,'+Math.round(V-h/2)+'px)'
   for(let [k,v] of Object.entries({x1:x,x2:U,y1:y,y2:V}))line.setAttribute(k,v)
   dot.setAttribute('cx',x);dot.setAttribute('cy',y)
  })
 }
 function update(dt=0,keys){
  if(!scene)return
  if(touring&&!flight&&dt>0){
   waiting+=dt
   if(legs[leg]===0){cancel();goHome();return}
   if(waiting>3.45){waiting=0;select(legs[++leg],false,false,true);return}
  }
  let target=controls.target
  if(flight){
   const {from,start,to,offset,time,duration,travel}=flight
   let u=clamp((performance.now()-time)/duration,0,1),q=u*u*(3-2*u)
   let far=max(start.length(),offset.length())>150000
   let v=far?(start.length()>offset.length()?1-(1-q)**2:q*q):q
   target.lerpVectors(from,to,v)
   const swing=sin(PI*q)**2
   let range=Math.exp(Math.log(start.length())*(1-q)+Math.log(offset.length())*q)
   if(!far)range+=travel*.84*swing
   else range+=travel*.25*swing
   const a=start.clone().normalize().lerp(offset.clone().normalize(),q)
   a.y+=swing*1.12
   camera.position.copy(target).add(a.normalize().multiplyScalar(range))
   if(u===1){flight=null;flying=false;waiting=0}
   redraw=true
  }else if(keys?.size){
   let fw=camera.getWorldDirection(vec());fw.y=0;fw.normalize()
   const side=fw.clone().cross(camera.up)
   const speed=max(145,camera.position.distanceTo(target)*.65)*(keys.has('shift')?3:1)*dt
   const move=fw.multiplyScalar((+keys.has('w')-keys.has('s'))*speed).addScaledVector(side,(+keys.has('d')-keys.has('a'))*speed)
   target.add(move);camera.position.add(move);redraw=true
  }
  for(let k of ['x','z']){
   const delta=clamp(target[k],-156000,156000)-target[k];target[k]+=delta;camera.position[k]+=delta
  }
  lod()
  const y=height(target.x,target.z)+(lookout?25:0)
  camera.position.y=max(camera.position.y+y-target.y,height(camera.position.x,camera.position.z)+39)
  target.y=y;controls.update()
  camera.updateMatrixWorld()
  let k=camera.matrixWorld.elements.map(a=>a.toFixed(4)).join(',')
  if(viewKey!==k){labels();viewKey=k;redraw=true}
 }
 function meta(){
  if(touring)return "河谷连飞　 /　 "+(leg+1)+" · 5　拖动可接管"
  if(flying)return '飞行中　 /　 拖动接管视角'
  if(controls.target.distanceTo(camera.position)>20000)return '市域地形　 /　 长按 W A S D 飞行'
  const {x,z}=controls.target,lat=overview.lat-z/111319.49,lon=overview.lon+x/(111319.49*cos(overview.lat*PI/180))
  return lat.toFixed(4)+'° N　 '+lon.toFixed(4)+'° E　 /　 '+(map()?'地形示意':'中心片区')
 }
 function next(dir){
  const order=[-1,...route.slice(1)]
  select(order[(order.indexOf(active)+dir+order.length)%order.length])
 }
 return {camera,cancel,get detailReady(){return detail?.ready&&!!detail.texture.image},ready:()=>new Promise((ok,bad)=>{
  if(tex.image)return ok()
  const start=performance.now()
  function check(){
   if(tex.image)ok()
   else if(performance.now()-start>15000)bad(new Error('图层未能载入'))
   else requestAnimationFrame(check)
  }
  check()
 }),get controls(){return controls},init,select,reset,resize,exit,update,meta,next,draw(force=false){if(redraw||force){R.render(scene,camera);redraw=false}}}
}
