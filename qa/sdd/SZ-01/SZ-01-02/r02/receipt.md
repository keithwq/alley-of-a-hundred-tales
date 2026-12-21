# SZ-01-02 · r02 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-02 r02 · Codex 实施自测|5fb9527 工作区 · src/walker.mjs、tests/walker.test.mjs、tools/walker.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|B1|`node --test tests/walker.test.mjs`|摆臂与对侧腿同向|3/3，退出 0|[单测](test.txt) · [迈步](step.png)|
|B2|`node tools/walker.mjs output/sdd/SZ-01/SZ-01-02/r02` 与 07 现场核验|接触实景，静止无偏移|平地脚底 0，实景 11 处支撑脚通过。退出 0|[鞋底](feet.json) · [静止](still.png) · [转身](turn.png) · [实景](../../SZ-01-07/r01/after.json)|
|B3|单侧冻结反例、轮廓矩阵|反例失败，正常同姿|符合，退出 0|[测试](test.txt)|

07 已核实。沿用原比例及配色，三张平地原图和脚底数据与 r01 逐字节相同。实景以 [07 的整城量测](../../SZ-01-07/r01/receipt.md) 为准。03 实景传入 town，更新位置后调用 pose(yaw,cycle,ground) 同步双脚及轮廓。手感待评。
