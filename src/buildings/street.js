import {streetscape} from './streetFurniture.js'
import {walker} from '../traffic/people.js'
import * as T from 'three'
const {sin,cos,PI}=Math
import {center,sidewalk,strip} from './sidewalk.js'
export {center}
const shops=['热河书局','山城茶庄','承德小馆','鲜花铺','山野咖啡','秋实果蔬','老街照相馆','杏仁茶','长巷面馆','松风文具','塞外糕点','栗香坊','山庄客舍','北方药房','双桥食堂','塞上人家']
export function street({box,line,quad,height,placeLamp,scene,U,rand,flush,paths,plant}){
 const C=document.createElement('canvas');C.width=C.height=64
 const ctx=C.getContext('2d'),grad=ctx.createRadialGradient(32,32,1,32,32,32)
 grad.addColorStop(0,'rgba(11,14,22,.59)');grad.addColorStop(.58,'rgba(11,14,22,.36)');grad.addColorStop(1,'rgba(11,14,22,0)')
 ctx.fillStyle=grad;ctx.fillRect(0,0,64,64)
 const soft=new T.MeshBasicMaterial({map:new T.CanvasTexture(C),transparent:true,depthWrite:false})
 const shade=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2)
 const signs=[],details=[],lamps=[],Y=14.98
 const ambient=new T.HemisphereLight(0xfffffa,0x898481,2.16);scene.add(ambient)
 const sun=new T.DirectionalLight(0xffe5bf,1.34);sun.position.set(-8,11,5);scene.add(sun)
 const leafMat=new T.MeshLambertMaterial({color:new T.Color(0x54713d).convertLinearToSRGB()})
 const sign=(x,y,z,w,h,text,color,side=1,angle=side*PI/2)=>{
  const C=document.createElement('canvas');C.width=768;C.height=144
  let a=C.getContext('2d')
  a.fillStyle='#'+color.toString(16).padStart(6,'0');a.fillRect(0,0,C.width,144)
  a.fillStyle='#f4dfb0';a.textAlign='center';a.textBaseline='middle'
  a.font='bold 87px "Songti SC","STSong",serif'
  const cells=[...text];let step=Math.min(122,697/cells.length)
  cells.forEach((ch,i)=>a.fillText(ch,384+step*(i-(cells.length-1)/2),75))
  a.strokeStyle='#dfc18b';a.lineWidth=2;a.strokeRect(7,7,754,130)
  let tex=new T.CanvasTexture(C);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  tex.colorSpace=T.NoColorSpace
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
  mesh.position.set(x,y,z);mesh.rotation.y=angle;scene.add(mesh);signs.push(mesh)
 }
 const {solid,objects,occupy,lane}=sidewalk(box)
 streetscape({box,line,sign,scene,center,Y,solid,occupy})
 for(const sign of [-1,1]){
  const x=z=>center(z)+sign*strip
  for(let z=493;z<705;z+=4){
   if(Math.abs(z-584)<8)continue
   for(let k=-1;k<=1;k++)line([x(z)+k*.095,15.134,z],[x(z+4)+k*.095,15.134,z+3.95],.032,.015,0xf1c460)
   if((z-493)%32===0){
    const X=center(z)+8.04*sign
    solid(X,15.092,z,.58,.94,1.06,0x37534c)
    box(X,15.98,z,.66,.13,1.15,0x78674e)
    for(let k of [-1,1]){
     box(X-.3*sign,15.73,z+.256*k,.043,.139,.38,0x222c2b)
     box(X-.31*sign,15.38,z+.256*k,.043,.21,.27,k>0?0x5481ad:0x72956f)
    }
   }
  }
 }
 // Small merchants along the mapped street edges. Names and shopfronts are illustrative.
 for(const [id,label,ink] of [[917,'二仙居西街',0x264d50],[973,'大佟沟路',0x863d28],[1034,'火神庙街区',0x30475a]]){
  const {points,w}=paths.find(a=>a.id===id)
  const start=id===1034?.61:id===917?.42:.23
  const names=['松云茶铺','热河饽饽','竹影书屋','山城菜馆','风物小集','山野咖啡','塞外山货','松仁酥']
  for(let j=0;j<8;j++){
   const i=Math.floor((points.length-2)*(start+j*(id===1034?.043:id===917?.054:.08)))
   const [x,y,z]=points[i],[u,_,v]=points[i+1]
   const a=Math.atan2(v-z,u-x),side=j%2?1:-1,b=w*.5+2.3
   const at=(f,o,h)=>[x+f*cos(a)-o*sin(a)*side,y+h,z+f*sin(a)+o*cos(a)*side]
   const seg=(f,g,o,h,t,d,c,k=0)=>line(at(f,o,h),at(g,o,h),t,d,c,k)
   const c=[ink,0x975232,0x2a5146,0x504343][j%4]
   const p=at(0,b,0)
   seg(-3.25,3.25,b+1,3.69,3.1,5.7,0xa18872)
   seg(-3.38,3.38,b+1,3.9,3.57,.29,0x514c46)
   seg(-3.23,3.23,b-.62,2.86,.16,2.86,0x385564,8)
   seg(-3.23,3.23,b-.69,3.68,.25,.96,c)
   for(let f=-3;f<=3;f++)seg(f-.043,f+.043,b-.77,2.74,.14,2.96,0xb19b77)
   for(let k=0;k<10;k++)seg(k*.64-3.2,k*.64-2.56,b-1.01,2.78,1.15,.15,k%2?0xe8c880:c)
   for(let s of [-1,1]){
    const pos=at(2.53*s,b-1.22,1.97)
    box(...pos,.41,.61,.48,0xc7452a,0,.7)
    box(...at(2.53*s,b-1.22,1.86),.24,.12,.25,0xf5b75b,3)
   }
   sign(...at(0,b-.85,3.23),4.46,.81,j===0?label:names[(j+id)%8],c,1,side>0?PI-a:-a)
  }
 }
 // Street furniture follows the local axis of Nanyingzi Street.
 for(let side of [1,-1]){
  for(let j=0;j<16;j++){
   const z=501+j*12.8,x=center(z)+side*13.7
   if(Math.abs(z-585)<14||Math.abs(z-636)<31&&side===1)continue
   box(x-side*.98,Y+3.25,z,.13,1.88,.13,0x393c37)
   for(let s of [-1,1])box(x-side*.79,Y+2.8,z+s*.18,.55,.056,.049,0xc69356)
   box(x-side*1.13,Y+.134,z,.48,.97,.81,0x4b3730,0,.84)
   for(let sign of [-1,1])signBoard(sign)
   function signBoard(dir){
    sign(x-side*1.13,Y+.709,z+.421*dir,.46,.497,j%2?'茶':'食',0x28473d,1,dir<0?PI:0)
   }
  }
  for(let j=0;j<22;j++){
   if(side<0&&j===9)continue
   let z=496+j*10,x=center(z)+side*10.7
   box(x,Y-.77,z,6.6,.86,10.03,0xb5aa97,7)
   box(x-side*3.22,Y-.18,z,.25,.34,10.06,0xded6c4)
   const band=v=>[center(v)+side*strip,Y+.13,v]
   line(band(z-5),band(z+5),.35,.031,0xce9e47)
   for(let k=0;k<6;k++)box(x,Y+.103,z-4.9+k*1.67,6.32,.015,.032,0x847e71)
  }
  for(let j=0;j<16;j++){
   let z=506+j*12.8,x=center(z)+side*18.98
   if((j===6||j===7)||(side===1&&j>=8&&j<=12))continue
   let h=8+3.3*([2,1,3,0,1,2,3,1,2,4,3,1,1,0,2,3][j])
   let walls=[0xcabdac,0xb9b4a6,0xcca993,0xb5b8b4,0xc9b49a]
   let name=shops[(j+(side<0?0:7))%16],color=[0x205147,0x953624,0x2a4553,0x583930,0x975236][(j+side+1)%5]
   let X=x-5.03*side
   box(x,Y-1,z,10,1+h,12.72,walls[(j+2-side)%5],1)
   box(x,Y+h,z,10.45,.6,12.84,0x514f49)
   box(X,Y-.5,z,.2,5.4,12.8,0x4e4031)
   for(let k=-2;k<=2;k++){
    box(X-.13*side,Y+.25,z+k*2.37,.18,3.23,2.24,k?0x44616a:0x293837,8)
    box(X-.24*side,Y+2.83,z+k*2.37,.08,.072,2.27,0xb9b4a7)
    box(X-.24*side,Y+.26,z+k*2.37,.09,2.86,.076,0xa7a397)
    if(k!==0)box(X-.25*side,Y+1.48,z+k*2.37,.13,.16,1.91,0xe2b779,3)
   }
   // Glazed display bays with shelves, books and ceramic jars.
   for(let k of [-1,1])for(let h of [.58,1.13,1.69]){
    box(X-side*.378,Y+h,z+k*2.22,.49,.052,1.72,0x9d744d)
    for(let m=0;m<6;m++){
     const a=Y+h+.05,b=z+k*2.22+(m-2.5)*.25
     box(X-side*.406,a,b,.223,.22+.08*((m+j)%3),.19,[0xd9be89,0x974734,0x45745f,0xe5d7b1][(m+j)%4],0,j%2?1:.77)
     if(j%2===0)box(X-side*.408,a+.22+.08*((m+j)%3),b,.116,.05,.12,0xf0c16b)
    }
   }
   for(let p=-6;p<=6;p++){
    let u=X-side*.64,v=z+p*.905
    if((j+side)%3!==0){
     quad([u,Y+3.54,v],[u,Y+3.54,v+.902],[u-side*.96,Y+2.97,v+.902],[u-side*.96,Y+2.97,v],p%2===0?color:0xdcbf92)
     box(u-side*.96,Y+2.82,v+.45,.04,.16,.9,p%2===0?color:0xcab89b)
    }
   }
   for(let s of [-1,1]){
    const u=X-side*.39,v=z+.26*s
    box(u,Y+.82,v,.071,.74,.07,0xe5c687)
    box(X-side*.27,Y+2.18,z+4.62*s,.12,.44,1.24,0xffcf91,3)
    box(X-side*.31,Y+1.94,z+4.62*s,.23,.18,1.4,0x403c31)
    for(let m=0;m<3;m++)box(X-side*.28,Y+.25+m*.41,z+s*3.29,.14,.067,1.6,0xb78662)
    if(j%3!==1){
     box(X-side*.56,Y+.1,z+s*5.31,.74,.55,.75,0x936044,0,1.15)
     for(let t=-1;t<=1;t++)box(X-side*.56,Y+.61,z+s*5.31+t*.17,.49,.57-.22*Math.abs(t),.39,0x546633,0,.56)
    }
   }
   box(X-.56*side,Y+3.42,z,1.35,.29,12.39,color)
   box(X-.46*side,Y+3.71,z,.58,1.52,12.1,color)
   // Merchants' display bays and perpendicular hanging signs.
   const warm=[0xffdb98,0xeac193,0xbeb38e,0x985833,0xb75737,0x5b784b]
   for(let s of [-1,1]){
    let v=z+s*2.39
    box(X-.42*side,Y+.31,v,.39,.28,2.03,0x5c4439)
    for(let r=0;r<3;r++){
     box(X-.415*side,Y+.63+r*.51,v,.42,.062,1.96,0xac8a64)
     for(let p=0;p<7;p++){
      const y=Y+.69+r*.51,shade=warm[(j+p+2*r)%6]
      box(X-side*.52,y,v-.82+p*.265,.205,.18+((r+p+j)%3)*.087,.193,shade)
      if(j%2===0){
       const h=.18+((r+p+j)%3)*.087
       box(X-side*.52,y+h,v-.82+p*.265,.111,.055,.101,0xd1b274)
       box(X-side*.52,y+h+.048,v-.82+p*.265,.085,.047,.087,0x543d29)
      }
      box(X-side*.63,y+.056,v-.82+p*.265,.026,.086,.16,0xf3dbb5)
      box(X-side*.645,y+.082,v-.82+p*.265,.012,.035,.09,shade)
     }
    }
   }
   if(j%2===0){
    const v=z+4.43
    box(X-side*1.05,Y+4.43,v,2.17,.093,.094,0x3a3731)
    box(X-side*1.66,Y+3.44,v,1.21,.87,.155,color)
    for(let dir of [1,-1])sign(X-side*1.66,Y+3.88,v+.085*dir,1.22,.83,name.slice(-2),color,1,dir===1?0:PI)
   }
   sign(X-.78*side,Y+4.46,z,8.83,1.51,name,color,-side)
   for(let l=1;l<=Math.max(1,Math.floor((h-4.8)/3.3));l++){
    let yy=Y+3.05+l*3.25
    for(let s of [-1,1]){
     box(X-.36*side,yy,z+s*4,.69,.58,1.08,0xdddbcd)
     for(let jj=0;jj<3;jj++)box(X-.721*side,yy+.12+jj*.11,z+s*4,.04,.038,.97,0x777978)
    }
   }
  }
  for(let j=0;j<=11;j++){
   let z=499+j*18.6,x=center(z)+side*8.04
   if(z>569&&z<596)continue
   solid(x,Y+.12,z,.19,7,.22,0x344547)
   line([x,Y+7.1,z],[x-2.3*side,Y+7.8,z],.16,.21,0x485354)
   box(x-side*2.35,Y+7.62,z,.81,.18,.43,0xffedd7,3)
   placeLamp(x-side*2.35,Y+7.52,z)
   for(let s of [-1,1]){
    let u=x+s*.41
    box(u,Y+4.83,z,.48,.73,.5,0xb82716)
    box(u,Y+4.72,z,.35,.14,.35,0xe9b853,3)
    box(u,Y+5.51,z,.34,.12,.34,0xf7a858,3)
    box(u,Y+4.44,z,.09,.31,.09,0xe9a646)
   }
   let z1=z+6
   if(side===1&&z1>631&&z1<646)z1=649
   const X=center(z1)+side*8.77
   solid(X,Y+.1,z1,1.35,.5,1.35,0x887666)
   plant(X,Y+.46,z1,7.41+.74*cos(z1))
  }
 }
 function crossing(z){
  const x=center(z)
  for(let i=-7;i<=7;i++)box(x+i*.94,Y+.02,z,.51,.039,3.8,0xeae5d7)
  for(let s of [-1,1]){
   let v=z+4.5*s,u=center(v)+s*7.8
   solid(u,Y,v,.24,6.4,.26,0x475654)
   box(u-2.15*s,Y+6.2,v,4.56,.2,.23,0x445354)
   box(u-4.02*s,Y+4.37,v,.83,2,.45,0x1b292d)
   box(x+3.57*s,Y+.029,z+s*3.38,7,.037,.25,0xfaf2dc)
   box(u,Y+1.7,v-s*2.76,.5,1.17,.51,0x162528)
   solid(u,Y+.04,v-s*2.76,.12,1.71,.13,0x41474b)
   for(let n=0;n<2;n++){
    const lens=new T.Mesh(new T.SphereGeometry(.164,9,6),new T.MeshBasicMaterial())
    lens.position.set(u-s*.25,Y+2.52-n*.49,v-s*2.76)
    lamps.push([lens,3+n,s]);scene.add(lens)
   }
   for(let i=0;i<3;i++){
    let mat=new T.MeshBasicMaterial({color:0xffffff})
    let obj=new T.Mesh(new T.SphereGeometry(.218,10,8),mat);obj.position.set(u-4.02*s,Y+5.99-i*.64,v+.23*s)
    scene.add(obj);lamps.push([obj,i,s])
   }
  }
 }
 crossing(584)
 // Covered transit stop and benches opposite the plaza
 box(-762.76,Y+3.26,639,2.9,.21,12.3,0x213f3d)
 for(let j of [-1,1])solid(-761.76,Y,639+5.4*j,.23,3.37,.22,0x2e484b)
 solid(-761.77,Y+.59,639,.12,2.68,10.82,0x96afab)
 sign(-761.86,Y+2.68,639,6,1.06,'中心广场站',0x28524c,-1)
 for(let j of [-1,1]){
  solid(-762.31,Y+.56,639+j*2.84,.63,.17,3.45,0xa05c32)
  for(let s of [-1,1])box(-762.31,Y,639+j*2.84+s*1.26,.34,.6,.11,0x304143)
 }
 box(-753,14.29,627,11.5,.71,64,0xbeb49d,7)
 for(let j=0;j<5;j++){
  const x=-739+j*2,z=615+j*18
  box(x,14.39,z,25,.42,19,0xbeb49d,7)
  for(let s of [-1,1]){
   let X=x+7*s
   box(X,14.78,z,3.6,.77,3.6,0x637841)
   plant(X,15.41,z,9.4+sin(X))
  }
 }
 flush()
 function actor(i){
  const {group,pose}=walker(i);scene.add(group)
  const base=new T.Mesh(shade,soft);base.scale.set(1.2,1,1.85);scene.add(base)
  group.scale.setScalar(.92+rand()*.135)
  return {group,base,pose,s:i%2?-1:1,z:rand()*188,x:i%4===1?12.18+rand()*.5:9.3+rand()*.66,speed:.86+rand()*.77}
 }
 const people=Array.from({length:59},(_,i)=>actor(i))
 const visitors=Array.from({length:14},(_,j)=>{
  let a=walker(17+j);scene.add(a.group);a.group.scale.setScalar(.88+j%4*.059);return a
 })
 let lastTime=0
 function step(t,light,cam,season){
  const smoothing=1-Math.exp(-10*Math.abs(t-lastTime));lastTime=t
  visitors.forEach(({group,pose},j)=>{
   const photo=j<3&&Math.sin(.66*t+j)>-.32
   const s=j%2?1:-1,x=-361+s*(3.52+(j%4)*2.32),z=-21-((j*7.22+(j<3?0:t)*(.87+j%4*.13))%19)
   group.position.set(x,height(x,z)+.115,z);group.rotation.y=PI+.089*s
   group.visible=cam.position.distanceToSquared(group.position)<210**2
   if(group.visible)pose(j<3?0:t*(4.87+.27*(j%4))+j,photo)
  })
  let near=cam.position.distanceTo(new T.Vector3(-772,17,605))<650
  for(let o of signs){
   o.visible=cam.position.distanceToSquared(o.position)<650**2
   if(o.visible)o.material.color.setScalar(.94+.24*light)
  }
  for(let o of details){
   o.visible=near
   if(near)o.material.color.set([0x99b757,0x66823e,0xd78a31,0xb7c2c4][Math.round(season)]).convertLinearToSRGB().multiplyScalar(.75+.26*Math.abs(Math.sin(o.position.z*78)))
  }
  for(let [o,i,s] of lamps){
   const phase=t%22
   let on=phase<10?2:phase<12?1:0
   o.material.color.set(i===on?[0xff2917,0xffb50a,0x15eb69][i]:0x263131)
   if(i>=3){
    const go=phase>12&&phase<21.45
    o.material.color.set(i===3&&!go?0xff3320:i===4&&go&&(phase<19.8||phase%.45<.27)?0x34ef83:0x142426)
   }
   o.visible=near
  }
  for(let [i,a] of people.entries()){
   a.base.visible=a.group.visible=near
   if(!near)continue
   let dz=i%3===0?-1:1,z=500+(a.z+188+((t*a.speed*dz)%188))%188
   let phase=t*a.speed*5.1+i*11
   a.group.position.set(center(z)+a.s*a.x,Y+.125+Math.abs(cos(phase))*.035,z)
   let boarding=true
   if(i>=49){
    // Northbound stop. Front-door queue and a separate rear stream.
    const u=(t+7)%44,j=(i-49)%5,entry=i<54
    const q=Math.max(0,Math.min(1,(u-8.76-j*1.19)/(entry?2.78:3.8)))
    const door=entry?630.76:636.52
    const horiz=entry?10.31+j*.51-q*(3.67+j*.51):6.56+q*(4.21+j*.327)
    const posZ=door+(entry?(1-q)*(-j*.48):q*(j*.78+1.15))
    boarding=entry?q<.998&&u<18:u>8.72+j*1.19&&u<19+j*1.3
    a.group.position.set(center(posZ)+horiz,Y+.13+Math.max(0,7.24-horiz)*.41,posZ)
    a.group.rotation.y=entry?-PI*.5:PI*.46
    if(q===0||q===1)phase=0
   }else if(i>=34&&i<41){
    const u=(t%22-12.05-(i-34)*.09)/8.6
    const sign=(i%2?1:-1)*(Math.floor(t/22)%2?1:-1)
    const f=Math.max(0,Math.min(1,u))
    a.group.position.set(center(584)+sign*(10.46-20.92*f),Y+.08,582.65+(i-34)*.435)
    a.group.rotation.y=-sign*PI/2
    if(u<0||u>1)phase=0
   }else if(i>=41){
    const q=.056*t+i*.78
    a.group.position.set(-718+cos(q)*10,14.93,631+sin(q)*12)
    a.group.rotation.y=-q;phase=5*t+i
   }else a.group.rotation.y=dz>0?0:PI
   if(i<34){
    const p=a.group.position
    let shift=0
    for(let j=0;j<i;j++){
     const other=people[j].group.position,delta=(other.z-p.z)*dz,gap=Math.abs(p.x-other.x)
     if(delta>-.6&&delta<2.6&&gap<.81)shift+=(p.x<other.x?-1:1)*(.81-gap)*Math.min(1,(2.6-delta)/1.66,(delta+.6)*2)
    }
    if(p.distanceToSquared(cam.position)<4)shift+=(p.x<cam.position.x?-1:1)*.52
    a.dodge=(a.dodge||0)*(1-smoothing)+shift*smoothing
    p.x=center(z)+a.s*lane(a.s,z,a.x+a.dodge*a.s)
   }
   a.base.position.set(a.group.position.x+.08,a.group.position.y+.023,a.group.position.z-.1)
   a.base.visible=a.group.visible=boarding&&cam.position.distanceTo(a.group.position)>1.18
   a.pose(phase)
  }
  ambient.intensity=2.5-.96*light;sun.intensity=1.42-.62*light
 }
 step.obstacles=objects
 return step

}
