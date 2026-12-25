import {yanyuPathGLSL} from './yanyuMaterials.js'
import {westWindow,yanyuPine,yanyuCrags,yanyuWillows,yanyuCourt,yanyuRocks} from '../buildings/yanyuSite.js'
import {jinshanTiers} from '../buildings/jinshanTower.js'
import {resortPines} from '../buildings/resortFinish.js'
import {jinshanPines} from '../buildings/jinshanSite.js'
import {bridgeHalls,bridgeSluices,bridgeBays,bridgeStart,bridgeBay,bridgeAxis,bridgeDrift,bridgeCurve,lakeTower,lakeTowerBays,lakeCrossings} from '../buildings/gardenBridge.js'

const decimal=n=>Number.isInteger(n)?n.toFixed(1):String(n)
// Analytic contact shading shares the bridge alignment and tower foundation dimensions.
const bayDist=lakeTowerBays.filter(n=>n>0).map(n=>`dx=min(dx,abs(q.x-${decimal(n)}));`).join(' ')
const jinshanFloors=jinshanTiers.map(s=>`{
 float floorMask=1.-smoothstep(.04,.26,abs(q.y-${decimal(s.base+.15)}));
 float dx=abs(abs(q.x)-${decimal(s.width/6)}),dz=abs(abs(q.z)-${decimal(s.depth/6)});
 dx=min(dx,abs(abs(q.x)-${decimal(s.width/2)}));
 dz=min(dz,abs(abs(q.z)-${decimal(s.depth/2)}));
 float post=min(length(vec2(dx,abs(q.z)-${decimal(s.depth/2)})),length(vec2(dz,abs(q.x)-${decimal(s.width/2)})));
 float wall=min(abs(abs(q.x)-${decimal(s.core/2)}),abs(abs(q.z)-${decimal(s.coreDepth/2)}));
 if(abs(q.x)<${decimal(s.width/2+.36)}&&abs(q.z)<${decimal(s.depth/2+.36)}){
  contact=max(contact,floorMask*(.23*(1.-smoothstep(.25,.69,post))+.095*(1.-smoothstep(.03,.41,wall))));
  if(q.y>${decimal(s.base+.5)}&&q.y<${decimal(s.base+s.storey-.04)}){
   float ceiling=1.-smoothstep(.06,.72,max(0.,${decimal(s.base+s.storey-.2)}-q.y));
   contact=max(contact,ceiling*(.045+.05*smoothstep(.1,.7,-n.y)));
  }
 }
}`).join('\n')
const jinshanPorches=jinshanTiers.map(s=>`{
 if(q.y>${decimal(s.base+.15)}&&q.y<${decimal(s.base+s.storey+.15)}&&abs(q.x)<${decimal(s.width/2+.55)}&&abs(q.z)<${decimal(s.depth/2+.55)}){
  float opening=max(smoothstep(${decimal(s.core/2-.05)},${decimal(s.width/2)},abs(q.x)),smoothstep(${decimal(s.coreDepth/2-.05)},${decimal(s.depth/2)},abs(q.z)));
  float lower=1.-smoothstep(${decimal(s.base+.2)},${decimal(s.base+s.storey)},q.y);
  bounce=max(bounce,(.017+.019*lower+.018*(1.-max(0.,n.y)))*(.35+.65*opening));
 }
}`).join('\n')
const rootSoil=jinshanPines.map(([x,z,h],i)=>`{
 vec2 q=(p-vec2(${decimal(x)},${decimal(z)}))/vec2(1.,.86);
 if(max(abs(q.x),abs(q.y))<${decimal((.059*h+.30)*1.28)}){
  float d=length(q);
  if(d<.3)return 1.;
  float a=atan(q.x,q.y);
  float r=${decimal(.059*h+.30)}*(1.+.16*sin(a*3.+${decimal(i)})+.11*cos(a*7.+${decimal(i*1.7)}));
  cover=max(cover,1.-smoothstep(.48,.99,d/r));
 }
}`).join('\n')
// Find the nearest post in the rotated pavilion. Fold across the axes
// only for the search, then undo that reflection for the lacquer normal.
const shuixinPosts=bridgeHalls.map(({x,y,z,slope,platform,axes,cross,square,landing})=>`{
 vec3 q=p-vec3(${decimal(x)},${decimal(y+platform)},${decimal(z)});
 if(abs(q.x)<${decimal(landing+1)}&&abs(q.z)<5.&&q.y>-.05&&q.y<4.1){
  vec2 a=vec2(1.,${decimal(slope)})*${decimal(1/Math.hypot(1,slope))};
  vec2 b=vec2(-a.y,a.x);
  vec2 local=vec2(dot(q.xz,a),dot(q.xz,b)),r=abs(local);
  float outer=r.x-${decimal(axes.at(-1))},inner=r.x-${decimal(axes[2])};
  vec2 pad=vec2(abs(outer)<abs(inner)?outer:inner,r.y-${decimal(cross.at(-1))});
  ${square?`vec2 second=vec2(outer,r.y-${decimal(cross[2])});
  if(dot(second,second)<dot(pad,pad))pad=second;`:''}
  vec2 delta=pad*mix(vec2(-1.),vec2(1.),step(vec2(0.),local));
  return vec4(a*delta.x+b*delta.y,q.y,length(max(abs(pad)-.30,vec2(0.))));
 }
}`).join('\n')
export const terraceContact=`
uniform float towerLevel;
vec4 shuixinPost(vec3 p){
 ${shuixinPosts}
 return vec4(10.);
}
float jinshanSoilCover(vec2 p){
 float cover=0.;
 ${rootSoil}
 return cover;
}
float jinshanContact(vec3 p,vec3 n){
 vec3 q=p-vec3(53.,jinshanLevel,-856.);
 if(abs(q.x)>9.||abs(q.z)>9.||q.y<-.65||q.y>14.5)return 0.;
 float contact=0.;
 // Narrow receiver bands beneath the slab edge. Upward and vertical faces
 // respond differently; do not paint one dark belt across the whole rock.
 float slabEdge=abs(max(abs(q.x),abs(q.z))-8.);
 float below=(1.-smoothstep(.07,.48,abs(q.y+.51)))*(1.-smoothstep(.03,.48,slabEdge));
 contact=max(contact,below*(.07+.035*max(0.,n.y)));
 ${jinshanFloors}
 return contact;
}
float jinshanBounce(vec3 p,vec3 n){
 vec3 q=p-vec3(53.,jinshanLevel,-856.);
 if(abs(q.x)>7.3||abs(q.z)>6.6||q.y<0.||q.y>14.5)return 0.;
 float bounce=0.;
 ${jinshanPorches}
 return bounce;
}
float jinshanWindowSpill(vec3 p,vec3 n){
 vec3 q=p-vec3(53.,jinshanLevel,-856.);
 if(abs(q.x)>7.9||q.z<3.8||q.z>8.2||q.y<-.1||q.y>4.65)return 0.;
 // Low-power spill from the existing lower front windows. Higher storeys
 // remain restrained; the light is blocked by the floor and inner wall.
 float side=1.-smoothstep(3.8,6.5,abs(q.x));
 float front=smoothstep(3.8,4.2,q.z)*(1.-smoothstep(5.6,8.2,q.z));
 float vertical=1.-smoothstep(.25,3.1,abs(q.y-1.35));
 float receiver=.26+.46*max(0.,n.y)+.28*max(0.,-n.z);
 return side*front*vertical*receiver*.063;
}
float towerGalleryContact(vec3 p,vec3 n){
 vec3 q=p-vec3(${decimal(lakeTower.x)},towerLevel,${decimal(lakeTower.z)});
 // Shaded lime returns, stepped reveals and column feet of the short west walk.
 if(q.x< -13.45&&q.x> -16.97&&q.z>4.92&&q.z<10.&&q.y>-.02&&q.y<3.34){
  float span=abs(q.z-7.46);
  float along=1.-smoothstep(2.05,2.52,span);
  float into=1.-smoothstep(1.12,1.73,abs(q.x+15.18));
  float contact=.135*along*into;
  if(q.y<.38){
   float post=min(span,abs(span-2.04));
   float foot=max(post,abs(abs(q.x+15.18)-1.24));
   contact+=(1.-smoothstep(.045,.38,q.y))*(.31*(1.-smoothstep(.14,.43,foot))+
            .19*along*(1.-smoothstep(.085,.34,abs(q.x+16.42))));
  }
  // The recessed green lattice sits inside the red rails on both faces.
  if(abs(q.x+13.918)<.074&&span<1.95&&q.y>2.25&&q.y<2.86){
   float post=min(span,2.04-span);
   float mortise=1.-smoothstep(.145,.219,post);
   float reveal=1.-smoothstep(.108,.168,abs(q.y-2.704));
   float rail=1.-smoothstep(.021,.069,abs(abs(q.y-2.704)-.147));
   contact+=.16*mortise+.15*rail*reveal*(1.-smoothstep(.024,.05,abs(q.x+13.918)));
  }
  // Ground the open seat without darkening the adjacent entrance.
  if(q.z>7.44&&q.y<.54&&q.x> -14.58){
   float alongSeat=1.-smoothstep(.84,1.07,abs(q.z-8.48));
   float dx=abs(q.x+13.981);
   float floorShade=(1.-smoothstep(.11,.50,dx))*(1.-smoothstep(.025,.125,q.y));
   float railShade=(1.-smoothstep(.06,.17,dx))*smoothstep(.28,.455,q.y)
                    *(1.-smoothstep(.46,.48,q.y));
   contact+=alongSeat*(.25*floorShade+.21*railShade);
  }
  if(abs(q.x+16.42)<.096&&span<2.04){
   vec2 uv=abs(vec2(span-1.02,q.y-${decimal(westWindow.centre)}));
   // Paired arcs meet at the shoulder. Keep the plaster shadow outside
   // the wood and let light reach the splayed inner faces from both sides.
   vec2 corner=uv-vec2(${decimal(westWindow.halfWidth)},${decimal(westWindow.halfHeight)})+.178;
   vec2 arm=max(corner,vec2(0.));
   float edge=length(arm)+min(max(corner.x,corner.y),0.)-.178;
   float casing=(1.-smoothstep(.0,.059,edge))*smoothstep(-.115,-.045,edge);
   float recess=1.-smoothstep(.008,.092,abs(q.x+16.42));
   contact+=.13*recess*(1.-smoothstep(-.11,-.06,edge));
   contact+=.23*casing+.14*smoothstep(.70,.915,uv.x)
            +.13*(1.-smoothstep(.015,.113,abs(q.y-.93)))+.15*smoothstep(2.46,2.88,q.y);
  }
  return contact;
 }
 if(abs(q.x)>13.6||abs(q.z)>8.7||q.y<.12||q.y>10.9)return 0.;
 float ceiling=q.y>5.43?10.8:5.20;
 float under=1.-smoothstep(5.1,8.7,abs(q.z));
 float top=1.-smoothstep(.12,1.65,max(0.,ceiling-q.y));
 return under*(.12*top+.11*smoothstep(.1,.8,-n.y));
}
float yanyuPostRadius(vec3 q){
 float dx=999.;
 ${bayDist}
 return length(vec2(dx,q.z-6.60));
}
float terracePostContact(vec3 p){
 vec3 local=p-vec3(${decimal(lakeTower.x)},towerLevel,${decimal(lakeTower.z)});
 vec3 q=abs(local);
 if(q.x>17.5||q.z>10.3||q.y>.15)return 0.;
 float radius=yanyuPostRadius(q);
 float columns=.68*(1.-smoothstep(.39,.83,radius))+.86*(1.-smoothstep(.415,.493,radius));
 // The two western stylobates have square footprints.
 if(local.x< -12.4){
  float foot=max(abs(q.x-13.1),abs(q.z-6.6));
  columns=max(columns,1.-smoothstep(.45,.79,foot));
 }
 // Ground the projecting west sill and its five stone shoes.
 if(local.x< -12.4&&q.z<5.85){
  float dz=min(q.z,min(abs(q.z-3.45),abs(q.z-5.12)));
  float shoe=1.-smoothstep(.23,.64,length(vec2(q.x-12.68,dz)));
  float wall=(1.-smoothstep(12.70,13.32,q.x))*(1.-smoothstep(5.22,5.77,q.z));
  columns=max(columns,max(shoe,.76*wall));
 }
 // Ten openwork bays face west. Side rails end at the central walk.
 float along=local.x<0.?abs(q.x-16.91):20.;
 float across=local.z<0.||q.x>=7.2?abs(q.z-9.9):20.;
 float px=abs(fract(q.x*7./16.91+.5)-.5)*16.91/7.;
 float pz=abs(fract(q.z/1.98+.5)-.5)*1.98;
 float foot=min(length(vec2(along,pz)),length(vec2(across,px)));
 float rail=1.-smoothstep(.08,.46,min(along,across));
 return max(columns*.29,rail*.15+.23*(1.-smoothstep(.13,.40,foot)));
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
// Signed distance to the water shoe of the projecting square pavilions.
// Mirror the apron bay centres and offsets in shuixin_halls_blender.
float shoeDistance(vec2 p){
 ${bridgeHalls.filter(h=>h.square).map(({x,z,slope,axes,cross})=>{
  const w=axes.at(-1)+.51,along=w*(1-3/Math.round(2*w/.71))
  return `{
  vec2 delta=p-vec2(${decimal(x)},${decimal(z)});
  if(max(abs(delta.x),abs(delta.y))<5.){
   vec2 a=vec2(1.,${decimal(slope)})*${decimal(1/Math.hypot(1,slope))};
   vec2 q=abs(vec2(dot(delta,a),dot(delta,vec2(-a.y,a.x))));
   vec2 edge=abs(q-vec2(${decimal(along)},${decimal(cross.at(-1)-.062)}))-vec2(.346,.36);
   return length(max(edge,0.))+min(max(edge.x,edge.y),0.)-.044;
  }
 }`
 }).join('\n ')}
 return 5.;
}
float bridgeContact(vec3 p,float heightMask,out vec2 shelter){
 shelter=vec2(0.);
 float bay=(p.x-(${decimal(bridgeStart)}))/${decimal(bridgeBay)};
 if(bay<-.9||bay>${decimal(bridgeBays+.9)}||abs(p.z-(${decimal(bridgeAxis)}))>13.)return 0.;
 float side=abs(p.z-(${decimal(bridgeAxis)}-${decimal(bridgeDrift)}*sin(bay*${decimal(bridgeCurve)})));
 float ends=smoothstep(-.8,.2,bay)*(1.-smoothstep(${decimal(bridgeBays-.1)},${decimal(bridgeBays+.8)},bay));
 float station=(bay-${decimal(bridgeBays/2)})*${decimal(bridgeBay)};
 float opening=0.;
 ${bridgeSluices.map(([x,w])=>`opening=max(opening,1.-smoothstep(${decimal(w/2-.39)},${decimal(w/2+.15)},abs(station-(${decimal(x)}))));`).join('\n ')}
 float pier=(1.-smoothstep(2.48,3.62,side))*(1.-opening);
 pier=max(pier,1.-smoothstep(.0,.39,shoeDistance(p.xz)));
 float span=1.-smoothstep(1.74,5.32,side);
 // Reuse the obstruction calculation for the water shading. The first
 // component follows the masonry, the second follows the open channels.
 shelter=ends*vec2(pier,opening*(1.-smoothstep(2.6,6.4,side)));
 return heightMask*ends*(.17*span+.27*pier);
}
float towerFoot(vec2 p){
 vec2 wall=abs(p-vec2(${decimal(lakeTower.x)},${decimal(lakeTower.z)}))-vec2(${decimal(lakeTower.width/2)},${decimal(lakeTower.depth/2)});
 return 1.-smoothstep(.06,1.83,length(max(wall,0.)));
}
float gardenWaterContact(vec3 p,float shore,out vec2 shelter){
 float resort=(1.-smoothstep(340.,403.,abs(p.x+135.)))*(1.-smoothstep(353.,495.,abs(p.z+785.)));
 float bank=(1.-smoothstep(.07,1.65,shore))*(.63+.37*noise(p.xz*.94))*.21*resort;
 float shaded=0.;
 if(p.x> -270.&&p.x< -105.&&p.z> -974.&&p.z< -520.){
  ${spans}
 }
 if(abs(p.x+263.)<19.&&abs(p.z+807.)<12.){
  float wall=towerFoot(p.xz);
  shaded=max(shaded,.27*wall*wall);
 }
 return max(max(bank,shaded),bridgeContact(p,1.,shelter));
}
float gardenGroundContact(vec3 p){
 float platform=0.;
 if(abs(p.x+263.)<20.&&abs(p.z+807.)<13.){
  platform=.31*towerFoot(p.xz)*(1.-smoothstep(6.6,8.2,p.y));
 }
 if(abs(p.x+263.)<8.&&p.z> -797.&&p.z< -788.){
  vec2 q=vec2(abs(p.x+263.),p.z+807.);
  float edge=min(length(max(q-vec2(${yanyuCourt.landingHalf},${yanyuCourt.landingEnd}),0.)),
                 length(max(q-vec2(${(yanyuCourt.stairHalf+yanyuCourt.cheek).toFixed(2)},${(yanyuCourt.landingEnd+yanyuCourt.run*yanyuCourt.steps).toFixed(2)}),0.)));
  platform=max(platform,.30*(1.-smoothstep(.02,.73,edge)));
 }
 if(abs(p.x+362.)<25.&&abs(p.z+54.)<15.){
  vec2 edge=abs(p.xz-vec2(-362.,-54.))-vec2(19.,10.04);
  platform=max(platform,.20*(1.-smoothstep(.05,1.48,length(max(edge,0.))))*(1.-smoothstep(17.3,18.9,p.y)));
 }
 if(abs(p.x-53.)<20.&&abs(p.z+856.)<24.){
  vec2 q=p.xz-vec2(53.,-856.);
  float foot=(1.-smoothstep(10.7,15.7,length(q)))*(1.-smoothstep(10.,14.,p.y));
  float stair=(1.-smoothstep(1.55,2.85,abs(q.x)))*smoothstep(11.,14.,q.y)*(1.-smoothstep(24.5,27.,q.y));
  platform=max(platform,.16*foot+.12*stair);
 }
 vec2 unused;
 return max(platform,bridgeContact(p,1.-smoothstep(6.2,7.7,p.y),unused));
}
`

