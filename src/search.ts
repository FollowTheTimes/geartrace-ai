import MiniSearch from 'minisearch'
import manuals from './manuals.json'
import checks from './checks.json'
export type Page = (typeof manuals)[number] & { uploaded?: boolean; file?: string }
export type Result = {
  answer: string
  sources: Page[]
  elapsed: number
  cost: number
  tokens: number
  engine: string
  q: string
}
export const parts = {
  all: '整机总览',
  feed: '输送单元',
  sensor: '光电检测',
  head: '贴标模块',
  control: '控制单元',
}
export type Part = keyof typeof parts
export const issues: Record<Part, string> = {
  all: 'LT-240 由哪些部件组成？',
  feed: 'E03 输送带速度为什么不同步？',
  head: '为什么设备出现 E17 标签偏移？',
  sensor: 'E09 光电检测漏标是什么原因？',
  control: 'E28 配方版本冲突如何追溯？',
}

function grams(text: string) {
  return (text.toLowerCase().match(/[a-z]+-?\d*|\d+(?:\.\d+)?|[\u4e00-\u9fff]+/g) || []).flatMap((s) =>
    /^[\u4e00-\u9fff]/.test(s) ? Array.from({ length: s.length - 1 }, (_, i) => s.slice(i, i + 2)) : [s],
  )
}
export function createIndex(pages: Page[]) {
  const index = new MiniSearch<Page>({
    fields: ['code', 'title', 'tags', 'text', 'note'],
    tokenize: grams,
  })
  index.addAll(pages)
  const byId = new Map(pages.map((p) => [p.id, p]))
  return (question: string) => {
    const old = /旧版|1\.8|旧手册|历史版本/.test(question)
    const code = question.match(/(?:E\d+|[A-DF]\d{3}|QC-\d+|LT-240)/i)?.[0]?.toUpperCase()
    const scored = index
      .search(question, { boost: { code: 7, title: 4, tags: 3, text: 1.4 } })
      .flatMap((hit) => {
        const p = byId.get(hit.id)!
        if ((p.doc === 'old') !== old) return []
        if (
          code &&
          !(p.uploaded ? [p.title, p.text] : [p.code, p.title, p.tags])
            .join(' ')
            .toUpperCase()
            .match(/E\d+|[A-DF]\d{3}|QC-\d+|LT-240/g)
            ?.includes(code)
        )
          return []
        const bonus = (p.doc === 'guide' ? 1.6 : 1) * (code?.startsWith('E') && p.code === code ? 2 : 1)
        return [{ p, score: hit.score * bonus }]
      })
      .sort((a, b) => b.score - a.score)
    if (!scored.length) return []
    return scored
      .filter((x, i) => i === 0 || x.score >= scored[0].score * 0.15 || code === x.p.code)
      .slice(0, 3)
      .map(({ p }) => p)
  }
}
export const retrieve = createIndex(manuals)
export const evaluation = checks.map((c) => {
  const hits = retrieve(c.q)
  return {
    ...c,
    pass: c.id ? hits.some((h) => h.id === c.id) : hits.length === 0,
    hit: hits[0]?.id || '无证据',
  }
})
export function search(q: string, previous?: Result, extra: Page[] = []): Result {
  const start = performance.now()
  const run = extra.length ? createIndex([...manuals, ...extra]) : retrieve
  const query =
    previous &&
    /^(那|它|还有|这[些个]|上面|如何处理|原因呢|旧版呢)/.test(q) &&
    !/E\d+|[A-DF]\d{3}/i.test(q)
      ? (previous.sources[0]?.code ?? '') + ' ' + q
      : q
  const sources = run(query)
  const answer = sources.length
    ? sources[0].text + '\n' + sources[0].note
    : '当前资料中没有足够依据。请补充设备编号、故障码或相关文档。'
  return {
    q,
    answer,
    sources,
    elapsed: Math.max(1, Math.round(performance.now() - start)),
    cost: 0,
    tokens: 0,
    engine: '关键词检索',
  }
}
