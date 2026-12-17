# 巴别塔 VI · 观星台

记录测量员、机械工匠和石匠分布在观星台的三个工位，星环会带动仪表与人物回应。[角色、动画与工位](../residents/) · [实拍画面](../residents/previews/L6.jpg)

## 关卡试玩

在本目录使用 Node.js 24 执行以下命令，生成独立关卡与离线试玩文件。

```sh
npm ci
npm run game
npm run preview:game
```

打开 [本机试玩页](http://127.0.0.1:4196/play.html)，或用浏览器打开构建生成的 `Play-VI.html` 离线游玩「拨动星辰」。拖动实体圆环，或左右滑动底部的星盘。把日月星三枚光点移到各自的顶部菱形，松手让星象归位。左下角可以前往塔外长阶。

[玩法、VR 和接入说明](./docs/GAME.md) · [白昼](./previews/bridge.jpg) · [黄昏](./previews/dusk.jpg) · [星球显现](./previews/aligned.jpg) · [近看微缩塔](./previews/lens.jpg)

开发入口为 play.html，运行 npm run game 更新游戏构建。下方的模型查看器和目录保留原有功能。

## 查看

执行 `npm run build` 和 `npm run catalog` 生成查看器和目录，然后打开 `Observatory.html`。需要浏览器支持 WebGL 2，首次打开不依赖服务器。左键或单指拖动环绕，滚轮或双指缩放，右键拖动平移。下方八个机位切换构图。选择「塔中世界」可检查内杆收回后的微缩城邦，选择「初见」回到未显现状态。右上方下拉框可单独检查每一个零件。Catalog.html 是带编号和缩略图的目录，需保留目录结构。

## 资产

| 文件 | 用途 | 三角面 |
|---|---|---:|
| models/Babylon-VI.blend | 已分组的 Blender 5.0.1 工程，8 个集合、4 台相机、298 个独立网格 | 148168 |
| models/Babylon-VI.glb | 带远景和微缩世界的完整显现状态 | 148168 |
| models/Arrival.glb | 初始空心状态，不带天空 | 114592 |
| models/Observatory.glb | 近景建筑与天球仪，包含微缩世界 | 131524 |
| models/Armillary.glb | 机械总成及球心 | 59068 |
| models/Portal.glb | 完整入口，已移回局部原点 | 14740 |
| models/Sky.glb | 日月、行星、轨迹、陨石、远景岛 | 16644 |

以上是不同用途的导出。合成时使用一份完整总装即可。若采用 Arrival 或 Observatory，可另加一份 Sky。GLB 和 Blender 保留网格及顶点色，使用支持 COLOR_0 的材质。纸面排线、云海、阴影和昼夜调色在 Three.js 查看器里计算。游戏层在 src/game 中独立实现了三环联动、导航、门区事件与 XR 操作。

原始 52 个编号并非 52 个同时放置的物件。Gallery 是附加的环廊地坪。A07 平栏与 C12 日轮出口作为备选件。外阶 A01 自带随坡度变化的扶手。A02 门墙与 D08 浮雕、D11 门环、D12 旗帜在 Portal 中合并装配。A04 包含 A03，C11 包含 C05–08。蓝釉星环 B07 的装饰分为 24 件 B13。预览中的太阳与月球饰件为可读性适当放大。外阶共 30 级，留出与主塔的接缝，未复制其他楼层。微缩塔按原塔轮廓重新建造。

## 编辑与装配

- models/ 下的 53 份 .forma 可直接编辑。单位为米，Z 向上，入口位于 −Y。src/models/ 为对应的 Forma 原始 GLB，保留实体和材质。docs/names.json 按编号查中文名。
- studio/generate.mjs 保存参数、弧线和分件配方，仅写出 Forma-Pipe。运行 npm run generate 会覆盖同名 .forma，手改源文件后请保留副本，或把修改同步到配方。
- 在 Node.js 22 或 24 下执行 npm ci。手改 .forma 后依次运行 npm run models、npm run assemble、npm run build、npm test。从配方全量重建可用 npm run all，然后执行 npm test。建模引擎为 forma-3d 0.4.6，CLI 使用 eval --strict --scene。离线查看器把所有模型内联，因此 Vite 会提示单个文件较大。
- studio/assemble.mjs 只读入真实的 Forma 网格做分组和定位。Three.js 坐标为 (x,z,−y)。台面原点位于圆心，中心盘直径 12 m，外环直径 28 m，三桥中心线长度 5 m。天球仪五个节点 Meridian、Stars、Sun、Moon、Index 共用 (0,3.5,0)。转环沿局部 Y 轴旋转。B04_Rod 的局部 X 缩放从 1 变至 0.13 表示内杆收回。大小齿轮 36 / 12 齿，中心距 0.4 m。Microcosm 为显现组合。
- Blender 另行重建使用 blender --background --factory-startup --python-exit-code 1 --python studio/blender.py。重建会覆盖交接版 .blend，另存美术修改。建议在 Blender 实体模式选择顶点色查看。
- studio/review.cjs 和 studio/smoke.cjs 供开发时使用，可通过 PW_LIB、PW_EXE 指向本机 Playwright 与 Chromium。运行 node studio/review.cjs catalog 更新单件缩略图，运行 node studio/review.cjs 0 1 2 3 4 5 6 7 刷新场景视图。npm run catalog 重建目录，node studio/smoke.cjs 检查链接和查看器。

## 验证边界

docs/forma-report.json 记录 Forma 封闭实体数量、校验结果、哈希和展开后的三角面数。docs/assembly.json 记录总装。所有 59 个 GLB 都通过 glTF 校验，0 错误、0 警告。npm test 检查面数、网格、门洞、三桥 399 个采样点和轴位。已在本地 Chromium 软件 WebGL 环境检查 8 个场景和 53 个模块，Blender 回读独立网格和顶点色。桌面全景通过分批合并绘制，主视图统计为 4–8 次调用，包含天空背景与描线，不包含切换状态时的阴影烘焙。原始 GLB 保留分件，直接加载的绘制次数较高。尚未验证 PICO 实机性能、机关全行程碰撞及坐姿可达性。
