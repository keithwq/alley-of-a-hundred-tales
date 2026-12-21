# SZ-02-03 · r01 · PASS · 模块化轻量化当代苏州黏土建筑原型库

**姑苏 5 类与湖西 3 类当代苏州黏土建筑原型库已完成，单栋普通民居 332–564 面（较旧版 10,436 面降 18.5–31.4 倍），1,200 栋混合压测仅 12 批次、598,752 面。** 本卡未改动地图布局、坐标与根入口 `index.html`，多角度原型实拍已存档。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-03 r01 · Antigravity 实施自测 | 接续 SZ-02-02。修改 `maps/suzhou/buildings.mjs`（保留全部旧导出并新增 12 个共享模块几何与 8 类原型）；新增 `tests/buildings.test.mjs`、`tools/buildings-preview.mjs` | [原型面数与压测统计](stats.json) · [姑苏5类正面](gusu-front.jpg) · [背侧与四向旋转](gusu-back-rotations.jpg) · [湖西3类](huxi-towers.jpg) |

## 验收结果

| 验收编号 | 输入与命令或操作 | 预期 | 实测与退出码 | 相对证据链接 |
|---|---|---|---|---|
| C1 | `node --test tests/buildings.test.mjs`（`SZ-02.C1`） | 姑苏 5 类（`courtyard`/`shophouse`/`waterside`/`walkup`/`commercial`）严守 24m 限高（`y ≤ 7.8 u`），支持 `0/90/180/270°` 刚体四向朝向不穿模，驳岸下探水面 | 5 类全部 `max.y ≤ 7.34 u ≤ 7.8 u`，四向包围盒刚体置换误差 `< 1e-4`、面数零变化，非法角度抛 `RangeError`。退出 0 | [单测日志](test.log) · [姑苏正面](gusu-front.jpg) · [背侧与四向](gusu-back-rotations.jpg) |
| C2 | `node --test tests/buildings.test.mjs`（`SZ-02.C2`）+ `node tools/buildings-preview.mjs` | 湖西 3 类（`complex` 裙房+多塔、`office` 折面/退台/弧角、`highrise` 现代高层住宅）轮廓与材质清晰区分 | 三类几何组成与轮廓均明显区分，高层均超 24m 呈现现代天际线。退出 0 | [单测日志](test.log) · [湖西实拍](huxi-towers.jpg) |
| C3 | `node --test tests/buildings.test.mjs`（`SZ-02.C3`） | 单栋普通民居 ≤ 700 面（降 ≥ 14 倍），1,200 栋混合总批次 ≤ 90、总面数 ≤ 85 万，通过 GLB 重载，反例检出超限 | 单栋 332–564 面（6 层坡顶 656 面），降 15.9–31.4 倍；1,200 栋实测 **12 批次、598,752 面**；GLB 导出重载一致；3 项超限反例均拒绝。退出 0 | [压测数据](stats.json) · [单测日志](test.log) |
| C4 | `npm test` + `node tools/card.mjs --check` | 既有 41 项单测与新增 3 项全绿，队列预算全部通过 | 44/44 单测全绿，6 卡队列校验通过。退出 0 | [单测日志](test.log) · [队列校验](card-check.log) |

## 下游接口（供 `SZ-02-04`）

`architecture(kit)` 在保留 `house/gate/tower/cityWall/roof/lantern` 基础上新增 8 个签名统一为 `fn(x, z, opts?)` 的原型函数，均返回 `{ kind, x, z, w, d, h, dir }`（世界坐标外包宽高与总高），模块另导出 `PROTOTYPES` 与 `GUSU_HEIGHT_LIMIT = 7.8`：

- 姑苏 5 类：`courtyard(x,z,{w=2.6,d=3.6,h=2.4,dir,gable:'guanyin'|'hard',paint,roofColor})`（564 面）、`shophouse(x,z,{w=2.5,d=3.2,h=2.7,dir,accent,sign})`（564 面）、`waterside(x,z,{w=2.6,d=3.0,h=2.4,dir,pier})`（508 面）、`walkup(x,z,{w=4.6,d=2.6,floors:3..6,dir,roof:'flat'|'pitch'})`（496–656 面）、`commercial(x,z,{w=4.4,d=3.2,floors:2..4,dir,accent})`（332 面）。
- 湖西 3 类：`complex(x,z,{w=6.8,d=5.4,h=11.5,towers:2..3,dir,tint})`（812 面）、`office(x,z,{w=3.4,d=3.4,h=11,variant:'chamfer'|'stepped'|'curved',dir,tint})`（256–496 面）、`highrise(x,z,{w=4.2,d=2.8,floors:7..14,dir,paint,accent})`（224 面）。

## 复现命令

```powershell
node --test tests/buildings.test.mjs
node tools/buildings-preview.mjs
npm test
node tools/card.mjs --check
```