// Narrow mottled grass, damp earth and trunk contact share the mapped bank distance.
const roots=[...yanyuWillows,yanyuPine].map(([x,z,h])=>
 `roots=max(roots,1.-smoothstep(.19,${decimal(h*.095)},length((p.xz-vec2(${decimal(x)},${decimal(z)}))*vec2(1.,.83))));`
).join(' ')
const jinshanRoots=resortPines.filter(([x,z])=>x>25&&x<80&&z< -820&&z> -890).map(([x,z])=>
 `roots=max(roots,1.-smoothstep(.34,2.05,length((p.xz-vec2(${decimal(x)},${decimal(z)}))*vec2(1.,.86))));`
).join(' ')
export const shoreDistanceGLSL=`
uniform sampler2D shoreIndex,shoreDistance;
uniform vec2 shoreAtlas;
uniform vec4 shoreGrid;
float bankDistance(vec2 p){
 vec2 cell=floor(p/64.)-shoreGrid.xy;
 if(any(lessThan(cell,vec2(0.)))||any(greaterThanEqual(cell,shoreGrid.zw)))return 18.;
 vec3 tile=texture2D(shoreIndex,(cell+.5)/shoreGrid.zw).rgb;
 if(tile.b<.5)return 18.;
 vec2 texel=floor(tile.rg*255.+.5)*66.+1.+mod(p,64.);
 return 18.*texture2D(shoreDistance,texel/shoreAtlas).r;
}
`
const rockFeet=[...yanyuRocks,...yanyuCrags].map(([x,z,w,d])=>
 `foot=min(foot,length((local-vec2(${decimal(x)},${decimal(z)}))/vec2(${decimal(w)},${decimal(d)})));`
).join('\n')
export const islandEdge=shoreDistanceGLSL+`
${yanyuPathGLSL}
vec3 islandGrass(vec3 p,vec3 c,float footprint,out float contact,out float bareEarth){
 bareEarth=0.;
 float island=(1.-smoothstep(26.,43.,abs(p.x+258.)))*(1.-smoothstep(35.,59.,abs(p.z+796.)));
 contact=0.;
 float jinshan=(1.-smoothstep(20.,27.,abs(p.x-53.)))*(1.-smoothstep(27.,p.z> -856.?46.:34.,abs(p.z+856.)))*(1.-smoothstep(10.8,13.5,p.y));
 if(jinshan>.001){
  float roots=0.;
  ${jinshanRoots}
  float litter=noise(p.xz*.43),soilMix=smoothstep(.28,.71,litter);
  vec3 earth=mix(vec3(.31,.29,.219),vec3(.39,.345,.254),soilMix);
  vec2 q=p.xz-vec2(53.,-856.);
  float approach=smoothstep(24.,27.,q.y)*(1.-smoothstep(39.,45.,q.y));
  float track=1.-smoothstep(1.05,2.7,abs(q.x+.35*sin(q.y*.18))+(litter-.5)*.42);
  float path=approach*track;
  float groundRadius=length(q)+1.18*(litter-.5)+.43*sin(q.x*.36+q.y*.21);
  float apron=(1.-smoothstep(12.3,17.1,groundRadius))*smoothstep(9.,11.8,groundRadius);
  float cover=noise(p.xz*.12+vec2(3.6,-1.9));
  float shore=bankDistance(p.xz);
  float edge=1.-smoothstep(.6,3.1,shore+(litter-.5)*.6);
  vec3 grass=mix(vec3(.325,.375,.245),vec3(.404,.431,.278),smoothstep(.24,.78,cover));
  grass=mix(grass,grass*vec3(1.03,1.08,.92),spring()*.30);
  grass=mix(grass,vec3(.420,.356,.235),autumn()*.48);
  float blade=1.-smoothstep(.10,.43,footprint);
  grass*=1.+.095*(noise(p.xz*5.2)-.5)*blade;
  float footfall=1.-smoothstep(.28,.81,noise(vec2(q.x*.63+q.y*.13,q.y*.28)));
  float shelter=smoothstep(.24,.78,cover+.17*litter);
  float bare=max(path*(.72+.16*footfall),max(roots*(.53+.30*soilMix),apron*(.25+.34*soilMix)*(1.-.24*shelter)));
  // Sample apron follows the two half-buried chips at the west rock foot.
  float sampleFoot=1.-smoothstep(.48,2.15,length((p.xz-vec2(36.,-857.3))*vec2(1.12,.72))+.24*(litter-.5));
  bare=max(bare,sampleFoot*(.47+.20*soilMix));
  float west=1.-smoothstep(1.5,3.5,abs(q.x+12.8));
  west*=smoothstep(-14.,-11.,q.y)*(1.-smoothstep(3.5,6.0,q.y));
  float westSoil=west*(.28+.29*soilMix)*(1.-smoothstep(14.8,17.4,length(q)));
  bare=max(bare,westSoil);
  bareEarth=jinshan*max(bare,edge*.56);
  vec3 ground=mix(grass,earth,max(bare,edge*.56));
  float needle=(1.-smoothstep(.10,.35,footprint))*(noise(p.xz*15.7)-.5);
  ground+=vec3(.055,.040,.019)*needle*roots;
  ground*=1.-wetness*(.07+.08*bare);
  c=mix(c,ground,jinshan*(1.-snow())*.79);
  contact=jinshan*(.13*roots+.075*apron+.045*edge+.045*westSoil)*(1.-snow());
 }
 // The water polygon, not the coarse terrain height, defines dry shoreline.
 // A height cutoff split individual land triangles into hard colour patches.
 island*=1.-smoothstep(11.5,14.,p.y);
 if(island<.001)return c;
 float shore=bankDistance(p.xz);
 float tufts=noise(p.xz*vec2(.36,.49)),sod=noise(p.xz*.107);
 float brokenSod=noise(p.xz*vec2(.19,.27)+vec2(4.2,-1.7));
 float footfall=noise(p.xz*vec2(.62,.33)+vec2(-2.1,3.7));
 float edge=1.-smoothstep(.95,3.75,shore+tufts*.91);
 float field=smoothstep(.24,.77,sod+.15*tufts);
 float snowFree=1.-.84*snow();
 vec3 grass=mix(vec3(.339,.389,.252),vec3(.420,.454,.291),field);
 grass*=.93+.13*brokenSod;
 float towerTerrace=(1.-smoothstep(9.,18.,length((p.xz-vec2(-263.,-807.))*vec2(1.,.72))));
 float wornPath=smoothstep(.34,.71,noise(vec2(p.x*.11+p.z*.035,p.z*.075-p.x*.021)+footfall*.7));
 vec3 worn=mix(vec3(.383,.357,.257),vec3(.475,.438,.308),.45+.35*footfall);
 grass=mix(grass,worn,wornPath*towerTerrace*.48);
 grass=mix(grass,vec3(.456,.377,.233),autumn()*.51);
 grass*=.92+.12*tufts;
 float blade=1.-smoothstep(.17,.42,footprint);
 grass*=1.+.13*(noise(p.xz*5.67)-.54)*blade;
 c=mix(c,grass,(.48+.25*field)*island*snowFree);
 c=mix(c,mix(vec3(.39,.331,.253),grass,.25+.32*tufts),edge*island*snowFree*.74);
 vec2 wall=abs(p.xz-vec2(-263.,-807.))-vec2(17.,10.);
 float outside=smoothstep(-.08,.19,max(wall.x,wall.y));
 float apron=outside*(1.-smoothstep(.20,1.65,length(max(wall,0.))));
 c=mix(c,vec3(.365,.330,.253)*(.87+.23*sod),apron*island*snowFree*.62);
 float roots=0.;
 ${roots}
 // Feather the bare soil into the lawn, following the actual stone bases.
 vec2 local=p.xz-vec2(${decimal(lakeTower.x)},${decimal(lakeTower.z)});
 bareEarth=max(bareEarth,island*max(roots,max(edge*.67,apron*.61)));
 float garden=0.;
 if(local.x> -10.&&local.x<27.&&local.y>5.&&local.y<23.){
  float foot=4.;
  ${rockFeet}
  float dist=walkEdge(local);
  float grit=noise(local*6.2)*.63+noise(local*16.7)*.37;
  float fineGrass=(noise(local*vec2(44.,24.))-.5)*(1.-smoothstep(.013,.088,footprint));
  float mask=smoothstep(10.,12.,local.y)*(1.-smoothstep(21.,23.,local.y))
    *smoothstep(-10.,-8.,local.x)*(1.-smoothstep(21.,24.,local.x));
  c*=1.+mask*snowFree*(.24*fineGrass+.22*(grit-.5));
  float fringe=1.-smoothstep(.06,.69,dist+.36*(grit-.5));
  float earth=max(fringe,1.-smoothstep(.76,1.78,foot+.41*(grit-.5)));
  float trail=smoothstep(17.,18.6,local.x)*(1.-smoothstep(18.6,23.6,local.x));
  earth=max(earth,trail*(1.-smoothstep(.43,1.19,abs(local.y-16.)+.46*(grit-.5))));
  vec3 soil=vec3(.439,.366,.264)*(.76+.28*grit+.17*tufts-.15*wetness);
  bareEarth=max(bareEarth,earth*mask);
  c=mix(c,soil*(1.+.24*fineGrass),.76*earth*snowFree);
  garden=.39*(1.-smoothstep(.70,1.39,foot))+.21*(1.-smoothstep(.0,.23,dist));
 }
 contact=island*(garden+.28*roots+.12*edge*(.45+.55*tufts)+.11*apron);
 return c;
}
`

export const palaceApproach=`
float porticoContact(vec3 p){
 vec3 q=p-vec3(-362.,17.26,-54.);
 vec2 a=abs(q.xz);
 if(a.x>19.7||a.y>10.4)return 0.;
 float sill=1.-smoothstep(.11,.72,abs(a.y-6.84));
 float colX=abs(mod(q.x,5.)-2.5);
 float foot=1.-smoothstep(.32,.92,length(vec2(colX,a.y-8.92)));
 float floorMask=1.-smoothstep(.05,.19,abs(q.y));
 return max(.16*sill,.26*foot)*floorMask;
}
`
