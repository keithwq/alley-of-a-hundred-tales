# 平江路北段三店独立 3D 黏土室内与玩法闭环 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 在平江路北段 1:1 实景街区向下扩展 3 家可推门进入的独立 3D 圆润手捏黏土室内店铺（生煎包铺打工、绿豆汤糖水铺消费、苏扇非遗手作铺特殊剧情→画扇小游戏），并与主线三日人生存档双向打通。

**Architecture:** 在纯 JS 规则模块 `src/shop-rules.mjs` 中集中定义三店价目、奖惩与边界校验，供 `src/life.mjs`（`index.html`）与 `src/pingjiang-roam.mjs`（`pingjiang-north.js`）共享；3 套 3D 圆润黏土室内及两套互动小游戏全部打包进按需离线脚本 `pingjiang-north.js`，复用同一 `THREE.WebGLRenderer` 在街区 Scene 与室内 Scene 间无缝切换；`src/life.mjs` 通过可选字段 `shops` 与精确的散步/进店交错回放实现 `version: 1` 存档 100% 向后兼容。

**Tech Stack:** Node.js ESM (`node:test`), Three.js (`mergeVertices`, `CanvasTexture`, `PCFSoftShadowMap`), Canvas 2D, esbuild (`tools/build.mjs`), Playwright (离线 `file://` 跨端验证与截图).

**Spec:** [docs/superpowers/specs/2026-12-16-pingjiang-shop-interiors-design.md](../specs/2026-12-16-pingjiang-shop-interiors-design.md)

## Global Constraints

- **工作区保护**：完整保留既有 `SZ-01`/`SZ-02`/`SZ-03` 未提交改动、`.qoder-credits/` 与所有归档原型目录；**严禁**执行 `git checkout` / `git reset` / 覆盖历史回执；不修改 `maps/suzhou/`、`src/walker.mjs`、`docs/sdd/tasks.md`；未经用户要求不自动 `git commit`。
- **离线零外网**：主入口 `index.html` 与按需包 `pingjiang-north.js` 必须 `file://` 直接打开即可离线运行，零外部网络请求、零外部字体/图片链接。
- **体积与确定性**：3 套 3D 室内与小游戏代码全部打包进 `pingjiang-north.js`；根 `index.html` 相对当前基线（`3,584,477 B`）增幅 `<= 60 KB`；两次独立运行 `node tools/build.mjs` 后 `suzhou.glb`、`index.html`、`pingjiang-north.js` 的 SHA-256 必须逐字节一致。
- **圆润黏土画风**：室内所有程序化几何体必须先 strip `uv/normal` → `mergeVertices(geo, 1e-4)` 焊接顶点 → 再 `computeVertexNormals()`，杜绝硬折面与虚线阴影噪点（主光 `bias: -0.00045, normalBias: 0.025`），单间室内 `< 35,000` 三角面。
- **存档与旧回归零退化**：未发生店内行动时 `encode(s)` 与旧版逐字节完全一致；既有 52 项 `npm test`、`npm run check`、`npm run pack`、`node tools/pingjiang-dual-verify.mjs` 必须全部通过。
- **Shell 环境**：Windows PowerShell 5.1（勿用 `&&` / `||`，用 `;` 与 `$LASTEXITCODE`）。

## Review Focus

以下 5 类最易坑害玩家的真实边界场景必须在对应任务的测试中钉死：
1. **散步与糖水回血交错重载零漂移**：开局散步消耗精力 → 进平江喝糖水回满 `100` 截断 → 退回大地图继续长距离散步 → 刷新重载，精力数值精确相等且不抛 `散步记录不符`/`店内记录不符`（Task 2 测试钉死）。
2. **三日高频喝糖水不触发存档上限误杀**：同一存档三日内累计超过 `48` 次合法店内行动（且 `<= 126`），`encode()` → `restore()` 完整通过；`127` 条或非法篡改必须拒绝（Task 2 测试钉死）。
3. **手记与主界面展示店内记录不崩溃**：完成店内打工/消费/画扇后打开大苏州「手记」弹窗与底部 `note`，不会因店内日志无对应 `sites[id]` 而抛出 `TypeError`，且正确显示店名与纪念品「平江绘扇」（Task 2 + Task 7 测试钉死）。
4. **宵禁 / 结局封存 / 缺钱 / 缺精力时店内零卡死**：22:00 后、三日结局已封存或钱/精力不足时仍可自由进出 3 家店铺、参观室内与自由练习画扇，正式结算给出明确中文原因且不扣费，按 `Esc` 逐层退出（关弹窗 → 出店铺 → 回全城）（Task 1 + Task 6 + Task 7 测试钉死）。
5. **自定义画扇在只读 `locked` / 存储禁写 / 重开新档时的容错**：`localStorage` 抛异常或处于 `locked` 只读模式时画扇仍可正常完成并贴到 3D 展架不报错；点「再回到十八岁」重开新档时清空伴生画扇键 `18city/suzhou/sample/1/fan`；有 `suzhou_fan` 纪念品但伴生键缺失时自动回退渲染默认姑苏折扇（Task 2 + Task 5 + Task 7 测试钉死）。

