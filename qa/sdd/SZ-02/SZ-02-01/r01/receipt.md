# SZ-02-01 · r01 · PASS · 修正右键视角方向

**右键、中键与 Shift+左键视角方向已改为通行 3D 转盘惯例，全套单测与跨端回归通过。** 右拖让场景向右转（`yaw` 减小），下拖抬高俯角看鸟瞰（`elevation` 增大），上拖压低视角看街景；触屏双指、键盘快捷键、点地走路与三日玩法均无退化。

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-01 r01 · Antigravity 实施自测 | 工作区 `5fb9527` + SZ-01 归档基线（原入口 `6b3b1968`）。新增 `orbitView`，修改 `src/camera.mjs`、`src/main.mjs`、`tests/controls.test.mjs`、`tools/orbit.mjs`、`docs/SPEC.md` 及根入口 `index.html` | [文件清单与 SHA-256](sha256.txt) · HTML `71cbc75b`，GLB `5df7fdd7`（[试建日志](build.txt)） |

## 试玩

[打开本地试玩入口](../../../../../index.html)（无需服务器）。按住鼠标右键（或中键 / Shift+左键）向右拖，前景街区随鼠标向右转；向下拖抬高视角看俯视，向上拖压低视角看街景，松开后不会误触发走路。

| 验收编号 | 输入与命令或操作 | 预期 | 实测与退出码 | 相对证据链接 |
|---|---|---|---|---|
| A1 | `npm test`（含 `tests/controls.test.mjs` 新增 `SZ-02.A` 单测） | `orbitView` 右拖 `yaw` 减小、下拖 `elevation` 增大、上拖减小，保留 `27°–72°` 限幅与 `0–360°` 归一，拒绝旧反向公式 | 38/38 单测通过，含水平屏幕投影同向校验与旧反向反例。退出 0 | [完整检查日志](check.txt) |
| A2 | `node tools/orbit.mjs output/sdd/SZ-02/SZ-02-01/r01/build/index.html qa/sdd/SZ-02/SZ-02-01/r01` | 桌面右键右拖与 Shift+左键右拖前景 `streetX` 右移超 35px（`yaw: 4→328`）；下拖俯角升至 `59°`、上拖降至 `27°`；存档不变 | `1280 right/shift` 均 `streetX: 619.4→796.7`、`yaw: 328`；`pitchDown: 59°`、`pitchUp: 27°`；存档零变更。退出 0 | [右拖](1280-right.jpg) · [下拖俯视](1280-pitchDown.jpg) · [上拖平视](1280-pitchUp.jpg) · [Shift右拖](1280-shift.jpg) · [数据](orbit.json) |
| A3 | `npm run check`、`node tools/walk.mjs output/sdd/SZ-02/SZ-02-01/r01/walk index.html`、`node tools/card.mjs --check` | 触屏双指 `390/844`、键盘、视图回归、三日流程、跟随、点地散步与队列校验全通过 | 38 单测、6 组浏览器脚本、3 窗口散步与 5 张卡预算校验全通过，试建与根入口 HTML 指纹一致。退出 0 | [检查日志](check.txt) · [散步日志](walk.txt) · [轨道日志](orbit.txt) |

## 复现与交接

在仓库根目录执行：

```powershell
node tools/build.mjs output/sdd/SZ-02/SZ-02-01/r01/build
node tools/orbit.mjs output/sdd/SZ-02/SZ-02-01/r01/build/index.html qa/sdd/SZ-02/SZ-02-01/r01
npm run check
node tools/walk.mjs output/sdd/SZ-02/SZ-02-01/r01/walk index.html
node tools/card.mjs --check
```

- **可用接口**：`src/camera.mjs` 导出纯函数 `orbitView(view, dx, dy)`，与 `orient` 共享俯角 `[27, 72]` 与朝向 `[0, 360)` 约束。
- **已知限制与边界**：本轮仅开发自测（桌面自动化与模拟触控），未做真机或用户手感确认，尚未做独立复测（留待 `SZ-02-05` 统一或按需单独复测）；旧版压缩包未更新，试玩以根入口 `index.html` 为准。建筑多样化（`SZ-02-02`）与街景有机布局（`SZ-02-03`）保持 `DRAFT`，本卡到此停止，待用户确认草案后授权推进。
