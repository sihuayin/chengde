import * as T from 'three'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {temporal} from './temporal.js'
// Contact shading from reconstructed surface positions, followed by light diffusion.
// The city's material shaders supply display-referred RGB, including the sky.
const screen=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const diffuse=`varying vec2 v;uniform sampler2D source;uniform vec2 delta;uniform float gate;
vec3 bright(vec2 p){
 vec3 c=texture2D(source,p).rgb;
 return c*mix(1.,smoothstep(.55,.97,dot(c,vec3(.31,.56,.13))),gate);
}
void main(){
 vec3 glow=bright(v)*.227;
 glow+=.3162*(bright(v-delta*1.385)+bright(v+delta*1.385));
 glow+=.0703*(bright(v-delta*3.231)+bright(v+delta*3.231));
 gl_FragColor=vec4(glow,1.);
}`
const depthGLSL=`float depthAt(vec2 uv){
 float d=texture2D(depthMap,uv).x;
 return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
}`
const shaftsGLSL=`float shafts(float z){
 // Integrate the height fog through illuminated and shaded parts of the camera ray.
 vec4 p=invView*vec4(v*2.-1.,.55,1.);
 vec3 dir=normalize(p.xyz/p.w-observer);
 float alignment=pow(max(0.,dot(dir,solar)),5.);
 float rayLen=min(z*1.12,1950.);
 vec3 shadowStart=(lightMatrix*vec4(observer,1.)).xyz*.5+.5;
 vec3 shadowDelta=mat3(lightMatrix)*dir*(rayLen*.5);
 float amp=0.,localHaze=0.;
 float steps=tier>1.5?15.:rayLen<150.?4.:7.;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
 for(int i=0;i<15;i++){
  if(float(i)>=steps)break;
  float t=(float(i)+jitter)/steps;
  vec3 q=observer+dir*rayLen*t;
  vec3 s=shadowStart+shadowDelta*t;
  float valid=1.-smoothstep(.43,.50,max(abs(s.x-.5),abs(s.y-.5)));
  float lit=step(s.z-.00008,texture2D(sunDepth,s.xy).r);
  float band=exp(-max(0.,q.y-17.)*.009);
  float shelf=.76+.24*cos(q.y*.044+q.x*.006+q.z*.008);
  amp+=mix(.52,lit,valid)*band*shelf*exp(-t*.85);
  // Short beams below the canopy follow real gaps in the shadow map.
  localHaze+=lit*valid*exp(-abs(q.y-12.)*.092)*(1.-smoothstep(48.,160.,rayLen*t));
 }
 float beam=localHaze/steps*smoothstep(16.,69.,rayLen)*(.12+.88*alignment)
  *(.015+.079*mist+.047*dawn+.03*dusk)*(1.-night);
 return beam+(amp/steps)*(.13+.74*alignment)*(.36+.57*mist+.76*dusk+.5*dawn)*min(1.,rayLen*.0015)*(1.-night);
}`
const atmosphere=`
varying vec2 v;
uniform sampler2D sunDepth,depthMap;
uniform vec2 clip;
uniform float tier,mist,dusk,dawn,night;
uniform vec3 observer,solar;
uniform mat4 invView,lightMatrix;
${depthGLSL}
${shaftsGLSL}
void main(){
 float z=depthAt(v);
 float intensity=z>16.&&night<.99?shafts(z):0.;
 gl_FragColor=vec4(intensity,log2(1.+z)/16.,0.,1.);
}`
const finish=`varying vec2 v;
uniform sampler2D src,depthMap,blurred;
uniform vec2 texel,clip;
uniform float exposure,dusk,night,focal,aperture,scalePx,tier,mist,dawn;
uniform vec3 solar,observer;
uniform mat4 invView,lightMatrix,reprojection,project148,eyeRay;
uniform float shutter;
uniform sampler2D sunDepth;
${depthGLSL}
${shaftsGLSL}
uniform sampler2D atmosphereMap;
void main(){
 float z=depthAt(v);
 vec3 c=texture2D(src,v).rgb;
 if(shutter>0.&&z<5500.){
  vec4 prev=reprojection*vec4(v*2.-1.,texture2D(depthMap,v).r*2.-1.,1.);
  vec2 delta=(prev.xy/max(prev.w,.01)*.5+.5-v)/texel;
  float speed=length(delta);
  if(prev.w>0.&&speed>.8&&speed<170.){
   vec2 streak=delta*min(.22,4.8/speed)*texel*shutter;
   vec3 sum=c*2.;
   float weight=2.;
   for(int j=-2;j<=2;j++){
    if(j==0)continue;
    vec2 q=v+streak*float(j)*.5;
    float w=1.-smoothstep(.05,.25,abs(depthAt(q)/z-1.));
    sum+=w*texture2D(src,q).rgb;weight+=w;
   }
   c=sum/weight;
  }
 }
 if(z<6800.){
  // Measure the occluder in world space. View-depth differences divided by a
  // screen radius exaggerate tiny terrain bends at grazing angles.
  // Keep the camera translation out of depth reconstruction. Subtracting
  // kilometre-scale world coordinates amplifies rounding into visible bands.
  vec3 surface=(eyeRay*vec4(v*2.-1.,0.,1.)).xyz*z;
  vec3 surfaceNormal=normalize(cross(dFdx(surface),dFdy(surface)));
  if(dot(surfaceNormal,observer-surface)<0.)surfaceNormal=-surfaceNormal;
  float radius=clamp(scalePx*3.8/z,2.5,26.);
  float ambient=0.,contact=0.;vec3 bounce=vec3(0.);
  vec3 blur=vec3(0.);
  float coc=aperture*smoothstep(.32,1.65,abs(1.-focal/max(1.,z)));
  vec2 a=vec2(.917,.4);
  float samples=tier<.5?5.:tier>1.5?14.:(z>260.&&coc<.03?5.:7.);
  float bounceSamples=tier>1.5?5.:3.;
  for(int k=0;k<14;k++){
   if(float(k)>=samples)break;
   a=mat2(-.73737,-.67549,.67549,-.73737)*a;
   float r=(float(k)+1.)/samples;
   vec2 offset=a*radius*r;
   // Depth is nearest-filtered. Reconstruct from the actual pixel centre.
   vec2 sampleUV=v+floor(offset+.5)*texel;
   float raw=texture2D(depthMap,sampleUV).r;
   float distanceZ=clip.x*clip.y/(clip.y-raw*(clip.y-clip.x));
   vec3 delta=(eyeRay*vec4(sampleUV*2.-1.,0.,1.)).xyz*distanceZ-surface;
   float range=max(.012,length(delta));
   float rise=dot(surfaceNormal,delta);
   float up=max(0.,rise-.022-1.2e-7*z*z/clip.x)/range;
   float valid=step(0.,sampleUV.x)*step(sampleUV.x,1.)*step(0.,sampleUV.y)*step(sampleUV.y,1.)*step(raw,.99999);
   ambient+=smoothstep(.13,.82,up)*(1.-smoothstep(.65,3.8,range))*valid;
   float prox=1.-smoothstep(.18,1.52,range);
   contact+=smoothstep(.10,.62,up)*prox*valid*(1.-r);
   if(tier>.5&&float(k)<bounceSamples&&z<175.){
    vec3 incident=texture2D(src,sampleUV).rgb;
    float visible=smoothstep(.025,.46,up)*(1.-smoothstep(.28,.85,abs(delta.y)));
    bounce+=max(incident-c*.44,vec3(0.))*valid*prox*visible*(5./bounceSamples);
   }
   if(coc>.03){
   vec2 q=v+a*sqrt(r)*coc*texel*scalePx*.004;
   float separation=abs(depthAt(q)-z)/max(1.,z);
   blur+=mix(texture2D(src,q).rgb,c,smoothstep(.12,.46,separation));
  }
  }
  // Short reflection rays from wet, near-horizontal surfaces. Reject discontinuities.
  if(tier>1.5&&mist>.12&&z<165.){
   vec4 w=invView*vec4(v*2.-1.,texture2D(depthMap,v).r*2.-1.,1.);
   vec3 pos=w.xyz/w.w,normal=normalize(cross(dFdx(pos),dFdy(pos)));
   if(normal.y>.86&&pos.y<68.){
    vec3 ray=reflect(normalize(pos-observer),normal);
    for(int j=1;j<=11;j++){
     float t=.12*float(j*j);
     vec4 q=project148*vec4(pos+ray*t,1.);
     vec2 uv=q.xy/q.w*.5+.5;
     if(q.w<=.0||any(greaterThan(abs(uv-.5),vec2(.49))))break;
     float diff=q.w-depthAt(uv);
     if(diff>0.&&diff<.12+.081*t){
      float weight=(1.-smoothstep(.34,.48,max(abs(uv.x-.5),abs(uv.y-.5))))*(1.-ray.y);
      c=mix(c,texture2D(src,uv).rgb,.21*mist*weight);
      break;
     }
    }
   }
  }
  if(coc>.03)c=mix(c,blur/samples,min(.89,coc));
  c+=min(bounce,vec3(.72))*(c+.14)*.134*(1.-smoothstep(66.,175.,z));
  c*=1.-min(.53,(.62*ambient+.93*contact)/samples)*(1.-smoothstep(130.,570.,z));
 }
 if(tier>.5&&z>16.&&night<.99){
  float scatter;
  if(tier<1.5){
   vec2 fog=texture2D(atmosphereMap,v).rg;
   // Re-evaluate pixels crossing a depth edge to keep roofs and railings sharp.
   scatter=abs(fog.g*16.-log2(1.+z))<.35?fog.r:shafts(z);
  }else scatter=shafts(z);
  c+=scatter*mix(vec3(.29,.32,.35),vec3(.61,.319,.144),dusk);
 }
 vec3 b=texture2D(blurred,v).rgb;
 c+=b*(.09+.12*dusk+.48*night)*(1.-c*.63);
 float l=dot(c,vec3(.24,.66,.10));
 // A soft shoulder keeps the sky and reflected clouds coloured. Scale
 // channels together so bright gold and red lacquer keep their hue.
 float daylight=1.-night;
 float mid=smoothstep(.04,.39,l)*(1.-smoothstep(.55,.91,l));
 c=mix(vec3(l),c,1.+.036*mid-.056*smoothstep(.68,.98,l));
 // Roll the midday greens gently towards the cool shadow colour.
 float green=smoothstep(.036,.178,c.g-max(c.r,c.b))*mid*daylight;
 c=mix(c,vec3(l),.13*green);
 // Keep deep timber readable, then restore local contrast in the midtones.
 float toe=1.-smoothstep(.08,.34,l);
 c+=vec3(.010,.013,.017)*toe*(1.-.68*night);
 c+=c*(1.-c)*(c-.416)*.405;
 float golden=daylight*dusk*mid*(1.-.68*mist);
 c+=golden*mix(vec3(.014,.001,-.010),vec3(.002,.006,.012),dawn);
 c+=vec3(.018,.008,-.006)*dusk*mid*daylight*(1.-mist*.58);
 c+=daylight*(vec3(.004,.011,.021)*(1.-smoothstep(.04,.49,l))+
    vec3(.028,.013,-.009)*smoothstep(.25,.82,l)*(.62+.38*dusk));
 // Retain a little skylight in the dark foliage and eaves at night.
 c+=night*vec3(.021,.029,.043)*smoothstep(.005,.086,l)*(1.-smoothstep(.14,.43,l));
 c*=1.-.18*pow(length((v-.5)*vec2(1.08,1.)),2.34);
 c*=exp2(exposure*.5);
 float peak=max(c.r,max(c.g,c.b));
 float over=max(0.,peak-.79);
 c*=1.-(over-.21*over/(.21+over))/max(.01,peak);
 gl_FragColor=vec4(clamp(c,0.,1.),1.);
}`
export function lenses(R,U){
 const target=new T.WebGLRenderTarget(2,2,{samples:Math.min(4,R.capabilities.maxSamples),depthTexture:new T.DepthTexture(2,2,T.UnsignedIntType)})
 const blurA=new T.WebGLRenderTarget(2,2,{depthBuffer:false}),blurB=blurA.clone()
 const V=new T.Vector2(),passCam=new T.Camera(),view=new T.Scene()
 const mat=(fragmentShader,d,vertexShader=screen)=>new T.ShaderMaterial({vertexShader,fragmentShader,depthTest:false,depthWrite:false,uniforms:Object.fromEntries(Object.entries(d).map(([k,value])=>[k,{value}]))})
 const taa=temporal(mat)
 const fxaa=mat(FXAAShader.fragmentShader,{tDiffuse:null,resolution:new T.Vector2()},FXAAShader.vertexShader)
 const fogTarget=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const antialiased=new T.WebGLRenderTarget(2,2,{depthBuffer:false})
 const blur=mat(diffuse,{source:null,delta:new T.Vector2(),gate:0})
 const previousClip=new T.Matrix4()
 let previous=-1,clock=-1
 const fx=mat(finish,{eyeRay:new T.Matrix4(),atmosphereMap:fogTarget.texture,project148:new T.Matrix4(),reprojection:new T.Matrix4(),shutter:0,exposure:0,src:target.texture,depthMap:target.depthTexture,blurred:blurB.texture,texel:new T.Vector2(),clip:new T.Vector2(),dusk:0,night:0,aperture:0,focal:1,scalePx:1,tier:1,observer:new T.Vector3(),solar:U.sun.value,invView:new T.Matrix4(),lightMatrix:U.shadowMatrix.value,sunDepth:U.depthTex.value,mist:0,dawn:0})
 const fog=new T.ShaderMaterial({vertexShader:screen,fragmentShader:atmosphere,depthTest:false,depthWrite:false,uniforms:fx.uniforms})
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),fx);plane.frustumCulled=false;view.add(plane)
 let prev=-1
 function draw(scene,cam,light,focus){
  R.getDrawingBufferSize(V)
  const {x:w,y:h}=V
  const tier=U.quality.value
  const useFXAA=tier===1&&w*h>=1800000
  if(w!==target.width||h!==target.height||prev!==tier){
   prev=tier;target.dispose()
   target.samples=tier===0||useFXAA?0:w*h>4500000?Math.min(2,R.capabilities.maxSamples):Math.min(4,R.capabilities.maxSamples)
   fogTarget.setSize(Math.ceil(w/4),Math.ceil(h/4))
   antialiased.setSize(useFXAA?w:1,useFXAA?h:1)
   target.setSize(w,h);blurA.setSize(Math.ceil(w/5),Math.ceil(h/5));blurB.setSize(blurA.width,blurA.height)
  }
  taa.begin(cam,U,w,h,U.clockT.value-clock)
  R.setRenderTarget(target);R.render(scene,cam)
  let resolved=taa.finish(R,cam,plane,view,passCam,target)
  if(useFXAA){
   fxaa.uniforms.tDiffuse.value=resolved
   fxaa.uniforms.resolution.value.set(1/w,1/h)
   plane.material=fxaa
   R.setRenderTarget(antialiased);R.render(view,passCam)
   resolved=antialiased.texture
  }
  plane.material=blur
  const u=blur.uniforms
  for(let i=0;i<2;i++){
   u.gate.value=1-i;u.source.value=i?blurA.texture:resolved
   u.delta.value.set(i?0:6/w,i?6/h:0);R.setRenderTarget(i?blurB:blurA);R.render(view,passCam)
  }
  plane.material=fx
  const v=fx.uniforms
  v.src.value=resolved
  v.tier.value=tier;v.mist.value=U.weather.value;v.dawn.value=U.dawn.value
  v.invView.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  v.eyeRay.value.copy(cam.matrixWorld).setPosition(0,0,0).multiply(cam.projectionMatrixInverse)
  v.reprojection.value.multiplyMatrices(previousClip,v.invView.value)
  v.observer.value.copy(cam.position);v.project148.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  v.texel.value.set(1/w,1/h);v.clip.value.set(cam.near,cam.far)
  v.night.value=Math.max(0,light-1);v.dusk.value=1-Math.abs(1-light)
  v.exposure.value=U.exposure.value;v.focal.value=focus||1;v.aperture.value=focus?U.iris.value:0
  v.scalePx.value=h/(2*Math.tan(cam.fov*Math.PI/360))
  const dt=U.clockT.value-clock
  v.shutter.value=tier>0&&U.cut!=null&&previous===U.cut&&dt>0&&dt<.12?Math.min(1,.043/dt):0
  if(tier===1&&v.night.value<.99){
   plane.material=fog;R.setRenderTarget(fogTarget);R.render(view,passCam)
   plane.material=fx
  }
  R.setRenderTarget(null);R.render(view,passCam)
  previousClip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  previous=U.cut;clock=U.clockT.value
 }
 return draw
}
