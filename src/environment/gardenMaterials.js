import {jinshanTiers} from '../buildings/jinshanTower.js'
const postNormals=jinshanTiers.map((s,i)=>`if(h>=${s.base+.10}&&h<=${s.base+s.storey+.04}){
 vec2 halfSize=vec2(${s.width/2},${s.depth/2}),stepSize=halfSize*(2./3.);
 vec2 nearest=clamp(floor((q+halfSize)/stepSize+.5)*stepSize-halfSize,-halfSize,halfSize);
 vec2 side=sign(q)*halfSize;
 vec2 center=abs(abs(q.y)-halfSize.y)<abs(abs(q.x)-halfSize.x)?vec2(nearest.x,side.y):vec2(side.x,nearest.y);
 vec2 radial=q-center;
 vec3 rounded=normalize(vec3(radial.x,length(radial)*${((i?.205:.255)-(i?.177:.219))/(s.storey-.20)},radial.y));
 return dot(rounded,n)<0.?-rounded:rounded;
}`).join('\n')
// Exterior finishes reuse the palace height atlas and filtered highlights.
export const gardenMaterials=`
uniform float jinshanLevel;
vec3 jinshanPostNormal(vec3 p,vec3 n){
 if(abs(n.y)>.5)return n;
 vec2 q=p.xz-vec2(53.,-856.);float h=p.y-jinshanLevel;
 ${postNormals}
 return n;
}
vec3 jinshanStoneFinish(vec3 p,vec3 n,vec3 base,float footprint,float distanceToEye,
 out vec3 micro,out float rough,out float contact){
 // Separate pigment at metre scale from shallow grains. The garden stones
 // have no repeated sediment courses; distant Danxia keeps sandstone().
 vec2 face=vec2(dot(p,vec3(.79,.11,.62)),dot(p,vec3(-.13,.97,.17)));
 float cloud=rockNoise(face*vec2(.19,.24),footprint*.24);
 float stain=rockNoise(face*vec2(.51,.16)+cloud*.43,footprint*.51);
 float fleck=rockNoise(face*vec2(1.71,2.13)+vec2(cloud*.31,stain*.28),footprint*2.13);
 float detail=1.-smoothstep(31.,126.,distanceToEye);
 vec2 grainUV=face/vec2(.27,.34)+vec2(cloud*.27,stain*.19);
 vec3 grit=palaceSample(grainUV,vec2(.5));
 float mineral=smoothstep(.27,.76,cloud);
 vec3 color=base*mix(vec3(.83,.855,.86),vec3(1.075,1.045,.985),mineral);
 color*=.94+.11*stain+.07*(fleck-.5)*rockFilter(footprint*2.13);
 color*=mix(1.,.951+.098*grit.b,detail);
 float oxidation=smoothstep(.61,.80,fleck+.13*cloud)*(1.-snow());
 color=mix(color,color*vec3(1.08,.97,.84),oxidation*.23);
 float trace=rockNoise(face*vec2(.63,.87)+vec2(cloud*.81,stain*.36),footprint*.87);
 float crack=(1.-smoothstep(.009,.035+min(.035,footprint*.16),abs(trace-.49)))*
  smoothstep(.54,.77,stain)*(1.-smoothstep(.08,.40,footprint));
 color*=1.-.085*crack;
 float up=max(0.,n.y),under=smoothstep(.05,.66,-n.y);
 float dust=smoothstep(.26,.81,up)*smoothstep(.43,.76,cloud)*(1.-snow());
 color=mix(color,base*vec3(.99,.95,.87),dust*.19);
 float tide=p.y-(3.12-.00265*p.z)+(stain-.5)*.16;
 float foot=1.-smoothstep(.15,1.65,p.y-jinshanLevel+8.);
 float damp=max(1.-smoothstep(-.07,.48,tide),wetness*(.42+.34*stain+.24*up));
 color*=1.-damp*vec3(.19,.16,.17);
 float sheltered=(1.-smoothstep(.16,.70,dot(n,sun)))*smoothstep(.44,.76,stain);
 float moss=max(foot*.16,1.-smoothstep(.10,.47,abs(tide-.13)))*sheltered*(1.-snow());
 color=mix(color,vec3(.32,.34,.24),moss*.25);
 micro=reliefNormal(n,(grit.xy-.5)*.095*detail,grainUV,p);
 rough=clamp(.87+.055*stain-.21*damp+.025*dust,.61,.96);
 contact=(.085*under+.035*foot*stain)*(1.-snow()*.45);
 return color;
}
// Unique arc-length coordinates supplied by the authored western sector.
// Non-periodic scars cross the actual sloping shoulders; derivative filtering
// removes fine relief before it becomes a distant screen-space pattern.
vec3 westRockFinish(vec3 p,vec3 n,vec2 uv,vec3 color,float footprint,float d,
 inout vec3 micro,inout float rough,inout float contact){
 float across=uv.x-38.,h=uv.y;
 float visible=1.-smoothstep(.07,.35,max(fwidth(uv.x),fwidth(uv.y)));
 float strata=rockNoise(vec2(across*.43,h*.21+across*.12),footprint*.43);
 // Restrict shallow spalls to three shoulder pockets. No trace spans the
 // whole sector: the dominant seams remain actual geometry.
 float pocketA=1.-smoothstep(.45,1.35,length((vec2(across,h)-vec2(4.9,5.65))*vec2(.65,1.8)));
 float pocketB=1.-smoothstep(.35,1.12,length((vec2(across,h)-vec2(9.0,5.30))*vec2(.9,1.5)));
 float pocketC=1.-smoothstep(.30,.95,length((vec2(across,h)-vec2(-3.0,4.8))*vec2(.9,1.8)));
 float spallMask=max(pocketA,max(pocketB,pocketC));
 float broken=smoothstep(.39,.69,strata);
 float scar=spallMask*broken*visible;
 float seamNormal=scar;
 float grit=rockNoise(vec2(across*3.8,h*4.2),footprint*4.2)-.5;
 color*=1.+.060*(strata-.5)-.045*scar+.025*grit*visible;
 vec2 domain=vec2(across*.69,h*.48+across*.09);
 vec3 relief=palaceSample(domain,vec2(.5));
 micro=reliefNormal(micro,(relief.xy-.5)*(.08+.020*seamNormal)*visible,domain,p);
 // Only soften almost radial, near-vertical weathered faces. Caps,
 // overhangs and fracture sides retain their geometric hard normal.
 vec3 radial=normalize(vec3(p.x-53.,0.,p.z+856.));
 float wornFace=(1.-smoothstep(.12,.30,abs(n.y)))*smoothstep(.96,.995,dot(n,radial));
 micro=normalize(mix(micro,radial,.12*wornFace));
 rough=clamp(rough+.028*(strata-.5)+.018*scar,.61,.96);
 contact=max(contact,.045*scar*(1.-snow()));
 return color;
}
vec3 gardenFinish(vec3 p,vec3 n,vec3 tint,vec2 uv,float kind,float distanceToEye,
 out vec3 micro,out float rough,out float contact,out float strength){
 float detail=1.-smoothstep(29.,147.,distanceToEye);
 bool rounded=abs(kind-51.)<.4;
 bool painted=kind<43.5||rounded,post=kind<42.5||rounded,flag=abs(kind-46.)<.4,bank=kind>46.5;
 vec2 face=abs(n.y)>.69?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
 contact=0.;micro=n;
 if(painted){
  vec2 grain=post?face/vec2(.24,1.35):
   vec2(abs(n.y)>.69?p.z:p.y,abs(n.x)>.74?p.z:p.x)/vec2(.31,1.64);
  vec3 timber=palaceSample(grain,vec2(0.,.5));
  float wear=smoothstep(.47,.79,noise(grain*.39+2.4));
  float skimming=1.-smoothstep(.03,.48,max(fwidth(grain.x),fwidth(grain.y)));
  float fibre=(timber.b-.5)*skimming;
  float film=mix(.81,1.10,timber.b)*(.95+.14*wear);
  micro=reliefNormal(n,(timber.xy-.5)*(.20+.05*wear)*detail,grain,p);
  rough=mix(post?.54:.66,post?.73:.87,wear)-.10*wetness+.15*fibre;
  strength=post?.86:.52;
  contact=post?0.:smoothstep(.07,.78,-n.y)*.21;
  vec3 color=mix(tint,tint*mix(vec3(1.04,1.12,1.14),vec3(1.12,1.01,.93),wear),.34*detail)*mix(.98,film,detail);
  float jinshan=(1.-smoothstep(8.4,10.4,abs(p.x-53.)))*(1.-smoothstep(7.8,9.9,abs(p.z+856.)));
  if(jinshan>.001){
   // Broad lacquer variation remains quieter than the wood grain. Brackets
   // and green rails weather to a cooler, matte paint rather than bare red.
   float h=p.y-jinshanLevel;
   float floorLevel=h>10.49?10.49:h>5.52?5.52:0.;
   float roofLevel=h>10.49?14.26:h>5.52?9.60:4.68;
   float exposure=(.38+.43*max(0.,n.z)+.19*max(0.,n.y))*(.39+.61*smoothstep(.18,1.35,roofLevel-h));
   float paintWear=smoothstep(.43,.79,noise(face*vec2(.72,.17)+1.3))*exposure;
   float rubbed=smoothstep(.43,.83,noise(face*vec2(1.6,.25)+3.8))*(.28+.72*(1.-smoothstep(.7,2.1,h-floorLevel)));
   float red=step(tint.g*1.15,tint.r);
   vec3 aged=mix(vec3(1.04,1.09,1.04),vec3(1.11,.98,.88),red);
   float filmTone=.955+.082*noise(face*vec2(.31,.19)+2.7);
   vec3 lacquer=tint*filmTone;
   lacquer=mix(lacquer,lacquer*aged,paintWear*.23);
   float abrasion=paintWear*smoothstep(.64,.84,timber.b)*.14;
   lacquer=mix(lacquer,mix(tint*vec3(.87,.92,.88),vec3(.40,.276,.191),red),abrasion);
   color=mix(color,lacquer,jinshan*detail*.88);
   float polished=rubbed*(1.-smoothstep(.8,1.9,h-floorLevel));
   float coatRough=mix(.68,.47,red)+.15*paintWear-.065*polished;
   rough=mix(rough,coatRough-.055*wetness*exposure,jinshan*detail);
   strength=mix(strength,mix(.43,.67,red)*(1.-.22*paintWear),jinshan*detail);
   vec3 coated=reliefNormal(n,(timber.xy-.5)*(.035+.067*paintWear)*detail,grain,p);
   micro=normalize(mix(micro,coated,jinshan));
   float foot=post?1.-smoothstep(.09,.43,h-floorLevel):0.;
   color*=1.-jinshan*detail*foot*(.055+.035*wetness);
   float luminance=dot(color,vec3(.24,.65,.11));
   color=mix(color,vec3(luminance),jinshan*red*lowSun*.055);
   contact*=1.-jinshan*.17;
  }
  return color;
 }
 bool coping=abs(kind-45.)<.5;
 vec2 rep=face/(coping?vec2(.34,.41):vec2(.79,.58));
 vec3 grit=palaceSample(rep,vec2(.5));
 float age=noise(face*vec2(.82,1.61))*.74+.26*grit.b;
 float mottling=smoothstep(.21,.83,age);
 rough=(coping?.78:flag?.85:.93)-.13*wetness-.055*mottling;
 strength=coping?.41:flag?.26:.23;
 vec3 color=tint*mix(.98,(coping?.85:.72)+(coping?.20:.34)*grit.b+(coping?.11:.21)*mottling,detail);
 // Deposits collect along vertical runoff paths and joints; the exposed
 // stone keeps its own colour, with no uniform grime layer over the model.
 float runnel=smoothstep(.49,.79,noise(face*vec2(2.7,.12))+.12*noise(face*.41));
 float deposit=runnel*smoothstep(.41,.76,age)*detail*(1.-snow())*(1.-max(0.,n.y));
 if(!bank){
  color=mix(color,color*vec3(.87,.89,.86),deposit*.49);
  rough+=deposit*.035;
 }
 vec2 slope=(grit.xy-.5)*(coping?.13:.23)*detail;
 micro=reliefNormal(n,slope,rep,p);
 if(flag){
  float curb=smoothstep(1.68,2.39,abs(uv.x));
  float end=smoothstep(.32,.50,abs(uv.y-.5));
  float walked=(1.-smoothstep(.30,1.80,abs(uv.x)))*smoothstep(.32,.77,age)*max(0.,n.y);
  rough-=.075*walked;
  color*=1.+.035*walked-.065*wetness*curb-.040*curb*mottling*detail;
  micro=normalize(mix(micro,n,walked*.21));
  contact=.27*curb+.075*end*(1.-smoothstep(22.,69.,distanceToEye));
 }else if(bank||!coping){
  vec2 block=face/(bank?vec2(1.05,.34):vec2(1.42,.51));
  block.x+=.49*mod(floor(block.y),2.);
  vec2 cell=fract(block)-.5;
  float edge=max(abs(cell.x),abs(cell.y));
  float pixel=max(fwidth(block.x),fwidth(block.y));
  float visible=1.-smoothstep(.15,.63,pixel);
  float mortar=smoothstep(.452-min(.05,pixel*.44),.499,edge)*visible;
  float bevel=smoothstep(.32,.45,edge)*(1.-mortar)*visible;
  float coarse=abs(n.y)<.72?1.:.22;
  contact=coarse*(.27*mortar+.09*bevel);
  color*=1.+.085*(hash(floor(block))-.5)*visible*coarse;
  micro=reliefNormal(micro,sign(cell)*.10*bevel*detail*coarse,block,p);
 }
 if(bank){
  float tide=p.y-(3.12-p.z*.00265)+(age-.5)*.25;
  float damp=1.-smoothstep(-.11,.51,tide);
  float algae=smoothstep(.42,.75,age)*(1.-smoothstep(.03,.32,abs(tide-.10)));
  color=mix(color,color*vec3(.62,.70,.61),.81*damp);
  color=mix(color,vec3(.30,.33,.218),algae*(1.-snow())*.36);
  rough-=damp*.22;
  contact=max(contact,.18*(1.-smoothstep(.05,.37,abs(tide))));
  float jinshan=(1.-smoothstep(45.,64.,abs(p.x-53.)))*(1.-smoothstep(47.,68.,abs(p.z+856.)));
  float waterEdge=(1.-smoothstep(.035,.17,abs(tide+.025)))*jinshan;
  contact=max(contact,waterEdge*.13);
  color*=1.-waterEdge*.075;
 }
 if(coping){
  float top=smoothstep(.60,.94,n.y);
  float footfall=top*(1.-smoothstep(.48,1.70,abs(p.x-53.)))*smoothstep(-844.,-842.,p.z)*
   (1.-smoothstep(-830.,-828.,p.z));
  rough-=.047*top+.065*footfall;
  micro=normalize(mix(micro,n,top*.18+footfall*.16));
  contact=.16*smoothstep(.13,.82,-n.y);
 }
 return color;
}
`;
