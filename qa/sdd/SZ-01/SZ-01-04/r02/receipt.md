# SZ-01-04 · r02 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-04 r02 · Codex 实施自测|5fb9527 工作区 · src/main.mjs、src/camera.mjs、tests/follow.test.mjs、tools/follow.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|D1|`node --test tests/follow.test.mjs tests/camera.test.mjs` 和离线试建|局部居中，转屏不中断|6/6，竖屏转横屏保持位置，退出 0|[测试](test.txt) · [起点](locate-start.jpg) · [横屏](locate-rotated.jpg)|
|D2|鼠标、E、双指和地标接管，反例强制抢回|下一帧与抵达均保留视角|均符合，反例识别，退出 0|[数据](follow.json) · [接管前](touch-before.jpg) · [接管后](touch-free.jpg)|
|D3|全景后点定位|追随途中坐标，存档不变|恢复到 x=-9.952，之后过桥，退出 0|[全景](locate-free.jpg) · [定位](locate-resumed.jpg) · [桥面](locate-bridge.jpg)|

已核实 03 r02，假设保留玩家主动接管。原始问题见 [竖屏复现](../r01/before.jpg)。使用 `output/sdd/SZ-01/SZ-01-04/r02` 为参数依次运行 `node tools/build.mjs` 和 `node tools/follow.mjs`。模拟触控与桌面自动化，非真机。05 用 main 的 data-following、canvas 的 data-projection 与 data-view 核实位置。
