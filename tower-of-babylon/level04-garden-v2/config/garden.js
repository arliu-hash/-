// 单位为米。颜色输入统一为 sRGB，方便和开场编辑器交换参数。
export const palette = {
  paper: '#F5EBD8',
  ink: '#493A32',
  outline: 1,
  hatch: 1,
  shadow: '#93839E',
  wind: 1,
}
export const limits = {
  plants: 14,
  points: 88,
  step: 0.038,
  minLength: 0.212,
  hold: 1,
  show: 12,
  radius: 11.6,
}
export const pond = { x: 0, z: 1.15, r: 2.15 }
export const entry = { x: 0, z: 4.65 },
  south = 7.7,
  north = -9.65

// 同一张布局表负责模型和种植面，北侧保留通往云海的开口。
export function terraceHeight(quadrant, half) {
  return quadrant === 1 ? 2 : quadrant === 2 ? (half === 0 ? 1 : 2) : 3
}
