import {galleryRoom,westDoor} from '../buildings/yanyuTower.js'
import {yanyuCourt,yanyuPath} from '../buildings/yanyuSite.js'
export const yanyuPathGLSL=`
float walkEdge(vec2 q){
 float z=mix(${yanyuPath.apronZ.toFixed(3)},${yanyuPath.arrivalZ.toFixed(1)},
             smoothstep(${yanyuPath.bendStart.toFixed(1)},${yanyuPath.bendEnd.toFixed(1)},q.x));
 return max(abs(q.y-z)-${yanyuPath.half},max(${yanyuPath.start}-q.x,q.x-${yanyuPath.end}));
}
`
export const yanyuMaterials=`
const float westLeafX=${westDoor.center};
const float westLeafHalf=${westDoor.width/2};
const float westLeafSetback=${westDoor.setback};
// Three paper screens at the back of the open bay. The lattice is geometry.
bool galleryInterior(vec3 p){
 return abs(p.x)<${galleryRoom.half+.01}&&p.y>${galleryRoom.floor-.005}&&
        p.y<${galleryRoom.ceiling+.005}&&p.z>${galleryRoom.back-.01}&&p.z<5.13;
}
vec3 galleryPaper(vec2 uv,vec3 p,float reveal){
 float leaf=noise(p.xy*vec2(1.6,2.7))*.72+noise(p.xy*vec2(34.,57.))*.28;
 float window=1.-smoothstep(.17,.58,length((uv-.5)*vec2(.84,1.)));
 float distant=.8+.2*cos(p.x*1.9);
 float falloff=(.54+.46*reveal)*(.65+.28*window+.12*leaf);
 vec3 paper=vec3(.30,.34,.32)*(1.-night)*(.9-.37*weather);
 paper+=vec3(.89,.45,.17)*lampLevel()*(.40+.35*window)*distant;
 return paper*falloff;
}
vec3 galleryReturn(vec3 q,vec3 n){
 vec3 door=vec3(0.,7.13,5.37)-q;
 float indirect=max(0.,dot(n,normalize(door)))/(1.+.44*dot(door,door));
 float sky=(1.-night)*(.88-.4*weather);
 float edge=1.-smoothstep(.01,.17,q.y-${galleryRoom.floor});
 float wash=1.-smoothstep(.14,2.17,abs(q.x));
 float threshold=1.-smoothstep(.0,.42,abs(q.z-5.1));
 vec3 spill=vec3(1.,.47,.18)*lampLevel()*(.19+.37*wash+.15*threshold);
 return (vec3(.83,.86,.88)*sky*(.09+.61*indirect)+spill)*(1.-edge*.24);
}
// The Jinshan atlas has an eight-pixel gutter around the registered Yanyu
// plaque. Keep all four filtered height taps inside it even at the corners.
void tabletFinish(vec2 uv,vec3 p,vec3 n,float d,float shade,inout vec3 color,
 out float contact,out float diffuse,out vec3 sheen){
 vec3 view=normalize(cameraPosition-p);
 float closeUp=1.-smoothstep(7.,31.,d);

 float raised=smoothstep(7.059,7.064,p.z-yanyuOrigin.y);
 // Remove the photographed seal's displaced shadow on the backing only.
 // Project a neighbour from the same gilt field just behind its model.
 vec2 seal=abs(vec2(p.x-yanyuOrigin.x+.175,p.y-towerLevel-10.279))/vec2(.117,.097);
 float restore=(1.-raised)*(1.-smoothstep(.98,1.27,max(seal.x,seal.y)))*closeUp;
 if(restore>0.)color=mix(color,textureLod(jinshanDetail,uv+vec2(.071,0.),0.).rgb,restore);
 float gold=smoothstep(.10,.31,color.r-color.b)*smoothstep(.30,.61,color.g);
 float side=1.-smoothstep(.02,.97,n.z);
 float edge=side*raised;
 vec3 micro=n;
 if(d<31.){
  const vec2 stepUV=vec2(1./1024.,0.);
  float lod=clamp(log2(max(1.,1024.*length(fwidth(uv))))-.5,0.,2.);
  vec2 relief=vec2(
   textureLod(jinshanDetail,uv+stepUV,lod).g-textureLod(jinshanDetail,uv-stepUV,lod).g,
   textureLod(jinshanDetail,uv+stepUV.yx,lod).g-textureLod(jinshanDetail,uv-stepUV.yx,lod).g);
  // Shade the embossed gilding separately from the smoother lacquer.
  vec2 surface=vec2(p.x-yanyuOrigin.x,p.y-towerLevel);
  vec3 grain=palaceSample(surface*vec2(10.,12.),vec2(.5));
  float leaf=(grain.b-.5)*closeUp;
  color*=1.+leaf*mix(.105,.36,gold);
  vec2 slope=relief*(1.-restore)*(.23+1.06*gold)+(grain.xy-.5)*(.055+.22*gold);
  micro=normalize(n-vec3(slope,0.)*closeUp*(1.-side));
  // Leave a feathered, short contact shadow on the gilt ground.
  vec3 sampleInk=textureLod(jinshanDetail,uv+vec2(.002,.003),lod).rgb;
  float shadeInk=1.-smoothstep(.16,.39,sampleInk.r);
  color*=1.-.29*gold*shadeInk*closeUp*(1.-raised)*(1.-restore);
 }
 vec3 reflected=reflect(-view,micro);
 float inlay=smoothstep(-.09,.65,reflected.y+.31*reflected.x);
 float polish=.43-.09*raised+.08*gold;
 float bounce=.22+.20*lampLevel();
 vec3 warm=vec3(1.,.78,.42);
 color=mix(color,vec3(.055,.043,.066),edge*.84);
 color*=mix(vec3(1.),vec3(1.08,1.035,.89),gold);
 contact=.28*edge*(1.-smoothstep(7.07,7.097,p.z-yanyuOrigin.y));
 diffuse=.08+.84*max(0.,dot(micro,sun));
 sheen=materialGlint(micro,view,polish,.50+.28*gold,shade)*mix(vec3(1.),warm,gold);
 sheen+=color*mix(vec3(.92,.91,1.),warm,.62*gold)*bounce*(1.-.36*night);
 sheen+=mix(vec3(.042,.042,.050),warm*.21,gold)*inlay*(1.-.74*night)*(.60+.40*shade);
 float bevel=smoothstep(.12,.64,n.z)*(1.-smoothstep(.79,.98,n.z))*raised;
 sheen+=vec3(.14,.13,.115)*bevel*(.46+.54*micro.y)*(1.-.68*night);
}
// Layer 11 holds the plaque above timber, four ceiling paintings and brick samples.
void verandaSurface(vec3 q,vec2 uv,vec3 n,float d,float shade,out vec3 color,
 out float contact,out float diffuse,out vec3 sheen){
 vec3 view=normalize(cameraPosition-(q+vec3(yanyuOrigin.x,towerLevel,yanyuOrigin.y)));
 color=texture(templePhotos,vec3(uv.x,1.-uv.y,11.)).rgb;
 if(uv.y>.418){
  color*=1.-.066*wetness;
  contact=.043;
  diffuse=.26+.71*max(0.,dot(n,sun));
  sheen=materialGlint(n,view,.49-.14*wetness,.18,shade);
  return;
 }
 if(uv.x>.875){
  vec2 wall=q.xy;
  float closeUp=1.-smoothstep(9.,32.,d);
  vec3 grit=palaceSample(wall*2.7,vec2(.5));
  vec3 micro=reliefNormal(n,(grit.xy-.5)*.116*closeUp,wall,q);
  float mottle=.65*noise(wall*vec2(4.,7.))+.35*noise(wall*vec2(19.,29.));
  // Splashback rises unevenly from the paving. The deep gallery keeps
  // the upper courses dry even while the floor is wet.
  float foot=1.-smoothstep(.045,.28,q.y+.26*(mottle-.5));
  float damp=foot*(.48+.52*wetness);
  float lip=smoothstep(.88,1.03,q.y);
  float chamfer=1.-smoothstep(.66,.96,n.z);
  color*=vec3(1.06,1.075,1.09)*(1.+.21*(mottle-.5)+.24*closeUp*(grit.b-.5)-.27*damp);
  // Pale lime remains along a few bed joints and the drying front.
  float tooth=noise(wall*vec2(106.,172.));
  float bed=abs(fract((q.y-.017)/.084+.033*(tooth-.5)+.5)-.5);
  float lime=(1.-smoothstep(.036,.11,bed))*smoothstep(.48,.74,mottle+.18*(tooth-.5));
  float drying=1.-smoothstep(.01,.083,abs(foot-.48)+.048*(tooth-.5));
  color=mix(color,vec3(.78,.735,.665),closeUp*(.46*lime+.21*drying)*(1.-.7*wetness));
  color*=1.+.14*(tooth-.5)*closeUp;
  contact=.22*lip+.18*foot+.11*chamfer*closeUp;
  diffuse=.105+.87*max(0.,dot(micro,sun));
  sheen=materialGlint(micro,view,.89-.21*damp,.13+.12*damp,shade);
  return;
 }
 if(uv.x>.5625){
  // The recessed panels sit under the gallery floor. Use the projected
  // opening to shade their edges and the lantern return to warm the paint.
  vec2 cell=fract((vec2(uv.x,1.-uv.y)*vec2(2048.,1536.)-vec2(1152.,896.))/320.);
  vec2 edge=min(cell,1.-cell);
  float lip=1.-smoothstep(.03,.124,min(edge.x,edge.y));
  float detail=1.-smoothstep(5.,21.,d);
  vec2 grain=q.xz*vec2(.81,3.2);
  vec3 fibre=palaceSample(grain,vec2(0.,.5));
  vec3 micro=reliefNormal(n,(fibre.xy-.5)*.027*detail,grain,q);
  float gold=smoothstep(.13,.33,color.r-color.b)*smoothstep(.29,.5,color.g);
  float patina=noise(q.xz*2.4);
  color*=.93+.13*(patina-.5)+.16*(fibre.b-.5)*detail;
  contact=.08+.33*lip*detail;
  diffuse=.08+.49*max(0.,dot(micro,sun));
  float lamp=lampLevel()*(.75+.25*cos(q.x*1.21));
  vec3 bounce=vec3(.98,.87,.72)*.13*(1.-night)*(1.-.52*weather);
  sheen=color*(bounce+vec3(1.,.59,.27)*.33*lamp)*(1.-contact);
  sheen+=materialGlint(micro,view,.74-.26*gold,.13+.26*gold,shade);
  return;
 }
 // A sheltered lacquered bench uses three existing wood strips. The long
 // grain runs along Z, perpendicular to the planks on the open landing.
 if(q.x< -13.7&&q.z>7.5&&q.z<9.46){
  vec2 seat=q.xz+vec2(13.981,-8.48);
  float closeUp=1.-smoothstep(4.,19.,d);
  float rim=smoothstep(.138,.17,abs(seat.x));
  float joint=1.-smoothstep(.001,.009,abs(abs(seat.x)-.0575));
  vec2 grain=uv*vec2(1.62,7.8);
  vec3 fibre=palaceSample(grain,vec2(0.,.5));
  vec3 micro=reliefNormal(n,(fibre.xy-.5)*.044*closeUp,grain,q);
  float rubbed=smoothstep(.31,.78,noise(seat*vec2(15.,3.))+rim*.25);
  float lightness=dot(color,vec3(.23,.64,.13));
  vec3 green=vec3(.22,.425,.368)*(.33+1.34*lightness);
  float wear=rim*smoothstep(.55,.85,.56*rubbed+.44*fibre.b)*smoothstep(.42,.92,n.y);
  color=mix(green,color,.39*wear*closeUp)*(1.+.14*(fibre.b-.5)*closeUp);
  contact=.41*joint*closeUp+.24*smoothstep(.78,.919,abs(seat.y));
  diffuse=.12+.83*max(0.,dot(micro,sun));
  sheen=materialGlint(micro,view,.61-.17*rubbed-.035*wetness,.51,shade);
  sheen+=color*vec3(.84,.95,1.)*(.10+.09*max(0.,n.y))*(1.-night)*(1.-.48*weather);
  return;
 }
 bool deck=uv.y>.052;
 vec2 local=q.xz-vec2(${yanyuCourt.lectern.join(',')});
 float fade=1.-smoothstep(10.,42.,d);
 float damp=wetness*(deck?.82:.58);
 const float pitch=${((yanyuCourt.landingEnd-yanyuCourt.terraceEnd)/yanyuCourt.deckRows).toFixed(5)};
 float board=mod(q.z-${yanyuCourt.terraceEnd},pitch);
 float edge=min(board,pitch-board);
 float seam=deck?1.-smoothstep(.003,.014,edge):0.;
 vec2 grain=deck?q.zx*vec2(2.8,.64):uv*vec2(1.7,18.);
 vec3 fibre=palaceSample(grain,vec2(0.,.5));
 vec3 micro=reliefNormal(n,(fibre.xy-.5)*fade*(deck?.074:.016),grain,q);
 float contactBase=length(max(abs(local)-vec2(.332,.164),vec2(0.)));
 float wear=deck?noise(q.xz*vec2(.89,8.7)):.5;
 contact=deck?.36*(1.-smoothstep(.01,.15,contactBase))+.18*seam*fade+
  .18*(1.-smoothstep(.0,.23,q.z-${yanyuCourt.terraceEnd})):.15*smoothstep(.18,.83,-n.y);
 color*=1.015+.13*(wear-.5)+.17*fade*(fibre.b-.5)-.18*damp;
 diffuse=.065+.92*max(0.,dot(micro,sun));
 sheen=materialGlint(micro,view,(deck?.71:.54)-.26*damp,.38+.27*damp,shade);
 if(deck){
  float film=smoothstep(.24,.75,wear+.24*wetness);
  float glancing=pow(1.-clamp(dot(micro,view),0.,1.),3.);
  float light=.42+.58*shade;
  // Rain catches the raised wood fibres and leaves the recessed joints dark.
  sheen+=vec3(.49,.56,.63)*(.076+.43*glancing)*damp*light*(1.-night)*
          (.42+.58*film)*(1.-seam*fade)*max(0.,n.y);
 }
}

${yanyuPathGLSL}
// The last cell in the second Jinshan atlas row is the column unwrap.
bool yanyuColumn(vec3 m){
 return abs(m.z-49.)<.4&&m.x>.75&&m.y>.5&&m.y<.75;
}
vec3 yanyuPaint(vec3 p,vec3 n,vec3 tint,vec2 grain,bool column,float d,
 out vec3 micro,out float rough,out float strength,out float contact){
 float detail=1.-smoothstep(16.,66.,d);
 float height=p.y-towerLevel;
 float aboveFloor=height>5.48?height-5.48:height;
 vec2 surface=vec2(dot(p.xz-yanyuOrigin,vec2(.89,.74)),height);
 // Pigment fades slowly in the sun. The exposed faces and lower ends
 // of the posts catch more rain than the joinery sheltered by the gallery.
 float exposure=.24+.43*max(0.,-n.x)+.24*max(0.,n.z)+.46*max(0.,n.y);
 float foot=1.-smoothstep(.16,.78,aboveFloor);
 float damp=wetness*min(1.,exposure+.28*foot);
 float age=noise(surface*vec2(4.8,2.1))*.53+noise(surface*vec2(15.,9.))*.30+
           noise(surface*vec2(64.,52.))*.17;
 float chalk=smoothstep(.37,.81,age)*detail;
 float bevel=1.-smoothstep(.77,.99,max(abs(n.y),max(abs(n.x),abs(n.z))));
 float edges=column?0.:bevel*detail;
 float rub=edges*smoothstep(.30,.75,age);
 vec3 fibre=palaceSample(grain,vec2(0.,.5));
 float tooth=(fibre.b-.5)*detail;
 float broken=smoothstep(.60,.79,age+tooth*.15)*detail;
 float weathering=detail*exposure*smoothstep(.42,.79,age+.19*tooth);
 float wear=(.042+.26*foot+.25*edges)*broken+.12*weathering;
 vec3 paint=tint*(1.+tooth*(column?.095:.19)+detail*(age-.5)*.23);
 paint=mix(paint,paint*vec3(1.10,1.23,1.18),chalk*(.46+.44*exposure));
 paint=mix(paint,vec3(.66,.46,.28)+tooth*.21,wear);
 paint*=1.+.15*rub-.095*damp;
 // Preserve the broad reflection of intact lacquer. Exposed wood scatters it.
 float bare=column?smoothstep(.53,.82,tint.g/max(tint.r,.08)):0.;
 paint=mix(paint,vec3(.61,.46,.29)*(.67+.49*tint.g+.28*tooth),bare*.52);
 float dull=clamp(wear+bare+.24*chalk+.19*weathering,0.,1.);
 // Raised, intact lacquer reflects the damp courtyard. Sheltered wood
 // in the recesses keeps its warm colour but takes a broader highlight.
 paint*=1.+(.065*exposure-.023)*detail-.12*foot*damp;
 micro=reliefNormal(n,(fibre.xy-.5)*(.036+.095*dull)*detail,grain,p);
 rough=clamp(.48+.34*dull+.055*age-.088*rub-.105*damp,.34,.89);
 strength=mix(.78,.28,dull);
 contact=.14*smoothstep(.07,.76,-n.y)+.115*foot*(.55+age);
 // Small local shadows from the lock, the three pairs of handles and
 // the projecting apron rails. Only shade the garden entrance woodwork.
 vec2 door=p.xz-yanyuOrigin;
 if(!column&&abs(door.x)<2.72&&door.y>5.27&&door.y<5.414&&height<1.82){
  float lockShade=1.-smoothstep(.021,.085,length(vec2(door.x,height-1.049)));
  float seam=min(abs(door.x),abs(abs(door.x)-1.81333));
  vec2 plate=max(abs(vec2(seam-.0544,height-1.513))-vec2(.019,.177),vec2(0.));
  float pullShade=1.-smoothstep(.001,.032,length(plate));
  float rail=abs(abs(height-.665)-.43);
  float rebate=smoothstep(.021,.073,rail)*(1.-smoothstep(.08,.116,rail));
  contact+=detail*(1.-smoothstep(5.,19.,d))*(.36*lockShade+.33*pullShade+
           .30*rebate*(1.-smoothstep(5.31,5.35,door.y)));
 }
 // The narrow west door is recessed between the solid return and
 // the end of the brick apron. The brass ring hangs clear of the stile.
 float offset=door.x-westLeafX;
 if(!column&&abs(offset)<westLeafHalf&&door.y>5.14&&door.y<5.32&&height<3.57){
  float edge=min(westLeafHalf-abs(offset),min(height-.135,3.547-height));
  vec2 delta=vec2(offset-westLeafHalf+.098,height-1.077);
  float ring=1.-smoothstep(.003,.019,abs(length(delta)-.049));
  float plate=1.-smoothstep(.03,.054,length(delta-vec2(0.,.034)));
  contact+=detail*(.37*(1.-smoothstep(.0,.112,edge))+.28*plate+.18*ring);
  paint*=1.-.10*detail;
 }
 // Under the projecting jamb heads and the upper rail. Keep the
 // contact band on the recessed red boards behind the carved lattice.
 if(!column&&abs(door.x)<2.72&&door.y>5.22&&door.y<5.45&&height>2.77&&height<4.12){
  float jamb=abs(abs(door.x)-.907);
  float rail=abs(abs(height-3.245)-.335);
  float inset=1.-smoothstep(.0,.07,min(jamb,rail));
  contact+=detail*.32*inset*(1.-smoothstep(5.32,5.45,door.y))*(1.-smoothstep(.965,1.04,abs(door.x)));
 }
 if(column&&height<.65){
  float seat=p.x-yanyuOrigin.x< -12.4?.36:.134;
  float joint=(1.-smoothstep(seat,seat+.046,height))*detail;
  contact+=.23*joint;
  paint*=1.-.14*wetness*joint;
 }
 return paint;
}
// Stone beneath the lacquer posts. The close-range mesh describes the
// petal profile. Recesses follow its measured radius, not a repeating decal.
void yanyuColumnStone(vec3 q,vec3 n,float grit,float detail,inout float rough,
 inout float contact,inout vec3 color,inout vec3 emission){
 bool lake=q.x< -12.4;
 float radius=yanyuPostRadius(abs(q));
 float height=q.y-(lake?.128:.022);
 float roll=lake?.36:.134;
 float neck=(1.-smoothstep(.31,.353,radius))*smoothstep(roll-.018,roll,q.y);
 float valley=0.;
 if(lake){
  valley=1.-smoothstep(.001,.015,min(abs(q.y-.218),abs(q.y-.314)));
 }else{
  float rim=.435-.477*q.y;
  float core=smoothstep(.034,.064,q.y)*(1.-smoothstep(.106,.13,q.y));
  valley=(1.-smoothstep(.001,.012,radius-rim))*core;
 }
 float age=noise(q.xz*18.+q.y*4.)*.63+grit*.37;
 float foot=1.-smoothstep(.003,.068,height+.032*(age-.5));
 float damp=wetness*(.22+.42*foot+.19*valley+.15*max(n.y,0.));
 contact=detail*(.37*neck+.23*foot+.155*valley);
 color*=vec3(1.025,1.057,1.086)*(1.+detail*(.27*(age-.5)-.12*foot-.18*damp));
 rough=clamp(rough+.06*valley-.12*damp,.45,.97);
 emission+=color*vec3(1.,.86,.65)*.058*(1.-night)*(1.-.67*weather)*detail;
}
// Cool grey ashlar under a slightly warmer, rain-exposed coping.
// Follow the actual lip around all four corners, including the mitres.
void yanyuFascia(vec3 p,vec3 n,float scanRough,float detail,inout float rough,
 inout float contact,inout vec3 color,inout vec3 emission){
 float y=p.y-towerLevel;
 vec2 face=abs(p.xz-yanyuOrigin)-vec2(13.96,7.32);
 float retreat=-max(face.x,face.y);
 float cap=step(5.47,y);
 float under=smoothstep(5.36,5.467,y)*(1.-cap);
 float joint=smoothstep(.002,.016,retreat)*(1.-cap)*(1.-abs(n.y));
 float drip=(1.-smoothstep(4.998,5.052,y));
 float exposed=cap*(.36+.64*max(n.y,0.));
 float film=wetness*(.18+.74*exposed+.12*joint);
 float value=dot(color,vec3(.24,.65,.11));
 // Reduce the contrast of the coarser paving scan, retaining its veins.
 float mineral=mix(value,.262,.42)*(1.-.047*film);
 color=mix(color,mineral*vec3(1.12,1.035,.96),.84);
 color*=mix(vec3(1.22),vec3(1.24,1.18,1.09),cap);
 contact=max(contact,(.36*under+.27*joint+.14*drip)*detail);
 rough=clamp(scanRough-.21*film+.04*under,.49,.94);
 float sky=(1.-night)*(1.-.47*weather);
 emission+=color*detail*(vec3(.87,.93,1.)*.12*sky+vec3(1.,.62,.38)*.058*lampLevel());
}
// Keep the traffic lane lightly polished. Water and growth favour the
// sheltered mortar joints, especially beside stone shoes and balustrades.
void yanyuPaving(vec3 p,vec3 n,float seam,float detail,inout float rough,
 inout float contact,inout vec3 color,inout vec3 emission){
 vec2 q=p.xz-yanyuOrigin;
 // The approach is uncovered, with a worn centre and soil along the edges.
 float verge=walkEdge(q);
 if(verge<.025&&p.y<towerLevel-.32){
  float rim=smoothstep(-.32,-.21,verge);
  float useTrack=1.-smoothstep(-.91,-.38,verge);
  float stain=noise(q*3.2);
  float growth=seam*mix(.07,.65,rim)*smoothstep(.24,.74,stain)*(1.-snow());
  color*=mix(vec3(1.12,1.09,1.02),vec3(.91,.90,.87),rim);
  color=mix(color,color*vec3(.42,.58,.23),growth);
  color*=1.+detail*(.16*(stain-.5)-wetness*.09);
  rough=clamp(rough-.09*useTrack+.08*rim,.34,.96);
  contact=max(contact,.17*rim+.21*seam);
  float skim=palaceFresnel(n,normalize(cameraPosition-p));
  emission+=vec3(.40,.47,.54)*wetness*skim*(1.-night)*(.29+.58*useTrack);
  return;
 }
 float porch=1.-smoothstep(6.7,8.3,abs(q.y));
 if(q.x< -13.4&&q.y>4.9){
  vec2 margin=abs(q-vec2(-15.18,7.46));
  porch=max(porch,(1.-smoothstep(1.16,1.72,margin.x))*(1.-smoothstep(1.97,2.48,margin.y)));
 }
 float wall=(1.-smoothstep(5.3,5.87,abs(q.y)))*(1.-smoothstep(12.7,13.4,abs(q.x)));
 float base=terracePostContact(p);
 float path=(1.-smoothstep(1.12,2.65,abs(q.x)))*smoothstep(5.2,6.3,q.y);
 float wet=wetness*(1.-.72*porch);
 float stain=noise(q*1.86)*.62+noise(q*9.1)*.38;
 float tuft=smoothstep(.40,.74,stain+.20*(noise(q*77.)-.5)+.24*base);
 float moss=tuft*seam*(1.-snow())*(1.-.89*path);
 float edge=1.-smoothstep(.015,.21,abs(q.y-${yanyuCourt.terraceEnd}));
 if(q.y>${yanyuCourt.landingEnd}){
  float tread=mod(q.y-${yanyuCourt.landingEnd},${yanyuCourt.run.toFixed(2)});
  edge=max(1.-smoothstep(.0,.115,tread),smoothstep(${(yanyuCourt.stairHalf-.22).toFixed(2)},${yanyuCourt.stairHalf},abs(q.x)));
 }
 contact=max(contact,max(base,.24*wall)+.19*edge+.09*seam);
 color*=vec3(1.19,1.17,1.105);
 color*=1.+detail*(.13*(stain-.5)+.053*path-.08*wet*seam);
 color=mix(color,color*vec3(.44,.61,.32),moss*.85);
 rough=clamp(rough-.095*path+.067*moss+.048*porch,.34,.97);
 float grazing=palaceFresnel(n,normalize(cameraPosition-p));
 emission+=vec3(.42,.47,.52)*wet*(.18+.72*path)*grazing*(1.-night)*(.64+.42*stain);
}
`
