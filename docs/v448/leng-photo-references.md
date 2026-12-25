# 冷香亭与西廊

## 取景和复原依据

[景区的月色江声介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/42.html)将冷香亭列为乾隆三十六景第十二景，位于门殿西南。参照[月色江声](https://bkso.baidu.com/item/月色江声)所记四柱方亭及[乾隆题诗](https://bkso.baidu.com/item/冷香亭)中的「四柱池亭绕绿荷」，本次模型采用四根主柱。另有两根支撑东侧接入西廊的短廊。选景 130 沿用地图中冷香亭的名称，标记落在亭顶，步行定位在南向石径上。

从[门殿前全景](https://eqvrar.com/hcvr/1026/?startscene=scene71)向左看，树后可见起翘的灰瓦屋面、朱柱、青绿横枋、檐下挂落、透空坐凳及台基。按 19 级航片、原地图点位及西廊相对位置，将中心定在场景 (-88.30, -520.57)，与门殿沿同一局部轴线。参见[位置参数](../../src/buildings/yueLayout.json)。柱距取 4.36 米，台基宽约 6.24 米，檐宽约 8.24 米。全景仅露出部分侧面，屋面顶部和檐下细节有遮挡。四角攒尖顶、莲瓣宝顶、八角莲纹天花、题匾位置与字形、台阶、铺装及衔接西廊的做法均含推估。尺寸未经过现场测绘。

## 实拍纹理

全景及航片只用于观察形制和位置。未找到授权可核实且能直接取样的冷香亭原址高清正面照。使用 H2v5o68z 拍摄、以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 开放的同园照片。新增的梁枋纹样取自[水心榭 6](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_6.jpg)原图的正面彩画，作透视校正和青绿调色后用于亭内外。其余瓦当、滴水、木构、石材和园路来自[月色江声图集](yue-photo-references.md)。匾额用行楷重绘。全部取样坐标、图像摘要及来源见[图集记录](yue-photo-provenance.json)。

[山庄 26](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_26.jpg) 中牌匾下的蓝色饰件用于亭匾下端和天花花心。[山庄 28](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_28.jpg) 中室内地毯的团花经透视校正后嵌入四周方格。两图均由 H2v5o68z 摄于同园，以 CC0 1.0 发布。重建图集时将 Commons 的 3840 像素宽版本按原文件名 Chengde_Mountain_Resort_26.jpg、Chengde_Mountain_Resort_28.jpg 放到图集输入目录或 build/blender-lianzhen/reference/ 下，脚本会核验文件摘要。

天花的八角叠框、两层各十六片折瓣、内侧彩画及两盏六方灯均为艺术推演。全景能辨认出青绿透空凳栏和挂落，但未能确认每一组回纹的具体形制。六方灯沿用现有夜景光源的位置。独立 Cycles 仰拍工程另有补光、描金金属度和木纹凹凸设置，网页沿用漫游引擎的材质与时段光照。

模型与南北两院共享一张 2048 × 1536 图集。调整柱头和雀替取样的图集位置后要一起导出三组网格。运行时按距离切换网格索引，近景保留筒瓦、瓦当、格心、彩画和天花花瓣，远处保留主轮廓、柱梁和台基。

## 复现

在 can/work/v448 运行。已有图集时可省略第一行，原始工作图文件名见[北院说明](ying-photo-references.md)。

```sh
python3 tools/yue_photo_atlas.py build/blender-ruyi/reference --font /System/Library/AssetsV2/com_apple_MobileAsset_Font7/*/AssetData/Xingkai.ttc
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --north
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --pavilion
npm test
npm run build
```

单独渲染天花时运行以下命令，追加 `-- --draft` 可做低采样预览。正式渲染的工程与图片在 build/blender-lianzhen/ 下。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-leng/冷香亭_方亭与西廊.blend --python-exit-code 1 -P tools/leng_detail_render.py
```

## 南北两院与冷香亭的合并工程

导出三个单独工程后，运行下列命令，生成 build/blender-leng/月色江声_南北院与冷香亭.blend。该文件以南院中心为局部原点，保留可编辑的三组建筑和各自的远近景集合。北院按漫游场地高差抬升约 0.10 米。合并工程只含建筑、院落与模型自带的铺装，周围植被、湖水和环境光由漫游引擎绘制。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/moon_island_blender.py
```
