import {readFile,writeFile,access} from 'node:fs/promises'
import {join} from 'node:path'
import {shots} from '../src/cinema/views.js'
import {routes,english,chapters,outlying,regionalNames,references,chapterNames,guideSource} from '../src/ui/guide.js'

const site=process.argv[2]
const page=(i,en)=>en?'guide-en-'+(i+1)+'.html':i?'guide-'+(i+1)+'.html':'guide.html'
const escape=value=>String(value).replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char])
const url=id=>id<0?'z'+(-id)+'.webp':'t'+id+'.webp'
// The static version describes the scene without references to 3D controls.
const descriptions={
 13:['湖面与岛屿相互穿插。留意金山亭在水中的倒影。','Islands break up the surface of the lake. Look for the reflection of Jinshan Pavilion.'],
 27:['大佟沟路连接南营子大街与酒仙庙街。','Datonggou Road connects Nanyingzi Street with Jiuxianmiao Street.'],
 24:['潘塔路进入山体，隧道约 392 米。','Panta Road runs through a hillside. The tunnel is approximately 392 metres long.'],
 36:['承德南站的六节动车沿站区轨道进站、停靠再驶离。','A six-car train pulls into Chengde South Station and departs.'],
 '-14':['从高新区看南站方向的河谷。','Survey the valley toward the southern station from the high-tech district.'],
 '-1':['双塔山的两座丹霞石柱立于双滦区的山地。','Twin Peaks rises above Shuangluan in two sandstone pillars.'],
 '-16':['武烈河上游的聚落沿河谷分布。','Settlements line the valley in the upper reaches of the Wulie River.']
}
await Promise.all(routes.flat().map(([id])=>access(join(site,url(id)))))
await writeFile(join(site,'guide.css'),await readFile(new URL('../src/ui/guide.css',import.meta.url)))
for(const en of [false,true]){
 const names=en?chapters:chapterNames
 for(const [i,route] of routes.entries()){
  const [source,sourceURL]=guideSource(i)
  const title=en?'Chengde visitor guide':'承德图文导览'
  const tabs=names.map((name,k)=>`<a href="${page(k,en)}"${i===k?' aria-current="page"':''}>${escape(name)}</a>`).join('\n')
  const items=route.map(([id,zh],k)=>{
   const name=id<0?(en?regionalNames:outlying)[-id]:shots[id][en?1:0]
   const body=descriptions[id]?.[en?1:0]??(en?english[i][k]:zh)
   return `<li class="stop"><img src="${url(id)}" alt="" ${k?'loading="lazy" ':''}decoding="async">
   <div><h3>${escape(name)}</h3><p>${escape(body)}</p></div></li>`
  }).join('\n')
  const ref=references[i]
  await writeFile(join(site,page(i,en)),`<!doctype html>
<html lang="${en?'en':'zh-CN'}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(names[i])} · ${title}</title><link rel="stylesheet" href="guide.css"></head>
<body>
<header class="header"><div class="wrap">
 <div class="top"><a href="./">${en?'Open the 3D tour':'打开三维漫游'}</a><a href="${page(i,!en)}" lang="${en?'zh-CN':'en'}">${en?'简体中文':'English'}</a></div>
 <h1>${title}</h1>
 <nav class="routes" aria-label="${en?'Guide routes':'导览路线'}">${tabs}</nav>
</div></header>
<main class="wrap">
 <h2>${escape(names[i])}</h2>
 <div class="guide-note"><p>${escape(ref[en?3:1])}</p><a href="${sourceURL}">${source} ↗</a></div>
 <ol class="stops">${items}</ol>
</main>
<footer class="wrap">${en?'Illustrated scenes from the Chengde 3D tour.':'图片取自承德三维漫游示意场景。'} <a href="LICENSES.txt">${en?'Sources and attribution':'来源与署名'}</a></footer>
</body></html>`)
 }
}
