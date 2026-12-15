# Tower of Babylon

V24 · Three.js 互动网页。包含沙土脚印、悬浮石块、凿石、人物特写、商队分镜、旁白及环境音。

在本目录使用 Node.js 24 和 npm 运行

```sh
npm run setup
npm run dev
```

浏览器打开终端显示的地址，点击页面启用音频，向上滚动探索。

运行 `npm run build` 后，将 `scene01/dist` 整个目录部署到静态网站。两个场景需要同源。

- `scene01` 包含主页面、01A、01B、01C 人物特写、音频和滚动控制。
- `caravan` 包含 02A 的三维场景、分镜和着色器。修改后重新运行开发或构建命令。`scene01/public/caravan` 是自动生成目录。
- `scene01/input` 和 `scene01/tools` 保存模型输入和可选的素材处理工具。运行网页无需 Python。

## 第六层 · 拨动星辰

[观星台](./level06-observatory/README.md) 是独立的 Three.js / WebXR 关卡。进入 `level06-observatory` 目录，依次执行 `npm ci`、`npm run game` 和 `npm run preview:game`，在浏览器打开 [本机试玩页](http://127.0.0.1:4196/play.html)。关卡沿用独立构建，不影响开场和商队的启动流程。

[玩法与接入](./level06-observatory/docs/GAME.md) · [初始画面](./level06-observatory/previews/bridge.jpg) · [三环归位](./level06-observatory/previews/aligned.jpg)
