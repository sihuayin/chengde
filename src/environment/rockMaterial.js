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
 float bed=h*.54+.39*warp+.12*sin(u*.38);
 float fine=h*2.78+.37*warp+.14*sin(u*.61+h*.09);
 float crosscut=u*.29+.12*sin(h*.44)+.32*warp;
 float broad=rockFilter(footprint*.61),lamina=rockFilter(footprint*2.95);
 float across=rockFilter(footprint*.38);
 float shelfEdge,fineEdge,crackEdge;
 float shelf=rockSeam(bed,.058,footprint*.55,shelfEdge)*broad;
 float joint=rockSeam(crosscut,.034,footprint*.32,crackEdge)*across;
 float filament=rockSeam(fine,.055,footprint*2.78,fineEdge)*lamina;
 joint*=smoothstep(.25,.72,warp+.14*stain);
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
 vec3 slope=bedAxis*(.29*shelfEdge*broad+.14*fineEdge*lamina+.07*sin(bed*6.283)*broad)
  +jointAxis*(.24*crackEdge*across*smoothstep(.25,.72,warp+.14*stain)+.14*chips.x*grit)+bedAxis*(.14*chips.y*grit);
 slope-=normal*dot(normal,slope);
 micro=normalize(normal+slope*strength);
 return color;
}
`;
