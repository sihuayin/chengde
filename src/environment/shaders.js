export const common=`
uniform float gust,clockT,dusk,night,mirror,weather,wetness,season,pcf,bias,dawn;
float spring(){return max(0.,1.-season);}
float autumn(){return max(0.,1.-abs(2.-season));}
float snow(){return max(0.,season-2.);}
uniform sampler2D noiseTex,depthTex,land;
uniform vec4 headlights;
uniform vec2 headDir;
vec3 beam48(vec3 P){
 if(headlights.w<.001)return vec3(0.);
 vec3 rel=P-headlights.xyz;
 float t=dot(rel.xz,headDir);
 float w=abs(dot(rel.xz,vec2(-headDir.y,headDir.x)));
 float cone=1.-smoothstep(.34+.076*t,.57+.181*t,abs(w-.76));
 float beam=smoothstep(1.6,3.54,t)*(1.-smoothstep(18.,47.,t))*cone;
 return vec3(.72,.65,.48)*beam*headlights.w*(1.-smoothstep(1.2,3.8,abs(rel.y)));
}
uniform float quality,past;
uniform mat4 shadowMatrix;
uniform vec3 sun;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){return texture2D(noiseTex,p/256.).r;}
vec3 air(){
 vec3 warm=mix(vec3(.993,.721,.496),vec3(.967,.819,.714),dawn);
 vec3 band=mix(vec3(.87,.901,.93),warm,dusk);
 float blue=4.*night*(1.-night);
 return mix(mix(band,vec3(.168,.228,.348),night),vec3(.338,.437,.67),blue*.56);
}
vec3 haze(vec3 co,vec3 p){
 float dist=length(p-cameraPosition);
 float lo=exp(-max(p.y,0.)*.0067);
 float layer=mix(.77,1.21,lo)*(1.-.46*smoothstep(850.,2500.,cameraPosition.y));
 float rim=pow(max(0.,dot(normalize(p-cameraPosition),sun)),6.);
 float inversion=smoothstep(0.,1.,dawn*.86+weather*.7+.09*dusk);
 
 float fog=1.-exp(-pow(dist*layer*(.000129+.00029*weather),1.17));
 if(dist>110.&&p.y<340.){
  vec3 q=(p+cameraPosition)*.5;
  float strat=noise(q.xz*.006+vec2(clockT*.01,0.))*.72+noise(p.xz*.021)*.28;
  float valley=exp(-max(q.y,0.)*.0105)*smoothstep(.32,.82,strat);
  fog+=valley*(weather*.34+.12*dusk+.24*dawn+.052)*smoothstep(130.,1400.,dist)*(1.-fog);
 }
 co=mix(co,co*vec3(.73,.83,.92),weather*.68);
 vec3 mist=mix(mix(vec3(.52,.671,.76),vec3(.76,.542,.522),dusk),vec3(.118,.168,.283),night);
 vec3 horizon=mix(air(),vec3(.57,.633,.68)*(1.-.75*night),weather*.74);
 if(inversion>.02&&dist>420.&&quality>.5){
  float vapor=0.;
  for(int j=0;j<3;j++){
   vec3 v=mix(cameraPosition,p,(float(j)+.5)*.33333);
   vec2 e=v.xz*.0021+vec2(.013,-.006)*clockT;
   float channel=exp(-abs(v.x+117.+85.*sin(v.z*.002))*.0026);
   float top=44.+89.*noise(e)+29.*noise(3.25*e)+channel*35.;
   vapor+=exp(-abs(v.y-top)*.021)*smoothstep(.17,.78,noise(e*1.93));
  }
  float sea=smoothstep(.44,.63,weather)*(1.-smoothstep(.67,.84,weather));
  float blanket=1.-smoothstep(45.,183.,p.y+55.*noise(p.xz*.007+clockT*.01));
  fog+=(1.-fog)*(.67*sea+.35*dawn)*blanket*smoothstep(120.,930.,dist);
  float loft=sea*smoothstep(105.,295.,cameraPosition.y);
  float bank=smoothstep(.3,.76,noise(p.xz*.0041+clockT*.006));
  fog+=(1.-fog)*clamp((inversion*.26+.17*loft)*vapor*smoothstep(400.,3100.,dist),0.,.88);
  mist=mix(mist,vec3(.89,.902,.923)*(1.-.76*night),loft*(.21+.44*bank));
  horizon+=vec3(.24,.135,.058)*rim*(1.-night)*smoothstep(.12,.34,weather)*(1.-sea);
 }
 if(dawn>.1&&dist>190.&&quality>.5){
  vec3 r=normalize(p-cameraPosition);
  vec2 delta=r.xz-sun.xz;
  float opening=smoothstep(.38,.71,noise(vec2(dot(delta,vec2(-sun.z,sun.x))*24.,r.y*.63)+clockT*.012));
  mist+=vec3(.51,.287,.098)*dawn*rim*opening;
  fog+=.17*(1.-fog)*dawn*smoothstep(190.,1500.,dist)*exp(-abs(p.y-124.)*.013);
 }
 horizon+=dawn*vec3(.21,.082,.026)*pow(rim,.55);
 horizon+=vec3(.22,.14,.05)*rim*(1.-night);
 return mix(co,mix(mist,horizon,smoothstep(2600.,15200.,dist)),min(fog,1.));
}
float shadow(vec3 p){
 // Project the same drifting cloud field that is used in the sky.
 vec2 wind=(p.xz+sun.xz*max(90.,970.-p.y)/max(.18,sun.y))*.0027+vec2(.014,-.004)*clockT;
 float shade=1.-(.24+.26*weather)*smoothstep(.44,.77,noise(wind)*.64+noise(wind*2.31)*.36);
 vec3 a=(shadowMatrix*vec4(p,1.)).xyz*.5+.5;
 vec2 edge=abs(a.xy-.5);
 if(max(edge.x,edge.y)>.499)return shade;
 float result=0.;
 for(int i=0;i<4;i++){
  vec2 off=vec2(float(i/2),mod(float(i),2.))-.5;
  result+=step(a.z-bias,texture2D(depthTex,a.xy+off*pcf*1.37).x);
 }
 return shade*mix(result*.25,1.,smoothstep(.46,.5,max(edge.x,edge.y)));
}
vec3 lighting(vec3 c,float n,float sh){
 vec3 amb=mix(vec3(.49,.558,.678),vec3(.485,.433,.518),dusk);
 vec3 direct=mix(vec3(.898,.806,.668),vec3(1.02,.491,.246),dusk);
 return c*mix(amb+direct*n*sh,vec3(.166,.239,.382)+vec3(.122,.13,.175)*n*sh,night);
}
`;
export const skyV=`
varying vec3 ray;
void main(){
 ray=position;
 gl_Position=(projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.)).xyww;
}`;
export const skyF=common+`
varying vec3 ray;
void main(){
 vec3 dir=normalize(ray);
 float h=max(0.,dir.y),e=1.-exp(-h*3.65);
 vec3 upper=mix(mix(vec3(.09,.368,.678),vec3(.241,.345,.577),dusk),vec3(.012,.032,.099),night);
 vec3 c=mix(air(),upper,e);
 vec3 src=sun;
 float glint=clamp(dot(dir,src),.0,1.);
 vec2 sky=(cameraPosition.xz+dir.xz*max(90.,970.-cameraPosition.y)/(h+.026))*.0027+vec2(.014,-.004)*clockT;
 float b=noise(sky)*.5+noise(sky*2.3)*.25+noise(sky*5.)*.14+noise(sky*12.)*.08+noise(sky*28.)*.03;
 float highCloud=noise(sky*.72+clockT*.008)*.57+noise(sky*1.5)*.29+noise(sky*4.8)*.14;
 // Integrate extinction through several wind-sheared cloud layers.
 float optical=0.,rim=0.;
 for(int i=0;i<5;i++){
  float t=float(i)/4.;
  vec2 q=sky*(1.-t*.12)+vec2(t*.11,t*.24);
  float f=noise(q)*.52+noise(q*2.32)*.31+noise(q*5.86)*.17;
  float density=smoothstep(.49,.77,f+.21*(b-.47)+.19*(highCloud-.46)-.09*abs(t*2.-1.));
  density*=.87+.24*noise(q*.4+vec2(.004,-.001)*clockT);
  rim+=density*max(0.,f-noise(q+src.xz*.09));
  optical+=density*.71;
 }
 // Fine cirrus moves across the cumulus layer in a second wind field.
 vec2 jet=sky*vec2(.38,1.76)+vec2(.019,-.007)*clockT;
 float veil=smoothstep(.49,.79,.52*noise(jet)+.27*noise(jet*2.36+highCloud)+.21*noise(jet*5.1));
 c=mix(c,mix(vec3(.87,.911,.98),vec3(1.,.61,.36),dusk),.32*veil*(1.-night)*smoothstep(.028,.27,h));
 float shadowMass=0.;
 if(quality>0.5&&h>.025&&optical>.025){
  for(int j=1;j<=4;j++){
   vec2 ahead=sky+float(j)*(.065+weather*.045)*sun.xz;
   shadowMass+=.25*smoothstep(.44,.71,noise(ahead)*.67+noise(ahead*2.79)*.33);
  }
 }
 float alpha=(1.-exp(-optical))*smoothstep(.012,.17,h);
 c+=vec3(.091,.071,.049)*rim*(1.-night);
 c=mix(c,vec3(.87,.55,.507),dawn*dusk*(1.-night)*.38*(1.-e));
 float occl=smoothstep(.41,.75,noise((sky+vec2(.15,-.18))*2.3));
 alpha*=.92+.1*occl;
 float silver=pow(max(glint,0.),12.)*smoothstep(.03,.32,alpha)*(1.-smoothstep(.28,.84,alpha));
 c+=vec3(.65,.54,.38)*silver*(1.-night)*(1.-weather*.7);
 c*=1.-.13*shadowMass*alpha;
 c+=vec3(.12,.092,.065)*pow(glint,5.)*(1.-night);
 c=mix(c,mix(mix(vec3(1.,.994,.96),vec3(1.,.667,.485),dusk),vec3(.202,.227,.346),night),alpha*.88);
 c*=1.-alpha*shadowMass*(.157+weather*.128);
 c+=vec3(1.,.906,.78)*alpha*pow(glint,11.)*(1.-shadowMass)*.28*(1.-night);
 c+=vec3(1.,.76,.43)*(.26*pow(glint,9.)+.425*pow(glint,175.)+smoothstep(.99976,.99985,glint))*(1.-night);
 vec2 s=dir.xz*236./(h+.36);
 c+=night*step(.9955,hash(floor(s)))*(1.-smoothstep(.015,.22,length(fract(s)-.5)))*smoothstep(.02,.35,h)*.75;
 c+=vec3(.95,.566,.26)*dawn*(.28*pow(glint,29.)+.46*pow(glint,485.))*(1.-alpha*.72);
 gl_FragColor=vec4(mix(c,vec3(.57,.633,.68)*(1.-.75*night),weather*.74),1.);
}`;
export const vertex=`
attribute vec4 paint;
attribute vec2 features;
varying vec3 P,C,M,N;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;C=paint.rgb;M=vec3(features,floor(paint.a*255.+.5));N=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
export const solidF=common+`
uniform sampler2D surface73,normal73,wetTex;
uniform vec4 convoy[4];
uniform mat4 reflM;
vec3 coat(vec3 N,vec3 L,vec3 V,float rough){
 vec3 H=normalize(L+V);
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),.001),nh=max(dot(N,H),0.);
 float a=pow(rough,4.),k=(rough+1.)*(rough+1.)*.125;
 float D=a/(3.14159*pow(nh*nh*(a-1.)+1.,2.)+.001);
 float G=nl*nv/(mix(nl,1.,k)*mix(nv,1.,k));
 float F=.039+.961*pow(1.-max(dot(V,H),0.),5.);
 return vec3(min(.38,D*G*F/(4.*nv+.001)));
}
varying vec3 P,C,M,N;
void main(){
 if(mirror>.5&&P.y<3.06-P.z*.00265)discard;
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 float diffuse=max(0.,dot(n,sun)),sh=shadow(P+n*.48);
 float d=distance(cameraPosition,P);
 // Beyond the projected detail range use diffuse colour and aerial perspective.
 if(quality<1.5&&((mirror>.5&&d>180.)||d>2550.)&&night<.03&&dusk<.55){
  vec3 base=C;
  if(M.z>.5&&M.z<2.5)base=mix(C,vec3(.41,.49,.52),.37);
  base=mix(base,vec3(.902,.924,.94),snow()*.82*smoothstep(.28,.88,n.y));
  gl_FragColor=vec4(haze(lighting(base,diffuse,sh),P),1.);
  return;
 }
 vec3 albedo=C;
 vec3 emission=vec3(0.);
 if(M.z>.5&&M.z<2.5){
  vec2 st=M.xy;
  vec2 uv=fract(st);
  bool office=M.z>1.5;
  float district=hash(floor(C.rg*513.));
  float r=hash(floor(st)+floor(C.rg*513.));
  float bay=hash(vec2(floor(st.x*.33),district));
  if(!office){
   albedo*=mix(vec3(.85,.82,.78),vec3(1.04,1.01,.99),bay);
   if(district<.32)albedo=mix(albedo,vec3(.54,.32,.21),.26*(1.-step(.19,uv.y)));
  }
  float fade=1.-smoothstep(.35,1.32,max(fwidth(st.x),fwidth(st.y)));
  float pane=step(office?.057:.144,uv.x)*step(uv.x,office?.962:.826)*step(office?.13:.19,uv.y)*step(uv.y,office?.953:.827);
  if(!office)pane*=1.-step(.87,bay)*step(uv.y,.41);
  pane*=1.-.38*step(abs(uv.x-.49),.03);
  vec3 glass=mix(vec3(.194,.265,.286),vec3(.534,.655,.723),r*.83+max(0.,n.z)*.16);
  vec3 refl=reflect(normalize(P-cameraPosition),n);
  float fres=pow(1.-max(0.,dot(n,normalize(cameraPosition-P))),3.);
  vec3 skyTint=mix(vec3(.163,.244,.289),vec3(.64,.769,.844),smoothstep(-.28,.52,refl.y));
  glass=mix(glass,skyTint,.48+.26*fres);
  // Project blinds, a recessed frame and curtain folds behind individual panes.
  if(d<155.){
   vec2 local=uv+vec2(dot(refl,n.zxy)*.053,-refl.y*.093);
   float shade=step(.53+hash(floor(st)+17.)*.46,local.y);
   float slat=.78+.22*step(.32,fract(local.y*26.));
   float curtain=1.-smoothstep(.035,.074,abs(local.x-.238-r*.055));
   vec3 room=mix(vec3(.13,.188,.204),vec3(.51,.48,.408)*slat,shade);
   if(!office)room=mix(room,vec3(.78,.704,.596)*(.83+.17*sin(local.x*137.)),curtain*.64);
   glass=mix(glass,room,(1.-smoothstep(76.,155.,d))*(.44-.21*fres));
  }
  glass*=.87+.125*step(.28,uv.y);
  if(!office)glass*=.77;
  float rim=step(.76,uv.y)*step(uv.y,.83)*step(.1,uv.x)*step(uv.x,.86);
  if(!office)albedo*=1.-.25*rim;
  if(!office)albedo*=.883+.117*step(.086,uv.y);
  if(!office&&mod(floor(st.x),6.)<1.)albedo*=vec3(.72,.697,.678);
  albedo*=.94+.06*step(.078,uv.y);
  if(!office&&mod(floor(st.x),4.)<1.)albedo*=.88;
  // Brick bond, alternating spandrels, rain streaks below sills and inset blinds
  float axis=abs(n.x)>.55?P.z:P.x;
  vec2 brick=vec2(axis*2.77,P.y*6.5);
  brick.x+=.5*mod(floor(brick.y),2.);
  vec2 bond=abs(fract(brick)-.5);
  float mortar=smoothstep(.39,.49,max(bond.x,bond.y));
  float wear=noise(vec2(axis*.85,P.y*.092));
  float grime=.5+.5*noise(vec2(axis*7.,P.y*.26));
  float contrast=1.-smoothstep(.12,.92,fwidth(P.y)*6.5);
  if(!office&&C.r-C.b>.105){
   albedo=mix(albedo,albedo*vec3(.99,.848,.776),.78);
   albedo*=.97+.15*contrast*(mortar-.18)+.13*(wear-.5);
  }else if(!office){
   float trim=smoothstep(.44,.49,abs(uv.y-.5));
   albedo*=1.-.13*trim;
   albedo*=1.-.18*step(.71,uv.y)*grime;
  }
  albedo*=.96+.09*wear;
  float lamella=.5+.5*cos(uv.y*68.);
  float blind=step(.69,r)*step(1.-r*.44,uv.y);
  glass=mix(glass,vec3(.53,.55,.532)+.087*lamella,blind*.79);
  float bars=step(abs(fract(uv.x*5.)-.5),.063);
  if(!office)glass*=1.-.46*step(st.y,2.)*bars*fade;
  glass+=vec3(.075,.112,.127)*noise(refl.xy*5.+refl.z*8.)*(office?1.32:.55);
  glass*=.71+.29*smoothstep(.135,.265,uv.y);
  if(quality>.5&&d<156.){
   float streak=noise(P.xz*.079+vec2(P.y*.117,.0));
   float skyPatch=smoothstep(.5,.68,noise(refl.xz*3.+refl.y*4.+.12*streak));
   glass=mix(glass,air(),skyPatch*(.105+.19*fres)*(1.-night));
   glass+=coat(n,sun,normalize(cameraPosition-P),.22+.16*streak)*.42*sh*(1.-night);
  }
  if(d<245.){
   float close=1.-smoothstep(115.,245.,d);
   float aged=step(.165,C.r-C.b)*(office?0.:1.);
   float salt=smoothstep(.57,.84,noise(vec2(axis,P.y)*1.26)+.28*noise(vec2(axis,P.y)*7.))*aged;
   float sill=step(.1,uv.x)*step(uv.x,.87)*smoothstep(.06,.187,uv.y)*step(uv.y,.19);
   float stains=noise(vec2(axis*15.,P.y*.7))*smoothstep(.2,.37,abs(uv.x-.49));
   vec3 brickCol=albedo*(.81+hash(floor(brick))*.31);
   albedo=mix(albedo,mix(brickCol,vec3(.79,.75,.66),mortar*.61),aged*contrast*close);
   albedo=mix(albedo,vec3(.764,.687,.584),salt*.32*close);
   albedo*=1.-(.25*sill+.134*stains*aged+.24*(1.-smoothstep(-.12,.47,st.y)))*close;
   vec2 mirrorUV=vec2(dot(refl.xz,vec2(n.z,-n.x)),refl.y);
   float skyline=step(mirrorUV.y,.13+.29*hash(vec2(floor(mirrorUV.x*8.),72.)));
   vec3 buildings=mix(vec3(.32,.42,.46),vec3(.128,.203,.24),skyline);
   buildings+=.18*step(.74,fract(mirrorUV.y*48.))*skyline;
   float flare=pow(max(0.,dot(refl,sun)),77.)*(1.-night);
   glass=mix(glass,buildings,close*(.26+.29*fres));
   glass+=vec3(1.,.85,.62)*flare*.85*sh;
   float recess=smoothstep(.176,.245,uv.y)*(1.-smoothstep(.75,.83,uv.y));
   glass*=mix(1.,.76+.24*recess,close);
  }
  if(office){
   vec3 view=normalize(cameraPosition-P);
   float grad=clamp(.5+.94*refl.y,0.,1.);
   float cl=noise(refl.xz*7.+vec2(clockT*.008,0.))*.56+.44*noise(refl.xz*15.);
   vec3 sky=mix(vec3(.139,.21,.24),vec3(.37,.585,.679)+vec3(.215)*smoothstep(.47,.68,cl),grad);
   float shine=pow(max(0.,dot(refl,sun)),212.);
   glass=mix(glass,sky,.51+.31*fres);
   glass+=vec3(.8,.61,.39)*shine*(1.-night);
   float vertical=1.-smoothstep(.015,.022,abs(uv.x-.51));
   glass=mix(glass,vec3(.19,.24,.256),vertical*fade);
   glass+=.21*pow(max(dot(view,reflect(-sun,n)),0.),82.)*sh;
  }
  albedo=mix(albedo,glass,pane);
  albedo=mix(mix(C,vec3(.29,.386,.45),office?.63:.39),albedo,fade);
  float occupancy=office?mix(.46,.84,night):mix(.72,.39,night);
  occupancy+=.24*(district-.5)+.11*(bay-.5);
  float lit=step(occupancy,r)*pane*fade+.24*(1.-fade)*(1.-occupancy);
  float evening=sin(clockT*(.035+.017*district)+r*647.+bay*7.);
  lit*=mix(1.,smoothstep(-.94,-.76,evening),step(.4,night)*step(.33,r)*step(r,.51));
  float glow=1.-.56*step(.593,r)*step(r,.65)*smoothstep(.28,.66,.5+.5*sin(clockT*.071+r*743.));
  float curtains=smoothstep(.08,.32,uv.x)*smoothstep(.07,.31,1.-uv.x);
  float shade=smoothstep(.42,.49,uv.y+sin(uv.x*1.63+r*20.)*.09)*step(r,.77);
  float ceiling=exp(-9.*abs(uv.y-.72))*curtains;
  lit*=glow*(.9+.1*lamella)*mix(1.,.53+.38*curtains+.36*ceiling-.21*shade,fade);
  emission=mix(vec3(1.,.598,.237),vec3(.864,.93,1.),(office?.68:.13)+.18*step(.91,r))*lit*(.47+hash(floor(st+32.))*.54)*(night+.28*dusk);
 }else if(M.z>2.5&&M.z<3.5){
  emission=vec3(1.,.592,.176)*(.32*dusk+night)*.92;
 }else if(M.z>3.5&&M.z<4.5){
  vec2 cliff=vec2(P.x*.64-P.z*.81,P.y);
  float faults=noise(cliff*.26+noise(P.xz*.13)*.8);
  float bed=P.y+.103*P.x-.061*P.z+1.39*noise(P.xz*.052)+.21*faults;
  float strata=noise(vec2(bed*.64,cliff.x*.081))*.74+.26*noise(vec2(bed*3.35,cliff.x*.17));
  float joint=noise(vec2(cliff.x*.64+.31*faults,P.y*.103));
  float split=smoothstep(.42,.67,faults)*(1.-smoothstep(.012,.082,abs(joint-.385)));
  albedo=mix(C*.8,vec3(.86,.617,.415),.15+.54*strata);
  albedo*=.69+.43*noise(P.xz*2.9+P.y*2.37)+.23*strata-.33*split;
  float vein=1.-smoothstep(.014,.077+fwidth(bed),abs(fract(bed*.316+.24*faults)-.55));
  albedo*=1.-.21*vein*(1.-smoothstep(44.,330.,d));
  float runoffLine=smoothstep(.61,.93,noise(vec2(cliff.x*1.27+faults*.64,P.y*.057)));
  albedo*=1.-runoffLine*(.12+.17*wetness)*(1.-abs(n.y));
  albedo=mix(albedo,vec3(.342,.355,.195),smoothstep(.55,.94,n.y)*faults*.81);
  float pockets=smoothstep(.61,.91,noise(cliff*.8+faults))*smoothstep(.21,.8,n.y);
  albedo=mix(albedo,vec3(.43,.44,.267),pockets*(1.-snow())*.73);
 }else if(M.z>4.5&&M.z<5.5){
  float a=max(abs(n.x),abs(n.z));
  float grid=abs(n.z)>abs(n.x)?P.x:P.z;
  float groove=abs(sin(grid*14.6));
  float tileRow=max(0.,sin((P.y*.54+dot(P.xz,normalize(n.xz+vec2(.001)))*.25)*26.));
  float detail=1.-smoothstep(.09,.6,fwidth(grid));
  albedo*=mix(.94,(.68+.34*groove)*(.87+.13*tileRow),detail);
  if(C.r>.71&&C.g>.42){
   float gold=pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),27.);
   albedo*=vec3(1.035,.98,.77)*(.93+.12*noise(P.xz*.52));
   albedo+=gold*vec3(.54,.32,.088)*sh;
  }
  albedo+=vec3(.26,.16,.044)*pow(groove,9.)*detail*sh;
  albedo+=vec3(.36,.24,.12)*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),46.)*sh;
  emission=C*(.57*night+.1*dusk);
 }else if(M.z>10.5){
  float phase=mod(clockT,22.);
  float lamp=phase<10.?13.:phase<12.?12.:11.;
  float lit=1.-step(.4,abs(M.z-lamp));
  vec3 tint=lamp>12.5?vec3(.03,1.,.443):lamp<11.5?vec3(1.,.085,.036):vec3(1.,.69,.074);
  albedo*=.27;
  emission=tint*lit;
 }else if(M.z>9.5){
  float x=abs(M.x),s=M.y;
  float edge=1.-smoothstep(.067,.092,abs(x-6.97));
  float dash=(1.-smoothstep(.073,.091,abs(x-3.54)))*step(.46,fract(s/8.8));
  float median=1.-smoothstep(.054,.092,abs(x-.128));
  float faded=1.-smoothstep(136.,380.,d);
  float rough=noise(P.xz*7.)+.58*noise(P.xz*32.);
  float tire=pow(.5+.5*cos((x-.42)*3.56),4.);
  float repair=noise(vec2(P.x*.28,P.z*.37));
  float crack=1.-smoothstep(.002,.016,abs(noise(P.xz*.83+noise(P.xz*.32)*.4)-.49));
  float grit=.11*noise(P.xz*19.)-.055;
  albedo*=.89+.128*rough-.12*tire-.052*step(.73,repair);
  albedo+=faded*(grit-.075*crack)*(1.-smoothstep(10.,50.,d));
  if(d<83.){
   vec2 disk=vec2(M.x-5.68,mod(s+16.,37.)-18.);
   float radius=length(disk);
   float grooves=step(.49,fract(18.*(disk.x+disk.y)))*step(.47,fract(18.*(disk.x-disk.y)));
   float steel=.164+.056*grooves+.165*smoothstep(.299,.33,radius)-.182*step(.354,radius);
   albedo=mix(albedo,vec3(steel*.91,steel,steel*1.02),1.-smoothstep(.368,.393,radius));
   float joint=abs(mod(s+16.+.082*noise(P.xz*6.),23.)-11.5);
   albedo*=1.-.23*(1.-smoothstep(.004,.024,joint))*(1.-smoothstep(17.,61.,d));
   float arrow=mod(s+12.,86.)-43.,dx=abs(x-1.83);
   float shaft=(1.-smoothstep(.081,.129,dx))*step(-2.3,arrow)*step(arrow,.49);
   float point=(1.-smoothstep(.009,.054,dx+.31*arrow-.64))*step(.44,arrow);
   albedo=mix(albedo,vec3(.92,.891,.775),max(shaft,point)*(.86+.12*repair));
  }
  albedo=mix(albedo,vec3(.946,.901,.805),max(edge,dash)*faded);
  albedo=mix(albedo,vec3(.94,.707,.253),median*faded);
  emission=vec3(.18,.128,.067)*night*(.3+max(median,max(edge,dash))*faded);
 }else if(M.z>8.5){
  float ridges=sin(dot(P.xz,vec2(9.78,-8.2)));
  albedo*=.92+.105*ridges*(1.-smoothstep(45.,170.,d));
  albedo+=.23*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),9.)*sh;
 }else if(M.z>7.5){
  vec3 r=reflect(normalize(P-cameraPosition),n);
  float facade=step(r.y,.135+.20*noise(r.xz*18.));
  albedo=mix(vec3(.30,.46,.52),vec3(.11,.24,.267),facade);
  albedo+=.072*noise(r.xz*15.);
  emission=vec3(.93,.61,.275)*(.18+dusk*.32+night*.48)*smoothstep(.58,.99,noise(P.zy*2.9));
 }else if(M.z>6.5){
  vec2 cr=abs(fract(P.xz*vec2(.32,.15))-.5);
  float seam=smoothstep(.471,.5,max(cr.x,cr.y));
  albedo*=.83+.145*noise(P.xz*.71)-.14*seam*(1.-smoothstep(60.,560.,d));
 }else if(M.z>5.5){
  albedo*=.85+.14*noise(P.xz*11.);
  float stripe=step(abs(M.x),.034)*step(.37,fract(M.y*.115));
  float edge=step(abs(abs(M.x)-.887),.021);
  albedo=mix(albedo,vec3(.927,.872,.692),max(stripe,edge)*.73);
  emission=vec3(.19,.082,.018)*(edge+.35)*night;
 }
 // World-space materials use the two aligned diffuse and packed normal/roughness atlases.
 if(d<410.&&quality>.1&&(M.z<1.5||abs(M.z-4.)<.38||abs(M.z-7.)<.38)){
  bool stone=abs(M.z-4.)<.38||abs(M.z-7.)<.38;
  bool wood=M.z<.5&&C.r>C.g*1.38&&C.r>.21;
  bool brick=abs(M.z-1.)<.38&&C.r>C.b*1.19;
  vec2 tile=stone?vec2(1.):wood?vec2(0.,1.):brick?vec2(1.,0.):vec2(0.);
  vec3 T=abs(n.y)>.8?vec3(1.,0.,0.):normalize(cross(vec3(0.,1.,0.),n));
  vec3 B=normalize(cross(n,T));
  vec2 raw=vec2(dot(P,T),dot(P,B))/(brick?3.03:wood?1.43:stone?3.9:2.1);
  vec2 dx=dFdx(raw)*.5,dy=dFdy(raw)*.5;
  vec2 uv=(tile+clamp(fract(raw),.004,.996))*.5;
  vec3 layers=textureGrad(normal73,uv,dx,dy).rgb;
  vec3 col=textureGrad(surface73,uv,dx,dy).rgb;
  vec3 mean=stone?vec3(137.,104.,62.):wood?vec3(66.,48.,33.):brick?vec3(100.,74.,60.):vec3(140.,134.,117.);
  float strength=(1.-smoothstep(150.,410.,d))*(stone?.74:wood?.47:brick?.83:.63);
  if(M.z>.5&&M.z<1.5){
   vec2 cell=abs(fract(M.xy)-.5);
   strength*=smoothstep(.32,.39,max(cell.x,cell.y));
  }
  vec2 grad=layers.xy*2.-1.;
  if(!(stone||wood||brick))grad+=.078;
  vec3 micro=normalize(n+(T*grad.x+B*grad.y)*strength);
  albedo*=mix(vec3(1.),clamp(col*255./mean,.43,1.63),strength);
  if(d<110.&&stone&&n.y>.7){
   vec2 tilePos=P.xz/vec2(1.12,.72);
   tilePos.x+=mod(floor(tilePos.y),2.)*.5;
   vec2 seam=abs(fract(tilePos)-.5);
   float edge=smoothstep(.479,.499,max(seam.x,seam.y));
   float stain=noise(P.xz*.52)*.08+hash(floor(tilePos))*.082;
   albedo*=mix(1.,1.063-stain-edge*.23,1.-smoothstep(42.,110.,d));
  }
  diffuse=max(0.,dot(micro,sun));
  emission+=coat(micro,sun,normalize(cameraPosition-P),clamp(layers.b-.092-weather*.19+.054*snow(),.21,.99))*sh*strength*(1.-night);
 }
 if(d<235.&&M.z>.55&&M.z<2.5){
  vec2 edge=abs(fract(M.xy)-.5);
  float recess=smoothstep(.28,.37,max(edge.x,edge.y))*(1.-smoothstep(.37,.46,max(edge.x,edge.y)));
  albedo*=1.-.13*recess-.18*exp(-max(M.y,0.)*4.);
 }
 if(d<164.&&M.z<1.5&&abs(n.y)<.3){
  float horizontal=abs(n.x)>.5?P.z:P.x;
  vec2 wall=vec2(horizontal,P.y);
  float stains=noise(wall*vec2(1.7,.093)+noise(wall*.13)*.29);
  float age=smoothstep(.5,.86,stains)*(1.-smoothstep(88.,164.,d));
  float edge=M.z>.5?1.-smoothstep(.01,.9,M.y):.28;
  albedo*=1.-age*(.14+wetness*.12+edge*.16);
  albedo=mix(albedo,vec3(.69,.62,.52),age*edge*.18);
 }
 float fine=noise(P.xz*.54+P.y*.5);
 float frost=smoothstep(.28,.88,n.y)*snow()*(((M.z>5.5&&M.z<6.5)||abs(M.z-10.)<.4)?.23:.9);
 albedo=mix(albedo,vec3(.898,.923,.937),frost);
 vec3 co=lighting(albedo,diffuse,sh)*(.95+.1*fine)+emission;
 if(M.z>.55&&M.z<2.5)co*=.68+.32*smoothstep(.0,1.32,M.y);
 if(abs(M.z-10.)<.4&&night>.001){
  float edge=abs(M.x);
  float pool=exp(-.021*(pow(edge-5.24,2.)+pow(mod(M.y+20.,40.)-20.,2.)));
  co+=vec3(.32,.21,.101)*pool*night;
 }
 if((abs(M.z-6.)<.4||abs(M.z-10.)<.4)&&wetness>.015&&season<2.7){
  float water=smoothstep(.18,.76,noise(P.xz*.28)+.28*noise(P.xz*1.3));
  vec3 dir=reflect(normalize(P-cameraPosition),n);
  float glaze=.193+.57*pow(1.-clamp(dir.y,0.,1.),4.);
  vec3 reflection=mix(air()*.72,vec3(.48,.57,.63)*(1.-night*.83),smoothstep(.09,.5,dir.y));
  if(mirror<.5){
   vec4 clip=reflM*vec4(P.x,3.12-P.z*.00265,P.z,1.);
   vec2 uv=.5+.5*clip.xy/max(.001,clip.w);
   float mask=smoothstep(0.,.114,min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y)));
   vec2 streak=vec2(.002,.04)*(fine-.5);
   streak.y+=.013*night*wetness*sin(P.z*21.+clockT*1.64)*noise(P.xz*3.1);
   if(weather>.81&&water>.4&&d<54.){
    vec2 c=P.xz*1.81;
    float a=fract(clockT*1.97+hash(floor(c)));
    vec2 v=fract(c)-.5;
    streak+=.028*v*(1.-a)*exp(-69.*abs(length(v)-.46*a));
   }
   vec3 sceneColor=texture2D(wetTex,clamp(uv+streak,.002,.998)).rgb;
   reflection=mix(reflection,sceneColor,mask*.76);
  }
  float drying=1.-smoothstep(.48,1.,wetness);
  // Tyre tracks drain first. Road UVs use metres on the main boulevard.
  if(abs(M.z-10.)<.4){
   float lane=abs(mod(abs(M.x)-.61,3.39)-1.695);
   float tracks=1.-smoothstep(.085,.27,abs(lane-.82));
   water*=1.-tracks*(.23+.43*drying);
  }
  water*=smoothstep(.015,.47,wetness);
  water*=1.-.52*drying;
  co=mix(co*(.71+.164*drying),reflection,glaze*water);
  co+=vec3(.06,.072,.069)*pow(pcf+.98,6.)*glaze*water;
  co+=vec3(.78,.561,.279)*water*pow(max(0.,dot(dir,sun)),22.);
  float pools=noise(P.xz*vec2(1.6,.023)+clockT*.002);
  float shineLine=pow(max(0.,cos(P.x*.74+P.z*.047+pools*.83)),14.);
  co+=vec3(.81,.54,.23)*shineLine*(night+dusk*.33)*water*(.48+.32*pools);
  co+=vec3(.67,.35,.108)*night*water*pow(noise(P.xz*vec2(.45,.042)),3.);
 }
 if(night>.02&&n.y>.7&&(abs(M.z-6.)<.4||abs(M.z-10.)<.4)&&distance(cameraPosition,P)<78.){
  for(int i=0;i<4;i++){
   vec4 a=convoy[i];vec2 r=P.xz-a.xy;
   float f=dot(r,a.zw),q=abs(dot(r,vec2(a.w,-a.z)));
   float strength=smoothstep(1.86,3.1,f)*(1.-smoothstep(3.,17.,f));
   float trail=smoothstep(-14.,-6.,f)*(1.-smoothstep(-3.,-2.,f))*exp(-abs(q-.69)*2.5);
   co+=vec3(.62,.074,.038)*trail*night*weather;
   co+=vec3(.79,.71,.55)*night*strength*(1.-smoothstep(.18,.34+max(0.,f)*.21,abs(q-.67)));
  }
 }
 if(night>.01&&((abs(P.x+361.)<87.&&abs(P.z+96.)<112.)||(abs(P.x+1008.)<83.&&abs(P.z+3630.)<64.)||(abs(P.x-502.)<58.&&abs(P.z+3910.)<42.))){
  float bounce=.41+.59*pow(.5+.5*cos(P.x*1.013+P.z*.022),3.);
  co+=night*vec3(1.,.606,.23)*albedo*bounce*(abs(M.z-5.)<.45?.92:.53)*(1.-.66*max(0.,n.y));
 }
 co+=beam48(P)*(.76+.26*weather);
 gl_FragColor=vec4(haze(co,P),1.);
}`;
export const terrainV=`
varying vec3 P,N;
attribute vec2 slope388;
void main(){
 vec2 cell=vec2(float(gl_VertexID%129),float(gl_VertexID/129));
 P=(modelMatrix*vec4(cell.x,position.x,cell.y,1.)).xyz;
 N=vec3(slope388.x,sqrt(max(0.,1.-dot(slope388,slope388))),slope388.y);
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
export const terrainF=common+`
varying vec3 P,N;
uniform sampler2D earth,south,bore,habitat,fall,runoff;
void main(){
 if(mirror>.5&&P.y<3.06-P.z*.00265)discard;
 vec2 q=P.xz;
 if(q.x>-1990.&&q.x< -1670.&&q.y>417.&&q.y<797.){
  float tunnel=texture2D(bore,(q-vec2(-1990.,417.))/vec2(320.,380.)).r;
  if(tunnel>.025&&P.y<47.85+63.75*tunnel)discard;
 }
 vec3 n=normalize(N);
 float farW=smoothstep(5140.,6144.,max(abs(q.x),max(-q.y,q.y-6144.)));
 float a=noise(q*.013)*.75+noise(q*.038)*.42+noise(q*.201)*.28-.7;
 vec3 tex=mix(texture2D(earth,q/12288.+.5).rgb,texture2D(south,vec2(q.x/12288.+.5,q.y/6144.-1.)).rgb,smoothstep(6120.,6168.,q.y));
 vec3 c=mix(tex,vec3(.247,.386,.231)+a*vec3(.18,.168,.14),farW);
 vec3 zones=texture2D(land,(q+6144.)/vec2(12288.,18432.)).rgb*(1.-farW);
 vec3 fallColor=texture2D(fall,(q+6144.)/vec2(12288.,18432.)).rgb;
 float useSat=(1.-farW)*smoothstep(18.,275.,distance(P,cameraPosition));
 c=mix(c,fallColor,useSat*(.19+.38*autumn()+.12*zones.g)*(1.-snow()));
 float plot=noise(floor(mat2(.88,-.48,.48,.88)*q/vec2(47.,98.))*8.);
 float furrows=sin(dot(q,vec2(.87,.45))*3.8)*.5+.5;
 vec3 crops=mix(vec3(.421,.48,.17),vec3(.686,.603,.293),plot);
 crops*=.89+.19*noise(q*.12)+.09*furrows*(1.-smoothstep(30.,235.,distance(P,cameraPosition)));
 c=mix(c,crops,zones.r*.49);
 vec2 seams=abs(fract(q*vec2(.54,.35))-.5);
 float closeup=1.-smoothstep(20.,124.,distance(P,cameraPosition));
 float slab=smoothstep(.474,.499,max(seams.x,seams.y));
 c=mix(c,mix(c,vec3(.57,.553,.515),.29)*(.97+.12*noise(q*.91)-.16*slab*closeup),zones.g);
 if(past>.5){
  vec3 brush=mix(vec3(.339,.453,.245),vec3(.754,.65,.445),smoothstep(.23,.69,noise(q*.017)+.09*noise(q*.56)));
  c=mix(brush,vec3(.239,.369,.155),smoothstep(17.,135.,P.y));
  c*=.85+.28*noise(q*.19);
 }
 vec3 bio=texture2D(habitat,(q+6144.)/vec2(12288.,18432.)).rgb;
 float wild=(1.-farW)*(1.-zones.g*.81)*(1.-zones.r*.46)*(1.-past);
 float veg=mix(smoothstep(-.01,.086,c.g-c.r),bio.r,wild*.83);
 float meadow=smoothstep(.12,.52,bio.r)-smoothstep(.49,.82,bio.r);
 vec3 groundColor=mix(vec3(.55,.414,.284),vec3(.19,.34,.165),bio.r);
 groundColor+=meadow*vec3(.079,.068,.019);
 c=mix(c,groundColor*(.91+.34*a),wild*.32);
 c*=1.-.28*bio.g*(1.-farW);
 
 float bands=noise(q*.0023)*.63+noise(q*.018)*.37;
 c=mix(c,c*vec3(1.14,1.12,.87),veg*spring());
 c=mix(c,c*mix(vec3(1.8,1.04,.72),vec3(1.23,.82,.69),bands),veg*autumn());
 c=mix(c,vec3(.78,.83,.89)*(.94+.11*bands),snow()*(.56+.44*veg)*smoothstep(.13,.86,n.y));
 float rough=noise(q*.45)*.22+noise(q*1.1)*.094;
 c*=.83+rough+.09*a;
 c+=closeup*(noise(q*7.8)*.071+noise(q*33.5)*.044-.059)*(1.-.64*snow());
 // Fractured sandstone shelves, scree and soil distributed by aspect and relief.
 float slope=length(n.xz),hill=smoothstep(20.,105.,P.y);
 vec2 face=vec2(dot(P.xz,vec2(.71,-.68)),P.y);
 float strata=P.y*.324+noise(q*.018)*1.56+noise(face*.065)*.74;
 float fissure=abs(fract(strata)-.5);
 float layer=mix(.76,1.,smoothstep(.02,.17,fissure));
 float bed=.56*noise(face*.18)+.28*noise(q*.48)+.16*noise(q*1.7);
 vec3 rock=mix(vec3(.355,.231,.183),vec3(.79,.61,.451),bed*.74+bands*.32)*layer;
 float cut=smoothstep(.34,.71,slope+.21*(bands-.5)+.18*(bed-.42))*hill;
 vec3 soil=mix(vec3(.54,.44,.285),vec3(.398,.462,.245),bands);
 c=mix(c,soil,.29*hill*(1.-veg*.53)*(1.-snow()));
 float joint=abs(fract(face.x*.22+strata*.078+noise(face*.14)*.26)-.5);
 rock*=.72+.28*smoothstep(.009,.049,joint);
 rock=mix(rock,vec3(.275,.342,.158),smoothstep(.49,.72,noise(q*.094+P.y*.076))*(1.-smoothstep(.47,.64,slope))*.46);
 // Cross-bedded sandstone: two orientations and scree accumulating below faces.
 float outcrop=smoothstep(.51,.92,bio.b+.22*(.57-bio.r))*hill*wild;
 float facing=dot(n.xz,vec2(.86,.51));
 vec2 stratum=vec2(mix(q.x,q.y,smoothstep(.18,.74,abs(n.x))),P.y+q.x*.059-q.y*.047);
 float seam=noise(stratum*vec2(.029,.31)+.27*noise(q*.06));
 float faceShade=.81+.27*seam+.085*facing;
 vec3 stone=mix(vec3(.395,.225,.148),vec3(.695,.493,.321),smoothstep(.27,.75,seam));
 float rubble=noise(q*1.8)*.28+noise(q*.76)*.72;
 rock=mix(rock,stone,.43)*faceShade;
 c=mix(c,vec3(.475,.389,.281)*(.64+.63*rubble),.53*outcrop*(1.-snow())*(1.-bio.r));
 cut=max(cut,.84*outcrop*(1.-bio.r*.83));
 c=mix(c,rock,cut*(1.-.58*snow()));
 vec3 basin=texture2D(runoff,((q+6144.)/16.+.5)/vec2(769.,1153.)).rgb;
 float ditch=basin.r*hill*wild;
 float ledge=basin.g*hill*wild*smoothstep(.22,.8,slope+.28*bed);
 c=mix(c,mix(vec3(.58,.398,.25),rock,.31+.46*bed),ledge*(1.-snow())*(1.-.66*veg));
 c*=1.-ditch*(.28+.21*weather);
 c=mix(c,vec3(.132,.248,.077),ditch*.44*veg);
 c=mix(c,vec3(.845,.889,.965)*(.86+.24*bands),snow()*basin.b*wild*hill);
 float gullies=noise(q*.061+P.y*.033)*.39+noise(q*.018)*.61;
 c*=1.+hill*(gullies-.5)*.42;
 if(quality>.5&&hill>.16){
  float joint=abs(fract(stratum.y*.61+.18*noise(q*.32)+.15*gullies)-.5);
  float flake=(1.-smoothstep(.014,.089,joint))*(1.-smoothstep(25.,297.,distance(P,cameraPosition)));
  float stain=pow(1.-abs(2.*noise(q*vec2(.095,.028)+gullies*.38)-1.),6.);
  float talus=smoothstep(.34,.73,slope)*(1.-smoothstep(.76,.99,slope))*basin.r;
  c*=1.-(cut*.25+ledge*.32)*(.67*stain+flake)*(1.-snow());
  c=mix(c,vec3(.477,.392,.33)*(.63+.78*rubble),talus*.67*(1.-snow()));
  float drifts=snow()*smoothstep(.54,.88,n.y+.12*dot(n.xz,vec2(.8,-.4))+.08*stain);
  c=mix(c,vec3(.905,.929,.97),wild*drifts*.61);
  c*=1.-ditch*.32*smoothstep(.11,.33,weather);
 }
 n=normalize(n+vec3(.27*cut*(bed-.5),.24*cut*(layer-.9),.10*hill*(gullies-.5)));
 vec2 projected=(P.xz+(1430.-P.y)*sun.xz/max(.18,sun.y))*.00184+vec2(clockT*.014,0.);
 float cover=smoothstep(.49,.71,.52*noise(projected)+.31*noise(projected*2.32)+.17*noise(projected*5.86));
 c*=1.-cover*.158*(1.-night);
 c+=vec3(.083,.037,.012)*dusk*(1.-cover)*hill*max(0.,dot(n,sun));
 float shade=shadow(P+n*.62);
 vec3 col=lighting(c,max(0.,dot(n,sun)),shade);
 gl_FragColor=vec4(haze(col,P),1.);
}`;
export const treeV=`
uniform float gust,clockT,weather,quality;attribute vec4 inst;
attribute vec3 tint;
varying vec2 V;
varying vec3 P,C;
void main(){
 vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),.59));
 if(distance(inst.xyz,cameraPosition)<(quality<.5?94.:quality<1.5?151.:201.)&&projectionMatrix[3][3]<.5){gl_Position=vec4(3.,3.,3.,1.);return;}
 float kind=mod(floor(abs(inst.x)),4.);
 if(inst.y<21.&&abs(inst.x)<430.)kind=2.;
 else if(inst.y>155.&&kind<2.)kind=1.;
 V=vec2((uv.x+kind)*.25,uv.y);C=tint;
 float shape=fract(sin(dot(inst.xz,vec2(.782,.479)))*3491.37);
 P=inst.xyz+vec3(0.,inst.w*.48,0.)+inst.w*(position.x*right*(.76+.49*shape)+position.y*up*(kind>2.5?1.42:1.17));
 P.x+=inst.w*(shape-.5)*.173*uv.y;
 P.x+=.128*gust*pow(uv.y,2.)*(sin(clockT*1.67+inst.z*.093)+sin(clockT*.87+inst.x*.047));
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
export const treeF=common+`
varying vec3 P,C;
varying vec2 V;
uniform sampler2D crown;
void main(){
 vec4 pix=texture2D(crown,V);
 if(pix.a<.33)discard;pix.rgb/=max(.68,pix.a);
 float treeId=hash(floor(P.xz*.009));
 float warm=hash(floor(C.rg*503.));
 vec3 canopy=mix(C,vec3(.53,.69,.274),.68*spring());
 canopy=mix(canopy,vec3(.975,.704,.767),spring()*step(.776,warm)*smoothstep(.22,.56,V.y));
 vec3 maple=mix(vec3(.605,.247,.12),vec3(.892,.651,.164),warm);
 canopy=mix(canopy,maple,autumn()*(.62+.35*treeId)*step(.23,warm));
 canopy=mix(canopy,vec3(.87,.91,.94),snow()*(.3+.66*smoothstep(.2,.67,pix.r+.16*V.y)));
 float pine=step(.25,V.x)*(1.-step(.5,V.x));
 canopy=mix(canopy,vec3(.143,.286,.176),pine*(.48+.31*autumn())*(1.-snow()*.95));
 canopy*=.85+.22*treeId+.12*pix.r;
 vec3 col=lighting(canopy*(.41+pix.rgb*.86),pix.r*.81,shadow(P));
 gl_FragColor=vec4(haze(col,P),1.);
}`;
export const waterV=`
uniform mat4 reflM;
varying vec3 P;
varying vec4 proj;
void main(){P=position;proj=reflM*vec4(P,1.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
export const waterF=common+`
uniform sampler2D refTex;
uniform vec2 supports[16];
varying vec3 P;
varying vec4 proj;
void main(){
 vec3 eye=normalize(cameraPosition-P);
 vec2 uv=proj.xy/proj.w*.5+.5;
 float t=clockT*.6;
 vec2 p=P.xz;
 float shore=noise(p*.024+t*.012);
 float depth=texture2D(land,(p+6144.)/vec2(12288.,18432.)).b;
 float sand=1.-smoothstep(.015,.33,depth+.065*shore);
 float lace=1.-smoothstep(.003,.043,abs(depth-.049+sin(t*2.+p.x*.71+p.y*.22)*.016));
 p.y-=t*1.43;
 p.x+=sin(p.y*.19+shore*5.+t)*.41;
 vec2 r=vec2(noise(p*vec2(.13,.43)+vec2(.2*t,t)),noise(p*vec2(.25,.81)-vec2(t,-t)))-.5;
 float b=noise(p*.035+t*.28)-.5;
 float attenuation=1.-smoothstep(620.,3700.,distance(P,cameraPosition));
 float little=noise(p*vec2(.48,1.19)+vec2(.32*t,-t))-.5;
 vec2 ripple=(r*vec2(.014,.029)+vec2(little*.005,b*.024))*(.36+.64*attenuation);
 // Two crossing trains of capillary waves, faded towards the horizon.
 vec2 wave=vec2(.62,.78)*cos(dot(p,vec2(.77,.91))+t*1.5)+.58*vec2(-.87,.46)*cos(dot(p,vec2(-1.3,.81))-t*2.2);
 wave+=.19*vec2(.38,.92)*cos(dot(p,vec2(3.52,5.27))-t*4.1);
 r+=wave*.235*attenuation;
 ripple+=wave*vec2(.0023,.0042)*attenuation;
 float streak=smoothstep(.58,.91,noise(vec2(p.x*1.13+shore*6.,p.y*.108-t*.27)));
 ripple+=vec2(.006,.002)*streak*attenuation;
 float eddy=0.;
 if(abs(P.z-1386.)<75.&&abs(P.x+135.)<175.){
  for(int i=0;i<16;i++){
   vec2 q=P.xz-supports[i]; q.y*=q.y>0.?.57:1.;
   float d=length(q);
   eddy+=sin(d*3.8-clockT*2.84+noise(q*.48))*(1.-smoothstep(1.,9.,d));
  }
 }
 float drizzle=0.;
 if(weather>.8&&season<2.65){
  vec2 cell=P.xz*1.37,st=fract(cell)-.5;
  float phase=fract(t*2.2+hash(floor(cell)));
  st-=vec2(hash(floor(cell)+.3)-.5,hash(floor(cell)+.8)-.5)*.33;
  drizzle=exp(-abs(length(st)-phase*.32)*58.)*(1.-phase);
  ripple+=st*.041*drizzle*smoothstep(.8,1.,weather);
 }
 ripple*=(.71+.39*gust)*(1.+weather*.22);
 ripple+=eddy*.012;
 vec3 ref=texture2D(refTex,clamp(uv+ripple,.002,.998)).rgb;
 vec3 base=mix(mix(vec3(.055,.317,.323),vec3(.285,.343,.395),dusk),vec3(.035,.095,.147),night);
 base*=.92+.11*b+.18*r.y;
 base=mix(base,vec3(.22,.43,.54),snow()*.6);
 vec3 waveN=normalize(vec3(r.x*.23,1.,r.y*.32));
 float f=pow(1.-clamp(dot(waveN,eye),.0,1.),3.);
 base+=vec3(.02,.084,.089)*smoothstep(.12,.61,depth)*(1.-night);
 vec3 through=refract(-eye,waveN,.751);
 vec2 bottom=P.xz+through.xz*(.14+2.71*depth)/max(.25,-through.y);
 vec2 grain=bottom*2.8+noise(bottom*.92);
 float pebble=smoothstep(.16,.45,length(fract(grain)-.5));
 float beach=sand*(1.-smoothstep(60.,270.,distance(P,cameraPosition)));
 base+=vec3(.196,.142,.078)*beach*(1.-night)*(1.-pebble*.6);
 if(quality>1.5){
  vec2 blur=ripple*.31;
  ref=mix(ref,(texture2D(refTex,clamp(uv+ripple+blur,.002,.998)).rgb+texture2D(refTex,clamp(uv+ripple-blur,.002,.998)).rgb)*.5,.44);
 }
 base=mix(base,vec3(.36,.54,.41)*(.7+.51*noise(p*.75))*(1.-.75*night),sand*.76);
 vec3 co=mix(base,ref,.34+.58*f);
 if(night>.05&&quality>.5&&attenuation>.01){
  vec2 fringe=vec2(.0,(.004+.012*wetness)*(.54+abs(wave.y)));
  vec3 lights=max(texture2D(refTex,clamp(uv+ripple+fringe,.002,.998)).rgb,texture2D(refTex,clamp(uv+ripple-fringe,.002,.998)).rgb);
  co+=night*.26*attenuation*max(lights-.42,vec3(0.))*(.4+.6*streak);
 }
 float wetRock=noise(bottom*1.94+wave*.12);
 float caustic=1.-smoothstep(.02,.17,abs(sin(bottom.x*4.7+wave.y+t*.85)+cos(bottom.y*4.31-wave.x-t*.37)));
 co+=vec3(.116,.148,.096)*caustic*(1.-f)*beach*(1.-night)*(1.-weather);
 vec3 bedColor=mix(vec3(.26,.319,.206),vec3(.628,.535,.384),wetRock*(1.-.44*pebble));
 float grass=smoothstep(.55,.71,noise(P.xz*.24)+.114*sin(P.x*9.+P.z+t*2.));
 bedColor=mix(bedColor,vec3(.17,.318,.148),.78*grass);
 bedColor=mix(bedColor,base,1.-exp(-2.3*depth));
 co=mix(co,bedColor,beach*(1.-night)*(1.-f)*.78);
 co+=vec3(.09,.121,.128)*streak*(.18+.82*sand)*attenuation*(1.-night);
 co+=vec3(.33,.396,.36)*lace*(.24+.59*noise(p*.5+t*.32))*(1.-night);
 vec2 flow=vec2(P.x*1.9+wave.y*.3,(P.z-t*(.81+depth*.34))*.45);
 float thread=smoothstep(.61,.82,noise(flow)*.61+noise(flow*2.37)*.39);
 co+=vec3(.33,.354,.29)*thread*attenuation*(.28+.72*sand)*(1.-night);
 co=mix(co,co*vec3(.82,.88,.91),beach*.46);
 co+=.2*drizzle*attenuation;
 co+=vec3(.38,.46,.4)*(smoothstep(.38,1.,eddy)+sand*.22*noise(p*1.31+t))*(1.-night);
 float shine=pow(max(dot(reflect(-eye,normalize(vec3(r.x*.16,1.,r.y*.24))),sun),0.),275.);
 co+=shine*vec3(1.,.849,.66)*(1.-night);
 float sparkle=pow(max(0.,dot(reflect(-eye,normalize(vec3(.18*r.x,1.,.22*r.y))),sun)),68.);
 co+=vec3(.93,.821,.54)*sparkle*(1.-night)*attenuation;
 co+=vec3(.013,.063,.049)*shore;
 if(snow()>.001){
  vec2 ice=P.xz*.235+noise(P.xz*.08)*.29;
  vec2 cell=floor(ice),f=fract(ice);
  float first=9.,second=9.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 g=vec2(float(i),float(j));
   vec2 seed=.2+.6*vec2(hash(cell+g),hash(cell+g+49.1));
   float r2=length(g+seed-f);
   second=min(second,max(first,r2));first=min(first,r2);
  }
  float crack=1.-smoothstep(.002,.026,second-first);
  vec3 iceColor=mix(vec3(.37,.581,.667),vec3(.826,.892,.896),noise(P.xz*.07)*.69+sand*.36);
  iceColor+=.158*crack*(1.-smoothstep(45.,345.,distance(P,cameraPosition)));
  float drift=smoothstep(.46,.82,noise(P.xz*vec2(.087,.22))+.19*sand-.12*depth);
  iceColor=mix(iceColor,vec3(.918,.939,.951),drift*.84);
  float seal=smoothstep(.12,.96,snow()+.25*sand-.13*depth);
  co=mix(co,mix(iceColor*(1.-night*.79),ref,.21-.16*drift),seal);
 }
 co*=.62+.38*shadow(P+vec3(0.,1.,0.));
 gl_FragColor=vec4(haze(co,P),1.);
}`;
