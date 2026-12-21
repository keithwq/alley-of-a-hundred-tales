# SZ-02-06 · r02 · PASS · SZ-02 独立复测通过

**按 A 至 E 独立复测通过，r01 检出的全部 5 项阻塞缺陷与 5 项观感瑕疵均已从真实 3D 几何、寻路网格与断网跨端浏览器实拍中逐项验证修复。** 27 项交付文件指纹与干净独立试建 HTML/GLB 逐字节一致；46/46 单测、`card.mjs --check`、`orbit`/`walk`/`travel`/`follow`、独立 3D 审计（`0` 失败）与断网四端浏览器验证（`0` 页面报错、`0` 外网请求、`0` 阻塞缺陷）全部退出码 0；17 张全新独立实拍原图与 5 张地标小图均已逐张人工目视复核。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-06 r02 · Antigravity Independent QA r02（未参与 01–05 与 07 实施） | 对照 `SZ-02-05 r02` 交付（根入口 `656eba0c`）。保留 `r01` 现场零改动，未改任何源码、`index.html`、`output/build/`、`README.md`、`05`/`07` 自测记录或用户存档；先落盘[r02 独立预期](expectations.md)，仅写本行、本轮证据与 `output/sdd/SZ-02/SZ-02-06/r02/` 临时产物 | [27 项交付指纹与独立试建核对](hashes.json) 100% 匹配：HTML `656eba0c`（788,755 B）、GLB `c9afab6e`（1,503,528 B，50 批次、619,088 面、1,053 栋） |

## 试玩与验收边界

- [打开本地试玩入口](../../../../../index.html)（断网单文件可用）。
- **模拟与真机边界**：本轮仅完成桌面 Chromium（`1536×1024`、`1280×800`）与 Playwright 模拟触控（`390×844`、`844×390`，SwiftShader 软件 WebGL）独立技术复测；**不包含**真实手机硬件帧率/手指手感评测，也不代替用户对苏州街景美术风格与手感的最终验收。

## A 至 E 逐项复测结论

