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
