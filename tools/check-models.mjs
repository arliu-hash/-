import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Box3} from 'three'
import {models, loadModel} from '../src/models.mjs'

// 在 Node 中从本地文件加载，与浏览器共用同一份路径表。
const loader = new GLTFLoader()
const local = {async loadAsync(url) {
  const bytes = await readFile(new URL(url))
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '')
}}
for (const [id, asset] of Object.entries(models)) {
  let baseline
  for (const quality of ['full', 'mobile']) {
    const scene = await loadModel(local, id, quality)
    const box = new Box3().setFromObject(scene, true)
    let meshes = 0, triangles = 0
    scene.traverse(node => {
      if (!node.isMesh) return
      meshes++
      triangles += node.geometry.index.count / 3
      if (quality === 'mobile') assert(node.geometry.attributes.color, id + ' 缺少顶点色')
    })
    const height = box.max.y - box.min.y
    assert(id === 'tower' ? height > 100 && height < 140 : height > 1.5 && height < 2.1, id + ' 比例异常')
    if (quality === 'full') baseline = triangles
    else {
      assert.equal(meshes, asset.mobileMeshes, id + ' 合批数量变化')
      assert(triangles < baseline, id + ' 移动版未减面')
    }
    console.log(id, quality, meshes, triangles)
  }
}
