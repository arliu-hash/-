# 巴别塔 · 借日

下载此分支并解压，使用支持 WebGL 2 的桌面浏览器打开 [开始登塔](五层联动/试玩/开始登塔.html)。请保留同级「塔」目录。试玩资源已内嵌，无需启动服务器。

![五层联动试玩](五层联动/output/playwright/cover.jpg)

按 G 带路，E 互动，Esc 打开塔图。自由漫游可单独选层，进度与主线分开。[游玩说明](五层联动/试玩/游玩说明.txt) · [项目结构和实机预览](五层联动/README.md)

## 从源码构建

在本目录使用 Node.js 24 和 Python 3。构建过程会写入第一层的中间预览和五层联动的场景包。

```sh
npm ci --prefix 第一层-黄巾旅人
npm ci --prefix 第四层空中花园/level04-garden-v2
python3 五层联动/制作/build.py
python3 五层联动/制作/package.py
```

端到端测试需要 Playwright 和 Chromium。在本目录安装 Playwright 后进入五层联动/制作，执行 `node test.cjs through.test`。可通过 CHROME_EXECUTABLE 指定浏览器。

## 素材

整合本项目的黄巾旅人、巨人城外远景、居住层、石屑与余响、空中花园和借日之室。Three.js、Meshoptimizer、Fell 字体及 Project Flowerbed 的许可随[试玩资源](五层联动/试玩/塔)保留。
