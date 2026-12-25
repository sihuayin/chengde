// Coordinates are in scene metres. Beds cross mesh and terrain boundaries,
// and each scale fades according to its projected pixel footprint.
export const rockMaterial=`
float rockFilter(float footprint){return 1.-smoothstep(.23,.76,footprint);}
float rockNoise(vec2 p,float footprint){
 return textureLod(noiseTex,p/256.,log2(max(1.,footprint))).r;
}
float rockSeam(float course,float width,float footprint,out float rim){
 float a=fract(course+.5)-.5;
 float aa=min(.095,footprint*.43);
 float line=1.-smoothstep(width*.32,width+aa,abs(a));
 rim=sign(a)*(1.-smoothstep(width,width*2.55+aa,abs(a)))*smoothstep(.0,width*.67,abs(a));
 return line;
}
vec3 sandstone(vec3 p,vec3 normal,vec3 base,float footprint,float strength,out vec3 micro){
 vec3 bedAxis=vec3(.102,1.,-.082);
 vec3 jointAxis=vec3(.79,.064,.62);
 float h=dot(p,bedAxis);
 float u=dot(p,jointAxis);
 vec2 face=vec2(u,h);
 float warp=rockNoise(face*vec2(.059,.113),footprint*.113);
 float clay=rockNoise(face*vec2(.034,.39)+vec2(.7,warp*.63),footprint*.39);
 float stain=rockNoise(face*vec2(.36,.054)+vec2(2.4,0.),footprint*.36);
 float darkRun=smoothstep(.48,.82,stain);
 // Erosion interrupts bedding on sloping ground. Joints do not
 // continue unbroken through successive beds.
 float cliff=smoothstep(.46,.86,length(normal.xz));
 float bed=h*.54+.69*warp+.18*sin(u*.38)+.21*clay;
 float fracture=rockNoise(face*vec2(.16,.27)+warp,footprint*.27);
 float fine=h*2.78+.37*warp+.14*sin(u*.61+h*.09);
 float crosscut=u*.23+.18*sin(h*.44)+.71*warp+.43*fracture;
 float broad=rockFilter(footprint*.61),lamina=rockFilter(footprint*2.95);
 float across=rockFilter(footprint*.38);
 float shelfEdge,fineEdge,crackEdge;
 float shelf=rockSeam(bed,.058,footprint*.55,shelfEdge)*broad;
 float joint=rockSeam(crosscut,.034,footprint*.32,crackEdge)*across;
 float filament=rockSeam(fine,.055,footprint*2.78,fineEdge)*lamina;
  shelf*=cliff*smoothstep(.22,.62,stain+.14*warp);
 shelfEdge*=cliff;
 float split=cliff*smoothstep(.39,.78,fracture+.14*stain);
 joint*=split;
 crackEdge*=split;
 filament*=cliff;
 fineEdge*=cliff;
 float grit=rockFilter(footprint*4.4);
 float grains=0.;
 vec2 chips=vec2(0.);
 if(grit>.001){
  vec2 uv=face*vec2(4.1,3.4)+.27*warp;
  float center=rockNoise(uv,footprint*4.4);
  grains=center-.5;
  chips=vec2(rockNoise(uv+vec2(.51,0.),footprint*4.4),
   rockNoise(uv+vec2(0.,.51),footprint*4.4))-center;
 }
 float erosion=.54+.46*rockNoise(p.xz*.087+vec2(h*.028,-h*.034),footprint*.09);
 vec3 warm=mix(vec3(.61,.34,.24),vec3(.79,.56,.389),smoothstep(.24,.77,clay));
 vec3 color=mix(base,warm,.22+.28*strength);
 color*=.83+.24*clay+.091*erosion-.118*darkRun-.19*shelf-.16*joint-.094*filament+.26*grains*grit;
 color+=vec3(.052,.045,.032)*max(0.,shelfEdge)*broad;
 color*=1.-wetness*(.115+.13*darkRun);
 vec3 slope=bedAxis*(.29*shelfEdge*broad+.14*fineEdge*lamina+.07*sin(bed*6.283)*broad*cliff)
  +jointAxis*(.24*crackEdge*across*smoothstep(.25,.72,warp+.14*stain)+.14*chips.x*grit)+bedAxis*(.14*chips.y*grit);
 slope-=normal*dot(normal,slope);
 micro=normalize(normal+slope*strength);
 return color;
}
`;

// Two oblique projections share the horizontal bedding and blend at corners.
// Read the normal lobes in the corresponding world planes, never in view space.
export const cliffScan=`
uniform highp sampler2DArray groundTiles;
vec3 cliffFinish(vec3 p,vec3 n,inout vec3 micro,vec3 albedo,float footprint){
 float visibility=1.-smoothstep(.52,2.85,footprint);
 if(visibility<.001)return albedo;
 float h=p.y+.104*p.x-.053*p.z;
 float warp=.053*sin(p.x*.57+p.y*.18)+.047*sin(p.z*.53);
 float w=smoothstep(-.31,.31,abs(n.x)-abs(n.z));
 float lod=log2(max(1.,footprint*44.));
 vec2 uvA=vec2(p.x/12.7+warp,-h/9.6);
 vec2 uvB=vec2(p.z/12.7-warp,-h/9.6+.38);
 vec3 face=mix(textureLod(groundTiles,vec3(uvA,14.),lod).rgb,
               textureLod(groundTiles,vec3(uvB,14.),lod).rgb,w);
 vec3 a=textureLod(groundTiles,vec3(uvA,15.),lod).rgb;
 vec3 b=textureLod(groundTiles,vec3(uvB,15.),lod).rgb;
 vec3 relief=mix(vec3(a.r-.5,a.g-.5,0.),vec3(0.,b.g-.5,b.r-.5),w);
 float strength=visibility*(1.-smoothstep(.59,.95,abs(n.y)));
 micro=normalize(micro+strength*(relief-n*dot(n,relief))*.95);
 float rough=mix(a.b,b.b,w);
 return mix(albedo,albedo*(.50+face*vec3(1.03,1.48,2.19))*(1.-wetness*(1.-rough)*.19),strength);
}
`
