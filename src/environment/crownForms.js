// Each silhouette keeps its species, with paired branch and impostor profiles.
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
 {width:1.17,lift:-.067,lean:.105,gap:.77}
]
export const crownKinds=[0,1,2,3,4,5,6,7,0,0,2,2,3,3]
const variants={0:[0,8,9],2:[2,10,11],3:[3,12,13]}
export const crownModel=(kind,value)=>variants[kind]?.[Math.floor(value*3)]??kind

const names=crownKinds.map((kind,i)=>` if(model<${i+.5})return ${kind}.;`).join('\n')
export const crownKindGLSL=`float crownKind(float model){${names} return 3.;}`

const leans=crownForms.map(({lean},i)=>` if(model<${i+.5})return variation+${lean.toFixed(3)};`).join('\n')
export const crownLeanGLSL=`
float crownLean(float model,float seed){
 if(model>4.5&&model<7.5)return (seed-.5)*.12;
 float variation=(seed-.5)*.107;
 ${leans}
 return variation;
}
`
