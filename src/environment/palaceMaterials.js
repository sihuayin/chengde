// The texture stores tangent-space slopes in RG and diffuse variation in B.
// Each tile repeats in metres, with explicit derivatives to filter its seams.
export const palaceMaterials=`
uniform sampler2D palaceDetail;
vec3 palaceSample(vec2 p,vec2 tile){
 const float width=.494;
 return textureGrad(palaceDetail,tile+vec2(.003)+fract(p)*width,
                    dFdx(p)*width,dFdy(p)*width).rgb;
}
vec3 reliefNormal(vec3 n,vec2 slopes,vec2 uv,vec3 position){
 vec3 x=dFdx(position),y=dFdy(position);
 vec3 rx=cross(y,n),ry=cross(n,x);
 float area=max(1e-9,dot(x,rx));
 vec2 sx=dFdx(uv),sy=dFdy(uv);
 return normalize(n-(rx*dot(slopes,sx)+ry*dot(slopes,sy))/area);
}
vec3 palaceSky(vec3 normal,vec3 view,float roughness){
 float horizon=smoothstep(-.18-.2*roughness,.48+.35*roughness,reflect(-view,normal).y);
 return mix(vec3(.37,.32,.24),vec3(.79,.85,.91),horizon);
}
float palaceFresnel(vec3 normal,vec3 view){
 return .04+.36*pow(1.-clamp(dot(normal,view),0.,1.),4.);
}
`
