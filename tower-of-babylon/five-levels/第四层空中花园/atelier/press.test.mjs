import test from 'node:test'
import assert from 'node:assert/strict'
import { ranges, presets, preset, pack, unpack, applyStyle, printUniforms } from './press.mjs'
import * as T from '../level04-garden-v2/node_modules/three/build/three.module.js'

test('两个关卡的色板均可跨关往返，导入保留原始 sRGB', () => {
  for (const level of [4, 6])
    for (const id of Object.keys(presets)) {
      const s = preset(id, level)
      assert.deepEqual(unpack(pack(s)), s)
      const u = printUniforms(T, level === 4 ? 6 : 4)
      const saved = u.bp_ink
      applyStyle(u, s)
      assert.equal(u.bp_ink, saved)
      assert.equal(
        u.bp_ink.value
          .toArray()
          .map((v) =>
            Math.round(v * 255)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
        s.ink.slice(1),
      )
      assert.ok(Math.abs(u.bp_axis.value.length() - 1) < 1e-7)
    }
})
test('超范围、类型错误和未知版本不会污染当前画面', () => {
  const u = printUniforms(T, 4)
  const old = JSON.stringify(u)
  for (const [key, [, min, max]] of Object.entries(ranges)) {
    for (const n of [min - 1, max + 1, null, NaN, '25'])
      assert.throws(() => applyStyle(u, { ...preset('iris', 6), [key]: n }))
  }
  assert.equal(JSON.stringify(u), old)
  assert.throws(() => pack({ ...preset('iris', 6), paper: 'gray' }))
  assert.throws(() => unpack('{}'))
  assert.throws(() => unpack('[]'))
  assert.throws(() => unpack('not json'))
  assert.ok(!('night' in unpack(pack({ ...preset('dune', 4), night: 9 }))))
})
