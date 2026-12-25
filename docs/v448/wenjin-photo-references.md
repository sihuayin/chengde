# 承德避暑山庄文津阁实景、定位与建模参考

## 位置与布局

选择文津阁，是因为 Wikimedia Commons 有同一建筑的外景、室内和园林近景原照，且主阁尺寸和园中布局有公开资料交叉核对。Wikidata Q7982879 给出的坐标位于园区东侧。建筑定位采用下文所列项目历史足迹与航片。[Wikidata](https://www.wikidata.org/wiki/Q7982879)

项目历史足迹 `11633` 的四角约为 `[-498,-1405.4]、[-522.5,-1404.3]、[-522,-1391.6]、[-497.4,-1392.7]`，中心约 `(-510,-1398.5)`，主立面朝南偏东约 `2.6°`。参照 `build/blender-wenjin/reference/island-grid.jpg` 航片。

中国日报转载央视网访谈描述文津阁位于避暑山庄西北部四面环水小岛，从南到北依次为前殿、假山、水池、藏书楼和后花园，占地约 3600 平方米。[访谈](https://china.chinadaily.com.cn/a/202307/08/WS64a916afa310ba94c56156cc.html)。承德市政府报道也将其描述为西北部四面环水小岛上的皇家藏书楼。[承德市政府](https://www.chengde.gov.cn/art/2025/9/8/art_400_1081686.html)

## 尺寸与形制

主藏书楼坐北朝南，面阔六间、通面阔约 `26.2 m`，西稍间楼梯收进约三分之二。进深五间、前后廊通进深约 `14.62 m`，楼通高约 `13.85 m`。主阁为重檐前后廊卷棚硬山式砖木楼阁，外观两层，檐下隐藏夹层，实际明二层暗三层，黑色琉璃瓦。[文津阁建筑格局](https://baike.baidu.com/item/文津阁/4962362)

门殿在主阁南侧，三楹南向、进深二间、六檩后廊卷棚布瓦顶硬山式，面积约 `57.15 m²`。门殿后是假山和水池。假山约 `800 m²`，西侧有台基约 `3.8 × 3.8 m` 的四柱黄琉璃顶攒尖亭，东侧月台立约 `2.12 m` 高的“月台”碑。主阁东侧独立黄琉璃碑亭内的《文津阁碑记》碑高约 `5.32 m`、宽 `1.38 m`、厚 `0.58 m`，东围墙上另有三间卷棚布瓦顶的配殿。[文津阁建筑格局](https://baike.baidu.com/item/文津阁/4962362)

公开平面图用于校对布局。按图上主阁宽度缩放，南门殿中心约 `(-501,-1356)`，主阁东侧的碑亭约在 `(-492,-1396)`，东配殿约在 `(-479,-1383)`。门殿受树冠遮挡，以上均为估计值。[文津阁平面图](https://bkimg.cdn.bcebos.com/smart/94cad1c8a786c9177f3eeedcd07667cf3bc79e3df989-bkimg-process,v_1,rw_640,rh_743,maxl_504?x-bce-process=image/format,f_auto)

## 可复用照片与许可

照片元数据在 `build/blender-wenjin/reference/sources.json`。`00`–`02` 为 Gisling 拍摄、CC BY 3.0。`03`–`04` 为 H2v5o68z 拍摄、4000×3000、CC0 1.0。运行时贴图只使用有明确许可的照片，并保留作者、来源和许可。

| 文件 | 尺寸 | 用途 |
| --- | ---: | --- |
| `00-original.jpg`，[Wenjin Library](https://commons.wikimedia.org/wiki/File:Wenjin_Library.jpg) | 545×800 | 蓝底金字匾、门框竖匾、朱红门扇、石洞入口。 |
| `01-original.jpg`，[Wenjinge Imperial Library Interior](https://commons.wikimedia.org/wiki/File:Wenjinge_Imperial_Library_Interior.jpg) | 1065×766 | 室内书架、木格窗、金字题额。 |
| `02-original.jpg`，[Wenjin Imperial Library](https://commons.wikimedia.org/wiki/File:Wenjin_Imperial_Library.JPG) | 1500×998 | 主阁灰砖墙、黑灰瓦、上下红框格扇与廊深。 |
| `03-original.jpg`，[避暑山庄文津阁 1](https://commons.wikimedia.org/wiki/File:%E9%81%BF%E6%9A%91%E5%B1%B1%E5%BA%84%E6%96%87%E6%B4%A5%E9%98%81_1.jpg) | 4000×3000 | 外侧水面、荷叶、水岸石、白灰墙、假山和黄琉璃碑亭。 |
| `04-original.jpg`，[避暑山庄文津阁 2](https://commons.wikimedia.org/wiki/File:%E9%81%BF%E6%9A%91%E5%B1%B1%E5%BA%84%E6%96%87%E6%B4%A5%E9%98%81_2.jpg) | 4000×3000 | 灰瓦、朱红柱、蓝绿金彩画、灰砖门框、石阶。 |

## 裁片坐标

坐标均按原始像素，顺序为左上、左下、右下、右上。

- `00-original.jpg` 匾额 `(48,133) (62,210) (440,204) (440,123)`，左竖匾约 `x=12…68,y=250…650`，右竖匾约 `x=433…501,y=245…650`。
- `02-original.jpg` 上层格扇可取 `(820,250) (820,430) (1260,430) (1260,245)`，左侧树木遮挡较多。
- `03-original.jpg` 水面和荷叶约 `y=2100…2850`，白灰院墙约 `x=1450…2050,y=1800…2050`，东侧黄琉璃碑亭约 `x=1200…1800,y=1100…1700`。另见同一岸墙、立石和带扇形窗的碑亭。[碑亭对照](https://bkimg.cdn.bcebos.com/smart/962bd40735fae6cd7b892f8d16f8182442a7d833a18e-bkimg-process,v_1,rw_716,rh_557,maxl_365?x-bce-process=image/format,f_auto)
- `04-original.jpg` 灰瓦与滴水边约 `x=750…3200,y=450…1020`，彩画带 `(810,887) (810,995) (1410,1009) (1410,891)`，灰砖门框 `(3260,1290) (3250,1820) (3370,1840) (3380,1270)`，石阶院坪 `x=1240…2490,y=2175…2440`。

## 建模判断

主阁采用六开间、黑灰瓦、灰砖和白灰墙、红框格扇、绿漆柱、前后深廊及檐下暗层。照片可辨主阁匾额为绿底金字，门殿匾额为蓝底金字，侧墙为浅灰色封火墙。南轴由门殿、叠石假山、水池和主阁组成，水池在假山与主阁之间。[主阁檐下](https://bkimg.cdn.bcebos.com/smart/7acb0a46f21fbe096b63e5fd722b1b338744eaf8078d-bkimg-process,v_1,rw_640,rh_428,maxl_424?x-bce-process=image/format,f_auto) · [主阁侧墙](https://bkimg.cdn.bcebos.com/smart/730e0cf3d7ca7bcb0a46e2c6a7427c63f6246a60028d-bkimg-process,v_1,rw_722,rh_559,maxl_366?x-bce-process=image/format,f_auto)

当前没有完整主阁正立面的高分辨率许可照片。格扇、彩画和砖墙细节应结合 `02-original.jpg`、`04-original.jpg` 和同园形制建模，并在素材署名中标明照片来源。`cctv-structure-01/02/03/04.jpg` 仅作结构研究，带台标或字幕，不纳入运行时贴图。

## 此版处理

门殿蓝匾与两侧楹联来自实景原照。藏书楼的绿底金字匾额依据可辨照片配色，借用门殿实拍中的三字字形作近似重建。藏书楼黑琉璃以同院灰瓦原照的瓦面细节调色，瓦垄、深廊和格扇由 Blender 建模。石池、假山和东碑亭依据平面图与公开照片作可见外观复现，石碑刻文及遮挡的侧后局部按外观近似。
