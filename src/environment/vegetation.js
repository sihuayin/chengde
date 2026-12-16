import {courtPines} from '../buildings/pineCourt.js'

const {abs,cos,floor,hypot,max,min,round,sin,PI}=Math
const courtShapes=new Map(courtPines.map(([x,z,,shape])=>[`${x},${z}`,shape]))
const smooth=(a,b,x)=>{
 const t=max(0,min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
export function plantRandom(x,z,salt=0){
 let key=Math.imul(round(x*64),0x9e3779b1)^Math.imul(round(z*64),0x85ebca77)^Math.imul(salt,0x27d4eb2d)
 key=Math.imul(key^(key>>>16),0x7feb352d)
 key=Math.imul(key^(key>>>15),0x846ca68b)
 return ((key^(key>>>16))>>>0)/4294967296
}

const colors=[[.32,.43,.22],[.172,.315,.182],[.321,.433,.216],[.349,.452,.225],[.294,.399,.179],[.244,.326,.206]]
const heights=[1.07,.99,1.01,.97,1,1]
export function plantForm(x,y,z,h,site,placement){
 const random=salt=>plantRandom(x,z,salt)
 const patch=sin(x*.033+z*.017)+cos(z*.024-x*.009)
 const region=sin(x*.007-z*.014)
 const sample=random(1)
 let kind=sample<.25?0:sample<.43?1:3
 if(placement==='pine')kind=5+(courtShapes.get(`${x},${z}`)??floor(sample*3))
 else if(placement==='shrub'||h<3.31)kind=4
 else if((site.shore<24||y<21&&abs(x)<430)&&sample<.75)kind=2
 else if(y>52&&(patch>.41||y>155&&sample<.58))kind=1
 else if(y>61&&region>.31)kind=3
 else if(z>482&&z<712&&abs(x+772)<43)kind=sample<.33?0:3

 const court=kind>=5
 const localScale=(random(2)+random(3)-1)*(court?.15:kind===4?.48:.38)
 const population=placement?0:(.12*site.grove-.14*site.exposed)
 const width=1+(random(4)-.5)*(court?.14:.43)+population*.48
 const depth=1+(random(5)-.5)*(court?.14:.49)+population*.35
 const height=h*heights[min(kind,5)]*(1+localScale+population)
 const warmth=random(6)-.5, light=1+(random(7)-.5)*.20+.042*site.grove
 const [r,g,b]=colors[min(kind,5)]
 const tint=[r*light+warmth*.041,g*light+warmth*.013,b*light-warmth*.037]
 return {kind,height,tint,profile:[width,depth,random(8)*2*PI,random(9)]}
}

const cell=64
const cellKey=(x,z)=>x+1024*z
function insert(grid,item,x0,z0,x1,z1){
 for(let v=floor(z0/cell);v<=floor(z1/cell);v++)for(let u=floor(x0/cell);u<=floor(x1/cell);u++){
  const key=cellKey(u,v)
  let entries=grid.get(key)
  if(!entries)grid.set(key,entries=[])
  entries.push(item)
 }
}
function segment(a,b){
 const [x,z]=a,dx=b[0]-x,dz=b[1]-z
 return {x,z,dx,dz,inv:1/(dx*dx+dz*dz||1)}
}
function segmentDistance(x,z,line){
 const {x:a,z:b,dx,dz,inv}=line
 const u=x-a,v=z-b,t=min(1,max(0,(u*dx+v*dz)*inv))
 return (u-dx*t)**2+(v-dz*t)**2
}

export function vegetationHabitat(d,height){
 const shores=new Map(),buildings=new Map()
 for(const polygon of d.water)for(const ring of polygon)for(let i=0;i<ring.length;i++){
  const a=ring[i],b=ring[(i+1)%ring.length]
  insert(shores,segment(a,b),min(a[0],b[0])-28,min(a[1],b[1])-28,max(a[0],b[0])+28,max(a[1],b[1])+28)
 }
 const hidden=new Set(d.boulevard.hide)
 d.buildings.forEach(([, , [ring]],i)=>{
  if(!ring?.length||hidden.has(i)||d.districts.use[i]===8)return
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity
  for(const [x,z] of ring){x0=min(x0,x);z0=min(z0,z);x1=max(x1,x);z1=max(z1,z)}
  insert(buildings,{ring,x0,z0,x1,z1},x0-19,z0-19,x1+19,z1+19)
 })
 function edges(x,z){
  const key=cellKey(floor(x/cell),floor(z/cell))
  let shore=28**2,building=19**2
  for(const line of shores.get(key)||[])shore=min(shore,segmentDistance(x,z,line))
  for(const {ring,x0,z0,x1,z1} of buildings.get(key)||[]){
   if(max(x0-x,x-x1,0)**2+max(z0-z,z-z1,0)**2>=building)continue
   let inside=false
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length]
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]))inside=!inside
    building=min(building,segmentDistance(x,z,segment(a,b)))
   }
   if(inside){building=0;break}
  }
  return {shore:Math.sqrt(shore),building:Math.sqrt(building)}
 }
 function site(x,y,z){
  const boundary=edges(x,z)
  const grove=.56*sin(x*.032+z*.018)*cos(z*.028-x*.013)+.30*sin(x*.009-z*.016)+.14*cos(x*.123+z*.092)
  let exposed=0
  if(y>85){
   const e=height(x+32,z),w=height(x-32,z),n=height(x,z-32),s=height(x,z+32)
   const crest=max(y-(e+w)*.5,y-(n+s)*.5)
   exposed=smooth(2.4,11,crest)*smooth(85,168,y)
  }
  return {...boundary,grove,exposed}
 }
 return {site,edges}
}

export function treeDensity({shore,building,grove,exposed},slope,h){
 // On exposed crests clearings widen, with irregular denser pockets on the slopes below.
 const canopyWidth=max(1.6,min(6.5,h*.32))
 const shoreMargin=4.6+4.5*grove
 const buildingMargin=1.7+canopyWidth+max(0,grove)*4.2
 const shoreRetention=.14+.86*smooth(shoreMargin,shoreMargin+12,shore)
 const buildingRetention=smooth(buildingMargin,buildingMargin+8.5,building)
 return shoreRetention*buildingRetention*(.93+.07*grove)
  *(1-exposed*(.38-.19*grove))*(1-.36*smooth(.36,.70,slope))
}
