// Approximate solar position at Chengde in China Standard Time. X east,
// Y up, Z south. Spring/autumn equinoxes and solstices represent seasons.
export function sunPosition(hour,season){
 const {sin,cos,asin,PI}=Math
 const rad=PI/180,lat=40.98*rad,lon=117.94
 const day=80+season*365.2422/4,b=2*PI*(day-81)/364
 const correction=9.87*sin(2*b)-7.53*cos(b)-1.5*sin(b)
 const angle=(hour-12+(4*(lon-120)+correction)/60)*15*rad
 const decl=23.44*rad*sin(2*PI*(day-80)/365.2422)
 const x=-cos(decl)*sin(angle)
 const y=sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(angle)
 const z=sin(lat)*cos(decl)*cos(angle)-cos(lat)*sin(decl)
 const altitude=asin(Math.min(1,Math.max(-1,y)))/rad
 return {x,y,z,altitude,dawn:angle<0?1:0,
  light:altitude<0?1+Math.min(1,-altitude/8):Math.max(0,1-altitude/22)}
}
export function breeze(time,weather){
 return (.61+.87*weather)*(1+.19*Math.sin(time*.63)+.13*Math.sin(time*.27+.65))
}

// Match the interactive light levels while keeping sunrise and sunset on the
// seasonal arc. After dusk the directional key eases into cool, overhead fill.
export function sceneLight(light,dawn,season,solar){
 const {acos,cos,sin,tan,hypot,min,max}=Math
 const smooth=t=>t*t*(3-2*t)
 const day=smooth(min(1,max(0,light))),night=smooth(min(1,max(0,light-1)))
 const lat=.71524,decl=.393*sin(season*Math.PI/2)
 const horizon=acos(-tan(lat)*tan(decl))
 const noon=.44*(1-2*dawn),edge=(horizon-.125)*(1-2*dawn)
 const hour=noon+(edge-noon)*day
 const x=solar?.x??-cos(decl)*sin(hour)
 const y=max(.05,solar?.y??(sin(lat)*sin(decl)+cos(lat)*cos(decl)*cos(hour)))
 const z=solar?.z??(sin(lat)*cos(decl)*cos(hour)-cos(lat)*sin(decl))
 const twilight=(.38+.62*day)*(1-night)
 const nx=x*(1-night)-.31*night,ny=y*(1-night)+.62*night,nz=z*(1-night)+.72*night
 const norm=hypot(nx,ny,nz)
 return {x:nx/norm,y:ny/norm,z:nz/norm,twilight}
}
