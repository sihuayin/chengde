import {crownForms,crownKinds} from './crownForms.js'
import {plantRandom} from './vegetation.js'

const {cos,sin,PI,sqrt,round}=Math
// Red stores leaf tone, green stores leaf coverage, blue stores bare twigs, and alpha stores the cluster retention rank.
export function vegetationAtlas(){
 const width=1024,height=1024,result=new Uint8Array(width*height*4)
 const layer=()=>Object.assign(document.createElement('canvas'),{width:256,height:256})
 const leaves=layer().getContext('2d',{willReadFrequently:true})
 const phenology=layer().getContext('2d',{willReadFrequently:true})
 const wood=layer().getContext('2d',{willReadFrequently:true})
 for(const [model,kind] of crownKinds.entries()){
  const form=crownForms[model]
  let seed=0
  const random=()=>plantRandom(model,seed++)
  const pine=kind===1||kind>=5,willow=kind===2,shrub=kind===4,column=kind===0
  const trunk=kind>=5?[14,-19,5][kind-5]:3
  leaves.clearRect(0,0,256,256);wood.clearRect(0,0,256,256);phenology.clearRect(0,0,256,256)
  wood.lineCap='round'
  function branch(x,y,u,v,width){
   wood.strokeStyle='#fff';wood.lineWidth=width
   wood.beginPath();wood.moveTo(x,y);wood.quadraticCurveTo(x+(u-x)*.61,y+(v-y)*.19,u,v);wood.stroke()
  }
  if(!shrub){
   branch(128,248,128+trunk,58,pine?5.8:4.7)
   branch(128+trunk*.64,128,130+trunk,39,1.8)
  }
  const clusters=[]
  const branches=pine?25:shrub?24:column?38:34
  for(let i=0;i<branches;i++){
   const h=(i+.7)/branches,side=i%2?1:-1
   const tier=(i%5-2)*4.2
   const y=(shrub?208-140*h:willow?155-114*h:pine?205-170*h:188-153*h)-form.lift*210+
    (pine||shrub?0:tier+15*sin(i*1.19+model))
   const reach=shrub?69*sin(h*PI*.89):willow?95*sin((h+.18)*PI*.79):pine?(kind>=5?101:89)*(1-.83*h):
    (column?80:99)*sin(PI*(.21+.76*h))
   const opening=form.gap*.61*Math.max(0,cos(i*.44+model*1.1))**3
   const x=128+trunk*h+side*reach*(.40+.56*random())*(1-opening)
   const v=y+(random()-.5)*(shrub?49:29)
   const baseY=shrub?247:y+(pine?10:47)
   branch(128+trunk*h*.61,baseY,x,v,shrub?1.65:2.8-1.6*h)
   const forks=willow?4:3
   for(let k=0;k<forks;k++){
    const u=x+(random()-.5)*(pine?43:34)
    const tip=willow?v+form.hang*(63+163*random()):v-4-random()*21
    branch(x,v,u,tip,willow?.95:1.19)
    const w=(5+random()*13)*(willow?.42:1),l=willow?10+random()*20:pine?5+random()*8:6+random()*13
    clusters.push({u,tip,w,l,tone:.28+.42*random()+.16*h,tilt:willow?side*.16:(random()-.5)*.9,retention:round(255*(.14+.80*random()))})
   }
  }
  for(const {u,tip,w,l,tone,tilt,retention} of clusters.sort((a,b)=>a.tone-b.tone)){
   const count=willow?28:pine?31:44
   phenology.fillStyle=`rgb(${retention},${retention},${retention})`
   for(let i=0;i<count;i++){
    const a=random()*2*PI,r=sqrt(random()),dx=cos(a)*r,dz=sin(a)*r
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
