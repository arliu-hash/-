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

## 第四层与第六层 · 独立试玩

在当前目录执行以下命令。仅安装两个关卡的依赖，不改变开场与商队的构建方式。

```sh
npm run residents:setup
npm run residents:test
npm run residents:build
```

用桌面浏览器打开生成的 `residents/Actors.html`，可查看骨架、切换动作、逐帧检查并进入任一关卡。也可以分别打开 `level04-garden-v2/portable/index.html` 和 `level06-observatory/Play-VI.html`。头显测试需可信 HTTPS 环境。

[人物、工位与复现说明](./residents/) · [37 秒游戏录像](./residents/previews/Babylon-IV-VI.mp4)

### 第四层 · 空中花园

[空中花园](./level04-garden-v2/) 支持全局拉花。按住鼠标左键或手柄扳机，从居民衣袖、池水、地面、种子或空中拉出一条曲线。松手后花朵停留 2.5 秒再沿原路收回，第三株会唤醒花园。按 E 打开[渲染调节](./atelier/)。

### 第六层 · 拨动星辰

[观星台](./level06-observatory/README.md) 是独立的 Three.js / WebXR 关卡。进入 `level06-observatory` 目录，依次执行 `npm ci`、`npm run game` 和 `npm run preview:game`，在浏览器打开 [本机试玩页](http://127.0.0.1:4196/play.html)。关卡沿用独立构建，不影响开场和商队的启动流程。

[玩法与接入](./level06-observatory/docs/GAME.md) · [初始画面](./residents/previews/L6.jpg) · [三环归位](./residents/previews/Revelation.jpg)