| 验收项 | 独立预期 | 实测结果与退出码 | 单项结论 | 相对证据链接 |
|---|---|---|---|---|
| 基线与回归 | 27 项指纹 100% 一致；干净独立试建 HTML/GLB 与交付字节一致；`npm test`、`card.mjs --check` 与 `orbit`/`walk`/`travel`/`follow` 退出 0 | 27/27 指纹全匹配；独立试建 `656eba0c`/`c9afab6e` 逐字节一致；`46/46` 单测、`card.mjs --check`、`orbit`/`walk`/`travel`/`follow` 全退出 0；`r01` 目录零修改 | **PASS** | [指纹核对](hashes.json) · [独立试建](build.log) · [单测](test.log) · [队列校验](card-check.log) · [转盘](orbit.log) · [散步](walk.log) · [出行](travel.log) · [跟随](follow.log) |
| **A** · 转盘视角 (`SZ-02-01`) | `orbitView` 四向符号与 `[27°, 72°]` 限幅正确；右键、中键、`Shift+左键` 各四向及模拟双指扭转/俯仰均有效，不触发散步、不改存档 | 纯函数全过；离线 Chromium 实测右键/中键/`Shift+左键` 共 12 组四向拖拽（`dYaw=±36°, dElev=+16°/-12°`）及 `390×844`/`844×390` 双指扭转/俯仰全通过，存档零变化。退出 0 | **PASS** | [审计数据](audit.json) · [浏览器数据](verify.json) · [转盘日志](orbit.log) |
| **B** · 尺度底座 (`SZ-02-02`) | `design/suzhou-scale.md` 齐备；`pavement` 空间桶与独立线性全扫逐点一致；`200×140` A\* 性能可控并拒绝非法边界；`followShadow` 方向与死区正确 | 文档 15 项核心关键词全齐；`503` 铺装 `1,845` 桶，449 点线性对照 `maxPaveDiff = 0`（均检 `3.8` vs 线性 `503`）；`801×561` 网格构建 `26.51 ms`，跨城 A\* `0.4–10.89 ms`，5 组非法边界均抛错；`followShadow` 四工况 `dirDot = 1.0` 且 `0.3 u` 微动跳过重绘。退出 0 | **PASS** | [审计脚本](audit.mjs) · [审计日志](audit.log) · [审计数据](audit.json) |
| **C** · 建筑原型 (`SZ-02-03`) | 8 类原型（16 变体 × 4 朝向）真实 Three.js 3D `Box3` 严格落入 `prototypeBounds` 非对称外框；姑苏 ≤ `7.8 u`；民居 ≤ `700` 面（降 ≥ 14×）；1,200 栋压测 ≤ 90 批次、≤ 85 万面；非法朝向抛错 | 64 组真实 `Box3` 检查 `maxBoundsExceed = 0.0026 u`（15/16 配置 `0.0000`）；姑苏最高 `7.274 u ≤ 7.8 u`；普通民居 `472–588` 面（较旧版 `10,436` 面降 `17.75–22.11×`）；4 组非法朝向均抛错；独立 1,200 栋压测 `12` 批次、`625,124` 面。退出 0 | **PASS** | [审计数据](audit.json) · [审计日志](audit.log) |
| **D** · 千栋街景重构 (`SZ-02-04` + `07`) | 全城 `1,000–1,600` 栋、主街坊 `≥ 60`、两巷 `45–80`、湖西 `80–150`、批次 `≤ 100`、面数 `≤ 100 万`、姑苏 3D 顶高 `≤ 7.8 u`；曲岸零桥偏、地理单调；r01 5 项阻塞与 5 项观感瑕疵全部清零 | 总计 `1,053` 栋（姑苏 `799`/湖西 `130`/高新 `41`/吴中 `83`；观前北 `65`/观前南 `115`/旧学前 `137`/北两巷 `53`/南两巷 `55`）；`50` 批次、`619,088` 面、姑苏实际 3D 顶高 `7.160 u`；建筑两两重叠 `0`、地标碰撞 `0`、侵路 `0`、15 条预设路线阻点 `0`、6 处园林池塘全禁行、相门城墙 `22` 段完整、东方之门四向贴合、干将河双桥与湖西南护城河贯通。退出 0 | **PASS** | [全景](wide-panorama.jpg) · [相门城墙与东护城河](xiangmen-wall-waterside.jpg) · [园林门洞与水池](garden-doorway-pond.jpg) · [平江垂柳](pingjiang-willows.jpg) · [东方之门正面](gate-front.jpg) · [东方之门背右侧](gate-back-right.jpg) · [干将人民桥](ganjiang-renmin-bridge.jpg) · [南护城河与双桥](south-bridges-moat.jpg) |
| **E** · 小图/贴地/旧档/跨端 (`SZ-02-05`) | 5 张小图与实景一致且离线清晰显示；43 处全场景 3D 鞋底贴地（含 10 桥、草坪、门洞）误差 `0`；跨端离线 0 报错 0 外网请求；双重载、耗尽双恢复、旧档干地吸附不篡改原档、坏档只读与禁写提示全过 | 5 张小图逐张审看与新场景一致；43 处全场景 `trueSurfaceAt` 采样 `worstPaveGap = 0`、`worstTrueGap = 0`（含湖西双草坪 `0.03`、干将双桥 `0.135`、园林门洞 `0.07`）；四端离线 `0` 错误 `0` 外链；正常时钟双重载零漂移（`spent 0.5759→1.2533`, 增量 `0.6774` 精确）、`4.8 u` 走累停 `精力 0`、相门（`+24`）与过夜（次日 `08:00` 复 `100`）双恢复；旧河面档 `(-1,5)` 视觉吸附至 `(1.25,5)` 且不改 `localStorage`；14 组坏档全拒并触发只读；禁写提示清晰且可继续散步。退出 0 | **PASS** | [导航小图](desktop-nav-menu.jpg) · [老街坊漫步](desktop-gusu-walk.jpg) · [竖屏众安桥](portrait-zhongan-bridge.jpg) · [横屏相门桥](landscape-huxi-bridge.jpg) · [精力耗尽](desktop-1280-tired.jpg) · [旧档干地吸附](legacy-river-snap.jpg) · [坏档只读](bad-save-locked.jpg) · [禁写提示](storage-denied.jpg) · [浏览器日志](verify.log) |

