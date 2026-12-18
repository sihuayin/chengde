import {gardenRock} from '../core/surfaceKinds.js'

// A single authored fracture mesh, not stacked scaled copies. Broad inclined
// faces run between unequal foot/shoulder/cap points; one lateral scar breaks
// the silhouette. Heights are normalized to the existing support envelope.
export const heroStoneRings=[
 [[-.31,.03,-.33],[.16,0,-.39],[.39,.08,-.22],[.42,.04,.13],
  [.23,.09,.35],[-.19,.13,.40],[-.41,.06,.19],[-.43,.02,-.12]],
 [[-.202,.478,-.281],[.16,.518,-.298],[.363,.528,-.123],[.334,.548,.157],
  [.127,.581,.307],[-.302,.54,.257],[-.354,.422,.064],[-.327,.436,-.147]],
 [[-.11,.86,-.24],[.16,.96,-.22],[.34,.91,-.04],[.26,.98,.18],
  [.04,1,.27],[-.29,.89,.24],[-.36,.73,.04],[-.24,.79,-.17]]
]
export function heroStone(quad,x,y,z,width,depth,rise,turn,tint){
 const rings=heroStoneRings.map(row=>row.map(([u,h,v])=>[
  x+Math.cos(turn)*u*width-Math.sin(turn)*v*depth,y+h*rise,
  z+Math.sin(turn)*u*width+Math.cos(turn)*v*depth]))
 const tri=(a,b,c)=>quad(a,c,b,b,tint,gardenRock)
 for(let row=0;row<2;row++)for(let i=0;i<8;i++){
  const j=(i+1)%8,a=rings[row][i],b=rings[row][j],c=rings[row+1][j],d=rings[row+1][i]
  // Alternating diagonals follow the longer fracture instead of forming a fan.
  if((i+row)%2){tri(a,b,d);tri(b,c,d)}else{tri(a,b,c);tri(a,c,d)}
 }
 for(let i=1;i<7;i++){
  tri(rings[0][0],rings[0][i+1],rings[0][i])
  tri(rings[2][0],rings[2][i],rings[2][i+1])
 }
}
