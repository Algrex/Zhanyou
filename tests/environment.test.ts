import { expect, test } from 'vitest'
import { BoxGeometry } from 'three'

test('Three.js 能生成单位立方体的边界框', () => {
  const box = new BoxGeometry()
  box.computeBoundingBox()
  expect(box.boundingBox?.min.toArray()).toEqual([-0.5, -0.5, -0.5])
  expect(box.boundingBox?.max.toArray()).toEqual([0.5, 0.5, 0.5])
  box.dispose()
})