## r01 5 项阻塞缺陷与 5 项观感瑕疵复验对照表

| r01 项 | 原缺陷概述 | r02 独立复验方法与实测结果 | 复验结论 | 原图 / 数据证据 |
|---|---|---|---|---|
| 阻塞 #1 | 园林池塘退化为可踩水行走 | `audit.mjs` 采样池心/四向/水榭缘 6 点全部 `allowed = false`；`verify.mjs` 实点 `(-16.5, -39.8)` 后主角停于池西草坪 `(-18.5, -39.75)` 并报「这里不能直接站立，走到附近的空地。」 | **已修复** | [garden-doorway-pond.jpg](garden-doorway-pond.jpg) · [audit.json](audit.json) |
| 阻塞 #2 | 建筑与地标穿模 + 21 组挑檐 3D 重叠 | 64 组真实 3D `Box3` 校验 `prototypeBounds`；全城 1,053 栋两两非对称重叠 `0`、相门/园林/东方之门实际 3D 盒碰撞 `0`、主路/巷道侵占 `0`；目视实拍确认零穿模 | **已修复** | [xiangmen-wall-waterside.jpg](xiangmen-wall-waterside.jpg) · [garden-doorway-pond.jpg](garden-doorway-pond.jpg) · [desktop-gusu-walk.jpg](desktop-gusu-walk.jpg) |
| 阻塞 #3 | 园林西墙无门洞截断预设路线 | 西墙 `z = -36` 实测净宽门洞（`allowed = true`、`clear([-25,-36],[-13,-36]) = true`、`westWallBlockingDoor = 0`）；3 出生地 × 5 目标共 15 条预设路线 `0` 阻点；浏览器实走穿越门洞到达 `(-13, -36)` | **已修复** | [garden-doorway-pond.jpg](garden-doorway-pond.jpg) · [verify.json](verify.json) |
| 阻塞 #4 | 相门城墙因旧 `zz > 8.4` 整段缺失 + 东方之门背/右框悬空错缝 | `x = 18.2` 城墙/女墙实测 `22` 段连续覆盖 `z ∈ [20.02, 32.68]`；东方之门 `orient_trim` X 包络 `[-3.0844, 3.0988]` 严落主体 `[-3.1307, 3.1307]` 内，前/后/左/右四向目视完全贴合；重拍 `src/landmarks/{wall,gate}.jpg` 一致 | **已修复** | [xiangmen-wall-waterside.jpg](xiangmen-wall-waterside.jpg) · [gate-front.jpg](gate-front.jpg) · [gate-back-right.jpg](gate-back-right.jpg) · [desktop-nav-menu.jpg](desktop-nav-menu.jpg) |
| 阻塞 #5 | 干将河无桥致姑苏南与人民南桥断联 + 湖西南护城河断错 | 人民路 `(-62,42)` 与临顿路 `(-25,42)` 干将石桥均 `allowed = true`、`deckY = 0.135`，至 `gusu_south` 及人民南桥 `(-62,59)` 均 `dist = 0` 且 `0` 踩水；浏览器实走跨人民路干将桥；湖西南护城河连续延伸至金鸡湖且含 `63` 块驳石 | **已修复** | [ganjiang-renmin-bridge.jpg](ganjiang-renmin-bridge.jpg) · [south-bridges-moat.jpg](south-bridges-moat.jpg) · [wide-panorama.jpg](wide-panorama.jpg) |
| 瑕疵 #1 | 平江路 6 棵垂柳长在路面 | 全城主路与平江路树干侵路 `roadTreeIntrusionCount = 0`，垂柳全部整齐移至河岸石驳 | **已修复** | [pingjiang-willows.jpg](pingjiang-willows.jpg) · [portrait-zhongan-bridge.jpg](portrait-zhongan-bridge.jpg) |
| 瑕疵 #2 | 东护城河西岸枕水民居被丢弃 (`0` 栋) | `pingjiang_east` 枕水民居实测 `27` 栋（`>= 10`），临水埠头清晰可见 | **已修复** | [xiangmen-wall-waterside.jpg](xiangmen-wall-waterside.jpg) · [audit.json](audit.json) |
| 瑕疵 #3 | 湖西草坪鞋底微沉 `-0.03 u` | 两片草坪已接入 `roll_pave`，全场景实测 `shoeMinY = paveY = trueY = 0.03`，`gapTrue = 0` | **已修复** | [audit.json](audit.json) |
| 瑕疵 #4 | 旧河面坐标档首次打开暂站水面 | `streets.snap()` 将 `(-1, 5)` 视觉吸附至干地 `(1.25, 5)`、`localStorage` 原值零篡改，点击平江路顺畅走出 | **已修复** | [legacy-river-snap.jpg](legacy-river-snap.jpg) · [verify.json](verify.json) |
| 瑕疵 #5 | 东方之门背/右描边微缝 | 见上方阻塞 #4，正面与旋转约 `180°` 后背/右视角目视零缝隙 | **已修复** | [gate-front.jpg](gate-front.jpg) · [gate-back-right.jpg](gate-back-right.jpg) |

