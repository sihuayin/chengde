export const purenSite={x:917,z:-1219,angle:6.47*Math.PI/180}

export function isPurenHallFootprint(type,ring){
 return type===2&&ring.length===4&&ring.every(([x,z])=>x>903&&x<931&&z> -1231&&z< -1208)
}