---

### Task 1: 店内规则与数值目录（`src/shop-rules.mjs`）

**Files:**
- Create: `src/shop-rules.mjs`
- Test: `tests/shop-rules.test.mjs`

**Interfaces:**
- Consumes: 无外部依赖（纯 ES 模块，零 Three.js/DOM 依赖）
- Produces:
  - `FAN_ART_KEY = '18city/suzhou/sample/1/fan'`
  - `MAX_SHOP_ACTIONS = 126`
  - `SHOPS`: `{ panfried, sweetsoup, suzhoufan }` 元数据（含 `id`, `name`, `shortName`, `role`, `actorId`, `badge`, `doorHint`, `workTiers` / `menu` / `fanTiers`）
  - `SHOP_LIST`: `[SHOPS.panfried, SHOPS.sweetsoup, SHOPS.suzhoufan]`
  - `validateShopAction(action)` -> 校验 `{ shop, kind, option }` 是否合法，非法返回错误原因字符串，合法返回 `''`
  - `previewShopAction(state, action)` -> `{ ok, why, practice, shop, kind, option, label, mins, cash, energy, effectiveEnergy, art, friends, keepsake, story, remainingToday }`
  - `countShopToday(state, shop, kind)` -> 当日该店该类正式结算次数

- [ ] **Step 1: Write failing unit tests in `tests/shop-rules.test.mjs`**

覆盖断言：
- `panfried` (`work`, `good`/`great`/`perfect`) 报酬 `+18/+26/+34`、耗时 `60`、精力 `-18`、每日第 1/2 班 `ok: true`，第 3 班 `ok: false`（`why` 含「两班」或「明天」）；
- `sweetsoup` (`buy`, `mung_bean`/`osmanthus_porridge`/`ceramic_yogurt`/`gorgon_soup`) 价格 `-8/-10/-12/-18`、耗时 `20/25/20/30`、恢复 `+22/+28/+32/+45`；精力为 `95` 时 `effectiveEnergy === 5`；精力为 `100` 时仍 `ok: true` 且 `effectiveEnergy === 0`；钱不足时 `ok: false`（`why` 含「生煎」）；
- `suzhoufan` (`minigame`, `good`/`great`/`perfect`) 润笔费 `+8/+14/+20`、耗时 `45`、精力 `-12`、每日首次 `art: 1`、全档首次 `friends: 1` 与 `keepsake: 'suzhou_fan'`；当日已完成 1 次后再预览返回 `ok: false, practice: true`；
- 边界拦截：`state.ending` 存在、`at + mins > 1320`（宵禁）、`energy + delta < 0`（缺精力）、未知 `shop`/`kind`/`option` 均拦截并返回清晰中文 `why`。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/shop-rules.test.mjs`
Expected: FAIL (`Cannot find module '../src/shop-rules.mjs'`)

- [ ] **Step 3: Implement `src/shop-rules.mjs`**

按规格第 4.1–4.2 节精确定义 `SHOPS` 常量、报酬/价目/故事文案与 `validateShopAction` / `previewShopAction` / `countShopToday` 纯函数（零 DOM/Three.js 依赖）。

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/shop-rules.test.mjs`
Expected: ALL PASS

---

### Task 2: 主线三日人生双向结算、`version: 1` 零回归存档与 `main.mjs` 桥接

**Files:**
- Modify: `src/life.mjs:1-92`
- Modify: `src/main.mjs:40-60, 188-326, 460-470, 624-636`
- Test: `tests/shop-life.test.mjs`

