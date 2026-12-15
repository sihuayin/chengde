// Original station forecourts and bridge trim in local metre coordinates.
import * as T from 'three'
export function urbanArt({scene,road,height,box,line,quad,placeLamp,flush}){
 const tau=Math.PI*2
 function label(p,rot,w,h,word,sub){
  const c=document.createElement('canvas');c.width=768;c.height=154
  const ctx=c.getContext('2d');ctx.fillStyle='#123a48';ctx.fillRect(0,0,768,154)
  ctx.lineWidth=3;ctx.strokeStyle='#eac585';ctx.strokeRect(6,6,756,142)
  ctx.textAlign='center';ctx.fillStyle='#fff7df';ctx.font='600 73px "PingFang SC",sans-serif';ctx.fillText(word,384,86,730)
  ctx.font='bold 28px Arial';ctx.fillStyle='#edca88';ctx.fillText(sub,384,130,730)
  const tex=new T.CanvasTexture(c);tex.anisotropy=4
  const o=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
  o.position.set(...p);o.rotation.y=rot;scene.add(o)
 }
 for(const south of [true,false]){
  const [x,z,alpha,v,y]=south?[1578,10785,.648,-39,height(1578,10785)+1.42]:[695,1755,.533,-16,height(694,1753)+1]
  const at=(u,d,h)=>[x+u*Math.cos(alpha)-d*Math.sin(alpha),y+h,z+u*Math.sin(alpha)+d*Math.cos(alpha)]
  const beam=(a,b,d,h,w,t,c,k=0)=>line(at(a,d,h),at(b,d,h),w,t,c,k)
  const a=south?54:29
  // Suspended canopy fascia and glazed sliding doors
  for(let j=-2;j<=2;j++){
   const u=j*a*.32
   beam(u-3.8,u+3.8,v,3.76,.55,3.75,0x183540,8)
   for(let s=-3;s<=3;s++){
    beam(u+s*1.19-.048,u+s*1.19+.048,v-.33,3.69,.1,3.66,0xabb6b4)
    beam(u+s*1.19-.56,u+s*1.19+.56,v-.36,1.45,.044,.16,0xcd8c55)
   }
   beam(u-4.11,u+4.11,v-.38,4,.25,.21,0xf9e7bb,3)
  }
  if(south){
   // Radial ribs, bay numbers and inset ceiling lights under the station canopy.
   for(let j=-5;j<=5;j++){
    const u=j*9.8
    beam(u-4.9,u+4.9,-46,6.28,.54,.49,0x4d6972)
    for(const s of [-1,1]){
     line(at(u,-42,4.1),at(u+s*4.88,-46,6.27),.22,.27,0xbab4a3)
     beam(u+s*2.64-1.29,u+s*2.64+1.29,-46.32,6.25,.18,.14,0xffe2a9,3)
    }
    if(Math.abs(j)<3)label(at(u,-46.6,5.32),Math.PI-alpha,5.7,1.14,['公交换乘','候车大厅','承德南站','综合服务','出租车'][j+2],['BUS','DEPARTURES','CHENGDE SOUTH','SERVICE','TAXI'][j+2])
   }
  }
  const front=south?-48.22:-25.18
  for(const s of [-1,1]){
   const u=s*a*.66
   label(at(u,front,south?5.7:4.8),Math.PI-alpha,9.1,1.77,s>0?'进 站 口':'出 站 口',s>0?'E N T R A N C E':'E X I T')
   beam(u-5.56,u+5.56,front+.26,south?6.68:5.76,.6,2.06,0x263b41)
   for(const q of [-1,1])box(...at(u+q*4.95,front+.27,0),.38,5.6,.4,0xb7b4a6)
  }
  for(let k=-a;k<=a;k+=1.82){
   const f=front+.95
   line(at(k,v,4.35),at(k,f,4.35),.084,.12,0x989b95)
   if((Math.round(k*10)%3)===0)line(at(k,v,4.23),at(k,f,4.23),.081,.064,0xffdeb1,3)
   box(...at(k,front-3,0),.27,.82,.27,0x626967)
   box(...at(k,front-3,.62),.28,.13,.28,0xf8ce64,3)
  }
  if(south){
   for(let i=-10;i<=10;i++){
    const u=i*6.7,h=18.3+6.62*Math.cos(u*.019)
    line(at(u,-39.4,h),at(u+3.35,-39.45,h-3.95),.16,.21,0xe9dfcc)
    line(at(u+3.35,-39.45,h-3.95),at(u+6.7,-39.4,h-.14),.16,.21,0xe9dfcc)
    box(...at(u,-38.35,5.38),.41,h-8.18,.31,0x889ba1)
   }
   beam(-70,70,-38.18,15.31,.53,.59,0x607678)
   for(let j=-8;j<=8;j++){
    let u=j*8.79
    for(let k=0;k<5;k++)beam(u-3.97,u+3.97,-33-k*.87,13.28,.58,.16,0x91a8b0)
   }
  }else{
   for(let k=-8;k<=8;k++)beam(k*2.82-.13,k*2.82+.13,-15.96,16.34,.54,10.54,0xe6d5b5)
   for(let i=0;i<5;i++)beam(-25.94,25.94,-16.26,15.1+.22*i,.41,.092,0xb18062)
  }
  flush()
 }
 // Compass pavement and seating at the central square, avoiding the carriageway
 const Y=height(-713,635)+1.26
 const polar=(a,r,h)=>[-713+r*Math.cos(a),Y+h,635+r*Math.sin(a)]
 for(let k=0;k<48;k++){
  const a=k*tau/48,b=a+tau/48
  quad(polar(a,9,.025),polar(b,9,.025),polar(b,14.6,.025),polar(a,14.6,.025),k%2?0x978572:0xe0cdad)
  line(polar(a,13.46,.06),polar(b,13.46,.06),.18,.06,0x88482f)
  if(k%6===2)for(let r=0;r<4;r++){
   line(polar(a-.106,15.7+r*.18,.47),polar(a+.106,15.7+r*.18,.47),.157,.17,0x966247)
   if(!r)for(let sign of [-1,1])box(...polar(a+sign*.072,15.96,0),.22,.45,.64,0x555252)
  }
 }
 flush()
 for(let i=0;i<8;i++){
  const a=(i+.5)*tau/8
  for(let j=-5;j<5;j++){
   const q=(n,r,h)=>polar(a+n*.041,r,h)
   line(q(j,18.3,.62),q(j+1,18.3,.62),1.6,.73,0x836855)
   line(q(j,18.3,.71),q(j+1,18.3,.71),1.3,.17,0x466a3a)
   for(let s of [-1,1])box(...q(j,18.3+s*.33,.7),.42,.34+.13*Math.sin(i+4*j),.45,(i+j)%3?0x819045:0xc56647,0,.68)
   if(j===-5||j===4){
    box(...q(j,18.3,.44),.19,3.36,.19,0x343c3a)
    box(...q(j,18.3,3.78),.38,.69,.38,0xffd395,3)
    box(...q(j,18.3,4.47),.56,.22,.56,0x484637,0,.45)
    placeLamp(...q(j,18.3,4.13))
   }
  }
 }
 flush()
 // Repeating stone plaques, balusters and recessed warm lighting on the Wulie crossing.
 const pt=(s,k,h)=>{const p=road.loc(s,k,h);return [p.x,p.y,p.z]}
 for(let sign of [-1,1])for(let s=11821;s<12005;s+=4){
  const b=sign*10.29
  for(let j=0;j<7;j++)box(...pt(s+j*.57,b,.21),.089,.97,.088,0xbab5a9)
  line(pt(s,b,1.53),pt(s+4,b,1.53),.28,.13,0xe2d5b6)
  line(pt(s,b,-.18),pt(s+4,b,-.18),.46,.13,0xecc083,3)
  if((s-11821)%16===0){
   box(...pt(s,b,.08),.55,1.64,.52,0xa7a397)
   box(...pt(s,b,1.7),.65,.17,.63,0x776b60)
   box(...pt(s,b,1.88),.34,.53,.32,0xf8d289,3)
   box(...pt(s,b,2.41),.63,.26,.57,0x474a48,0,.53)
   placeLamp(...pt(s,b,2.23))
  }
 }
 flush()
}
