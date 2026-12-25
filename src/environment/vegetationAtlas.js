import {lakeBroadleaf} from './lakeTrees.js'
import {crownForms,crownKinds,pineProfiles,crownAtlasRows} from './crownForms.js'
import {plantRandom} from './vegetation.js'
import {weepingWillow} from './weepingWillow.js'
import {scenicPine} from './scenicPine.js'

const {cos,sin,PI,sqrt,round}=Math
// Red stores leaf tone, green stores leaf coverage, blue stores bare twigs, and alpha stores the cluster retention rank.
export function vegetationAtlas(){
 const width=1024,height=256*crownAtlasRows,result=new Uint8Array(width*height*4)
 const layer=()=>Object.assign(document.createElement('canvas'),{width:256,height:256})
 const leaves=layer().getContext('2d',{willReadFrequently:true})
 const phenology=layer().getContext('2d',{willReadFrequently:true})
 const wood=layer().getContext('2d',{willReadFrequently:true})
 for(const [model,kind] of crownKinds.entries()){
  const form=crownForms[model]
  let seed=0
  const random=()=>plantRandom(model,seed++)
  const pine=kind===1||kind>=5,willow=kind===2,shrub=kind===4,column=kind===0
  const profile=kind>=5?pineProfiles[kind-5]:null
  const trunk=kind>=5?[14,-19,5][kind-5]:3
  leaves.clearRect(0,0,256,256);wood.clearRect(0,0,256,256);phenology.clearRect(0,0,256,256)
  wood.lineCap='round'
  function branch(x,y,u,v,width){
   wood.strokeStyle='#fff';wood.lineWidth=width
   wood.beginPath();wood.moveTo(x,y);wood.quadraticCurveTo(x+(u-x)*.61,y+(v-y)*.19,u,v);wood.stroke()
  }
  if(model>=14){
   const tree=model>=19?lakeBroadleaf(model):willow?weepingWillow():scenicPine(model-14),project=p=>[128+p[0]*240,242-p[1]*240]
   for(const {a,b,r,d} of tree.branches){
    const [x,y]=project(a),[u,v]=project(b)
    branch(x,y,u,v,Math.max(.58,(r+d)*240))
   }
   for(const {a,b,width,retention} of tree.sprigs){
    const x=128+(a[0]*.35+b[0]*.65)*240,y=242-(a[1]*.35+b[1]*.65)*240
    const reach=Math.max(4.1,Math.abs(b[0]-a[0])*113+width*72)
    const rise=Math.max(2.1,Math.abs(b[1]-a[1])*78+width*43)
    const rank=round(retention*255)
    phenology.fillStyle=`rgb(${rank},${rank},${rank})`
    for(let k=0;k<39;k++){
     const angle=random()*2*PI,radius=sqrt(random()),u=x+cos(angle)*radius*reach,v=y+sin(angle)*radius*rise
     if(u<5||u>251||v<5||v>250)continue
     const tone=round(255*(.32+.24*random()+.13*a[1]-.12*radius))
     leaves.strokeStyle=`rgb(${tone},${tone},${tone})`;leaves.lineWidth=model>=19?2.53:.85
     const length=model>=19?2.6+random()*2:willow?2+random()*4:1.2+1.9*random(),tilt=(random()-.5)*1.7
     leaves.beginPath();leaves.moveTo(u,v);leaves.lineTo(u+sin(tilt)*length,v-cos(tilt)*length);leaves.stroke()
     phenology.beginPath();phenology.ellipse(u,v,1.1,2.1,tilt,0,2*PI);phenology.fill()
    }
   }
  }else{
  if(!shrub){
   branch(128,248,128+trunk,58,pine?5.8:4.7)
   branch(128+trunk*.64,128,130+trunk,39,1.8)
  }
  const clusters=[]
  const branches=pine?25:shrub?24:column?38:34
  for(let i=0;i<branches;i++){
   // Interrupted secondary branches leave small sky windows. The staggered
   // gaps vary by crown model instead of cutting a horizontal canopy edge.
   if(!pine&&!shrub&&(i+model*3)%9===4)continue
   const h=(i+.7)/branches,side=i%2?1:-1
   const tier=(random()-.5)*18
   const lobe=sin(i*.78+model*1.93)*sin(i*.31+model*.47)
   const crownHeight=profile?profile.start+(.96-profile.start)*h:0
   const y=(profile?242-crownHeight*218:shrub?208-140*h:willow?155-114*h:pine?205-170*h:188-153*h)-form.lift*210+
    (pine||shrub?0:tier+15*sin(i*1.19+model))
   const reach=profile?profile.reach*242*(1-.69*h):shrub?69*sin(h*PI*.89):willow?95*sin((h+.18)*PI*.79):pine?89*(1-.83*h):
    (column?80:99)*sin(PI*(.21+.76*h))
   const opening=form.gap*.78*Math.max(0,cos(i*.44+model*1.1))**3
   const x=128+trunk*h+side*reach*(.40+.56*random())*(1-opening)*(pine||shrub?1:.83+.24*lobe)
   const v=y+(random()-.5)*(shrub?49:35)+lobe*(pine?6:13)
   const baseY=shrub?247:y+(pine?10:47)
   branch(128+trunk*h*.61,baseY,x,v,shrub?1.65:2.8-1.6*h)
   const forks=willow?3+(i%3===0?1:0):pine||shrub?3:2+(i+model)%2
   for(let k=0;k<forks;k++){
    let u=x+(random()-.5)*(profile?26:pine?43:willow?34:42)
    let tip=willow?v+form.hang*(63+163*random()):v-4-random()*(pine?21:29)
    if(!pine&&!shrub)tip+=lobe*12+(k-1)*7
    const w=(5+random()*(profile?9:pine||willow?13:16))*(willow?.39:pine||shrub?1:.87),l=willow?9+random()*19:pine?5+random()*8:7+random()*15
    // Keep full terminal clusters inside each atlas cell. Canvas clipping
    // otherwise leaves straight cuts across the tops and hanging foliage.
    // Compress only the overflowing fringe. Clamping many tips to the same
    // boundary aligned their leaf ellipses into a straight canopy edge.
    const lo=l+7,hi=249-l
    if(tip>hi-18)tip=hi-18+18*Math.tanh((tip-hi+18)/18)
    if(tip<lo+18)tip=lo+18+18*Math.tanh((tip-lo-18)/18)
    u=Math.max(w+7,Math.min(249-w,u))
    branch(x,v,u,tip,willow?.95:1.19)
    clusters.push({u,tip,w,l,tone:.28+.42*random()+.16*h,tilt:willow?side*.16:(random()-.5)*.9,retention:round(255*(.14+.80*random()))})
   }
  }
  for(const {u,tip,w,l,tone,tilt,retention} of clusters.sort((a,b)=>a.tone-b.tone)){
   const count=willow?30:pine?31:shrub?49:43
   phenology.fillStyle=`rgb(${retention},${retention},${retention})`
   for(let i=0;i<count;i++){
    const a=random()*2*PI,r=sqrt(random())*(.91+.18*sin(a*3+u)+.12*cos(a*5+tip)),dx=cos(a)*r,dz=sin(a)*r
    const value=round(255*(tone+.16*random()-.13*r+.055*dx-.055*dz))
    leaves.fillStyle=`rgb(${value},${value},${value})`
    const x=u+dx*w+dz*l*tilt,y=tip+dz*l
    if(x<5||x>251||y<5||y>250)continue
    const shape=new Path2D()
    shape.ellipse(x,y,willow||pine?.55+random()*1.24:1.1+random()*2.55,
     willow?1.9+random()*3.5:pine?.8+random()*2.65:1.3+random()*2.62,tilt+random()*.9,0,2*PI)
    leaves.fill(shape);phenology.fill(shape)
   }
  }
  }
  const foliage=leaves.getImageData(0,0,256,256).data,bark=wood.getImageData(0,0,256,256).data
  const ranks=phenology.getImageData(0,0,256,256).data
  const tx=model%4*256,ty=Math.floor(model/4)*256
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
   const i=(y*256+x)*4,j=((ty+255-y)*width+tx+x)*4
   result[j]=round(foliage[i]*foliage[i+3]/255)
   result[j+1]=foliage[i+3]
   result[j+2]=bark[i+3]
   result[j+3]=round(ranks[i]*ranks[i+3]/255)
  }
 }
 return {data:result,width,height}
}
