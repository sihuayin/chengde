# 避暑山庄如意洲 · 无暑清凉与延薰山馆建模参考

## 中轴与建筑定位

避暑山庄及周围寺庙景区服务中心记载，如意洲建于康熙四十二年（1703），曾是清帝早期起居理政的宫殿区。景区介绍从南到北列出无暑清凉、延薰山馆、水芳岩秀。景区相册的航拍从岛北侧朝南，画面近处带后方突出屋面的建筑为水芳岩秀，中段为延薰山馆，南侧林荫下为无暑清凉。[景区介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/37.html) · [官方相册](https://www.bishushanzhuang.com.cn/index.php/Scenic/pic_list/id/37.html) · [航拍原页图片](https://www.bishushanzhuang.com.cn/Upload/album/AAFB383873CB0B8C3F8CBE57FB8A53D4.jpg)

结合景区航拍和项目投影的航片，门殿屋面中心约 `(−180, −783)`，正殿约 `(−181, −822)`，水芳岩秀约 `(−180, −860)`。现有历史建筑轮廓第 11404 号与水芳岩秀吻合，其北侧中段有明显突出屋面。门殿、正殿的尺度取自可辨屋檐范围和照片比例，南北两侧受树冠遮挡的尺寸作了估算。景区页面的导航点覆盖景区入口，建筑的局部坐标取自航片位置。[项目投影参数](../../pipeline/osm.py) · [官方相册](https://www.bishushanzhuang.com.cn/index.php/Scenic/pic_list/id/37.html)

## 可从现状分辨的建筑细节

- **无暑清凉**为坐北朝南的五开间门殿，资料记载进深一间。现场照片里的灰色筒瓦为单檐，朱红圆柱下有浅色石柱脚，深色檐下有青蓝梁枋和红色横线。以低平台与缓坡衔接院地。通景门洞、红木门扇和细密格窗可从正面和斜视照片交叉辨认。近照题额为蓝底金字，描金框。部分游记照片所示门扇开合状态不同。[形制条目](https://bkso.baidu.com/item/无暑清凉/9219969) · [正面与中门照片](https://bkimg.cdn.bcebos.com/pic/c8ea15ce36d3d539b600ffec46defe50352ac65c1ad0) · [同院游记全景](https://you.m.autohome.com.cn/details/236324)
- **延薰山馆**的建筑资料记载面阔七间、前出廊五间、东西朝房各五间、单檐歇山。2019 年建筑现状正面照片可辨灰筒瓦、装饰瓦当、红色檐口、青绿及暗红彩画、朱红柱列和高出院面的浅石台阶。前部挂横向格栅和彩绘梁，门扇上段为深绿细格，下段为红漆描金。可辨的殿名匾为蓝底金字，旧照片的明暗因档口和机位而变化。中间开放门扇可远望室内陈设，门槛后设低栏。三道宽石台阶之间有两条石质缓坡。[形制条目](https://bkso.baidu.com/item/延薰山馆/19464062) · [正面照片](https://n.sinaimg.cn/sinacn10121/230/w2048h1382/20191025/a8ca-ihmipqw6948270.jpg) · [匾额近照](https://n.sinaimg.cn/sinacn10122/230/w2048h1382/20190621/37d1-hyrtarx1830583.jpg) · [室内图文](https://k.sina.com.cn/article_5916839312_p160abcd9000100hsnu.html)

景区航拍、百科照片和游记照片用于核对构造、位置和颜色，公开页面未列随工程重新分发这些照片为贴图的许可。调查中尚未找到明确许可且可核对为这两座建筑的现代近照。下列原照拍摄于同一山庄，适合提供可分发的砖石与木漆细节。

## 可复用的同园原照

照片作者均为 H2v5o68z，原始分辨率均为 4000 × 3000。三张原件与前序项目来源摘要一致，副本位于 `build/blender-ruyi/reference`。照片以 CC0 1.0 发布。[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)

| 原照 | 建议取样 | 来源 |
| --- | --- | --- |
| `wenjin-gate-cc0.jpg` | 灰瓦、灰砖、红木、石阶，灰瓦原图四角约 `(2320,612) (2345,819) (2594,821) (2575,610)` | [文津阁门殿](https://commons.wikimedia.org/wiki/File:避暑山庄文津阁_2.jpg) |
| `shuixin6-cc0.jpg` | 梁枋彩画和端部花纹、廊下石板，沿用已有图集的透视校正 | [水心榭 6](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_6.jpg) |
| `shuixin7-cc0.jpg` | 檐下彩画细部和石质构件，可校正明度以接近正殿阴影 | [水心榭 7](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_7.jpg) |

尺寸、原图摘要和具体裁切四角另见 [文津阁贴图来源](wenjin-photo-provenance.json) · [水心榭贴图来源](shuixin-photo-provenance.json) · [德汇门贴图来源](dehui-photo-provenance.json)。

另核对了 H2v5o68z 的同园现代门廊照片。画面中央为「避暑山莊博物館」明牌，适宜比较灰瓦当、油饰和彩画细节。文件页记录原图 4000 × 3000、CC0，工作目录另有 3840 × 2880 的同源预览 `r23t3840.jpg`。[山庄博物馆门廊照片](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_23.jpg)

本轮还将 [避暑山庄博物馆门廊照片](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_23.jpg) 中清晰的蓝绿梁枋和局部斗拱加入可分发图集。该图由 H2v5o68z 以 CC0 1.0 发布，原照 4000×3000，工作副本 3840×2880。博物馆门廊为同园材质参照。

本轮重建无暑清凉、延薰山馆及两处之间的中轴铺地。两块蓝底金字匾额依近照排字和调色，描金细节、门窗和正殿门槛后的陈设采用近似表现。北侧水芳岩秀沿用场景现有建筑。各取样坐标、工作文件大小与摘要见 [如意洲贴图来源](ruyi-photo-provenance.json)。
