# 莹心堂与湖山罨画

## 从静寄山房到北院

[景区介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/42.html)给出岛上从南到北的顺序。继[月色江声门殿和静寄山房](yue-photo-references.md)之后，这次续建莹心堂、湖山罨画、两院厢房及游廊，并补上静寄山房朝北的门扇与台阶。选景 90 沿用原北阁水榭的位置，选景 129 直达湖山罨画。

[莹心堂全景](https://eqvrar.com/hcvr/1026/?startscene=scene73)可辨三组石阶、朱柱、灰筒瓦、蓝底金字匾联、深绿格心、金色门饰与两侧坐凳。隔扇格心、拉手、栏凳与檐口以近景几何表达，裙板如意纹单独绘制。匾联用行楷重排，面向正立面时左侧为「天然風景勝西湖」，右侧为「自有山川連北極」。树枝遮挡右联第二字，「有」按可见笔画及文意推读。匾联未使用原迹拓片。

根据项目投影及 19 级航片估计两殿屋面中心的场景坐标，莹心堂约为 (-67.10, -577.50)，湖山罨画约为 (-69.82, -609.18)，两者相距 31.8 米，轴线向北偏西约 4.9°。详见[布局](../../src/buildings/yingLayout.json)。湖山罨画及后院厢房缺少完整近景资料，依屋面轮廓和同园建筑推估立面、开间与用色。模型尺寸未经现场测绘。

## 两殿隔扇与窗后空间

[莹心堂正面全景](https://eqvrar.com/hcvr/1026/?startscene=scene73)能看到明间六扇门、格心中央的四瓣轮廓、三段云头纹和下部卷草。前窗以有厚度的棂条表现，背窗保留透空轮廓，远距离用简化窗面。裙板纹样和窄横枋金线按全景重绘。两端槛窗保留灰砖槛墙与坐凳。正面额枋、椽头、石阶采用同园照片校色取样，未将全景像素贴到模型上。

湖山罨画窗扇、两殿后窗、内柱、天花和灯具参考同园建筑推估。六角灯以如意洲照片里的框架、下缘装饰和垂穗为参照，数量、位置和光色为夜间漫游设计。室内仅建可透过窗格看到的结构，未复原历史陈设，原有封闭区域与步行路线不变。选景 90 对应莹心堂，129 对应湖山罨画。构件见[正殿门窗脚本](../../tools/ying_screens_blender.py)。

## 莹心堂匾联与前庭

[全景 73](https://eqvrar.com/hcvr/1026/?startscene=scene73)的正面放大图显示，匾额在外檐柱间，与两侧带四瓣花心的木格处于同一列。模型采用前置蓝匾、两道彩枋、柱头箍饰及卷草雀替，匾侧花格在字面两侧收口以保证漫游可读性。椽下另加一排圆椽头。两侧窗下凳栏、石砌台基和三组石阶使用近景构件。中间两条斜边石由相邻两跑台阶共用。阶前横铺石与三列错缝院路使用相同的行走高度。木构尺寸、石缝、色彩和装饰细节均基于影像估算，匾联沿用上文重绘版本。详见[前檐建模](../../tools/ying_portico_blender.py)和[步行表面](../../src/buildings/yingSite.js)。

取[如意洲 2](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_2.jpg)两枋之间花饰的中段，校正阴影偏色，提取明暗并配成赤金色。以此作为上枋团花，两侧配如意洲折枝。下枋组合如意洲梁心和烟雨楼卷草。匾额托边、阶前铺石分别取自[山庄 27](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_27.jpg)匾框和[山庄 22](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_22.jpg)园路。图集重新分配了后院厢房蓝枋的冗余像素，保留原始取样宽度。贴图及三座工程组装方法见[共用图集说明](yue-photo-references.md)。先导出北院，再用下面的命令生成独立 Cycles 作品，投影用树叶仅用于该渲染工程。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --approach
```

## 东西配殿和回廊

[莹心堂院内全景](https://eqvrar.com/hcvr/1026/?startscene=scene73)的左、右两面能看到东西配殿。利用高分辨率画面的局部放大观察开间、隔扇和柱间凳。六扇中门各有长方格心及团花裙板，两次间分别为四扇槛窗，前后窗间可以看到院外的明亮树影。近景模型保留两层真实开孔，远景切换为简化窗面。院西小径在松树旁弯曲，再回到台阶前。弧线采用平滑曲线近似，两端与十字路和石阶对齐，位置和起伏参数见[布局](../../src/buildings/yingLayout.json)。台基与转角处步行高度、廊凳和动线见[场地定义](../../src/buildings/yingSite.js)。选景 131 为莹心堂西廊。

[月色江声条目](https://bkso.baidu.com/item/月色江声)提到冷香亭以北的峡琴轩。目前没有足够资料把它与某一座配殿一一对应，模型按方位称呼这两座建筑。门扇团花根据实景重绘。配殿屋顶、背窗、檐下细节和尺寸部分按同园形制推估，内侧灯具用于表现夜景，未复原历史室内陈设。

## 湖山罨画前檐与中门

[山庄介绍](https://www.bishushanzhuang.com.cn/index.php/Scenic/spot_view/id/42.html)记载湖山罨画在莹心堂之后。[景区相册](https://www.bishushanzhuang.com.cn/index.php/Scenic/pic_list/id/42.html)没有足以确认该殿门窗细节的正面近照。保留航片估计的位置、五开间和现有匾额重绘。联环挂落、前檐方圆椽、两层彩枋、窗下凳栏与石阶做法属于同园风格设计。选景 129 可查看南立面，阶前四级踏步连接三列错缝石板和交错砖边。步行标高仍为原先的场地标高。

明间六扇的中间两扇采用镜向山水，取自 H2v5o68z 拍摄的[山庄陈设 30](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_30.jpg)右侧黑地描金山水图案，CC0 1.0。工作图 3840 × 2880，裁切、矫正、调色后旋转置入共用图集。相邻两扇和下段分别嵌入取自[山庄 28](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_28.jpg)与[山庄 26](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_26.jpg)的团花、蓝色饰片，最外侧为原有的重绘纹样。此组合仅为视觉推估，无原装门扇实物依据。图集中的山水与北院云纹裙板共用原有区域，南院和冷香亭的坐标保持不变。详见[湖山罨画脚本](../../tools/hushan_blender.py)和[取样记录](yue-photo-provenance.json)。

独立渲染工程的斜阳与松影使用额外光源及仅投影的叶片，适用于展图。导出北院后在 can/work/v448 中运行下列命令。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --lake
```

## 湖山罨画后院东西厢房及转角游廊

两侧厢房沿用原有占地，门窗与回廊缺少能逐间辨认的正面实景，五开间、前后格心、窗下灰砖以及坐凳按同园形制推估。无可靠资料确认厢房各自的历史名称，沿用方位称呼。选景 129 湖山罨画向左右旋转可看两侧厢房，未增加选景或改变原有浏览方式。

两端共四处转角，屋面、檐下木板和铺石在角平分线上交接。转角轴线和坐凳端点按相同尺寸生成，侧阶、台基和走廊步行高度与模型一致。详见[后院建模](../../tools/ying_rear_blender.py)、[布局](../../src/buildings/yingLayout.json)和[步行表面](../../src/buildings/yingSite.js)。

### 东西厢房的隔扇、槛墙与檐口

[厢房细部脚本](../../tools/ying_xiang_blender.py)在两座厢房朝院的一面生成 44 扇透空格心。明间各六扇，中央一对以压条和细金边围出松石裙板，旁边两扇起回纹，外两扇保留描金边饰。前后窗之间保留视线。八跨窗下槛墙各砌六皮错缝青砖，砖面截取文津阁墙砖局部。檐下配团花、折枝和卷草，前檐方椽衔接彩绘椽头，筒瓦分段搭接。近景细部随原有距离切换，远景保留简化窗面与瓦坡。

松石取自 H2v5o68z 拍摄的[山庄 28](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_28.jpg)屏风局部，矫正透视和反光后镜向配对。格心和两侧裙板参考同作者[山庄 30](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_30.jpg)边缘的隔扇，按开间比例重新设计。两张工作图均为 3840 × 2880，采用 CC0 1.0。照片记录的是园内陈设，厢房的纹样组合和尺寸为推估。

导出北院模型后，沿用下文东厢斜照的水心榭 3 工作图，运行以下命令生成独立的《棂间秋色》工程和 2304 × 1296 展图。斜光、松影、材质凹凸与窗后远山布景只用于 Cycles 特写。实时漫游保留原场景的树木和光照。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --screens
```

### 转角游廊近景

选景 129 左右两侧是后院厢房。四处转角的走廊轴线、步行标高、转弯宽度与凳栏位置沿用既有布局。廊顶按两臂的角平分线收口，底部加朱漆分板与横枋，转角共用一座六角纸灯。灯下净高约 2.12 米。通道梁面两侧采用墨竹、青绿卷草和云纹雀替，挂落改为透空八角格，凳栏采用回折棂条。石板错缝横铺，檐口用四排搭接筒瓦与加厚滴水。网页沿用原有建筑灯光材质，黄昏与夜景时灯罩发亮。见[连廊细部脚本](../../tools/ying_gallery_blender.py)和[模型及通行检查](../../tests/check-ying.mjs)。

- [山庄 25](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_25.jpg)中石狮左侧的庭院廊柱有云纹雀替。取左半边的云纹，经透视校正、调色后映射到雀替正反面。
- [山庄 29](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_29.jpg)上方陈设中的金地墨竹，取中央一幅，裁切后旋转存入图集。与云纹一起使用原北院门扇描金板的冗余像素，南院和冷香亭纹理坐标不变。原片均由 H2v5o68z 拍摄，以 CC0 1.0 开放。两张工作图均为 3840 × 2880。
- 上述细部依据同园建筑与陈设设计，未获后院游廊近景测绘资料。灯具、纹饰的布置和尺寸属推估。独立 Cycles 展图借用[水心榭 3](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg)呈现湖岸背景，日光与补光仅用于展图，背景不代表该处实景朝向。

北院模型导出后，按下文东厢斜照的说明准备水心榭 3 工作图，再运行以下命令生成 2304 × 1296 展图和带相机的 Blender 工程。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --gallery
```

## 贴图与来源

景区全景和航片仅供形制、定位参考。月色江声岛各建筑共用一张 2048 × 1536 贴图。实拍部分均来自 H2v5o68z 在同园拍摄的 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 照片，取样经过透视校正和调色。具体裁切坐标、文件摘要、重绘文字见[图集记录](yue-photo-provenance.json)。

- [山庄博物馆门殿](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_23.jpg)用于瓦当、滴水、彩画、梁枋与铺石。
- [文津阁](https://commons.wikimedia.org/wiki/File:避暑山庄文津阁_2.jpg)用于瓦、砖、木漆、石材和匾额底色。
- [水心榭 6](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_6.jpg)用于园路边石。
- [水心榭 7](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_7.jpg)用于梁端彩画。
- [水心榭 4](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_4.jpg)取样石砌台基，工作图 4000 × 3000。
- [曲水荷香](https://commons.wikimedia.org/wiki/File:避暑山庄曲水荷香.jpg)取样青绿梁枋彩画，使用 Commons 提供的 [3840 × 2880 版本](https://thumb.wikimedia.org/wikipedia/commons/thumb/b/b8/避暑山庄曲水荷香.jpg/3840px-避暑山庄曲水荷香.jpg)。这两处取样表现同园材料，均未直接使用全景像素。
- [如意洲 1](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_1.jpg)用于六角灯下缘边饰。采用 3840 × 2880 工作图，在暗部做了局部明暗调整。
- [如意洲 2](https://commons.wikimedia.org/wiki/File:避暑山庄如意洲_2.jpg)用于莹心堂梁心、两殿椽端和台阶立面。采用 3840 × 2880 工作图，先透视校正再去除阴影中的蓝色偏色。
- [烟雨楼 3](https://commons.wikimedia.org/wiki/File:避暑山庄烟雨楼_3.jpg)用于门扇下部描金边框与转角廊梁上的卷草雕饰。东西厢房的前窗改用上文所述的折线回纹。
- [山庄 31](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_31.jpg)中的木雕横带经校正透视、削弱投影后用于檐下回旋纹。两张均为 3840 × 2880 工作图。

## 复现

在 can/work/v448 运行。仅重新导出模型时可直接使用已有图集，跳过第一行。重制图集需要在参考目录准备上述十张早期工作图，依次命名为 r23t3840.jpg、wenjin-gate-cc0.jpg、shuixin6-cc0.jpg、shuixin7-cc0.jpg、shuixin4-cc0.jpg、qu3840.jpg、避暑山庄如意洲_1.jpg、避暑山庄如意洲_2.jpg、避暑山庄烟雨楼_3.jpg、Chengde_Mountain_Resort_31.jpg。重建共享图集还需十张工作图。全部二十张的文件名、来源与用途详见[南院实拍贴图说明](yue-photo-references.md)。脚本会核对文件摘要。按顺序重建三个工程及其共享纹理坐标，再合并建筑。配殿建模脚本位于 [ying_wings_blender.py](../../tools/ying_wings_blender.py)。

```sh
python3 tools/yue_photo_atlas.py build/blender-ruyi/reference --font /System/Library/AssetsV2/com_apple_MobileAsset_Font7/*/AssetData/Xingkai.ttc
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --north
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/yue_halls_blender.py -- --pavilion
/Applications/Blender.app/Contents/MacOS/Blender -b --python-exit-code 1 -P tools/moon_island_blender.py
npm test
npm run build
```

## 莹心堂檐下特写

以下命令在北院工程的副本上创建相机、斜射日光、庭院补光和模拟松影的遮光片。使用 Cycles 离线渲染，另加木漆微纹和描金金属度。这组光线和材质仅用于独立特写。网页使用漫游引擎的实时光照，不加载特写工程。画面和带相机的工程输出到 build/blender-huachuang。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py
```

## 东厢斜照

独立的 Cycles 特写使用木雕凹凸、草叶和松影。[水心榭 3](https://commons.wikimedia.org/wiki/File:避暑山庄水心榭_3.jpg)由 H2v5o68z 以 CC0 1.0 开放，局部用作透过窗棂看到的远山与树影。此背景为布景设计，并非窗后实际视线，仅用于特写。将 3840 × 2880 工作图放在 build/blender-huachuang/reference/避暑山庄水心榭_3.jpg 后运行以下命令。生成的特写工程已内嵌两张图像。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --wing
```

## 北院两殿卷棚与飞檐

选景 90 莹心堂、129 湖山罨画沿用原来的屋面跨度与起翘轮廓。近景按坡长分段铺设筒瓦，调整每垄的接缝位置，补齐瓦当侧壁和滴水折边。角脊、脊端团花、博缝下山花分板与彩绘横枋按同园建筑推估，未获得这两座殿的实测尺寸或逐件纹样。檐底板按屋面曲线内收，避免从檐角穿出。远景沿用简化瓦垄。见[屋面构件](../../tools/ying_roof_blender.py)与[模型检查](../../tests/check-ying.mjs)。

- [文津阁 2](https://commons.wikimedia.org/wiki/File:避暑山庄文津阁_2.jpg)提取单垄筒瓦，校正阴影并强化搭接处的明暗。瓦当正面沿用山庄博物馆门殿照片。
- [山庄博物馆门殿内侧](https://commons.wikimedia.org/wiki/File:Chengde_Mountain_Resort_24.jpg)取上方朱漆横梁，使用 3840 × 2880 工作图。两张照片均为 H2v5o68z 的 CC0 1.0 作品。两处取样利用北院蓝枋多余的纵向像素，南院与冷香亭的采样坐标不变。
- Cycles 展图使用上节的水心榭 3 作为独立背景，配合斜向日光，不代表实际视线。网页使用三维场景中的环境与实时光照。

导出北院模型后，在 can/work/v448 中执行以下命令生成 2304 × 1296 的展图和带相机的工程。

```sh
/Applications/Blender.app/Contents/MacOS/Blender -b build/blender-ying/莹心堂_湖山罨画与北院.blend --python-exit-code 1 -P tools/ying_detail_render.py -- --roof
```
