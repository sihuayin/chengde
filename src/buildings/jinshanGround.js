import {courtSoil} from '../core/surfaceKinds.js'
import {jinshanPines} from './jinshanSite.js'

// A shallow, irregular soil skin follows the existing terrain. The walking
// surface, stair heights and tree roots keep their original coordinates.
export function jinshanGround({quad,height}){
 const at=(x,z,lift)=>[x,height(x,z)+lift,z]
 for(const [tree,[x,z,h]] of jinshanPines.entries()){
  const radius=.059*h+.30,center=at(x,z,.071)
  const rim=a=>{
   const r=radius*(1+.16*Math.sin(a*3+tree)+.11*Math.cos(a*7+tree*1.7))
   return at(x+Math.sin(a)*r,z+Math.cos(a)*r*.86,.026)
  }
  for(let i=0;i<22;i++){
   const a=i*Math.PI/11,b=(i+1)*Math.PI/11
   quad(center,rim(a),rim(b),center,[0x877c60,0x81785d,0x8b8066][(i+tree)%3],courtSoil)
  }
  // Short needle-litter slivers lie on the soil, with varying bearing and
  // length. They are static ground detail, not new vegetation instances.
  for(let i=0;i<17;i++){
   const angle=i*2.399+tree*.67+.22*Math.sin(i*1.7)
   const sheltered=.5+.5*Math.cos(angle-(tree*.71+.8))
   const r=radius*(.13+.59*((i*7%17)/17))*(.72+.28*sheltered)
   const u=x+Math.sin(angle)*r,v=z+Math.cos(angle)*r*.85
   const direction=angle*.73+tree+.36*Math.sin(i*2.3),length=.034+.042*(i%4)/3,width=.006+.003*(i%3)
   const a=at(u-Math.sin(direction)*length,v-Math.cos(direction)*length,.055)
   const b=at(u+Math.cos(direction)*width,v-Math.sin(direction)*width,.055)
   const c=at(u+Math.sin(direction)*length,v+Math.cos(direction)*length,.055)
   quad(a,c,b,a,[0x716a46,0x82734f,0x807957][i%3],courtSoil)
  }
 }
}
