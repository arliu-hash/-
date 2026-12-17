# 巴别塔第四层 · 空中花园 · 全局拉花

默认可在花园任意位置起笔。按住鼠标左键拖动，松手 2.5 秒后收回。长按不计时。按 E 打开渲染调节，可切换「花野」和「晴岚」。[前版拉花运行笔记](docs/bloom-study.md)

悬停金种子可见幼芽，拖动时花头跟随输入末端，茎叶沿曲线回弹。开花会带动池边四位居民回应。

| 衣袖上的金花 | 池面涟漪 | 铺地破开 |
| --- | --- | --- |
| ![花根跟随居民衣袖](docs/previews/sleeve.jpg) | ![水波从花根扩散](docs/previews/pool.jpg) | ![碎石和裂纹](docs/previews/stone.jpg) |

与[上一版池边画面](../residents/previews/L4.jpg)对照。

请保留同级的 [atelier](../atelier/) 渲染模块。在本目录执行 `npm ci` 和 `npm run dev`，打开终端显示的地址。旧的种子测试入口通过 `?mode=seed` 访问。图鉴入口为 `/gallery.html`。

## 试玩

执行 `npm run build` 后，用支持 WebGL 2 的桌面浏览器打开 `portable/index.html`。保留同目录的图鉴与许可文件。浏览器首次点击后启用声音。

- 从居民衣袖上拉出金花，也可在种子、池面、地面、梯田和空中起笔。松手后原地开花，2.5 秒后沿笔画回收，回收约 0.84 秒。可在 `config/garden.js` 调整 `linger` 和 `rewind`。
- 慢拉形成单茎，快划长细枝，左右摆动留下波浪。画螺旋长出兰藤，闭环也在落笔处开花。停约一秒结大花苞，继续移动能在同一株留下几个花苞。短拉会收回。
- 第三株触发约 12 秒的水渠、梯田、母花、花粉和藤门联动。之后仍能种植。超过 14 株时按先后顺序回收。连续种植时，各株独立计时。地表和水面固定根部，衣袖上的花根跟随人物动作。
- 桌面用 WASD 移动，右键拖动环顾，空格回池边。入口按钮切换塔外回廊。图鉴支持旋转、缩放、分类切换、线框和复位。
- 用 PICO 测试时，将 `dist/` 放在头显信任的 HTTPS 站点，打开页面并点「进入 VR」。近处抓取种子或用射线指向任意起点，按任一扳机拖动，左摇杆行走，右摇杆分段转向，A 或 X 回到池边。头显内使用同一个 WebXR 会话。
- 当前为独立样片。北侧藤门开启后可以触发 `next` 回调，独立版会回到外梯。未接入主工程的下一层。

## 接触特效

- `src/interaction/surfaces.js` 在按下的一刻检查射线首先碰到的几何表面。地面与水面按真实网格高度区分。没有支撑物时，沿射线在空中起笔。
- `src/effects/contact.js` 统一更新石屑、水珠和胸针花瓣，共用一批实例。每次更新从存活的花读取时序。撤销、缩回或超出上限时会清除对应接触效果。
- `src/shaders/contacts.js` 在接收表面的材质上画裂纹、水纹和金线。人物使用命中三角形的三个蒙皮顶点和重心坐标追踪接触点。两档人物模型共用顶点数据，仅切换索引。若替换模型，请保持这一约定。
- `tests/contacts.test.js` 覆盖遮挡、衣袖变形、细节层次切换、多株并发与资源回收。在此目录执行 `npm test`。

## 找到对应资产

| 目录 | 内容 |
|---|---|
| `models/*.forma` | 44 份 Forma-Pipe 源文件，按组件分组，作者坐标 Z 向上，单位为米 |
| `src/models/*.glb` | 同名独立 GLB，Y 向上，保留各零件和材质 |
| `models/HangingGarden-V2.glb` | 盛开姿态的完整厚度场景，378 个网格节点，182,452 个三角面 |
| `docs/assets.json` | V2 文件名、部件数、完整面数、运行时面数和 SHA-256 |
| `docs/base-manifest.json` | 旧版编号和拆件参考，尺寸与面数以新版图鉴及资产表为准 |

P01–04 为种子与器具，A01–10 为建筑及远景，W01–04 为水工，B01–10 为花与根系，G01–05 为五种手势定型。另有 11 件辅助件，包含轻量花簇、植被、外梯平台和云后神庙。

静态总成适合查看和编辑，保留完整实体薄壳。游戏直接加载单体，合批、实例化、选择曲面和按视角剔除。动态拉花的茎由输入轨迹生成，花头、叶片、垂铃与花蕊环取自 Forma。自定义着色器、声音、抓取和演出在试玩工程内运行。桌面另外执行景深描线，头显仅绘制材质内的描线。光照深度图与水面环境探针在入场时烘焙，动态花朵不会逐帧更新到水面倒影。

## 接入与复现

本地开发使用 Node 24 和 npm。依赖版本由锁文件固定。下面各命令在工程根目录执行。

```sh
npm ci
npm run dev -- --host 127.0.0.1 --port 4185
```

另开终端运行测试或重新导出。

```sh
npm test
node studio/budget.mjs
npm run build
```

修改单个 `.forma` 后执行 `npm run models`，随后执行 `npm run export` 和 `npm run build`。若要从参数重新生成全部源文件，先改 `studio/generate.mjs` 并执行 `npm run generate`。该命令会重写同名源文件，请先保存手工修改。实际几何由 [Forma](https://github.com/wrong-nebula/forma) 0.4.6 通过严格模式编译。用 Blender 5 在后台执行 `studio/blender.py` 可从总成重建原生工程。

```js
import { createGarden } from './src/level.js'
const garden = createGarden({ renderer, camera, style, onPortal })
await garden.load()
await garden.enter('garden')
// 主循环使用秒作为 deltaSeconds 的单位
garden.update(deltaSeconds)
renderer.render(garden.scene, camera)
// 切场时调用 garden.exit()，永久卸载时调用 garden.dispose()
```

共享材质参数在 `config/garden.js`，涵盖纸色、墨色、描线、排线、阴影和风幅。场景装配在 `src/scene/garden.js`。手柄与鼠标采样在 `src/interaction/controls.js`，手势、弧长与植物生命周期在 `src/plants/`，花瓣弹簧在 `src/motion/spring.js`。

## 参考和许可

- 从旧对话确认了[《花开 Bloom · PICO VR 拉花》作品 08129](https://combos.game/play?post_id=340a35654e8631a0b0290b2f0f4ab0af)。核对发布脚本里的指数跟随、方向惯性、曲线标架、1.7 秒开花节奏和风摆后，用新版模型重新实现。没有找到能确认与原网站对应的完整开源工程。
- 花瓣分层响应改编了 [Project Flowerbed 的弹簧更新](https://github.com/meta-quest/ProjectFlowerbed/blob/5d6e917201a6b58de36916d206e48d4960408caf/src/gardening/plant-system.ts)，许可放在 `public/assets/ProjectFlowerbed-LICENSE.txt`。本项目没有使用该项目的美术资源。
- Three.js、字体和弹簧代码的许可随 `portable/` 一并提供。Forma 只在建模阶段调用。

## 验证边界

运行 `node studio/budget.mjs` 查看 14 株植物、672 个单眼视角的负载估算。尚未实测 PICO 的帧率、发热与佩戴舒适度。
