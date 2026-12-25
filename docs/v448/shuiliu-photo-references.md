# 水流云在实景与贴图依据

## 场景位置

景点资料记载水流云在位于芳渚临流以北，隔湖与烟雨楼相望。景区全景将水流云在标作 `scene50`，在烟雨楼鸟瞰 `scene47` 中，通往该场景的热点位于三拱桥西端附近的树间。热点在全景中的角度约为 `ath=86.824°`、`atv=5.642°`，可与桥、园路和岸线对照。曲水荷香以 `scene51` 单独展现，其红柱和大型重檐方亭可用于区分邻近建筑。[景点方位](https://www.meet99.com/jingdian-bishushanzhuang-315.html) · [芳渚临流景区介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/52.html) · [烟雨楼鸟瞰](https://eqvrar.com/hcvr/1026/?startscene=scene47) · [全景热点记录](https://eqvrar.com/hcvr/1026/krpano.xml?t=1601774271) · [曲水荷香景区介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/76.html)

依桥位、岸线、树冠间可辨屋面和正面全景交叉估计，最吻合的屋面位于西岸斜桥上方园路交汇处以北，中心约在场景 `(−344, −967)`，换算约为北纬 `40.98869°`、东经 `117.93591°`。可见屋面约宽 14–16 米，边缘有树木遮挡。照片中的正门园路从南略偏西接近，朝亭子行进时湖在右侧。项目在这里有园路线数据，屋面位置、尺度及轴线依据上述影像估算。Commons 文件另列一个拍摄点字段，距影像匹配位置约 2 公里，仅采用该文件的正面形制信息。[项目投影](../../pipeline/osm.py) · [水流云在正面全景](https://eqvrar.com/hcvr/1026/?startscene=scene50) · [Commons 文件信息](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_11.jpg)

## 近景形制

正中两层灰瓦檐架在开放明间上方。上层屋面从小脊顶向檐口展开，两端起翘。下层正中檐面向前凸出，两翼屋面依次降低并退后，近看可辨凸起筒瓦、圆瓦当与灰白勾缝。红色檐板下有青绿深蓝的梁枋和斗拱，柱身呈深灰褐色。蓝地描金匾额自右向左读作「水流雲在」。匾下是三块相连的棕褐色透雕格心，中央可透过柱网看向亭后，两侧格窗下是灰砖矮墙。正面三道浅色台阶，两端可见石质斜边，浅石台坐在粗石侧基上。入口的浅色方石以菱形排列，间隙铺细石形成连续的园路纹理。[2010 年正面照片](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_11.jpg) · [水流云在正面全景](https://eqvrar.com/hcvr/1026/?startscene=scene50)

## 开放许可照片

同一建筑的公开照片 *Chengde Mountain Resort 11.jpg* 由 **takwing.kwong**（Flickr 显示为 **tak.wing**）于 2010 年 7 月 2 日拍摄，Commons 记录原图 **2592 × 1944** 像素，且附有 2011 年 6 月 29 日的 Flickr 许可复核。当前本地 `build/blender-shuiliu/reference/shuiliu-commons-960.jpg` 为 **960 × 720** 像素副本，SHA-256 为 `f2efacc5434dcb4b2ec5b02a0b7bf984cfa4af8efa9ba29665f7dbec4030651e`。从照片制作贴图时，分发的派生图集需保留作者、原始文件、许可和实际改动记录，并遵循相同方式共享。[照片文件页](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_11.jpg) · [Flickr 原始发布](https://www.flickr.com/photos/takwing/5066677137/) · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/)

本地副本以左上角为原点，蓝金匾面约位于 `(411, 297)` 至 `(506, 326)`，明间格心约位于 `(385, 332)` 至 `(524, 357)`。正中上檐的灰筒瓦与圆瓦当、右侧近柱旧木色、台阶与前景细石园路也可局部采样。上述坐标用于找图，样本的实际透视校正范围以贴图制作记录为准。`pano50-f.jpg`、`pano50-contact.jpg`、`pano47-r-marker.jpg`、`pano51-contact.jpg` 及 `westbank-grid.jpg` 供本地对照形制和位置，未核实其纹理再发布授权。

## 此版处理

最终取得 1280×960 的 Commons 同源缩图，并以此制作实景贴图。使用这张照片中的原匾、三联格心、屋瓦、旧木、灰砖、浅石和细石园路。透视校正、色彩调整和本地副本摘要见 [贴图来源记录](shuiliu-photo-provenance.json)。原照片文件页记载 2592×1944，项目入图的有效采样范围以局部裁切为准。

使用约 `(-344.3,-967.1)` 的影像定位点。南侧来路、亭身轴线、两翼覆瓦与北侧细节依据可辨航片和全景近似重建。
