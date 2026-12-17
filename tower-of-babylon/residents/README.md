# 巴别塔 · 空中花园与观星台居民

[37 秒无声实录](previews/Babylon-IV-VI.mp4) · [骨架](previews/Skeleton.jpg) · [动作审看器](previews/Actors.jpg) · [两个关卡的构建命令](../README.md)

第四层以 `10d52aa` 为基线，第六层以 `8eb7eb3` 为基线。构建后打开本目录的 `Actors.html`，可以分别进入两关。

## 试玩与画面

在支持 WebGL 2 的桌面浏览器打开构建后的 HTML。头显请使用可信 HTTPS 下的 WebXR 入口。影片是浏览器固定步长实拍，含自动输入、切镜和特写。无声，960 × 540，24 fps，37 秒，无法用它判断设备渲染帧率。

| 关卡 | 操作 | 场景和单体设计 | 浏览器截图 |
| --- | --- | --- | --- |
| [IV 空中花园](../level04-garden-v2/) | 悬停种子，按住向上或画曲线，停留一秒，松手。再种两株 | [场景](design/IV-scene.png) · [细节](design/IV-parts.png) · [工位](design/IV-parts.svg) · [饰件](design/IV-ornaments.svg) | [悬停](previews/Hover.jpg) · [拉花](previews/Drawing.jpg) · [回应](previews/Relay.jpg) · [盛开](previews/Awakened.jpg) |
| [VI 观星台](../level06-observatory/) | 拖动三环或底部的日月星按钮，使亮点对准菱形标记。解开后可靠近微缩塔 | [场景](design/VI-scene.png) · [细节](design/VI-parts.png) · [工位](design/VI-parts.svg) · [饰件](design/VI-ornaments.svg) | [主桥](previews/L6.jpg) · [对齐](previews/Revelation.jpg) · [微缩世界](previews/Microcosm.jpg) |

## 演出与编辑

动作审看器 `Actors.html` 可切换两段动画、暂停拖动、叠加骨骼、环视，另可单独查看所有工位模型。骨架与蒙皮在 [Blender 工程](rigs/Babylon-Actors.blend) 中可以继续编辑，作业与回应分别对应 Work、Respond。每个模型按自身工作姿态绑定，手持物跟随手腕，动物和步行机使用独立骨链。人物在原地作业，尚未做行走导航、指节抓握或口型。人物的具体工序和站位根据游戏空间做了调整，保留原始角色的服装和工作姿态。

| 楼层 | 人物近景 | 置景 |
| --- | --- | --- |
| IV | [饲养者](previews/AnimalKeeper.jpg)　[耕作者](previews/Cultivator.jpg)　[引水维护者](previews/WaterTender.jpg)　[涉禽看护者](previews/WaderKeeper.jpg) | 谷盘、鸟栖架、育苗棚、育苗床、晾草台和引水轮。灰鸽随托盘联动，另有小羊、两只涉禽和步行机 |
| VI | [记录测量员](previews/Surveyor.jpg)　[机械工匠](previews/Artisan.jpg)　[石匠](previews/Mason.jpg) | 星图仪、齿轮架、石样座、星灯、星幡和望远镜。复用巴别塔原工匠组，按观测、校准与外廊维护安排 |

- `rigs/sources` 是绑定前的 GLB。两关各自的 `src/life` 放入独立可加载的蒙皮与道具 GLB。每层人物和工位分布记录于 `sites.js`，坐标单位为米，Y 向上。运行时只合并静态网格，转轴保留在模型局部坐标。
- `people.js` 管理姿态混合、远近模型切换、夜间补光、工位动画和回收。`relay.js` 用单次绘制向工位传递花粉或星光。两份模块在各自项目中自包含，更新公共逻辑时需同步两份。
- `forma` 存 12 份可单独修改的 Forma-Pipe 源文件。初期按构图和拆件矢量图搭建，补充场景画与单体图后迭代。概念图不参与运行时渲染。
- 第四层沿用项目记录的 [Bloom 08129](https://combos.game/play?post_id=340a35654e8631a0b0290b2f0f4ab0af) 交互节奏和现有 [Project Flowerbed](https://github.com/meta-quest/ProjectFlowerbed) 弹簧模块。本轮未能确认 Bloom 对应的完整开源仓库。新实现的手感来自近手等比位移、远射与鼠标拾取偏差淡出、曲线内部平滑和局部弹性。花头固定于有效输入末端。光环提供停留进度，鼠标移出或失焦会清空。触屏首次接触时提供反馈。
- 旧模型目录下的建筑总成与图鉴保留原版。新增角色和道具在游戏加载时接入，不会出现在旧静态总成里。各关仍可由宿主通过原生命周期接口接入。

## 测试记录

在无外网浏览器中从本地文件启动。下表取自运行时单视角渲染统计，未覆盖所有视角、双眼负载、真实设备延迟或持续温升。

| 状态 | 三角面 | 绘制调用 |
| --- | ---: | ---: |
| 花园入口 | 116,112 | 62 |
| 第三株完成并唤醒花园 | 132,716 | 74 |
| 连续拉花 32 次，保留最近 14 株 | 140,560 | 95 |
| 观星台主桥 | 134,366 | 29 |
| 微缩塔显现 | 145,338 | 27 |

[关卡输入与动作采样](checks/game.json) · [压力和进出测试](checks/repeat.json) · [11 套绑定的动画位移](checks/rigs.json) · [Blender 回读](checks/blender.json) · [23 件 GLB 校验](checks/glb.json) · [Forma 闭合件](checks/parts.txt) · [第四层测试](checks/testsIV.txt) · [第六层测试](checks/testsVI.txt)

第四层在 14、22、32 次后均保持 89 份几何体、13 张纹理。回归测试覆盖 30、72、120 Hz 模拟输入、左右控制器、悬停清理和误触收回。桌面视角在一次拖动末端测得花头锚点与光标投影偏差小于 0.01 像素。该数据是程序坐标比对，无法反映物理显示延迟。PICO 仍需验证双眼 72 Hz、坐姿伸手距离、震动与丢失追踪后的恢复。

## 本地复现

运行试玩只需 Node.js 24。从 `tower-of-babylon` 执行 `npm run residents:setup`、`npm run residents:test`、`npm run residents:build`。各关卡的 `src/life` 已包含可加载的最终 GLB。

如需修改模型，从本目录 `tower-of-babylon/residents` 执行以下命令。生成器会覆盖同名文件，修改前请保留手工编辑的模型。

```sh
node studio/actors.mjs
python3 studio/stations.py
node studio/assets.mjs
npm --prefix .. run residents:build
```

- `studio/actors.mjs` 生成绑定、动作和远景索引。需要 Blender 5 的可编辑副本时，执行 `blender --background --python studio/blender.py`，导入后回读骨架、顶点组和 NLA 轨道。
- `studio/stations.py` 调用锁定的 Forma 0.4.6 严格模式生成道具。源文件和工位造型见 [forma](forma/) 与 [design](design/)。
- 可选的浏览器回归脚本需安装 Playwright 和 Chromium。设置 `PLAYWRIGHT` 为 Playwright 模块路径、`PW_EXE` 为 Chromium 路径，或使用默认安装。执行 `node studio/play.cjs` 复现两关操作，`node studio/audit.cjs` 检查重复种植与进出，`node studio/portraits.cjs` 拍摄近景。这些脚本会更新本地的截图或测试记录。
- 录像由 `studio/reel.cjs` 输出逐帧画面，`studio/film.swift` 在 macOS 编码。仓库中的预览降低了分辨率与码率，便于在线查看。构建产物、依赖及中间帧不入库。
