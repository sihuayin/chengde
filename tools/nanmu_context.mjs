import {nanmuHall} from '../src/buildings/nanmuHall.js'

const box=[],line=[],quad=[],drum=[]
nanmuHall({height:()=>-.76,blenderModel(){},flush(){},
 box:(...args)=>box.push(args),line:(...args)=>line.push(args),drum:(...args)=>drum.push(args),
 quad:(...args)=>{
  if(args[5]!==38&&args[5]!==39)quad.push(args)
 }})
console.log(JSON.stringify({box,line,quad,drum,origin:[-362,0,-54]}))
