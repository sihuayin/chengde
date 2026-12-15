// Optional presentation pass. The WebGL2 renderer, including the depth passes,
// remains the authoritative scene source. WebGPU reads only our own canvas.
export function gpuLens(source){
 let gpu,device,texture,pipeline,group,sampler,enabled=false,width=0,height=0
 const out=document.createElement('canvas')
 out.id='gpu48';out.hidden=true;source.after(out)
 const btn=document.getElementById('gpuBtn')
 function status(s,on=false){enabled=on;out.hidden=!on;btn.textContent=s;btn.setAttribute('aria-pressed',on)}
 async function toggle(){
  if(enabled)return status('WebGPU 增清')
  btn.disabled=true
  try{
   if(!device){
    const adapter=await navigator.gpu?.requestAdapter()
    if(!adapter)throw Error('no adapter')
    device=await adapter.requestDevice()
    device.lost.then(()=>{device=undefined;width=0;status('已回到 WebGL 2')})
    gpu=out.getContext('webgpu')
    const format=navigator.gpu.getPreferredCanvasFormat()
    gpu.configure({device,format,alphaMode:'opaque'})
    sampler=device.createSampler({magFilter:'linear',minFilter:'linear'})
    const code=`
     struct Vertex { @builtin(position) position:vec4f, @location(0) uv:vec2f }
     @vertex fn vert(@builtin(vertex_index) id:u32)->Vertex {
      let p=array<vec2f,3>(vec2f(-1,-1),vec2f(3,-1),vec2f(-1,3))[id];
      return Vertex(vec4f(p,0,1),p*vec2f(.5,-.5)+vec2f(.5));
     }
     @group(0) @binding(0) var s:sampler;
     @group(0) @binding(1) var tex:texture_2d<f32>;
     @fragment fn frag(v:Vertex)->@location(0) vec4f {
      let d=vec2f(1.)/vec2f(textureDimensions(tex));let x=vec2f(d.x,0);let y=vec2f(0,d.y);
      let c=textureSample(tex,s,v.uv).rgb;
      let m=(textureSample(tex,s,v.uv+x).rgb+textureSample(tex,s,v.uv-x).rgb+textureSample(tex,s,v.uv+y).rgb+textureSample(tex,s,v.uv-y).rgb)*.25;
      let detail=clamp(.39*(c-m),vec3f(-.042),vec3f(.042));
      let luma=vec3f(.2126,.7152,.0722);
      let gx=dot(luma,textureSample(tex,s,v.uv+x).rgb-textureSample(tex,s,v.uv-x).rgb);
      let gy=dot(luma,textureSample(tex,s,v.uv+y).rgb-textureSample(tex,s,v.uv-y).rgb);
      let edge=smoothstep(.068,.41,length(vec2f(gx,gy)));
      let tangent=vec2f(-gy,gx)/max(.001,length(vec2f(gx,gy)))*d*.77;
      let aa=.5*(textureSample(tex,s,v.uv+tangent).rgb+textureSample(tex,s,v.uv-tangent).rgb);
      return vec4f(mix(c+detail,aa,.55*edge),1.);
     }`
    const mod=device.createShaderModule({code})
    pipeline=await device.createRenderPipelineAsync({layout:'auto',vertex:{module:mod,entryPoint:'vert'},fragment:{module:mod,entryPoint:'frag',targets:[{format}]}})
   }
   status('增清已开启',true)
  }catch{device=undefined;status('WebGPU 不可用 · WebGL 2')}
  finally{btn.disabled=false}
 }
 function present(main){
  out.hidden=!enabled||!main
  if(out.hidden)return
  try{
   if(source.width!==width||source.height!==height){
    width=out.width=source.width;height=out.height=source.height
    texture?.destroy()
    texture=device.createTexture({size:[width,height],format:'rgba8unorm',usage:GPUTextureUsage.COPY_DST|GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.RENDER_ATTACHMENT})
    group=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[{binding:0,resource:sampler},{binding:1,resource:texture.createView()}]})
   }
   device.queue.copyExternalImageToTexture({source},{texture},[width,height])
   const e=device.createCommandEncoder(),pass=e.beginRenderPass({colorAttachments:[{view:gpu.getCurrentTexture().createView(),loadOp:'clear',storeOp:'store',clearValue:[0,0,0,1]}]})
   pass.setPipeline(pipeline);pass.setBindGroup(0,group);pass.draw(3);pass.end()
   device.queue.submit([e.finish()])
  }catch{status('已回到 WebGL 2')}
 }
 btn.onclick=toggle
 return {present}
}
