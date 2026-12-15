// Summer Palace shore terraces, willow-side moorings and the crimson terrace.
export function lakeside({drum,box,line,quad,height,placeLamp}){
  const y=height(-178,-793)+.85
  for(const side of [-1,1]){
    for(let j=0;j<10;j++){
      const x=-178+side*14.3,z=-786+j*2.7
      for(const dx of [-.96,.96]){
        const edge=x+dx
        line([edge,y+2.84,z-1.34],[edge,y+2.84,z+1.34],.21,.17,0x206358)
        line([edge,y+2.66,z-1.34],[edge,y+2.66,z+1.34],.08,.06,0xc79a54)
      }
      for(const d of [-1,1])quad([x,y+3.99,z-1.38],[x,y+3.99,z+1.38],[x+d*1.91,y+3.58,z+1.38],[x+d*1.91,y+3.58,z-1.38],0x38464a,5)
      if(j%3===0){
        drum(x,y+2.05,z,.21,.28,.44,10,0xcf4827,3)
        drum(x,y+2.49,z,.12,.13,.14,8,0xa27433,5)
        placeLamp(x,y+2.17,z)
      }
    }
  }
  for(let i=0;i<42;i++){
    const a=i*2.4,r=17+Math.sin(i*.47)*1.6,x=53+Math.cos(a)*r,z=-856+Math.sin(a)*r
    if(z>-844&&Math.abs(x-53)<4)continue
    const b=height(x,z)
    drum(x,b-.75,z,1.5+.6*Math.cos(i),.77,1.38+Math.sin(i)**2,7,i%3?0x887661:0xa79879,4)
    if(i%4===1)drum(x,b+.96,z,1.03,.51,.95,7,0x627040)
  }
  // Deep reveals and painted lower aprons on the west and east facades.
  for(const side of [-1,1]){
    const x=-1008+side*47.31
    for(let j=-6;j<=6;j++)for(let k=0;k<6;k++){
      const z=-3630+j*5.24,y=119.4+k*5.28
      box(x,y+.21,z,.13,1.19,.94,0x392824)
      box(x+side*.03,y+1.62,z,.49,.22,1.74,0xcd954b,5)
    }
    for(let j=-7;j<=7;j++){
      const z=-3630+j*4.7
      box(-1008+side*45.76,154.24,z,.56,1.18,.56,0xf0d4a1)
      box(-1008+side*45.76,155.39,z,.77,.18,.77,0xb88e54)
    }
  }
  for(let j=-8;j<=8;j++){
    const x=-1008+j*5.18
    for(const h of [148.76,149.22])box(x,h,-3591.9,5.19,.21,.49,0x6f291b)
    if(j%2===0)drum(x,149,-3591.56,.41,.41,.72,10,0xc5a04d,5)
  }
}
