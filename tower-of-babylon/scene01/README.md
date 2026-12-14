# Tower of Babylon · 01 沙土与时间

使用 Node.js 22 或 24，浏览器需支持 WebGL 2。在此目录运行

    npm ci
    npm run dev

生产构建使用 `npm run build`。将 dist 目录作为网站根目录，通过 HTTP 提供服务。

默认从 01C 开始。在画面内移动鼠标留下鞋印。滚轮向上经过 01B，抵达 01A。手机上轻触落印，向下拖动探看上方。可在右上角直接定位、调参、暂停或保存画布 PNG。暂停时仍可改变取景。

## 来源与实现

- 02A 的 ink.js、field.js 和 main.js 提供排线、风动函数、纸纹、参数、面板和阻尼算法。Cross-hatch I 的 MIT 许可见 public/assets/LICENSE-sketch.txt。
- input 保存原始 walk-hero.glb 与标题透明图。可选安装 numpy、scipy、pillow 后，在工程根目录执行 python tools/bake.py 重建左右脚接触纹理与标题距离场。日常运行无需 Python。
- src/main.js 管理连续网格、射线拾取、相机、40 枚脚印的循环池及接触图。src/soil.glsl 通过距离场和屏幕空间导数模拟局部雕刻，脚印和标题共用 erosion。地层与地表共用一张网格。碎石为着色器绘制的浅浮雕。
- 录屏采用浏览器实际 WebGL 画布，固定步长 100 ms。截图包含页面交互控件。
