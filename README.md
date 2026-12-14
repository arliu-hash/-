# 巴别塔 · Babel

当前仓库包含游戏的三维资产、建模源文件和 Three.js 预览工具。游戏运行时尚未选定。

| 模块 | 精细模型 | 移动模型 | 说明 |
| --- | --- | --- | --- |
| 环塔 | [Babel.glb](assets/tower/Babel.glb) | [Babel-VR.glb](assets/tower/Babel-VR.glb) | [坡道与拱廊](assets/tower/README.md) |
| 第四层工匠 | [Guild.glb](assets/guild/Guild.glb) | [Guild-VR.glb](assets/guild/Guild-VR.glb) | [单人模型与装备](assets/guild/README.md) |

GLB 可直接导入引擎。单位为米，Y 轴向上。人物保持静态姿势，碰撞、骨骼和导航需在后续开发中配置。

## 首次运行

使用 Node.js 24，在仓库根目录运行以下命令。

```sh
npm ci
npm test
```

测试会读取已提交的 Forma 文件、重建 GLB 并检查差异。请在干净的工作区运行，重建会覆盖同名模型。完成后在浏览器打开 assets/tower/Babel.html 和 assets/guild/Guild.html。离线页面由构建生成，无需提交。

## 协作约定

- 从最新 main 建立短分支，例如 git switch -c art/mason-belt。提交后通过拉取请求合并，附修改说明、验证结果和涉及画面的前后对照。
- 建模优先编辑对应模块 Studio 下的 Python 生成器。使用 Python 3，在根目录执行 npm --prefix assets/guild run generate 或 npm --prefix assets/tower run generate。此操作会覆盖该模块的 .forma，手工编辑前先协调源文件归属。
- 执行 npm run build 后将源文件和对应 GLB 一起暂存，提交后运行 npm test。遇到二进制冲突，先合并建模源码，再重建产物。
- 预览着色器位于各模块的 Studio/viewer.js。提交前同时查看精细版与轻量版，检查移动端面数、比例和穿模。
- 避免提交密钥、个人配置、依赖目录和临时导出包。新增外部素材时记录来源及使用许可。

![第四层角色](assets/guild/Guild.jpg)

## 开发入口

[目录分工与加载示例](docs/architecture.md) · [模型索引](src/models.mjs) · [自动校验](tools/check-models.mjs)
