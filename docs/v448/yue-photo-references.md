# 月色江声门殿与静寄山房

## 实景依据

[景区介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/42.html)记载门殿五间，中轴向北为静寄山房、莹心堂、湖山罨画，西南有冷香亭。[景区相册](https://www.bishushanzhuang.com.cn/index.php/Scenic/pic_list/id/42.html)可见灰瓦、朱柱和门内蓝底金字的匾额。[另一份介绍](https://bkso.baidu.com/item/月色江声)写临湖三间、支柱内倾。[门前全景](https://eqvrar.com/hcvr/1026/?startscene=scene71)可见敞开的中央部分、两侧格窗与灰砖槛墙，故按正面共五间、中央三间开敞建模。柱列内倾量按视觉效果估算。两侧楹联文字有遮挡，仅做蓝底金边。门口可移动的限行围栏未复刻，保留漫游路线。

[庭院全景](https://eqvrar.com/hcvr/1026/?startscene=scene72)可见静寄山房前檐柱、隔扇下部金色装饰、两侧坐凳、浅石台阶、院路和游廊。书斋保留前后窗之间的通透空间，未复原历史室内陈设。后院详见[莹心堂与湖山罨画](ying-photo-references.md)，门殿西侧详见[冷香亭与西廊](leng-photo-references.md)。

使用项目投影和 19 级航片中可辨的屋面、园路与桥头估计中轴。门殿中心约为场景 (-64.55, -521.36)，书斋约为 (-65.55, -551.34)，轴线相对正北向西偏约 1.9°，中心间距取 30 米。朝向、开间、台基高度及廊道尺寸均为影像推估。构件坐标见 [布局文件](../../src/buildings/yueLayout.json)。选景编号 89 沿用原南阁朝霞位置，编号 128 是追加的静寄山房机位。

## 门殿格窗与门内横枋

参考[景区门殿正面](https://www.bishushanzhuang.com.cn/Upload/album/80B7D643243467C267D1C98C9CFE8E02.jpg)和门前全景。两侧窗间的六扇正窗与廊侧八扇窗均采用有厚度的木格心和退后的玻璃。匾额上沿与椽子错开，额下用三组透空挂落，楹联保留蓝底与金色边框。两组灯笼带有承灯横枋、灯骨、灯结和穗。正窗的格心比例、侧后窗式样、灯具构造、窗裙雕纹和联框装饰均含推估。具体实现见[门殿建模](../../tools/yue_gate_blender.py)。

独立 Cycles 工程采用暖色斜光和灯笼补光，雕边凹凸来自取样亮度。院墙外使用 H2v5o68z 的[烟雨楼 4](https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_4.jpg)树冠作布景（CC0 1.0）。其位置仅用于构图。网页和 GLB 沿用各自的环境，不带这块背景。将 3840 像素宽工作图保存为 build/blender-beilang/reference/避暑山庄烟雨楼_4.jpg 后，在南院模型导出完成时运行下面的命令。末尾追加 `-- --draft` 可预览。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-yue/月色江声_门殿与静寄山房.blend --python-exit-code 1 -P tools/yue_gate_render.py
```

## 静寄山房与南院游廊

对照庭院全景中的隔扇、坐凳及两侧游廊，书斋中央三间每间分六扇。前后共 36 块裙板，卷草纹按可辨轮廓重新绘制。近景格心用镂空木条表现，视线可以穿过两排窗扇。远景保留框架和简化窗面。朝北立面参考[莹心堂院内全景](https://eqvrar.com/hcvr/1026/?startscene=scene73)的反向视角。门内暖灯为夜景设计，灯具、五金、背面构造和不可见的细节按同园建筑及画面需要推估。

### 静寄山房南立面

[南院全景](https://eqvrar.com/hcvr/1026/?startscene=scene72)中，匾额与柱间透空挂落位于同一立面，上方可见两道青绿彩枋、间隔小木构与柱头箍饰。模型将匾额前移到外柱位置，近景补入透空木格、卷草雀替、凳栏和柱脚。前台基两侧用两排不规则石块、浅色勾缝与挑出的压顶石表现。石缝走向、构件尺度、彩画题材和座凳背面采用影像推估。详见[南立面建模](../../tools/jingji_blender.py)。

两道枋的端部花枝取自同园[如意洲 2](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_2.jpg)上枋左段。取样后矫正偏色并顺时针旋转，使用原图集中未用的门板色样位置，其他构件的采样坐标保持不变。梁心组合使用水心榭卷草与如意洲纹样。石面使用园路、石材近照的局部取样。独立 Cycles 近景使用[烟雨楼 4](https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_4.jpg)树冠作背景，方位仅用于构图，网页和 GLB 中无此布景。照片均为 H2v5o68z 的 CC0 1.0 作品。使用上文门殿工程的同一工作图，运行如下命令。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-yue/月色江声_门殿与静寄山房.blend --python-exit-code 1 -P tools/yue_gate_render.py -- --study
```

院内长廊采用青绿柱、灰瓦双坡屋顶、木凳和透空挂落，中央断开坐凳留出入院位置。廊间两端转向门殿和书斋，以石阶衔接不同标高。详见[南院建模](../../tools/yue_arcades_blender.py)和[步行表面定义](../../src/buildings/yueSite.js)。门殿两侧为封闭窗间，通往正院的入口仍为中央三间。

## 院路与东西游廊

对照[庭院全景 72](https://eqvrar.com/hcvr/1026/?startscene=scene72)向下看到的路面，将院内中轴改成三列错缝方石，两边各铺一条交错的窄砖带和两道沿石。近景石块有独立倒角和灰缝，远景使用条带。石面与灰缝垫层都沿同一个坡度铺设，原有步行标高未变。主廊保留两端的转角口和中间的下院口，内侧与外侧梁心均有卷草彩画。参考全景能辨认的青绿柱、红色挂落和透空凳栏，依据同园建筑推估挂落细纹、卷草、雀替、廊顶椽架和柱脚。八盏八角小灯为夜景设计。灯位由[布局参数](../../src/buildings/yueLayout.json)共同控制模型和实时灯光。详见[院路与游廊建模](../../tools/yue_walk_blender.py)。

西廊独立 Cycles 工程使用 H2v5o68z 的[水心榭 3](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg)（CC0 1.0）作为湖景背景，水岸与远山位置按这张静帧的构图安排。网页中的湖景仍由实时引擎绘制。将 3840 像素宽的照片保存到 build/blender-huachuang/reference/避暑山庄水心榭_3.jpg，导出南院模型后执行以下命令。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-yue/月色江声_门殿与静寄山房.blend --python-exit-code 1 -P tools/yue_gate_render.py -- --walk
```

## 贴图与复现

景区相册、全景和航片仅用于形制与位置对照。运行模型使用 H2v5o68z 在同园拍摄并以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 开放的照片，南北院与冷香亭共用下列十六张照片。

- [山庄博物馆门殿](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_23.jpg)工作图 3840 × 2880，用于瓦当、滴水、彩画、梁枋、柱头、铺石。
- [文津阁](https://commons.wikimedia.org/wiki/File:避暑山庄文津阁_2.jpg)工作图 4000 × 3000，用于筒瓦、墙砖、门柱、木漆、石材及匾额底纹。
- [水心榭](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_6.jpg)工作图 4000 × 3000，用于园路边石。
- [水心榭 7](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_7.jpg)用于北院梁端彩画和南院游廊的卷草梁心。
- [水心榭 4](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_4.jpg)用于分层错缝台基、廊基和踏步立面。
- [曲水荷香](https://commons.wikimedia.org/wiki/File:避暑山庄曲水荷香.jpg)用于北院青绿梁枋。
- [水心榭 5](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_5.jpg)工作图 3840 × 2880，取样花饰，调为青绿和浅金，用于门殿横枋和书斋隔扇。
- [烟雨楼 1](https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_1.jpg)工作图 3840 × 2880，取样蓝色梁枋彩画，用于北院厢房横枋。
- [如意洲 1](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_1.jpg)用于北院正殿吊灯边饰。
- [如意洲 2](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_2.jpg)用于北院梁心、椽头、石阶和静寄山房彩枋。
- [烟雨楼 3](https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_3.jpg)用于后院厢房描金门板与卷草纹。
- [山庄 31](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_31.jpg)用于后院厢房檐下回旋纹。
- [山庄 26](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_26.jpg)上框的龙纹用于门殿窗裙，匾下蓝色花饰用于冷香亭。
- [山庄 27](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_27.jpg)四知书屋匾框的雕边用于门殿联框与承灯横枋。
- [山庄 30](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_30.jpg)右侧描金山水用于湖山罨画中门，边缘隔扇作为东西厢房格心建模参考。
- [山庄 28](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_28.jpg)地毯团花用于冷香亭天花，屏风上的松石用于北院厢房中门裙板。
- [山庄 22](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_22.jpg)题石前方的铺石表面，用于南院中轴、砖边和侧阶。
- [山庄 24](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_24.jpg)上部朱漆横梁用于北院山花木板。文津阁瓦垄另取单片灰瓦，应用于北院两殿的近景筒瓦。
- [山庄 25](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_25.jpg)庭院雀替云纹与[山庄 29](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_29.jpg)陈设墨竹用于[北院转角游廊](ying-photo-references.md#转角游廊近景)。

北院的团花门板区域 `roundel` 分出 124 × 256 像素用于松石 `pine`。本次只调整北院采样坐标，南院和冷香亭沿用原坐标。

局部样本经透视校正、明暗调整和边缘扩展后合成 2048 × 1536 图集。小构件采样受原图像素限制，例如瓦当约为 46 × 42 像素。蓝底匾额由行楷字形重排，非康熙原迹扫描。详见[原图摘要和采样范围](yue-photo-provenance.json)。

在 can/work/v448 运行。将上述二十张工作图依次命名为 r23t3840.jpg、wenjin-gate-cc0.jpg、shuixin6-cc0.jpg、shuixin7-cc0.jpg、shuixin4-cc0.jpg、qu3840.jpg、水心榭_5-3840.jpg、烟雨楼_1-3840.jpg、避暑山庄如意洲_1.jpg、避暑山庄如意洲_2.jpg、避暑山庄烟雨楼_3.jpg、Chengde_Mountain_Resort_31.jpg、Chengde_Mountain_Resort_26.jpg、Chengde_Mountain_Resort_27.jpg、Chengde_Mountain_Resort_30.jpg、Chengde_Mountain_Resort_28.jpg、Chengde_Mountain_Resort_22.jpg、Chengde_Mountain_Resort_24.jpg、Chengde_Mountain_Resort_25.jpg、Chengde_Mountain_Resort_29.jpg，放到 build/blender-ruyi/reference。脚本会校验文件摘要。使用已有图集可以跳过第一条命令。重新排布图集后需要一起导出南北院和冷香亭，以同步贴图坐标。

```sh
python3 tools/yue_photo_atlas.py build/blender-ruyi/reference --font /System/Library/AssetsV2/com_apple_MobileAsset_Font7/*/AssetData/Xingkai.ttc
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --north
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --pavilion
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/moon_island_blender.py
npm test
npm run build
```
