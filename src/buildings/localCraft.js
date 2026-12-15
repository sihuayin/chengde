// Decorative interpretation for close views. All units are local metres.
export function palaceDetails({box,line,drum,quad,height}){
 const ochre=0xd0a45e,jade=0x286658,ink=0x174449,bronze=0x476358
 // Raised door bosses, bronze ring handles and the gilded border of the tablet.
 const h=height(-362,-54)
 for(const s of [-1,1]){
  box(-362,h+5.7+s*.79,-44.474,6.37,.062,.133,ochre)
  box(-362+s*3.15,h+4.91,-44.466,.065,1.65,.118,ochre)
  for(let j=0;j<5;j++){
   const x=-362+s*(1.5+3*j)
   for(const dir of [-1,1]){
    const u=x+dir*.29
    box(u,h+2.48,-44.69,.14,.27,.086,ochre)
    for(let k=0;k<8;k++){
     const p=i=>[u+.088*Math.cos(Math.PI*i/4),h+2.47+.094*Math.sin(Math.PI*i/4),-44.58]
     const a=p(k),b=p(k+1)
     quad(a,b,[b[0],b[1]-.026,b[2]],[a[0],a[1]-.026,a[2]],0xf1bc65)
    }
   }
   for(let k=0;k<5;k++)box(x+(k-2)*.47,h+1.46,-44.696,.067,.071,.063,ochre)
  }
 }
 for(let i=-6;i<=6;i++){
  const x=-362+3*i
  for(const [r,y,color] of [[.34,1.15,0xc7c0a5],[.282,1.27,0xa99273],[.252,1.36,0x833529],[.238,5.53,ochre],[.25,5.62,jade]]){
   drum(x,h+y,-45,r,r*.96,.087,10,color)
  }
  for(let t=0;t<3;t++){
   const z=-44.54+t*.29
   box(x,h+6.25+t*.17,z,1.17-t*.24,.16,.52,t===1?ochre:ink)
   for(let s of [-1,1])box(x+s*(.58-t*.12),h+6.33+t*.17,z,.108,.19,.46,jade)
  }
 }
 // Red terrace roof walk, corner reliquaries, open balusters, enamel inlays.
 for(const side of [-1,1]){
  const x=-1008+side*40.8
  for(const z of [-3600,-3660]){
   for(let i=0;i<3;i++)box(x,154.27+.29*i,z,3.6-.38*i,.31,3.6-.38*i,0xe2d1aa)
   let y=155.14
   for(const [r,R,H,c] of [[1.39,1.06,.43,0x85452b],[1.06,1.38,1.63,0xffebc8],[1.38,.72,.83,0xffebc8],[.76,.66,.45,ink],[1.11,.32,1.63,ochre],[.61,.05,.84,0xf9cf6c]]){
    drum(x,y,z,r,R,H,12,c,5);y+=H
   }
   for(let i=0;i<5;i++)drum(x,158.54+i*.26,z,1.12-.128*i,1.12-.128*i,.058,10,0x9e622d)
  }
  for(let i=0;i<17;i++){
   const z=-3666+i*4.42,u=-1008+side*45.24
   box(u,154.26,z,.46,1.45,.51,0xe2d2b2)
   box(u,155.7,z,.59,.13,.61,ochre)
   if(i<16)for(let j=0;j<2;j++)line([u,154.74+j*.74,z],[u,154.74+j*.74,z+4.42],.21,.18,0xb68e66)
  }
  const a=502+side*9.4
  for(let i=0;i<5;i++){
   const z=-3784-i*11,y=height(a,z)
   drum(a,y-.23,z,.66,.45,.58,8,0xb8ab9a,7)
   drum(a,y+.35,z,.46,.46,1.1,12,bronze)
   for(let k=0;k<4;k++)drum(a,y+.38+k*.33,z,.49,.49,.049,12,ochre,5)
   drum(a,y+1.45,z,.61,.04,.37,8,ochre,5)
  }
 }
}
// Recessed timber screens, folded shop curtains, warm lamps, metalwork and ceramics.
export function shopDetails({X,Y,z,side,j,box,line,sign,placeLamp}){
 const pos=(d,h,u)=>[X-side*d,Y+h,z+u]
 const ink=[0x284b4d,0x924330,0x4e3941,0x436450][j%4],rim=0xdebb7a
 for(const a of [-1,1]){
  const v=a*4.72
  for(const u of [-1,1])box(...pos(.39,.26,v+u),.13,2.7,.107,0x5a3828)
  for(let k=0;k<6;k++){
   const u=v-.84+.335*k
   box(...pos(.357,2.22,u),.054,.58,.039,rim)
   for(const d of [-1,1])line(pos(.41,2.53,u),pos(.41,2.76,u+d*.162),.033,.037,rim)
  }
  sign(...pos(.418,1.55,v),1.54,.47,['新书','茗茶','小食','花事','咖啡','果品','冲印','杏仁','汤面','纸墨','糕点','板栗','小住','草本','家常','山珍'][(j+(side<0?0:7))%16],ink,-side)
  box(...pos(.54,.258,v),.33,.071,1.97,0x79563a)
  for(let k=0;k<4;k++){
   const u=v-.65+.43*k,c=[0x8f482e,0xb5b297,0x658379][(k+j)%3]
   box(...pos(.55,.33,u),.216,.25,.213,c,0,1.21)
   box(...pos(.55,.58,u),.26,.11,.256,c,0,.64)
   box(...pos(.55,.69,u),.169,.055,.17,rim)
  }
  const u=1.38*a
  box(...pos(.74,2.96,u),.085,.51,.081,0x4e3228)
  for(const [y,r,R,h,c] of [[2.41,.23,1,.076,rim],[2.49,.24,1.63,.16,0xc34b27],[2.65,.39,1,.22,0xe86d2d],[2.87,.39,.59,.14,0xbf4024],[3.01,.25,1,.066,rim]])box(...pos(.74,y,u),r,h,r,c,0,R)
  box(...pos(.74,2.15,u),.057,.26,.053,0xc35024)
  if(j%2===0)placeLamp(...pos(.81,2.72,u))
 }
 if(j%3===1)for(let k=-2;k<=2;k++){
  const v=k*.412,top=3.21,bottom=2.36+Math.sin(k)*.043
  box(...pos(.52,bottom,v),.066,top-bottom,.4,ink)
  box(...pos(.56,bottom+.047,v),.054,.029,.401,rim)
 }
}
