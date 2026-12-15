import * as T from 'three'
import {clamp,mix} from '../core/world.js'
import {shots} from './views.js'
export {shots} from './views.js'
export function followBoat(cam,focus,time,fraction){
 const phase=time*2.87/98
 const x=-127+35*Math.cos(phase),z=1665+98*Math.sin(phase)
 const side=18+6*Math.sin(fraction*Math.PI)
 cam.position.set(x+side,8.4-1.5*fraction,z+27-3*fraction)
 focus.set(x,1.1,z)
 cam.fov=39+clamp((1.36-cam.aspect)*26,0,24)
 cam.updateProjectionMatrix();cam.lookAt(focus)
}
export function shotAt(i,t,cam,focus){
 let a=shots[i][3],b=shots[i][4],v=a.map((x,j)=>mix(x,b[j],t))
 cam.position.set(...v.slice(0,3));focus.set(...v.slice(3,6))
 cam.fov=v[6]+clamp((1.36-cam.aspect)*26,0,24);cam.updateProjectionMatrix();cam.lookAt(focus)
}
