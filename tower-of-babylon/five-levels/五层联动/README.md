# 巴别塔 · 借日

[开始登塔](试玩/开始登塔.html)　｜　[操作与路线](试玩/游玩说明.txt)

![实机标题](output/playwright/cover.jpg)

这是独立的桌面 WebGL 2 试玩版。整个「试玩」目录可离线复制，存档留在本机浏览器。第一层使用黄巾旅人的场景和巨人城外版的静态远景，沿阶可切换视角。后四层采用第一人称。花园与工坊的进度共用一份存档。

| 庭院 | 工坊 |
|---|---|
| ![取水](output/playwright/water.jpg) | ![落锤](output/playwright/hammer.jpg) |
| [花园池面](output/playwright/newstamp.jpg) | [点亮浮雕](output/playwright/finalFresco.jpg) |

## 实现

- 试玩/塔/game.js 管理标题、存档、切场、输入、塔图和音效。以同一页面中的一个场景容器按需装载各层，换层时卸载原容器。升降台采用短动画与章节过场，五层没有合并为一个连续的三维模型。
- 制作/build.py 以工作区内五个项目及原依赖为输入，只在临时副本中注入各层适配逻辑。运行 python3 制作/build.py 会生成或覆盖试玩/塔中的数字场景包及许可文件。传入 1 至 5 的数字可只重建指定楼层。网页入口、过场插画、game.js、game.css 直接维护。
- 主线只在抵达和完成交互时存档。已点灯芯、已完成工序、已开花次数和已解锁楼层可以恢复。进行中的手势、精确位置和镜头不保存。自由漫游使用独立临时状态。
- 头显版本仍保留在各层原工程，整合版使用桌面交互。第二层的十站可通过场景内的十站体验进入。第一层的巨人是带云雾的固定远景，完整的运输大厅未单独开放。
- 在本机制作目录下运行 node test.cjs through.test 可以复测连续主线。craft.test 覆盖完整锻造及刷新续玩。back.test、handle.test、regression.test 通过指定进度检查回访、升降及归日边界。测试使用本机已安装的 Playwright 与 Chromium，截图在 output/playwright 下。
