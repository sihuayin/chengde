// Each silhouette keeps its species, with paired branch and impostor profiles.
export const pineProfiles=[
 {lean:.091,bend:-.026,start:.49,reach:.295,empty:.08,arms:19},
 {lean:-.13,bend:.034,start:.39,reach:.331,empty:2.34,arms:17},
 {lean:.025,bend:.047,start:.62,reach:.256,empty:4.14,arms:18}
]
export const crownForms=[
 {width:.92,lift:.01,lean:-.04,gap:.55},
 {width:1.02,lift:0,lean:.035,gap:.56},
 {width:1.04,lift:0,lean:.055,gap:.73,hang:.34},
 {width:1.01,lift:0,lean:.04,gap:.62},
 {width:1,lift:0,lean:.03,gap:.55},
 ...Array(3).fill({width:1,lift:0,lean:0,gap:0}),
 {width:.79,lift:.063,lean:.10,gap:.68},
 {width:1.12,lift:-.05,lean:-.08,gap:.76},
 {width:.84,lift:.066,lean:-.105,gap:.72,hang:.42},
 {width:1.15,lift:-.052,lean:.115,gap:.85,hang:.25},
 {width:.87,lift:.082,lean:-.11,gap:.75},
 {width:1.17,lift:-.067,lean:.105,gap:.77},
 ...Array(4).fill({width:1,lift:0,lean:0,gap:0}),
 {width:1,lift:0,lean:0,gap:0,hang:.46},
 {width:1,lift:0,lean:0,gap:.58},{width:1,lift:0,lean:0,gap:.67}
]
export const crownKinds=[0,1,2,3,4,5,6,7,0,0,2,2,3,3,5,6,7,5,2,3,3]
export const crownAtlasRows=Math.ceil(crownKinds.length/4)
const variants={0:[0,8,9],2:[2,10,11],3:[3,12,13]}
export const crownModel=(kind,value)=>variants[kind]?.[Math.floor(value*3)]??kind

const names=crownKinds.map((kind,i)=>` if(model<${i+.5})return ${kind}.;`).join('\n')
export const crownKindGLSL=`float crownKind(float model){${names} return 3.;}`

const leans=crownForms.map(({lean},i)=>` if(model<${i+.5})return variation+${lean.toFixed(3)};`).join('\n')
export const crownLeanGLSL=`
float crownLean(float model,float seed){
 if((model>4.5&&model<7.5)||model>13.5)return (seed-.5)*.12;
 float variation=(seed-.5)*.107;
 ${leans}
 return variation;
}
`

// The CPU submits the full overlap ring plus the camera movement allowed
// between uploads. Both shaders derive the same blend from the main eye.
const detailDistances=[94,151,201],variationWidth=15,blendHalfWidth=6
export const treeUploadRange=tier=>detailDistances[tier]+variationWidth*.5+blendHalfWidth+3
export const treeDetail=`
uniform vec3 treeEye;
float crownDistance(float tier,float seed,vec3 root){
 float range=tier<.5?${detailDistances[0]}.:tier<1.5?${detailDistances[1]}.:${detailDistances[2]}.;
 return distance(root,treeEye)-range-(seed-.5)*${variationWidth}.;
}
float crownFade(float offset){
 return smoothstep(-${blendHalfWidth}.,${blendHalfWidth}.,offset);
}
`
export const treeDither=`
float crownDither(){
 // Stable screen-space ordering, shared by the two representations.
 return fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
}
`
