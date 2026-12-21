# 双面苏州 唯一任务队列

按表序取卡。状态只在本表更新。全新唯一架构与设计基线见 [../SPEC.md](../SPEC.md)。

已归档 [SZ-01 · 让角色沿街出行及出行补充](SZ-01-archive.md) · [SZ-02 · 视角手感、分区尺度与当代苏州街景重构](SZ-02-archive.md) · [SZ-03 · 560×380 千栋宏观天际线底盘归位](SZ-03-archive.md)。

## SZ-04 · [三教九流多日熟客连续剧、跨城长线因果与 3D 蝴蝶效应深耕](SZ-04/spec.md)

用户立项授权 `SZ-04`：在不引入手操小游戏刷取或进销存 KPI 表格的前提下，为临河可盘租铺位扩充三位三教九流熟客跨日回访三幕连续剧（共 9 幕），打通“背街暗巷—松影古玩铺—摇橹船水路—东面金鸡湖青白瓷展厅”四环跨城长线，并新增 5 组跨场景 3D 外观反馈与自然街巷风声记忆提示。

| 卡号 | 单一结果 | 前置 | 状态 | 执行者及轮次 | 本轮回执 | 短交接 |
|---|---|---|---|---|---|---|
| [SZ-04-01](SZ-04/cards/SZ-04-01.md) | 世界状态机扩展多日熟客记忆、跨城四环状态、新增 3D 变异字段与自然风声提示 | - | PASS | Gemini r01 | [回执](../../qa/sdd/SZ-04/SZ-04-01/r01/receipt.md) | 升级 src/world-state.mjs，向下兼容 v2 存档，新增 shopDecor(青瓷镇纸/素陶琵琶/双彩灯)、curioScrollUnfurled、boatLotusLit、eastExhibitInstalled 及无感叹号街巷风声 getStreetWhisperHint。 |
| [SZ-04-02](SZ-04/cards/SZ-04-02.md) | 实装临河铺位三位熟客九幕跨日连续剧与四空间跨城双路线长线剧本 | SZ-04-01 | PASS | Gemini r01 | [回执](../../qa/sdd/SZ-04/SZ-04-02/r01/receipt.md) | 新建 src/drama-regulars.mjs(苏岚/阿宁/老周马修 3×3 跨日连续剧) 与 drama-alley/curio/waterway/pavilion.mjs(暗巷→古玩→水路→湖滨展厅正奇双线)，全中英双语接入 drama-engine.mjs。 |
| [SZ-04-03](SZ-04/cards/SZ-04-03.md) | 平江街面、室内空间与东面湖滨 5 组新增 3D 实体外观联动及自动化回归 | SZ-04-02 | PASS | Gemini r01 | [回执](../../qa/sdd/SZ-04/SZ-04-03/r01/receipt.md) | 在 interiors-extra/pingjiang-world/east-slice/main 实装青瓷东方之门镇纸、素陶琵琶、门楣迎客双彩灯、双面绣锦轴、乌篷船头莲花河灯、湖滨金丝屏风与户外青瓷铭牌，80 项测试全绿并重打包。 |
