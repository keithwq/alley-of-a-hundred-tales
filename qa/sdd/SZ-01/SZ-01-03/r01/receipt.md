# SZ-01-03 · r01 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-03 r01 · Codex 实施自测|5fb9527 工作区 · src/main.mjs、src/travel.mjs、tests/travel.test.mjs、tools/travel.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|复现|旧入口确认画铺，检查同一事件回调|复现瞬移|地点已变，排队动画帧为 0，退出 0|[修改前](before.json)|
|C1|`node --test tests/travel.test.mjs tests/sample.test.mjs` 和 `node tools/travel.mjs`|拒绝、取消、旧确认不出发，连点及途中行动不重复记账|10/10，浏览器观前街到画铺只加一次，14:08，90 币，精力 37，均退出 0|[单测](test.log) · [预览与行动](travel.json)|
|C2|`node tools/build.mjs output/sdd/SZ-01/SZ-01-03/r01` 后运行上表浏览器命令|三帧同轨，原地回家不播放|x 为 -19、约 -4、-1.6，z 为 0。原地无帧。退出 0|[起点](start.jpg) · [桥](bridge.jpg) · [终点](end.jpg) · [试建](build.log)|
|C3|同上，桥上重载和禁止写入|终点不重复记账，写失败有提示|重载与结束一致，写失败保留提示并在内存完成，退出 0|[记录](travel.json) · [提示](denied.jpg)|

输入为 01、02 的 r01，已核验文件指纹。假设沿用确认即结算，帧时钟由测试控制，独立本地档。追加核对 main 调用点、相门桥高度、存档序列、既有浏览器断言与镜头取景。按表中命令复现。04 替换过渡用中点镜头，抵达后更新标签。05 要在原检查确认后等待 `main:not([data-traveling])` 再查居中，原断言均保留。
