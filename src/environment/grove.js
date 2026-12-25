// V69–70. Tapered branch skeletons with crossed sprays. Geometry in metres per metre of crown height.
import * as T from 'three'
import {common,vegetationMaterial} from './shaders.js'
import {crownForms,crownKinds,crownLeanGLSL,treeDetail,treeDither,treeUploadRange,pineProfiles} from './crownForms.js'
import {branchPoint,selectShoreCasters,shoreShadowStep} from './branchGeometry.js'
import {lakeTrees,lakeBroadleaf,middleTree} from './lakeTrees.js'
import {rootFlare} from './rootFlare.js'
import {weepingWillow} from './weepingWillow.js'
import {yanyuWillows,yanyuPine} from '../buildings/yanyuSite.js'
import {scenicPine} from './scenicPine.js'
const {sin,cos,PI}=Math
export function nearby(scene,U,batches){
 let seed=33565
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const atlas=document.createElement('canvas');atlas.width=1280;atlas.height=256
 const c=atlas.getContext('2d')
 for(let j=0;j<5;j++){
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
  if(j===4){
   // A compact, perforated sprig atlas for small broadleaf clusters. Individual
   // leaves remain separate instead of merging into the old full-arm silhouette.
   const ends=[[-52,-155],[-21,-198],[28,-174],[65,-127]]
   for(const [X,Y] of ends){
    c.strokeStyle='#77745c';c.lineWidth=1.2;c.beginPath();c.moveTo(0,-12);c.quadraticCurveTo(X*.38,Y*.54,X,Y);c.stroke()
    for(let k=0;k<17;k++)for(const side of [-1,1]){
     const t=.23+.75*k/17,spread=(8+12*rnd())*side
     const x=X*t+spread,y=-12+(Y+12)*t+(rnd()-.5)*13
     const tone=116+Math.floor(128*rnd())
     c.fillStyle='rgb('+tone+','+tone+','+tone+')';c.beginPath()
     c.ellipse(x,y,2.8+1.7*rnd(),5.3+3.4*rnd(),side*.59+(rnd()-.5)*.8,0,2*PI);c.fill()
    }
   }
  }else if(j===2){
   // Willow leaves hang from narrow, uneven twigs with air between the sprays.
   for(let k=0;k<7;k++){
    const side=(k-3)*27,length=105+rnd()*116,curve=(rnd()-.5)*35
    const twig=t=>[side*(.16+.84*t)+curve*Math.sin(t*Math.PI),-length*t]
    c.beginPath();c.moveTo(...twig(0));c.strokeStyle='#777963';c.lineWidth=1.2
    for(let i=1;i<=10;i++)c.lineTo(...twig(i/10))
    c.stroke()
    for(let i=0;i<23;i++){
     const t=.09+.90*i/23,[x,y]=twig(t),spread=6+rnd()*6
     const tone=112+Math.floor(134*rnd())
     c.fillStyle='rgb('+tone+','+tone+','+tone+')'
     for(const direction of [-1,1]){
      c.beginPath()
      const base=y+(rnd()-.5)*6,w=2.8+2.7*rnd(),l=10+11*rnd()
      const dx=direction*(spread*.33+2.9*rnd())
      c.moveTo(x,base)
      c.quadraticCurveTo(x+dx*.5-w,base-l*.54,x+dx,base-l)
      c.quadraticCurveTo(x+dx*.5+w,base-l*.27,x,base)
      c.fill()
     }
    }
   }
  }else for(const a of [-.33,.08,.38])spray(0,0,152+rnd()*23,a,2)
  c.restore()
 }
 // Needle fans have gaps between their sprays and a finer silhouette than broad foliage.
 const needles=document.createElement('canvas')
 needles.width=1024;needles.height=256
 const ctx=needles.getContext('2d'),savedSeed=seed
 for(let variant=0;variant<4;variant++){
  ctx.save();ctx.translate(variant*256,0)
  const bend=(variant-1.5)*7
  ctx.strokeStyle='#83775c';ctx.lineWidth=1.55
  ctx.beginPath();ctx.moveTo(128,239);ctx.quadraticCurveTo(121+bend,155,130+bend,37);ctx.stroke()
  for(let b=0;b<9;b++){
   const f=(b+.3)/9,y=222-f*162,x=127+bend*f
   const side=b%2?-1:1,reach=(32+31*rnd())*(1-.47*f)
   const end=x+side*reach,top=y-21-23*rnd()
   ctx.strokeStyle='#827653';ctx.lineWidth=1.2
   ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+side*reach*.5,y-9,end,top);ctx.stroke()
   for(let j=0;j<8;j++){
    const t=.22+.78*j/8,u=x+(end-x)*t,v=y+(top-y)*t
    const tufts=6+Math.floor(rnd()*4)
    for(let k=0;k<tufts;k++){
     const angle=(k/(tufts-1)-.5)*2.1+side*.38+(rnd()-.5)*.35
     const length=10+15*rnd(),shade=Math.round(121+122*rnd())
     ctx.strokeStyle='rgb('+shade+','+shade+','+shade+')';ctx.lineWidth=.85+.50*rnd()
     ctx.beginPath();ctx.moveTo(u,v)
     ctx.quadraticCurveTo(u+sin(angle)*length*.56,v-length*.60,u+sin(angle)*length,v-cos(angle)*length)
     ctx.stroke()
    }
   }
  }
  ctx.restore()
 }
 seed=savedSeed
 const sprayMap=new T.CanvasTexture(atlas);sprayMap.anisotropy=4
 const pineMap=new T.CanvasTexture(needles);pineMap.anisotropy=4
 const vertexShader=treeDetail+crownLeanGLSL+`attribute vec4 root,traits,tag;attribute vec3 paint;
 varying vec3 coord,A,N;varying vec4 tex;varying vec2 plant,treeOrigin;varying float transition;uniform float model;uniform float gust,clockT,quality;
 void main(){
  transition=crownFade(crownDistance(quality,traits.w,root.xyz));
  if(transition>=1.){
   gl_Position=vec4(3.,3.,3.,1.);return;
  }
  float angle=traits.z;
  plant=vec2(traits.w,position.y);treeOrigin=root.xz;
  mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  vec3 p=position;
  p.x+=crownLean(model,traits.w)*p.y*p.y;
  p.z+=(traits.w-.5)*.078*p.y*p.y;
  p.xz*=traits.xy;
  p.xz=turn*p.xz;N=normal;N.xz=turn*(normal.xz/traits.xy);
  float breeze=sin(clockT*1.56+root.z*.063)+.37*sin(2.24*clockT+p.z*4.+angle);
  p.x+=.017*gust*p.y*p.y*breeze;
  if(tag.z>=0.)p.y+=tag.y*.012*sin(p.x*17.+clockT*2.3+angle);
  tex=tag;A=paint;coord=p*root.w+root.xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(coord,1.);
 }`
 // Photo and procedural cutouts share bit-identical UVs in colour and depth.
 const spraySample=`
 uniform sampler2D sprayMap,pineMap,branchlets;
 vec4 shoot(vec4 tag,float kind){
  vec2 uv=clamp(tag.xy,.012,.988);
  if(kind>4.5){
   vec4 needles=texture2D(pineMap,vec2((uv.x+floor(clamp(tag.w,0.,.999)*4.))*.25,uv.y));
   if(tag.w<.61)return needles;
   return texture2D(branchlets,vec2((uv.x+1.)/3.,uv.y));
  }
  if(kind>2.5||kind<.5){
   if(tag.w<.61)return texture2D(sprayMap,vec2((uv.x+4.)*.2,uv.y));
   return texture2D(branchlets,vec2(uv.x/3.,uv.y));
  }
  if(abs(kind-2.)<.1&&tag.w>.64)return texture2D(branchlets,vec2((uv.x+2.)/3.,uv.y));
  return texture2D(sprayMap,vec2((uv.x+kind)*.2,uv.y));
 }`
 const uniforms={...U,sprayMap:{value:sprayMap},pineMap:{value:pineMap}}
 const mat=new T.ShaderMaterial({side:T.DoubleSide,alphaToCoverage:true,uniforms,vertexShader,fragmentShader:common+vegetationMaterial+treeDither+`
 ${spraySample}
 uniform sampler2D bark,barkSurface;
 uniform float model;
 varying vec3 coord,A,N;
 varying vec4 tex;
 varying vec2 plant,treeOrigin;
 varying float transition;
 void main(){
  if(transition>0.&&crownDither()<transition)discard;
  vec3 n=normalize(N),al=vec3(.303,.235,.17)*(.73+.47*noise(coord.xz*37.+coord.y*1.2));
  if(abs(model-18.)<.1&&tex.z<0.){
   vec2 fissure=coord.xz*vec2(61.,53.)+coord.y*vec2(5.5,-1.4);
   float split=noise(fissure+noise(coord.xz*14.+coord.y*3.2)*2.6);
   al=vec3(.37,.29,.205)*(.73+.53*split+.21*noise(2.7*fissure+coord.y*7.));
   al*=.71+.29*smoothstep(.21,.48,split);
  }else if(tex.z< -2.5){
   float grain=noise(vec2(dot(coord.xz,vec2(24.,31.)),coord.y*5.));
   al=vec3(.42,.328,.254)*(.62+.46*grain+.33*noise(coord.xz*32.+coord.y*7.));
  }else if(tex.z< -1.5){
   float fleck=noise(coord.xz*27.+coord.y*16.);
   float mark=smoothstep(.69,.85,noise(vec2(coord.x*4.7+coord.z*3.1,coord.y*8.5+fleck*.65))+.27*(fleck-.5));
   al=mix(vec3(.792,.771,.663),vec3(.187,.157,.143),mark);
  }
  if(tex.z<0.&&distance(coord,cameraPosition)<43.){
   float fade=1.-smoothstep(16.,43.,distance(coord,cameraPosition));
   // Blend the two vertical projections by surface orientation. On top of
   // shallow roots carry the vertical coordinate along the ground instead.
   float w=smoothstep(-.42,.42,abs(n.x)-abs(n.z));
   float top=smoothstep(.61,.95,abs(n.y));
   vec2 uvX=vec2(coord.z,coord.y+(coord.x-treeOrigin.x)*top)/vec2(.93,1.55);
   vec2 uvZ=vec2(coord.x,coord.y+(coord.z-treeOrigin.y)*top)/vec2(.93,1.55);
   vec3 fx=texture2D(barkSurface,uvX).rgb,fz=texture2D(barkSurface,uvZ).rgb;
   vec3 grain=mix(texture2D(bark,uvZ).rgb,texture2D(bark,uvX).rgb,w);
   float rough=mix(fz.b,fx.b,w)*(1.-.23*wetness);
   if(abs(tex.z+2.)<.01)al*=mix(vec3(1.),.63+.86*grain,fade);
   else {
    vec3 tint=abs(tex.z+4.)<.1?vec3(.7,.68,.63):tex.z< -2.5?vec3(1.25,1.12,1.03):vec3(.91,.83,.76);
    al=mix(al,grain*tint,.84*fade);
   }
   al*=1.-.14*wetness*fade;
   vec3 relief=mix(vec3(fz.r-.5,fz.g-.5,top*(fz.g-.5)),vec3(top*(fx.g-.5),fx.g-.5,fx.r-.5),w);
   n=normalize(n+fade*(1.27-.47*rough)*(relief-n*dot(relief,n)));
  }
  float tone=0.,pine=0.,leafAlpha=1.;
  if(tex.z>=0.){
   float typ=tex.z;pine=evergreen(typ);
   vec4 pix=shoot(tex,typ);
   float cutoff=typ>4.5?mix(.28,.17,smoothstep(14.,62.,distance(cameraPosition,coord))):.32;
   if(typ<.5||(typ>2.5&&typ<4.5))cutoff=mix(.32,.14,smoothstep(18.,110.,distance(cameraPosition,coord)));
   // Mips average the air between the narrow lanceolate leaves. Retain
   // filtered shoots at aerial distances, while keeping open gaps below.
   if(abs(typ-2.)<.1)cutoff=mix(.32,.102,smoothstep(9.,68.,distance(cameraPosition,coord)));
   if(model>13.5&&mirror<.5){
    float edge=max(.025,min(.19,fwidth(pix.a)*.72));
    leafAlpha=smoothstep(cutoff-edge,cutoff+edge,pix.a);
    if(leafAlpha<.025)discard;
   }else if(pix.a<cutoff)discard;
   float growth=leafLoss(pine,plant.x);
   if(growth>.002){
    float detail=noise(tex.xy*vec2(44.,51.)+vec2(37.,13.)*(plant.x+tex.w));
    float retention=.55*tex.w+.45*detail;
    if(retention<growth*(.93+.10*tex.y))discard;
   }
   tone=clamp(pix.r/max(.67,pix.a),.12,1.);
   float tip=clamp(.62*tex.y+.38*plant.y,0.,1.);
   al=leafColor(A,typ,plant.x,tone,tip);
   if(abs(typ-2.)<.1)al*=mix(vec3(1.),vec3(.89,.872,.94),1.-snow());
   if(model>13.5)al*=mix(.90,1.035,smoothstep(.12,.86,tex.y));
   // Darken interior shoots and vary the angle of the fine leaf planes.
   float rim=smoothstep(.20,.76,plant.y+.22*(tex.w-.5));
   al*=mix(.78,1.06,rim)*(1.+.12*(tex.w-.5));
   n=normalize(vec3(n.x,.31+tone*.48+.15*tex.w,n.z));
  }
  float shade=shadow(coord+vec3(0.,.32,0.));
  float leafLight=tex.z>=0.?max(0.,dot(n,sun))+(.13*(1.-pine)+.055*pine*step(13.5,model))*max(0.,dot(-n,sun)):max(0.,dot(n,sun));
  vec3 light=lighting(al,.27+.73*leafLight,shade);
  if(tex.z>=0.){
   // Thin leaves catch a small amount of warm light through the blade. The
   // edge term separates overlapping sprays at walking distance without
   // turning the crowns into glowing cards.
   float back=pow(max(0.,dot(normalize(coord-cameraPosition),sun)),3.);
   float transmission=max(0.,dot(-n,sun))*(.071+.12*(1.-pine));
   light+=al*mix(vec3(1.42,1.23,.47),vec3(1.,.77,.35),autumn())
    *back*shade*(.11+.20*tone)*(.42+.58*plant.y)*(1.-night)*(1.-weather)*(1.-snow());
   float edge=pow(clamp(1.-abs(dot(n,normalize(cameraPosition-coord))),0.,1.),2.8);
   light+=al*((transmission*shade+edge*.028)*(1.-night)*(1.-.7*weather));
   light+=leafGlint(n,coord,pine,tone,shade);
  }
  gl_FragColor=vec4(haze(light,coord),leafAlpha);
 }`})
 const pineDepth=new T.ShaderMaterial({side:T.DoubleSide,uniforms,vertexShader,colorWrite:false,fragmentShader:`
  ${spraySample}
  varying vec4 tex;
  void main(){
   if(tex.z>=0.&&shoot(tex,tex.z).a<.32)discard;
   gl_FragColor=vec4(0.);
  }
 `})
 pineDepth.allowOverride=false
 function build(form,model,middle=false){
  const point=[],norm=[],tag=[],index=[]
  const id=crownKinds[model],courtPine=id>=5,pine=id===1,willow=id===2,poplar=id===0,bush=id===4
  const V=(...xyz)=>new T.Vector3(...xyz)
  function stem(a,b,r,d,trunk=false){
   const v=trunk?V(0,1,0):b.clone().sub(a).normalize(),reference=Math.abs(v.z)>.94?V(1,0,0):V(0,0,1)
   const l=reference.cross(v).normalize(),o=l.clone().cross(v),start=point.length/3
   const sides=middle?(trunk?8:3):trunk?14:5
   for(let k=0;k<sides;k++){
    let t=2*PI*k/sides,q=l.clone().multiplyScalar(cos(t)).addScaledVector(o,sin(t))
    point.push(...a.clone().addScaledVector(q,r).toArray(),...b.clone().addScaledVector(q,d).toArray())
    for(let m=0;m<2;m++){norm.push(...q.toArray());tag.push(0,0,courtPine||pine?-3:willow?-4:id===3&&model!==19?-2:-1,1)}
    const i=start+2*k,j=start+2*((k+1)%sides);index.push(i,j,j+1,i,j+1,i+1)
   }
  }
  function limb(a,b,r,d,bend){
   const steps=willow||id===3?(r>=.004?3:r>=.0025?2:1):1
   let last=a
   for(let i=1;i<=steps;i++){
    const t=i/steps,prev=(i-1)/steps
    const next=V(...branchPoint(a.toArray(),b.toArray(),t,bend.toArray()))
    stem(last,next,r+(d-r)*prev,r+(d-r)*t);last=next
   }
  }
  function spray(a,b,w,turn,retention=.16+.78*rnd()){
   const v=b.clone().sub(a).normalize(),side=V(0,0,1).cross(v).normalize().applyAxisAngle(v,turn),n=side.clone().cross(v)
   const k=point.length/3
   if(!middle&&(willow||poplar||id===3||model>=14)){
    // A bowed sprig has a middle row and independently curved edge normals.
    // Its two short planes replace the long, flat triangle fan at mid range.
    for(const h of [0,.5,1])for(const u of [0,1]){
     const width=w*(h===.5?1:h===0?(model>=14?.44:.83):(model>=14?.56:.67))
     const p=a.clone().lerp(b,h).addScaledVector(side,width*(u-.5))
      .addScaledVector(n,h===.5?w*(model>=14?.24:.18):0)
     point.push(...p.toArray())
     norm.push(...n.clone().addScaledVector(side,(u-.5)*.58).normalize().toArray())
     tag.push(u,h,id,retention)
    }
    for(let row=0;row<2;row++){
     const j=k+row*2
     index.push(j,j+1,j+3,j,j+3,j+2)
    }
   }else{
    for(const [u,h] of [[0,0],[1,0],[1,1],[0,1]]){
     point.push(...a.clone().lerp(b,h).addScaledVector(side,w*(u-.5)).toArray())
     norm.push(...n.toArray());tag.push(u,h,id,retention)
    }
    index.push(k,k+1,k+2,k,k+2,k+3)
   }
  }
  if(model>=14){
   const full=model>=19?lakeBroadleaf(model):willow?weepingWillow():scenicPine(model-14)
   const tree=middle?middleTree(full):full
   if(!middle&&model>=17)for(const rings of rootFlare(willow)){
    const base=point.length/3
    for(const [row,ring] of rings.entries()){
     const centre=ring.reduce((p,v)=>p.add(V(...v)),V()).multiplyScalar(1/8)
     for(const [i,v] of ring.entries()){
      point.push(...v)
      norm.push(...V(...v).sub(centre).normalize().toArray())
      tag.push(0,0,willow?-4:model===20?-2:model===19?-1:-3,1)
      const j=base+row*8+i,next=base+row*8+(i+1)%8
      if(row)index.push(j-8,next-8,next,j-8,next,j)
      if(i>=2&&(row===0||row===rings.length-1)){
       if(row)index.push(j-i,j-1,j)
       else index.push(j-i,j,j-1)
      }
     }
    }
   }
   for(const {a,b,r,d,trunk} of tree.branches)stem(V(...a),V(...b),r,d,trunk)
   for(const {a,b,width,turn,retention} of tree.sprigs)spray(V(...a),V(...b),width,turn,retention)
  }else{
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
  const count=profile?.arms??(pine?39:bush?13:willow?20:23)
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
    const forks=opening>.60?3:4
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
      const width=.059+.031*rnd()
      spray(anchor,peak,width,angle+turn)
      if((k+t)%3===0){
       // Crossed, offset sprigs give depth when seen edge-on, within the same
       // branch budget; narrower gaps separate the terminal needle clusters.
       spray(anchor.clone().add(V(-.007,.006,.009)),
        peak.clone().add(V(.010,-.005,-.008)),width*.86,angle+turn+1.37)
      }
     }
    }
    continue
   }
   const lobes=.70+.30*cos(2.7*a+model*.79)+.21*cos(a+model)
   const gap=1-form.gap*.46*Math.max(0,cos(a*.91-model*1.3))**4
   const r=(poplar?.153:pine?.29:willow?.325:bush?.41:.283)*(.70+.37*rnd())*(1-b*(pine?.91:.44))*
    (pine||bush?1:.85+.32*lobes)*gap
   const lift=pine||bush?0:form.lift+(.07+.026*rnd())*cos(a*1.13+model)
   const y=(bush?.04:pine?.18:willow?.36:.31)+b*(pine?.69:bush?.43:.50)+lift
   const at=(u,h,t=a)=>V(u*sin(t),h,u*cos(t)),tip=at(r,y+(pine?-.026:willow?.154:.09)+.07*rnd())
   const joint=at(r*.46,y+(pine?-.012:willow?.133:.084),a-.12)
   const attach=at(0,bush?-.035:y)
   const bow=V(.013*sin(a+.7),willow?.027:.017,.013*cos(a+.7))
   limb(attach,joint,willow?.012:.009,.005,bow)
   limb(joint,tip,.005,.0018,bow.clone().multiplyScalar(.65))
   if(willow){
    const strands=3+(j%3)
    for(let k=0;k<strands;k++){
     const off=k-(strands-1)*.5,direction=a+off*(.19+.09*rnd())
     // Connect every drooping strand to the actual limb, including in winter.
     const bud=joint.clone().lerp(tip,.54+.46*k/(strands-1))
     bud.y+=.002*rnd()
     const shoulder=at(r*(1.03+.26*rnd()),bud.y-.036-.065*rnd(),direction+.06)
     const length=form.hang*(.45+.70*rnd())*(1-.19*lobes)
     const bend=at(r*(1.17+.24*rnd()),shoulder.y-length*.44,direction+.13)
     const droop=at(r*(1.13+.29*rnd()),Math.max(.13,shoulder.y-length),direction+.23)
     limb(bud,shoulder,.0029,.0015,V(.008*sin(direction),.006,.008*cos(direction)))
     limb(shoulder,bend,.0015,.00061,V(.006*sin(direction),-.009,.006*cos(direction)))
     limb(bend,droop,.00061,.00024,V(.004*sin(direction),-.007,.004*cos(direction)))
     const width=.059+.044*rnd()
     // Split the curtain into short sprays with two different planes at each
     // bend. The twigs remain readable when the camera goes round the crown.
     const middle=shoulder.clone().lerp(bend,.64)
     spray(bud,middle,width,direction+off*.53)
     spray(shoulder.clone().lerp(bend,.52),bend,width*.83,direction+.87)
     spray(shoulder.clone().lerp(bend,.92),droop,width*.70,direction+1.47)
     if(k%2===0)spray(bud,shoulder.clone().lerp(bend,.36),width*.74,direction+2.46)
     if(j%4===0){
      const inner=shoulder.clone().lerp(bend,.22)
      spray(inner,bend,width*.61,direction+2.05)
     }
    }
    continue
   }
   if(!pine&&!bush){
    // Small sprays follow secondary forks instead of spanning an entire arm.
    // Crossed, offset pairs give each cluster depth while leaving crown gaps.
    for(let fork=0;fork<3;fork++){
     const side=fork-1,direction=a+side*(.41+.19*rnd())
     const start=joint.clone().lerp(tip,.18+.17*fork)
     const end=at(r*(1.06+.29*rnd()),tip.y+(poplar?.115:.064)+.055*rnd(),direction)
     stem(start,end,.0031,.00065)
     for(let cluster=0;cluster<3;cluster++){
      const base=start.clone().lerp(end,.28+cluster*.31)
      const turn=direction+side*.47+cluster*1.31+(rnd()-.5)*.65
      const peak=base.clone().add(V(.065*sin(turn),.040+.065*rnd(),.065*cos(turn)))
      const width=.103+.033*rnd()
      spray(base,peak,width,turn)
      if(cluster!==1)spray(base.clone().add(V(-.011,.008,.012)),peak.clone().add(V(.014,.006,-.009)),width*.82,turn+1.57)
      if(cluster===1&&fork===1){
       spray(base.clone().add(V(.013, -.018,.017)),peak.clone().add(V(-.026,.019,-.013)),width*.79,turn+1.62)
      }
     }
    }
    continue
   }
   for(let s of [-1,0,1]){
    const z=at(r*1.31,tip.y+(pine?.046:poplar?.238:.143),a+s*(.32+.21*rnd()))
    const start=joint.clone().lerp(tip,.2)
    if(s!==0&&j%2===0){
     const fork=start.clone().lerp(z,.59)
     stem(start,fork,.0039,.001)
     if(pine)spray(fork,at(r*1.49,z.y+.056,a+s*.66),.077,a+s*.67)
    }
    if(pine&&s===0)spray(joint,at(r*1.42,tip.y+.083,a+.23),.125,a-1.1)
    const width=pine?.203:.121+.133*rnd()
    spray(start,z,width,a+s*1.7)
    if(s===0){
     const edge=at(r*(1.28+.22*rnd()),z.y+(.06+rnd()*.09)*(pine?0:1),a+.27)
     spray(start.clone().lerp(z,.22),edge,width*.91,a+1.51)
    }
   }
  }
  }
  const g=new T.InstancedBufferGeometry(),max=model===18?1:model>=19?16:courtPine?64:2400
  g.setAttribute('position',new T.Float32BufferAttribute(point,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  g.setAttribute('tag',new T.Float32BufferAttribute(tag,4))
  g.setIndex(index)
  const roots=new T.InstancedBufferAttribute(new Float32Array(4*max),4),colors=new T.InstancedBufferAttribute(new Float32Array(3*max),3)
  const traits=new T.InstancedBufferAttribute(new Float32Array(4*max),4)
  g.setAttribute('root',roots);g.setAttribute('paint',colors);g.setAttribute('traits',traits)
  const skin=willow?'willowBark':pine||courtPine?'pineBark':'bark'
  const crownMat=mat.clone()
  crownMat.uniforms={...uniforms,model:{value:model},bark:U[skin],barkSurface:U[skin+'Surface']}
  const m=new T.Mesh(g,crownMat);m.frustumCulled=false;scene.add(m)
  return {g,m,roots,colors,traits,max}
 }
 pineDepth.uniforms={...uniforms,model:{value:5}}
 const groups=crownForms.map((form,i)=>build(form,i))
 const middleGroups=crownForms.map((form,i)=>i>=14?build(form,i,true):null)
 const all=[...groups,...middleGroups.filter(Boolean)],last=new T.Vector3(0,1e6,0)
 const selected=selectShoreCasters(batches,[...yanyuWillows,yanyuPine,...lakeTrees.slice(0,2)]),casters=[]
 for(const model of new Set(selected.map(tree=>tree.model))){
  const entries=selected.filter(tree=>tree.model===model),source=groups[model].g
  const g=new T.InstancedBufferGeometry()
  for(const name of ['position','normal','tag'])g.setAttribute(name,source.attributes[name])
  g.setIndex(source.index)
  const roots=new T.InstancedBufferAttribute(new Float32Array(entries.flatMap(tree=>tree.root)),4)
  g.setAttribute('root',roots)
  g.setAttribute('traits',new T.InstancedBufferAttribute(new Float32Array(entries.flatMap(tree=>tree.traits)),4))
  g.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(entries.length*3),3))
  g.instanceCount=entries.length
  const depth=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{...uniforms,model:{value:model}},vertexShader,
   colorWrite:false,fragmentShader:common+vegetationMaterial+`
    ${spraySample}
    varying vec4 tex;varying vec2 plant,treeOrigin;varying float transition;
    void main(){
     if(tex.z>4.5){
      if(shoot(tex,tex.z).a<.32)discard;
     }else if(tex.z>=0.){
      vec4 pix=shoot(tex,tex.z);
      if(pix.a<.32)discard;
      float detail=noise(tex.xy*vec2(44.,51.)+vec2(37.,13.)*(plant.x+tex.w));
      if(.55*tex.w+.45*detail<leafLoss(0.,plant.x)*(.93+.10*tex.y))discard;
     }
     gl_FragColor=vec4(0.);
    }`})
  depth.allowOverride=false
  const mesh=new T.Mesh(g,depth);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh)
  casters.push({mesh,entries})
 }
 function shadowCasters(eye){
  return casters.filter(({entries})=>entries.some(({root})=>(root[0]-eye.x)**2+(root[2]-eye.z)**2<120**2))
   .map(({mesh})=>mesh)
 }
 function shadowInterval(eye){
  const distance=Math.sqrt(Math.min(...selected.map(({root})=>(root[0]-eye.x)**2+(root[2]-eye.z)**2)))
  return shoreShadowStep(distance)
 }
 // Preserve detail over a short reversal to avoid repeatedly swapping all
 // the fine branches of a tree as the camera hovers on its switch radius.
 const levels=new WeakMap()
 let previous=-1
 function update(p){
  const tier=U.quality.value
  if(p.distanceToSquared(last)<9&&tier===previous)return
  previous=tier;last.copy(p)
  for(const o of all)o.g.instanceCount=0
  const range=treeUploadRange(tier)**2,nearRange=[38,64,92][tier]
  for(const [key,[arr,col,types,profiles]] of batches){
   const [u,v]=key.split('_').map(Number)
   if(Math.abs((u+.5)*768-p.x)>635||Math.abs((v+.5)*768-p.z)>635)continue
   if(!levels.has(arr))levels.set(arr,new Uint8Array(types.length))
   const active=levels.get(arr)
   for(let i=0;i<arr.length;i+=4){
    const x=arr[i],y=arr[i+1],z=arr[i+2],h=arr[i+3]
    const distance=(x-p.x)**2+(z-p.z)**2+(y-p.y)**2
    if(distance>range){active[i/4]=0;continue}
    const type=types[i/4],mid=middleGroups[type]
    const limit=nearRange+profiles[i+3]*9+(active[i/4]?5:0)
    const near=!mid||distance<=limit*limit
    active[i/4]=near?1:0
    const {g,roots,colors,traits,max}=near?groups[type]:mid
    const idx=g.instanceCount
    if(idx>=max)continue
    roots.setXYZW(idx,x,y,z,h)
    const j=i/4*3
    colors.setXYZ(idx,col[j],col[j+1],col[j+2])
    traits.setXYZW(idx,profiles[i],profiles[i+1],profiles[i+2],profiles[i+3])
    g.instanceCount++
   }
  }
  for(const {g,m,roots,colors,traits} of all){
   m.visible=!!g.instanceCount;roots.needsUpdate=colors.needsUpdate=traits.needsUpdate=true
  }
 }
 return {update,pines:groups.filter((_,model)=>crownKinds[model]>=5).map(group=>group.m),pineDepth,shadowCasters,shadowInterval}
}