**Interfaces:**
- Consumes: `src/shop-rules.mjs` (`previewShopAction`, `validateShopAction`, `MAX_SHOP_ACTIONS`, `SHOPS`, `FAN_ART_KEY`)
- Produces (`src/life.mjs`):
  - `previewShop(s, action)` -> 透传 `previewShopAction(s, action)`（含当前 `rev`）
  - `commitShop(s, action)` -> 不可变更新 `s`：`rev+1`、`at`、`cash`、`energy`（截断 `[0, 100]`）、`art`、`friends`、`keepsakes`、`shopCountsToday`、`shopActions`（若 `s.walk` 存在则把 `{ x, z, spent }` 附入该条记录的 `walk` 字段，清除 `s.walk` 并设 `spot: { x, z }`）、`log` 追加 `{ day, id: action.shop, shop: action.shop, placeName: SHOPS[action.shop].name, at, story }`；不合法时返回原 `s`
  - `encode(s)` -> `s.shopActions.length === 0` 时**不输出 `shops` 键**（旧档逐字节一致）；有店内记录时输出 `shops: s.shopActions`；`choices` 仅含 `s.log.filter(x => !x.shop).map(x => x.id)`
  - `restore(text)` -> 兼容无 `shops` 旧档；有 `shops` 时校验长度 `<= 126`、`step` 单调不减且在 `[0, choices.length]`，每步先回放该步全部 `shops`（每条先校验并扣除自带 `entry.walk` 更新 `spot`，再 `commitShop`），再回放 `walks[i]`，最后回放 `choices[i]`
  - `choose()` 结算大地图行动时清除 `walk` 与 `spot`，且 `id === 'home'` 跨日时清空 `shopCountsToday`
- Produces (`src/main.mjs` -> `pingjiang-north.js` `ctx`):
  - `ctx = { spriteImages, getLifeSummary, getLifeState: () => s, previewShop: a => previewShop(s, a), commitShop: a => ..., loadFanArt, saveFanArt, onExit: exitPingjiang }`
  - `journal()` 支持店内日志 `placeName || sites[id]?.name` 并在顶部展示纪念品徽章（如 `纪念：平江绘扇`）；点「再回到十八岁」时一并清除 `FAN_ART_KEY`（受 `try/catch` 保护）。
  - `showState()` / `navigate('me')` / `walkTo()` 在 `s.walk` 为空但 `s.spot` 存在时，主角保持站立在 `s.spot` 不瞬移回 `s.place`。

- [ ] **Step 1: Write failing unit tests in `tests/shop-life.test.mjs`**

覆盖 Review Focus #1、#2、#3 及核心联动断言：
1. 未执行任何店内行动时，`encode(s)` 输出不含 `"shops"`，且 `restore(encode(s))` 与 `tests/sample.test.mjs` 契约完全一致；
2. 生煎打工 → 绿豆汤消费 → 苏扇画扇全链条数值结算、`art +1` 解锁 `preview(s, 'gate')`、`home` 跨日重置 `shopCountsToday` 但保留 `keepsakes`；
3. **散步与糖水回血交错重载测试**（3 组边界）：
   - 开局 90 → 喝鸡头米满 100 → 散步耗 92（剩 8）→ `restore(encode(s))` 精确等于 8 且不抛错；
   - 开局 90 → 打工(-18→72) → 喝鸡头米(+45→100) → 散步耗 80（剩 20）→ 重载精确 20；
   - 开局 90 → 散步 20 至 `(24, -20)`（剩 70）→ 喝鸡头米(+45→100，保留 `spot: {x:24, z:-20}`) → 散步 30（剩 70）→ 重载精确 70 且无漂移；
   - 散步至 `(24, -20)` → 喝绿豆汤 → 不再散步 → 重载后 `s.spot` 仍为 `{ x: 24, z: -20 }`；
