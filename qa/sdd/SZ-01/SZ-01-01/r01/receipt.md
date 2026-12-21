# SZ-01-01 · r01 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-01 r01 · Codex 实施自测|5fb9527 工作区 · src/journey.mjs、tests/journey.test.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|基线|`node --test tests/sample.test.mjs`|原样片全过|7/7，退出 0|[记录](baseline.log)|
|A1|`node --test tests/journey.test.mjs tests/sample.test.mjs`|经大儒巷、积庆桥，往返反向|桥心约 (-4,0)，往返 ±π/2。11/11，退出 0|[坐标及测试](test.log)|
|A2|同上，逐段 20 点、全程 1001 点|三处出生地按原路线|众安桥、直达、相门桥，退出 0|[坐标](test.log)|
|A3|同上，原地、重复及越界|端点精确，无无效数值|全部通过，退出 0|[记录](test.log)|
|A4|同上，老街坊直连画铺|拒绝偏离桥面|在 x=-4 时 z≈-1.141，成功识别，退出 0|[反例](test.log)|

假设 points 来自非空的 route，进度按折线长度归一化。追加核对 city.mjs 路网与三处住址。无未决项。复现用表中命令。03 调用 `journey(points)` 取得 `{length,sample}`，`sample(0..1)` 返回 `{x,z,yaw,distance}`，朝 +z 为 0。老街坊到 (-12,-7.8) 从向东转向南。
