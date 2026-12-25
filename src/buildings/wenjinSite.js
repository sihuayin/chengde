export const wenjinSite={x:-510,z:-1398.5,angle:2.6*Math.PI/180}
export const wenjinGate={x:-500.9,z:-1356.6}
export const wenjinAccess={x:-552,z:-1415}

export function isWenjinFootprint(type,ring){
 return type===2&&ring.length===4&&ring.every(([x,z])=>x>-523&&x< -497&&z>-1406&&z< -1391)
}