4. **高频糖水存档上限测试**：三日累计 `55` 次合法店内行动 `restore(encode(s))` 完整通过；构造 `127` 条或非法 `step`/负精力/篡改 `walk` 的 `shops` 均 `assert.throws` 拒绝。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/shop-life.test.mjs`
Expected: FAIL (`previewShop` / `commitShop` not exported)

- [ ] **Step 3: Implement `src/life.mjs` extensions and `src/main.mjs` bridge**

更新 `src/life.mjs` 导出 `previewShop` / `commitShop` 及 `encode`/`restore` 交错回放；更新 `src/main.mjs` 注入 `ctx` 回调、伴生画扇读写（`locked` 只读保护 + `try/catch` + 重开清空）、`spot` 站位保持、`journal()` 店内记录与纪念品渲染，以及 `window.__CITY__.lifeState = () => s`。

- [ ] **Step 4: Run all unit tests to confirm green with zero regression**

Run: `node --test tests/*.test.mjs`
Expected: 原 52 项 + 新增 `shop-rules` & `shop-life` 全部 PASS

---

### Task 3: 圆润手捏黏土室内 3D 组件库与三店场景（`src/shop-interiors.mjs`）

**Files:**
- Create: `src/shop-interiors.mjs`
- Test: `tests/shop-interiors.test.mjs`

**Interfaces:**
- Consumes: `three`, `three/addons/utils/BufferGeometryUtils.js` (`mergeVertices`), `./hd2d.mjs` (`HD2DClayActor`)
- Produces:
  - `buildShopInterior(shopId, { texBank, shadowTex, fanCanvas })` -> 返回独立室内实例对象：
    - `id`, `scene`, `heroActor`, `npcs`, `spawn: { x, z, yaw }`, `bounds: { minX, maxX, minZ, maxZ }`, `obstacles: Array<{ minX, maxX, minZ, maxZ }>`
    - `hotspots`: `Array<{ id, kind: 'action' | 'exit', label, x, z, radius, focus: { x, y, z } }>`
    - `clickableMeshes`: 地板与互动热点碰撞网格数组
    - `isWalkable(x, z)` / `clampWalk(x, z, prevX, prevZ)`
    - `update(dt, simTime, camYaw, camElev)` -> 更新 HD-2D 朝向、光圈脉动、生煎锅蒸汽/锅盖/熟度插值、糖水碗淡入等动态 3D 演出
    - `setSkilletState({ lidClosed, brownness, steamBoost, garnish })`（`panfried` 专用）
    - `serveDish(itemId)`（`sweetsoup` 专用：在临窗木桌上摆出对应 3D 黏土甜品碗/白瓷酸奶瓶并返回落座点 `{ x, z, yaw }`）
    - `setDisplayFanCanvas(canvas)`（`suzhoufan` 专用：将 `CanvasTexture` 实时映射至店内新作展架折扇面并点亮暖光）
    - `stats()` -> `{ triangles, meshes }`
  - `smoothClayGeo(raw)` -> 供单测与室内共用：先 delete `uv`/`normal` → `mergeVertices(geo, 1e-4)` → `computeVertexNormals()`

- [ ] **Step 1: Write failing unit tests in `tests/shop-interiors.test.mjs`**

在 Node 下（传入空占位纹理）逐一构建 `panfried`、`sweetsoup`、`suzhoufan` 三套室内，断言：
- 三套室内均合法构建，所有 Mesh 几何体 `position` 与 `normal` 无 `NaN`/无限值且全部带索引（已焊接）；
- 单间室内总三角面 `> 1,500` 且 `< 35,000`；
- 各自 `spawn` 与每个 `hotspot` 的站位点均满足 `isWalkable(x, z) === true`，而柜台/灶台/画案中心点 `isWalkable === false`；
- 调用 `setSkilletState` / `serveDish` / `setDisplayFanCanvas` 不抛异常且正确切换可见状态。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/shop-interiors.test.mjs`
Expected: FAIL (`Cannot find module '../src/shop-interiors.mjs'`)

- [ ] **Step 3: Implement `src/shop-interiors.mjs`**

按规格第 5.2–5.3 节实现：
- `smoothClayGeo` + 圆润倒角盒/柱/球/环/折扇/花格窗/宫灯/青花碗/铁锅/竹蒸笼/六宫格浇头台/白瓷酸奶瓶等程序化黏土物件；
- 统一 `7.2 × 5.8 × 3.2` 南侧切面微缩屋结构与暖光照明（`HemisphereLight` + `DirectionalLight` `bias: -0.00045, normalBias: 0.025` + 室内暖宫灯 `PointLight`）；
- 三店特色陈设、HD-2D 店员（`shopkeeper`，绿豆汤铺额外增配 1 名临窗 `hanfu_girl` 顾客）、地面热点光圈与动态演出方法。

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/shop-interiors.test.mjs`
Expected: ALL PASS

---

### Task 4: 生煎包铺「听声起锅 · 灶台帮工」小操作（`src/minigame-panfried.mjs`）

**Files:**
- Create: `src/minigame-panfried.mjs`
- Test: `tests/minigame-panfried.test.mjs`

**Interfaces:**
- Consumes: `src/shop-rules.mjs` (`SHOPS.panfried`)
- Produces:
  - `scorePanfriedHit(pos, zoneCenter, zoneHalfWidth)` -> 单拍得分 `0–100`
  - `classifyPanfriedScore(avgScore)` -> `'perfect'` (`>= 82`) / `'great'` (`>= 55`) / `'good'`（保底）
  - `openPanfriedMinigame(hostEl, { onVisual, onComplete, onCancel })` -> 挂载 3 阶段操作面板（1 拍淋水盖锅 + 3 拍听声控火 + 1 拍撒葱起锅），支持点击按钮与 `Space` 键，每拍回调 `onVisual({ lidClosed, brownness, steamBoost, garnish })`，结束回调 `onComplete({ tier, score })`，取消或按 `Esc` 回调 `onCancel()`，返回 `{ close, autoPlayForTest }`。

- [ ] **Step 1: Write failing unit tests in `tests/minigame-panfried.test.mjs`**

测试纯判定函数：`scorePanfriedHit` 在中心得 100、甜区边缘 > 65、远离甜区 > 0 保底；`classifyPanfriedScore(90) === 'perfect'`、`classifyPanfriedScore(65) === 'great'`、`classifyPanfriedScore(20) === 'good'`。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/minigame-panfried.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `src/minigame-panfried.mjs`**

实现纯判定函数 + 紧凑不遮挡 3D 铁锅的底部浮层操作条（清晰阶段提示、顺滑摆动火候游标、高亮金绿甜区、大触控触发键 + `Space` 监听、即时「焦香正好/火候稍偏」反馈与 3D 铁锅状态同步）。

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/minigame-panfried.test.mjs`
Expected: ALL PASS

---

### Task 5: 苏扇非遗手作铺特殊剧情与「苏扇画扇描金」小游戏（`src/minigame-fan.mjs`）

**Files:**
- Create: `src/minigame-fan.mjs`
- Test: `tests/minigame-fan.test.mjs`

**Interfaces:**
- Consumes: `src/shop-rules.mjs` (`SHOPS.suzhoufan`)
- Produces:
  - `FAN_GUIDE_POINTS`: 扇面拱桥与粉墙屋脊淡墨引导采样点数组
  - `FAN_BLOOM_TARGETS`: 5 处桂花/荷韵点彩留白坐标
  - `evaluateFanWork({ strokes, blooms, stamped })` -> `{ score, coverage, tier: 'good' | 'great' | 'perfect' }`
  - `serializeFanArt(artData)` / `deserializeFanArt(text)` -> 紧凑 JSON（约 2–6 KB，非法时返回 `null` 安全降级）
  - `renderFanCanvas(canvas, artData)` -> 若 `artData` 有效则精确重绘玩家笔迹、水彩晕染与「姑苏十八」朱砂印；若为空则渲染确定性默认「姑苏小桥桂花扇」用于伴生键缺失兜底
  - `openFanStoryDialog(hostEl, { lifeState, shopkeeperImg, preview, hasSavedFan, onStartGame, onInspectFan, onClose })` -> 苏式水墨分支对话面板（首次 3 幕「十八岁的空白折扇」+ `art`/`friends` 彩蛋句 + 3 分支选择；完成首画后再访提供「再画一柄 / 自由练习」与「细赏旧作」）
  - `openFanPaintMinigame(hostEl, { practice, onComplete, onCancel })` -> 3 步 Canvas 2D 画扇弹窗（水墨勾桥 → 三色点染桂荷 → 落款盖朱砂印），支持鼠标与单指触屏，完成回调 `onComplete({ tier, score, artData, canvas })`。

- [ ] **Step 1: Write failing unit tests in `tests/minigame-fan.test.mjs`**

覆盖断言：
- 覆盖大部分 `FAN_GUIDE_POINTS` + 5 处点彩 + 盖印 → `tier === 'perfect'`；
- 部分描摹 + 3 处点彩 + 盖印 → `tier === 'great'`；
- 寥寥几笔 + 盖印 → `tier === 'good'`（保底不卡关）；
- `serializeFanArt` → `deserializeFanArt` 往返一致，且损坏 JSON / 非法坐标时 `deserializeFanArt` 返回 `null` 不抛异常（Review Focus #5）。

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test tests/minigame-fan.test.mjs`
Expected: FAIL

- [ ] **Step 3: Implement `src/minigame-fan.mjs`**

实现上述评分/序列化/重绘函数、分支水墨对话与 3 步 Canvas 2D 扇面手作弹窗（含移动端触摸坐标换算、`touch-action: none`、步骤引导与「细赏旧作」展示弹窗）。

- [ ] **Step 4: Run tests to verify pass**

Run: `node --test tests/minigame-fan.test.mjs`
Expected: ALL PASS

---

### Task 6: 平江街区门前入口、双 Scene 室内漫游切换与样式整合（`src/pingjiang-roam.mjs` & `src/style.css`）

**Files:**
- Modify: `src/pingjiang-roam.mjs:292-1103`
- Modify: `src/style.css:215-246`

**Interfaces:**
- Consumes: `src/shop-rules.mjs`, `src/shop-interiors.mjs`, `src/minigame-panfried.mjs`, `src/minigame-fan.mjs`, `ctx` from `src/main.mjs`
- Produces (`window.__ROAM__` 扩展调试/验证接口，兼容原有全部方法):
  - `enterShop(shopId)` -> 切换至室内 Scene（懒构建并缓存，同步加载已存画扇纹理到苏扇展架）
  - `exitShop()` -> 暖纸过渡返回平江街精确原位 `(heroU, heroV, facingYaw)`
  - `openShopInteraction()` -> 触发当前室内主热点交互（生煎打工预览 / 绿豆汤点单单 / 苏扇剧情对话框）
  - `getState()` 新增字段：`mode: 'street' | 'interior'`, `shopId: string | null`, `nearShopId: string | null`, `modalOpen: boolean`, `interiorHero: [x, z] | null`

- [ ] **Step 1: 在 `src/pingjiang-roam.mjs` 街区层加入 3 店入口光圈、快捷导引与推门提示**
  - 在 `shop_E6`（生煎包铺）、`shop_E2`（绿豆汤铺）、`shop_W2a`（苏扇手作铺）门前可行走青石板放置脉动暖金 3D 光圈；
  - 顶部地标栏补充 3 家可进入店铺快捷胶囊（标注「打工 / 消费 / 剧情」）；
  - 街区点击检测优先识别 3 位掌柜/门前光圈（远则先 A* 走到门前、近则弹/进店），走近 `1.2` 街区单位内自动浮现底部「推门进店 · <店名>」按钮（支持 `E`/`Enter` 键）。

- [ ] **Step 2: 在 `src/pingjiang-roam.mjs` 实现 `mode: 'street' | 'interior'` 双 Scene 切换与室内互动循环**
  - 推门进店/出门带 ~220ms 暖纸淡入淡出过渡幕，复用同一 `THREE.WebGLRenderer`；
  - 室内模式支持地板点击步行、WASD 行走、限定角度右键/`Shift+左键`转盘（`yaw ∈ [-0.85, 0.85]`）、滚轮/双指缩放、顶部切换为 `← 走出店铺 · 回到平江路` 与当前店名 + 实时主线状态栏；
  - 接入三店完整互动：
    - `panfried`：预览卡 → 确认进 `openPanfriedMinigame` → 驱动 3D 铁锅动画 → `ctx.commitShop()` 结算与师傅夸奖弹窗；
    - `sweetsoup`：苏式木牌点单单（4 款甜品 + 实时灰显/理由提示）→ 下单 `ctx.commitShop()` → `serveDish(itemId)` 3D 端碗上桌 → 主角走至桌旁停驻品尝 + `+精力` 浮字气泡；
    - `suzhoufan`：`openFanStoryDialog` 分支剧情 → 确认进 `openFanPaintMinigame` → 正式结算 `ctx.commitShop()`（或自由练习不扣资源）→ `ctx.saveFanArt()` + `setDisplayFanCanvas(canvas)` 实时挂上店内 3D 展架；
  - 分层 `Esc` 处理：若有弹窗/小游戏先关弹窗 → 若在室内先出店铺回平江街 → 若在平江街再回大苏州全城。

- [ ] **Step 3: 在 `src/style.css` 追加店铺入口、暖纸过渡幕、点单/打工预览、水墨对话与双小游戏响应式样式**
  - 兼顾桌面宽屏与 `390×844` 移动端竖屏（零水平溢出、按钮触控区 `>= 40px`、文字清晰不裁切）。

- [ ] **Step 4: Build & smoke-check**

Run: `npm run build`
Expected: 零报错产出 `suzhou.glb`、`index.html`（体积增幅 `<= 60 KB`）、`pingjiang-north.js`。

---

### Task 7: 跨端离线 E2E 验证、双构建确定性与实拍目视复查

**Files:**
- Create: `tools/pingjiang-shops-verify.mjs`
- Output screenshots: `qa/sdd/SZ-03/SZ-03-03/interlock-3d/shops-v1/`

**Interfaces:**
- Consumes: 根 `index.html` + `pingjiang-north.js`（离线 `file://`），`window.__CITY__`，`window.__ROAM__`
- Produces: 离线 E2E 断言报告 + 桌面（`1280×720`）与移动（`390×844`）双端实拍图

- [ ] **Step 1: Write `tools/pingjiang-shops-verify.mjs`**

在离线 `file://` 下自动化验证并截屏：
1. 桌面 `1280×720` 进入平江街 → 验证 3 店入口胶囊与门前提示（截 `01_street_shop_doors.jpg`）；
2. 推门进入 **生煎包铺**（截 `02_interior_panfried.jpg`）→ 发起打工并完成 3 阶段操作（截 `03_minigame_panfried.jpg`）→ 断言 `cash` 增加、`energy -18`、`at +60`、`localStorage` 已持久化；
3. 退回平江街进入 **绿豆汤糖水铺**（截 `04_interior_sweetsoup.jpg`）→ 点「桂花鸡头米甜汤」→ 验证 3D 餐桌出现甜品碗且主角到桌旁品尝（截 `05_sweetsoup_tasting.jpg`）→ 断言 `cash -18`、`energy` 恢复；
4. 退回平江街进入 **苏扇非遗手作铺**（截 `06_interior_suzhoufan.jpg`）→ 走完「十八岁的空白折扇」特殊剧情分支（截 `07_fan_story_dialog.jpg`）→ 完成「苏扇画扇描金」3 步绘扇小游戏（截 `08_minigame_fan_paint.jpg`）→ 验证 `art +1`、`friends +1`、3D 展架显示玩家画扇（截 `09_fan_displayed_3d.jpg`）；
5. 退回大苏州全城 → 打开「手记」验证 3 条店内记录与「平江绘扇」正常渲染无报错 → 刷新页面验证 `localStorage` 与伴生画扇键重载后完全还原、东方之门 `gate` 面试前置已解锁、零外网请求、零页面异常；
6. 移动端 `390×844` 复验进店、生煎灶台条与苏扇绘扇画布无裁切溢出（截 `10_mobile_interior_shop.jpg`、`11_mobile_fan_game.jpg`）。

- [ ] **Step 2: Run E2E verification and inspect EVERY screenshot with `read_file`**

Run: `node tools/pingjiang-shops-verify.mjs`
Expected: `PASS`（零 errors、零外网请求），并用读图工具逐张检查 `01`–`11` 实拍图确认圆润黏土质地、无硬边穿模、无文字重叠裁切。

- [ ] **Step 3: Run full regression, deterministic dual-build, and packaging**

Run (Windows PowerShell 5.1):
```powershell
npm test; if ($LASTEXITCODE -eq 0) { node tools/build.mjs output/build-check }; if ($LASTEXITCODE -eq 0) { node tools/pingjiang-dual-verify.mjs }; if ($LASTEXITCODE -eq 0) { npm run pack }; if ($LASTEXITCODE -eq 0) { npm run check }
```
Expected:
- 全部单测 PASS（原有 52 项 + 新增规则/存档/室内/双小游戏单测）；
- `output/build/report.json` 与 `output/build-check/report.json` 三项 SHA-256 逐字节一致；
- `pingjiang-dual-verify.mjs`、`npm run pack`、`npm run check` 全部绿灯退出码 `0`。
