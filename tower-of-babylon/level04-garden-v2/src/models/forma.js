import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { prepareModel } from './pack.js'
// 图鉴单独载入全部构件。主场景不重复带入已嵌在总成里的零件。
const files = import.meta.glob(['./*.glb', '!./{A03,A04,W04}.glb'], {
  query: '?url&inline',
  import: 'default',
  eager: true,
})
export async function formaModels() {
  const loader = new GLTFLoader()
  return Object.fromEntries(
    await Promise.all(
      Object.entries(files).map(async ([path, url]) => {
        const id = path.slice(2, -4)
        return [id, prepareModel((await loader.loadAsync(url)).scene, id)]
      }),
    ),
  )
}
