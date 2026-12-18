export const pineViewCount=8,pineViewCell=192,pineViewColumns=4
export const pineViewRows=4*pineViewCount/pineViewColumns
export const pineProjection={scale:.86,base:.03125}
export const pineHeightAt=v=>(v-pineProjection.base)/pineProjection.scale
export function pineViewPair(angle){
 const view=((angle/(Math.PI*2)%1)+1)%1*pineViewCount
 const first=Math.floor(view)
 return {first,second:(first+1)%pineViewCount,blend:view-first}
}
