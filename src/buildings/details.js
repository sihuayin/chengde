// Interpretive ornament. All measurements in metres, in the corresponding local model.
export function details({box,drum,height,line,quad,flush}){
 const gold=0xe2ab45,ink=0x343c3a,jade=0x146564,red=0x963626,cream=0xeadbbc
 function balustrade(x,y,z,w,n){
  for(let i=0;i<=n;i++){
   let u=x-w/2+w*i/n
   box(u,y,z,.22,1.16,.23,cream)
   box(u,y+1.12,z,.32,.16,.32,0xffebcb,0,.57)
   if(i<n)box(u+w/n/2,y+.24,z,w/n-.19,.47,.095,0xc2b19a)
  }
  for(let h of [.12,.94])box(x,y+h,z,w,.15,.24,cream)
 }
 function bracket(x,y,z,w,n){
  box(x,y,z,w,.37,.46,jade)
  for(let i=0;i<=n;i++){
   const u=x-w/2+i*w/n
   for(let k=0;k<3;k++)box(u,y+.17+.23*k,z+.13*k,.48+.43*k,.21,.62+.26*k,k===1?gold:jade)
   box(u,y-.117,z+.23,.2,.61,.21,red)
   if(i<n)box(u+w/n/2,y+.12,z+.247,w/n*.56,.073,.06,gold)
  }
 }
 function lamp(x,y,z){
  drum(x,y-.32,z,.26,.4,.25,8,0xc73e21,3);drum(x,y-.07,z,.4,.27,.42,8,0xe24a1a,3)
  for(let k of [-1,1])box(x,y+k*.34,z,.39,.088,.39,gold)
  box(x,y-.71,z,.075,.37,.078,0xc7391d)
 }
 // Lizheng Gate and palace precinct
 for(let s of [-1,1])for(let i=0;i<10;i++){
  const x=-361+s*(17+i*10),q=(t,h,z)=>[x+s*t,height(x+s*t,-7)+h,z]
  line(q(0,1.04,-5.82),q(10,1.04,-5.82),.31,1.51,0x756960,7)
  line(q(0,6.25,-5.75),q(10,6.25,-5.75),.28,.14,cream)
  for(let j=0;j<10;j++)box(...q(j,6.68,-5.63),.29,.27,.41,0x393f3e)
 }
 bracket(-361,height(-361,-7)+15.18,-1.44,26,8)
 for(const [x,z,w,l,h] of [[-362,-54,36,18,7],[-362,-92,31,13,7],[-178,-793,26,13,5.5],[53,-856,13,11.8,4.8],[-1758,-3607,27,17,8.5],[914,-1238,27,17,8.5]]){
  let y=height(x,z)+(x===-178?.85:x===53?8:x===-362?0:1.7),v=z+l*.5+.86
  bracket(x,y+h-.64,v,w,Math.max(4,Math.round(w/3)))
  for(let s of [-1,1]){
   lamp(x+w*.41*s,y+h-1.45,v+.5)
   if(x!==-362)balustrade(x+s*w*.34,y+.74,v+1.3,w*.3,5)
  }
 }
 // Open spandrels along the garden crossing, following its curved parapet
 for(let k=0;k<6;k++)for(let j of [-1,1]){
  const at=(t,b)=>{let i=4*(k+t);return [-156+3.12*i,6.25+1.72*Math.sin(i*Math.PI/26)-2.13+b,-799-3.4*Math.sin(i*.235)+j*2.12]}
  for(let m=0;m<12;m++){
   const a=m/12,b=a+1/12,p=t=>at(t,1.92*Math.sin(t*Math.PI))
   quad(p(a),p(b),at(b,2.38),at(a,2.38),m%2?0xafa18d:0xc0b39d,7)
   line(p(a),p(b),.47,.23,0x928773)
  }
 }
 flush()
 // Southern windows of the Great Red Terrace
 for(let i=-8;i<=8;i++)if(i)for(let k=0;k<6;k++){
  let x=-1008+i*5.18,y=119.3+k*5.28
  box(x,y+.22,-3591.54,.076,1.52,.155,0x81452b)
  box(x,y+1.27,-3591.54,1.12,.095,.15,gold)
  box(x,y+.14,-3591.62,1.79,.146,.48,0xedcd8d)
 }
 for(let s of [-1,1]){
  balustrade(-1008+33*s,154.32,-3592.78,26,14)
  for(let k=0;k<31;k++){
   const x=-1008+s*24,y=89+k*.62,z=-3536-k*.82
   box(x,y,z,7.1,.83,.88,cream)
   for(let j of [-1,1])box(x+j*3.58,y,z,.4,1.6,.86,0xa69374)
  }
  bracket(-1008+s*33,157.85,-3597.22,13,6)
 }
 // Puning Temple, Xumi Fushou, Pule Temple, Yongyou Pagoda
 for(let j=0;j<3;j++){
  let y=height(502,-3910)+j*8,w=35-5*j,z=-3910+13.5-2*j
  bracket(502,y+9,z+.96,w,10)
  if(j>0)balustrade(502,y+.91,z+1.65,w+2,19)
  for(let s of [-1,1])lamp(502+s*(w/2-.3),y+8.3,z+1.69)
 }
 for(let i of [-1,1])for(let j of [-1,1]){
  let x=502+21*i,z=-3910+19*j,y=height(x,z)
  bracket(x,y+9.16,z+6.23,10,4);bracket(x,y+17.29,z+4.63,8,4)
  drum(x,y+20,z,.84,.21,4,8,gold,5)
 }
 bracket(-357,90.11,-3228.32,43,14);balustrade(-357,86.15,-3225,56,26)
 for(let i=0;i<40;i++){
  const p=i*Math.PI/20,x=1293+15.4*Math.sin(p),z=-1789+15.4*Math.cos(p)
  box(x,height(1293,-1789)+7.6,z,.78,.66,.79,0x11655e)
  box(x,height(1293,-1789)+8.15,z,1.2,.24,1.18,gold)
 }
 for(let j=0;j<8;j++){
  let a=j*Math.PI/4
  for(let k=0;k<6;k++){
   let r=9.5-k*.59,x=6+r*Math.sin(a),z=-1929+r*Math.cos(a),y=height(6,-1929)+16+k*7.6
   drum(x,y,z,.21,.076,.37,6,0xa67238);box(x,y+.35,z,.043,.52,.052,ink)
  }
 }
 flush()
}
