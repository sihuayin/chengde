// Integer wave vectors make the tile seamless. RG stores signed slopes,
// blue the mean-centred height and alpha the local curvature of the crests.
const harmonics=[
 [1,2,.72,.43],[-2,1,.52,1.81],[3,1,.38,4.13],[-1,4,.29,2.68],
 [2,-3,.24,5.29],[4,3,.15,.94],[-5,3,.12,3.56],[3,-5,.095,5.86]
]
const tau=Math.PI*2
const encode=value=>Math.round(127.5+127.5*Math.max(-1,Math.min(1,value)))

export function waterNormalTile(size=256){
 const data=new Uint8Array(size*size*4)
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  let dx=0,dz=0,height=0,crest=0
  for(const [u,v,amplitude,phase] of harmonics){
   const angle=tau*(u*(x+.5)+v*(z+.5))/size+phase
   const rise=Math.sin(angle)*amplitude,slope=Math.cos(angle)*amplitude
   dx+=u*slope;dz+=v*slope;height+=rise;crest+=Math.hypot(u,v)*rise
  }
  const index=(x+z*size)*4
  data[index]=encode(-dx*.27);data[index+1]=encode(-dz*.27)
  data[index+2]=encode(height*.40);data[index+3]=encode(crest*.20)
 }
 return data
}
