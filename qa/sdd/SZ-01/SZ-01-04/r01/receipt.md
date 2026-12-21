# SZ-01-04 · r01 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-04 r01 · Codex 实施自测|5fb9527 工作区 · src/main.mjs、src/camera.mjs、tests/follow.test.mjs、tools/follow.mjs、docs/sdd/SZ-01/cards/SZ-01-02.md|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|复现|03 入口竖屏，观前街确认去画铺|核对静止镜头|出发点在画面外，退出 0|[原图](before.jpg)|
|D1|`node --test tests/follow.test.mjs tests/camera.test.mjs` 和 `node tools/build.mjs output/sdd/SZ-01/SZ-01-04/r01` 后 `node tools/follow.mjs`|局部跟随、转屏不停|6/6，390×844 转 844×390，位置不变，投影居中。均退出 0|[单测](test.log) · [起点](locate-start.jpg) · [转屏](locate-rotated.jpg)|
|D2|同上，左键拖动、E、双指张合、地标及强制抢回反例|接管后不抢回|各端下一帧及抵达视角一致，反例被拒，退出 0|[触控前](touch-before.jpg) · [接管](touch-free.jpg) · [数据](follow.json)|
|D3|全景后定位，核对存档|追随当前点，存档不动|定位 x=-9.952，稍后桥心 x≈-4，终点 -1.6，序列未变，退出 0|[全景](locate-free.jpg) · [定位](locate-resumed.jpg) · [桥](locate-bridge.jpg)|

已核对 03 r01 指纹。假设主动控制任一镜头参数即退出跟随。追加查阅 resizeView、双指、键盘、导航与卡片校验。03 替换主角构造后旧取卡边界消失，依 RUN 只修 02 定位行，`node tools/card.mjs --check` 通过。以本轮 main 指纹为准。05 按上表命令复现，`main[data-following]` 表示跟随，canvas 的 data-projection 为标准化投影。自动帧时钟、模拟触控与桌面自测，不含真机。
