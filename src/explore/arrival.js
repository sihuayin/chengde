// Coordinates are in the model's local ground plane. A camera subject may
// be offshore, above a roof or on a train. Keep it separate from public access.
import {wenjinAccess} from '../buildings/wenjinSite.js'
import {ruyiCourtyard,ruyiPoint} from '../buildings/ruyiSite.js'
import {shuifangAccess} from '../buildings/shuifangSite.js'
import {shuiliuAccess} from '../buildings/shuiliuSite.js'
import {yueAccess,yuePoint} from '../buildings/yueSite.js'
import {yingCourt,hushanCourt,wingAccess} from '../buildings/yingSite.js'
import {lengAccess} from '../buildings/lengSite.js'

const access=new Map()
function place(ids,x,z,label){
 for(const id of ids)access.set(id,{x,z,label})
}
place([0],16,865,'东岸观景')
place([1,5,21,67,68],-361,5,'丽正门')
place([3,46,77,78,99,100],-1008,-3556,'红台南侧')
place([4,47,54,79,101,117],2572,-1513,'西坡眺望')
place([8,36,42,58,59,105,119],1618,10731,'南站广场')
place([9],1166,5477,'迎宾路路侧')
place([10,50,76,94],502,-3755,'普宁寺前院')
place([12,20,71],-246,-791,'烟雨楼南侧')
place([13,72,98],53,-841,'金山亭南侧')
place([14,75],-353,-3216,'山门前')
place([16,66],721,1707,'站前广场')
place([19,84],-112,-88,'德汇门外')
place([22,39,55,103],-213,1633,'西岸亲水平台')
place([32,115],-1758,-3607,'殊像寺附近')
place([33,85],999,-2507,'安远庙外院')
place([34],914,-1238,'溥仁寺附近')
place([116],914,-1227,'溥仁寺附近')
place([45,48,56,69,120],-361,-34,'宫苑台阶')
place([121],wenjinAccess.x,wenjinAccess.z,'文津阁西侧园路')
place([122],...ruyiPoint(0,47.6),'无暑清凉门前')
place([123],...ruyiCourtyard,'延薰山馆前院')
place([124,125],...shuifangAccess,'水芳岩秀前院')
place([127],...yuePoint(0,.7),'静寄山房前院')
place([89],...yingCourt,'莹心堂十字石径')
place([130],...wingAccess,'莹心堂西侧曲径')
place([129],...lengAccess,'冷香亭南侧石径')
place([128],...hushanCourt,'湖山罨画前院')
place([88],...yueAccess,'月色江声门前石径')
place([126],...shuiliuAccess,'水流云在亭前园路')
export function destination(id,name,p){
 const a=access.get(id)
 // Approach Erxianju from the east and the lakeside terrace via the island path.
 const via=id===26?{x:-824,z:259}:[12,20,71].includes(id)?{x:-178,z:-778}:null
 return {id,name,x:p[3],z:p[5],label:'附近观景',...a,via}
}
export function eta(m,mode){
 const speed=mode==='bike'?5:mode==='drive'?9:1.65
 const minutes=Math.max(1,Math.ceil(m/speed/60))
 return (m>=1000?(m/1000).toFixed(2)+' 公里':Math.round(m)+' 米')+' · 约 '+minutes+' 分钟'
}
