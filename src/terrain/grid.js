// Matching edges use the same height gradient on both sides of every 128-cell tile.
export function prepareTerrain(local,distant) {
  const tiles=[]
  for(const far of [false,true]){
    const end=far?768:1152, step=far?48:16, h=far?distant:local
    for(let x0=0;x0<768;x0+=128)for(let z0=0;z0<end;z0+=128){
      if(far&&x0>=256&&x0<512&&z0>=256&&z0<640)continue
      const positions=new Int16Array(129*129*3), normals=new Int8Array(positions.length)
      let index=0
      for(let z=z0;z<=z0+128;++z)for(let x=x0;x<=x0+128;++x){
        const k=z*769+x
        const nx=(h[k-(x>0?1:0)]-h[k+(x<768?1:0)])/(x===0||x===768?1:2)
        const nz=(h[k-(z>0?769:0)]-h[k+(z<end?769:0)])/(z===0||z===end?1:2)
        const ny=10*step, scale=127/Math.sqrt(nx*nx+ny*ny+nz*nz)
        positions[index]=(x-384)*step;normals[index++]=Math.round(nx*scale)
        positions[index]=h[k];normals[index++]=Math.round(ny*scale)
        positions[index]=(z-384)*step;normals[index++]=Math.round(nz*scale)
      }
      tiles.push({far,positions,normals})
    }
  }
  return tiles
}
