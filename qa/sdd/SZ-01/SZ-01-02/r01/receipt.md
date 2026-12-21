# SZ-01-02 · r01 · PASS

|卡号与轮次|基线与变更文件|可交付版本或指纹|
|---|---|---|
|SZ-01-02 r01 · Codex 实施自测|5fb9527 工作区 · src/walker.mjs、tests/walker.test.mjs、tools/walker.mjs|[SHA-256](sha256.txt)|

|验收编号|输入与命令或操作|预期|实测与退出码|相对证据链接|
|---|---|---|---|---|
|B1|`node --test tests/walker.test.mjs`|半周期换脚，手臂与对侧同向|3/3，退出 0|[测试](test.log) · [迈步](step.png)|
|B2|同上及 `node tools/walker.mjs`|同机位转身，脚底触地，停步归位|80 次采样，100 次停步，支撑脚底 0，另一侧约 0.096，两命令均退出 0|[静止](still.png) · [转向](turn.png) · [脚底](feet.json)|
|B3|同上，冻结单侧脚和腿|轮廓各实例矩阵一致，反例被拒|同姿，检测到未换脚，退出 0|[记录](test.log)|

假设复用 person 原零件顺序，落脚平面以角色根部为准。追加查阅 clayKit 造型函数、browser 启动方式和 person 实例坐标，已对照三张原图。03 用 `walker()` 取得 `{hero,silhouette,pose}`，先设 hero 位置再 `pose(yaw, distance/stride)` 同步轮廓，停步省略第二参数。重拍用上表命令。步幅、节奏和实际手感待评，未做美术定稿。
