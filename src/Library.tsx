import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  CircleOff,
  FileText,
  FolderOpen,
  GitCompareArrows,
  UploadCloud,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { live, request, Sheet } from './ui'
import { type Page, evaluation } from './search'
import manuals from './manuals.json'

export function Proof({
  source,
  close,
  open,
}: {
  source: Page
  close: () => void
  open: (p: Page) => void
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [status, set] = useState('正在定位原文…')
  const url = './manual/' + source.doc + '.pdf'
  const pages = manuals.filter((p) => p.doc === source.doc)
  useEffect(() => {
    let active = true
    const el = canvas.current
    if (el && !source.uploaded) {
      set('正在定位原文…')
      import('./pdf')
        .then((p) => p.renderPage(url, source.page, el))
        .then(() => {
          if (active) set('')
        })
        .catch(() => {
          if (active) set('预览失败，请直接打开原件。')
        })
    }
    return () => {
      active = false
    }
  }, [source])
  const alternate = manuals.find(
    (p) => p.code === source.code && (source.doc === 'old' ? p.doc === 'guide' : p.doc === 'old'),
  )
  return (
    <Sheet title="证据溯源" wide onClose={close}>
      <div className="proof-grid">
        <div>
          <div className="proofname">
            <span>
              {source.name} · P.{source.page}
            </span>
            {!source.uploaded && (
              <a href={url + '#page=' + source.page} target="_blank" rel="noreferrer">
                打开 PDF
                <ArrowUpRight size={14} />
              </a>
            )}
          </div>
          {source.uploaded ? (
            <div className="quote">{source.text}</div>
          ) : (
            <>
              <div className="paper" key={source.id}>
                {status && <small>{status}</small>}
                <canvas ref={canvas} />
                {!status && <div className="highlight" />}
              </div>
              <div className="pager">
                <button
                  className="square"
                  aria-label="上一页"
                  disabled={source.page === 1}
                  onClick={() => open(pages[source.page - 2])}
                >
                  <ChevronLeft size={15} />
                </button>
                {source.page} / {pages.length}
                <button
                  className="square"
                  aria-label="下一页"
                  disabled={source.page === pages.length}
                  onClick={() => open(pages[source.page])}
                >
                  <ChevronRight size={15} />
                </button>
              </div>
            </>
          )}
        </div>
        <div className="proofside">
          <div className="smallcap">SOURCE / {source.id.toUpperCase()}</div>
          <h3>{source.title}</h3>
          <span className="rev">
            v{source.version} ·{' '}
            {source.doc === 'old' ? '历史版本' : source.uploaded ? '导入文档' : '有效版本'}
          </span>
          <p>{source.text}</p>
          <p>{source.note}</p>
          {alternate && (
            <>
              <div className="compare">
                <GitCompareArrows size={18} />
                版本对比
              </div>
              <button className="comparebox" onClick={() => open(alternate)}>
                <b>
                  v{alternate.version} · {alternate.doc === 'old' ? '历史条款' : '现行条款'}{' '}
                  <ArrowUpRight size={14} />
                </b>
                {alternate.text}
              </button>
            </>
          )}
          <small>资料为虚构演示样本，不作为实际维修依据。</small>
        </div>
      </div>
    </Sheet>
  )
}

async function parse(file: File): Promise<Page[]> {
  if (file.size > 8 * 1024 * 1024 || !file.size || !/\.(pdf|txt|md)$/i.test(file.name))
    throw new Error('仅支持 8 MB 以内的非空 PDF、TXT 或 Markdown 文档')
  if (live) {
    const body = new FormData()
    body.append('file', file)
    return request<Page[]>('documents', body)
  }
  const texts = /\.pdf$/i.test(file.name)
    ? await (await import('./pdf')).readPDF(file)
    : [await file.text()]
  if (texts.join('').length > 80000) throw new Error('文档超过 8 万字符，请分批上传')
  const doc = 'user-' + crypto.randomUUID().slice(0, 8)
  const pages: Page[] = []
  texts.forEach((text, i) => {
    for (let j = 0; j < text.length; j += 380) {
      const block = text.slice(j, j + 420).trim()
      if (block)
        pages.push({
          id: doc + '-' + pages.length,
          doc,
          page: i + 1,
          name: file.name,
          title: block.slice(0, 30),
          text: block,
          version: '1.0',
          code: '',
          note: '',
          tags: '',
          part: 'all',
          uploaded: true,
        })
    }
  })
  if (!pages.length) throw new Error('未识别到文字，请使用可复制文本的文档')
  return pages
}
export function Library({
  open,
  extra,
  update,
  close,
}: {
  open: (page: Page) => void
  extra: Page[]
  update: (p: Page[]) => void
  close: () => void
}) {
  const [error, setError] = useState(''),
    [term, filter] = useState(''),
    [busy, setBusy] = useState(false)
  const all: Page[] = [...manuals, ...extra]
  const docs = Array.from(new Set(all.map((p) => p.doc)))
  const ref = useRef<HTMLInputElement>(null)
  async function add(file?: File) {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      const pages = await parse(file)
      update([...pages, ...extra.filter((x) => x.doc !== pages[0].doc)])
    } catch (e) {
      setError(e instanceof Error ? e.message : '文件无法读取')
    } finally {
      setBusy(false)
      if (ref.current) ref.current.value = ''
    }
  }
  async function remove(doc: string) {
    try {
      if (live) await request('documents/' + doc, undefined, 'DELETE')
      update(extra.filter((p) => p.doc !== doc))
    } catch {
      setError('删除失败，请检查连接')
    }
  }
  const filtered = all.filter((p) =>
    [p.name, p.text, p.tags, p.code, p.title].join('').toLowerCase().includes(term.trim().toLowerCase()),
  )
  return (
    <Sheet title="知识库管理" onClose={close}>
      <div className="libtop">
        <div>
          <h3>设备资料库</h3>
          <small>
            {docs.length} 份文档 · {all.length} 个知识片段
          </small>
        </div>
        <button className="primary" disabled={busy} onClick={() => ref.current?.click()}>
          <UploadCloud size={16} />
          {busy ? '正在解析…' : '导入文档'}
        </button>
        <input
          ref={ref}
          type="file"
          hidden
          accept=".pdf,.md,.txt"
          onChange={(e) => add(e.target.files?.[0])}
        />
      </div>
      <p className="hint">
        {live
          ? '文件保存在本机。提问时会将相关文本发送至百炼进行向量化与回答，请只导入允许使用的资料。'
          : '支持 PDF、Markdown 和 TXT，公开演示仅在此页面内处理，刷新后清除导入内容。'}
      </p>
      {error && <p className="error">{error}</p>}
      <label className="libsearch">
        <Search size={17} />
        <input
          placeholder="搜索文档、故障码或关键词"
          value={term}
          onChange={(e) => filter(e.target.value)}
        />
      </label>
      {filtered.length === 0 && <p className="hint">没有找到匹配的资料。</p>}
      {(term ? filtered : docs.map((d) => all.find((p) => p.doc === d)!)).map((p) => (
        <div className="librow" key={p.id}>
          <button onClick={() => open(p)}>
            <FileText size={21} />
            <span>
              {term ? p.title : p.name}
              <small>
                {term
                  ? p.name + ' · 第 ' + p.page + ' 页'
                  : 'v' + p.version + '  /  ' + all.filter((x) => x.doc === p.doc).length + ' 个片段'}
                {p.doc === 'old' ? ' · 历史版本' : ''}
              </small>
            </span>
            <FolderOpen size={17} />
          </button>
          {p.uploaded && (
            <button className="square" aria-label="删除文档" onClick={() => remove(p.doc)}>
              <Trash2 size={15} />
            </button>
          )}
        </div>
      ))}
    </Sheet>
  )
}
export function Evaluation({ close }: { close: () => void }) {
  return (
    <Sheet title="检索评测" onClose={close}>
      <div className="smallcap">BROWSER INDEX / TOP 3</div>
      <h3 className="score">
        {evaluation.filter((t) => t.pass).length} / {evaluation.length}
      </h3>
      <p className="hint">
        对内置资料运行关键词召回评测，核对前三项是否包含指定证据，并验证无关问题能否拒答。此结果不代表模型回答准确率。
      </p>
      {evaluation.map((t) => (
        <div key={t.q} className="checkrow">
          {t.pass ? <Check size={15} color="#66cfad" /> : <CircleOff size={15} />}
          {t.q}
          <span className="mono">{t.hit}</span>
        </div>
      ))}
    </Sheet>
  )
}
