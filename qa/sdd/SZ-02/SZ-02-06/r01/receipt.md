# SZ-02-06 · r01 · FAIL · SZ-02 独立复测未通过

**按 A 至 E 独立复测未通过，发现 5 项阻塞缺陷需返工。** 基线指纹、独立试建、46 项单测、7 项既有浏览器脚本及验收项 **A（转盘视角）**、**B（分区规划/空间桶贴地/A\* 寻路/阴影视锥）** 全部通过；但独立 3D 几何/寻路审计与断网浏览器实测在 **C / D / E** 检出真实阻塞缺陷：园林池塘退化为可踩水步行、相门城墙因旧坐标硬编码 `zz > 8.4` 整段缺失且旁侧民宅穿入城楼、园林围墙被 8 栋建筑穿模且西墙截断预设路径、21 组建筑存在前部挑檐实际 3D 穿模、干将河在人民路/临顿路无桥且封水导致姑苏南板块与人民南路扩展口断联。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-06 r01 · Antigravity Independent QA r01（未参与 01 至 05 实施） | 对照 `SZ-02-05 r01` 交付（根入口 `1334790b`）。未改任何源码、根入口、开发自测记录或用户存档；仅写本行、本轮证据（先落盘[独立预期](expectations.md)）及 `output/sdd/SZ-02/SZ-02-06/r01/` 临时产物 | [19 项交付指纹及独立试建核对](hashes.json) 100% 匹配：HTML `1334790b`（808,311 B）、GLB `7154c3eb`（1,516,944 B，47 批次、626,296 面） |

## A 至 E 逐项复测结论

| 验收项 | 独立预期 | 实测结果与退出码 | 单项结论 | 相对证据链接 |
|---|---|---|---|---|
| 基线与回归 | 19 项指纹一致；独立试建 HTML/GLB 与根入口一致；`npm test`、`card.mjs --check` 与 7 项浏览器脚本退出 0 | 19/19 指纹一致；临时试建 `1334790b`/`7154c3eb` 字节一致；46/46 单测、`card.mjs --check`、`orbit`/`view-regression`/`desktop`/`browser`/`walk`/`travel`/`follow` 全退出 0，0 页面错误、0 外网请求 | **PASS** | [指纹核对](hashes.json) · [试建](build.txt) · [单测](test.txt) · [队列](card-check.txt) |
| **A** · 转盘视角 (`SZ-02-01`) | `orbitView` 四向与 `27°–72°` 限幅正确；右键、**中键**、Shift+左键四向拖拽与模拟双指扭转/俯仰均有效，不触发散步或改存档 | 纯函数全过；离线 Chromium 实测中键右/左/下/上拖（`dYaw=-36/+36, dElev=+16/-12`）、右键四向、Shift+左键及 `390×844`/`844×390` 双指均通过，存档零变化 | **PASS** | [审计](audit.json) · [浏览器验证](verify.json) |
| **B** · 尺度底座 (`SZ-02-02`) | `suzhou-scale.md` 完整；`pavement` 空间桶与独立线性全扫逐点一致；`200×140` A\* 性能可控并拒绝非法边界；`followShadow` 纹素对齐与死区有效 | 文档全项齐备；424 点独立线性对照 `maxPaveDiff = 0`（均检 `3.75` vs 线性 `452` 块）；实景 `801×561` 网格构建 `31.8ms`、跨城 A\* `1–24ms`、5 组非法边界均抛错；`followShadow` 四景 `dirDot = 1.0` 且 `0.3u` 微动跳过重绘 | **PASS** | [审计脚本](audit.mjs) · [审计数据](audit.json) |
| **C** · 建筑原型 (`SZ-02-03`) | 姑苏 5 类 ≤ 7.8u、四向旋转刚体一致、民居 ≤ 700 面；湖西 3 类区分清晰；1,200 栋压测 ≤ 90 批次、≤ 85 万面；无旧坐标缺陷 | 8 类原型四向与面数/压测达标（民居 `584–656` 面较旧 `10,436` 面降 15.9–17.9×；1,200 栋 `12` 批次、`626,564` 面；姑苏原型最高 `7.274u`；非法 `45°` 抛错）。**但** `buildings.mjs` 存在 2 处问题：① `cityWall` 硬编码旧截断 `if(zz>8.4)break` 致相门城墙整段消失；② 7 类原型前部挑檐/雨篷/阳台/门廊超出对外声明的对称 `w/d`（`+0.13` 至 `+0.36u`），直接诱发 D 项 21 组 3D 穿模 | **FAIL（含阻塞缺陷）** | [审计数据](audit.json) · [相门实景](../../SZ-02-04/r01/xiangmen-wall.jpg) |
| **D** · 千栋街景重构 (`SZ-02-04`) | 全城 `1,000–1,600` 栋（主街坊 `60–120+`、两巷 `45–80`、湖西 `80–150`）、≤ 100 万面、≤ 100 批次、姑苏 ≤ 7.8u、曲岸连通、**零穿模**、**反例拒穿水/穿楼**、西南扩展口可用 | 规模指标达标（总计 `1,084` 栋：姑苏 `830`/湖西 `139`/高新 `46`/吴中 `69`；主街坊 `75/119/139`、两巷 `52/55`；`47` 批次、`626,296` 面；姑苏实际顶高 `7.16u`；平江河/护城河/金鸡湖曲岸显著且四桥零偏移）。**但检出 5 项真实阻塞缺陷**（详见下节）：① 园林池塘可踩水行走；② 相门城楼与园林围墙共计 9 栋建筑穿模 + 21 组建筑挑檐穿模；③ 园林西墙截断预设行动路线；④ 相门城墙整段缺失；⑤ 干将河无桥致姑苏南与人民南路扩展桥断联、湖西南护城河岸线错位 | **FAIL（5 项阻塞缺陷）** | [踩进园林池塘](desktop-garden-pond-walk.jpg) · [审计数据](audit.json) · [园林实景](../../SZ-02-04/r01/garden.jpg) · [全景](../../SZ-02-04/r01/wide.jpg) |
| **E** · 小图/旧档/跨端回归 (`SZ-02-05`) | 5 张地标小图真实完整；旧档/旧坐标/禁写/坏档安全；跨端穿行、四桥贴地、正常时钟双重载、精力耗尽与双途径恢复均通过 | 正常时钟双重载（`spent 0.5495 → 1.2162`，增量 `0.6667 = 4/6` 精确）、精力耗尽（`4.8u` 停 `精力 0` 报「走累了」）及相门歇脚（`+24`）/回家过夜（次日 `08:00` 复 `100`）双恢复、众安/相门桥跨行、平江河/屋顶/金鸡湖拦截、旧无 `walks` 档、禁写提示与 12 组坏档只读保护均通过；36 点路面采样对 `pavement()` `maxPaveGap = 0`。**但受 C/D 牵连未过**：① 浏览器实拍确认主角步入园林池塘水面；② `src/landmarks/wall.jpg` 与 `garden.jpg` 拍入了无城墙的相门与穿模围墙，修复后须重拍；③ 湖西草坪用 `e_box` 致鞋底相对实表面下沉 `-0.03u` | **FAIL（受 D/C 阻塞牵连）** | [踩进园林池塘](desktop-garden-pond-walk.jpg) · [精力耗尽](realtime-tired.jpg) · [旧坐标落水](legacy-coord-in-river.jpg) · [坏档只读](bad-save-locked.jpg) · [禁写](storage-denied-walk.jpg) · [众安桥](portrait-zhongan-mid.jpg) · [金鸡湖岸](landscape-huxi-lake.jpg) · [相门桥](landscape-xiangmen-bridge.jpg) |

