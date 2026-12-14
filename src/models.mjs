// 运行时唯一的模型路径表。URL 相对当前模块解析，不依赖页面所在目录。
// Y 轴向上，单位米。guild 是三人组合，避免同时加载组合和单人造成重复。
const entries = {
  tower: ['tower/Babel', '巴别塔', 7],
  guild: ['guild/Guild', '第四层全员', 18],
  artisan: ['guild/Artisan', '机械工匠', 6],
  mason: ['guild/Mason', '石匠', 6],
  surveyor: ['guild/Surveyor', '记录测量员', 6]
}

export const models = Object.freeze(Object.fromEntries(
  Object.entries(entries).map(([id, [stem, label, mobileMeshes]]) => [
    id, Object.freeze({ label, mobileMeshes,
      full: new URL('../assets/' + stem + '.glb', import.meta.url).href,
      mobile: new URL('../assets/' + stem + '-VR.glb', import.meta.url).href
    })
  ])
))

// 注入项目已有的 GLTFLoader，避免强制创建第二个渲染器或覆盖材质。
export async function loadModel(loader, id, quality = 'full') {
  if (!Object.hasOwn(models, id)) throw new RangeError('未知模型 ' + id)
  if (!['full', 'mobile'].includes(quality)) throw new RangeError('未知精度 ' + quality)
  const {scene} = await loader.loadAsync(models[id][quality])
  scene.userData.assetId = id
  return scene
}
