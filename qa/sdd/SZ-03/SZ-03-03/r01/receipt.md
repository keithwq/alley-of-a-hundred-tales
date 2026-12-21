# SZ-03-03 · r01 回执（按 16 条主街与 60 锚点铺排大苏州全城合龙）

- **卡号与轮次**：`SZ-03-03` / `Antigravity r01`
- **结论**：**PASS**
- **变更文件**：
  - `maps/suzhou/clay-city.mjs`（新增 `flowerBed` 五瓣花坛、`streetBench` 木长椅、`streetLamp` 暖光街灯并复用于既有圆润黏土批次；补全 `striped_shop` 背窗与轻量化窗格/树冠面数）
  - `maps/suzhou/model.mjs`（以 60 处锚点+11 奇观+3 出生宅院为骨，引入 `dryClay` 真实 3D `Box3` 干跑防穿模/防占道/防落水铺排器，沿 16 条主街与全功能片区落位 308 栋胖润手捏黏土建筑，覆盖全部 41 种建筑原型与 `green_mound`，叠加无缝生态草坪、古城青石板、平江/护城河/运河/三湖垂柳、多球胖树、五瓣花坛、长椅、暖灯与乌篷船；修正人民路止于苏州站广场、星湖街止于园区站广场、现代大道起于娄门桥东不穿拙政园、石湖内不留运河驳岸石）
  - `tests/controls.test.mjs`（新增 `SZ-03.C` 全城 260–380 建筑总量、>=36 原型种类、核心六大类原型全覆盖、两两真实 3D `Box3` 零穿模、8 条主干道中线零占道校验）
  - `index.html`（根离线包同步刷新）

## 关键量化指标

| 指标 | 要求 | 实测 | 状态 |
|---|---|---|---|
| 全城胖润手捏黏土建筑总量 | `260–380` 栋 | **308** 栋（60 锚点 + 11 奇观 + 3 宅院 + 234 沿街/片区建筑） | PASS |
| 实际落位原型种类 | `>= 36` 种 | **42** 种（41/41 全部建筑原型 + `green_mound`，零缺项） | PASS |
| 实例批次 | `<= 100` | **17** 批次 | PASS |
| 总三角面 | `<= 1,000,000` | **919,852** 面 | PASS |
| 真实非对称 3D `Box3` 穿模 | `0` | **0**（308 栋两两全检） | PASS |
| 8 条主干道中线占道 | `0` | **0** | PASS |
| 全部单元测试 | 全绿 | **49 / 49 PASS**（含 20 桥巷 `maxGap = 0` 与全城 A*） | PASS |
| 根包与试构建 SHA-256 一致 | 一致 | GLB `9974f270bc67531bca574eff9ae8e27b8dde299acb644627d49178da169cf304` (`1,034,584 B`)<br>HTML `73243e5a8c83db3dacea3d9b3c779fd2903b51eab86114e5bec6c29946615bf1` (`833,699 B`) | PASS |

## 证据索引

- 单测日志：`qa/sdd/SZ-03/SZ-03-03/r01/test.log`
- 根构建日志：`qa/sdd/SZ-03/SZ-03-03/r01/build.log`
- 卡片校验：`qa/sdd/SZ-03/SZ-03-03/r01/card-check.log`
- 统计明细：`qa/sdd/SZ-03/SZ-03-03/r01/stats.json`
- 离线交互全城预览：`output/sdd/SZ-03/SZ-03-03/r01/city-preview.html`
- 7 张多片区实拍（均已逐张目视核验并修正首拍发现的平江铺装盖水、李公堤矶台未落楼、石湖内驳岸石、草坪白缝、摩天轮侧转与现代大道穿园问题）：
  1. `qa/sdd/SZ-03/SZ-03-03/r01/01-full-360x240-city.jpg`（360×240 全域全景）
  2. `qa/sdd/SZ-03/SZ-03-03/r01/02-gusu-guanqian-pingjiang-cangjie.jpg`（观前·平江垂柳·仁恒仓街·相门·大公园·十全街）
  3. `qa/sdd/SZ-03/SZ-03-03/r01/03-shilu-guangji-caixiang-tigerhill.jpg`（石路天虹·万象天地·广济南路·彩香老新村·山塘）
  4. `qa/sdd/SZ-03/SZ-03-03/r01/04-shishan-factories-techpark.jpg`（高新狮山·淮海街·体育中心·软件园与洁净厂房）
  5. `qa/sdd/SZ-03/SZ-03-03/r01/05-jinjilake-huxi-hudong.jpg`（金鸡湖西胖圆CBD·东方之门·桃花岛·李公堤茶楼·湖东摩天轮圆融诚品）
  6. `qa/sdd/SZ-03/SZ-03-03/r01/06-sip-factories-biobay-dushu.jpg`（园区北现代工厂与物流·园区站·BioBAY·白鹭园·独墅湖水上教堂）
  7. `qa/sdd/SZ-03/SZ-03-03/r01/07-south-wuzhong-shihu-baodai.jpg`（城南吴中社区·宝带桥·石湖行春桥·上方山）

## 交接至 `SZ-03-04`

全城 308 栋多品种胖润手捏黏土建筑与满城绿植已合龙并刷新根 `index.html`。下一张卡 `SZ-03-04` 只需升级 `src/camera.mjs` 大地图平移/全景边界、扩展一键导航为全城分区入口、重拍 5 张地标小图并完成全项跨端离线回归。
