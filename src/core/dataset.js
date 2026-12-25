import {shuixinInlet} from '../terrain/shuixinInlet.js'
// Compose the same ground data for the game, film and navigation checks.
export function composeCity(read) {
  const city=read('urban'), south=read('south')
  for (const key of ['roads','trees','buildings','water']) city[key]=city[key].concat(south[key])
  city.water.push([shuixinInlet])
  city.streets=read('streets28')
  city.districts=read('districts')
  city.boulevard=read('boulevard')
  city.links=read('links48')
  const revisions=read('blocks53')
  for(const patch of [read('built48'),revisions]){
    for(const [id,ring] of Object.entries(patch.outline)) city.buildings[id][2][0]=ring
    for(const [id,count] of Object.entries(patch.levels)) city.buildings[id][0]=count
  }
  city.units=revisions.units
  const extra=read('districts112')
  for(const [i,n] of Object.entries(extra.levels))city.buildings[i][0]=n
  city.buildings.push(...extra.extra)
  city.districts.use.push(...extra.classes)
  city.courts=extra.courts
  city.yards=extra.yards
  city.shoals=read('shoals98')
  return city
}

export function terrainHeight(grid) {
  return (x,z)=>{
    const u=Math.max(0,Math.min(767.999,x/16+384)),v=Math.max(0,Math.min(1151.999,z/16+384))
    const i=Math.floor(u),j=Math.floor(v),k=i+j*769,dx=u-i,dz=v-j
    return .1*(dx+dz<=1?grid[k]*(1-dx-dz)+grid[k+1]*dx+grid[k+769]*dz:
      grid[k+770]*(dx+dz-1)+grid[k+769]*(1-dx)+grid[k+1]*(1-dz))
  }
}