## 非阻塞观察（供后续迭代顺手打磨，不阻塞 SZ-02 交付）

1. **边缘行道树微贴合**：`audit.mjs` 全城树干巡检发现 `1` 棵装饰树 `(-64.4, 43)` 落在人民路干将桥西侧南岸驳石内缘（见 [ganjiang-renmin-bridge.jpg](ganjiang-renmin-bridge.jpg) 桥西侧），另 `8` 棵沿东环路东侧（`x = 38.7` 等）行道树微贴建筑外包挑檐约 `0.1 u`（见 [audit-warn-donghuan-trees.jpg](audit-warn-donghuan-trees.jpg)）。均不影响通行、寻路或建筑零穿模，建议后续扩城时微调树位。
2. **东环南延跨南护城河桥曲岸相位差**：外缘扩展桥 `southDonghuan`（`x = 36, z = 54`）处南护城河曲岸中心偏移 `-0.58 u`，桥面仍完整覆盖两岸且步行零踩水（见 [south-bridges-moat.jpg](south-bridges-moat.jpg)），二期开放吴中时可顺手将 `southMoat` 曲线调相归零。
3. **高新区未开放外缘点 `(-78, 0)`**：观前西延跨运河桥西端外缘存在远景高新建筑缓冲，点击 `(-78, 0)` 停于已过桥的西岸 `(-77, 0)`；当前高新区仅作外缘过渡，属预期边界。

## 独立复现步骤

在仓库根目录执行（不覆写根入口 `index.html` 与 `output/build/`）：

```powershell
node tools/build.mjs output/sdd/SZ-02/SZ-02-06/r02/build
npm test
node tools/card.mjs --check
node qa/sdd/SZ-02/SZ-02-06/r02/audit.mjs
node qa/sdd/SZ-02/SZ-02-06/r02/verify.mjs
node tools/orbit.mjs index.html output/sdd/SZ-02/SZ-02-06/r02/orbit
node tools/walk.mjs output/sdd/SZ-02/SZ-02-06/r02/walk index.html
node tools/travel.mjs output/sdd/SZ-02/SZ-02-06/r02/travel index.html
node tools/follow.mjs output/sdd/SZ-02/SZ-02-06/r02/follow index.html
```
