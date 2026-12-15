import {shots} from '../cinema/views.js'
const limits={lines:120,points:6000}
const axes=['east','up','south']
export function emptyTrail(){
 return {lines:[],route:[],step:0}
}
export function readTrail(value){
 const {lines,route,step,...state}=value??{}
 if(!Array.isArray(lines)||lines.length>limits.lines||
    !lines.every(line=>Array.isArray(line)&&line.length<=limits.points&&
     line.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite))))throw Error('invalid track points')
 if(!Array.isArray(route)||route.length>shots.length||!route.every(i=>Number.isInteger(i)&&shots[i])||
    !Number.isInteger(step)||(route.length?(step<1||step>=route.length):(step!==0||lines.length)))throw Error('invalid track route')
 return {lines,route,step,...(route.length&&state.arrived===true?{arrived:true}:{}),
  ...(route.length&&step===route.length-1&&state.completed===true?{completed:true}:{})}
}
export function encodeTrack(data){
 return JSON.stringify({units:'metre',axes,...data},null,2)
}
export function importTrack(text){
 const record=JSON.parse(text)
 if(record?.units!=='metre'||JSON.stringify(record.axes)!==JSON.stringify(axes))throw Error('invalid track format')
 return readTrail(record)
}
