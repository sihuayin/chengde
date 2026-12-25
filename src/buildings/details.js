// Interpretive ornament. All measurements in metres, in the corresponding local model.
export function details({box,drum,height,line,quad,flush,yongyouModel,putuoModel,bridgeModel}){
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
 // Brackets and lamps on the selected painted halls.
 {
  const [x,z,w,l,h]=[-362,-92,31,13,7]
  let y=height(x,z),v=z+l*.5+.86
  bracket(x,y+h-.64,v,w,Math.max(4,Math.round(w/3)))
  for(let s of [-1,1]){
   lamp(x+w*.41*s,y+h-1.45,v+.5)
  }
 }
 // Open spandrels along the garden crossing, following its curved parapet
 if(!bridgeModel)for(let k=0;k<6;k++)for(let j of [-1,1]){
  const at=(t,b)=>{let i=4*(k+t);return [-156+3.12*i,6.25+1.72*Math.sin(i*Math.PI/26)-2.13+b,-799-3.4*Math.sin(i*.235)+j*2.12]}
  for(let m=0;m<12;m++){
   const a=m/12,b=a+1/12,p=t=>at(t,1.92*Math.sin(t*Math.PI))
   quad(p(a),p(b),at(b,2.38),at(a,2.38),m%2?0xafa18d:0xc0b39d,7)
   line(p(a),p(b),.47,.23,0x928773)
  }
 }
 flush()
 // Southern windows of the Great Red Terrace
 if(!putuoModel)for(let i=-8;i<=8;i++)if(i)for(let k=0;k<6;k++){
  let x=-1008+i*5.18,y=119.3+k*5.28
  box(x,y+.22,-3591.54,.076,1.52,.155,0x81452b)
  box(x,y+1.27,-3591.54,1.12,.095,.15,gold)
  box(x,y+.14,-3591.62,1.79,.146,.48,0xedcd8d)
 }
 for(let s of [-1,1]){
  if(!putuoModel)balustrade(-1008+33*s,154.32,-3592.78,26,14)
  for(let k=0;k<31;k++){
   const x=-1008+s*24,y=89+k*.62,z=-3536-k*.82
   box(x,y,z,7.1,.83,.88,cream)
   for(let j of [-1,1])box(x+j*3.58,y,z,.4,1.6,.86,0xa69374)
  }
  if(!putuoModel)bracket(-1008+s*33,157.85,-3597.22,13,6)
 }
 // Yongyou Pagoda
 if(!yongyouModel)for(let j=0;j<8;j++){
  let a=j*Math.PI/4
  for(let k=0;k<6;k++){
   let r=9.5-k*.59,x=6+r*Math.sin(a),z=-1929+r*Math.cos(a),y=height(6,-1929)+16+k*7.6
   drum(x,y,z,.21,.076,.37,6,0xa67238);box(x,y+.35,z,.043,.52,.052,ink)
  }
 }
 flush()
}
