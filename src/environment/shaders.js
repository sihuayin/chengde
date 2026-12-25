import {inletClip} from '../terrain/shuixinInlet.js'
import {gardenContact,islandEdge,palaceApproach,shoreDistanceGLSL,terraceContact} from './gardenContact.js'
import {westWindow} from '../buildings/yanyuSite.js'
import {yanyuMaterials} from './yanyuMaterials.js'
import {gardenMaterials} from './gardenMaterials.js'
import {crownKindGLSL,crownLeanGLSL,treeDetail,treeDither,crownAtlasRows} from './crownForms.js'
import {pineViewCount,pineViewColumns,pineViewRows,pineProjection} from './pineViews.js'
import {rockMaterial,cliffScan} from './rockMaterial.js'
import {palaceMaterials} from './palaceMaterials.js'

export const common=`
uniform float gust,clockT,dusk,night,mirror,weather,wetness,season,pcf,bias,dawn,lowSun;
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
uniform float lakeShadow,flatDepthSlope;
uniform vec3 sun;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){return texture2D(noiseTex,p/256.).r;}
float lampLevel(){return .31*smoothstep(.38,.96,dusk)*(1.-.83*dawn)+.69*smoothstep(.015,.89,night);}
vec3 sunlightTint(){return mix(vec3(1.,.963,.902),mix(vec3(1.,.775,.582),vec3(1.,.868,.733),dawn),lowSun);}
vec3 air(){
 vec3 warm=mix(vec3(.993,.721,.496),vec3(.967,.819,.714),dawn);
 vec3 band=mix(vec3(.87,.901,.93),warm,dusk);
 float blue=4.*night*(1.-night);
 return mix(mix(band,vec3(.168,.228,.348),night),vec3(.338,.437,.67),blue*.56);
}
vec3 haze(vec3 co,vec3 p){
 float dist=length(p-cameraPosition);
 float rim=pow(max(0.,dot(normalize(p-cameraPosition),sun)),6.);
 float inversion=smoothstep(0.,1.,dawn*.86+weather*.7+.09*dusk);
 float twilight=smoothstep(.48,.97,lowSun);
 // Integrate the low layer along the sloping sightline, including aerial views into the valley.
 float nearY=min(max(cameraPosition.y,0.),max(p.y,0.));
 float delta=abs(max(cameraPosition.y,0.)-max(p.y,0.))*.0044;
 float lowLayer=exp(-nearY*.0044)*(delta>.01?(1.-exp(-delta))/delta:1.-.5*delta);
 float start=smoothstep(49.,328.,dist);
 float airPath=max(0.,dist-63.)*start;
 float ridgeDistance=smoothstep(1450.,7600.,dist);
 float highAir=(.000092+.000073*ridgeDistance+.000061*twilight)*(1.-.57*smoothstep(420.,2380.,cameraPosition.y));
 float valleyAir=lowLayer*(.000117+.000122*twilight+.00009*dawn);
 float fog=1.-exp(-airPath*(highAir+valleyAir+.00031*weather));
 // A thin layer of humid air separates the low islands across the lake.
 float lakeAir=1.-smoothstep(18.,110.,max(cameraPosition.y,p.y));
 fog+=(1.-fog)*lakeAir*(.043+.065*twilight+.045*dawn)*smoothstep(52.,380.,dist)*(1.-night);
 float elevation=exp(-max(0.,p.y-75.)*.0019);
 if(dist>110.&&p.y<340.){
  vec3 q=(p+cameraPosition)*.5;
  float strat=noise(q.xz*.006+vec2(clockT*.01,0.))*.72+noise(p.xz*.021)*.28;
  float valley=exp(-max(q.y,0.)*.0105)*smoothstep(.32,.82,strat);
  fog+=valley*(weather*.29+.075*dusk+.165*dawn+.038)*smoothstep(195.,1500.,dist)*(1.-fog);
 }
 co=mix(co,co*vec3(.73,.83,.92),weather*.68);
 vec3 coolRidges=mix(vec3(.51,.501,.65),vec3(.521,.614,.715),dawn);
 vec3 warmValley=mix(vec3(.794,.601,.514),vec3(.728,.700,.677),dawn);
 vec3 mist=mix(mix(vec3(.52,.671,.76),mix(coolRidges,warmValley,.39*elevation+.33*rim),twilight),
  vec3(.118,.168,.283),night);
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
  fog+=(1.-fog)*(.67*sea+.27*dawn)*blanket*smoothstep(175.,1040.,dist);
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
  fog+=.115*(1.-fog)*dawn*twilight*smoothstep(190.,1500.,dist)*exp(-abs(p.y-124.)*.013);
 }
 horizon+=dawn*twilight*vec3(.17,.070,.027)*pow(rim,.55);
 horizon+=vec3(.22,.14,.05)*rim*(1.-night);
 float folds=smoothstep(365.,2190.,dist)*(1.-smoothstep(2800.,7300.,dist));
 float skyline=smoothstep(65.,340.,p.y)*folds;
 fog+=(1.-fog)*folds*(.042+.057*twilight)*(1.-.67*skyline)*(1.-night);
 mist+=vec3(.028,.022,.012)*skyline*lowSun*(1.-night);
 float recession=smoothstep(710.,8100.,dist)*(.16+.09*twilight)*(1.-.41*night);
 float luminance=dot(co,vec3(.24,.65,.11));
 co=mix(co,luminance*mix(vec3(.88,.964,1.105),vec3(.95,.93,1.06),dusk),recession);
 return mix(co,mix(mist,horizon,smoothstep(1550.,12300.,dist)),clamp(fog,0.,1.));
}
float shadow(vec3 p,float closeFilter,float level){
 // Project the same drifting cloud field that is used in the sky.
 vec2 wind=(p.xz+sun.xz*max(90.,970.-p.y)/max(.18,sun.y))*.0027+vec2(.014,-.004)*clockT;
 float shade=1.-(.24+.26*weather)*smoothstep(.44,.77,noise(wind)*.64+noise(wind*2.31)*.36);
 if(night>.94)return shade;
 vec3 a=(shadowMatrix*vec4(p,1.)).xyz*.5+.5;
 vec2 edge=abs(a.xy-.5);
 if(max(edge.x,edge.y)>.499)return shade;
 float result=0.;
 float radius=pcf*mix(1.26,2.38,clamp(smoothstep(.45,1.,lowSun)+.24*weather,0.,1.));
 vec2 cell=a.xy/pcf-.5;
 vec2 blend=fract(cell),base=(floor(cell)+.5)*pcf;
 for(int i=0;i<4;i++){
  vec2 corner=vec2(float(i/2),mod(float(i),2.));
  vec2 off=corner-.5;
  vec2 weights=mix(1.-blend,blend,corner);
  float weight=mix(.25,weights.x*weights.y,closeFilter);
  vec2 uv=mix(a.xy+off*radius,base+corner*pcf,closeFilter);
  // Correct at the centre of the nearest depth texel, not at its
  // requested UV. At low sun a single row can cross several metres.
  float row=(floor(uv.y/pcf)+.5)*pcf-a.y;
  result+=weight*step(a.z+row*flatDepthSlope*level-bias,texture2D(depthTex,uv).x);
 }
 return shade*mix(mix(result,1.,night*.76),1.,smoothstep(.46,.5,max(edge.x,edge.y)));
}
float shadow(vec3 p,float filterWidth){return shadow(p,filterWidth,0.);}
float shadow(vec3 p){return shadow(p,0.,0.);}
vec3 lighting(vec3 c,float n,float sh){
 vec3 ambient=mix(vec3(.513,.565,.640),mix(vec3(.459,.477,.566),vec3(.490,.516,.601),dawn),lowSun);
 vec3 direct=vec3(.875,.850,.790)*sunlightTint()*(1.-.30*lowSun-.23*weather);
 vec3 cool=vec3(.132,.180,.268)+vec3(.090,.113,.165)*n;
 // Warm diffuse return from sunlit ground under the cool sky, strongest
 // across shaded middle tones when the sun is low.
 float fill=(1.-clamp(n*sh,0.,1.))*(1.-.78*weather);
 ambient+=mix(vec3(.053,.036,.016),vec3(.115,.061,.024),lowSun)*fill;
 return c*mix(ambient+direct*n*sh,cool,smoothstep(.02,.98,night));
}
`;
const localLamps=`
uniform vec4 facadeLamps[8];
vec3 lampSpill(vec3 p,vec3 n){
 float intensity=lampLevel();
 if(intensity<.002||distance(p,cameraPosition)>148.)return vec3(0.);
 float light=0.;
 for(int i=0;i<8;i++){
  vec4 a=facadeLamps[i];
  vec3 delta=a.xyz-p;
  float d=dot(delta,delta),falloff=1.-smoothstep(42.,290.,d);
  float diffuse=max(0.,dot(n,delta*inversesqrt(max(.15,d))));
  light+=a.w*falloff*(.14+.86*diffuse)/(1.+d*.107);
 }
 return vec3(1.,.608,.301)*min(1.18,light)*intensity;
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
float cloudField(vec2 p){
 const mat2 spin=mat2(.80,.60,-.60,.80);
 float f=.54*noise(p);
 p=spin*p*2.07+vec2(13.7,-9.2);f+=.28*noise(p);
 p=spin*p*2.11+vec2(-7.3,19.4);f+=.13*noise(p);
 p=spin*p*2.03;return f+.05*noise(p);
}
void main(){
 vec3 dir=normalize(ray);
 float h=max(0.,dir.y),e=1.-exp(-h*3.65);
 vec3 upper=mix(mix(vec3(.153,.378,.622),vec3(.266,.352,.535),lowSun),vec3(.012,.032,.099),night);
 vec3 c=mix(air(),upper,e);
 vec3 src=sun;
 float glint=clamp(dot(dir,src),.0,1.);
 // A finite dome projection avoids stretching a flat noise sheet into long
 // streaks near the horizon. Rotated scales build rounded, uneven cloud masses.
 vec2 sky=cameraPosition.xz*.00018+dir.xz*8.8/(h+.44)+vec2(.007,-.003)*clockT;
 vec2 warp=vec2(noise(sky*.47+3.7),noise(sky*.47+19.2))-.5;
 sky+=warp*.63;
 float b=cloudField(sky);
 float highCloud=cloudField(sky*.56+vec2(4.1,-7.8));
 // Integrate extinction through several wind-sheared cloud layers.
 float optical=0.,rim=0.;
 for(int i=0;i<3;i++){
  float t=float(i)*.5;
  vec2 q=sky+vec2(t*.13,t*.08);
  float f=cloudField(q);
  float density=smoothstep(.49,.705,f+.14*(b-.47)+.13*(highCloud-.46)-.055*abs(t*2.-1.)-weather*.11);
  density*=.87+.24*noise(q*.4+vec2(.004,-.001)*clockT);
  rim+=density*max(0.,f-noise(q+src.xz*.09));
  optical+=density*1.03;
 }
 // Fine cirrus moves across the cumulus layer in a second wind field.
 vec2 jet=sky*.71+vec2(.003,-.002)*clockT;
 float veil=smoothstep(.57,.79,cloudField(jet+17.3));
 c=mix(c,mix(vec3(.87,.911,.98),vec3(1.,.77,.60),lowSun),.12*veil*(1.-night)*smoothstep(.028,.27,h));
 float shadowMass=0.;
 if(quality>0.5&&h>.025&&optical>.025){
  for(int j=1;j<=4;j++){
   vec2 ahead=sky+float(j)*(.065+weather*.045)*sun.xz;
   shadowMass+=.25*smoothstep(.46,.71,cloudField(ahead));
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
 float warmCloud=lowSun*(.42+.58*(1.-smoothstep(.06,.63,h)));
 c=mix(c,mix(mix(vec3(.963,.978,.987),vec3(1.,.755,.587),warmCloud),vec3(.202,.227,.346),night),alpha*.88);
 c*=1.-alpha*shadowMass*(.157+weather*.128);
 c+=vec3(1.,.906,.78)*alpha*pow(glint,11.)*(1.-shadowMass)*.28*(1.-night);
 c+=vec3(1.,.76,.43)*(.26*pow(glint,9.)+.425*pow(glint,175.)+smoothstep(.99976,.99985,glint))*(1.-night);
 vec2 s=dir.xz*236./(h+.36);
 c+=night*step(.9955,hash(floor(s)))*(1.-smoothstep(.015,.22,length(fract(s)-.5)))*smoothstep(.02,.35,h)*.75;
 c+=vec3(.95,.566,.26)*dawn*(.28*pow(glint,29.)+.46*pow(glint,485.))*(1.-alpha*.72);
 gl_FragColor=vec4(mix(c,vec3(.57,.633,.68)*(1.-.75*night),weather*.74),1.);
}`;
export const vertex=`
uniform sampler2D yanyuAO;
uniform float towerLevel;
varying float deckOcclusion;
attribute float skyCover;
attribute vec3 bakedLight;
varying float shelterAO;
varying vec3 indirectLight;
attribute vec4 paint;
attribute vec2 features;
varying vec3 P,C,M,detailPoint;
void main(){
 P=(modelMatrix*vec4(position,1.)).xyz;C=paint.rgb;M=vec3(features,floor(paint.a*255.+.5));
 indirectLight=bakedLight*bakedLight;
 shelterAO=skyCover;deckOcclusion=0.;
 vec2 yard=P.xz+vec2(263.,807.);
 if(abs(yard.x)<18.&&abs(yard.y)<11.){
  vec2 ao=textureLod(yanyuAO,(yard+24.)/64.,0.).gb;
  float h=P.y-towerLevel;
  vec2 weight=1.-smoothstep(vec2(.09),vec2(.65),abs(h-vec2(.022,5.53)));
  deckOcclusion=dot(ao,weight);
 }
 // Retain sub-centimetre bevels before adding the world translation.
 detailPoint=(M.z==45.||M.z==54.||M.z==55.||M.z==73.||M.z==77.||M.z==78.)?mat3(modelMatrix)*position:P;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
// SwiftShader compiles each pipeline on the CPU. Keep the photographic
// albedo, shadow and time of day without the per-material relief passes.
export const softwareSolidF=common+`
uniform sampler2D jinshanDetail,nanmuPhoto,shuixinPhoto,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto;
uniform highp sampler2DArray templePhotos;
varying vec3 P,C,M,detailPoint,indirectLight;
varying float shelterAO,deckOcclusion;
void main(){
 if(mirror>.5&&P.y<3.06-P.z*.00265)discard;
 vec3 n=normalize(cross(dFdx(detailPoint),dFdy(detailPoint)));
 vec3 base=C;
 float k=floor(M.z+.5);
 if(k==49.)base*=texture2D(jinshanDetail,M.xy).rgb;
 else if(k==53.)base*=texture2D(nanmuPhoto,M.xy).rgb;
 else if(k==54.||k==55.)base*=texture2D(shuixinPhoto,M.xy).rgb;
 else if(k==56.)base*=texture2D(yongyouPhoto,M.xy).rgb;
 else if(k==57.)base*=texture2D(putuoPhoto,M.xy).rgb;
 else if(k==58.)base*=texture2D(pulePhoto,M.xy).rgb;
 else if(k==59.)base*=texture2D(puningPhoto,M.xy).rgb;
 else if(k>=60.&&k<=70.&&k!=65.)base*=texture(templePhotos,vec3(M.x,1.-M.y,k<65.?k-60.:k-61.)).rgb;
 else if(k==77.)base=texture(templePhotos,vec3(M.x*.5,1.-M.y,10.)).rgb;
 else if(k==78.)base=texture(templePhotos,vec3(M.x,1.-M.y,11.)).rgb;
 else if(k==1.||k==2.)base=mix(C,vec3(.41,.49,.52),.37);
 base=mix(base,vec3(.902,.924,.94),snow()*.82*smoothstep(.28,.88,n.y));
 vec3 color=lighting(base,max(0.,dot(n,sun)),shadow(P+n*.48));
 color*=1.-.35*max(shelterAO,deckOcclusion);
 color+=base*min(indirectLight,vec3(.26))*(1.-night);
 if(k==15.||k==71.||k==72.)color+=vec3(1.,.59,.30)*lampLevel()*.5;
 gl_FragColor=vec4(haze(color,P),1.);
}
`;
export const solidF=common+palaceMaterials+localLamps+rockMaterial+gardenMaterials+terraceContact+palaceApproach+`
uniform sampler2D surface73,normal73,wetTex,relief,jinshanDetail,nanmuPhoto,shuixinPhoto,yongyouPhoto,putuoPhoto,pulePhoto,puningPhoto;
uniform highp sampler2DArray templePhotos;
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
vec3 materialGlint(vec3 n,vec3 v,float roughness,float strength,float sh){
 float rim=palaceFresnel(n,v),key=(1.-night)*(1.-.38*weather);
 float sheen=pow(max(0.,dot(n,normalize(sun+v))),mix(105.,8.,roughness));
 vec3 sky=palaceSky(n,v,roughness)*mix(vec3(.86,.93,1.),vec3(.78,.82,1.),lowSun);
 return strength*(sunlightTint()*(coat(n,sun,v,roughness)*2.2+vec3(sheen*.19))*key*sh+
  sky*rim*(.08+.22*(1.-roughness))*(1.-night*.84));
}
${yanyuMaterials}
varying float shelterAO;
varying vec3 indirectLight;
varying float deckOcclusion;
varying vec3 P,C,M,detailPoint;
void main(){
 if(mirror>.5&&P.y<3.06-P.z*.00265)discard;
 vec3 n=normalize(cross(dFdx(detailPoint),dFdy(detailPoint)));
 if(abs(M.z-77.)<.4){
  vec3 smoothN=(C*255.-128.)/127.;
  n=normalize(mix(n,smoothN,.79*smoothstep(.10,.72,dot(smoothN,n))));
 }
 bool column=yanyuColumn(M);
 if(abs(M.z-51.)<.4||column)n=pavilionPostNormal(P,n);
 bool court=abs(P.x+362.)<43.&&P.z> -69.&&P.z< -12.;
 float d=distance(cameraPosition,P);
 bool rockLocal=abs(M.z-48.)<.4&&abs(P.x-53.)<22.&&abs(P.z+856.)<25.;
 float rockClose=rockLocal?1.-smoothstep(28.,72.,d):0.;
 // Interpolate the existing shadow taps over close Shuixin tile faces.
 float tileClose=abs(M.z-55.)<.4&&M.y>.25&&M.y<.375?1.-smoothstep(3.,14.,d):0.;
 // Interpolate the existing four shadow taps over the flagstones.
 if((abs(M.z-54.)<.4||M.z>73.5||abs(M.z-39.)<.4)&&abs(P.x+263.)<26.&&abs(P.z+807.)<36.)
  tileClose=1.-smoothstep(12.,48.,d);
 float diffuse=max(0.,dot(n,sun)),sh=shadow(P+n*(court?.075:abs(M.z-48.)<.4?(rockLocal?.21:.34):mix(.48,.18,lakeShadow)),max(rockClose,tileClose),smoothstep(.75,.96,n.y));
 // Beyond the projected detail range use diffuse colour and aerial perspective.
 if(quality<1.5&&((mirror>.5&&d>180.)||d>2550.)&&night<.03&&dusk<.55){
  vec3 base=abs(M.z-77.)<.4?vec3(.42,.39,.32):C;
  if(M.z>.5&&M.z<2.5)base=mix(C,vec3(.41,.49,.52),.37);
  base=mix(base,vec3(.902,.924,.94),snow()*.82*smoothstep(.28,.88,n.y));
  gl_FragColor=vec4(haze(lighting(base,diffuse,sh),P),1.);
  return;
 }
 // Wenjin's raised courtyard pond is above the main river reflection plane.
 // Use a local sky reflection so it does not inherit the river's projection.
 if(abs(M.z-65.)<.4){
  vec2 p=P.xz;
  vec3 view=normalize(cameraPosition-P);
  float fade=1.-smoothstep(36.,195.,d);
  float wave=sin(dot(p,vec2(2.51,.81))+clockT*.60);
  float ripple=sin(dot(p,vec2(-3.28,6.4))-clockT*1.25);
  float swell=noise(p*.79+clockT*.062);
  vec3 tilt=normalize(vec3((wave*.047+ripple*.014)*fade,1.,(ripple*.018+(swell-.5)*.14)*fade));
  vec3 reflected=reflect(-view,tilt);
  vec3 sky=mix(air()*.66,vec3(.37,.48,.57)*(1.-night*.83),smoothstep(.12,.94,reflected.y));
  float fres=pow(1.-clamp(dot(tilt,view),0.,1.),4.);
  vec3 pond=C*(.53+.26*sh+.13*swell)*(1.-night*.82);
  pond=mix(pond,sky,.16+.58*fres);
  pond+=materialGlint(tilt,view,.255,.30,sh)*(1.-snow());
  pond=mix(pond,mix(vec3(.40,.53,.54),vec3(.79,.85,.86),swell)*(1.-night*.78),snow()*.88);
  gl_FragColor=vec4(haze(pond,P),1.);
  return;
 }
 vec3 albedo=C;
 vec3 emission=vec3(0.);
 float contact=0.;
 if(abs(M.z-78.)<.4){
  verandaSurface(detailPoint,M.xy,n,d,sh,albedo,contact,diffuse,emission);
 }else if(abs(M.z-77.)<.4){
  // One registered pair in layer 10. UVs stop short of the central seam.
  vec2 uv=vec2(M.x*.5,1.-M.y);
  vec3 rock=texture(templePhotos,vec3(uv,10.)).rgb;
  vec3 scan=texture(templePhotos,vec3(uv+vec2(.5,0.),10.)).rgb;
  float closeUp=1.-smoothstep(12.,48.,d);
  vec3 micro=reliefNormal(n,(scan.xy-.5)*vec2(1.04,.84)*closeUp,M.xy,detailPoint);
  float shelf=smoothstep(.12,.87,-n.y);
  float tide=P.y-(3.12-.00265*P.z);
  float film=max(wetness*(.38+.62*smoothstep(-.36,.67,n.y)),1.-smoothstep(.025,.39,tide+.072*noise(P.xz*7.)));
  float rough=clamp(.25+.72*scan.b-.31*film,.37,.94);
  float damp=smoothstep(.18,.72,noise(detailPoint.xz*1.4+detailPoint.y*.63));
  albedo=rock*vec3(.99,.992,.964)*(1.08-.18*film-.10*damp);
  contact=.24*shelf+.13*(1.-smoothstep(.12,.45,rock.g));
  diffuse=.085+.86*max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,.22+.25*film,sh);
 }else if(abs(M.z-75.)<.4){
  // Polar coordinates follow each cupped blade, including the notch.
  if(snow()>.32)discard;
  float r=length(M.xy),angle=atan(M.y,M.x+.00001);
  float vein=abs(sin(angle*7.+.24*sin(r*5.)));
  float width=max(.04,fwidth(vein));
  float ribs=(1.-smoothstep(.018,.095+width,vein))*smoothstep(.15,.32,r)
             *(1.-smoothstep(.09,.45,width));
  float dry=smoothstep(.62,.98,r)*autumn();
  albedo=mix(C,vec3(.65,.42,.19),autumn()*.39+.5*dry);
  albedo*=.71+.19*r+.22*ribs+.15*noise(P.xz*41.);
  albedo+=vec3(.08,.07,.027)*spring();
  contact=.16*(1.-r);
  diffuse=.19+.81*max(0.,dot(n,sun));
  emission+=materialGlint(n,normalize(cameraPosition-P),.48-.19*wetness,.42,sh);
 }else if(abs(M.z-76.)<.4){
  if(season<.55||season>1.48)discard;
  float open=smoothstep(.026,.103,P.y-(3.12-.00265*P.z));
  albedo*=mix(vec3(.87,.64,.63),vec3(1.,.97,.96),open);
  diffuse=.37+.54*abs(dot(n,sun));
  emission+=C*.052*(1.-night);
 }else if(abs(M.z-74.)<.4){
  // Leaf ribbons receive transmitted light on their reverse sides.
  float patchTone=noise(P.xz*2.3);
  albedo=C*mix(vec3(1.),vec3(1.18,1.12,.92),spring());
  albedo=mix(albedo,vec3(.61,.448,.203)*(.76+.28*patchTone),.71*autumn());
  albedo=mix(albedo,vec3(.53,.47,.33),.81*snow());
  albedo*=.89+.23*patchTone-.15*wetness;
  diffuse=.33+.55*abs(dot(n,sun));
  contact=.12;
 }else if(M.z>.5&&M.z<2.5){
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
  float lit=smoothstep(occupancy-.025,occupancy+.025,r)*pane*fade+.24*(1.-fade)*(1.-occupancy);
  float evening=sin(clockT*(.035+.017*district)+r*647.+bay*7.);
  lit*=mix(1.,smoothstep(-.94,-.76,evening),step(.4,night)*step(.33,r)*step(r,.51));
  float glow=1.-.56*step(.593,r)*step(r,.65)*smoothstep(.28,.66,.5+.5*sin(clockT*.071+r*743.));
  float curtains=smoothstep(.08,.32,uv.x)*smoothstep(.07,.31,1.-uv.x);
  float shade=smoothstep(.42,.49,uv.y+sin(uv.x*1.63+r*20.)*.09)*step(r,.77);
  float ceiling=exp(-9.*abs(uv.y-.72))*curtains;
  lit*=glow*(.9+.1*lamella)*mix(1.,.53+.38*curtains+.36*ceiling-.21*shade,fade);
  emission=mix(vec3(1.,.61,.286),vec3(.88,.915,1.),(office?.38:.08)+.27*step(.91,r))*lit*
  (.48+hash(floor(st+32.))*.63)*lampLevel();
 }else if(M.z>2.5&&M.z<3.5){
  emission=vec3(1.,.566,.224)*lampLevel()*.96;
 }else if((M.z>3.5&&M.z<4.5)||abs(M.z-48.)<.4||abs(M.z-52.)<.4){
  float footprint=max(length(dFdx(P)),length(dFdy(P)));
  vec3 micro=n;
  bool sectorStone=abs(M.z-52.)<.4;
  bool gardenStone=abs(M.z-48.)<.4||sectorStone;
  bool calibratedStone=gardenStone&&abs(P.x-53.)<23.&&abs(P.z+856.)<25.;
  float stoneRough=.91-.22*wetness;
  if(calibratedStone){
   if(sectorStone)albedo=westRockFinish(P,n,M.xy,C,footprint,d,micro,stoneRough,contact);
   else albedo=jinshanStoneFinish(P,n,C,footprint,d,micro,stoneRough,contact);
  }else{
  albedo=sandstone(P,n,C,footprint,gardenStone?.48:1.,micro);
  if(gardenStone){
   float age=noise(P.xz*.43+P.y*.13);
   float waterline=P.y-(3.12-.00265*P.z)+(age-.5)*.18;
   float damp=1.-smoothstep(-.06,.49,waterline);
   float sheltered=smoothstep(.25,.75,age)*(1.-smoothstep(.25,.79,n.y));
   albedo=mix(albedo,C*(.89+.12*age),.77);
   micro=normalize(mix(n,micro,.60));
   // One oblique bedding projection crosses adjacent rock faces without an
   // abrupt axis change at their shared edge.
   vec2 face=vec2(dot(P.xz,vec2(.79,.62)),P.y*.86+dot(P.xz,vec2(-.13,.17)));
   vec2 grainUV=face/vec2(.28,.35);
   vec3 grain=palaceSample(grainUV,vec2(.5));
   float nearRock=1.-smoothstep(37.,125.,d);
   albedo*=mix(1.,.965+.085*grain.b,nearRock);
   micro=reliefNormal(micro,(grain.xy-.5)*.105*nearRock,grainUV,P);
   float fracture=face.x*.53+.47*noise(face*vec2(.19,.37));
   float crack=(1.-smoothstep(.018,.067+min(.05,fwidth(fracture)*.5),abs(fract(fracture)-.5)))
    *(1.-smoothstep(.10,.51,fwidth(fracture)))*smoothstep(.39,.75,noise(face*.57));
   albedo*=1.-crack*.075;
   albedo*=1.-damp*vec3(.23,.18,.21);
   float moss=(1.-smoothstep(.12,.58,abs(waterline-.13)))*sheltered*(1.-snow());
   albedo=mix(albedo,vec3(.286,.312,.202),moss*.35);
   float shelteredMoss=sheltered*smoothstep(.48,.73,noise(face*.65))*smoothstep(.12,.58,n.y)*(1.-snow());
   albedo=mix(albedo,vec3(.341,.358,.230),shelteredMoss*.14);
   // Depth contact handles the joints between stones. A repeated dark stripe
   // at the same UV height made each individual block look moulded.
   contact=max(contact,.10*smoothstep(.09,.72,-n.y)*(1.-snow()*.45));
  }
  float grit=smoothstep(.43,.78,noise(P.xz*.51+P.y*.12));
  float ledge=smoothstep(.44,.83,n.y)*grit;
  albedo=mix(albedo,vec3(.379,.365,.229),ledge*(1.-snow())*.62);
  }
  diffuse=max(0.,dot(micro,sun));
  // Restrained fill within the Jinshan rock garden keeps the fractured shape
  // legible without making every small facet alternate between light and dark.
  float jinshanRock=gardenStone?(1.-smoothstep(16.,22.,abs(P.x-53.)))*(1.-smoothstep(17.,23.,abs(P.z+856.))):0.;
  diffuse=mix(diffuse,.055+.89*diffuse,jinshanRock*(1.-snow()*.45));
  emission+=materialGlint(micro,normalize(cameraPosition-P),stoneRough,calibratedStone?.25:.30,sh);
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
   albedo+=gold*vec3(.25,.175,.085)*sunlightTint()*sh*(1.-night);
  }
  albedo+=vec3(.26,.16,.044)*pow(groove,9.)*detail*sh;
  albedo+=vec3(.36,.24,.12)*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),46.)*sh;
  emission+=materialGlint(n,normalize(cameraPosition-P),C.r>C.b*1.55?.43:.72,.43,sh);
 }else if(abs(M.z-50.)<.4){
  vec2 pane=clamp(M.xy,0.,1.);
  float edge=min(min(pane.x,1.-pane.x),min(pane.y,1.-pane.y));
  float reveal=1.-smoothstep(.015,.15,edge);
  vec3 view=normalize(cameraPosition-P),r=reflect(-view,n);
  float sky=smoothstep(-.23,.74,r.y);
  float fres=.035+.19*pow(1.-max(0.,dot(n,view)),4.);
  // Muted daylight on an inset pane; an opaque recess keeps the depth/shadow
  // passes consistent and avoids a full facade of luminous black glass.
  albedo=C*(.46+.17*pane.y)*(1.-.24*reveal);
  albedo=mix(albedo,mix(vec3(.29,.36,.35),vec3(.61,.69,.71),sky),fres*(1.-night));
  float bay=hash(floor(P.xz*.61)+floor(P.y*.20));
  emission=mix(vec3(1.,.59,.30),vec3(1.,.72,.45),bay)*lampLevel()*(.29+.15*bay)*(1.-.48*reveal);
  emission+=materialGlint(n,view,.68,.12,sh);
 }else if(column){
  vec3 sampleColor=texture2D(jinshanDetail,M.xy).rgb;
  float fade=1.-smoothstep(27.,85.,d);
  albedo=mix(vec3(.56,.24,.21),sampleColor,fade);
  if(d<85.){
   vec3 micro;
   float rough,strength;
   // Integer cycles around the circumference keep the wood grain continuous.
   vec2 grain=vec2((M.x*1024.-776.5)*8./239.,(P.y-towerLevel)/1.48);
   albedo=yanyuPaint(P,n,albedo,grain,true,d,micro,rough,strength,contact);
   diffuse=max(0.,dot(micro,sun));
   vec3 view=normalize(cameraPosition-P);
   // Cool sky reflection on the curved surface even below the gallery.
   float sky=smoothstep(-.32,.92,dot(reflect(-view,micro),vec3(-.68,.19,.70)));
   emission+=(vec3(.047,.039,.037)*sky*strength*(1.-night)
              +materialGlint(micro,view,rough,strength,sh))*fade;
  }
 }else if(abs(M.z-49.)<.4){
  albedo=texture2D(jinshanDetail,M.xy).rgb*C;
  float detail=1.-smoothstep(24.,92.,d);
  vec2 grainUV=vec2(dot(P.xz,vec2(.78,.63)),P.y)/vec2(.38,.29);
  vec3 paintFilm=palaceSample(grainUV,vec2(0.,.5));
  vec3 micro=reliefNormal(n,(paintFilm.xy-.5)*.022*detail,grainUV,P);
  albedo*=1.+detail*.028*(paintFilm.b-.5);
  emission+=materialGlint(micro,normalize(cameraPosition-P),.78+.035*(paintFilm.b-.5),.17,sh);
  // The lower right corner of the Yanyu atlas contains the exposed
  // gable and its ceramic borders. Keep the warm eave fill off these.
  if(M.y<.18&&M.x>.176&&M.x<.791){
   tabletFinish(M.xy,P,n,d,sh,albedo,contact,diffuse,emission);
  }else if(M.x>.797&&M.y<.18){
   if(M.y<.125){
    vec2 course=vec2(P.z/.36,P.y/.095);
    vec2 footprint=fwidth(course);
    course.x+=.5*mod(floor(course.y),2.);
    vec2 seam=abs(fract(course)-.5);
    vec2 joints=smoothstep(vec2(.474,.44)-footprint*.42,vec2(.495)+footprint*.42,seam);
    float fade=1.-smoothstep(.21,.85,footprint.y);
    float mortar=max(joints.x,joints.y);
    albedo*=1.+fade*((hash(floor(course))-.5)*.117-.163*mortar);
    contact=.095*mortar*fade;
   }else{
    albedo*=vec3(.84,.87,.89)*(1.-wetness*.19);
   }
  }else if(M.y<.5){
   float gilt=smoothstep(.37,.7,albedo.r)*smoothstep(.28,.59,albedo.g);
   emission+=albedo*vec3(1.,.92,.84)*(.18*(1.-night)+.22*lampLevel());
   emission+=gilt*materialGlint(micro,normalize(cameraPosition-P),.43,.38,sh);
  }
 }else if(abs(M.z-73.)<.4){
  vec3 view=normalize(cameraPosition-P);
  float rim=palaceFresnel(n,view);
  // Polished grips, subtler gilt on the west skirt panels. Tarnish collects
  // along the recesses, leaving the raised edge and the grip centre brighter.
  vec2 uv=vec2(dot(P.xz-yanyuOrigin,vec2(.91,.78)),P.y-towerLevel);
  float detail=1.-smoothstep(4.,20.,d);
  float projection=P.z-yanyuOrigin.y;
  bool lock=abs(detailPoint.x)<.085&&uv.y>.999&&uv.y<1.13&&projection>5.36&&projection<5.46;
  bool westLeaf=abs(detailPoint.x-westLeafX)<westLeafHalf;
  float face=projection+(westLeaf?westLeafSetback:0.);
  bool leaf=(abs(detailPoint.x)<2.72||westLeaf)&&uv.y<1.18&&face>5.30&&face<5.35;
  // The little gilded carvings under the west grille are leaf over wood,
  // outside the polished handles and the west door hardware.
  bool corner=abs(P.x-yanyuOrigin.x+13.918)<.034&&abs(projection-7.46)<1.91&&
              uv.y>2.29&&uv.y<2.545;
  bool grip=projection>5.45&&!lock&&!corner;
  bool upperPull=uv.y>7.06&&uv.y<7.54&&projection>5.39&&projection<5.50;
  float gripCenter=upperPull?7.298:1.513;
  float polish=grip?1.-smoothstep(.04,.18,abs(uv.y-gripCenter)):rim+.16;
  float mottling=.36*noise(uv*23.)+.38*noise(uv*98.)+.26*noise(uv*341.);
  float oxide=smoothstep(.28,.84,mottling)*detail*(1.-.68*polish);
  vec3 gold=mix(C,vec3(.48,.32,.175),.42*oxide);
  float verdigris=smoothstep(.58,.87,mottling)*oxide*(1.-polish);
  gold=mix(gold,vec3(.231,.345,.277),verdigris*.54);
  vec3 reflected=reflect(-view,n);
  float sky=dot(reflected,vec3(-.58,.49,.65));
  float highlight=smoothstep(.54,.93,sky)*(.51+.49*polish);
  float recess=projection>5.37&&projection<5.445?(upperPull?.94:.79):1.;
  albedo=gold*(.66+.10*polish+.11*n.y)*recess;
  float gloss=.36+.26*oxide-.087*polish;
  float glintStrength=.94-.46*oxide;
  if(corner){
   float daylight=(1.-night)*(1.-.54*weather);
   float edge=1.-abs(n.x);
   float wear=mix(.98,.88+.20*mottling,detail);
   float reflection=smoothstep(-.65,.72,reflected.y);
   albedo=C*wear*(.82+.15*edge);
   emission=albedo*(daylight*(.14+.16*reflection+.12*edge)+.08*lampLevel());
   gloss=.49+.12*oxide;
   glintStrength=.45;
  }else{
   emission=gold*((.08+.23*rim+.115*lampLevel()+.066*polish)*recess
             +highlight*(.37-.19*oxide)*(1.-.84*night));
  }
  emission+=gold*materialGlint(n,view,gloss,glintStrength,sh);
  if(leaf||lock){
   // The line is gold leaf over lacquer. A broader, brighter reflection
   // runs across the small brass case while the older fittings stay dark.
   float daylight=(1.-night)*(1.-.54*weather);
   float bounce=smoothstep(-.58,.42,reflected.y+.33*reflected.x);
   float soft=.54+.36*bounce+.21*rim;
   float tool=noise(detailPoint.xy*vec2(165.,526.))-.5;
   if(leaf){
    albedo=mix(albedo,C*(.82+.11*tool),detail);
    emission=mix(emission,C*(.18*lampLevel()+daylight*.31*soft),detail);
   }else{
    float polished=smoothstep(.45,.78,C.r);
    albedo*=1.+.14*tool*detail;
    emission+=C*detail*(.15+.31*polished)*(daylight*soft+.39*lampLevel());
   }
  }
  if(upperPull)emission+=gold*(.09+.14*polish+.11*max(0.,n.y))*(1.-.58*night);
 }else if(abs(M.z-72.)<.4){
  // Yanyu's closed leaves. Use the inset UV for shadow falloff and continuous
  // facade coordinates for the reflected sky and pools of light behind them.
  vec2 uv=clamp(M.xy,0.,1.);
  vec2 gap=min(uv,1.-uv);
  float reveal=smoothstep(0.,.115,min(gap.x,2.6*gap.y));
  vec3 view=normalize(cameraPosition-P),r=reflect(-view,n);
  vec2 q=vec2(abs(n.x)>.65?P.z:P.x,P.y);
  float veil=noise(q*.57+vec2(r.x+r.z,r.y)*2.4);
  float sky=smoothstep(-.33,.54,r.y+.31*(veil-.5));
  float rim=pow(1.-clamp(dot(view,n),0.,1.),3.);
  float bounce=.065+.25*rim+.058*sky;
  albedo=mix(vec3(.25,.31,.29),C,.43)*(.62+.29*uv.y)*(.62+.38*reveal);
  emission=mix(vec3(.085,.17,.16),vec3(.52,.65,.72),sky)*bounce*(.6+.4*reveal)*(1.-.95*night);
  float room=smoothstep(.16,.59,C.r);
  float pool=.72+.36*noise(q*vec2(.68,.32));
  float core=1.-.67*pow(abs(uv.y-.44)*1.76,2.);
  emission+=mix(vec3(1.,.43,.15),vec3(1.,.65,.31),room)*lampLevel()
            *(.098+.59*room)*pool*core*(.44+.56*reveal);
  vec3 roomPoint=P-vec3(yanyuOrigin.x,towerLevel,yanyuOrigin.y);
  // Side casements above the brick aprons. Broken vertical highlights
  // and folds sit behind the bars, leaving the gilt door lights unchanged.
  if(abs(roomPoint.z-5.235)<.01&&abs(roomPoint.x)>2.72&&roomPoint.y<3.56){
   float detail=1.-smoothstep(11.,46.,d);
   float waist=1.-smoothstep(.018,.15,abs(roomPoint.y-2.392));
   float shade=1.-smoothstep(.01,.13,min(gap.x,1.6*gap.y));
   float fold=cos(uv.x*75.3982+.52*veil+.15*uv.y);
   float cloth=(.93-.12*fold+.12*(veil-.5))*(1.-.23*waist-.30*shade);
   vec2 trees=vec2(roomPoint.x*.71+r.x*2.5,r.y*3.6+roomPoint.y*.16);
   float grove=noise(trees)*.68+noise(trees*3.7)*.32;
   float horizon=smoothstep(-.1,.19,r.y+.67*(grove-.5));
   vec3 reflected=mix(vec3(.085,.16,.10),vec3(.48,.58,.65),horizon);
   albedo*=mix(1.,1.15*cloth,detail);
   emission=mix(emission,emission*cloth+reflected*(.085+.21*rim)*reveal*
                (1.-night)*(1.-.42*weather),detail);
  }
  if(abs(roomPoint.x-westLeafX)<westLeafHalf&&abs(roomPoint.z-5.235+westLeafSetback)<.01){
   float inner=smoothstep(.0,.19,min(gap.x,2.6*gap.y));
   float shade=.48+.39*inner;
   albedo*=shade;
   emission*=shade*(.85+.15*sky);
  }
  // The entrance transom is set behind a deeper rail than the leaves.
  // Keep the warm room visible at night through the carved openings.
  if(abs(roomPoint.x)<.91&&abs(roomPoint.z-5.235)<.01&&roomPoint.y>2.91&&roomPoint.y<3.58){
   float edge=min(.855-abs(roomPoint.x),.291-abs(roomPoint.y-3.245));
   float inset=smoothstep(.0,.105,edge);
   float reflection=smoothstep(.26,.76,sky)*(.035+.14*rim)*(1.-night);
   albedo*=.48+.24*inset;
   emission=emission*(.48+.29*inset)+vec3(.62,.79,.93)*reflection*inset;
  }
  if(galleryInterior(roomPoint)){
   albedo*=.27;
   emission=galleryPaper(uv,roomPoint,reveal);
   diffuse=0.;
  }
 }else if(abs(M.z-71.)<.4){
  // Recessed panes behind the individual rails of the Moon Island screens.
  vec3 view=normalize(cameraPosition-P),r=reflect(-view,n);
  float u=abs(n.x)>.65?P.z:P.x;
  vec2 q=vec2(u,P.y);
  float room=noise(P.xz*.48);
  float fleck=noise(q*.86+r.xy*4.3+r.zy*1.8);
  float sky=smoothstep(-.25,.65,r.y+.56*(fleck-.5));
  float high=smoothstep(5.7,8.45,P.y);
  float fresnel=.10+.42*pow(1.-abs(dot(n,view)),3.);
  albedo=C*(.72+.39*room);
  vec3 cloud=mix(vec3(.067,.137,.113),vec3(.48,.57,.65),sky);
  emission=cloud*(fresnel+.085*high)*(.73+.48*fleck)*(1.-.92*night);
  float shade=(.26+.71*room)*(.94-.235*high)*(.65+.48*noise(q*1.73));
  emission+=vec3(.94,.507,.207)*lampLevel()*shade*.77;
 }else if(abs(M.z-70.)<.4){
  bool giltPanel=M.y>.8333&&M.x>.375&&M.x<.5;
  bool carvedRail=M.y>.8333&&M.y<.9167&&M.x>.25&&M.x<.375;
  bool tile=M.y>.667&&M.x<.5&&!giltPanel&&!carvedRail;
  bool pavilionSign=M.x<.25&&M.y>.333&&M.y<.4454;
  bool pendant=M.x>.125&&M.x<.25&&M.y>.4454&&M.y<.667;
  bool northPaint=M.x>.25&&M.x<.5&&M.y<.5443&&(M.y>.4635||(M.y>.4141&&M.x>.40625));
  bool stone=M.y>.16927&&M.y<.667&&M.x<.5&&!pavilionSign&&!pendant&&!northPaint;
  bool plaque=pavilionSign||(M.y<.333&&M.x>.5)||(M.y<.667&&M.x>.709&&(M.x<.791||M.y>.46));
  vec2 grain=vec2(P.x+.26*P.z,P.y+.39*P.z)/vec2(.47,.35);
  float detail=1.-smoothstep(30.,137.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,9.)).rgb*C;
  albedo*=1.+.08*(noise(P.xz*.43+P.y*.27)-.5)+.07*detail*(fine.b-.5);
  albedo*=1.-wetness*(tile?.17:stone?.19:.06);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.047:stone?.084:.019),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.71:stone?.89:.65)-wetness*.08,tile?.22:stone?.10:.23,sh);
  bool post=M.y>.333&&M.y<.667&&M.x>.5&&M.x<.5703;
  if(post){
   float wrap=.5+.5*dot(n,vec3(.76,0.,.65));
   albedo*=.81+.41*wrap;
  }
  if(!tile&&!stone){
   float bounce=(.12+.11*(1.-sh))*(1.-night);
   emission+=albedo*vec3(1.,.84,.68)*(bounce+.19*lampLevel());
  }
  bool gateRelief=M.x>.5&&M.y>.66667&&M.y<.70833;
  if(gateRelief||pendant||giltPanel||northPaint||(M.x>.625&&M.x<.709&&M.y>.333&&M.y<.667)){
   float gilt=smoothstep(.31,.64,albedo.g);
   emission+=gilt*(albedo*.105+materialGlint(micro,normalize(cameraPosition-P),.45,.36,sh));
  }
  if(plaque)emission+=albedo*vec3(.33,.29,.24)*(.38+.62*lampLevel());
 }else if(abs(M.z-69.)<.4){
  bool tile=M.y>.667&&M.x<.50,stone=M.y<.333||(M.y>.333&&M.y<.667&&M.x>.25&&M.x<.50);
  vec2 grain=vec2(dot(P.xz,vec2(.94,.341)),P.y+dot(P.xz,vec2(-.14,.22)))/vec2(.55,.38);
  float detail=1.-smoothstep(33.,149.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.131+P.y*.195);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,8.)).rgb*C*(.955+.09*age+.056*(fine.b-.5)*detail);
  albedo*=1.-wetness*(tile?.15:stone?.18:.105);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.048:stone?.081:.022),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.73:stone?.90:.76)-wetness*.086,tile?.22:stone?.13:.21,sh);
 }else if(abs(M.z-68.)<.4){
  bool tile=M.y>.667&&M.x<.25;
  bool stone=(M.y>.667&&M.x>.25&&M.x<.50)||(M.y>.333&&M.y<.667&&M.x>.61)||(M.y<.333&&M.x<.25);
  bool chamber=M.y<.333&&M.x>=.25;
  vec2 grain=vec2(dot(P.xz,vec2(.96,.29)),P.y+dot(P.xz,vec2(-.15,.21)))/vec2(.54,.40);
  float detail=1.-smoothstep(36.,157.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.137+P.y*.194);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,7.)).rgb*C*(.951+.104*age+.064*(fine.b-.5)*detail);
  albedo*=1.-wetness*(tile?.14:stone?.16:chamber?0.:.10);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.047:stone?.079:.027),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.72:stone?.88:.74)-wetness*.081,tile?.23:stone?.13:.25,sh);
 }else if(abs(M.z-67.)<.4){
  bool tile=M.y>.667&&M.x<.25;
  bool stone=(M.y>.667&&M.x>.25&&M.x<.50)||(M.y>.333&&M.y<.667&&M.x>.25&&M.x<.50)||(M.y<.333&&M.x<.25);
  vec2 grain=vec2(dot(P.xz,vec2(.96,.292)),P.y+dot(P.xz,vec2(-.12,.19)))/vec2(.57,.43);
  float detail=1.-smoothstep(42.,174.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.127+P.y*.193);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,6.)).rgb*C*(.946+.106*age+.059*(fine.b-.5)*detail);
  albedo*=1.-wetness*(tile?.14:stone?.17:.11);
  float rainMark=noise(grain*vec2(1.72,.113));
  float streak=smoothstep(.46,.82,rainMark)*detail;
  albedo*=1.-streak*(stone?.15:tile?.097:.054)*(.48+.52*age);
  if(!tile&&!stone)emission+=albedo*vec3(1.,.76,.49)*(.074+.11*lampLevel())*detail*(1.-sh*diffuse);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.046:stone?.076:.029),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.69:stone?.89:.72)-wetness*.09,tile?.26:stone?.15:.25,sh);
 }else if(abs(M.z-66.)<.4){
  bool tile=M.y>.667&&M.x<.25;
  bool masonry=(M.y>.667&&M.x>.25&&M.x<.50)||(M.y>.333&&M.y<.667&&M.x>.25&&M.x<.50)||(M.x<.25&&M.y<.333);
  vec2 grain=vec2(dot(P.xz,vec2(.927,.375)),P.y+dot(P.xz,vec2(-.11,.26)))/vec2(.58,.45);
  float detail=1.-smoothstep(37.,152.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.147+P.y*.226);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,5.)).rgb*C*(.947+.093*age+.079*(fine.b-.5)*detail);
  albedo*=1.-wetness*(tile?.14:masonry?.17:.10);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.050:masonry?.083:.028),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.72:masonry?.89:.69)-wetness*.092,tile?.22:masonry?.13:.27,sh);
 }else if(abs(M.z-64.)<.4){
  bool tile=M.y>.667&&M.x<.25;
  bool masonry=(M.x>.53&&M.y<.667)||(M.x>.1875&&M.x<.375&&M.y<.432);
  vec2 grain=vec2(dot(P.xz,vec2(.94,.34)),P.y+dot(P.xz,vec2(-.13,.29)))/vec2(.66,.44);
  float detail=1.-smoothstep(41.,172.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.11+P.y*.202);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,4.)).rgb*C*(.96+.088*age+.058*(fine.b-.5)*detail);
  albedo*=1.-wetness*(tile?.09:.15);
  float exposure=smoothstep(.32,.81,age+.18*noise(grain*vec2(.76,.088)));
  albedo*=mix(vec3(1.),tile?vec3(.83,.90,.96):masonry?vec3(.86,.89,.81):vec3(.96,.88,.80),detail*exposure*.74);
  if(!masonry&&!tile)emission+=albedo*vec3(.97,.86,.71)*.09*(1.-sh)*detail*(1.-night);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(tile?.036:masonry?.066:.025),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(tile?.62:masonry?.89:.77)-wetness*.085,tile?.36:.17,sh);
 }else if(abs(M.z-63.)<.4){
  bool glaze=M.y>.667&&M.x<.50,stone=M.y<.333&&M.x<.75;
  vec2 grain=vec2(dot(P.xz,vec2(.91,.42)),P.y+dot(P.xz,vec2(-.18,.25)))/vec2(.64,.46);
  float nearDetail=1.-smoothstep(48.,175.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.099+P.y*.179);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,3.)).rgb*C*(.950+.098*age+.07*(fine.b-.5)*nearDetail);
  albedo*=1.-wetness*(glaze?.09:.15);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*nearDetail*(glaze?.041:stone?.079:.032),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(glaze?.53:stone?.89:.78)-wetness*.09;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,glaze?.62:.18,sh);
 }else if(abs(M.z-62.)<.4){
  bool glaze=M.y>.667, stone=M.y<.333&&M.x<.75;
  vec2 grain=vec2(dot(P.xz,vec2(.92,.39)),P.y+dot(P.xz,vec2(-.17,.28)))/vec2(.69,.48);
  float detail=1.-smoothstep(54.,192.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.097+P.y*.172);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,2.)).rgb*C*(.955+.091*age+.072*(fine.b-.5)*detail);
  albedo*=1.-wetness*(glaze?.095:.16);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(glaze?.041:stone?.08:.034),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(glaze?.52:stone?.89:.76)-wetness*.085;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,glaze?.56:.19,sh);
 }else if(abs(M.z-61.)<.4){
  bool glaze=M.x<.50&&M.y>.667, plaster=M.x<.25&&M.y>.333&&M.y<.667, stone=M.y<.333;
  vec2 grain=vec2(dot(P.xz,vec2(.89,.45)),P.y+dot(P.xz,vec2(-.16,.28)))/vec2(.71,.51);
  float detail=1.-smoothstep(62.,206.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.096+P.y*.183);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,1.)).rgb*C*(.951+.098*age+.074*(fine.b-.5)*detail);
  albedo*=1.-wetness*(glaze?.08:.15);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(glaze?.034:stone?.078:plaster?.063:.025),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(glaze?.472:stone||plaster?.88:.76)-wetness*.09;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,glaze?.49:.19,sh);
 }else if(abs(M.z-60.)<.4){
  bool copper=M.x<.50&&M.y>.667, gold=copper&&M.x<.25;
  bool plaster=M.x<.25&&M.y>.333&&M.y<.667, stone=M.x<.625&&M.y<.333;
  vec2 grain=vec2(dot(P.xz,vec2(.97,.24)),P.y+dot(P.xz,vec2(-.20,.27)))/vec2(.74,.57);
  float detail=1.-smoothstep(64.,210.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float cloud=noise(P.xz*.101+P.y*.231);
  albedo=texture(templePhotos,vec3(M.x,1.-M.y,0.)).rgb*C*(.954+.091*cloud+.072*(fine.b-.5)*detail);
  albedo*=1.-wetness*(copper?.09:stone?.16:.14);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(plaster?.066:stone?.092:.03),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(gold?.43:copper?.54:stone||plaster?.90:.75)-wetness*.079;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,gold?.76:copper?.55:.18,sh);
 }else if(abs(M.z-59.)<.4){
  bool glaze=M.x<.50&&M.y>.667, stone=M.y<.333;
  vec2 grain=vec2(dot(P.xz,vec2(.93,.37)),P.y+dot(P.xz,vec2(-.18,.21)))/vec2(.77,.48);
  float detail=1.-smoothstep(64.,224.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  float age=noise(P.xz*.077+P.y*.201);
  albedo=texture2D(puningPhoto,M.xy).rgb*C*(.96+.081*age+.076*(fine.b-.5)*detail);
  albedo*=1.-wetness*(glaze?.10:stone?.17:.13);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(glaze?.032:stone?.094:.027),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(glaze?.48:stone?.88:.76)-wetness*.085;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,glaze?.70:.19,sh);
 }else if(abs(M.z-58.)<.4){
  bool glaze=M.x<.50&&M.y>.667;
  bool stone=(M.x>.50&&M.y<.667&&M.y>.333)||M.y<.333;
  vec2 grain=vec2(dot(P.xz,vec2(.92,.39)),P.y+dot(P.xz,vec2(-.19,.25)))/vec2(.63,.44);
  float closeup=1.-smoothstep(56.,188.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  vec3 photo=texture2D(pulePhoto,M.xy).rgb;
  float age=noise(P.xz*.091+P.y*.176);
  albedo=photo*C*(.956+.084*age+.076*(fine.b-.5)*closeup)*(1.-(glaze?.09:.16)*wetness);
  vec3 micro=reliefNormal(n,(fine.xy-.5)*closeup*(glaze?.032:stone?.072:.026),grain,P);
  diffuse=max(0.,dot(micro,sun));
  float rough=(glaze?.47:stone?.89:.76)-wetness*.075;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,glaze?.67:.20,sh);
 }else if(abs(M.z-57.)<.4){
  bool copper=M.y>.75||M.y<.25, gilded=copper&&M.x<.50;
  bool plaster=M.y>.50&&M.y<.75&&M.x<.50;
  vec2 grain=vec2(dot(P.xz,vec2(.87,.49)),P.y+dot(P.xz,vec2(-.14,.29)))/vec2(.87,.53);
  float detail=1.-smoothstep(82.,240.,d);
  vec3 fine=palaceSample(grain,vec2(.5));
  vec3 photo=texture2D(putuoPhoto,M.xy).rgb;
  float age=noise(P.xz*.069+P.y*.103);
  albedo=photo*C*(.955+.089*age+.077*(fine.b-.5)*detail)*(1.-wetness*(copper?.10:.15));
  if(plaster)albedo*=.935+.107*noise(vec2(grain.x*.21,grain.y*.039));
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(plaster?.076:.035),grain,P);
  diffuse=max(0.,dot(micro,sun));
  // Thin gilding remains on raised areas. Dark patina pools in the seams.
  float patina=smoothstep(.47,.79,.62*age+.38*fine.b)*detail;
  if(copper){
   float sky=smoothstep(-.22,.67,reflect(normalize(P-cameraPosition),micro).y);
   albedo*=mix(vec3(1.),vec3(.82,.87,.78),patina);
   emission+=vec3(1.,.68,.27)*(gilded?.128:.035)*sky*sh*(1.-night)*(1.-patina);
  }
  float rough=(gilded?.38:copper?.68:.86)-wetness*.09+.085*patina;
  emission+=materialGlint(micro,normalize(cameraPosition-P),rough,gilded?.73:copper?.35:.20,sh);
 }else if(abs(M.z-56.)<.4){
  // A fixed oblique projection stays continuous on the diagonal faces.
  // Selecting the dominant normal axis can flip within a 2x2 pixel quad.
  vec2 face=vec2(dot(P.xz,vec2(.90,.43)),P.y+dot(P.xz,vec2(-.14,.30)));
  vec2 grain=face/vec2(.79,.51);
  vec3 fine=palaceSample(grain,vec2(.5));
  float detail=1.-smoothstep(51.,176.,d);
  bool glazed=M.x>.75&&M.y>.75;
  albedo=texture2D(yongyouPhoto,M.xy).rgb*C;
  albedo*=1.+(fine.b-.5)*detail*(glazed?.075:.155)-wetness*(glazed?.10:.17);
  if(!glazed&&M.y>.75){
   vec2 courses=vec2(face.x/.53,P.y/.244);
   courses.x+=.5*mod(floor(courses.y),2.);
   vec2 cell=abs(fract(courses)-.5);
   float seam=smoothstep(.445,.498,max(cell.x,cell.y));
   albedo*=1.-.12*seam*detail*(1.-smoothstep(.22,.85,fwidth(P.y)/.244));
  }
  vec3 micro=reliefNormal(n,(fine.xy-.5)*detail*(glazed?.055:.117),grain,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),(glazed?.58:.85)-wetness*.16,glazed?.37:.24,sh);
 }else if(M.z>53.5&&M.z<55.5){
  bool stone=M.z<54.5;
  // Painted wood and paving carry linear roughness in alpha. Keep the
  // surface opaque and share the existing atlas sample with the colour.
  vec4 scanned=texture2D(shuixinPhoto,M.xy);
  vec3 photographed=scanned.rgb;
  // The last two swatches on the ashlar row share the stop gate finish.
  bool gatework=!stone&&M.y>.071&&M.y<.15625&&M.x>.6875;
  bool iron=gatework&&M.x>.9375;
  // The first 336 atlas rows contain the paved walk and the shoe.
  // The gallery reuses flag and arris scans above the courtyard. Keep
  // its vertical faces free of paving joints and ground-level moss.
  bool galleryStone=stone&&abs(P.y-towerLevel-5.28)<.30&&
                    all(lessThan(abs(P.xz-yanyuOrigin),vec2(14.1,7.5)));
  bool paving=stone&&M.y>.8359375&&!galleryStone;
  // Isolate the three finial patches from the quay and paving response.
  bool finialStone=stone&&((M.x<.1875&&M.y>.25&&M.y<.3125)||
                          (M.x>.71875&&M.x<.828125&&M.y>.265625&&M.y<.3203125));
  bool masonry=galleryStone||(stone&&!paving&&!finialStone&&scanned.a<.95);
  bool shoe=paving&&M.x>.84375;
  bool columnStone=shoe&&all(lessThan(abs(P.xz-yanyuOrigin),vec2(13.7,7.1)));
  float footWet=0.;
  vec3 dp=detailPoint;
  // The two circular stamps, the water throw and the painted rafter
  // ends share a row. Keep their distinct clay and lacquer finishes.
  bool eave=!stone&&M.y>.3125&&M.y<.375;
  bool rosette=eave&&(M.x<.0625||(M.x>.234375&&M.x<.296875));
  bool stamp=rosette||(eave&&M.x<.140625);
  bool rafter=eave&&((M.x>.140625&&M.x<.1875)||(M.x>.296875&&M.x<.421875));
  bool clay=stamp||(!stone&&((M.x>.1875&&M.x<.234375&&M.y>.25&&M.y<.375)||
                       (M.x>.921875&&M.y>.547&&M.y<.625)));
  bool silk=!stone&&M.x>.125&&M.x<.25&&M.y>.5625&&M.y<.625;
  // The recessed paper, woodwork and painted reserves have separate
  // responses even though they share one colour / roughness sample.
  bool screenPaper=!stone&&M.x>.328125&&M.x<.4375&&M.y>.5625&&M.y<.625;
  bool sash=!stone&&M.x>.84375&&M.y>.4375&&M.y<.50;
  bool inlay=!stone&&((M.x>.84375&&M.y>.375&&M.y<.4375)||
                      (M.x>.50&&M.x<.75&&M.y>.6796875&&M.y<.75));
  bool lacquer=!stone&&!gatework&&!clay&&!silk&&!screenPaper&&scanned.a<.95;
  // The gilded fretwork, painted tongue and the two friezes share
  // roughness in alpha. Keep the plain far lattice and paifang separate.
  bool band=lacquer&&M.y>.79296875&&M.y<.8359375&&M.x>.8359375;
  bool eaveWood=lacquer&&M.x>.75&&M.y>.6796875&&M.y<.75;
  bool carving=lacquer&&M.y>.5&&M.y<.5625&&M.x>.4375&&M.x<.59375;
  bool paintedArm=lacquer&&M.y>.265625&&M.y<.3203125&&M.x>.828125&&M.x<.921875;
  bool frieze=lacquer&&M.x>.421875&&M.x<.75&&
              ((M.y>.5625&&M.y<.625)||(M.y>.3203125&&M.y<.375));
  bool ornament=inlay||band||carving||paintedArm||frieze||(lacquer&&M.y>.5&&M.y<.5625&&M.x>.59375&&M.x<.75);
  bool lattice=lacquer&&M.y>.8359375&&M.x>.84375;
  bool seat=!stone&&M.y>.625&&M.y<.680;
  bool shaft=!stone&&(M.y<.071||(M.y>.75&&M.y<.793&&M.x>.836));
  vec2 face=abs(n.y)>.67?dp.xz:vec2(abs(n.x)>abs(n.z)?dp.z:dp.x,dp.y);
  // The bevel turns through multiple projection axes within a few pixels.
  // Use continuous UVs across it to keep normal derivatives stable.
  vec2 grain=finialStone?M.xy*vec2(8.,12.):screenPaper||sash||inlay||silk||eaveWood||clay||rafter?M.xy*vec2(7.,6.):seat||shaft||lattice||paving||masonry?M.xy*vec2(4.,7.):face/(stone?vec2(.43,.36):vec2(.62,.37));
  vec3 fine=palaceSample(grain,stone?vec2(.5):vec2(0.,.5));
  float detail=1.-smoothstep(44.,142.,d);
  if(detail>0.&&!columnStone&&(shaft||band||seat||shoe||lattice||(stone&&n.y>.8))){
   vec4 post=shuixinPost(P);
   float radius=length(post.xy);
   if((shaft||band)&&radius>.14&&radius<.21){
    vec3 radial=normalize(vec3(post.x,.0015,post.y));
    n=normalize(mix(n,radial,.92*detail));
    footWet=(1.-smoothstep(.075,.45,post.z))*detail;
    contact=.16*(1.-smoothstep(.075,.16,post.z));
   }
   if(seat)contact=.22*(1.-smoothstep(.17,.29,radius));
   if(lattice){
    float under=smoothstep(.30,.44,post.z);
    contact=detail*(.18*under+.21*(1.-smoothstep(.16,.28,radius)));
   }
   if(shoe){
    float neck=1.-smoothstep(.181,.27,radius);
    contact=(.28*neck+.22*(1.-smoothstep(.0,.023,post.z)))*detail;
   }else if(stone&&abs(post.z)<.04){
    contact=.32*(1.-smoothstep(0.,.125,post.w))*detail;
   }
  }
  float tide=P.y-(3.12-.00265*P.z);
  float stain=stone&&tide<.81?noise(face*vec2(2.1,3.8))-.5:0.;
  float damp=stone?max(wetness*.58,1.-smoothstep(.06,.52,tide+stain*.34)):wetness*.24;
  albedo=photographed*C*(.985+detail*(fine.b-.5)*(stone?.15:.08))*(1.-damp*(stone?.24:.10));
  float amplitude=galleryStone?.065:stone?.13:rafter?.016:rosette?.021:clay?.062:(seat||shaft)?.024:.045;
  vec3 micro=reliefNormal(n,(fine.xy-.5)*amplitude*detail,grain,dp);
  diffuse=max(0.,dot(micro,sun));
  if(finialStone||silk||clay||rafter||lacquer||paving||masonry||gatework){
   // Recover the finer impression from the filtered photograph. Limit
   // the slope at UV seams and fade it before the motif falls below a pixel.
   float relief=dot(photographed,vec3(.26,.62,.12));
   if(silk)relief+=.22*scanned.a;
   if(gatework)relief-=.16*scanned.a;
   if(clay)relief-=.26*scanned.a;
   if(lacquer)relief-=.44*scanned.a;
   if(paving||masonry||finialStone)relief-=.21*scanned.a;
   vec3 dx=dFdx(dp),dy=dFdy(dp);
   vec3 sx=cross(dy,n),sy=cross(n,dx);
   float scale=(finialStone?.00127:iron?.00058:gatework?.0027:stamp?.0032:clay?.00165:galleryStone?.00105:masonry?.0032:paving?.0021:lattice?.00052:carving?.0024:ornament?.00107:lacquer?.00145:.00052)*(1.-smoothstep(3.,16.,d));
   vec3 slope=(sx*dFdx(relief)+sy*dFdy(relief))/max(1.e-10,dot(dx,sx));
   micro=normalize(micro-clamp(slope*scale,vec3(-.19),vec3(.19)));
   diffuse=max(0.,dot(micro,sun));
   if(rafter)emission+=albedo*vec3(1.,.77,.52)*(.052*(1.-night)+.035*lampLevel())*detail;
  }
  if(masonry&&tide<.81){
   // Keep growth discontinuous on the lowest blocks. Moisture follows
   // the lake plane, not the UV direction of the channel returns.
   float ledge=tide+.105*stain+.038*(fine.b-.5);
   float colony=noise(P.xz*1.46+stain*.38);
   float rim=1.-smoothstep(.0,.16,abs(ledge-.05));
   float growth=smoothstep(.34,.78,colony+stain*.63+.22*rim)*(1.-snow());
   float moss=smoothstep(.005,.12,photographed.g-photographed.r+.025);
   // Expose the ochre substrate in the gaps between damp colonies.
   float value=dot(albedo,vec3(.25,.62,.13));
   vec3 exposed=value*vec3(1.37,1.16,.92);
   albedo=mix(albedo,exposed,(1.-growth)*(.28+.63*moss)*rim);
   albedo*=mix(vec3(1.),vec3(.85,1.035,.78),growth*rim);
   contact=max(contact,.17*(1.-smoothstep(.005,.088,ledge))*detail);
  }else if(stone&&tide<.81){
   float lichen=smoothstep(.13,.36,stain)*(1.-smoothstep(.11,.45,abs(tide-.19)));
   albedo=mix(albedo,vec3(.19,.213,.102),lichen*.37*(1.-snow()));
  }
  if(abs(P.x+115.)<45.&&abs(P.z+799.)<11.){
   float foot=1.-smoothstep(.23,2.31,tide);
   float light=.56+.44*noise(P.zy*vec2(3.,6.)+clockT*.36);
   emission+=albedo*vec3(.36,.76,.88)*light*foot*.18*(1.-night)*(1.-snow());
   if(masonry)contact=max(contact,.26*foot*(1.-smoothstep(.12,.51,tide)));
  }
  // Filter the return from the light paving under the three lower roofs.
  // Only the painted architrave and fretwork UV strips receive it.
  bool tie=!stone&&((M.y>.68&&M.y<.75&&M.x<.5)||
                    (M.y>.50&&M.y<.5625&&M.x<.75));
  if(tie||ornament){
   float warm=(1.-night)*(1.-weather*.45)*(.036+.078*(1.-sh*diffuse));
   emission+=albedo*vec3(1.,.88,.70)*(warm+.041*lampLevel())*detail;
  }
  if(clay){
   // Porous clay stays matte when dry. Grazing rain darkens the exposed
   // shoulders, while the sheltered seals pick up less water.
   float rain=wetness*(stamp?.46:.86);
   float patina=smoothstep(.36,.82,noise(dp.xz*2.2+dp.y*.71));
   // Let the sky tint exposed grey barrels while the ochre seals stay warm.
   if(!stamp)albedo*=mix(vec3(1.),vec3(.91,.94,.99),detail);
   albedo*=1.-.22*rain-.078*detail*patina;
   albedo=mix(albedo,albedo*vec3(.89,1.,.82),detail*patina*.19*(1.-snow()));
  }
  float gloss=rafter?.57:clay?.83-wetness*(stamp?.13:.32):stone?.85-.31*damp:(seat?.43:shaft?.55:tie?.59:.70)-.06*damp;
  if(screenPaper){
   // Contact shadows under the raised grille are baked into the fibre.
   // Smooth variation between bays avoids a single glowing strip at night.
   float centre=1.-smoothstep(.20,1.,abs(M.y-.59375)*39.77);
   float room=.87+.13*sin(1.84*P.x+.86*P.z);
   float transmission=(.55+.45*centre)*room*lampLevel();
   gloss=mix(.76,scanned.a,detail);
   emission+=albedo*vec3(1.,.85,.64)*.19*(1.-night)*(1.-.43*weather);
   emission+=albedo*albedo*vec3(1.,.57,.22)*transmission;
  }
  if(silk){
   // Each of the twelve panels has its own UV island. Reduce transmission
   // at the seams and under the brass bands, retaining the damask in shadow.
   vec2 panel=abs((M.xy-vec2(.1875,.59375))*vec2(17.73,39.77));
   float core=(1.-smoothstep(.16,1.,panel.x))*(1.-.53*smoothstep(.48,1.,panel.y));
   float weave=smoothstep(.13,.42,photographed.g);
   gloss=mix(.66,scanned.a,detail);
   emission+=albedo*vec3(1.,.80,.58)*.19*(1.-night);
   vec3 transmitted=mix(vec3(.78,.147,.027),vec3(1.,.49,.123),weave);
   emission+=transmitted*lampLevel()*(.38+.61*core)*(.61+.43*photographed.r);
  }
  if(clay){
   float soaked=wetness*(stamp?.125:.225+.117*max(0.,micro.y));
   gloss=mix(gloss,clamp(scanned.a-soaked,.34,.94),detail);
   if(stamp)emission+=albedo*vec3(1.,.88,.72)*.052*(1.-night)*detail;
  }
  if(finialStone){
   float exposed=smoothstep(-.28,.72,micro.y);
   float film=wetness*(.29+.71*exposed);
   gloss=mix(gloss,clamp(scanned.a-.265*film,.32,.93),detail);
   albedo*=1.-.12*film*detail;
   float sky=(1.-night)*(1.-.47*weather);
   emission+=albedo*vec3(.85,.90,1.)*.072*sky*(1.-diffuse*sh)*detail;
  }
  if(masonry){
   gloss=mix(gloss,clamp(scanned.a-.15*damp,.32,.93),detail);
   // A soft return from the surface reaches the shaded sides of the gate.
   float bounce=(1.-smoothstep(.08,1.35,tide))*(1.-night)*(1.-.72*weather);
   emission+=albedo*vec3(.71,.92,.83)*.092*bounce*detail;
  }
  if(galleryStone){
   yanyuFascia(P,n,scanned.a,detail,gloss,contact,albedo,emission);
  }
  if(paving){
   // The pavers occupy a 288 x 336 grid. Fade the narrow recessed
   // joint with distance, avoiding a second dark border in the far mesh.
   float joint=0.;
   if(!shoe){
    vec2 cell=fract(vec2(M.x,1.-M.y)*2048./vec2(288.,336.));
    vec2 edge=min(cell,1.-cell)*vec2(288.,336.);
    joint=(1.-smoothstep(12.,22.,min(edge.x,edge.y)))*(1.-smoothstep(7.,29.,d));
    contact=max(contact,.24*joint);
   }
   gloss=mix(gloss,clamp(scanned.a-.23*wetness-.06*wetness*joint,.37,.94),detail);
   albedo*=1.-wetness*(.045+.12*joint)*detail;
   if(columnStone){
    yanyuColumnStone(dp,n,fine.b,detail,gloss,contact,albedo,emission);
   }else if(!shoe&&all(lessThan(abs(P.xz-yanyuOrigin),vec2(19.,20.)))){
    yanyuPaving(P,n,joint,detail,gloss,contact,albedo,emission);
   }
  }
  if(lacquer){
   // Rain beads on the seat and darkens the end grain near the plinth.
   float film=wetness*(seat?.86:shaft?.38+.51*footWet:.21);
   gloss=mix(gloss,clamp(scanned.a-.19*film,.24,.88),detail);
   albedo*=1.-(.053+.085*footWet)*film*detail;
   if(sash||inlay){
    float bounce=.13*(1.-night)*(1.-.5*weather);
    emission+=albedo*vec3(1.,.79,.51)*detail*(bounce+(sash?.18:.084)*lampLevel());
   }
   if(shaft||band||eaveWood||sash){
    // The open sides of the gallery give a broad moving reflection,
    // strongest on polished shafts and weakest on dry rafter undersides.
    vec3 reflected=reflect(normalize(P-cameraPosition),micro);
    float daylight=(1.-night)*(1.-.55*weather);
    float opening=smoothstep(-.16,.36,reflected.y);
    float strip=pow(abs(dot(reflected.xz,vec2(.83205,.55470))),8.);
    float coat=(1.-gloss)*detail*(shaft?.125:band?.086:.032);
    emission+=vec3(.82,.91,1.)*coat*(.13+.46*opening+.69*strip)*daylight;
    if(eaveWood)emission+=albedo*vec3(1.,.82,.60)*(.12*daylight+.04*lampLevel())*detail;
   }
   if(ornament){
    // Burnished strokes reflect light from the open side of the gallery.
    // Sample the existing pigment and roughness, without another texture.
    float gilding=smoothstep(.08,.34,photographed.r-photographed.b)*(1.-smoothstep(.46,.66,scanned.a));
    float rake=1.-abs(dot(micro,normalize(cameraPosition-P)));
    float sky=(1.-night)*(1.-.56*weather);
    emission+=vec3(1.,.72,.37)*gilding*detail*(.032+.083*rake)*(.63*lampLevel()+sky);
   }
   if(shaft||seat||lattice){
    float bounce=(.07+.073*(1.-diffuse*sh))*(1.-night)*(1.-weather*.36)+.05*lampLevel();
    emission+=albedo*vec3(1.,.84,.65)*bounce*detail*(1.-.52*footWet);
   }
  }
  if(gatework){
   float soak=(1.-smoothstep(.025,.275,tide+.068*(fine.b-.5)))*detail;
   float oxide=iron?smoothstep(.023,.16,photographed.r-photographed.b):0.;
   gloss=mix(gloss,clamp(scanned.a-.17*soak-.077*wetness,.28,.92),detail);
   albedo*=1.-soak*(iron?.13:.31);
   // Local return from the sky reflected under the lintel.
   float bounce=(1.-night)*(1.-.62*weather)*(1.-smoothstep(.55,1.45,tide));
   emission+=albedo*vec3(.86,.95,1.)*(.16+.09*soak)*bounce*detail;
   if(iron){
    // Light from the mouth grazes the strap shoulders and rivet heads.
    vec3 view=normalize(cameraPosition-P);
    float sky=smoothstep(.08,.85,reflect(-view,micro).y);
    float edge=smoothstep(.04,.65,micro.y);
    float returnLight=(.043*edge+.078*sky)*(.99-.56*oxide);
    emission+=vec3(.84,.91,1.)*returnLight*bounce*detail;
    albedo*=1.-.29*smoothstep(.08,.69,-micro.y)*detail;
    emission+=materialGlint(micro,view,gloss,.55*(1.-oxide),sh);
   }else{
    // Grain follows the length of each photographed board, including
    // the vertical guide rebates. Filter it out beyond arm's reach.
    vec2 fibres=M.xy*vec2(182.,2550.);
    float clarity=(1.-smoothstep(1.25,5.,d))*(1.-smoothstep(.42,1.4,fwidth(fibres.y)));
    float grainLine=noise(fibres+vec2(.0,1.8*noise(fibres*.045)));
    albedo*=1.+.27*(grainLine-.5)*clarity;
   }
  }
  emission+=materialGlint(micro,normalize(cameraPosition-P),gloss,stone?.30:seat?.62:shaft?.48:.23,sh);
 }else if(M.z>41.5&&M.z<52.5){
  if(d<178.){
   vec3 micro;
   float rough,strength;
   float finishFade=1.-smoothstep(128.,178.,d);
   vec3 rail=P-vec3(yanyuOrigin.x,towerLevel,yanyuOrigin.y);
   vec3 crest=rail-vec3(-15.18,4.12,7.46);
   if(abs(M.z-45.)<.4&&abs(crest.x)<.14&&abs(crest.y)<.23&&abs(crest.z)<2.59){
    // Keep the clay grain continuous across the 45-degree crest facets.
    // Choosing an axis from the screen normal here made adjacent pixels
    // alternate UV projections and produced black flecks along the ridge.
    vec2 st=vec2(detailPoint.z,detailPoint.x+.54*detailPoint.y)/.38;
    vec3 clay=palaceSample(st,vec2(.5));
    float age=noise(crest.xz*2.48);
    albedo=C*(.98+.16*(clay.b-.5)+.11*(age-.5)-.18*wetness);
    micro=reliefNormal(n,(clay.xy-.5)*.073*finishFade,st,detailPoint);
    strength=.34;
    rough=.79-.16*wetness;
    contact=.11*smoothstep(.06,.14,-crest.y);
   }else if(M.z<43.5&&C.r>C.g*1.34&&all(lessThan(abs(P.xz-yanyuOrigin),vec2(14.5,8.8)))){
    float along=abs(n.z)>abs(n.x)?P.x:P.z;
    vec2 grain=(M.z<42.5?vec2(along,P.y):vec2(P.y,along))/vec2(.32,1.69);
    albedo=mix(C,yanyuPaint(P,n,C,grain,false,d,micro,rough,strength,contact),finishFade);
   }else{
    albedo=mix(C,gardenFinish(detailPoint,n,C,M.xy,M.z,d,micro,rough,contact,strength),finishFade);
   }
   // Polished arrises on the ink-coloured returns catch light from the lake.
   vec3 casing=rail-vec3(-16.42,${westWindow.centre},7.46);
   if(abs(M.z-43.)<.4&&abs(casing.x)<.16&&abs(casing.y)<${westWindow.halfHeight}&&abs(abs(casing.z)-1.02)<${westWindow.halfWidth}){
    float ridge=smoothstep(.116,.149,abs(casing.x));
    float wear=.57+.43*noise(vec2(casing.z,casing.y)*27.);
    albedo*=1.+.17*ridge*wear;
    rough=mix(rough,.41,.7*ridge);
    strength+=.19*ridge;
    emission+=albedo*vec3(.68,.85,.91)*(.09+.21*ridge)*(1.-night)*(.9-.38*weather);
   }
   // Continuous grain across the chamfers of the Yanyu stone balustrade.
   // Axis projections can alternate on a 45 degree edge at walking distance.
   if(abs(M.z-45.)<.4&&rail.y>0.&&rail.y<1.18&&
      (abs(rail.x+16.91)<.22||abs(abs(rail.z)-9.9)<.22)){
    vec2 grain=vec2(dot(detailPoint.xz,vec2(.81,.61)),detailPoint.y+.23*detailPoint.z)/.39;
    vec3 grit=palaceSample(grain,vec2(.5));
    float fresh=1.-smoothstep(17.,63.,d);
    float age=noise(rail.xz*.82+rail.y*.91);
    float wash=smoothstep(.44,.91,age)*(.44+.56*(1.-smoothstep(.07,.54,rail.y)));
    float edge=1.-smoothstep(.05,.22,rail.y);
    albedo=C*(.92+.12*(grit.b-.5)*fresh+.09*age)*vec3(.98,.953,.928);
    albedo*=1.-wash*vec3(.16,.133,.11)-wetness*.14;
    contact=.16*edge+.11*smoothstep(.18,.77,-n.y);
    micro=normalize(n+vec3(grit.x-.5,grit.y-.5,grit.x-.5)*.057*fresh);
    rough=.84-.16*wetness;
    strength=.27;
   }
   if(M.z>43.5&&n.y>.46)contact=max(contact,terracePostContact(P));
   contact*=finishFade;
   diffuse=mix(diffuse,max(0.,dot(micro,sun)),finishFade);
   emission+=materialGlint(micro,normalize(cameraPosition-P),clamp(rough,.25,.97),strength,sh)*finishFade;
  }
 }else if(M.z>37.5&&M.z<40.5){
  vec2 repeat=(abs(n.y)>.6?P.xz:vec2(abs(n.x)>.6?P.z:P.x,P.y))/.65;
  vec3 grain=palaceSample(repeat,vec2(.5));
  float age=noise(P.xz*.76)*.58+noise(P.xz*3.17)*.42;
  if(M.z<38.5){
   vec2 q=abs(M.xy-.5);
   float edge=smoothstep(.38,.5,max(q.x,q.y));
   float track=1.-smoothstep(1.02,4.6,abs(P.x+362.+.55*sin(P.z*.2)));
   float polish=track*smoothstep(.25,.74,age)*smoothstep(.49,.89,n.y);
   float abrasion=smoothstep(.38,.73,age);
   albedo*=.79+.40*grain.b+age*.16;
   albedo=mix(albedo,vec3(.29,.31,.23),.24*abrasion*smoothstep(.35,.7,grain.b));
   albedo*=1.-.085*edge-.20*wetness;
   albedo=mix(albedo,albedo*vec3(1.15,1.13,1.09),.56*polish);
   emission+=vec3(.075,.072,.061)*polish*sh*(1.-night);
   vec3 micro=reliefNormal(n,(grain.xy-.5)*.19,repeat,P);
   diffuse=max(0.,dot(micro,sun));
  }else if(M.z<39.5){
   if(abs(P.x-53.)<25.&&abs(P.z+856.)<31.){
    float cover=jinshanSoilCover(P.xz);
    float grain=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
    if(grain>cover)discard;
   }
   albedo*=.60+.54*grain.b+.39*age-.19*wetness;
   if((abs(P.x+258.)<43.&&abs(P.z+796.)<59.)||(abs(P.x-53.)<25.&&abs(P.z+856.)<31.)){
    float soilPatch=noise(P.xz*.31),green=smoothstep(.25,.76,soilPatch);
    vec3 earth=mix(vec3(.294,.269,.191),vec3(.345,.381,.227),green);
    earth=mix(earth,earth*vec3(1.07,1.10,.91),spring());
    earth=mix(earth,vec3(.386,.326,.208),autumn()*.54);
    earth=mix(earth,vec3(.83,.86,.87),snow()*.87);
    albedo=mix(albedo,earth,.71)*(1.-wetness*.12);
    // Match the soft terrain normal on the rolled grass shoulder.
    // Keep the brighter mottled tips above the darker, damp root mat.
    if(abs(P.x+272.)<8.&&abs(P.z+786.)<14.){
     float blades=noise(P.xz*vec2(28.,47.))-.5;
     float patchiness=noise(P.xz*4.3);
     float turf=smoothstep(.25,.69,.54*patchiness+.46*age+.25*blades);
     vec3 sod=mix(vec3(.38,.33,.213),vec3(.368,.458,.233),turf);
     sod*=1.+.40*blades+.21*(patchiness-.5)-.13*wetness;
     sod*=mix(vec3(1.),vec3(1.31,.94,.72),autumn());
     albedo=mix(albedo,sod,.86*(1.-snow()));
     diffuse=mix(diffuse,max(0.,sun.y),.82);
    }
   }
  }else{
   float level=P.y-(3.12-.00265*P.z);
   float tide=level+(age-.5)*.25;
   float damp=1.-smoothstep(-.08,.62,tide);
   float algae=(1.-smoothstep(.06,.44,abs(tide-.14)))*smoothstep(.44,.77,age)*(.87-.66*snow());
   albedo*=.77+.41*grain.b+.19*age;
   albedo=mix(albedo*.97,albedo*vec3(.62,.69,.62),damp*.76);
   albedo=mix(albedo,vec3(.294,.323,.218),algae*.42);
   vec3 micro=reliefNormal(n,(grain.xy-.5)*.29,repeat,P);
   diffuse=max(0.,dot(micro,sun));
   emission+=materialGlint(micro,normalize(cameraPosition-P),.86-.24*damp,.28,sh);
  }
 }else if(M.z>18.5){
  vec3 view=normalize(cameraPosition-P),micro=n;
  float u=abs(n.x)>abs(n.z)?P.z:P.x;
  vec2 uv=abs(n.y)>.7?P.xz:vec2(u,P.y);
  float nearDetail=1.-smoothstep(34.,120.,d);
  float roughness=.72;
  bool photo=abs(M.z-53.)<.4;
  bool interior=photo?abs(P.z+54.)<8.75:(M.z>20.5&&M.z<27.5)||(M.z>31.5&&M.z<33.5)||M.z>35.5;
  bool fabric=abs(M.z-24.)<.5;
  bool metal=abs(M.z-25.)<.5;
  bool ceramic=abs(M.z-27.)<.5||abs(M.z-36.)<.5;
  bool paper=abs(M.z-26.)<.5;
  bool screen=abs(M.z-41.)<.5;
  interior=interior||screen;
  if(photo){
   albedo=texture2D(nanmuPhoto,M.xy).rgb*C;
   roughness=.77;
   if(M.x<.50&&M.y>.50){
    roughness=.65;
    albedo*=1.16;
   }
  }else if(M.z>34.5&&M.z<35.5){
   // Clay roof, with a curved profile across each tile and a lip at the overlap.
   vec2 cell=floor(M.xy);
   vec2 uvTile=M.xy+vec2(0.,.06*hash(vec2(cell.x,4.)));
   vec2 t=fract(uvTile)-vec2(.5,0.);
   float fadeAcross=1.-smoothstep(.14,.64,fwidth(M.x));
   float fadeAlong=1.-smoothstep(.12,.62,fwidth(M.y));
   float variant=mix(.5,hash(cell),min(fadeAcross,fadeAlong));
   float cap=exp(-10.*t.x*t.x);
   float lap=1.-smoothstep(.013,.168+min(fwidth(uvTile.y)*.35,.06),t.y);
   float trough=smoothstep(.26,.49,abs(t.x))*fadeAcross;
   vec3 tile=palaceSample(uvTile*.57,vec2(0.));
   albedo*=1.09+.23*(tile.b-.5)+.08*noise(P.xz*.13);
   albedo*=mix(1.,.91+.12*cap+.023*variant,fadeAcross)*mix(1.,1.-lap*.085,fadeAlong);
   contact=.065*trough+.105*lap*fadeAlong;
   albedo=mix(albedo,albedo*vec3(.87,.92,.81),smoothstep(.39,.83,noise(P.xz*.31))*.27);
   vec2 slope=vec2(-.36*t.x*cap*fadeAcross,.033*(1.-4.1*lap)*fadeAlong);
   micro=reliefNormal(n,slope+(tile.xy-.5)*.17*nearDetail,M.xy,P);
   roughness=mix(.88,.61,cap*.66+variant*.18)-wetness*.17;
   albedo*=1.-wetness*.25;
   // Kiln flash follows each convex nose. Wet channels collect lichen;
   // the dry crown of the same tile catches a narrower reflection.
   float drainage=trough*(.36+.64*smoothstep(.34,.71,noise(P.xz*.77)));
   float lip=smoothstep(.88,.986,t.y)*fadeAlong;
   albedo*=1.+lip*.135*(.65+.35*variant)-.13*drainage;
   albedo=mix(albedo,albedo*vec3(.68,.89,.57),drainage*(.46+.22*wetness));
   roughness=clamp(roughness+.074*drainage-.08*cap*fadeAcross,.37,.94);
   // West walk of Yanyu 3. Follow the actual lip rows in the mesh.
   // Dry ceramic crowns bleach faster than the sheltered drainage channels.
   vec2 westRoof=P.xz-yanyuOrigin-vec2(-15.18,7.46);
   if(abs(westRoof.x)<1.68&&abs(westRoof.y)<2.45&&abs(P.y-towerLevel-3.8)<.47){
    float cloud=noise(P.xz*1.65);
    float fired=(variant-.5)*.32+(cloud-.5)*.26;
    float mineral=smoothstep(.37,.78,.62*cloud+.38*tile.b);
    float damp=trough*(.38+.62*wetness);
    float clayEdge=smoothstep(.81,.97,t.y)*fadeAlong;
    albedo*=vec3(1.09,1.105,1.08)*(1.+fired+.11*mineral+.075*clayEdge);
    albedo*=mix(vec3(1.),vec3(.74,.80,.70),damp);
    contact+=.12*clayEdge+.08*trough;
    roughness=clamp(.84-.13*cap+.055*mineral-wetness*(.12+.14*trough),.43,.93);
   }
   // Alternate the washed caps and damp channels of the main roll roof.
   if(abs(P.x-yanyuOrigin.x)<15.16&&abs(P.z-yanyuOrigin.y)<8.86&&P.y-towerLevel>10.85){
    float runoff=noise(vec2(cell.x*.39,uvTile.y*.108));
    float wash=noise(P.xz*.48);
    float groove=trough*(.6+.4*runoff);
    albedo*=vec3(.86,.91,.93)*(.97+.145*(wash-.5)+.132*(runoff-.5)*fadeAcross+.095*cap*fadeAcross);
    albedo*=1.-groove*(.14+.1*wetness);
    contact+=.12*groove+.038*lap*fadeAlong;
    roughness=clamp(.85-.14*cap+.064*wash-wetness*(.16+.11*cap),.38,.95);
   }
   float jinshanRoof=(1.-smoothstep(8.7,10.5,abs(P.x-53.)))*(1.-smoothstep(8.0,10.,abs(P.z+856.)));
   // Dark grey fired clay: runoff follows valleys, dirt favours sheltered
   // upper laps. Filter in tile coordinates before sub-pixel rows disappear.
   float valley=trough*(.45+.55*noise(vec2(cell.x*.31,P.y*.19)));
   float roofShelter=smoothstep(.12,.78,uvTile.y/(2.+uvTile.y));
   float patina=roofShelter*smoothstep(.38,.76,noise(P.xz*.26+P.y*.08));
   albedo*=mix(vec3(1.),vec3(.81,.835,.86)*(1.-.055*valley-.035*patina),jinshanRoof);
   contact*=1.-jinshanRoof*.22;
   roughness=mix(roughness,.80+.025*patina-.15*wetness,jinshanRoof*.45);
   micro=normalize(mix(micro,n,jinshanRoof*.15));
  }else if(abs(M.z-29.)<.5||abs(M.z-21.)<.5||abs(M.z-36.)<.5||screen){
   albedo=texture2D(relief,M.xy).rgb*C;
   // The relief is inferred from the source detail, at shallow depth.
   float h=dot(albedo,vec3(.29,.57,.14));
   vec3 dx=dFdx(P),dy=dFdy(P);
   float width=max(.002,length(dx)+length(dy));
   float footprint=max(fwidth(M.x),fwidth(M.y));
   float sampled=1.-smoothstep(.0013,.006,footprint);
   // Rounded reflections on the carved face. Photographic contrast remains in the base colour.
   float strength=(screen?.0047:.006)*sampled;
   micro=reliefNormal(n,clamp(vec2(dFdx(h),dFdy(h))*strength/width,-.18,.18),uv,P);
   roughness=ceramic?mix(.32,.52,1.-sampled):screen?.66:abs(M.z-29.)<.5?.85:.49;
  }else if(abs(M.z-28.)<.5||paper){
   vec2 p=M.xy;
   if(!paper)p=vec2(p.x+p.y,p.y-p.x);
   vec2 edge=abs(fract(p)-.5),footprint=fwidth(p),aa=clamp(footprint,.002,.57);
   vec2 bar=smoothstep(.40-aa*.48,.479+aa*.48,edge);
   float fret=mix(.26,max(bar.x,bar.y),1.-smoothstep(.26,.76,max(footprint.x,footprint.y)));
   vec3 ref=reflect(-view,n);
   float sheen=smoothstep(-.21,.55,ref.y+.13*noise(ref.xy*11.+P.xy));
   vec3 glass=C*(.64+.25*noise(P.xy*2.))+vec3(.133,.153,.161)*sheen;
   vec3 paperTint=C*(.51+.21*noise(P.xy*4.3));
   albedo=mix(paper?paperTint:glass,vec3(.248,.178,.121),fret);
   float shadedPane=.68+.39*noise(vec2(floor(P.x*1.28),floor(P.y*.91)));
   // A cool sky gradient shows through the upper part of the rear screens.
   float paneHeight=smoothstep(1.2,4.2,P.y-17.26);
   vec3 transmitted=mix(vec3(.48,.48,.433),vec3(.64,.70,.78),paneHeight);
   float bay=hash(floor(P.xz*.61)+floor(P.y*.20));
   float occupied=mix(.31,1.,smoothstep(.11,.62,bay));
   float heart=.45+.55*sin(clamp(fract(M.y),0.,1.)*3.14159);
   vec3 warm=mix(vec3(1.,.59,.29),vec3(1.,.735,.45),bay);
   emission=(1.-fret)*(paper?transmitted*(1.-.84*night)*shadedPane:vec3(0.))+
    (1.-fret)*warm*lampLevel()*shadedPane*occupied*heart*(paper?.53:.87);
   roughness=paper?.86:.48;
  }else if(abs(M.z-20.)<.5||abs(M.z-23.)<.5||abs(M.z-34.)<.5||M.z>36.5){
   bool brick=abs(M.z-20.)<.5;
   bool polished=M.z>36.5;
   vec2 repeat=polished?uv/vec2(.96,.89):uv/vec2(.66,.72);
   vec3 stone=palaceSample(repeat,polished?vec2(.5,0.):vec2(.5));
   float blockVariation=noise(uv*1.27)*.33+noise(uv*4.1)*.12;
   albedo*=.70+.51*stone.b+blockVariation;
   micro=reliefNormal(n,(stone.xy-.5)*.27*nearDetail,repeat,P);
   roughness=polished?.3:mix(.92,.77,stone.b);
   if(brick||polished){
    vec2 blocks=uv/(polished?vec2(.91,.91):vec2(.32,.49));
    blocks+=vec2((noise(uv*7.)-.5)*.096,(noise(uv*vec2(8.,5.))-.5)*.065);
    blocks.x+=.5*mod(floor(blocks.y),2.);
    vec2 a=abs(fract(blocks)-.5);
    float dist=max(a.x,a.y);
    float edge=smoothstep(.404,.487,dist);
    float joint=smoothstep(.463,.496,dist);
    float fade=1.-smoothstep(.14,.5,fwidth(blocks.y));
    vec2 gradient=-.068*fade*sign(fract(blocks)-.5)*smoothstep(.365,.45,dist)*(1.-joint);
    micro=reliefNormal(micro,gradient,blocks,P);
    float tint=hash(floor(blocks))-.5;
    albedo*=1.+fade*(tint*.29-edge*(polished?.12:.31));
    albedo=mix(albedo,albedo*vec3(.72,.75,.63),joint*fade*.63);
    if(polished)albedo=mix(albedo,vec3(.63,.48,.40),smoothstep(.53,.8,stone.b)*.47);
   }
   if(!interior){
    float weathering=smoothstep(.56,.78,noise(uv*.76)+noise(uv*3.7)*.17);
    albedo*=1.-weathering*vec3(.22,.15,.24)-wetness*.23;
    roughness-=wetness*.14;
   }
  }else if(fabric||metal||ceramic){
   vec2 weave=uv*vec2(116.,155.);
   float warp=weave.x+weave.y,weft=weave.x-weave.y;
   float threads=cos(warp)*cos(weft)*(1.-smoothstep(.40,2.15,max(fwidth(warp),fwidth(weft))));
   float patina=noise(uv*12.7)*.65+noise(uv*46.)*.35;
   if(fabric){
    albedo*=1.01+.046*threads+.068*(patina-.5);
    roughness=.86;
   }else if(metal){
    albedo=mix(albedo*.71,albedo*vec3(.82,.93,.91),smoothstep(.56,.75,patina));
    roughness=mix(.42,.69,patina);
   }else{
    vec2 p=uv*vec2(17.,23.);
    float scroll=abs(sin(p.x+sin(p.y)*.7)*sin(p.y+.43*cos(p.x)));
    float inlay=smoothstep(.78,.94,scroll)*(1.-smoothstep(.23,1.6,max(fwidth(p.x),fwidth(p.y))));
    albedo=mix(C*(.75+.34*patina),vec3(.51,.63,.58),inlay*.43);
    roughness=mix(.32,.54,patina);
   }
  }else{
   // Vertical on posts and door leaves, horizontal on long beams and rails.
   vec2 grain=uv/vec2(.49,2.35);
   if(M.z>29.5){
    bool alongX=abs(M.z-31.)>.5&&abs(M.z-33.)>.5;
    grain=vec2(abs(n.y)>.7?(alongX?P.z:P.x):P.y,alongX?P.x:P.z)/vec2(.47,2.72);
   }
   vec3 timber=palaceSample(grain,vec2(0.,.5));
   float age=noise(uv*vec2(3.6,.56))*.66+noise(uv*vec2(8.,3.4))*.34;
   float knots=smoothstep(.57,.82,noise(grain*vec2(4.3,1.6)));
   float wear=smoothstep(.54,.76,age);
   albedo*=.72+.66*timber.b+.24*age-.23*knots;
   albedo=mix(albedo,albedo*vec3(1.14,1.17,1.25),wear*.66);
   micro=reliefNormal(n,(timber.xy-.5)*.26*nearDetail,grain,P);
   roughness=clamp(.54+.24*age+.12*timber.b,.51,.86);
   if(!interior&&abs(P.x-53.)<8.5&&abs(P.z+856.)<8.){
    // Bare beam fibre remains readable beneath the much smoother lacquer.
    albedo=C*(.87+.28*timber.b+.10*(age-.5)-.065*knots);
    micro=reliefNormal(n,(timber.xy-.5)*.19*nearDetail,grain,P);
    roughness=.72+.12*age-.025*wetness;
   }
  }
  if(interior){
   // Two broad sources representing the open entrance and the rear latticework.
   vec3 q=P-vec3(-362.,17.26,-54.);
   vec3 toDoor=vec3(0.,1.73,6.84)-q;
   vec3 front=normalize(toDoor);
   float bay=clamp(round(q.x/.79)*.79,-16.,16.);
   vec3 toWindow=vec3(bay,2.55,-6.84)-q;
   vec3 back=normalize(toWindow);
   float entrance=max(0.,dot(micro,front))*24./(dot(toDoor,toDoor)+32.);
   float doorwayCone=1.-smoothstep(1.1,6.7,abs(q.x)*1.14+max(0.,q.z-1.5)*.20);
   entrance*=.32+.68*doorwayCone;
   float windows=max(0.,dot(micro,back))*22./(dot(toWindow,toWindow)+28.);
   float shoulder=smoothstep(.45,3.2,abs(q.x))*smoothstep(0.,4.5,q.z);
   float overhead=smoothstep(3.08,4.78,q.y);
   float lowerDoor=smoothstep(-2.,5.5,q.z)*doorwayCone;
   vec3 groundBounce=vec3(.18,.114,.061)*lowerDoor*(.57-.37*micro.y);
   vec3 fill=vec3(.438,.414,.396)+vec3(.96,.87,.74)*entrance*(1.-shoulder*.55)
    +vec3(.42,.55,.75)*windows+groundBounce;
   fill*=1.-.26*overhead;
   float daylight=1.-.76*night;
   float warmEdge=smoothstep(.12,.92,lowSun)*(1.-night);
   fill+=vec3(.11,.072,.036)*entrance*warmEdge;
   fill=mix(fill,fill*vec3(1.035,1.005,.944),warmEdge*.43);
   if(q.y<.04&&n.y>.8){
    float dais=length(max(vec2(abs(q.x)-3.73,q.z+.43),vec2(0.)));
    float table=length(vec2(abs(q.x)-1.96,q.z-.39));
    float column=length(vec2(abs(mod(q.x+5.,5.)-2.5),min(abs(q.z-3.53),abs(q.z+3.17))));
    float sill=abs(q.z-6.84);
    fill*=max(.28,1.-.40*exp(-3.7*dais)-.36*exp(-3.3*table)-.30*exp(-4.*column)-.21*exp(-5.*sill));
    float pools=(1.-smoothstep(.19,1.1,abs(q.x+.11*q.z)))*smoothstep(-2.6,5.8,q.z);
    fill+=vec3(.19,.145,.095)*pools;
   }
   if(screen){
    // Stray light on the panel is mostly a soft lateral reflection.
    vec3 rake=normalize(vec3(-3.1,1.7,2.4));
    vec3 across=normalize(vec3(3.7,1.6,1.9));
    fill*=.82+.24*max(0.,dot(micro,rake));
    emission+=vec3(.52,.63,.71)*coat(micro,across,view,.60)*.32*daylight;
   }
   if(!paper&&!screen){
    float amount=metal?.67:ceramic?.39:fabric?.09:.31;
    vec3 source=palaceSky(micro,view,roughness);
    vec3 tint=metal?mix(vec3(.91,.77,.57),albedo,.43):vec3(.88,.91,.96);
    float reflection=(1.-roughness*.64)*palaceFresnel(micro,view);
    vec3 gloss=coat(micro,back,view,roughness)*.55+coat(micro,front,view,roughness)*.38;
    emission+=tint*(source*reflection+gloss)*daylight*amount;
    if(ceramic||metal||M.z>36.5){
     // Blur the entrance's reflection on glazed enamel, worn metal and polished flooring.
     vec3 reflected=reflect(-view,micro);
     float spread=roughness*.48;
     vec3 opening=normalize(vec3(1.9,2.8,7.5)-q);
     float heightMask=smoothstep(.31-spread,.91-spread,dot(reflected,opening));
     float widthMask=1.-smoothstep(.025,.16+spread,abs(reflected.x-opening.x));
     float softbox=heightMask*widthMask;
     vec3 bounce=metal?vec3(.81,.66,.48):vec3(.88,.91,.94);
     if(ceramic){
      float horizon=smoothstep(.45,.87,dot(reflected,opening));
      float glint=horizon*widthMask*(.33+.67*(1.-smoothstep(.26,.83,abs(micro.y))));
      emission+=bounce*glint*daylight*.128;
     }else emission+=bounce*softbox*daylight*.10;
    }
   }
   // Daylight adaptation is only applied to the room seen from the approach.
   // Gradually resolve shadow detail as the observer moves through the portico.
   float along=cameraPosition.z+47.16;
   float approach=1.-smoothstep(5.,26.,abs(cameraPosition.x+362.));
   float outside=approach*smoothstep(-1.65,10.85,along)*(1.-night);
   vec3 room=albedo*fill*mix(vec3(daylight),vec3(.38,.26,.19),night*.4)+emission;
   // Brighter lettering registers first. Intermediate tones lift later than gold.
   float luminance=clamp(dot(room,vec3(.2126,.7152,.0722)),0.,1.);
   room*=mix(1.,.19+.30*luminance,outside);
   room=mix(room,room*vec3(.89,.95,1.06),outside*.32);
   room+=albedo*vec3(.25,.14,.062)*lampLevel()*lowerDoor*.19;
   gl_FragColor=vec4(haze(room,P),1.);
   return;
  }
  diffuse=max(0.,dot(micro,sun));
  float finish=abs(M.z-35.)<.5?1.12:abs(M.z-34.)<.5?.34:.72;
  emission+=materialGlint(micro,view,clamp(roughness,.24,.96),finish,sh);
 }else if(M.z>17.5){
  // Slightly chipped joints and patchy deposits on the gate's grey brick.
  vec2 uv=vec2(abs(n.z)>abs(n.x)?P.x:P.z,P.y);
  vec3 grit=palaceSample(uv/vec2(1.29,.79),vec2(.5));
  vec2 wall=uv/vec2(.53,.245)+(grit.b-.5)*.085;
  wall.x+=.5*mod(floor(wall.y),2.);
  vec2 local=fract(wall)-.5;
  float edge=max(abs(local.x),abs(local.y));
  float fade=1.-smoothstep(.24,.81,fwidth(wall.y));
  float joint=smoothstep(.441,.495,edge)*fade;
  float wear=noise(uv*vec2(.55,1.3))*.66+noise(uv*vec2(2.7,9.))*.34;
  float efflorescence=smoothstep(.55,.80,wear+.10*grit.b);
  float tone=mix(1.,.89+.21*hash(floor(wall)),fade);
  albedo*=tone*(.72+.52*grit.b+.19*wear);
  albedo=mix(albedo,albedo*.72,joint*.84);
  albedo=mix(albedo,vec3(.78,.746,.666),efflorescence*(.13+.23*joint));
  vec2 slope=-sign(local)*.033*fade*smoothstep(.39,.47,edge)*(1.-joint);
  vec3 micro=reliefNormal(n,slope+(grit.xy-.5)*.065,wall,P);
  diffuse=max(0.,dot(micro,sun));
  emission+=materialGlint(micro,normalize(cameraPosition-P),mix(.96,.83,grit.b),.21,sh);
 }else if(M.z>16.5){
  // Reflective panes with stacked interior light close to the occupied floors.
  vec3 r=reflect(normalize(P-cameraPosition),n);
  float pane=hash(vec2(floor(P.x*.40+P.z*.23),floor(P.y*.21)));
  float horizon=smoothstep(-.19,.54,r.y);
  albedo=mix(C*.47,C*1.44,horizon)*(.86+.24*pane);
  albedo+=air()*(.07+.13*horizon)*(1.-night);
  float shade=smoothstep(.03,.37,M.y)*(1.-smoothstep(.70,.99,M.y));
  vec3 glassLight=mix(vec3(.44,.58,.62),vec3(.94,.66,.37),.25+.75*pane);
  emission=glassLight*(.20+.34*shade)*(.10+.90*smoothstep(.14,.69,pane))*(night+.14*dusk)*(1.-past);
 }else if(M.z>15.5){
  // Layered limewash. Broad variation stays visible on the terrace from the air.
  vec2 wall=vec2(abs(n.z)>abs(n.x)?P.x:P.z,P.y);
  float wear=noise(wall*vec2(.27,.105)+noise(wall*.66)*.65);
  float grain=noise(wall*vec2(5.7,4.3));
  float plaster=.91+.14*wear+.11*smoothstep(.32,.79,noise(P.xz*.087+P.y*.045));
  albedo*=plaster+(.10*grain-.045)*(1.-smoothstep(44.,205.,d));
  albedo-=vec3(.021,.011,.006)*wetness*wear;
  emission+=materialGlint(n,normalize(cameraPosition-P),.91-.15*wetness,.20,sh);
 }else if(M.z>14.5){
  albedo=C*.69;
  float cloth=.66+.34*noise(P.xz*12.+P.y*3.);
  float amber=clamp(C.r*1.37,0.,1.);
  emission=mix(vec3(.59,.26,.093),vec3(1.,.67,.316),amber)*lampLevel()*cloth;
 }else if(M.z>13.5){
  // Barrel tiles with overlapping courses. Fade the repeats individually as they become sub-pixel.
  float rib=abs(fract(M.x)-.5),row=fract(M.y);
  float across=1.-smoothstep(.19,.76,fwidth(M.x));
  float uphill=1.-smoothstep(.16,.64,fwidth(M.y));
  float barrel=1.-smoothstep(.19,.49,rib);
  float seam=1.-smoothstep(.045,.15,row);
  float colour=hash(floor(M.xy));
  bool glazed=C.r>C.b*1.55;
  albedo*=mix(1.,.69+.38*barrel,across)*mix(1.,.87+.17*row-.18*seam,uphill);
  albedo*=mix(1.,.94+.12*colour,across*uphill);
  albedo*=1.-wetness*.16;
  vec3 v=normalize(cameraPosition-P);
  float shoulder=fract(M.x)-.5;
  vec3 micro=reliefNormal(n,vec2(-.64*shoulder*barrel*across,.11*(1.-2.*seam)*uphill),M.xy,P);
  float rough=glazed?mix(.63,.34,barrel):mix(.87,.58,barrel);
  contact=(smoothstep(.28,.49,rib)*across*.105+seam*uphill*.13);
  rough=clamp(rough-.12*wetness,.21,.89);
  diffuse=max(0.,dot(micro,sun));
  emission=materialGlint(micro,v,rough,glazed?1.16:.83,sh)*(1.-seam*.21);
  albedo+=vec3(.067,.079,.079)*pow(barrel,4.)*across*sh*(1.-night);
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
 // Damp timber returns, washed lime and dry ridges. Leave plaques and
 // glazed surfaces out of the wear pass so the lettering remains intact.
 if(d<156.&&P.z<30.&&P.z> -3950.&&P.x> -1200.&&P.x<310.){
  bool timber=abs(M.z-42.)<.4||abs(M.z-43.)<.4||abs(M.z-51.)<.4;
  bool wall=abs(M.z-16.)<.4||abs(M.z-44.)<.4||abs(M.z-47.)<.4;
  bool tile=abs(M.z-35.)<.4;
  bool beam=M.z>=30.&&M.z<=33.;
  if((timber||beam||M.z==19.)&&d<53.){
   // Sample the interior of one uninterrupted board. Length follows the
   // timber axis, and its derivative stays continuous across repeats.
   float along=beam?(M.z==30.||M.z==32.?P.x:P.z):P.y;
   float across=beam?(abs(n.y)<.58?P.y:M.z==30.||M.z==32.?P.z:P.x):dot(P.xz,vec2(.79,.86));
   vec2 uv=vec2(along*.34,across*1.85);
   vec2 scale=vec2(.492,.077);
   float row=mod(floor(across*1.85),12.);
   vec2 tileUV=vec2(.004,.003+row/12.)+fract(uv)*scale;
   vec2 dx=dFdx(uv)*scale,dy=dFdy(uv)*scale;
   vec3 board=textureGrad(templePhotos,vec3(tileUV,12.),dx,dy).rgb;
   vec3 grain=textureGrad(templePhotos,vec3(tileUV+vec2(.5,0.),12.),dx,dy).rgb;
   float fresh=(1.-smoothstep(14.,53.,d))*(1.-smoothstep(.06,.32,length(fwidth(uv))));
   float bare=smoothstep(.22,.61,board.r)*(.29+.71*shelterAO);
   float relief=dot(grain.xy-.5,vec2(sun.y,dot(sun.xz,vec2(.7,.71))));
   albedo*=1.+fresh*(clamp((board.r-.299)*.71,-.24,.25)+relief*.27);
   albedo=mix(albedo,board*vec3(1.24,.78,.69),bare*fresh*(timber?.27:.38));
   emission+=materialGlint(n,normalize(cameraPosition-P),clamp(.27+.52*grain.b-.13*wetness,.25,.86),.28*fresh,sh);
  }
  if(timber||wall||tile){
   vec2 panel=vec2(dot(P.xz,vec2(.86,.69)),P.y);
   float runoff=noise(panel*vec2(3.68,.32)+.27*noise(panel*.74));
   float patina=smoothstep(.43,.83,runoff)*(1.-smoothstep(69.,156.,d))*(1.-snow());
   if(timber){
    float fade=patina*(.46+.54*sh)*(1.-.68*wetness);
    albedo=mix(albedo,vec3(.491,.319,.202),.24*fade);
    albedo*=1.-.092*shelterAO*wetness;
   }else if(wall){
    float tide=abs(P.y-(3.12-.00265*P.z));
    float salt=(1.-smoothstep(.16,1.48,tide))*smoothstep(.38,.71,runoff);
    albedo=mix(albedo,vec3(.655,.634,.557),salt*.25*(1.-wetness));
    albedo*=1.-patina*(.104+.153*wetness+.105*shelterAO);
    albedo=mix(albedo,vec3(.353,.348,.201),.085*patina*shelterAO);
   }else{
    float kiln=hash(floor(M.xy*vec2(1.,.71)));
    float fade=(1.-smoothstep(.21,.72,length(fwidth(M.xy))))*(1.-snow());
    albedo*=1.+.17*(kiln-.5)*fade;
    albedo=mix(albedo,vec3(.32,.35,.204),patina*.145);
   }
  }
 }
 float fine=noise(P.xz*.54+P.y*.5);
 float frost=smoothstep(.28,.88,n.y)*snow()*(((M.z>5.5&&M.z<6.5)||abs(M.z-10.)<.4)?.23:.9);
 // Snow collects on the frame and deck. Keep the inclined text legible.
 if(abs(M.z-78.)<.4&&M.y>.418)frost*=.08;
 // Deep eaves shelter the relief and the small mounts below the tablet.
 if(frost>0.&&abs(P.x-yanyuOrigin.x)<1.98&&abs(P.z-yanyuOrigin.y-7.1)<.13&&
    abs(P.y-towerLevel-9.85)<.73)frost*=.04;
 vec3 galleryPoint=P-vec3(yanyuOrigin.x,towerLevel,yanyuOrigin.y);
 if(frost>0.&&galleryPoint.y<3.32&&galleryPoint.y>-.035){
  vec2 edge=abs(galleryPoint.xz-vec2(-15.18,7.46));
  frost*=1.-.96*(1.-smoothstep(1.25,1.67,edge.x))*(1.-smoothstep(2.06,2.43,edge.y));
 }
 if(galleryPoint.y>5.49&&galleryPoint.y<9.5&&galleryPoint.z>1.5&&
    galleryPoint.z<6.58&&abs(galleryPoint.x)<13.2){
  frost*=smoothstep(5.93,6.58,galleryPoint.z)*.25;
  if(galleryInterior(galleryPoint)&&abs(M.z-72.)>.4){
   diffuse*=.08;
   emission=albedo*galleryReturn(galleryPoint,n);
   albedo*=.54;
  }
 }
 albedo=mix(albedo,vec3(.898,.923,.937),frost);
 float shuifangInterior=(1.-smoothstep(3.8,4.33,abs(P.x+180.65)))*smoothstep(-866.,-864.0,P.z)*
  (1.-smoothstep(-854.2,-853.87,P.z))*smoothstep(8.27,8.42,P.y)*(1.-smoothstep(12.08,12.36,P.y));
 if(shuifangInterior>.001){
  float daylight=(1.-night)*(.58+.42*sh)*(1.-.54*weather);
  emission+=albedo*vec3(.79,.68,.48)*shuifangInterior*(.25+.21*daylight);
 }
 if(court&&n.y>.57)contact=max(contact,porticoContact(P));
 contact=max(contact,towerGalleryContact(P,n));
 contact=max(contact,deckOcclusion*.39*smoothstep(.22,.94,n.y)*(1.-.37*sh));
 if(d<140.)contact=max(contact,jinshanContact(P,n)*(1.-smoothstep(94.,140.,d)));
 // Treat nearby occluders as lost skylight, retaining direct sun and
 // a warm diffuse return from the floor on shaded vertical members.
 float cavity=smoothstep(.04,.91,shelterAO);
 float sheltered=cavity*(1.-.69*sh*diffuse);
 contact=max(contact,.285*sheltered);
 vec3 co=lighting(albedo,diffuse,sh)*(.95+.1*fine)*(1.-contact)+emission*(1.-.33*contact);
 // Cycles returns diffuse irradiance only. Fade before the far shell
 // takes over and leave direct light, silhouette and emissive paint intact.
 float daylightReturn=(1.-night)*(1.-.44*weather)*(1.-smoothstep(47.,74.,d));
 vec3 returnedLight=indirectLight*mix(vec3(1.),vec3(1.18,.88,.68),lowSun);
 returnedLight=mix(returnedLight,vec3(dot(returnedLight,vec3(.3,.56,.14))),.68*snow());
 co+=albedo*min(vec3(.26),returnedLight*1.87)*daylightReturn*(1.-.68*diffuse*sh);
 co+=albedo*lampSpill(P,n)*.87;
 co+=albedo*vec3(1.,.784,.51)*.082*sheltered*(1.-abs(n.y))*(1.-night)*(1.-.55*weather);
 if(P.x> -315.&&P.x<100.&&P.z< -743.&&P.z> -944.){
  float height=P.y-3.12+.00265*P.z;
  float reflected=smoothstep(.02,.44,height)*(1.-smoothstep(.88,4.75,height));
  float dapple=noise(P.xz*1.32+P.y*2.75+clockT*.29);
  float nearWater=max(1.-smoothstep(7.,13.,abs(P.z+798.)),1.-smoothstep(17.,24.,length(P.xz-vec2(53.,-856.))));
  float waves=noise(P.xz*1.9+P.y*2.2+vec2(.33,-.21)*clockT);
  float caustic=1.-smoothstep(.03,.16,abs(waves+dapple-1.));
  co+=vec3(.059,.097,.098)*nearWater*reflected*caustic*(.46+.54*max(0.,-n.y))
      *(1.-night)*(1.-weather)*(1.-snow())*(1.-smoothstep(35.,88.,d));
  co+=albedo*vec3(.029,.058,.063)*reflected*(.65+.76*dapple)*(1.-sh*.66)*(1.-night)*(1.-snow());
 }
 // Diffuse sky and rippled water return on the shaded west foundation.
 if(P.x< -275.&&P.x> -281.&&abs(P.z+807.)<11.){
  float h=P.y-3.12+.00265*P.z;
  float west=smoothstep(.26,.88,-n.x)*smoothstep(.01,.48,h)*(1.-smoothstep(.72,4.4,h));
  float ripple=noise(P.zy*vec2(1.7,5.)+clockT*.23)+noise(P.zy*vec2(3.6,9.)-clockT*.35);
  co+=albedo*vec3(.52,.82,.93)*(.069+.051*ripple)*west*(1.-night)*(1.-snow())*(1.-.63*weather);
 }
 if(d<140.){
  // Cool recesses between the overlapping rock beds beneath Jinshan.
  if(abs(P.x-53.)<23.&&abs(P.z+856.)<24.&&P.y<16.){
   float recess=smoothstep(.12,.86,-n.y)*.17+.085*(1.-smoothstep(.05,.52,n.y));
   float moss=smoothstep(.44,.81,noise(P.xz*.72+P.y*.08))*(1.-snow());
   co*=1.-recess*(.61+.39*moss);
   co=mix(co,co*vec3(.81,.96,.76),moss*.37);
  }
  float returned=jinshanBounce(P,n)*(1.-smoothstep(94.,140.,d))*(1.-night)*(1.-.55*weather);
  co+=albedo*mix(vec3(.94,.96,.86),vec3(1.,.87,.72),lowSun*.48)*returned;
  float windowSpill=jinshanWindowSpill(P,n)*lampLevel()*(1.-smoothstep(94.,140.,d));
  co+=albedo*vec3(1.,.62,.32)*windowSpill;
 }
 // Soft daylight returned from the paving under the short west walk.
 if(galleryPoint.x< -13.53&&galleryPoint.x> -14.39&&galleryPoint.y<.79&&galleryPoint.y>.01){
  float railLight=(1.-smoothstep(.92,1.22,abs(galleryPoint.z-8.48)))*
    (1.-smoothstep(.48,.79,galleryPoint.y))*smoothstep(.025,.15,galleryPoint.y);
  co+=albedo*vec3(.97,.93,.84)*railLight*.16*(1.-night)*(1.-.57*weather);
 }
 if(abs(P.x+263.)<14.&&abs(P.z+807.)<8.8&&P.y>towerLevel&&P.y<towerLevel+10.8){
  float porch=1.-smoothstep(5.5,8.8,abs(P.z+807.));
  float bounce=porch*(.023+.029*(1.-max(0.,n.y)))*(1.-night)*(1.-.5*weather);
  co+=albedo*vec3(.86,.86,.70)*bounce;
  // Diffuse return on the veranda recess, falling away before the outer posts.
  vec3 local=abs(P-vec3(-263.,towerLevel,-807.));
  float gap=min(abs(local.z-5.31),abs(local.x-12.66));
  float recess=(1.-smoothstep(.18,.82,gap))*(1.-smoothstep(12.9,13.55,local.x));
  float band=1.-smoothstep(1.,2.18,abs(mod(local.y,5.49)-2.32));
  float spill=lampLevel()*(.74+.26*cos(local.x*1.14));
  co+=albedo*recess*(vec3(1.,.85,.73)*.079*(1.-night)+vec3(1.,.49,.23)*.32*spill*band);
 }
 if(court){
  // Diffuse light returned by the paving to column fronts and the underside of the eaves.
  float portico=smoothstep(-49.4,-45.1,P.z)*(1.-smoothstep(-41.5,-39.2,P.z));
  float lower=1.-smoothstep(17.35,22.6,P.y);
  float frontBay=(1.-smoothstep(17.6,19.9,abs(P.x+362.)))*portico;
  float masonry=(1.-smoothstep(18.0,19.,P.y))*smoothstep(-45.,-43.9,P.z)*(1.-smoothstep(-41.9,-40.,P.z));
  float bounce=frontBay*(.055+.22*lower)*(.62-.28*n.y)+masonry*.073;
  co+=albedo*vec3(1.,.83,.65)*bounce*(1.-sh*.72)*(1.-night);
 }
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
 if(night>.01&&((abs(P.x+361.)<87.&&abs(P.z+96.)<112.)||(abs(P.x+1008.)<83.&&abs(P.z+3630.)<64.)||(abs(P.x-530.)<53.&&abs(P.z+3907.)<42.))){
  float bounce=.41+.59*pow(.5+.5*cos(P.x*1.013+P.z*.022),3.);
  co+=lampLevel()*vec3(1.,.621,.30)*albedo*bounce*.19*(1.-.66*max(0.,n.y));
 }
 if(night>.01&&past<.5&&abs(P.x-1578.)<91.&&abs(P.z-10785.)<108.){
  vec2 offset=P.xz-vec2(1578.,10785.);
  float across=dot(offset,vec2(.798,.603));
  float front=dot(offset,vec2(-.603,.798));
  float canopy=(1.-smoothstep(29.,45.,abs(across)))*(1.-smoothstep(4.,21.,abs(front+44.)));
  float spill=canopy*(1.-smoothstep(3.,9.,abs(P.y+17.)));
  co+=night*vec3(.26,.17,.088)*albedo*spill;
 }
 if(night>.01&&past<.5&&abs(P.x+178.)<22.&&abs(P.z+793.)<16.){
  vec2 offset=abs(P.xz-vec2(-178.,-789.));
  float wash=(1.-smoothstep(9.,23.,offset.x))*(1.-smoothstep(4.,12.,offset.y));
  co+=night*albedo*vec3(.33,.203,.11)*wash*(1.-.84*max(0.,n.y));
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
export const terrainDepth=inletClip+`
varying vec3 P;
void main(){
 if(inletAt(P.xz))discard;
 gl_FragColor=vec4(0.);
}`
export const terrainF=inletClip+common+localLamps+rockMaterial+cliffScan+gardenContact+islandEdge+`
varying vec3 P,N;
uniform sampler2D earth,south,bore,habitat,fall,runoff,sward,swardSurface,yanyuAO;
void main(){
 if(mirror>.5&&P.y<3.06-P.z*.00265)discard;
 vec2 q=P.xz;
 if(inletAt(q))discard;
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
 float viewDist=distance(P,cameraPosition);
 float useSat=(1.-farW)*smoothstep(18.,275.,viewDist);
 c=mix(c,fallColor,useSat*(.19+.38*autumn()+.12*zones.g)*(1.-snow()));
 // The summit sits above the valley fields. Fade land-use raster edges
 // before applying the highland soil, then let snow and scree cover it.
 float summit=(1.-smoothstep(95.,274.,length(q-vec2(2692.,-1907.))))*smoothstep(94.,167.,P.y)*(1.-past);
 zones.rg*=1.-summit;
 float plot=noise(floor(mat2(.88,-.48,.48,.88)*q/vec2(47.,98.))*8.);
 float furrows=sin(dot(q,vec2(.87,.45))*3.8)*.5+.5;
 vec3 crops=mix(vec3(.421,.48,.17),vec3(.686,.603,.293),plot);
 crops*=.89+.19*noise(q*.12)+.09*furrows*(1.-smoothstep(30.,235.,viewDist));
 c=mix(c,crops,zones.r*.49);
 vec2 seams=abs(fract(q*vec2(.54,.35))-.5);
 float closeup=1.-smoothstep(20.,124.,viewDist);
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
 
 // The coarse land-cover pixel includes the island path. Keep its grass verges separate.
 vec2 moonYard=abs(q-vec2(-65.,-532.));
 if(moonYard.x<25.&&moonYard.y<25.){
  float lawn=(1.-smoothstep(19.,25.,moonYard.x))*(1.-smoothstep(20.,25.,moonYard.y));
  c=mix(c,vec3(.307,.393,.198)*(.79+.31*noise(q*.55)+.14*noise(q*4.)),.86*lawn);
  veg=max(veg,lawn);
 }
 if(summit>.001){
  float clumps=smoothstep(.28,.73,noise(q*.037)+a*.26);
  vec3 upland=mix(vec3(.483,.371,.233),vec3(.254,.341,.158),clumps);
  c=mix(c,upland*(.96+.31*a),summit*.82);
  veg=mix(veg,.43+.49*clumps,summit);
 }
 float bands=noise(q*.0023)*.63+noise(q*.018)*.37;
 c=mix(c,c*vec3(1.14,1.12,.87),veg*spring());
 c=mix(c,c*mix(vec3(1.8,1.04,.72),vec3(1.23,.82,.69),bands),veg*autumn());
 c=mix(c,vec3(.78,.83,.89)*(.94+.11*bands),snow()*(.56+.44*veg)*smoothstep(.13,.86,n.y));
 float rough=noise(q*.45)*.22+noise(q*1.1)*.094;
 c*=.88+rough*.70+.055*a;
 c+=closeup*(noise(q*7.8)*.071+noise(q*33.5)*.044-.059)*(1.-.64*snow());
 // Use broad, tilted rock bands on both terrain grids. A soft apron of scree
 // joins forested slopes to exposed faces, before the fine rock normal takes over.
 float slope=length(n.xz),hill=smoothstep(27.,119.,P.y);
 float footprint=max(length(dFdx(P)),length(dFdy(P)));
 float dip=dot(P,vec3(.16,1.,-.107));
 float strike=dot(q,vec2(.86,.51));
 float bed=.62*noise(vec2(strike*.029,dip*.059)+.52*bands)+.38*noise(q*.061+P.y*.026);
 float faults=noise(vec2(strike*.051,dip*.137)+bed*.32);
 float layer=rockFilter(footprint*.111);
 float seam=smoothstep(.20,.71,bed*.77+faults*.23);
 float ridgeBedding=smoothstep(.30,.72,noise(vec2(strike*.012,dip*.026)+.36*bands));
 float exposure=smoothstep(.28,.75,slope+.12*(bed-.43));
 float stoneFace=smoothstep(.44,.80,slope+.18*(bed-.48));
 float outcrop=smoothstep(.46,.85,bio.b+.21*(.57-bio.r))*wild;
 float bare=1.-.69*veg;
 float groundMask=hill*(1.-.81*zones.g)*(1.-.53*zones.r);
 // A rock-class pixel may include grass and loose stones on gentle ground.
 // Keep mutually perpendicular bed/joint seams on exposed cliffs only.
 float faceExposure=smoothstep(.24,.62,slope+.17*(faults-.5));
 float cut=groundMask*(1.-(1.-stoneFace*bare)*(1.-outcrop*.74*faceExposure*(1.-.63*bio.r)));
 float apron=max(.48*outcrop*(1.-faceExposure),exposure*(1.-stoneFace)*bare)*groundMask;
 vec3 soil=mix(vec3(.54,.44,.285),vec3(.365,.423,.224),bands);
 c=mix(c,soil,.21*hill*(1.-veg*.66)*(1.-snow()));
 vec3 rock=mix(vec3(.342,.251,.185),vec3(.733,.542,.381),mix(.32,seam,.76));
 rock*=.88+.17*bed+.15*ridgeBedding+(.20*faults-.092)*layer;
 float rubble=.28*noise(q*1.8)+.72*noise(q*.76);
 vec3 micro=n;
 float detail=(1.-smoothstep(1.9,8.6,footprint))*(1.-smoothstep(420.,1710.,viewDist));
 if(cut>.045&&detail>.002){
  vec3 localNormal;
  vec3 localStone=sandstone(P,n,rock,footprint,(.84+.21*quality)*cut,localNormal);
  if(cut>.17&&quality>.5)localStone=mix(localStone,cliffFinish(P,n,localNormal,localStone,footprint),smoothstep(.17,.64,cut));
  rock=mix(rock,localStone,detail*faceExposure);
  micro=normalize(mix(n,localNormal,detail*faceExposure));
 }
 rock=mix(rock,vec3(.288,.329,.181),smoothstep(.56,.77,noise(q*.094+P.y*.076))*(1.-smoothstep(.47,.70,slope))*.40);
 c=mix(c,mix(soil,rock,.47+.27*bed),apron*.49*(1.-snow()));
 c=mix(c,rock,cut*(1.-.56*snow()));
 vec3 basin=texture2D(runoff,((q+6144.)/16.+.5)/vec2(769.,1153.)).rgb;
 float ditch=basin.r*hill*wild;
 float ledge=basin.g*hill*wild*smoothstep(.22,.8,slope+.28*bed);
 c=mix(c,mix(vec3(.58,.398,.25),rock,.31+.46*bed),ledge*(1.-snow())*(1.-.66*veg));
 c*=1.-ditch*(.26+.21*weather);
 c=mix(c,vec3(.132,.248,.077),ditch*.39*veg);
 c=mix(c,vec3(.845,.889,.965)*(.86+.24*bands),snow()*basin.b*wild*hill);
 float gullies=noise(q*.061+P.y*.033)*.39+noise(q*.018)*.61;
 float middle=smoothstep(125.,470.,viewDist)*(1.-smoothstep(2400.,6100.,viewDist));
 c*=1.+hill*(gullies-.5)*(.36+.22*middle)*(1.-snow()*.63);
 if(quality>.5&&hill>.16){
   float flake=smoothstep(.56,.78,noise(q*.32+P.y*.29))*(1.-smoothstep(25.,297.,viewDist));
  float stain=pow(1.-abs(2.*noise(q*vec2(.095,.028)+gullies*.38)-1.),6.);
  float talus=smoothstep(.34,.73,slope)*(1.-smoothstep(.76,.99,slope))*basin.r;
  c*=1.-(cut*.25+ledge*.32)*(.67*stain+flake)*(1.-snow());
  c=mix(c,vec3(.477,.392,.33)*(.63+.78*rubble),talus*.67*(1.-snow()));
  float drifts=snow()*smoothstep(.54,.88,n.y+.12*dot(n.xz,vec2(.8,-.4))+.08*stain);
  c=mix(c,vec3(.905,.929,.97),wild*drifts*.61);
  c*=1.-ditch*.32*smoothstep(.11,.33,weather);
 }
 n=normalize(micro+vec3(.10*cut*(bed-.5),.07*cut*(rubble-.5),.08*hill*(gullies-.5)));
 vec2 projected=(P.xz+(1430.-P.y)*sun.xz/max(.18,sun.y))*.00184+vec2(clockT*.014,0.);
 float cover=smoothstep(.49,.71,.52*noise(projected)+.31*noise(projected*2.32)+.17*noise(projected*5.86));
 c*=1.-cover*.158*(1.-night);
 c+=vec3(.083,.037,.012)*dusk*(1.-cover)*hill*max(0.,dot(n,sun));
 vec2 lawnOffset=abs(P.xz-vec2(-258.,-791.));
 float gardenFilter=(1.-smoothstep(22.,41.,lawnOffset.x))*(1.-smoothstep(16.,38.,lawnOffset.y));
 float shade=shadow(P+n*mix(mix(.62,.28,lakeShadow),.085,gardenFilter),gardenFilter,smoothstep(.93,.996,n.y));
 float ridgeRim=clamp(.28+dot(n,vec3(-.514,.445,.722)),.02,.92);
 float slopeRead=groundMask*(.25+.51*middle)*(1.-weather*.60);
 c*=1.+(.29*(ridgeRim-.44)+.083*(ridgeBedding-.5)*exposure)*slopeRead;
 float bankContact;
 float bareEarth;
 c=islandGrass(P,c,footprint,bankContact,bareEarth);
 vec2 yard=P.xz+vec2(263.,807.);
 if(all(lessThan(abs(yard-8.),vec2(32.)))){
  float occlusion=texture2D(yanyuAO,(yard+24.)/64.).r;
  bankContact=max(bankContact,occlusion*.37*(1.-smoothstep(58.,154.,viewDist)));
  bareEarth=max(bareEarth,smoothstep(.025,.41,occlusion)*.87);
 }
 // Contact and dry litter follow actual trees instead of broad land-cover pixels.
 vec2 gardenUV=(q+vec2(336.,952.))/256.;
 float gardenLawn=0.;
 if(all(greaterThan(gardenUV,vec2(.004)))&&all(lessThan(gardenUV,vec2(.996)))){
  vec4 mask=texture(groundTiles,vec3(gardenUV,20.));
  float fade=smoothstep(.004,.049,min(min(gardenUV.x,gardenUV.y),min(1.-gardenUV.x,1.-gardenUV.y)));
  gardenLawn=fade*(1.-past)*(1.-smoothstep(11.,23.,P.y));
  mask*=gardenLawn;
  bankContact=max(bankContact,max(.39*mask.r+.103*mask.g,.37*mask.b));
  bareEarth=max(bareEarth,max(.95*mask.r+.25*mask.g,.83*max(mask.b,mask.a)));
  c=mix(c,vec3(.381,.325,.222)*(.92+.15*noise(q*.77)),min(1.,bareEarth)*.54*(1.-snow()));
 }
 float pasture=max(veg*wild,.86*gardenLawn)*smoothstep(.7,.95,n.y)*(1.-snow())*(1.-smoothstep(310.,1050.,viewDist));
 if(pasture>.01){
  // Different periods and ground orientations prevent repeated square patches.
  vec2 fieldUV=q*.039+vec2(noise(q*.071),noise(q*.055+9.))*.18;
  vec3 field=texture(groundTiles,vec3(fieldUV,8.)).rgb;
  vec2 seedUV=mat2(.6,-.8,.8,.6)*q*.103;
  vec3 dry=texture(groundTiles,vec3(seedUV,10.)).rgb;
  float straw=smoothstep(.21,.69,field.b+.28*noise(q*.23)+.15*autumn()-.11*spring());
  vec3 grass=mix(vec3(.315,.403,.193),vec3(.50,.448,.267),straw);
  grass*=clamp(.44+field.g*.91+dry.g*.62,.67,1.28);
  grass*=mix(vec3(1.),vec3(1.31,.93,.78),autumn());
  float blend=pasture*(1.-min(1.,bareEarth)*.77);
  c=mix(c,grass,blend*(.27+.45*gardenLawn));
  c*=1.+blend*clamp((field.g-.382)*1.63+(dry.g-.38)*1.35,-.30,.26);
  if(viewDist<155.){
   vec3 relief=texture(groundTiles,vec3(fieldUV,9.)).rgb;
   vec3 blades=texture(groundTiles,vec3(seedUV,11.)).rgb;
   float nearField=blend*(1.-smoothstep(74.,155.,viewDist));
   n.xz+=nearField*((relief.xy-.5)*.59+mat2(.6,.8,-.8,.6)*(blades.xy-.5)*.35);
   n=normalize(n);
   c*=1.-wetness*nearField*(1.-mix(relief.b,blades.b,straw))*.44;
  }
 }
 float turf=(1.-smoothstep(43.,114.,viewDist))*(1.-snow())*smoothstep(.72,.96,n.y);
 turf*=max(max(wild*smoothstep(.14,.68,veg),.71*gardenLawn),min(1.,bareEarth));
 // The existing paved aprons in front of the east halls share the wall
 // orientation. Feather the last brick into the grass, leaving the route intact.
 float walk=0.;
 if(q.x> -244.&&q.x< -186.&&q.y> -891.&&q.y< -722.){
  vec2 e0=abs(q-vec2(-216.,-811.5))-vec2(7.,1.68),e1=abs(q-vec2(-208.,-777.))-vec2(6.3,1.78);
  vec2 e2=abs(q-vec2(-231.,-839.4))-vec2(7.8,1.68),e3=abs(q-vec2(-210.,-874.4))-vec2(5.7,1.65);
  float gap=min(min(max(e0.x,e0.y),max(e1.x,e1.y)),min(max(e2.x,e2.y),max(e3.x,e3.y)));
  walk=(1.-smoothstep(-.32,.18,gap+.22*(noise(q*3.6)-.5)))*(1.-snow())*(1.-smoothstep(98.,195.,viewDist));
  if(walk>.001){
   vec2 uv=q/1.88;
   vec3 stone=texture(groundTiles,vec3(uv,6.)).rgb;
   vec3 face=texture(groundTiles,vec3(uv,7.)).rgb;
   float edge=1.-smoothstep(.08,.17,abs(gap+.24));
   float joint=1.-smoothstep(.009,.016+min(.06,viewDist*.0007),abs(gap+.39));
   vec3 pigment=dot(stone,vec3(.29,.60,.11))*vec3(.82,.86,.87);
   pigment*=1.+.19*edge-.35*joint;
   c=mix(c,pigment*(1.-wetness*(.26-.15*face.b)),walk);
   n=normalize(n+vec3(face.x-.5,0.,face.y-.5)*walk*.65);
   turf*=1.-walk;
  }
 }
 float dampSheen=0.;
 if(turf>.005){
  // Two registered colour and normal/roughness scans, in world metres.
  // Bend the texture coordinates slightly over several metres to break tiling.
  vec2 st=mat2(.8,.6,-.6,.8)*q+vec2(noise(q*.19),noise(q*.16+17.))*.34;
  vec2 top=st*.41,trail=st*.69;
  float track=max(min(1.,bareEarth),smoothstep(.64,.81,noise(q*.51)+.15*a)*.38);
  vec3 lawn=texture2D(sward,top).rgb;
  vec3 soilScan=texture(groundTiles,vec3(trail,0.)).rgb;
  if(gardenLawn>.05){
   float herbs=gardenLawn*(1.-track)*smoothstep(.27,.68,noise(q*.22)+.17*bio.g);
   vec2 rootUV=st*.32;
   vec3 leaves=texture(groundTiles,vec3(rootUV,18.)).rgb;
   vec3 blade=texture(groundTiles,vec3(rootUV,19.)).rgb;
   n=normalize(n+vec3(blade.x-.5,0.,blade.y-.5)*(.54*herbs*turf));
   c=mix(c,leaves*vec3(1.16,1.1,.83)*(.91+.21*blade.b),herbs*turf*.44);
  }
  vec3 fields=mix(texture2D(swardSurface,top).rgb,texture(groundTiles,vec3(trail,1.)).rgb,track);
  float shadeBed=clamp(bareEarth*.77+.31*bio.g+.13*(1.-shade),0.,1.);
  float cover=smoothstep(.28,.75,shadeBed+.22*noise(q*.44))*(1.-smoothstep(31.,76.,viewDist));
  if(cover>.01){
   float fallen=smoothstep(.22,.74,noise(q*.58)+autumn()*.36-.21*spring());
   vec3 earthUV=vec3(st/3.15,2.),leafUV=vec3(st/2.30,4.);
   vec3 floorColor=mix(texture(groundTiles,earthUV).rgb,texture(groundTiles,leafUV).rgb,fallen);
   vec3 floorDetail=mix(texture(groundTiles,earthUV+vec3(0.,0.,1.)).rgb,texture(groundTiles,leafUV+vec3(0.,0.,1.)).rgb,fallen);
   fields=mix(fields,floorDetail,cover);
   c=mix(c,floorColor*vec3(1.19,1.21,1.09),cover*.67*turf);
  }
  vec3 pigment=mix(lawn*vec3(1.68,1.94,2.78),soilScan*vec3(1.80,1.97,2.52),track);
  c*=mix(vec3(1.),clamp(pigment,vec3(.44),vec3(1.6)),turf*.74);
  float moss=smoothstep(.026,.16,lawn.g-lawn.r+.045)*turf*(1.-autumn());
  c=mix(c,c*vec3(.78,1.07,.76),moss*.6);
  float damp=wetness*turf*(1.-.49*fields.b);
  c*=1.-damp*.3;
  n.xz+=mat2(.8,-.6,.6,.8)*(fields.xy-.5)*.76*turf;
  n=normalize(n);
  dampSheen=damp*shade*pow(max(0.,dot(n,normalize(sun+normalize(cameraPosition-P)))),16.)*.14;
 }
 float contact=max(gardenGroundContact(P),bankContact)*(1.-snow()*.44);
 vec3 col=lighting(c,max(0.,dot(n,sun)),shade)*(1.-contact)+c*lampSpill(P,n)*.71+vec3(.84,.90,.98)*dampSheen*(1.-night);
 gl_FragColor=vec4(haze(col,P),1.);
}`;
// Use one seasonal material response for leaf sprays and the distant crown atlas.
export const vegetationMaterial=`
float evergreen(float kind){return max(1.-step(.1,abs(kind-1.)),step(4.5,kind));}
float leafLoss(float pine,float variant){
 float springGrowth=spring()*mix(.25,.49,variant);
 float autumnShed=autumn()*mix(.14,.35,variant);
 return (1.-pine)*clamp(springGrowth+autumnShed+snow()*1.12,0.,.99);
}
vec3 leafColor(vec3 tint,float kind,float variant,float tone,float upper){
 float pine=evergreen(kind),willow=1.-step(.1,abs(kind-2.)),shrub=1.-step(.1,abs(kind-4.));
 vec3 bud=mix(vec3(.431,.612,.277),vec3(.544,.654,.284),variant);
 vec3 color=mix(tint,bud,spring()*mix(.64,.13,pine));
 float tip=smoothstep(.44,.87,tone+.27*upper)*(1.-pine);
 vec3 newLeaf=mix(vec3(.352,.519,.249),vec3(.486,.603,.284),variant);
 color=mix(color,newLeaf,tip*(.22+.25*spring())*(1.-.83*autumn())*(1.-snow()));
 vec3 gold=mix(vec3(.669,.366,.119),vec3(.866,.630,.18),variant);
 vec3 umber=mix(vec3(.568,.211,.111),vec3(.792,.466,.147),variant);
 vec3 fall=mix(mix(gold,umber,smoothstep(2.5,3.5,kind)),vec3(.604,.599,.243),willow*.78);
 color=mix(color,fall,autumn()*(1.-pine)*(.70+.09*variant+.09*shrub));
 float summerGreen=(1.-spring()*.82)*(1.-autumn())*(1.-snow())*(1.-pine*.70);
 color*=mix(vec3(1.),vec3(.94,.965,1.02),summerGreen);
 color*=mix(vec3(1.),vec3(.93,.955,1.015),willow*(1.-.65*autumn())*(1.-snow()));
 color=mix(color,color*mix(vec3(.80,.90,1.08),vec3(.91,1.02,1.04),pine),snow());
 float frost=snow()*smoothstep(.46,.90,tone+.14*upper)*mix(.54,.76,pine);
 color=mix(color,vec3(.782,.832,.862),frost);
 return color*(.62+.60*tone+.07*upper)*mix(1.,.88+.12*clamp(upper,0.,1.),willow);
}
vec3 leafGlint(vec3 n,vec3 p,float pine,float tone,float shade){
 float springRough=mix(.68,.77,pine),summerRough=mix(.52,.68,pine);
 float rough=mix(summerRough,springRough,spring());
 rough=mix(rough,mix(.79,.76,pine),autumn());
 rough=mix(rough,.92,snow());
 rough=mix(rough,max(.42,rough-.18),wetness*(1.-snow()));
 vec3 v=normalize(cameraPosition-p);
 float fresnel=.52+.48*pow(1.-abs(dot(n,v)),3.);
 float sheen=pow(abs(dot(n,normalize(v+sun))),mix(42.,7.,rough));
 return vec3(.95,.99,.91)*sheen*fresnel*(1.-rough)*(.045+.04*tone)*shade*(1.-night);
}
`;
export const treeV=treeDetail+crownKindGLSL+crownLeanGLSL+`
uniform float gust,clockT,quality;
attribute vec4 inst,traits;
attribute vec3 tint;
attribute float plantType;
varying vec2 V,local;
varying vec3 P,C;
varying vec2 typeSeed;
varying float transition,scenicCrown;
varying vec4 scenicUV;
varying float scenicBlend;
void main(){
 scenicCrown=step(13.5,plantType)*(1.-step(18.5,plantType))+2.*step(18.5,plantType);
 transition=crownFade(crownDistance(quality,traits.w,inst.xyz));
 if(transition<=0.){
  gl_Position=vec4(3.,3.,3.,1.);return;
 }
 vec3 right=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 up=normalize(mix(vec3(0.,1.,0.),vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]),scenicCrown>.5?0.:.17));
 vec2 axis=vec2(cos(traits.z),sin(traits.z));
 vec2 projected=vec2(dot(axis,right.xz),dot(vec2(-axis.y,axis.x),right.xz));
 float width=length(projected*traits.xy);
 float kind=crownKind(plantType);
 float tall=scenicCrown>.5?1.1627907:kind<.5?1.22:kind<1.5?1.10:kind<3.5?1.13:kind<4.5?.89:1.07;
 float span=scenicCrown>.5?1.1627907:kind<.5?.73:kind<1.5?.93:kind<3.5?1.08:kind<4.5?1.34:1.02;
 local=uv;
 vec2 tile=vec2(mod(plantType,4.),floor(plantType*.25));
 V=(tile+vec2(traits.w>.5?1.-uv.x:uv.x,uv.y))*vec2(.25,${1/crownAtlasRows});
 scenicUV=vec4(0.);scenicBlend=0.;
 if(scenicCrown>.5){
  vec2 eye=cameraPosition.xz-inst.xz;
  vec2 localEye=vec2(dot(eye,axis),dot(eye,vec2(-axis.y,axis.x)))/traits.xy;
  float direction=mod(atan(localEye.x,localEye.y)/6.28318530718+1.,1.)*${pineViewCount}.;
  float first=floor(direction),second=mod(first+1.,${pineViewCount}.);
  float shape=floor(plantType-(scenicCrown>1.5?19.:14.)+.5);
  float a=shape*${pineViewCount}.+first,b=shape*${pineViewCount}.+second;
  vec2 texel=clamp(uv,vec2(.025),vec2(.975));
  scenicUV=vec4((vec2(mod(a,${pineViewColumns}.),floor(a/${pineViewColumns}.))+texel)*vec2(${1/pineViewColumns},${1/pineViewRows}),
                (vec2(mod(b,${pineViewColumns}.),floor(b/${pineViewColumns}.))+texel)*vec2(${1/pineViewColumns},${1/pineViewRows}));
  scenicBlend=smoothstep(0.,1.,fract(direction));
 }
 C=tint;typeSeed=vec2(kind,traits.w);
 P=inst.xyz+inst.w*(position.x*right*span*width+(uv.y-.03)*up*tall);
 float shift=crownLean(plantType,traits.w)*projected.x*traits.x+(traits.w-.5)*.078*projected.y*traits.y;
 float breeze=sin(clockT*1.56+inst.z*.063)+.37*sin(2.24*clockT+traits.z);
 float swayHeight=scenicCrown>.5?max(0.,(uv.y-${pineProjection.base})/${pineProjection.scale}):uv.y;
 P+=inst.w*(right*shift+vec3(.017*gust*breeze,0.,0.))*swayHeight*swayHeight;
 gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
export const treeF=common+vegetationMaterial+treeDither+`
varying vec3 P,C;
varying vec2 V,local,typeSeed;
varying float transition,scenicCrown;
varying vec4 scenicUV;
varying float scenicBlend;
uniform sampler2D crown,scenicCrownMap,lakeCrownViews;
vec4 treeView(vec2 uv){
 if(scenicCrown<1.5)return texture2D(scenicCrownMap,uv);
 // Coverage-weighted leaf tone and a separate, winter-persistent wood channel.
 vec3 sampleTree=texture2D(lakeCrownViews,uv).rgb;
 float rank=.49+.29*sin(dot(floor(local*35.),vec2(12.29,4.19))+typeSeed.y);
 return vec4(sampleTree,rank*sampleTree.g);
}
void main(){
 if(transition<1.&&crownDither()>=transition)discard;
 vec4 pix=texture2D(crown,V);
 if(scenicCrown>.5)pix=mix(treeView(scenicUV.xy),treeView(scenicUV.zw),scenicBlend);
 float pine=evergreen(typeSeed.x);
 float loss=leafLoss(pine,typeSeed.y);
 // Keep filtered small leaves through the shared distance blend, without
 // giving every distant crown an opaque rectangular border.
 float range=distance(cameraPosition,P);
 float coverage=mix(.27,.175,smoothstep(240.,1200.,range));
 coverage+=.043*(typeSeed.y-.5)*smoothstep(148.,485.,range);
 float fringe=scenicCrown>.5&&mirror<.5?max(.018,min(.13,fwidth(max(pix.g,pix.b))*.65)):0.;
 if(max(pix.g,pix.b)<coverage-fringe)discard;
 float drop=hash(floor(V*vec2(664.,${166*crownAtlasRows}.))+typeSeed.y*311.);
 float retention=.70*clamp(pix.a/max(.30,pix.g),0.,1.)+.30*drop;
 bool leaf=pix.g>=coverage-fringe&&retention>loss;
 if(!leaf&&pix.b<.29)discard;
 float tone=clamp(pix.r/max(.42,pix.g),.1,1.);
 // Recover side lighting in camera space without rotating the sunlight with the camera.
 vec3 cardRight=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]);
 vec3 n=normalize(cardRight*((local.x-.5)*1.4)+vec3(.16*(tone-.5),.34+tone*.52,-.19));
 float shade=shadow(P);
 vec3 col=leaf?leafColor(C,typeSeed.x,typeSeed.y,tone,local.y):vec3(.223,.18,.133);
 if(leaf){
  float layer=smoothstep(.12,.82,local.y+.15*(typeSeed.y-.5));
  float clump=smoothstep(.24,.77,tone+.19*(typeSeed.y-.5));
  col*=mix(vec3(.62,.70,.77),vec3(1.06,1.055,.985),layer)*(.89+.19*clump);
 }
 if(leaf&&scenicCrown>.5)col*=mix(.92,1.025,smoothstep(.12,.86,local.y));
 vec3 lit=lighting(col,leaf?.27+.73*max(0.,dot(n,sun)):.40,shade);
 if(leaf)lit+=leafGlint(n,P,pine,tone,shade);
 float alpha=fringe>0.?smoothstep(coverage-fringe,coverage+fringe,max(pix.g,pix.b)):1.;
 gl_FragColor=vec4(haze(lit,P),alpha);
}`;
export const waterV=`
uniform mat4 reflM;
varying vec3 P;
varying vec4 proj;
void main(){P=position;proj=reflM*vec4(P,1.);gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);}`;
export const waterF=common+gardenContact+shoreDistanceGLSL+`
uniform sampler2D refTex,rippleTile;
uniform highp sampler2DArray groundTiles;
uniform mat4 reflM;
uniform vec2 supports[16],refSize;
uniform float refReady;
varying vec3 P;
varying vec4 proj;

