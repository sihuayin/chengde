// Stable neighbourhood palettes. All stylistic age and use assignments are illustrative.
const palettes=[
  [0xc89679,0xb76d51,0xc8a083,0xd5b595,0xba866d,0xcfa88c],
  [0xe3c6a9,0xd6b299,0xceb198,0xd2b9a3,0xe5d4c0,0xbd937a],
  [0xc4cfce,0xdadbd2,0xd1c4af,0xb4c2c6,0xe6dbc6,0xb2bdc3],
  [0xd5c8b3,0xd0b29c,0xbdbcb1,0xded1b1,0xb39a84,0xdec8b6]
]
export function districtStyle(x,z,id,floors,use) {
  const seed=(Math.imul(id+9,0x9e3779b1)>>>0)
  const quarter=(Math.imul(Math.floor(x/270),47)+Math.floor(z/310)*7)>>>0
  const age=use===2||floors>12?2:floors<7&&quarter%3===0?0:(quarter%2?3:1)
  const walls=palettes[age]
  const roof=[0x9d9890,0x93897d,0x99a3a1,0x908783,0xa8a496,0x99908a,0xb4afa1,0xa79991][(quarter+seed)%8]
  return {wall:walls[(seed>>>9)%walls.length],roof,age,seed}
}
// A clear roof strip parallel to an actual perimeter edge. Check all corners before building.
export function roofLife(r,y,style,quad,line,box) {
  if(r.length!==4||style.seed%3!==0)return
  const [a,b,,d]=r
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),width=Math.hypot(d[0]-a[0],d[1]-a[1])
  if(len<16||width<11||Math.abs((b[0]-a[0])*(d[0]-a[0])+(b[1]-a[1])*(d[1]-a[1]))>.17*len*width)return
  const p=(u,v,h)=>[a[0]+u*(b[0]-a[0])/len+v*(d[0]-a[0])/width,y+h,a[1]+u*(b[1]-a[1])/len+v*(d[1]-a[1])/width]
  const inside=([x,,z])=>r.every(([u,v],i)=>{
    const [s,t]=r[(i+1)%4]
    return ((s-u)*(z-v)-(t-v)*(x-u))*((b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0]))>0
  })
  if(![p(1,1,0),p(1,4,0),p(10,4,0),p(10,1,0)].every(inside))return
  const variant=(style.seed>>>6)%4
  if(variant===0){
    for(let j=0;j<3;j++){
      const u=2+j*2.2
      line(p(u,2,.5),p(u+1.96,2,.5),1.8,.51,0x997353)
      for(let k=0;k<4;k++)box(...p(u+.26+k*.46,2,.48),.51,.43+.26*Math.abs(Math.sin(u+k)),.72,k===1?0x839052:0x59723c,0,.67)
    }
  }else if(variant===1){
    for(let u of [2,8])box(...p(u,2,.08),.086,1.82,.085,0x504f42)
    line(p(2,2,1.81),p(8,2,1.81),.046,.046,0x574740)
    for(let i=0;i<4;i++){
      let x=2.26+i*1.35
      quad(p(x,2,1.81),p(x+1.17,2,1.81),p(x+1.11,2.29,.78),p(x,2.27,.73),[0xc5cecc,0xb0bec4,0x7a92a6,0xc9957c][i])
    }
  }else if(variant===2){
    for(let i=0;i<4;i++){
      const u=1.5+i*1.75
      line(p(u,2.4,.24),p(u+1.64,2.4,.24),2.4,.19,0x7d7e75)
      quad(p(u,1.2,.35),p(u+1.64,1.2,.35),p(u+1.64,3.6,1.19),p(u,3.6,1.19),0x2d5360,9)
    }
  }else{
    for(let i=0;i<2;i++){
      const t=1.8+2.67*i
      line(p(t,2.6,.96),p(t+2.4,2.6,.96),1.86,.96,0xa59d88)
      for(let j=0;j<5;j++)line(p(t+.22,1.93+j*.29,1),p(t+2.18,1.93+j*.29,1),.183,.085,0x45494a)
    }
  }
}
