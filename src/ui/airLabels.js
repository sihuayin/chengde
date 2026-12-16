import {Vector3} from 'three'
import {landmarks,colors} from './mapPlaces.js'

// Project modelled subjects only. A POI coordinate alone doesn't identify a facade.
export function airLabels(cam,height){
 const layer=document.getElementById('airLabels'),toggle=document.getElementById('showAirLabels')
 const point=new Vector3(),nodes=new Map()
 for(const site of landmarks){
  const label=document.createElement('span')
  label.textContent=site.name
  label.style.color=colors[site.kind]
  label.hidden=true
  layer.append(label);nodes.set(site,label)
 }
 toggle.onchange=()=>{layer.hidden=!toggle.checked}
 return enabled=>{
  const eye=cam.position
  const hidden=!enabled||!toggle.checked||eye.y-height(eye.x,eye.z)<32
  if(layer.hidden!==hidden)layer.hidden=hidden
  if(hidden)return
  const w=innerWidth,h=innerHeight,small=w<=600
  const occupied=[]
  for(const [site,label] of nodes){
   const {x,y,z}=site.pin
   const distance=point.set(x,y,z).distanceTo(eye)
   const range=site.id<=10?3500:site.id<=19?1800:850
   point.project(cam)
   const a=Math.round((point.x+1)*w/2),b=Math.round((1-point.y)*h/2)
   const half=site.name.length*7.5+15
   const visible=occupied.length<(small?3:6)&&distance<range&&point.z>-1&&point.z<1&&
    a>half+12&&a<w-half-(small?60:110)&&b>150&&b<h-(small?205:258)&&
    (a-half>450||b>(small?270:245))&&
    !occupied.some(([u,v,l])=>Math.abs(a-u)<half+l&&Math.abs(b-v)<64)
   if(label.hidden===visible)label.hidden=!visible
   if(!visible)continue
   occupied.push([a,b,half])
   label.style.transform='translate('+a+'px,'+b+'px) translate(-50%,-100%)'
  }
 }
}
