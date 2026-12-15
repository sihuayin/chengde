import {street} from '../src/buildings/street.js'
import * as T from 'three'
export function cityStreet(paths){
 const noop=()=>{},boxes=[]
 const ctx={createRadialGradient:()=>({addColorStop:noop}),fillRect:noop,fillText:noop,strokeRect:noop}
 const previous=globalThis.document
 globalThis.document={createElement:()=>({getContext:()=>ctx})}
 try{
  const step=street({box:(...args)=>boxes.push(args),line:noop,quad:noop,height:()=>15,placeLamp:noop,scene:new T.Scene(),U:{},rand:()=>.5,flush:noop,paths,plant:noop})
  return {boxes,objects:step.obstacles}
 }finally{globalThis.document=previous}
}
