# 巴别塔 VI · 拨动星辰

## 试玩

在关卡目录运行 `npm ci` 和 `npm run game`，再双击生成的 `Play-VI.html`，即可在支持 WebGL 2 的桌面浏览器中离线游玩。模型、材质、星图和玩法都已内嵌，钟声由浏览器合成。默认从天桥上开始。网页地址末尾加 `#stair` 可从塔外起步。

1. 拖动黄铜日环，看天色转向黄昏。沿环绕圈可以连续转动，甩动后松手会带惯性。也可以左右拖动屏幕下方的日轮。
2. 让光点与星盘顶部的菱形重合，松手听到归位的钟声。月环控制月升，星环带动星空。三个环的顺序不限，已归位的环仍能重新拨动。
3. 三环都归位后，轴杆收回，内环从空心展开。点击「靠近微缩塔」观察星球，再拨一次星环。远景会倾斜，地面和相机不会随它翻转。
4. 从外阶和观星台往返时会保留当前进度。打开右上角观星手册可重新开始。刷新网页会开始新一局。

| 操作 | 控制 |
| --- | --- |
| 鼠标与触摸 | 沿实体环拖动，或左右拖动下方星盘。轻点可向目标走一格 |
| 桌面 | WASD 行走，拖空处环视，右键拖动可从环上环视，滚轮调视野，双击有效台面移动 |
| 键盘 | 1、2、3 选环，左右方向键拨动，空格单步，F 回到天桥或观察微缩塔，H 收起或恢复界面 |
| 触屏 | 拖空处环视，双点有效台面移动，底角按钮往返外阶和天桥、重置视角 |
| VR | 左右手柄指向实体环，按住扳机沿圆环拖动，或按住扳机左右滑动近手星盘。对齐后松手 |
| VR 移动 | 握把键按住选地，青色落点可传送。摇杆左右转 30°，前后切换外阶、桥面和近景站位 |

## 运行和接入

使用 Node.js 22 或 24。在本目录运行 `npm ci` 后，`npm run dev` 开发页路径为 `/play.html`。`npm run game` 同时生成可部署的 `dist-game/` 和内嵌版 `Play-VI.html`。运行 `npm run preview:game` 后打开 [本机试玩](http://127.0.0.1:4196/play.html)。旧版模型查看器继续通过 `npm run build` 构建。

头显需要能访问的安全上下文、WebXR immersive-vr 和 local-floor。将 `dist-game/` 放到受信任的 HTTPS 站点，再在头显打开 `play.html`。开发时也可用已配对的 ADB 执行 `adb reverse tcp:4196 tcp:4196`，再在头显浏览器访问 `http://localhost:4196/play.html`。识别到支持的会话后才显示「进入 VR」。本机地址默认只对本机开放。

### 主工程调用示例

```js
import { createObservatory } from './src/game/level.js'
const vi = createObservatory({
  renderer,
  camera,
  onPortal: side => console.log(side),
  onEvent: (type, id) => console.log(type, id),
})
await vi.load()
vi.enter('stair')
// 在宿主已有的渲染循环中执行，dt 为秒
function frameVI(dt) {
  vi.update(dt)
  vi.draw()
}
// 离开后可再次 enter，保持当前谜题状态
function leaveVI() {
  vi.exit()
}
// 永久卸载时调用 vi.dispose()
```

- `onPortal` 发出 `exterior` 或 `observatory`，由宿主决定是否换层。当前独立版只衔接本层的门内和门外。共享渲染器、透视相机和 XR 会话，宿主负责尺寸和动画循环。宿主场景已经结束绘制后再进入本层。
- `onEvent` 的 `lock` 附带环编号 0、1、2，`reveal` 每局仅发一次。可选参数 `deck` 接收包含三个 `data-wheel` 按钮的 DOM 容器。内嵌版 HUD 和全屏、手册、会话启动逻辑在 `main.js`。
- `mechanism.js` 管角速度、吸附容差和显现时序。`arc.js` 根据拾取射线和环平面计算角差。`input.js`、`xr.js`、`instruments.js` 分别管理桌面与触屏、手柄、VR 星盘。`travel.js` 保存可走区域与机位。
- `world.js` 直接读取 Forma 总装 `models/Babylon-VI.glb`，按固定件、运动转轴和天体分批。修改零件后需更新总装再运行 `npm run game`。不要更改转轴名称。`shaders.js` 控制纸面、昼夜、星轨与高光。`sound.js` 合成声音。
- `vi.pause(true)` 暂停，`vi.pause(false)` 继续，`vi.restart()` 重新开局。退出时恢复宿主相机和手柄父节点。退出不会关闭宿主 XR 会话。

## 回归测试

- `npm test` 校验所有模型，`npm run test:game` 校验惯性、两圈连续拖动、归位与重玩、楼梯和桥面、双手及断连。
- 构建后用本地 Playwright 与 Chromium 执行 `node studio/playtest.cjs` 和 `node studio/playtest.cjs touch`。前者直接拖动三条实体环，后者输入触屏事件操作星盘。截图写入 `previews/`。可用 `PW_LIB` 指向已安装的 playwright 目录，`PW_EXE` 指向 Chromium 可执行文件。
- `node studio/session-check.cjs` 模拟眼高 1.16 m 和 1.69 m 的手柄输入及单相机渲染，检查近手星盘、关卡重入与资源计数。它不模拟 PICO 镜片、跟踪延迟或真实双目 GPU 负载。
- 桌面 Chromium 软件 WebGL 实测，初始桥面 131,240 三角面、19 次绘制，三环归位后桥面 142,212 三角面、17 次绘制。实体环拾取标记、远景裁剪和视角会改变统计。桌面用深度描线，XR 跳过全屏描线并简化投影采样。测试版可在控制台调用 `window.observatory()` 查看角度、状态及绘制计数。
- 仍需 PICO 实机验证 72 Hz、双目清晰度、手柄振动、身体实际可达范围及长时间运行。
