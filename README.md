# 18city · 重生18岁之我在苏州

直接用支持 WebGL 2 的浏览器打开 [index.html](index.html)。网页自带场景代码和 Three.js，可断网运行。首轮是三天的单人生活样片，仅开放苏州核心片区。

![湖西开局](qa/screens/844-birth.jpg)

### 从哪里看，去哪里生活

1. 从自己的出生地开场。试验版从老街坊、平江河畔、湖西公寓中抽取一个虚构住址。红衣人物脚下有金色圆环。
2. 点右上角 **一键导航**。可以看全景，回到出生地或当前位置，也可以直接看观前街、园林水榭、积庆桥、相门和东方之门。单指拖动，双指或滚轮缩放。定位键直接回到自己身边。看地图不扣时间。
3. 点地名或 **去哪儿**，看路线、到达和结束时刻、费用及精力。点行动按钮才结算。试试在平江路帮阿禾印画，带画去东方之门面试，第二天再回去找阿禾。
4. 回家过夜，第 3 天结算 30 币房租，手记保留这次选择。进度存在本机同一浏览器的当前入口，换路径或换浏览器可能无法读取。结局后点“再回到十八岁”会替换本轮存档。

### 迁移与交接

- [黏土制作包说明](clay/README.md) 收录原图、材质预设、Blender 样块、Three.js 函数和跨城市提示词。
- [苏州美术与地理依据](design/references.md) 区分已核对的空间关系、虚构住址和示意区域。[苏州黏土概念图](design/targets/suzhou-01.png) 仅供比色和造型评审。
- [本轮规格](docs/SPEC.md) · [玩法取舍](docs/PLAY.md) · [实测和限制](qa/README.md) · [图文对照页](review.html)

### 本地重建

实测 Windows、Node 24.13.1。新目录中按锁文件执行 `npm ci`。首次自动化浏览器测试需要本地 Chrome 或已安装的 Playwright Chromium，缺少时可运行 `npx playwright install chromium`。查看离线网页无需这些依赖。源码中没有对旧项目路径的导入。

| 命令 | 输出 |
|---|---|
| `npm test` | 原图、地理反例、出生点镜头、行动、结算与存档测试 |
| `npm run build` | 重建根入口和 `output/build/`，导出并重读 suzhou.glb |
| `node tools/build.mjs output/second` | 另存一轮，可用 Get-FileHash 比较两轮 index.html 和 suzhou.glb |
| `npm run check` | 测试、构建、离线浏览器交互，截图写入 `output/playwright/` |
| `npm run pack` | 生成 `output/18city-clay.zip` 与 `output/18city-suzhou.zip`，逐文件解压校验 |

打包前先构建，工具会拒绝与当前模型报告不符的离线入口。仓库中的 qa 是 SZ-00 归档，新一轮验证不会覆盖它。后续城市可复用 clay，新增地图需要自己的地标、连通图、事件和出生点。当前入口只接了苏州。
