// Export the scene's existing insets, painted beams and platform for the Blender file.
import {jinshanTower} from '../src/buildings/jinshanTower.js'

let origin
const context={box:[],line:[],quad:[]}
jinshanTower({
 height:()=>-8,blenderModel:(...point)=>{origin=point},
 box:(...args)=>context.box.push(args),line:(...args)=>context.line.push(args),
 quad:(...args)=>context.quad.push(args),flush(){},placeLamp(){}
})
console.log(JSON.stringify({origin,...context}))