## 阻塞缺陷清单与定责

### 缺陷 1（阻塞 · 责任卡 `SZ-02-04`）· 园林池塘可踩水行走（相对 SZ-01 严重退化）
- **定位**：`maps/suzhou/model.mjs` L277 (`ebox(p.aqua, gx, .025, gz-3.8, 10.5, .04, 6.8)`) 与 `src/walk.mjs` `maskWater()`/`maskTown()`。
- **根因**：SZ-01 原池塘用 `ball` 高度达 `max.y = 0.182` 被 `maskTown`（`max.y >= 0.16`）拦截；SZ-02-04 改用薄板 `ebox`（`max.y = 0.045 < 0.16`），且 `maskWater()` 未覆盖园林池塘。
- **复现与实测**：`audit.mjs` 中 `garden_pond_{west,east,north,south}` 4 点 `allowed` 均为 `true`；断网浏览器 `verify.mjs` 实点 `(-16.5, -39.8)` 后，主角直接走入亮蓝色水面停在 `(-16.50, -39.79)` 且无拦截提示，见实拍 [desktop-garden-pond-walk.jpg](desktop-garden-pond-walk.jpg)。

### 缺陷 2（阻塞 · 责任卡 `SZ-02-04` 与 `SZ-02-03`）· 建筑与地标/建筑之间实际 3D 穿模（违反「无穿模」）
- **定位**：`maps/suzhou/model.mjs` L166–168、L143–145 与 `maps/suzhou/buildings.mjs` L349/380/421/450/477/506/520。
- **根因**：
  1. `model.mjs` L166–167 仅用建筑中心 `(x, z)` 判定园林与相门禁建区，未加上建筑半宽/半深 `(hw, hd)`，导致 **1 栋 `courtyard`（`13.05, 26.35`）向东侵入相门城楼 `0.35 u`**（`xiangmen-wall.jpg` 与 `src/landmarks/wall.jpg` 肉眼可见穿墙）、**8 栋建筑（西侧 2 栋 `shophouse`、南侧 6 栋 `courtyard`）直接穿入园林白色围墙**（`garden.jpg` 与 [desktop-garden-pond-walk.jpg](desktop-garden-pond-walk.jpg) 肉眼可见）。
  2. `buildings.mjs` 中 `shophouse` 雨篷（`+0.28u`）、`waterside` 挑廊/埠头（`+0.30u`）、`walkup` 阳台（`+0.20u`）、`commercial`/`complex`/`office` 门廊（`+0.13` 至 `+0.36u`）非对称前凸，超过 `model.mjs` `exactSize()` 所假设的对称 `±w/2, ±d/2`，全城共产生 **21 组相邻建筑 3D 挑檐重叠**（最大侵入 `0.20 u`）。

