import {lizhengMasonry} from '../src/buildings/resortMasonry.js'

const box=[],quad=[]
lizhengMasonry({
 x:0,y:0,z:0,height:()=>0,blenderModel(){},
 box:(...args)=>box.push(args),quad:(...args)=>quad.push(args),
 line(){},placeLamp(){}
})
console.log(JSON.stringify({box,quad}))
