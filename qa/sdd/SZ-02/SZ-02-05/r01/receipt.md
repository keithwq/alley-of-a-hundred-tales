# SZ-02-05 · r01 · PASS · 新街景地标小图、旧档兼容与跨端离线回归

**5 张新街景地标缩略图已重拍并重打入根入口 `index.html`（`1334790b`，808 KB），旧版无 `walks` 与旧坐标 `walks` 存档验证安全兼容，全套 `npm run check`、`walk.mjs`、`orbit.mjs` 与四桥/支巷/湖西步道 15 点 3D 贴地采样全部退出码 0 通过。**

| 卡号与轮次 | 基线与变更文件 | 可交付版本或指纹 |
|---|---|---|
| SZ-02-05 r01 · Antigravity 实施自测 | 接续 SZ-02-04。重拍 `src/landmarks/{shop,garden,studio,wall,gate}.jpg`；扩充 `tests/sample.test.mjs`（`SZ-02.E1` 旧档兼容）与 `tests/ground.test.mjs`（`SZ-02.E3` 四桥/街巷/湖西 15 点贴地）；同步 `tools/browser.mjs`、`tools/travel.mjs`、`tools/follow.mjs`、`tools/walk.mjs` 适配新坐标；更新 `README.md` 与根入口 `index.html` | [完整 SHA-256 清单](sha256.txt) · 双次构建一致：HTML `1334790b`（808,311 B）、GLB `7154c3eb`（1,516,944 B，47 批次、626,296 面） |

## 试玩

[打开本地试玩入口](../../../../../index.html)（断网单文件可用）。点右上角「一键导航」查看 5 张与当前千栋苏州一致的新实景缩略图；在观前、平江、相门、湖西自由点地散步或用右键/Shift+左键转盘换视角，刷新即可恢复进度。

## 验收结果

| 验收编号 | 输入与命令或操作 | 预期 | 实测与退出码 | 相对证据链接 |
|---|---|---|---|---|
| E1 | `node tools/landmark-shots.mjs src/landmarks` + `npm test`（`SZ-02.E1`） | 5 张地标小图与新场景一致并内嵌离线入口；旧版无 `walks` 存档与旧 `55×40` 坐标 `walks` 存档均安全恢复且不损坏数据，越界/异常 `walks` 严格拒绝 | 5 张小图已更新并在导航菜单实景核对；无 `walks` 与 4 组旧坐标 `walks` 存档均可无损恢复并由 `walkingMap` 安全走出，8 组越界/异常 `walks` 均抛错触发只读保护。退出 0 | [导航菜单实拍](1536-nav.jpg) · [回归日志](check.log) · [SHA-256](sha256.txt) |
| E2 | `npm run check` + `node tools/walk.mjs output/sdd/SZ-02/SZ-02-05/r01/walk index.html` + `node tools/orbit.mjs index.html output/sdd/SZ-02/SZ-02-05/r01/orbit` | 46 项单测、根构建、视角锚定、右键转盘、桌面键鼠、三端离线浏览器、沿街出行、镜头跟随与点地散步全部退出 0，无退化 | 全部脚本退出码 0；46/46 单测全绿，7 项缩放锚定误差 `< 0.001px`，桌面与模拟触控全项通过，无页面报错、无外链请求、存储不可用提示可见。退出 0 | [完整 check 日志](check.log) · [散步日志](walk.log) · [转盘日志](orbit.log) |
| E3 | `npm test`（`SZ-02.E3`）+ 四端原图归档 + `node tools/build.mjs output/sdd/SZ-02/SZ-02-05/r01/build` + `node tools/card.mjs --check` | 众安/积庆/寿安/相门四桥、平江老街、观前商街、背街支巷与湖西步道 3D 鞋底零悬空深陷；归档四端原图与完整 SHA-256；队列预算通过 | 15 处地段 3D 鞋底 `maxGap = 0`（四桥高程 `0.125 / 0.145` 精确贴合）；四端原图与 19 项文件 SHA-256 归档完毕；双次构建指纹一致；6 卡预算校验通过。退出 0 | [1536全景](1536-wide.jpg) · [1280桌面](1280-home.jpg) · [1280过桥](1280-bridge.jpg) · [390竖屏](390-birth.jpg) · [390遮挡](390-occlusion-gusu.jpg) · [844横屏](844-birth.jpg) · [队列校验](card-check.log) |

## 旧档处理说明与画质局限

- **旧档处理**：旧版无 `walks` 存档直接落位于新版行动点坐标，天数、钱、精力、画艺与好感原样保留；旧版 `55×40` 坐标系 `walks` 存档因全部位于新活跃边界 `[-90,110]×[-70,70]` 内，可无损恢复且保留 `spent` 精力结算，若旧坐标恰好落入新版建筑或水体，点击街区时 `walkingMap` 会自动从附近可达空地平滑走出；若存档损坏或 `walks` 越界/耗能超限，`restore()` 拒绝解析且页面进入 `locked` 只读提示状态，不覆盖原 `localStorage`。
- **画质与测试局限**：`390×844` 与 `844×390` 均为 Playwright 模拟触控与 SwiftShader 软件 WebGL 渲染，尚未在真实手机硬件实测帧率与手指手感；部分高密建筑采极简倒角黏土模块以兼顾千栋 62.6 万面预算，近景窗户与雕花细节较旧版单栋万面建筑有所简化；西侧高新与南侧吴中目前为外缘过渡城廓与跨河扩展桥位，尚未开放内部玩法。本轮为开发自测，待 `SZ-02-06` 独立复测。
