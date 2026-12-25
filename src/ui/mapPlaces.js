import {shots} from '../cinema/views.js'
import {destination} from '../explore/arrival.js'
import {wenjinSite} from '../buildings/wenjinSite.js'
import {dehuiSite} from '../buildings/dehuiSite.js'
import {ruyiGate,ruyiSite} from '../buildings/ruyiSite.js'
import {shuifangSite} from '../buildings/shuifangSite.js'
import {shuiliuSite} from '../buildings/shuiliuSite.js'
import {yueGate,yueHall} from '../buildings/yueSite.js'
import {yingHall,hushanHall,westWing} from '../buildings/yingSite.js'
import {lengCenter} from '../buildings/lengSite.js'

// Only named subjects get permanent labels. The other camera titles remain searchable.
// Use the subject for the pin and the existing public access point for directions.
const subjects=[
 1,0,5,8,16,3,10,4,7,17,6,2,14,18,12,13,28,19,15,32,33,34,9,24,25,
 26,27,29,30,69,76,11,23,35,63,121,122,123,124,126,88,127,89,128,129,130
]
const structures=new Set([2,3,5,7,8,10,12,13,14,16,18,19,24,25,32,33,34,63,69,76,121,122,123,124,126,88,127,89,128,129,130])
// Two riverside views look across the water. Anchor to the modelled bridge
// deck (boulevard.json) and west-bank path (terrain/river.js) instead.
const decks={7:[-152,6,1386],11:[-229,0,1580]}
const buildings={19:[dehuiSite.x,13,dehuiSite.z],121:[wenjinSite.x,25,wenjinSite.z],
 122:[ruyiGate.x,11,ruyiGate.z],123:[ruyiSite.x,12,ruyiSite.z],
 124:[shuifangSite.x,12,shuifangSite.z],
 127:[yueHall[0],11,yueHall[1]],
 89:[yingHall[0],10,yingHall[1]],128:[hushanHall[0],10,hushanHall[1]],
 130:[westWing[0],9.9,westWing[1]],
 129:[lengCenter[0],12.55,lengCenter[1]],
 88:[yueGate[0],9,yueGate[1]],
 126:[shuiliuSite.x,9,shuiliuSite.z]}
export const landmarks=subjects.map(id=>{
 const [name,,,view]=shots[id]
 const [x,y,z]=buildings[id]||decks[id]||view.slice(3)
 const access=destination(id,name,view)
 if(decks[id])Object.assign(access,{x,z})
 return {...access,pin:{x,y,z},kind:structures.has(id)?'building':'place'}
})

// OpenStreetMap contributors via OpenFreeMap, assets/geo/14-*.pbf (ODbL).
// Rounded local metres, using pipeline/osm.py's projection. Nearby streets disambiguate
// repeated names in the picker without claiming an official branch name or storefront.
const points={
 building:[
  ['承德博物馆',284,-2901],['承德大剧院',-9,288],['承德体育场',-768,1960],
  ['承德市中心医院',-1143,-59],['承德医学院附属医院',-910,1281],['承德宾馆',-739,1049],
  ['双桥区政府',-251,771],['承德市人民政府',1392,3186],['热河文庙',-1537,-438],
  ['关帝庙',-564,19],['城隍庙',-1749,-610],['清真东寺',-673,712],
  ['永佑寺',1,-1795],['普佑寺',645,-3827],['广缘寺',763,-3824],['溥善寺',996,-1485],
  ['宝山寺',2727,-2159],['山庄宾馆',-310,111],
  ['承德市中医院',336,1873],['承德医学院',789,-5723],['河北旅游职业学院',320,9135],
  ['承德汽车西站',-5044,-813],['承德汽车北站',877,-3129],['承德汽车东站',1280,6334],
  ['热河革命烈士纪念馆',-1069,1984],['温州商品批发市场',82,1405]
 ],
 place:[
  ['小热河广场',-78,506],['迎水坝公园',131,-229],['魁星楼景区',446,2582],['滨河公园',726,7742]
 ],
 brand:[
  ['中国联通',-699,867],['星巴克',-383,1337],['肯德基',-729,995,'四条胡同'],
  ['肯德基',-837,1267,'石洞子沟路'],['必胜客',-834,1257],['麦当劳',-239,389,'都统府大街'],
  ['麦当劳',-465,1335,'新华路'],['蜜雪冰城',-842,113,'广仁大街'],
  ['蜜雪冰城',-974,167,'二仙居西街'],['蜜雪冰城',-199,440,'都统府大街'],
  ['碰碰凉',-149,451],['迷麓咖啡',-192,728],['华莱士',580,2044],
  ['蔚来换电站',980,-2131],['理想超级充电站',1048,4019]
 ]
}
export const mapPoints=Object.entries(points).flatMap(([kind,rows])=>rows.map(([title,x,z,near])=>({
 kind,title,x,z,name:near?title+' · '+near+'附近':title
})))

export function mapSites(){
 const sites=new Map()
 for(const p of [...landmarks,...mapPoints])sites.set(p.name,p)
 shots.forEach(([name,,,view],id)=>{
  if(!sites.has(name))sites.set(name,destination(id,name,view))
 })
 return sites
}

export function matchesKind(site,kind){
 return !kind||kind===site.kind||kind==='place'&&site.kind==='road'
}

export const colors={place:'#9ce9da',building:'#ffda90',brand:'#ffac98',road:'#c1d5d3'}
