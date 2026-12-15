// Matching edges use the same height gradient on both sides of every 128-cell tile.
export function prepareTerrain(local,distant) {
  const tiles=[]
  for(const far of [false,true]){
    const end=far?768:1152, step=far?48:16, h=far?distant:local
    for(let x0=0;x0<768;x0+=128)for(let z0=0;z0<end;z0+=128){
      if(far&&x0>=256&&x0<512&&z0>=256&&z0<640)continue
      const positions=new Int16Array(129*129), normals=new Int8Array(positions.length*2)
      let index=0,min=Infinity,max=-Infinity
      for(let z=z0;z<=z0+128;++z)for(let x=x0;x<=x0+128;++x){
        const k=z*769+x
        const nx=(h[k-(x>0?1:0)]-h[k+(x<768?1:0)])/(x===0||x===768?1:2)
        const nz=(h[k-(z>0?769:0)]-h[k+(z<end?769:0)])/(z===0||z===end?1:2)
        const ny=10*step, scale=127/Math.sqrt(nx*nx+ny*ny+nz*nz)
        // Horizontal coordinates are an implicit regular grid. The upward
        // component of a unit terrain normal is always non-negative.
        positions[index]=h[k]
        normals[2*index]=Math.round(nx*scale);normals[2*index+1]=Math.round(nz*scale)
        if(h[k]<min)min=h[k]
        if(h[k]>max)max=h[k]
        index++
      }
      tiles.push({far,positions,normals,step,x:(x0-384)*step,z:(z0-384)*step,min:min*.1,max:max*.1})
    }
  }
  return tiles
}
