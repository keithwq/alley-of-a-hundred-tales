# SZ-03-01 · r01 · PASS · 胖润手捏黏土原型库与多要素核心样片定调

**彻底告别硬边拟真方盒，按 `C02`/`C10` 建成六大类 44 种胖润手捏黏土建筑、地标与满城绿植原型库（`maps/suzhou/clay-city.mjs`），全员采用圆角厚墙、密实压弯粗瓦垄与暖光窗花坛；340 栋混合满城 + 140 棵多球胖树压测仅 14 批次、86.8 万面；已产出离线可交互 3D 样片 `showcase.html` 与 5 张多角度高清晰实拍，待用户审定画风后再推进 `SZ-03-02`。**

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-03-01 r01 · Antigravity 实施自测 | 已归档 SZ-02（`docs/sdd/SZ-02-archive.md`），落盘 `design/suzhou-blueprint.md`，更新 `docs/SPEC.md` `C10`，建 `SZ-03` 规格与 5 张卡。新增 `maps/suzhou/clay-city.mjs`、`tests/clay-city.test.mjs`、`tools/clay-showcase.mjs`；未动 `index.html` 与现有地图 | 离线交互定调样片：[showcase.html](../../../../../output/sdd/SZ-03/SZ-03-01/r01/showcase.html)（1.04 MB，含 Three.js、黏土微粒着色、右键转盘与 5 组一键分区镜头）；`showcase.glb`（311 KB，40 批次、180,298 面） |

## 验收结果

| 验收编号 | 输入与命令 | 预期 | 实测与退出码 | 相对证据 |
|---|---|---|---|---|
| A1 | `npm test`（`SZ-03.A1`） | 六大类 44 种胖润手捏黏土原型（交通公设 8、公园绿植 7、历史奇观 8、姑苏商街 7、现代湖滨 6、民居/老新村/现代楼/工厂/产业园 8）全部完整实作并含变体 | 44 种目录与消防/书店/摩天轮/微斜塔/垂柳变体全部通过，共用 14 个柔和圆角/曲面黏土单元几何。退出 0 | [test.log](test.log) |
| A2 | `npm test`（`SZ-03.A2`） | 全部 41 类建筑与地标支持 `0/90/180/270°` 四向旋转，返回非对称真实 3D 包围盒 `{x1,x2,z1,z2,w,d,h,dir}` 且与 Three.js `Box3` 误差 `<= 0.03u`；非法朝向抛错 | 41 × 4 = 164 组真实 Three.js `Box3` 校验全部误差 `<= 0.03u`（实测近零漂移），`45°`/`135°` 正确抛出 `RangeError`。退出 0 | [test.log](test.log) |
| A3 | `npm test`（`SZ-03.A3`）+ `node tools/clay-showcase.mjs` + `node tools/card.mjs --check` | 340 栋全六类混合 + 140 棵胖树压测 `<= 95` 批次、`<= 95 万` 面并可导出重读 GLB；生成离线样片与 5 张实拍原图；全队列校验通过 | 压测实测 `14` 批次、`15,199` 实例、`868,046` 面（`<= 95 万`），GLB 导出重读批次数一致，超限反例正常拦截；全 49 项单测与 5 卡预算全绿；人工逐张审图确认无瓦垄漏缝、无背墙空洞与无水陆越位。退出 0 | [总览](01-overview.jpg) · [乐桥大公园观前仓街](02-gusu-street-park.jpg) · [公设医院校园火车站](03-civic-heritage.jpg) · [民居老新村工厂BioBAY](04-living-factory-biobay.jpg) · [胖圆湖西东方之门湖东](05-huxi-lake-modern.jpg) · [stats.json](stats.json) · [card-check.log](card-check.log) |

## 下一步与未决边界

- 本卡仅做原型库与核心样片定调，尚未替换根入口 `index.html` 与全城地图；最终画风是否“彻底告别拟真、符合手捏黏土预期”由用户亲自审图与试玩 `showcase.html` 拍板。
- 用户确认画风后，下一卡 `SZ-03-02` 将基于 `maps/suzhou/clay-city.mjs` 与 `design/suzhou-blueprint.md` 铺开 `360×240` 大苏州 7 组曲岸水系与 60 处全域锚点。
