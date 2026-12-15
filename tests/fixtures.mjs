import {street} from '../src/buildings/street.js'
import * as T from 'three'
export function cityStreet(paths){
 const noop=()=>{},boxes=[]
 const ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop,fillText:noop,strokeRect:noop}
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  const step=street({box:(...args)=>boxes.push(args),line:(a,b,w,h,c)=>{if(c===0xce9e47)boxes.push([(a[0]+b[0])/2,a[1],(a[2]+b[2])/2,w+Math.abs(a[0]-b[0]),h,Math.abs(a[2]-b[2]),c])},quad:noop,height:()=>15,placeLamp:noop,scene:new T.Scene(),U:{},rand:()=>.5,flush:noop,paths,plant:noop})
  return {boxes,objects:step.obstacles}
 }finally{globalThis.document=previous}
}
