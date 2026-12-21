# SZ-03-03 · r02 回执（方案 B：560×380 无岛大苏州 + 1,288 栋胖润手捏黏土街区合龙）

- **卡号与轮次**：`SZ-03-03` / `Antigravity r02`（按用户方案 B / C11 纠偏返工）
- **结论**：**PASS**
- **变更文件**：
  - `docs/SPEC.md`、`docs/sdd/SZ-03/spec.md`、`docs/sdd/SZ-03/cards/SZ-03-03.md`、`docs/sdd/tasks.md`（记录 C11 方案 B：摆脱单屏小岛思维，扩城至 `560×380` + 无边江南大地与千栋级胖润普通街区）
  - `maps/suzhou/city.mjs`（升级至 `version: 4`，`bounds: [-270,290]×[-185,195]`，重排 60 处核心锚点 + 11 处奇观 + 3 处出生地 + 7 组有机曲岸水系，桥位曲岸严格零偏移）
  - `maps/suzhou/clay-city.mjs`（新增 8 类轻量化胖润普通城市基底建筑 `ord_house`/`ord_shop`/`ord_walkup`/`ord_modern`/`ord_tower`/`ord_old_factory`/`ord_clean_factory`/`ord_tech_office`，单栋 472–908 面，全部复用同一圆润倒角手捏黏土基础单元、零新增批次）
  - `maps/suzhou/model.mjs`（彻底移除外圈包城蓝海，四向铺设齐平无缝 `1220×980` 江南平原、16 条主干道 + 14 条社区次干道 + 城外延展公路与郊区组团；城内以 `dryClay` 3D 零穿模铺排 1,288 栋建筑，其中普通城市建筑占 90.6%，并修正广济南路止于石湖北岸与运河出城直岸衔接）
  - `src/walk.mjs`（适配 `560×380` 大边界 `scale = 1.5`、`480,211` 寻路格及新版三湖/李公堤/桃花岛/行春桥/山塘桥掩码）
  - `tests/controls.test.mjs`、`tests/ground.test.mjs`、`tests/walk.test.mjs`、`tests/sample.test.mjs`、`index.html`

## 关键量化指标

| 指标 | 方案 B 要求 | r02 实测 | 状态 |
|---|---|---|---|
| 可步行核心城界 | `560×380` + 无边江南外环（零小岛海边） | `[-270,290]×[-185,195]` + `1220×980` 连续原野与外延路网郊区 | PASS |
| 城内建筑总量 | `>= 950` 栋 | **1,288** 栋（另含城外郊区环带，总计 ~1,400+ 栋） | PASS |
| 普通类型城市建筑 | `>= 800` 栋 | **1,167** 栋（占城内建筑 **90.6%**，较 r01 的 172 栋提升 **6.8 倍**） | PASS |
| 实落原型种类 | `>= 40` 种 | **50** 种（41/41 精雕建筑 + `green_mound` + 8/8 普通胖润黏土原型） | PASS |
| 实例批次 | `<= 100` | **17** 批次 | PASS |
| 总三角面 | `<= 1,600,000` | **1,530,546** 面 | PASS |
| 真实 3D `Box3` 穿模 / 主路占道 | `0` / `0` | **0** / **0**（1,288 栋两两全检） | PASS |
| 单元测试 | 全绿 | **49 / 49 PASS**（20 桥巷 `maxGap = 0`，全城 A* 畅通） | PASS |
| 根包与试构建 SHA-256 | 完全一致 | GLB `985465ef35f36197a4761d3d80d1eb63630a0b001b0ab3bc9fe9e021668a70ec` (`1,449,036 B`)<br>HTML `e27684ecda877821fe57ef77388ea15ee8a99d263694eef074c2fd10658c288a` (`837,809 B`) | PASS |

## 证据索引

- 单测日志：`qa/sdd/SZ-03/SZ-03-03/r02/test.log`
- 构建日志：`qa/sdd/SZ-03/SZ-03-03/r02/build.log`
- 卡片预算：`qa/sdd/SZ-03/SZ-03-03/r02/card-check.log`
- 统计明细：`qa/sdd/SZ-03/SZ-03-03/r02/stats.json`
- 离线交互预览（默认姑苏街景开场，8 视角切换与自由漫游）：`output/sdd/SZ-03/SZ-03-03/r02/city-preview.html`
- 8 张街道级与片区级实拍（均已逐张目视核验）：
  1. `qa/sdd/SZ-03/SZ-03-03/r02/01-gusu-street-guanqian-pingjiang.jpg`
  2. `qa/sdd/SZ-03/SZ-03-03/r02/02-gusu-park-shiquan-oldtown.jpg`
  3. `qa/sdd/SZ-03/SZ-03-03/r02/03-shilu-guangji-caixiang-walkups.jpg`
  4. `qa/sdd/SZ-03/SZ-03-03/r02/04-shishan-cbd-factories-techpark.jpg`
  5. `qa/sdd/SZ-03/SZ-03-03/r02/05-jinjilake-huxi-hudong-skyline.jpg`
  6. `qa/sdd/SZ-03/SZ-03-03/r02/06-sip-north-factories-biobay.jpg`
  7. `qa/sdd/SZ-03/SZ-03-03/r02/07-south-wuzhong-shihu-baodai.jpg`
  8. `qa/sdd/SZ-03/SZ-03-03/r02/08-wide-metropolis-no-island.jpg`

## 交接至 `SZ-03-04`

`560×380` 无岛大苏州千栋级胖润街区已合龙并刷新根 `index.html`。下一张卡 `SZ-03-04` 将升级 `src/camera.mjs` 适配 `560×380` 大地图自由平移与全景视野、将一键导航扩展为全城分区入口、重拍 5 张地标小图并跑通全项跨端离线回归。
