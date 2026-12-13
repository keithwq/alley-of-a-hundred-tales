# 苏州地图第二轮复测 · 2026-12-13

本轮在 SZ-00.3 和 SZ-00.5 内继续，依据为[出生地和一键导航规格](../../docs/SPEC.md)。[第一轮自测](../README.md)与原始截图保留。上版入口对应提交 `84a20a7`。新入口由本轮源码构建。[打开样片](../../index.html) · [看图对照](../../review.html)

## 先复现，再重测

旧版和新版使用同一[操作脚本](../../tools/view-regression.mjs)，在隔离的离线浏览器中固定平江河畔开局。下表是住处标牌中心横坐标与预期相差的 CSS 像素数，允许误差小于 2。正交投影的竖直高度不改变横坐标。

| 操作 | 旧版偏差 | 新版偏差 |
| --- | ---: | ---: |
| 鼠标在中心右侧 300 像素处滚轮放大 | 92.989 | <0.001 |
| 向右拖动 96 像素 | 0 | 0 |
| 拖动后改变高度再恢复 | 96 | 0 |
| 拖动后预览画铺，转屏往返后取消 | 96 | 0 |
| 双指偏心放大并同时平移 | 30 | 0 |
| 从地名标签向右拖动 50 像素 | 50 | 0 |
| 第一个触点落在标签上，双指放大 | 30 | 0 |

[上版记录](before/anchors.json)的脚本退出码为 1，[本轮记录](anchors.json)退出码为 0。复现时将旧入口放到本地独立目录，运行 `node tools/view-regression.mjs output/SZ-00/r01/index.html output/old`。当前入口运行 `node tools/view-regression.mjs`。测试只读写 Playwright 独立上下文，操作前后的人生存档字符串相同。[相机测试](../../tests/camera.test.mjs)另用 Three.js 射线验证三组屏幕和七个角度的二维地面锚点，覆盖边界、转屏和指北针。

## 从出生地出门

| 屏幕 | 老街坊 | 平江河畔 | 湖西公寓 | 一键导航 | 主动全景 |
| --- | --- | --- | --- | --- | --- |
| 390 × 844 模拟触控 | [开场](screens/390-birth-gusu.jpg) | [开场](screens/390-birth.jpg) | [开场](screens/390-birth-huxi.jpg) | [图](screens/390-nav.jpg) | [图](screens/390-wide.jpg) |
| 844 × 390 模拟触控 | [开场](screens/844-birth-gusu.jpg) | [开场](screens/844-birth-pingjiang.jpg) | [开场](screens/844-birth.jpg) | [图](screens/844-nav.jpg) | [图](screens/844-wide.jpg) |
| 1536 × 1024 桌面 | [开场](screens/1536-birth.jpg) | [开场](screens/1536-birth-pingjiang.jpg) | [开场](screens/1536-birth-huxi.jpg) | [图](screens/1536-nav.jpg) | [图](screens/1536-wide.jpg) |

[浏览器复测](browser.json)覆盖九种组合，均先看出生地。每组主动看全景后，检查全部五个按钮在屏幕内、无相互覆盖且中心能命中。每种屏幕再实际点击五处地标及导航菜单八个目标，检查标题、当前选择和存档。缩小到最远也能进入全景。下列实景小图来自同一模型的纯景镜头。

[观前街](screens/390-shop.jpg) · [水榭](screens/390-garden.jpg) · [积庆桥](screens/390-studio.jpg) · [相门](screens/390-wall.jpg) · [东方之门](screens/390-gate.jpg)

竖屏开场点击转向两次，旧版三个住址均看不见人物。新版本只在被挡区域显示金色人形。浏览器取画面中心 40 × 60 像素区域，老街坊、平江、湖西分别检测到 681、727、724 个金色像素，切换纯景后均为 0。前图为原镜头中心的局部截图，后图为新入口整屏。

| 老街坊 | 平江河畔 | 湖西公寓 |
| --- | --- | --- |
| [前](before/gusu2.jpg) · [后](screens/390-occlusion-gusu.jpg) | [前](before/pingjiang2.jpg) · [后](screens/390-occlusion-pingjiang.jpg) | [前](before/huxi2.jpg) · [后](screens/390-occlusion-huxi.jpg) |

## 重建与回归

- `npm run check` 退出 0。[完整日志](check.txt)包括 10 项测试、GLB 重载、镜头测量和[离线交互](../../tools/browser.mjs)。Chrome 159.0.8154.6 从本机 file 入口打开，无页面错误和外部请求。
- `node tools/build.mjs output/SZ-00/r02/repeat` 退出 0。[首次](report.json)和[复建](repeat.json)的 HTML、GLB 哈希分别一致，GLB 与[原模型](../model.json)一致。城市原有的 222 组、10297 个实例和 1167944 个三角面保持不变。
- 三种屏幕分别从平江、湖西和老街坊完成相同的三日路线。画铺[预览](screens/390-preview.jpg)取消不改变存档，确认后 [48 币、69 精力、1 画艺](screens/390-after.jpg)。刷新后能[看出生地](screens/390-return-birth.jpg)再回到画铺。完成面试，三次回家后余额 12 币，[结局](screens/390-ending.jpg)为“沿河的两份约定”。[存储拒写提示](screens/storage.jpg)保留。
- 打包用 `npm run pack`，包含本轮源码、测试、实景小图、原始证据和模型，单列的制作包内容不变。打包工具在本机 output/packages.json 记录 ZIP 指纹和解压复验文件数。

## 限制

这轮是本地开发自测。尚未在实体手机测试，也未独立验收。地图只覆盖样片片区。试验版选择了金色人形、红点和绿色地标牌，指北针反映取景方向。自动适配全景会重新取景，地图边缘会限制拖动。缩放锚点取地面，高楼屋顶与地面有投影差。纯景仍有建筑遮挡。住宅、树形与檐口仍存在重复，苏州美术、可进建筑和长期重生规则均未定稿。