### 缺陷 3（阻塞 · 责任卡 `SZ-02-04`）· 园林西墙截断预设行动路径，南门又被违建遮堵
- **定位**：`maps/suzhou/model.mjs` L98、L278–281 与 `maps/suzhou/city.mjs` L88。
- **根因**：`city.mjs` `graph()` 将 `临顿路 (-25, -36)` 经 `园林支路` 直连 `园林 (-13, -36)`，`model.mjs` L98 也沿 `z = -36` 铺了路，但 L278 在 `x = -20.1` 筑了一堵无门洞的整段实心西围墙，L281 却把门洞开在已被 6 栋穿模老宅紧贴的南墙（`z = -32.7`）。实测 `gusu -> garden` 与 `pingjiang -> garden` 预设通勤路线直穿西围墙（`audit.json` `presetBlockedRoutes` 首阻点 `[-20.5, -36]`，4 采样点穿墙）。

### 缺陷 4（阻塞 · 责任卡 `SZ-02-03` 遗留至 `SZ-02-04`/`05`）· 相门城墙段整段缺失
- **定位**：`maps/suzhou/buildings.mjs` L260–266 `cityWall(x, z)`。
- **根因**：L262 保留了旧 `55×40` 地图的硬编码 `if(zz>8.4)break`。当 `model.mjs` L293 在新坐标调用 `cityWall(18.2, 27.5)` 时，首轮 `i = -6` 即得 `zz = 20.6 > 8.4` 直接跳出循环，城墙垛口实体数为 `0`（`wallMerlonsAt182 = 0`）。结果相门只剩孤零零一座城楼，且该缺陷已拍入 [src/landmarks/wall.jpg](../../../../../src/landmarks/wall.jpg)。

### 缺陷 5（阻塞 · 责任卡 `SZ-02-04`）· 干将河未设桥致姑苏南与人民南路扩展口断联，南护城河湖西段错位
- **定位**：`maps/suzhou/model.mjs` L52、L80、L89–91 与 `src/walk.mjs` L46–52。
- **根因**：人民路（`x = -62`）与临顿路（`x = -25`）在干将河（`z = 42`）处直接平铺路面而无桥，`maskWater()` 将 `x < moat` 整段干将河封死且无过桥豁口，导致从姑苏沿人民路南下至 `(-62, 40.75)` 即被阻断，无法直达 `gusu_south`（53 栋）与人民南路扩展桥 `(-62, 54)`（`audit.json` `gusu->southBridge_renmin` 距目标 `18.25 u`）。同时 `model.mjs` L52 湖西侧南护城河仅用常量 `southZ(50)` 切地且 L80 仅铺至 `x < 21` 驳石，全景图右下角呈现明显锯齿错位与缺驳岸；观前西延跨运河桥西端 `(-78, 0)` 亦受 `snd_fringe` 建筑贴近影响停在 `(-77, 0)`。

## 非阻塞观察与局限（建议返工时顺带改进）

1. **平江路 6 棵垂柳树干长在路面上**（`model.mjs` L320 `pjX(z)+pjH+.65` 落入 `x ∈ [1.62, 1.90]`，位于 `平江路 [1.5, 3.5]` 铺装内，见 [portrait-zhongan-mid.jpg](portrait-zhongan-mid.jpg)）。
2. **东护城河西岸枕水民居被静默丢弃**（`model.mjs` L219 传 `allowWaterEdge=true`，但 L161 漏判 `!allowWaterEdge`，导致 `eastMoatWaterside = 0`）。
3. **湖西两块草坪非 `roll_` 铺装导致鞋底微沉 `-0.03 u`**（`model.mjs` L314–315 用 `ebox` 绘制高度 `0.03` 的草坪，未进入 `pavement()`）。
4. **旧版 `55×40` 坐标 `walks` 存档视觉观感**：当旧坐标恰落于新版平江河（如 `(-1, 5)`）时，首次打开主角会短暂站立在水面上，待玩家点击街区后才走出至岸边，见 [legacy-coord-in-river.jpg](legacy-coord-in-river.jpg)。
5. **东方之门背面米色描边视觉错缝**：`huxi-gate.jpg` 与 `src/landmarks/gate.jpg` 右缘可见背面 `orient_trim` 细管与青绿主体存在轻微缝隙。
6. **模拟与真机边界**：本轮仅完成桌面 Chromium 与 Playwright 模拟触控（SwiftShader 软件 WebGL）独立复测，未做真实手机硬件帧率、触控手感及用户最终美术定稿验收。

## 复现步骤

在仓库根目录执行（不覆盖根入口、使用断网隔离上下文）：

```powershell
node tools/build.mjs output/sdd/SZ-02/SZ-02-06/r01/build
npm test
node tools/card.mjs --check
node qa/sdd/SZ-02/SZ-02-06/r01/audit.mjs
node qa/sdd/SZ-02/SZ-02-06/r01/verify.mjs
```
