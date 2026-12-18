// Exterior finishes reuse the palace height atlas and the filtered highlights.
export const gardenMaterials=`
vec3 gardenFinish(vec3 p,vec3 n,vec3 tint,vec2 uv,float kind,float distanceToEye,
 out vec3 micro,out float rough,out float contact,out float strength){
 float detail=1.-smoothstep(29.,147.,distanceToEye);
 bool painted=kind<43.5,post=kind<42.5,flag=abs(kind-46.)<.4,bank=kind>46.5;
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
   float paintWear=smoothstep(.43,.79,noise(face*vec2(.72,.17)+1.3));
   float rubbed=smoothstep(.43,.83,noise(face*vec2(1.6,.25)+3.8));
   float red=step(tint.g*1.15,tint.r);
   vec3 aged=mix(vec3(1.04,1.09,1.04),vec3(1.11,.98,.88),red);
   color=mix(color,color*aged,jinshan*paintWear*.33*detail);
   color*=1.+jinshan*detail*(.035+.035*rubbed-.025*paintWear);
   rough+=jinshan*detail*(.045*paintWear-.055*rubbed);
   strength*=1.-jinshan*.13*paintWear;
  }
  return color;
 }
 bool coping=abs(kind-45.)<.5;
 vec2 rep=face/(coping?vec2(.51,.58):vec2(.79,.58));
 vec3 grit=palaceSample(rep,vec2(.5));
 float age=noise(face*vec2(.82,1.61))*.74+.26*grit.b;
 float mottling=smoothstep(.21,.83,age);
 rough=(coping?.78:flag?.85:.93)-.13*wetness-.055*mottling;
 strength=coping?.41:flag?.26:.23;
 vec3 color=tint*mix(.98,.72+.34*grit.b+.21*mottling,detail);
 // Deposits collect along vertical runoff paths and joints; the exposed
 // stone keeps its own colour, with no uniform grime layer over the model.
 float runnel=smoothstep(.49,.79,noise(face*vec2(2.7,.12))+.12*noise(face*.41));
 float deposit=runnel*smoothstep(.41,.76,age)*detail*(1.-snow())*(1.-max(0.,n.y));
 if(!bank){
  color=mix(color,color*vec3(.87,.89,.86),deposit*.49);
  rough+=deposit*.035;
 }
 vec2 slope=(grit.xy-.5)*.23*detail;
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
  rough-=.047*top;
  micro=normalize(mix(micro,n,top*.18));
  contact=.16*smoothstep(.13,.82,-n.y);
 }
 return color;
}
`;
