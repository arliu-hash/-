# 项目分工和模型接入

| 改动目标 | 维护入口 | 验证方式 |
|---|---|---|
| 环塔、门楼、坡道 | [塔体生成器](../assets/tower/Studio/tower.py) | 重建时自动检查拱洞和坡道 |
| 三个角色、装备 | [角色生成器](../assets/guild/Studio/guild.py) | 检查单人和组合模型，特别是道具与手部接触 |
| 场景加载、精度切换 | [运行时模型索引](../src/models.mjs) | npm run check |
| 漫画预览 | 各模块的 Studio/viewer.js 与 template.html | 在生成的 HTML 中切换视角和精度 |
| 资源预算与比例 | [自动校验](../tools/check-models.mjs) | npm test |

## Three.js 接入示例

从项目根目录提供静态服务，并由构建器或 import map 解析 three。以下代码假设已有 scene 实例。

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { loadModel } from './src/models.mjs'

const loader = new GLTFLoader()
const tower = await loadModel(loader, 'tower', 'mobile')
scene.add(tower)
const artisan = await loadModel(loader, 'artisan', 'mobile')
artisan.position.set(0, 0, 64) // 正门外的临时测试点，实际落点由关卡配置决定
scene.add(artisan)
```

可用 ID 为 tower、guild、artisan、mason、surveyor。默认精度 full，移动端显式传 mobile。组合模型 guild 已包含三人，请按场景选择组合或单人加载。加载器保留原始材质，漫画着色由预览层单独实现。

## 交接规则

Python 生成器写入两档 Forma，Forma CLI 输出 GLB，移动版再按模块合批。两种精度共享人物脚底和塔体原点。塔体源文件用米，人物源文件用厘米，导出的 GLB 均为米。不要在游戏里再做百分之一缩放。

建模改动只重生成负责的模块。提交生成器、Forma 和 GLB 后运行 npm test。新增模型时同步补充运行时路径、合批数量与尺寸测试。预览截图需要手动更新。游戏逻辑和关卡布局放在 src 下，避免写入生成器或内嵌网页。
