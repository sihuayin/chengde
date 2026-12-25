import {ShaderMaterial,DoubleSide} from 'three'
import {placeBlenderBuilding} from '../buildings/blenderBuilding.js'
import groups from '../buildings/models/qingchuiMesh.js'
import {common} from '../environment/shaders.js'
import {rockMaterial,cliffScan} from '../environment/rockMaterial.js'

export function placeQingchui(add,U,height){
 const mat=new ShaderMaterial({uniforms:U,side:DoubleSide,vertexShader:`
 varying vec3 P,local;
 void main(){
  local=position;
  P=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`,fragmentShader:common+rockMaterial+cliffScan+`
 varying vec3 P,local;
 void main(){
  vec3 n=normalize(cross(dFdx(local),dFdy(local))),micro;
  float footprint=max(length(dFdx(P)),length(dFdy(P)));
  float grain=noise(vec2(dot(P.xz,vec2(.43,.19)),P.y*.059));
  vec3 c=sandstone(P,n,vec3(.651,.373,.252),footprint,.83,micro);
  c=cliffFinish(local,n,micro,c,footprint);
  float streak=smoothstep(.47,.76,grain)*smoothstep(12.,32.,local.y);
  c*=1.-.19*streak-.15*smoothstep(.1,.78,-n.y);
  float moss=smoothstep(.4,.93,n.y)*smoothstep(.34,.69,grain);
  c=mix(c,vec3(.294,.318,.159),moss*.55);
  c=mix(c,vec3(.87,.91,.94),snow()*smoothstep(.24,.85,n.y));
  float lit=max(0.,dot(micro,sun));
  vec3 color=lighting(c,.09+.87*lit,shadow(P+n*.32));
  gl_FragColor=vec4(haze(color,P),1.);
 }`})
 const select=placeBlenderBuilding(add,mat,2692,height(2692,-1907),-1907,groups,'Qingchui Blender peak')
 return (p,zoom)=>select(p,zoom*2.6)
}
