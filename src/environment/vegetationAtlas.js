import {plantRandom} from './vegetation.js'

const {cos,sin,PI,sqrt,round}=Math
// Red stores leaf tone, green stores leaf coverage, and blue stores bare twigs.
export function vegetationAtlas(){
 const result=document.createElement('canvas')
 result.width=1024;result.height=512
 const output=result.getContext('2d')
 const layer=()=>Object.assign(document.createElement('canvas'),{width:256,height:256})
 const leaves=layer().getContext('2d',{willReadFrequently:true})
 const wood=layer().getContext('2d',{willReadFrequently:true})
 for(let kind=0;kind<8;kind++){
  let seed=0
  const random=()=>plantRandom(kind,seed++)
  const pine=kind===1||kind>=5,willow=kind===2,shrub=kind===4,column=kind===0
  const trunk=kind>=5?[14,-19,5][kind-5]:3
  leaves.clearRect(0,0,256,256);wood.clearRect(0,0,256,256)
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
   const y=shrub?208-140*h:willow?149-112*h:pine?205-170*h:188-153*h
   const reach=shrub?69*sin(h*PI*.89):willow?95*sin((h+.18)*PI*.79):pine?(kind>=5?101:89)*(1-.83*h):
    (column?80:99)*sin(PI*(.21+.76*h))
   const x=128+trunk*h+side*reach*(.375+.60*random())
   const v=y+(random()-.5)*(shrub?49:29)
   const baseY=shrub?247:y+(pine?10:47)
   branch(128+trunk*h*.61,baseY,x,v,shrub?1.65:2.8-1.6*h)
   const forks=willow?4:3
   for(let k=0;k<forks;k++){
    const u=x+(random()-.5)*(pine?43:34)
    const tip=willow?v+22+random()*53:v-5-random()*19
    branch(x,v,u,tip,willow?.95:1.19)
    const w=(6+random()*14)*(willow?.50:1),l=willow?12+random()*22:pine?5+random()*8:8+random()*13
    clusters.push({u,tip,w,l,tone:.28+.42*random()+.16*h,tilt:willow?side*.23:(random()-.5)*.9})
   }
  }
  for(const {u,tip,w,l,tone,tilt} of clusters.sort((a,b)=>a.tone-b.tone)){
   const count=willow?32:pine?31:46
   for(let i=0;i<count;i++){
    const a=random()*2*PI,r=sqrt(random()),dx=cos(a)*r,dz=sin(a)*r
    const value=round(255*(tone+.16*random()-.13*r+.055*dx-.055*dz))
    leaves.fillStyle=`rgb(${value},${value},${value})`
    leaves.beginPath()
    leaves.ellipse(u+dx*w+dz*l*tilt,tip+dz*l,
     willow||pine?.55+random()*1.24:1.1+random()*2.55,
     willow?1.9+random()*3.5:pine?.8+random()*2.65:1.3+random()*2.62,tilt+random()*.9,0,2*PI)
    leaves.fill()
   }
  }
  const foliage=leaves.getImageData(0,0,256,256).data,bark=wood.getImageData(0,0,256,256).data
  const tile=output.createImageData(256,256)
  for(let i=0;i<tile.data.length;i+=4){
   tile.data[i]=foliage[i]
   tile.data[i+1]=foliage[i+3]
   tile.data[i+2]=bark[i+3]
   tile.data[i+3]=255
  }
  output.putImageData(tile,kind%4*256,kind<4?256:0)
 }
 return result
}
