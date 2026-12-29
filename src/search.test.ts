import { expect, test } from 'vitest'
import { evaluation, search } from './search'
import pages from './manuals.json'
for (const row of evaluation)
  test(row.q, () => {
    expect(row.pass, row.hit).toBe(true)
  })
test('只引用有效版本，追问可以切换到历史版', () => {
  const initial = search('E17 是什么')
  expect(initial.sources[0].id).toBe('guide-4')
  expect(initial.sources.some((p) => p.doc === 'old')).toBe(false)
  expect(search('旧版呢？', initial).sources[0].id).toBe('old-2')
})
test('批次复盘的页码稳定', () => {
  expect(pages.find((p) => p.id === 'lab-1')?.page).toBe(1)
})

test('版本追问保留故障码，但不沿用上一次版本', () => {
  const initial = search('E17 是什么')
  const archive = search('旧版阈值是多少？', initial)
  expect(archive.sources.map((s) => s.id)).toEqual(['old-2'])
  expect(search('新版本呢？', archive).sources[0].id).toBe('guide-4')
  expect(search('旧版 E03 是多少？', initial).sources[0].id).toBe('old-3')
})
