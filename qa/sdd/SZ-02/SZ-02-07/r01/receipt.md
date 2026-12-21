# SZ-02-07 回执 · r01

- 结论：PASS
- 角色：实施者（Antigravity）
- 依据：`docs/sdd/SZ-02/cards/SZ-02-07.md`（修复 `qa/sdd/SZ-02/SZ-02-06/r01/receipt.md` 检出的 5 项阻塞缺陷与 5 项观感瑕疵）

## 修复清单与核验结果

1. **园林水池禁踩 + 园林西墙开门洞**
   - `maps/suzhou/city.mjs` 新增 `city.water.garden = [-13, -40.4, 10.4, 5.4]`；`src/walk.mjs` `maskWater()` 将园林水池并入禁行掩码。
   - `maps/suzhou/model.mjs` 将园林西墙 `z=-36` 处改为 3.4u 净宽门洞（顶部过梁 `y=2.35`），铺设门槛石板，连接 `园林支路`。
   - 核验：池心及四向池面 5 个采样点全部 `allowed=false`；`map.clear([-25,-36], [-13,-36]) === true`；全部 3 出生地 × 5 地标预设路线 `presetBlocked = 0`。
2. **相门城墙完整恢复 + 东方之门背框贴合**
   - `maps/suzhou/buildings.mjs` 清除 `cityWall` 旧坐标系截断 `zz > 8.4`，改为相对中心 `zz > z + 4.8`；城南广场排除区延至 `z=36.2`，消除城墙南口孤房。
   - 修正 `gate()` 背面米色边框与窗带深度偏移（`1.49 → 1.41`、`1.495 → 1.425`），并将 `s.getPoints(20)` 改为等距采样 `s.getSpacedPoints(120).slice(0,-1)` 消除 Catmull-Rom 曲线在右直墙向外鼓出 `+0.30u` 的悬空裂隙。
   - 核验：实测 `x=18.2` 处城墙/女墙 `22` 段完整延伸 `z=[20.02, 32.68]`；`orient_trim` 水平包络收紧至 `[-3.084, 3.099]`（完全贴合本体 `[-3.131, 3.131]`）；实拍 `xiangmen-wall.jpg`、`gate-back-huxi.jpg` 及重拍 `src/landmarks/gate.jpg` 确认城墙完整、背框与侧框零缝隙。
3. **非对称真实 3D 包围盒零穿模**
   - `maps/suzhou/buildings.mjs` 导出 `prototypeBounds(kind, x, z, opts)`，按 4 方向精确计算雨篷/河埠头/阳台/入口雨罩的非对称世界 AABB `{x1, x2, z1, z2, w, d, dir}`。
   - `maps/suzhou/model.mjs` 将建筑互相排布、主路巷道净宽及园林/相门/东方之门地标排除全部改为非对称 AABB 相交判断；调整干将东路公交至外侧车道（`S.ganjiang ± 0.92`）。
   - 核验：8 类原型 × 4 朝向真实 Three.js `Box3` 超界误差 `0`；全城 `1,053` 栋建筑间真实 3D 重叠 `0`、地标穿模 `0`、侵占主路/巷道 `0`。
4. **人民路/临顿路跨干将河石桥 + 湖西南护城河连续岸线与观感修整**
   - `maps/suzhou/model.mjs` 在人民路（`-62, 42`）与临顿路（`-25, 42`）补建跨干将河石桥（`nsBridge`），`city.mjs` `riverZ('ganjiang', x)` 调相使双桥零偏移，`src/walk.mjs` 开放对应桥口；南护城河穿过湖西直抵金鸡湖西岸（`southEnd = lakeX(W.southMoat[0])`）并沿曲岸同步布石。
   - 顺带修整 5 项观感瑕疵：平江路垂柳移至河岸石驳 `pjX(z)+pjH+.12`（路心树干 `0`）、东护城河西岸启用枕水民居（`27` 栋）、湖西两片草坪改用 `pave` 接入 `roll_pave`（3D 鞋底贴地误差 `0`）、`src/walk.mjs` 导出 `snap()` 且 `src/main.mjs` 渲染旧档落水坐标时自动视觉吸附至可行路面（不改存档原值）。

## 关键指标与构建指纹

- 全城建筑：`1,053` 栋（姑苏 `799`、湖西 `130`、西高新 `41`、南吴中 `83`；观前北 `65`、观前南 `115`、旧学前 `137`、北两巷间 `53`、南两巷间 `55`）
- 渲染预算：`50` 批次（`<= 100`）、`619,088` 三角面（`<= 1,000,000`）、姑苏最高 `7.16u`（`<= 7.8u`）
- 单测与卡片：`npm test` `46/46` 全过；`node tools/card.mjs --check` 全部达标（`SZ-02-07` `10355/12000`）
- 试产与根构建一致性：`suzhou.glb` `c9afab6e1b655a84160e2655a9eb9b3d0864a99d0a1cc3e71430e955de49048f`（1,503,528 字节），`index.html`（更新小图前）`1d46617e549da046e40731850fae3cdca494d8efeedae6fd5e5dbea9a61217bd`（789,383 字节），两处产物 SHA-256 完全一致。

## 归档证据

- [test.log](test.log)（46/46 单测日志）
- [card-check.log](card-check.log)（卡片与预算校验）
- [build.log](build.log)（试产与根构建对照）
- [audit.json](audit.json)（真实 3D 包围盒、穿模、城墙、桥梁、水池、贴地机审）
- 实拍对照：[xiangmen-wall.jpg](xiangmen-wall.jpg)、[garden-gate-pond.jpg](garden-gate-pond.jpg)、[pingjiang-clean.jpg](pingjiang-clean.jpg)、[gate-back-huxi.jpg](gate-back-huxi.jpg)、[south-bridges-moat.jpg](south-bridges-moat.jpg)、[legacy-snap.jpg](legacy-snap.jpg)
