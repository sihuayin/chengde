// Local modules sit on the footprint's tangent. Heights in metres, measured from the floor.
// Four envelopes, four colour pairs, two bay depths and four window systems.
export function pattern136(id,f){
 const h=Math.imul(id+91,2654435761)>>>0
 return ((h>>>13)&124)|(f>=12?3:f<6?(h&1):1+((h>>>3)%3))
}
export function module93(add,a,j,l,u,v,r,d){
 const {id,col,w,f,nz,office}=a,near=d<57
 const scheme=pattern136(id,f),style=scheme&3,family=(scheme>>2)&7,detail=scheme>>5
 const shell=[[0x976355,0xb57655,0x945644,0xb79174],[0xdfc3a5,0xc9b8a5,0xc9a08a,0xe5cead],[0xe2d7c5,0xc8c8b6,0xc4b7a6,0xd4c7b4],[0xd1d3cb,0xe3dacb,0xbebfb7,0xe8e1cf]][style][family%4],frame=[0x805543,0x595758,0x415462,0x685e50][family%4]
 const glass=0x32556b,edge=0x354145
 // Balcony laundry, climbing plants and drying rails below the sixth floor.
 if(!office&&l>0&&l<6&&near&&(id*3+j*7+l*11)%9===1&&w>2.1){
  const c=[0x887f83,0xd6d0bc,0x98675b,0x677d8a][(j+l)%4]
  add(u,v+2.48,1.16,w*.76,.042,.05,0x5c5145)
  for(const s of [-1,1])add(u+s*w*.35,v+2.48,.69,.052,.052,1,0x695e52)
  add(u-.41,v+1.98,1.17,.65,.97,.055,c)
  add(u+.28,v+2.13,1.18,.48,.69,.061,0xe5dfd6)
  add(u-.15,v+.48,1.08,1.2,.22,.24,0x94644b)
  for(let k=-2;k<=2;k++)add(u-.15+k*.196,v+.68+Math.sin(id+k)*.08,1.11,.24,.28,.22,k%2?0x326046:0x677e3d)
 }
 // Drainage pipes and masonry courses on older residential bays,
 // aluminium corner fins on modern curtain walls.
 if(near&&j===0&&f<=7&&!office){
  add(u-w*.44,v+1.625,.31,.12,3.26,.14,0x746353)
  add(u-w*.44,v+.36,.31,.16,.068,.19,0x443e33)
  if(!l)for(let n=0;n<4;n++)add(u,v+.09+n*.17,.17,w-.05,.15,.13,n%2?0x85634d:0x956c52)
 }
 if(near&&(office||f>=12)&&j%4===0){
  add(u-w*.41,v+1.64,.5,.14,3.25,.55,0xb3c4c5)
  add(u-w*.4,v+.047,.68,.32,.091,.27,0x6a8387)
 }
 if(office){
  const c=id%2?0xbca177:0x8f9999
  if(!l){
   if(Math.abs(j-(Math.floor(col/2)-1))>1){
    add(u,v+1.38,.19,w-.08,2.69,.19,glass)
    for(let s of [-1,1])add(u+s*w*.48,v+1.53,.32,.13,3.08,.52,c)
    add(u,v+2.89,.42,w-.1,.47,.43,[0x833f30,0x24524d,0x393f4b][(id+Math.floor(j/3))%3])
    if(near)for(let k=-2;k<=2;k++)add(u+k*.23,v+2.9,.648,.126,.15+.07*((j+k+3)%2),.043,0xffdc93)
    add(u,v+.24,.42,w-.13,.34,.43,edge)
   }
  }else{
   if(near&&l===1){
    add(u,v+2.86,.43,w-.07,.085,.89,c)
    add(u,v+2.8,.86,w-.04,.073,.072,0xffdc93)
   }
   add(u-w*.48,v+1.63,.225,j%4===0?.195:.078,3.25,j%4===0?.58:.27,c)
   add(u,v+.14,.186,w,.37,.33,edge)
   if((j+id)%5<2){
    add(u,v+1.68,.109,w*.91,2.66,.066,glass)
    add(u,v+1.68,.166,.062,2.67,.095,0x68828c)
   }
   if(l===1||l===f-1){
    add(u,v+.24,.42,w,.21,.82,c)
    add(u,v+.13,.81,w*.99,.063,.11,0xffdc93)
   }
  }
  return false
 }
 if(f<3||col<3)return false
 const stair=col>=6&&(j+Math.floor((9-col%9)/2))%9===4
 if(stair&&l){
  add(u,v+1.62,.25,w*.89,3.26,.56,shell)
  add(u,v+1.62,.59,w*.58,3.256,.16,glass)
  for(let k of [-1,0,1])add(u+k*w*.285,v+1.62,.69,.089,3.26,.15,frame)
  for(let h of [.04,1.66])add(u,v+h,.68,w*.59,.14,.13,edge)
  if(l===f-1){
   add(u,v+4.47,-.88,w*.99,2.76,3.21,shell)
   add(u,v+5.88,-.88,w*1.13,.18,3.37,edge)
   for(let h of [4.61,4.8,4.99])add(u,v+h,.753,w*.6,.14,.086,frame)
  }
  return true
 }
 if(!l)return false
 if(near||d<77&&l===f-1){
  if(detail===0){
   add(u,v+2.87,.29,2*r+.21,.09,.58,shell)
   if(near)for(let t of [-1,1])add(u+t*r*.86,v+2.74,.21,.055,.21,.37,frame)
  }else if(detail===1){
   for(let t of [-1,1])add(u+t*(r+.107),v+1.59,.25,.145,2.55,.49,frame)
   add(u,v+.49,.24,2*r+.31,.17,.48,shell)
  }else if(detail===2){
   for(let k=0;k<3;k++)add(u,v+2.6+k*.137,.23+k*.104,2*r+.3,.046,.19,frame)
  }else{
   add(u,v+.51,.315,w-.13,.27,.61,shell)
   for(let t of [-1,1])add(u+t*r*.51,v+1.65,.136,.048,2.084,.084,frame)
   if(near&&l%3===2){
    add(u,v+.8,.42,r,.29,.28,0x91513c)
    add(u,v+1.05,.45,r*.88,.24,.24,0x596d35)
   }
  }
 }
 const bay=(j+id)%4===2||(style===3&&j%4===3)
 if(bay&&nz>-.8){
  let ext=(style===3?1.06:.77)+(family>=4?.17:0),B=Math.min(w-.2,2*r+.38)
  add(u,v+1.63,ext*.5,B,2.28,ext,glass)
  for(let h of [.46,2.81])add(u,v+h,ext*.52,B+.1,.187,ext+.16,shell)
  for(let s of [-1,1])add(u+s*(B-.114)*.5,v+1.66,ext*.5,.135,2.37,ext+.125,frame)
  add(u,v+2.21,ext+.045,B,.069,.09,edge)
  if(near)for(let s of [-1,1])add(u+s*B*.174,v+1.66,ext+.06,.065,2.36,.081,0xbabcb1)
  if(style===2||style===0)add(u,v+.77,ext+.03,B,.64,.133,shell)
  return true
 }
 if((j+id)%4===0&&nz>-.53&&style!==0){
  for(let s of [-1,1])add(u+s*(r+.136),v+.73,.62,.124,1.17,1.235,shell)
  if(style===2)add(u,v+.57,1.158,2*r+.36,.73,.074,frame)
  if(style===3)add(u,v+.65,1.14,2*r+.36,.86,.086,glass)
 }
 if(l===f-1)add(u,v+3.56,.135,w,.28,.31,shell)
 return false
}
