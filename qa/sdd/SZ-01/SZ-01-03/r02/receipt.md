# SZ-01-03 · r02 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-03 r02 · Codex 实施自测|5fb9527 工作区 · src/main.mjs、src/travel.mjs、tests/travel.test.mjs、tools/travel.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|C1|`node --test tests/travel.test.mjs tests/sample.test.mjs` 及离线入口|取消、旧确认、连点、途中二次操作均不多记|10/10，14:08、90 币、精力 37，退出 0|[记录](test.txt) · [对比](travel.json)|
|C2|试建后运行 tools/travel.mjs|起点、桥、终点，原地不走|红衣角色与脚圈经过 x=-19、约 -4、-1.6，原地无帧，退出 0|[出发](start.jpg) · [桥](bridge.jpg) · [抵达](end.jpg)|
|C3|桥上刷新与写入拒绝|恢复保存终点，不重复记账，禁写有提示|符合，退出 0|[记录](travel.json) · [提示](denied.jpg)|

假设保留确认即结算。已核验 01 r01、02 r02。原瞬移对照见 [r01](../r01/before.json)。试建目录 `output/sdd/SZ-01/SZ-01-03/r02`，依次以该目录为参数运行 `node tools/build.mjs`、`node tools/travel.mjs`，均退出 0。[构建](build.txt)。实景落脚见 [07](../../SZ-01-07/r01/receipt.md)。04 读取 hero.position，05 等待 main 移除 data-traveling。
