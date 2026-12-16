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
  float film=mix(.74,1.12,timber.b)*(.94+.17*wear);
  micro=reliefNormal(n,(timber.xy-.5)*(.20+.05*wear)*detail,grain,p);
  rough=mix(post?.53:.64,post?.76:.88,wear)-.11*wetness;
  strength=post?.86:.52;
  contact=post?0.:smoothstep(.07,.78,-n.y)*.17;
  return mix(tint,tint*mix(vec3(1.04,1.12,1.14),vec3(1.12,1.01,.93),wear),.34*detail)*mix(.98,film,detail);
 }
 bool coping=abs(kind-45.)<.5;
 vec2 rep=face/(coping?vec2(.51,.58):vec2(.79,.58));
 vec3 grit=palaceSample(rep,vec2(.5));
 float age=noise(face*vec2(.82,1.61))*.74+.26*grit.b;
 float mottling=smoothstep(.21,.83,age);
 rough=(coping?.78:flag?.85:.93)-.13*wetness-.055*mottling;
 strength=coping?.41:flag?.26:.23;
 vec3 color=tint*mix(.98,.72+.34*grit.b+.21*mottling,detail);
 vec2 slope=(grit.xy-.5)*.23*detail;
 micro=reliefNormal(n,slope,rep,p);
 if(flag){
  float curb=smoothstep(1.68,2.39,abs(uv.x));
  float end=smoothstep(.32,.50,abs(uv.y-.5));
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
 }
 if(coping)contact=.16*smoothstep(.13,.82,-n.y);
 return color;
}
`;
