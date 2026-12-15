import {paintCar} from '../explore/explore.js'
import {filmFrame,perCut} from './route.js'
import {shots,followBoat} from './shots.js'
export function direct(n,cam,focus,settings,player,navIndex){
 const {j,i,light,season,depth,local,rain,dawn}=filmFrame(n,cam,focus,shots)
 const through=j>=26&&j<34,drive=!through&&(i===6||i===24)
 const sec=(n-j*perCut)/24
 let time=(i===97?2:i===36?27:i===6?5.7:i===41?11:i===22?21:i===44?8:n/24-sec)+sec
 settings.cut(j<3?0:j===19?18:through?26:j>=54&&j<58?54:j)
 if(settings.past!==(i===38))settings.setHistory(i===38)
 cam.near=drive||[41,44,45,48,49,51].includes(i)?.12:.55
 player.car.userData.streetShot=i===6
 player.car.visible=false
 if(drive){
  const id=i===24?-2:-1
  const p=navIndex.at(id,i===24?335+local*55:13276+local*48,i===24?1.46:3.18)
  p.surface=navIndex.nearest(p.x,p.y,p.z,true);p.drive=true
  p.look=i===6?.089*Math.cos(Math.PI*local):.042
  cam.fov=i===6?61:62
  player.roll(local*48,0);player.car.userData.active=true
  paintCar(cam,player,p,navIndex,true)
  cam.getWorldDirection(focus).multiplyScalar(19).add(cam.position)
 }
 if(through){
  const t=(n-3120)/24
  const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
  time=t+7.65
  const s=13268+9.4*(t-7),pos=navIndex.at(-1,s,3.18)
  pos.surface=navIndex.nearest(pos.x,pos.y,pos.z,true);pos.drive=true
  player.roll(s-13200,0);player.car.userData.active=true;player.car.userData.streetShot=true
  paintCar(cam,player,pos,navIndex,true)
  const incoming=1-ease(t/8),out=ease((t-14.85)/7.15)
  cam.position.x+=ease((incoming-.41)/.59)*98;cam.position.z+=ease((incoming-.37)/.63)*146
  cam.position.y+=incoming*152+out*87
  focus.set(pos.x+incoming*22,pos.y+1.17+out*20,pos.z-4.31-incoming*122-out*118)
  cam.fov=60-10*incoming-8*out
  if(t>21){
   const a=cam.position.clone(),b=focus.clone(),l=cam.fov
   const knots=[[-770,106,552,-766,36,421,52],[-697,118,381,-545,34,164,52],[-527,97,195,-378,32,32,49],[-378,57,77,-360,23,-29,48],[-333,68,-36,-267,15,-269,52],[-165,101,-337,-110,15,-662,53],[-37,52,-664,41,19,-850,48],[46,41,-769,53,21,-856,47]]
   let u=Math.min(6.999,(t-21)*7/19),k=Math.floor(u),q=u-k
   const v=knots[k].map((b,i)=>{
    let a=knots[Math.max(0,k-1)][i],c=knots[k+1][i],d=knots[Math.min(k+2,7)][i]
    return b+.5*q*(c-a+q*(2*a-5*b+4*c-d+q*(3*b-a-3*c+d)))
   })
   const f=ease((t-21)/2.2)
   cam.position.set(...v.slice(0,3)).lerp(a,1-f);focus.set(...v.slice(3,6)).lerp(b,1-f);cam.fov=l*(1-f)+v[6]*f
  }
  cam.lookAt(focus);cam.near=.12
 }
 if(i===41){cam.position.y+=.021*Math.sin(sec*10.4);cam.position.x+=.023*Math.cos(sec*5.2);cam.lookAt(focus)}
 if(i===36||i===37)settings.trains.ride(cam,focus,time,i-35)
 if(i===22)followBoat(cam,focus,time,local)
 cam.fov+=Math.min(25,Math.max(0,(1.37-cam.aspect)*26))
 cam.updateProjectionMatrix()
 return {i,args:[time,light,rain,drive||through,depth,season,dawn]}
}
