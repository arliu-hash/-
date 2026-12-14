# 巴别塔 · 第四层工匠志

用支持 WebGL 2 的浏览器直接打开 **Guild.html**。页面内嵌模型、Three.js 和 GLSL 着色器，可离线运行。上方选择全员或单人，底部切换原画、侧面、反面、斜俯、面部和装备视角。全员模式的预设角度会让三人各自在原地转向，以免互相遮挡。单人模式可近看五官和配件。点击右上角精度按钮可切换精细版与轻量版，图层面板可分组显示服装、工具等部件。存图会导出无界面的 PNG。

## 模型及源文件

| 基础文件名 | 角色 | 高度（含头饰） | 精细版构件 | 精细版三角面 | 移动版三角面 |
|---|---|---:|---:|---:|---:|
| Artisan | 机械工匠 | 1.779 m | 350 | 29,960 | 16,740 |
| Mason | 石匠 | 1.852 m | 390 | 32,300 | 19,864 |
| Surveyor | 记录测量员 | 1.855 m | 205 | 17,746 | 10,360 |
| Guild | 三人组合 | 1.855 m | 945 | 80,006 | 46,964 |

- 直接导入 Guild.glb 可得到三人并排的场景，三个顶层节点可分别移动。Guild-VR.glb 是对应的移动版。单人 GLB 使用相同的脚底高度，原点在角色脚下，Y 轴朝上，单位米。从 +Z 看向原点对应参考图构图。石匠的机械背架朝向镜头。
- 三个单人文件均有 .forma、.glb、-VR.forma 和 -VR.glb 四种。精细版保留独立节点，可在 Blender 等软件中逐件调整。如果多个实例共享网格，编辑顶点前可先将目标网格设为单用户。
- 移动版减少了曲面细分与小型装饰，按身体、衣服、面部、头饰、挂具和工具合为每人 6 个网格。请保留 COLOR_0 顶点色。模型可供移动 VR 项目导入，尚未进行头显帧率测试。
- 三人均为静态造型。头发、衣褶、机械臂、仪表均为立体几何。未制作骨骼、蒙皮、动作或机械运动约束。尺寸、被遮挡的身体与背面细节根据单张参考图推定。服装下方仅构造支撑姿态所需的身体部分。构件之间保留装配交叠。
- 漫画分色、投影、描边和纸张颗粒由 Studio/viewer.js 实现，普通 GLB 查看器仅显示模型基本材质与颜色。Guild.jpg、Views.jpg、Faces.jpg 来自实际 Three.js 预览。

## 修改和重建

原版 forma-3d 0.4.6 在 Node.js 中执行 Forma-Pipe。源文件采用厘米和 Z 轴朝上的坐标，导出时引擎自动换算为 glTF 坐标。保留目录结构，在本文件夹内运行以下命令。仅查看不需要安装。

```sh
npm --prefix ../.. ci
npm run build
```

build 读取六份现有 .forma，按 --strict --scene 导出 GLB，执行合批、格式校验与组合场景装配，并重新生成离线查看器。只需导出单个角色时可以运行以下命令。

```sh
npx --prefix ../.. forma eval --strict --scene --out Custom.glb Artisan.forma
```

参数化建模程序位于 Studio/guild.py。修改 artisan、mason 或 scribe 可调整角色，head、limb、loft 等函数控制共用轮廓。需要 Python 3 和 Node.js。以下两条命令会重写源文件、模型与查看器，若手动编辑过 .forma 请先另存。

```sh
npm run generate
npm run build
```

Studio/pack.mjs 负责按模块合批，Studio/lineup.mjs 将三人组成同一场景，Studio/bundle.mjs 打包离线网页。已在 Node.js 24 环境重建。六份单人源文件通过 Forma 严格模式，八份交付 GLB 经 Khronos glTF Validator 校验均为零错误、零警告。Three.js 授权见 Studio/Three-LICENSE.txt。
