# SZ-02-02 · r01 · PASS · 分区压缩规划与千栋级寻路贴地阴影底座

**大苏州四片区非均匀压缩规划与千栋级（`200×140` 单位）贴地、寻路、阴影跟随底座已完成并通过 41 项单测与独立试建回归。** 本卡未改动地图建筑坐标、玩法常数与根入口 `index.html`，无玩家可见画面变化，无需试玩。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-02 r01 · Antigravity 实施自测 | 接续 SZ-02-01（根入口 `71cbc75b` 未改动）。新增 `design/suzhou-scale.md`；升级 `src/ground.mjs`、`src/walk.mjs`、`clay/kit.mjs`、`src/main.mjs`；扩充 `tests/ground.test.mjs`、`tests/walk.test.mjs` | [规划核对与文件 SHA-256](plan-audit.txt) · 独立试建 GLB `5df7fdd7`（与基线一致）、HTML `9f4171d8`（[试建与浏览器核对](build-browser.log)） |

## 验收结果

| 验收编号 | 输入与命令或操作 | 预期 | 实测与退出码 | 相对证据链接 |
|---|---|---|---|---|
| B1 | 核查 `design/suzhou-scale.md` 全部规划条款与地理依据 | 含姑苏低压缩（主街坊 60–120+、两巷 45–80 栋）、园区/高新中压缩、吴中高压缩、24m 限高（`y ≤ 7.8 u`）、全城 1,000–1,600 栋配额、西/南扩展口及步速/精力重标定公式 | 9/9 条款自动核对通过；基准配额 1,320 栋（姑苏 1,045 + 湖西 195 + 西南过渡 80），活跃边界 `[-90,110]×[-70,70]`。退出 0 | [规划核对](plan-audit.txt) |
| B2 | `npm test`（`tests/ground.test.mjs` 新增 `SZ-02.B2` + 原 3 项 `B2`） | `pavement(town, cell=4)` 二维空间桶索引对现地图及 1,683 块铺装大图与线性扫描逐点精确一致，且避免线性全扫 | 现地图及大图逐点零误差；1,683 块铺装均检 `4.47` 块/次（减少 99.7%），建索引 `6.38 ms`，500 次查询 `4.19 ms`，拒绝 `cell ≤ 0`。退出 0 | [单测日志](test.log) |
| B3 | `npm test`（`tests/walk.test.mjs` 新增 `SZ-02.B3` + 原 4 项 `G1–G4`） | `walkingMap(town, bounds?)` 支持 `200×140` 大边界与 A* 寻路，千栋级耗时可控、绕障与过桥准确，拒绝越界与孤立天井穿墙 | 1,050 栋 `200×140`（`801×561 = 449,361` 格）初始化 `9.12 ms`；跨城双河过桥 `13.25 ms`（仅扩展 `18,650` 格，占 4.15%）；街坊绕障 `3.57 ms`；封闭天井 `0.42 ms`；四向越界与非法边界反例均通过。退出 0 | [单测日志](test.log) |
| B4 | `npm test`（`SZ-02.B4`）+ 独立试建 `tools/browser.mjs` / `tools/walk.mjs` + `node tools/card.mjs --check` | 平行光阴影视锥跟随镜头观察中心，保持光照方向、近景清晰与大地图覆盖；原 38 项单测与队列预算全绿 | 41/41 单测全绿；`followShadow` 近景收紧至 `half ≤ 36`、死区免重绘、`200×140` 全景扩至 `half=135, far=306` 且方向误差 `< 1e-6`；独立试建 3 端浏览器与散步零报错，近景/全景截图阴影清晰；6 卡队列预算全过。退出 0 | [单测日志](test.log) · [队列校验](card-check.log) · [试建与浏览器核对](build-browser.log) |

## 接口与下游交接

- **规划文档**：[design/suzhou-scale.md](../../../../../design/suzhou-scale.md)
  - 活跃边界：`{ left: -90, right: 110, top: -70, bottom: 70 }`（`200×140 u`）；姑苏压缩比 `15–25 m/u`、园区湖西 `50–75 m/u`、高新 `55–85 m/u`、吴中 `110–180 m/u`；姑苏 24m 限高红线 `y ≤ 7.8 u`；全城目标 `1,320` 栋（区间 `1,000–1,600`，总面数 `≤ 100 万`，批次 `≤ 100`）；西口 `x = -70`（`z = 32 / 0`）、南口 `z = 48`（`x = -58 / 28`）；重标定公式 $U_e \approx 5.8\ \text{u/点}$、$v(d) \in [4.6, 7.5]\ \text{u/s}$（留待 `SZ-02-04` 启用）。
- **底座接口**：
  - `src/ground.mjs`: `pavement(town, cell = 4)`，返回兼容贴地函数 `(x, z) => y`，附带只读 `ground.stats`（`tiles, buckets, wide, cell, queries, checks`）。
  - `src/walk.mjs`: `walkingMap(town, bounds?)`，`bounds` 可选 `{ left, right, top, bottom, scale, city }`（大面积 `> 4000 u²` 默认 `scale = 4`，默认兼容旧地图 `[-30,25]×[-20,20], scale=8`），内置 4 连通块预标号 + 二叉堆 A* + 倍增二分拉直，返回 `{ path, allowed, clear, bounds, stats }`。
  - `clay/kit.mjs`: `light(scene, renderer)` 已将 `sun.target` 加入场景并记录光源基准偏移；新增 `followShadow(sun, center, view = 42, renderer, force = false)`，已在 `src/main.mjs` 的 `frame()` 中接入。
- **已知限制与未决项**：
  - 本卡为开发自测，未更新根入口 `index.html`，尚未经独立复测（留待 `SZ-02-06`）。
  - 额外查阅范围：为核对当前比例、构建机制与地理依据，额外只读了 `design/references.md`、`maps/suzhou/city.mjs`、`maps/suzhou/model.mjs`、`maps/suzhou/buildings.mjs`、`maps/suzhou/verify.mjs`、`src/walker.mjs`、`src/travel.mjs`、`src/life.mjs`、`src/camera.mjs`、`tools/build.mjs`、`tools/browser.mjs`、`tools/walk.mjs`、`tools/card.mjs` 及 `docs/SZ-00.md`，未读取其他待做任务卡。

## 复现命令

```powershell
npm test
node tools/card.mjs --check
node tools/build.mjs output/sdd/SZ-02/SZ-02-02/r01/build
node tools/browser.mjs output/sdd/SZ-02/SZ-02-02/r01/browser output/sdd/SZ-02/SZ-02-02/r01/build/index.html
node tools/walk.mjs output/sdd/SZ-02/SZ-02-02/r01/walk output/sdd/SZ-02/SZ-02-02/r01/build/index.html
```
