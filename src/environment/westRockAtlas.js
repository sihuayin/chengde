import {westRockAsset,rockAtlasLayout} from '../buildings/westRockAsset.js'
// One packed linear-data atlas: tone / shallow height / roughness / contact.
// Each authored stone owns a padded tile. No network asset or random seed.
export function westRockAtlas(){
 const {columns,rows,cell,pad}=rockAtlasLayout,width=columns*cell,height=rows*cell,data=new Uint8Array(width*height*4)
 for(const [id,stone] of westRockAsset.entries())for(let y=0;y<cell;y++)for(let x=0;x<cell;x++){
  const u=Math.max(0,Math.min(1,(x-pad)/(cell-2*pad))),v=Math.max(0,Math.min(1,(y-pad)/(cell-2*pad)))
  const mineral=.5+.21*Math.sin(u*8.1+id*1.7)*Math.cos(v*6.3-u*2.2)+.11*Math.sin(u*18.2+v*13.3+id)
  const X=pad+u*(cell-2*pad),Y=pad+v*(cell-2*pad)
  const fine=Math.sin(X*1.79+Y*.73+id)*Math.cos(Y*2.13-X*.43)
  const chip=Math.max(0,1-Math.hypot((u-(.25+.035*(id%5)))*5,(v-.62)*8))
  const trace=Math.abs(v-(.27+u*.24+.05*Math.sin(u*9+id)))
  const short=Math.max(0,1-Math.abs(u-.57)*4.8),scar=(1-Math.min(1,trace/.024))*short*stone.scar
  const tone=(stone.tone[0]+stone.tone[1]+stone.tone[2])/3
  const contact=Math.max(0,1-v*11)*.13+scar*.025
  const i=((Math.floor(id/columns)*cell+y)*width+(id%columns)*cell+x)*4
  data[i]=Math.round(Math.min(1,(.72+.25*mineral+.020*fine-.035*chip)*tone)*255)
  data[i+1]=Math.round((.5+.055*fine-.09*chip-.015*scar)*255)
  data[i+2]=Math.round((.84+.07*mineral+.035*chip)*255)
  data[i+3]=Math.round((1-contact)*255)
 }
 return {width,height,data}
}
