import {jinshanPines} from '../buildings/jinshanSite.js'

// Existing grass instances become short, uneven ground cover around Jinshan.
// Zero reserves soil around roots, the rock support and the stair arrival.
export function jinshanMeadow(x,z,scale){
 if(x<24||x>82||z< -890||z> -810)return scale
 if(Math.abs(x-53)<3.1&&z> -846&&z< -813)return 0
 if(Math.hypot(x-53,z+856)<13.8)return 0
 if(Math.hypot((x-36.)*1.12,(z+857.3)*.72)<.70)return 0
 for(const [u,v,h] of jinshanPines){
  if(Math.hypot(x-u,(z-v)/.86)<(.059*h+.30)*.70)return 0
 }
 // Slope-side pockets avoid a regular ring of equally tall clumps. Around
 // root collars the transition stays low, with open soil nearest the trunk.
 const patch=.5+.23*Math.sin(x*.39+z*.23)+.17*Math.cos(z*.51-x*.13)+.10*Math.sin(x*1.17-z*.63)
 if(patch<.19)return 0
 const westApron=x<42&&x>36&&z> -870&&z< -850
 const rockEdge=Math.abs(Math.hypot(x-53,z+856)-15.0)
 const tall=patch>.88&&rockEdge<2.6
 return scale*(westApron?.17+.12*patch:tall?.49:.25+.17*patch)
}
