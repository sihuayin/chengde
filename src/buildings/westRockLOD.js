import * as T from 'three'
import {rockAssetMesh} from './westRockAsset.js'
import {westRockSurface} from '../core/surfaceKinds.js'

// Distance is measured from the asset bounding sphere, not its center. Hysteresis
// keeps still cameras from repeatedly swapping at the overlap boundary.
export function rockAssetLevel(distance,zoom=1,current=0){
 return distance>(current===0?105:86)*zoom?1:0
}
export function placeWestRock(scene,material,height){
 const geometry=detailed=>{
  const pos=[],features=[],paint=[]
  for(const {p,uv} of rockAssetMesh(height,detailed))for(let i=0;i<3;i++){
   pos.push(...p[i]);features.push(...uv[i]);paint.push(175,165,143,westRockSurface)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('features',new T.Float32BufferAttribute(features,2))
  g.setAttribute('paint',new T.Uint8BufferAttribute(paint,4,true))
  g.computeBoundingSphere();return g
 }
 const levels=[geometry(true),geometry(false)],mesh=new T.Mesh(levels[0],material)
 mesh.name='Jinshan authored west rocks';scene.add(mesh)
 let level=0
 return (eye,zoom)=>{
  const d=levels[0].boundingSphere.distanceToPoint(eye)
  const next=rockAssetLevel(d,zoom,level)
  if(next!==level){mesh.geometry=levels[next];level=next}
 }
}
