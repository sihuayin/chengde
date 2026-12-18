import {paintedBracket,beamX,beamZ} from '../core/surfaceKinds.js'

// A restrained, chamfered carrier under the photographed eaves. This is an
// interpreted visual assembly, not a surveyed dougong construction drawing.
export function bracketCarrier({quad,point},u,h,v,scale,axis){
 const redBrown=0x5c4b36,teal=0x4c7561,edge=0x6e886c
 function arm(width,bottom,top,near,far,tint){
  const length=far-near,bevel=Math.min(.055*scale,(top-bottom)*.24)
  const profile=[[near,bottom+bevel],[near+length*.17,bottom],
   [far-length*.21,bottom+.025*scale],[far,bottom+.10*scale],
   [far,top-bevel],[far-bevel,top],[near+bevel,top],[near,top-bevel]]
  const face=side=>profile.map(([z,y])=>point(u+side*width/2,h+y,v+z))
  const a=face(-1),b=face(1)
  for(let i=0;i<profile.length;i++){
   const j=(i+1)%profile.length
   quad(a[i],a[j],b[j],b[i],tint,paintedBracket)
  }
  for(let i=1;i<profile.length-1;i++){
   quad(a[0],a[i+1],a[i],a[i],tint,paintedBracket)
   quad(b[0],b[i],b[i+1],b[i+1],tint,paintedBracket)
  }
 }
 // The lower block carries two widening, rising arms. Small bearing pads
 // overlap adjoining timber, avoiding floating blocks between courses.
 arm(.36*scale,0,.16*scale,-.26*scale,.28*scale,redBrown)
 arm(.27*scale,.13*scale,.29*scale,-.29*scale,.57*scale,teal)
 arm(.25*scale,.26*scale,.41*scale,-.36*scale,.84*scale,edge)
 const p=(x,y,z)=>point(u+x,h+y,v+z)
 // Crosswise cap distributes the load below the transverse roof beam.
 const cap=.44*scale,top=.43*scale,deep=.19*scale
 quad(p(-cap,top,-deep),p(cap,top,-deep),p(cap,top,deep),p(-cap,top,deep),teal,axis?beamZ:beamX)
 quad(p(-cap,top-.10*scale,deep),p(cap,top-.10*scale,deep),p(cap,top,deep),p(-cap,top,deep),teal,paintedBracket)
 const bottom=top-.10*scale
 quad(p(cap,bottom,-deep),p(-cap,bottom,-deep),p(-cap,top,-deep),p(cap,top,-deep),teal,paintedBracket)
 for(const side of [-1,1])quad(p(side*cap,bottom,-deep),p(side*cap,bottom,deep),p(side*cap,top,deep),p(side*cap,top,-deep),teal,paintedBracket)
 quad(p(-cap,bottom,deep),p(cap,bottom,deep),p(cap,bottom,-deep),p(-cap,bottom,-deep),teal,paintedBracket)
}

export function cornerCarrier({line,point},sx,sz,tier,s,roofPoint){
 const scale=[1,.88,.78][tier],eave=s.base+s.storey+.05
 // A rising diagonal timber ties the corner post to the turned-up eave.
 const start=point(sx*s.width*.5,eave-.42*scale,sz*s.depth*.5)
 let previous=start
 for(const t of [tier===2?.34:.48,.21,.035]){
  const p=roofPoint(sx,sz,t)
  p[1]-=.22*scale
  line(previous,p,.13*scale,.15*scale,0x5a4935,beamX)
  previous=p
 }
}
