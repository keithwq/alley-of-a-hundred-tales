# Alley of a Hundred Tales · 水巷百事 协作与交付规范

## 唯一基线准则

1. 任何架构、空间、剧情、UI 与打包改动均以 [docs/SPEC.md](docs/SPEC.md) 和 [design/art-bible.json](design/art-bible.json) 为唯一准绳，严格遵守**七条否决红线**。
2. 保持单一 `WebGLRenderer` 渲染管线：开局第一帧直入平江路 1:1 实景空间，560×380 宏观黏土大城仅作为跨城地铁/骑行过渡天际线视野。
3. 所有新增文本与交互须同步提供地道中英双语（`src/i18n.mjs`），所有手操小游戏须保持可选可跳过。

## 构建、测试与纯净打包

项目基于 Node.js ES 模块、Three.js、esbuild、fflate 与 Playwright：

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行 `tests/*.test.mjs` 全量单元测试（含红线审计、双釉空间寻路、剧情状态机与双语完整性） |
| `npm run build` | 构建完整版运行时产物（`output/build/`）并刷新本地可直开入口 |
| `npm run pack` | 生成 itch.io 纯净 HTML5 试玩版（`demo`，10–15 MB）、完整版（`full`，10–15 MB）、典藏图册与独立 `clay` 3D 资产包 |
