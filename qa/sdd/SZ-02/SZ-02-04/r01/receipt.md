# SZ-02-04 · r01 · PASS · 千栋级姑苏高密街坊与湖西现代区重构

**按 `design/suzhou-scale.md` 完成 200×140 大苏州坐标系重构与 1,084 栋当代苏州街景落地（47 批次、626,296 面，单文件 `index.html` 821 KB）。** 姑苏主街坊 75–139 栋、两巷间 52–55 栋、湖西现代区 139 栋，姑苏最高 7.16 u（严守 24m 限高），平江河/护城河/金鸡湖西岸均具自然曲岸与河埠头，视野跨度与步速/精力同步标定，44 项单测与离线构建全过。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-04 r01 · Antigravity 实施自测 | 接续 SZ-02-03。重构 `maps/suzhou/city.mjs`（v2 `200×140` 坐标系与 `riverX/riverZ` 有机水岸）、`maps/suzhou/model.mjs`；更新 `src/camera.mjs`、`src/walk.mjs`、`src/life.mjs`、`src/main.mjs`、根入口 `index.html` 及单测（含 `camera/ground/journey/follow/travel` 同步改读 `city` 坐标） | [全城分区统计](city-stats.json) · [构建日志](build.log) · GLB `7154c3eb`（1,516,944 B）、HTML `9d611d50`（821,775 B） |

## 试玩

[打开本地试玩入口](../../../../../index.html)（离线单文件，无需服务器）。按 `0` 看全城千栋全景，按 `1–5` 直达观前、园林水榭、积庆桥、相门与东方之门；左键点击任意街巷自由漫步，右键/Shift+左键按转盘方向转动镜头。

## 验收结果

| 验收编号 | 输入与命令或操作 | 预期 | 实测与退出码 | 相对证据链接 |
|---|---|---|---|---|
| D1 | `npm test`（`tests/controls.test.mjs` `SZ-02.D`）+ `city-stats.json` | 姑苏主街坊 60–120+、两巷间 45–80 栋、姑苏 ≤24m（7.8u）、湖西 80–150 栋、全城 1,000–1,600 栋，西/南外缘留高新与吴中扩展口 | 全城 **1,084 栋**（姑苏 830 / 湖西 139 / 西高新过渡 46 / 南吴中过渡 69）；主街坊 `guanqian_north=75`、`guanqian_south=119`、`old_north=139`；两巷间 `lane_north=52`、`lane_south=55`；姑苏最高 `7.16 u ≤ 7.8 u`。退出 0 | [统计数据](city-stats.json) · [全景实拍](wide.jpg) · [观前实拍](gusu-guanqian.jpg) |
| D2 | `maps/suzhou/verify.mjs` + 多片区实拍 | 打破规整网格与直岸线，平江河/护城河/金鸡湖西岸自然起伏并带枕水河埠头，保留真实方位与众安/积庆/寿安/相门四桥 | `riverX/riverZ` 共用曲岸，四座主桥及西南四座扩展桥位零偏移衔接；`verify(city)` 及三出生地全通过。退出 0 | [平江曲岸实拍](pingjiang-lanes.jpg) · [园林水榭](garden.jpg) · [相门城墙](xiangmen-wall.jpg) · [湖西东方之门](huxi-gate.jpg) |
| D3 | `npm test` + `node tools/build.mjs output/sdd/SZ-02/SZ-02-04/r01/build` + `npm run build` | 零穿模、主路/巷道/备弄/桥面净宽合规，总面数 ≤ 100 万、批次 ≤ 100，试建与根构建一致 | 零建筑穿模、主路巷道净宽通过；全城 **47 批次、626,296 面**；双次构建 GLB `7154c3eb` / HTML `9d611d50` 完全一致。退出 0 | [单测日志](test.log) · [构建日志](build.log) |
| D4 | `npm test`（`tests/walk.test.mjs`、`tests/sample.test.mjs`、`tests/ground.test.mjs`）+ `node tools/card.mjs --check` | 标定全景与局部视野、步速 `4.6–7.5 u/s` 与精力 `6 u/点`，三住址至六行动点全连通，反例拒穿水/穿楼，三日规则不变 | 44/44 单测全绿（三住址至六行动点全连通、观前至湖西实走平江桥+相门桥、反例拒绝穿水/穿楼/越界），6 卡队列预算全过。退出 0 | [单测日志](test.log) · [队列校验](card-check.log) |

## 下游交接与局限（供 `SZ-02-05`）

- **新坐标系**：`city.bounds = { left: -90, right: 110, top: -70, bottom: 70 }`；主干道 `renmin=-62, lindun=-25, pingjiang=2.5, donghuan=36, guanqian=0, ganjiang=38`；三巷 `z=-23, 0, 23`；水系 `pingjiang=[-1,3.2], moat=[23,4.6], ganjiang=[42,2.4], lakeWest=96, westCanal=[-74,4.2], southMoat=[54,4.0]`；导出曲岸函数 `riverX(name,z,c)`、`riverZ(name,x,c)`。
- **范围说明**：因新坐标启用，同步将 `tests/camera.test.mjs`、`tests/ground.test.mjs`、`tests/journey.test.mjs`、`tests/follow.test.mjs`、`tests/travel.test.mjs` 中的旧字面坐标改为读取 `city` 动态坐标，全部原断言与反例完整保留。
- **局限（留待 `SZ-02-05` 处理）**：一键导航地标缩略图 `src/landmarks/*.jpg` 仍为旧版场景截图；旧版 V1 散步存档坐标尚未建立自动兼容迁移；`tools/view-regression.mjs` / `tools/desktop.mjs` / `tools/orbit.mjs` / `tools/browser.mjs` / `tools/travel.mjs` / `tools/follow.mjs` / `tools/walk.mjs` 尚未按新坐标系做全量跨端回归。
