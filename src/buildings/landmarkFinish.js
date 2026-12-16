// Carved sandstone and painted joinery fitted to the current interpretive models.
export function landmarkFinish({box,quad,height,flush}){
 const teal=0x285953,red=0x76352a,gold=0xc39a52

 // The principal halls read as timber posts, shadowed brackets and a continuous painted frieze.
 for(const [x,z,width,depth,y,h] of [
  [502,-3910,35,27,height(502,-3910),10],
  [502,-3910,30,23,height(502,-3910)+8,10],
  [502,-3910,25,19,height(502,-3910)+16,10]
 ]){
  const bays=Math.ceil(width/3),bay=width/bays
  for(const side of [-1,1]){
   const v=z+side*(depth/2+.52),b=y+h-.88
   box(x,b-.14,v,width+.9,.57,.18,teal)
   for(const offset of [-.14,.41])box(x,b+offset,v+side*.11,width+.9,.051,.074,gold)
   for(let j=0;j<bays;j++){
    const u=x+(j+.5)*bay-width/2
    // Linked lozenges are painted onto the board between each pair of brackets.
    const point=(t,a)=>[u+t*bay,b+a,v+side*.12]
    for(const s of [-1,1]){
     quad(point(0,.23),point(s*.27,.145),point(0,.06),point(s*.10,.145),gold)
     quad(point(s*.12,.145),point(s*.40,.27),point(s*.47,.145),point(s*.40,.065),0x508176)
     box(u+s*bay*.443,b-.38,v,.094,.27,.20,red)
    }
   }
  }
  flush()
 }

}
