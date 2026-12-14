# 巴别塔 · The Meridian

直接用支持 WebGL 2 的浏览器打开 **Babel.html**。模型、Three.js 和着色器都在文件内，可离线使用。拖动旋转、滚轮缩放、右键平移，触屏可用双指缩放。右上角显示当前精度，点击可切换。图层面板可单独隐藏七组建筑。底栏提供六个机位和自动旋转，存图会导出不含界面的 PNG。

## 模型选择

| 文件 | 组成 | 三角面 | 适用场景 |
|---|---|---:|---|
| Babel.glb | 1,887 个具名构件，按模块、塔圈和开间组织 | 80,160 | 精细编辑、近景渲染 |
| Babel-VR.glb | 7 个网格，各 1 个图元，1 个共用材质 | 51,398 | 移动端与 VR 引擎导入 |
| Babel.forma / Babel-VR.forma | 完整的 Forma-Pipe 文本，分别对应以上两种精度 | | 独立修改构件和轮廓 |
| Babel.png / Views.jpg | 实际 Three.js 渲染 | | 正视预览、六机位对照 |

两个 GLB 均为 glTF 2.0，Y 向上，单位为米，正门朝 +Z。整体约 114.38 × 120.46 × 118.97 米（X、Y、Z），岩基最低点为 Y = −2.42。原图没有标尺，尺寸、背面、内庭和楼层纵深由参考图推定。建筑定位为外观与拱廊观察资产，小楼的门窗有独立装饰件，不含室内装修、碰撞体或导航网格。

## 结构与编辑

- 主坡道 Via 是一整块厚 0.68 米的螺旋楼板。它绕中庭上升 5.5 圈，每圈升高 19 米，外缘半径从 52 米收至约 17.63 米。西侧另设反向入塔引桥。外墙、内廊和第二道柱廊共用楼面高程。
- 外拱门用拱形内轮廓与斜顶外轮廓形成非凸截面，再沿墙厚挤出。拱下没有封面，拱肩、内壁和拱腹均有实体几何。塔冠圆窗采用带内孔截面的挤出体。
- 分组依次为 00_Terrain 岩基、01_Via 道路、02_Arcades 外廊、03_Galleries 内廊、04_City 聚落、05_Meridian 日轮门、06_Zenith 塔冠。精细 GLB 中标准构件可能共享几何数据，可单独变换。若在 Blender 中只改一个副本的顶点，请先将其网格数据设为单用户。
- 移动版缩减曲线细分、穹顶和次要线脚，并按模块合批。导入时请保留 COLOR_0 顶点色。7 个图元对应常规单眼单遍最多 7 次建筑绘制，阴影、立体渲染与后处理开销另计。合批以减少提交次数为目标，展开实例会增加顶点数。未在实体头显测量帧率。
- 原生 GLB 保留基础材质或顶点色。漫画效果由 Studio/viewer.js 的 GLSL 实现，包含静态光源深度图、分段明暗、冷暖阴影、石墙分缝和屏幕空间轮廓线。HTML 内嵌两份合批模型，精细模式与 Babel.glb 保持相同三角面。普通 GLB 查看器不会加载这套 Shader。

## 重建与验证

使用原版 [forma-3d 0.4.6](https://www.npmjs.com/package/forma-3d/v/0.4.6) 的 CLI。项目资料见 [原仓库入口](https://github.com/wrong-nebula/forma)，该入口的当前代码使用 Sculta 命名。安装依赖后可在 node_modules/forma-3d/ 下查阅 README.md、SKILL.md、AGENTS.md、docs/reference/language-and-formats.md。

在包含 package.json 的文件夹内运行，已用 Node.js 24 验证。仅查看交付文件无需安装任何依赖。

```sh
npm --prefix ../.. ci
npm run build
```

build 读取现有的两个 .forma，按严格模式执行，覆盖两个 GLB 和 HTML。单独导出精细模型可运行以下命令。

```sh
npx --prefix ../.. forma eval --strict --scene --out Custom.glb < Babel.forma
```

如需批量改变开间数、拱形、色板或聚落，编辑 Studio/tower.py，再运行以下命令。generate 需要 Python 3，会重写两个 .forma，请先留存对源文件的手工改动。入口、塔冠和射线验证取样按本版尺寸定位，大幅改变层数、半径或层高时也需调整这些参数。Forma-Pipe 单次列表推导上限为 512 项。

```sh
npm run generate
npm run build
```

Studio/check.mjs 对两份合批前的场景逐件检查。243 个拱口和 2 个圆窗分别用一条射线穿过开口、另一条确认上方实体。另沿主坡道取 1,101 个路面样点，在距外缘 2.25、2.75、3.25 米的三条线上检查净空。此检查不替代人物碰撞或通行仿真。默认两份源文件均通过 Forma 严格模式，交付的两个 GLB 均通过 Khronos glTF Validator，零错误、零警告。各构件独立封闭，连接处允许相互嵌入，未做整塔布尔并集。

Studio/pack.mjs 负责合批及格式校验，Studio/bundle.mjs 将 Three.js、模型和着色器打包到离线页面。Three.js 授权信息见 Studio/Three-LICENSE.txt。
