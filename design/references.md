# 苏州 · 地理与美术对照

## 以出生地为起点

[出生地实拍屏幕](../qa/screens/390-birth.jpg) · [导航操作](../qa/screens/844-nav.jpg) · [同一场景全景](../qa/screens/1536-wide.jpg)

开局要先认出自己和身边的街巷。玩家可以换镜头找地标，也可以缩放看远处。图中 x 向东、z 向南，镜头可旋转。地图以角色、地标坐标控制镜头，不把导航中心写回角色位置。

## 依据与压缩

| 关系 | 可核对来源 | 本轮采用方式 |
|---|---|---|
| 观前、临顿路与平江街区的相对位置 | [苏州市中心区规划第 44 页](https://www.suzhou.gov.cn/szdoc/uploadfile/xxgk/ghjh/zxghyjzjjfkxx/201601/P020160105469700510230.pdf#page=44) 与 [平江街区四至](https://www.suzhou.gov.cn/szsrmzf/gbzfgfxwj/202306/c5968539b3bf4952bb72ec2700ba28c3.shtml) | 观前在西，越过临顿路进入平江街区。平江主街在东护城河以西、干将东路以北。 |
| 巷道从临顿方向接平江河，平江路在河东 | [平江古巷](https://www.suzhou.gov.cn/szwgjyhsj/yhsjjbgk/202110/59af752df49b4b9d8ad3efe119e9b713.shtml) 与 [平江九巷南北顺序](https://dfzb.suzhou.gov.cn/dfzb/szdq/202404/85c45d60ae574231a8ec76752a6dced3.shtml) | 取北、中、南三条巷，保留顺序和两岸的步行连接。 |
| 悬桥巷接众安桥、大儒巷接积庆桥、钮家巷接寿安桥 | [苏州市地方志办《平江河上的老桥》](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/93f014f81a794a7292a8b29a427149d0.shtml) | 抽取三条桥面，保留通路。没有复原全部支河、桥栏、踏步与双桥。 |
| 干将河与相门一带水系、城墙 | [干将河上的老桥](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/65b29997e2de4aaab4b0897aff889bab.shtml) 与 [相门沿革](https://dfzb.suzhou.gov.cn/dfzb/szdq/201811/35ab70df9087436583cc3cec413e1a7c.shtml) | 用相门桥连接城内外，保留城墙与水岸关系。河道转折及干将路横断面简化。 |
| 园区湖西与金鸡湖 | [园区政府的两岸地标说明](https://www.sipac.gov.cn/szzhxzzfj/gzdt/202504/7bc9870630ae445b8755f6e7cb80ebff.shtml) | 东方之门在湖西，门洞留空。相门至园区折为接驳段，湖东暂未开放。 |

[城市数据](../maps/suzhou/city.mjs) 中，锚点与街巷连接按上表取舍。住址、店铺、园林水榭和各类工作室属于虚构生活内容，无现实地址映射。距离和耗时仅供游戏。首版简化街角转弯与支路，不能用作出行导航。未模拟实时城市数据、逐栋测绘、每扇门的碰撞或连续实走。

## 风格如何落到苏州

从[芽芽小镇 V1](../clay/refs/town-2.5d-v1.png)取软边厚度、连片路口和色块层级，从[邮局](../clay/refs/post-reference.png)取哑光微纹、脚底接触和小道具尺度。选用粉墙黛瓦、浅杏路面、玉绿河水，朱红灯笼和黄白条篷聚焦店门。古城以压弯的瓦垄做剪影，湖西以圆角门洞和横向窗带区分。道路、标志和镜头均在程序中生成。

[苏州初稿](targets/suzhou-01.png) 由内置 image_gen 按[实际提示词](prompts/suzhou-01.txt)生成。它有四处跨河小桥，拱形偏多，区域密度、街宽和城墙转折带有构图取舍。三维样片采用已核对的三组巷桥。初稿不得用于提取坐标或当成程序实拍。两种画面都待审美确认。[配方及可复用工具](../clay/README.md) 单列旧工程参数和当前试验值。
