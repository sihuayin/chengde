import {bridgeBays,bridgeStart,bridgeBay,bridgeAxis,bridgeDrift,bridgeCurve,lakeTower,lakeTowerBays,lakeCrossings} from '../buildings/gardenBridge.js'

const decimal=n=>Number.isInteger(n)?n.toFixed(1):String(n)
// Analytic contact shading shares the bridge alignment and tower foundation dimensions.
const bayDist=lakeTowerBays.filter(n=>n>0).map(n=>`dx=min(dx,abs(q.x-${decimal(n)}));`).join(' ')
export const terraceContact=`
uniform float towerLevel;
float terracePostContact(vec3 p){
 vec3 q=abs(p-vec3(${decimal(lakeTower.x)},towerLevel,${decimal(lakeTower.z)}));
 if(q.x>17.5||q.z>10.3||q.y>.15)return 0.;
 float dx=999.;
 ${bayDist}
 float columns=1.-smoothstep(.32,.89,length(vec2(dx,q.z-6.60)));
 float rail=1.-smoothstep(.08,.47,length(vec2(q.x-17.22,abs(fract(q.z/2.28+.5)-.5)*2.28)));
 return max(columns*.29,rail*.24);
}
`
const spans=lakeCrossings.map(([x,z,u,v])=>
 `shaded=max(shaded,footbridgeShade(p.xz,vec2(${decimal(x)},${decimal(z)}),vec2(${decimal(u-x)},${decimal(v-z)})));`
).join(' ')
export const gardenContact=`
float footbridgeShade(vec2 p,vec2 base,vec2 axis){
 vec2 offset=p-base;
 float axisDistance=dot(offset,axis)/dot(axis,axis);
 if(axisDistance<-.065||axisDistance>1.065)return 0.;
 float side=length(offset-axis*axisDistance);
 float end=1.-smoothstep(.035,.22,min(axisDistance,1.-axisDistance));
 return (1.-smoothstep(.65,3.45,side))*(.15+.12*end);
}
float bridgeContact(vec3 p,float heightMask){
 float bay=(p.x-(${decimal(bridgeStart)}))/${decimal(bridgeBay)};
 if(bay<-.9||bay>${decimal(bridgeBays+.9)}||abs(p.z-(${decimal(bridgeAxis)}))>13.)return 0.;
 float side=abs(p.z-(${decimal(bridgeAxis)}-${decimal(bridgeDrift)}*sin(bay*${decimal(bridgeCurve)})));
 float ends=smoothstep(-.8,.2,bay)*(1.-smoothstep(${decimal(bridgeBays-.1)},${decimal(bridgeBays+.8)},bay));
 float pierDist=length(vec2(abs(fract(bay*.25+.5)-.5)*${decimal(4*bridgeBay)},side-1.78));
 float pier=(1.-smoothstep(.45,2.30,pierDist))*ends;
 float span=(1.-smoothstep(.4,5.1,side))*ends;
 return heightMask*max(pier*.36,span*.25);
}
float towerFoot(vec2 p){
 vec2 wall=abs(p-vec2(${decimal(lakeTower.x)},${decimal(lakeTower.z)}))-vec2(${decimal(lakeTower.width/2)},${decimal(lakeTower.depth/2)});
 return 1.-smoothstep(.06,1.83,length(max(wall,0.)));
}
float gardenWaterContact(vec3 p,float shore){
 float resort=(1.-smoothstep(340.,403.,abs(p.x+135.)))*(1.-smoothstep(353.,495.,abs(p.z+785.)));
 float bank=(1.-smoothstep(.07,1.65,shore))*(.63+.37*noise(p.xz*.94))*.21*resort;
 float shaded=0.;
 if(p.x> -270.&&p.x< -105.&&p.z> -974.&&p.z< -520.){
  ${spans}
 }
 return max(bank,shaded);
}
float gardenGroundContact(vec3 p){
 float platform=0.;
 if(abs(p.x+263.)<20.&&abs(p.z+807.)<13.){
  platform=.31*towerFoot(p.xz)*(1.-smoothstep(6.6,8.2,p.y));
 }
 if(abs(p.x+362.)<25.&&abs(p.z+54.)<15.){
  vec2 edge=abs(p.xz-vec2(-362.,-54.))-vec2(19.,10.04);
  platform=max(platform,.20*(1.-smoothstep(.05,1.48,length(max(edge,0.))))*(1.-smoothstep(17.3,18.9,p.y)));
 }
 return max(platform,bridgeContact(p,1.-smoothstep(6.2,7.7,p.y)));
}
`