// Both layers follow world-space flow, with the ripples crossing the slower swell.
vec4 flowLayer(vec2 p,mat2 turn,vec2 speed,float scale,float time,vec2 warp){
 vec2 uv=turn*p*scale+speed*time+warp;
 vec4 tile=texture2D(rippleTile,uv)*2.-1.;
 return vec4(vec2(dot(turn[0],tile.xy),dot(turn[1],tile.xy)),tile.zw);
}
// Fixed in lake coordinates so wind cannot move the snow cover.
float iceField(vec2 p){
 vec2 cell=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(cell),hash(cell+vec2(1.,0.)),f.x),
            mix(hash(cell+vec2(0.,1.)),hash(cell+1.),f.x),f.y);
}
vec3 reflectedSky(vec3 r){
 float height=1.-exp(-max(0.,r.y)*2.7);
 vec3 high=mix(mix(vec3(.16,.36,.60),vec3(.36,.39,.52),dusk),vec3(.026,.054,.107),night);
 return mix(air(),high,height);
}
void main(){
 vec3 eye=normalize(cameraPosition-P),plane=normalize(vec3(0.,1.,.00265));
 float distanceToEye=distance(P,cameraPosition),facing=clamp(dot(eye,plane),.08,1.);
 vec2 p=P.xz;
 float garden=(1.-smoothstep(268.,370.,abs(p.x+133.)))*(1.-smoothstep(313.,520.,abs(p.y+792.)));
 float island=(1.-smoothstep(82.,174.,abs(p.x+268.)))*(1.-smoothstep(77.,147.,abs(p.y+807.)));
 float jinshan=(1.-smoothstep(62.,105.,abs(p.x-53.)))*(1.-smoothstep(70.,115.,abs(p.y+856.)));
 float bank=bankDistance(p);
 float capturedDepth=texture2D(land,(p+6144.)/vec2(12288.,18432.)).b;
 // The coarse land channel is a depth hint, not a measured lake bed. Keep
 // clear shallows at the bank without turning open water into mottled shoals.
 float depth=mix(.07+.101*bank,1.25+1.95*capturedDepth,smoothstep(7.,18.,bank));
 depth=mix(depth,.13+.15*bank+.006*bank*bank,jinshan);
 // Stone-sided sluice channels deepen quickly beyond their retaining walls.
 float sluice=(1.-smoothstep(35.,39.,abs(p.x+114.)))*(1.-smoothstep(21.,26.,abs(p.y+797.)));
 depth+=sluice*smoothstep(.08,3.7,bank)*.78;
 float shelfBand=garden*(1.-smoothstep(1.2,7.,bank))*(1.-sluice);
 depth*=1.+shelfBand*(.46*(noise(p*.72)-.5)+.24*(noise(p*.19)-.5));
 float shallowness=1.-smoothstep(.18,1.87,depth);
 float nearBank=1.-smoothstep(1.1,8.8,bank);
 float lee=island*(1.-smoothstep(7.,41.,bank));
 float shelter=garden*mix(.16,.65,island)*nearBank*(1.-.78*weather);
 vec2 bridgeShelter;
 float contact=gardenWaterContact(P,bank,bridgeShelter);
 // The lee of the planted southwest bend shelters the floating leaves.
 float cove=(1.-smoothstep(7.,10.,abs(p.x+274.)))*(1.-smoothstep(11.,14.,abs(p.y+785.)));
 cove*=1.-smoothstep(1.6,3.9,bank);
 float shadeEdge=cove*(1.-smoothstep(.48,1.56,bank+.41*(noise(p*2.18)-.5)));
 contact=max(contact,.37*shadeEdge);

 float t=clockT*mix(1.,.77,garden);
 float windPatch=noise(p*.046+vec2(t*.009,-t*.017));
 float warp=noise(p*vec2(.032,.058)+t*.007);
 float gusts=(.59+.69*gust)*mix(.57,1.20,smoothstep(.21,.82,windPatch))*(1.+.36*weather);
 const mat2 swellFrame=mat2(.913,.408,-.408,.913),rippleFrame=mat2(.422,-.907,.907,.422);
 vec2 swellWarp=vec2(warp*.108,windPatch*.075);
 vec4 wave=flowLayer(p,swellFrame,vec2(-.015,.008),.078,t,swellWarp);
 // The long crosswind pattern interrupts the repeated bands on the lake.
 float crossed=max(jinshan,garden*(.48+.45*island));
 if(crossed>.001){
  vec4 crossing=flowLayer(p,rippleFrame,vec2(-.009,-.012),.047,t,vec2(-windPatch*.13,warp*.12));
  wave=mix(wave,wave*.64+crossing*.36,crossed);
 }
 vec4 ripple=flowLayer(p,rippleFrame,vec2(.068,-.041),.310,t,vec2(windPatch*.19,-warp*.14));
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float decay=1.-smoothstep(740.,3250.,distanceToEye);
 float distantRipple=1.-smoothstep(.31,1.52,footprint);
 float iceCover=smoothstep(.18,.91,snow());
 float agitation=gusts*decay*(1.-.85*iceCover);
 float aerial=smoothstep(.42,.84,facing);
 vec2 swellSlope=wave.xy*(.142-.038*shelter)*(1.-garden*(.17+.19*aerial))*(1.-jinshan*.18)*agitation;
 vec2 fineSlope=ripple.xy*(.084-.023*shelter)*agitation*distantRipple;
 // The stone toe shelters the reflection. Keep a broken, narrower
 // ripple at each mouth without displacing the reflected pier away from it.
 vec2 still=bridgeShelter*(1.-.79*weather)*(1.-iceCover)*(1.-smoothstep(48.,142.,distanceToEye));
 float protectedWater=max(dot(still,vec2(.69,.29)),.56*cove*(1.-.68*weather)*(1.-iceCover));
 vec2 slope=swellSlope*(1.-protectedWater)+fineSlope*(.31-.18*still.x+.11*still.y);
 // Short, grazing ripples around the stone shelves. Let the wind and
 // ice mask them; use a smaller normal perturbation for the reflected image.
 float runup=nearBank*garden*(1.-iceCover)*(1.-.65*weather)*distantRipple;
 float lap=sin(bank*8.4-1.79*t+warp*6.+ripple.z)*runup;
 slope+=.009*lap*ripple.xy;
 // Short transverse trains travel along the stone edge. The signed
 // derivative points away from the shore even around a change of bearing.
 vec2 mapX=dFdx(p),mapY=dFdy(p);
 float det=mapX.x*mapY.y-mapX.y*mapY.x;
 vec2 grad=vec2(mapY.y,-mapY.x)*dFdx(bank)+vec2(-mapX.y,mapX.x)*dFdy(bank);
 vec2 shoreNormal=grad*sign(det)/max(length(grad),.0000001);
 float crestPhase=bank*5.84-2.36*t+wave.z*1.4+warp*3.1;
 float edgeWaves=runup*(1.-smoothstep(.12,.57,footprint))*smoothstep(.07,.92,bank);
 slope+=shoreNormal*edgeWaves*(.019*sin(crestPhase)+.009*sin(crestPhase*1.77-.57*t));
 float eddy=0.;
 if(abs(p.y-1386.)<75.&&abs(p.x+135.)<175.){
  for(int i=0;i<16;i++){
   vec2 q=p-supports[i];q.y*=q.y>0.?.57:1.;
   float d=length(q);
   float strength=(1.-smoothstep(1.,9.,d))*sin(d*3.8-clockT*2.84+noise(q*.48));
   slope+=q/max(.12,d)*strength*.029;
   eddy+=strength;
  }
 }
 float drizzle=0.;
 if(weather>.8&&season<2.65&&distanceToEye<210.){
  vec2 cell=p*1.37,center=fract(cell)-.5;
  float phase=fract(t*1.38+hash(floor(cell)));
  center-=vec2(hash(floor(cell)+.3)-.5,hash(floor(cell)+.8)-.5)*.33;
  drizzle=exp(-abs(length(center)-phase*.32)*54.)*(1.-phase);
  drizzle*=smoothstep(.8,1.,weather)*(1.-smoothstep(.09,.52,fwidth(p.x)));
  slope+=center*.32*drizzle;
 }

 // The long waves bend the image. Fine ripples primarily redistribute the highlights.
 vec3 reflectionNormal=normalize(plane+vec3(slope.x,0.,slope.y));
 vec3 n=normalize(plane+vec3(slope.x+fineSlope.x*.69,0.,slope.y+fineSlope.y*.69));
 vec3 reflected=reflect(-eye,reflectionNormal),flatReflection=reflect(-eye,plane);
 vec4 angular=reflM*vec4(reflected-flatReflection,0.);
 vec2 ndc=proj.xy/max(.001,proj.w);
 vec2 uv=ndc*.5+.5;
 float grazing=pow(1.-facing,3.);
 float dawnGlow=dusk*dawn,evening=dusk*(1.-dawn);
 float rippleSize=(.205+.073*grazing)*(1.-.30*shelter-.19*lee*(1.-.76*weather))*(1.-garden*aerial*.20);
 vec2 shift=clamp((angular.xy-ndc*angular.w)*(.5*rippleSize),vec2(-.034,-.027),vec2(.034,.027));
 vec2 sampleUV=uv+shift*(1.-.42*still.x);
 float screenEdge=min(min(sampleUV.x,sampleUV.y),1.-max(sampleUV.x,sampleUV.y));
 float useful=smoothstep(.002,.067,screenEdge)*step(.001,proj.w)*refReady;
 // Filter the reflection footprint before conditional sampling. Grazing views keep their silhouettes.
 vec2 texelUV=sampleUV*refSize;
 float stretch=max(length(dFdx(texelUV)),length(dFdy(texelUV)));
 vec3 reflection=reflectedSky(reflected);
 if(useful>.001){
  float blurPixels=(.39+1.46*weather+.48*gusts+evening*.59+night*.41+dawnGlow*.24+.64*facing)
   *mix(1.22,.51,grazing)*mix(1.,.60,shelter);
  // Lake reflections keep the roof/tree silhouette but lose sub-pixel window
  // detail as the footprint grows. Avoid an equally sharp duplicate facade.
  blurPixels+=garden*(.65+.85*aerial+.45*smoothstep(18.,145.,distanceToEye))*(1.-.46*shelter)*(1.-.55*iceCover);
  blurPixels*=1.-.34*protectedWater;
  blurPixels*=1.-.16*garden*(1.-aerial)*(.42+.58*grazing)*(1.-.6*weather);
  float lod=log2(max(1.,max(blurPixels,stretch*.66)));
  vec3 mirrorColor=textureLod(refTex,sampleUV,lod).rgb;
  if(quality>.5){
   vec2 spread=vec2(.50,1.04)*blurPixels/refSize;
   vec3 soft=(textureLod(refTex,sampleUV+spread,lod).rgb+textureLod(refTex,sampleUV-spread,lod).rgb)*.5;
   mirrorColor=mix(mirrorColor,soft,mix(.35,.20,grazing));
  }
  float lamp=smoothstep(.055,.27,mirrorColor.r-mirrorColor.b*.61);
  mirrorColor=mix(mirrorColor,reflectedSky(reflected),garden*aerial*smoothstep(10.,18.,bank)*.15);
  reflection=mix(reflection,mirrorColor*(1.+.20*lamp*night),useful);
 }
 vec3 water=mix(vec3(.087,.292,.303),vec3(.102,.236,.218),garden);
 // Absorption depends on the path through the water, including oblique views.
 float pathLength=depth/max(.47,facing);
 float mineral=1.-exp(-pathLength*.69);
 vec3 lake=mix(vec3(.158,.364,.292),vec3(.049,.176,.224),mineral);
 water=mix(water,lake,.84*garden*(1.-.45*weather));
 // Break the bank colour into shallow sediment bands before reflections are
 // composited. This keeps the waterline legible from both low and aerial views.
 float shoreGrain=.5+.28*ripple.z+.22*wave.z;
 water=mix(water,water*vec3(.89,1.02,.94),nearBank*(.12+.12*shoreGrain));
 water=mix(water,vec3(.159,.254,.283),dawnGlow*.66);
 water=mix(water,vec3(.209,.253,.294),evening*.57);
 water=mix(water,vec3(.019,.057,.086),night);
 float shade=shadow(P+vec3(0.,mix(.49,.046,cove),0.),cove,1.)*(1.-.57*contact);
 float waveLit=clamp(dot(n,sun)-dot(plane,sun),-.18,.18);
 water*=.89+.18*shade+.31*waveLit;
 float bands=clamp(.43*wave.z+.22*ripple.z*distantRipple,-.25,.31)*(1.-jinshan*.39);
 water+=vec3(.041,.064,.062)*bands*agitation*(1.-night*.77);
 vec3 through=refract(-eye,n,.751);
 vec2 bottom=p+through.xz*depth/max(.40,-through.y);
 float sediment=.61*noise(bottom*.67)+.39*noise(bottom*2.61);
 vec2 grains=bottom*3.7+noise(bottom*.44)*.70;
 vec2 cell=floor(grains),stone=fract(grains)-.5;
 float pebble=1.-smoothstep(.24,.48,length(stone*vec2(.82,1.12)));
 pebble*=smoothstep(.39,.74,hash(cell))* (1.-smoothstep(.23,1.14,max(fwidth(grains.x),fwidth(grains.y))));
 vec3 bed=mix(vec3(.244,.264,.178),vec3(.603,.524,.362),smoothstep(.23,.78,sediment));
 bed=mix(bed,vec3(.351,.348,.288),pebble*.48);
 float toe=1.-smoothstep(.54,2.45+warp*.68,bank);
 bed=mix(bed,vec3(.40,.359,.283)*(.83+.34*sediment),toe*.69);
 float clarity=shelfBand*(1.-smoothstep(42.,210.,distanceToEye))*(1.-iceCover);
 float bottomDiffuse=.65;
 if(clarity>.004){
  vec2 sandUV=bottom*.49+vec2(.08,-.065)*sediment;
  vec3 sand=texture(groundTiles,vec3(sandUV,12.)).rgb;
  vec3 grain=texture(groundTiles,vec3(sandUV,13.)).rgb;
  vec3 gravel=sand*vec3(.87,.99,.96);
  float weed=smoothstep(.47,.73,sediment+.11*(grain.b-.6));
  bed=mix(bed,mix(gravel,gravel*vec3(.59,.82,.54),weed),clarity*.89);
  bottomDiffuse+=clarity*dot(grain.xy-.5,sun.xz)*.73;
  vec2 rocks=mat2(.8,.6,-.6,.8)*bottom*.124;
  vec3 chips=texture(groundTiles,vec3(rocks,16.)).rgb;
  vec3 relief=texture(groundTiles,vec3(rocks,17.)).rgb;
  float loose=smoothstep(.27,.69,sediment)*clarity*(1.-smoothstep(1.8,4.6,bank));
  bed=mix(bed,chips*vec3(.77,.88,.73),loose*.8);
  bottomDiffuse+=loose*dot(relief.xy-.5,sun.xz)*.64;
 }
 vec3 bedLight=lighting(bed,bottomDiffuse,shade)*(1.-.24*weather);
 float transmission=exp(-depth*(.85+.37*weather)/max(.26,facing))*shallowness;
 transmission=mix(transmission,min(.9,transmission*1.13),clarity*smoothstep(.26,.77,facing));
 transmission*=1.-jinshan*smoothstep(2.3,7.1,bank)*.57;
 // Refract toward the submerged shoulder, 35 cm below the waterline.
 // The bed is analytic here, so keep the lip aligned with the model at
 // oblique views and dissolve it under a rough or frozen surface.
 if(still.x>.01&&facing>.22){
  vec2 shelf=p+through.xz*(.354/max(.40,-through.y));
  float lip=1.-smoothstep(.046,.098,shoeDistance(shelf));
  float visible=lip*smoothstep(.22,.72,facing)*still.x;
  bedLight=mix(bedLight,lighting(vec3(.32,.305,.218)*(.79+.33*sediment),.61,shade),visible);
  transmission=mix(transmission,.49,visible);
 }
 vec3 attenuation=exp(-min(pathLength,6.)*vec3(.43,.13,.16));
 bedLight=bedLight*mix(vec3(1.),attenuation,garden)+water*(1.-attenuation)*garden;
 vec3 base=mix(water,bedLight,transmission*.91);
 base+=vec3(.071,.076,.056)*max(0.,lap)*max(0.,ripple.w)*shade*(1.-night);
 base*=1.-.18*garden*(1.-smoothstep(.42,1.64,bank+.32*(shoreGrain-.5)));
 float shoalDetail=1.-smoothstep(30.,155.,distanceToEye);
 float focus=abs(sin(bottom.x*3.9+wave.z*2.1+t*1.13)+sin(bottom.y*3.54-wave.z*2.6-t*.78));
 float caustics=(1.-smoothstep(.026,.24+fwidth(focus)*.5,focus))*(1.-smoothstep(.16,1.25,fwidth(focus)));
 base+=vec3(.10,.111,.063)*caustics*(1.-.87*cove)*transmission*shoalDetail*(1.-night)*(1.-weather)*shade;
 float fresnel=pow(1.-clamp(dot(reflectionNormal,eye),0.,1.),4.15);
 float clearWater=.275+.037*garden+.066*dawnGlow+.03*evening-.055*night;
 float mirrorWeight=mix(clearWater,.87+.04*dawnGlow-.07*night,fresnel);
 mirrorWeight+=garden*(1.-aerial)*(.047+.075*lee)*(1.-fresnel)*(1.-.78*weather);
 mirrorWeight*=1.-garden*(.055+.055*aerial)*(1.-.58*night)*(1.-.55*iceCover);
 mirrorWeight*=1.-transmission*.52;
 mirrorWeight*=1.+.058*wave.z*agitation*(1.-fresnel*.62);
 mirrorWeight=mix(mirrorWeight,.83,.24*protectedWater*(1.-aerial));
 vec3 co=mix(base*(1.-contact),reflection,mirrorWeight)*(1.-.32*contact);
 // Integrated solar lobe and weak moving capillary glints, both filtered at distance.
 vec3 halfDirection=normalize(sun+eye);
 float gloss=max(dot(n,halfDirection),0.);
 float lobe=pow(gloss,mix(218.,98.,clamp(gusts*.34+weather*.46,0.,1.)));
 float fineCrest=smoothstep(.31,.77,ripple.w)*distantRipple;
 float sharp=pow(gloss,360.)*(.24+.76*fineCrest);
 float sparkle=pow(gloss,184.)*smoothstep(.44,.91,ripple.w+.23*wave.w)*distantRipple;
 float highlight=min(.48,lobe*(.24+.29*dusk)+sharp*.098+sparkle*.093*garden);
 vec3 sunTint=mix(vec3(.96,.94,.79),mix(vec3(1.,.733,.433),vec3(1.,.862,.605),dawn),dusk);
 co+=highlight*sunTint*(1.-night)*(1.-.73*weather)*(.26+.74*shade)*(1.-iceCover);
 float rim=smoothstep(.16,.57,wave.w)*(.71+.29*fineCrest)*(1.-jinshan*.36);
 co+=vec3(.056,.081,.084)*rim*agitation*(.42+.58*fresnel)*(1.-night*.86)*(.58+.42*shade);
 float wash=(1.-smoothstep(.68,1.9,bank))*smoothstep(.60,.86,.61*noise(p*.46)+.39*windPatch);
 co+=vec3(.047,.061,.052)*wash*(1.-night)*(.66+.34*weather);
 co+=vec3(.24,.29,.27)*(drizzle*.27+max(0.,eddy)*.09)*(1.-night*.57);
 if(snow()>.001){
  vec2 flow=mat2(.8,-.6,.6,.8)*p;
  vec2 bend=vec2(iceField(flow*.097),iceField(flow*.14+37.))-.5;
  vec2 driftUV=flow+4.7*bend;
  vec2 ice=driftUV*.202+noise(p*.52)*.13;
  vec2 iceCell=floor(ice),f=fract(ice);
  float first=9.,second=9.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
   vec2 g=vec2(float(i),float(j));
   vec2 seed=.2+.6*vec2(hash(iceCell+g),hash(iceCell+g+49.1));
   float r2=length(g+seed-f);
   second=min(second,max(first,r2));first=min(first,r2);
  }
  float crack=1.-smoothstep(.002,.026,second-first);
  float cloud=.57*iceField(driftUV*.064)+.26*iceField(p*.173)+.17*noise(flow*.78);
  vec3 iceColor=mix(vec3(.35,.46,.54),vec3(.72,.79,.83),cloud*.74+shallowness*.22);
  iceColor+=.158*crack*(1.-smoothstep(45.,345.,distanceToEye));
  float blanket=.54*iceField(driftUV*vec2(.089,.156))+.25*cloud+.21*noise(driftUV*.53);
  float drift=smoothstep(.34,.89,blanket+.14*shallowness-.047*capturedDepth);
  iceColor=mix(iceColor,vec3(.918,.939,.951),drift*.84);
  float seal=smoothstep(.12,.96,snow()+.25*shallowness-.13*capturedDepth);
  co=mix(co,mix(iceColor*(1.-night*.79)*(.74+.22*shade-.13*weather),reflection,.15-.11*drift),seal);
 }
 gl_FragColor=vec4(haze(co,P),1.);
}`;
