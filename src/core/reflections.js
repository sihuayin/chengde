// Reproject the last successful mirror pass between updates. Always refresh for
// cuts, teleports, history changes, high-end export and large view rotations.
export function needsReflection({age,angle,travel,light,cut,near,wet,detail,visible}){
 if(detail)return true
 if(!visible&&!wet&&!near)return false
 if(cut||age<0||angle>.13||travel>55||light>.08)return true
 const close=near||wet
 const delay=near?.033:wet?.056:.105
 if(age<delay)return false
 return age>=(near?.085:wet?.145:.42)||travel>(close?2.5:14)||angle>(close?.024:.05)||light>.035
}

// Move the reflected camera's near plane to the water surface. Submerged
// terrain and foundations then stay out of the reflection target.
export function clipReflection(camera,plane){
 const {x,y,z}=plane.normal,w=plane.constant
 const p=camera.projectionMatrix.elements
 const denom=x*(Math.sign(x)+p[8])/p[0]+y*(Math.sign(y)+p[9])/p[5]-z+w*(1+p[10])/p[14]
 if(denom<.001)return
 const scale=2/denom
 p[2]=x*scale;p[6]=y*scale;p[10]=z*scale+1;p[14]=w*scale
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
