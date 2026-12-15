import * as T from 'three'
// Extreme preset only. Reproject the previous colour with camera motion.
// Logarithmic depth in alpha rejects old background exposed at silhouettes.
const resolve=`varying vec2 v;
uniform sampler2D current,depthMap,history;
uniform mat4 inverseVP,previousVP;
uniform vec2 pixel,clip;
uniform float weight;
void main(){
 float d=texture2D(depthMap,v).r;
 float z=clip.x*clip.y/(clip.y-d*(clip.y-clip.x));
 vec3 c=texture2D(current,v).rgb;
 if(weight>.01&&z<6000.){
  vec4 world=inverseVP*vec4(v*2.-1.,d*2.-1.,1.);
  vec4 old=previousVP*(world/world.w);
  vec2 q=old.xy/max(.01,old.w)*.5+.5;
  if(old.w>.01&&all(lessThan(abs(q-.5),vec2(.499)))){
   vec4 past=texture2D(history,q);
   float reject=smoothstep(.04,.14,abs(past.a*16.-log2(1.+old.w)));
   vec3 low=c,high=c;
   for(int i=0;i<4;i++){
    vec2 dir=i<2?vec2(float(i*2-1),0.):vec2(0.,float(i*2-5));
    vec3 nearby=texture2D(current,v+pixel*dir).rgb;
    low=min(low,nearby);high=max(high,nearby);
   }
   vec3 prior=clamp(past.rgb,low,high);
   float confidence=1.-smoothstep(.08,.4,length(prior-c));
   c=mix(c,prior,weight*confidence*(1.-reject));
  }
 }
 gl_FragColor=vec4(c,log2(1.+z)/16.);
}`
export function temporal(mat){
 const history=[0,1].map(()=>new T.WebGLRenderTarget(2,2,{depthBuffer:false}))
 const pass=mat(resolve,{current:null,depthMap:null,history:null,inverseVP:new T.Matrix4(),previousVP:new T.Matrix4(),pixel:new T.Vector2(),clip:new T.Vector2(),weight:0})
 const dir=new T.Vector3(),oldDir=new T.Vector3(),pos=new T.Vector3(),backup=new T.Matrix4()
 let index=0,lastCut,lastEra,lastFov,lastWeather,lastLight,lastSeason,valid=false
 const jitter=[[-.375,.125],[.125,.375],[.375,-.125],[-.125,-.375]]
 function begin(cam,U,w,h,dt){
  if(U.quality.value!==2){
   if(valid)for(const target of history)target.dispose()
   valid=false
   return
  }
  const u=pass.uniforms
  cam.getWorldDirection(dir)
  const continuous=Math.abs(cam.fov-lastFov)<.5&&Math.abs(U.weather.value-lastWeather)<.16&&
   Math.abs(U.night.value+U.dusk.value*.5-lastLight)<.12&&Math.abs(U.season.value-lastSeason)<.22
  lastFov=cam.fov;lastWeather=U.weather.value;lastLight=U.night.value+U.dusk.value*.5;lastSeason=U.season.value
  const reuse=valid&&continuous&&lastCut===U.cut&&lastEra===U.past.value&&dt>0&&dt<.15&&dir.dot(oldDir)>.996&&pos.distanceToSquared(cam.position)<144&&history[0].width===w&&history[0].height===h
  for(const target of history)target.setSize(w,h)
  backup.copy(cam.projectionMatrix)
  if(reuse){
   const [x,y]=jitter[index%4]
   cam.projectionMatrix.elements[8]+=x*2/w;cam.projectionMatrix.elements[9]+=y*2/h
   cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert()
  }
  u.weight.value=reuse?.67:0
  u.pixel.value.set(1/w,1/h);u.clip.value.set(cam.near,cam.far)
  oldDir.copy(dir);pos.copy(cam.position);lastCut=U.cut;lastEra=U.past.value
  valid=true
 }
 function finish(R,cam,plane,view,passCam,target){
  if(!valid)return target.texture
  const u=pass.uniforms,out=history[index%2]
  u.current.value=target.texture;u.depthMap.value=target.depthTexture
  u.history.value=index?history[1-index%2].texture:target.texture
  if(!u.weight.value)u.history.value=target.texture
  u.inverseVP.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse)
  plane.material=pass;R.setRenderTarget(out);R.render(view,passCam)
  u.previousVP.value.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  cam.projectionMatrix.copy(backup);cam.projectionMatrixInverse.copy(backup).invert()
  index++
  return out.texture
 }
 return {begin,finish}
}
