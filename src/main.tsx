import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Activity,
  ArrowUp,
  ArrowUpRight,
  BookOpen,
  Box,
  Boxes,
  ChartNoAxesCombined,
  Check,
  ChevronRight,
  CircleHelp,
  Clock3,
  Component as PartsIcon,
  Database,
  FileText,
  History,
  Layers3,
  LoaderCircle,
  Maximize2,
  Minus,
  MonitorCog,
  Mouse,
  Orbit,
  PanelLeft,
  Plus,
  RotateCcw,
  ScanLine,
  Sparkles,
  TriangleAlert,
  Waypoints,
  X,
} from 'lucide-react'
import { live, request, Sheet, Connectivity, loadState, saveState } from './ui'
import { search, issues, parts, type Part, type Page, type Result } from './search'
import { Library, Proof, Evaluation } from './Library'
import Schematic from './Schematic'
import '@fontsource-variable/space-grotesk/index.css'
import './style.css'
import manuals from './manuals.json'

const Viewer = lazy(() => import('./Viewer'))
const fallback = () => {
  try {
    return !document.createElement('canvas').getContext('webgl2') || location.search.includes('view=2d')
  } catch {
    return true
  }
}
const icons = { all: Box, feed: Layers3, sensor: ScanLine, head: PartsIcon, control: MonitorCog }
const key = 'geartrace-v1-' + (live ? 'local' : 'demo')
const initial = search(issues.head)
class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
function App() {
  const [part, setPart] = useState<Part>('head'),
    [explode, split] = useState(false),
    [zoom, scale] = useState(1),
    [reset, home] = useState(0)
  const [tab, show] = useState(''),
    [proof, setProof] = useState<Page | null>(null),
    [extra, setExtra] = useState<Page[]>([])
  const [q, write] = useState(''),
    [busy, wait] = useState(false),
    [error, warn] = useState('')
  const [selected, pick] = useState<Result>(initial)
  const [history, setHistory] = useState<Result[]>(() => loadState(key, []))
  const [flat, toggle] = useState(fallback),
    [ready, mark] = useState(false),
    [expanded, expand] = useState(false)
  const [drawer, display] = useState(false)
  const [fresh, setFresh] = useState(false)
  const scrolling = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLTextAreaElement>(null)
  const setLog = (entries: Result[]) => {
    setHistory(entries)
    saveState(
      key,
      entries.filter((h) => !h.sources.some((s) => s.uploaded)),
    )
  }
  useEffect(() => {
    if (live)
      request<Page[]>('documents')
        .then(setExtra)
        .catch(() => warn('资料服务未连接，请重新启动本机版'))
  }, [])
  useEffect(() => {
    if (scrolling.current) scrolling.current.scrollTop = 0
  }, [selected, busy])
  useEffect(() => {
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        expand(false)
        display(false)
      }
    }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [])
  function select(p: Part) {
    if (busy) return
    setPart(p)
    setFresh(false)
    display(false)
    split(p !== 'all')
    warn('')
    pick(search(issues[p]))
    write('')
  }
  async function ask(question: string) {
    if (!question.trim() || busy) return
    wait(true)
    warn('')
    const query = question.trim()
    try {
      const turns = (fresh ? [] : history.slice(0, 2))
        .reverse()
        .map((h) => ({ q: h.q, answer: h.answer.slice(0, 1000) }))
      if (!fresh && query !== selected.q && turns.at(-1)?.q !== selected.q)
        turns.push({ q: selected.q, answer: selected.answer.slice(0, 1000) })
      const found = live
        ? await request<Result>('ask', { q: query, history: turns })
        : search(query, fresh ? undefined : selected, extra)
      if (found.sources[0]) setPart(found.sources[0].part as Part)
      setFresh(false)
      pick(found)
      setLog([found, ...history].slice(0, 50))
      write('')
    } catch (e) {
      write(query)
      warn(e instanceof Error ? e.message : '暂时无法检索，请重试')
    } finally {
      wait(false)
    }
  }
  function center() {
    home((n) => n + 1)
    scale(1)
    split(false)
  }
  async function clear() {
    try {
      if (live) await request('documents/all', undefined, 'DELETE')
      setExtra([])
      center()
      setPart('head')
      pick(initial)
      setFresh(false)
      setLog([])
      write('')
      warn('')
      show('')
      display(false)
      expand(false)
    } catch {
      warn('未能重置本机资料，请重试')
      show('')
    }
  }
  const close = () => show('')
  const pin = useRef<HTMLDivElement>(null)
  const view = { pin, selected: part, select, exploded: explode, zoom, reset, onReady: () => mark(true) }
  const diagram = <Schematic {...view} />
  const issue = selected.sources[0]?.code || ''
  const isSeed = selected.engine === '关键词检索' && !history.includes(selected)
  const prompts =
    issue === 'E17' ? ['旧版阈值是多少？', 'A071 为什么右偏？'] : ['E17 标签偏移', '首件抽检多少件？']
  const sourceCount = new Set<string>([...manuals, ...extra].map((x) => x.doc)).size
  const changeDoc = (items: Page[]) => {
    setExtra(items)
    const valid = new Set(items.map((p) => p.id))
    const exists = (h: Result) => h.sources.every((s) => !s.uploaded || valid.has(s.id))
    if (!exists(selected)) {
      pick(initial)
      setPart('head')
    }
    setLog(history.filter(exists))
  }
  return (
    <>
      <Connectivity />
      <header className="nav">
        <div className="brand">
          <img src="./mark.svg" alt="" />
          <b>GearTrace</b>
          <span>机鉴</span>
        </div>
        <nav>
          <button
            className="current"
            onClick={() => {
              close()
              center()
              setPart('head')
              setFresh(false)
              pick(initial)
            }}
          >
            <Box />
            设备诊断
          </button>
          <button onClick={() => show('library')}>
            <BookOpen />
            知识库
          </button>
          <button onClick={() => show('history')}>
            <History />
            诊断记录
          </button>
          <button onClick={() => show('tests')}>
            <ChartNoAxesCombined />
            检索评测
          </button>
        </nav>
        <div className="ops">
          <span className="mode">
            <i />
            {live ? '本机 AI' : '演示模式'}
          </span>
          <button title="重置演示" aria-label="重置演示" disabled={busy} onClick={() => show('reset')}>
            <RotateCcw />
          </button>
          <button title="使用指南" aria-label="使用指南" onClick={() => show('help')}>
            <CircleHelp />
          </button>
        </div>
      </header>
      <main className={'workbench ' + (expanded ? 'focus' : '')}>
        <section className="scene">
          <div className="gridlines" />
          <div className="ground" />
          <div className="scenehead">
            <div className="smallcap">
              <span className="tinyline" /> LINE 04 <ChevronRight size={12} /> STATION 02
            </div>
            <h1>
              LT-240 <span>自动贴标机</span>
            </h1>
            <div className="part-info">
              <button className="outlinebtn" onClick={() => display(!drawer)}>
                <PanelLeft size={15} />
                {parts[part]}
              </button>
              {issue.startsWith('E') && (
                <span className="alarm">
                  <TriangleAlert size={14} />
                  {issue} · {selected.sources[0].title.replace('标签定位偏移', '标签偏移')}
                </span>
              )}
            </div>
          </div>
          <div className="viewmode">
            <button onClick={() => toggle(!flat)} aria-label="切换视图" title="切换三维或二维视图">
              {flat ? '2D' : '3D'}
            </button>
            <button aria-label="全屏查看" onClick={() => expand(!expanded)}>
              {expanded ? <X size={17} /> : <Maximize2 size={16} />}
            </button>
          </div>
          {drawer && (
            <div className="partlist">
              {(Object.keys(parts) as Part[]).map((p) => {
                const Icon = icons[p]
                return (
                  <button key={p} className={part === p ? 'chosen' : ''} onClick={() => select(p)}>
                    <Icon size={17} />
                    {parts[p]}
                    {part === p && <Check size={14} />}
                  </button>
                )
              })}
            </div>
          )}
          <div
            className="model"
            onWheel={(e) => {
              if (e.ctrlKey) {
                e.preventDefault()
                scale((z) => Math.min(1.65, Math.max(0.65, z - e.deltaY * 0.001)))
              }
            }}
          >
            {flat ? (
              diagram
            ) : (
              <Boundary fallback={diagram}>
                <Suspense fallback={<div className="model-loading">正在装配 LT-240…</div>}>
                  <Viewer {...view} />
                </Suspense>
              </Boundary>
            )}
            {!flat && ready && part !== 'all' && (
              <div className="hotspot" ref={pin}>
                <i />
                <svg width="90" height="62">
                  <path d="M1 61L53 9H90" stroke="currentColor" fill="none" />
                </svg>
                <button onClick={() => select(part)}>
                  {parts[part]} <span>{issue || '01'}</span>
                </button>
              </div>
            )}
          </div>
          <div className="viewtools">
            <button aria-label="放大" onClick={() => scale((z) => Math.min(1.65, z + 0.12))}>
              <Plus />
            </button>
            <button aria-label="缩小" onClick={() => scale((z) => Math.max(0.65, z - 0.12))}>
              <Minus />
            </button>
            <button title="重置视角" aria-label="重置视角" onClick={center}>
              <Orbit />
            </button>
          </div>
          <div className="orientation">
            <svg width="64" height="64" viewBox="0 0 64 64">
              <path d="M31 32V10" stroke="#7ed398" />
              <path d="M31 32 10 43" stroke="#7398df" />
              <path d="m31 32 22 10" stroke="#e17d67" />
              <circle cx="31" cy="32" r="3" fill="#a8b2bc" />
              <g fontSize="9" fontFamily="monospace">
                <text x="28" y="8" fill="#7ed398">
                  Y
                </text>
                <text x="3" y="49" fill="#8bb0ed">
                  Z
                </text>
                <text x="54" y="47" fill="#ed907d">
                  X
                </text>
              </g>
            </svg>
          </div>
          <div className="scenebottom">
            <div className="tooltray">
              <button className={!explode ? 'active' : ''} onClick={center}>
                <Box />
                装配视图
              </button>
              <button className={explode ? 'active' : ''} onClick={() => split(!explode)}>
                <Boxes />
                爆炸拆解
              </button>
            </div>
            <div className="tip">
              <Mouse size={14} />
              {flat ? '二维结构示意' : '拖动旋转'}
              <i />
              点击部件定位
              <ChevronRight size={12} />
            </div>
          </div>
          <div className="scenefoot">
            <span>
              <Waypoints size={14} />
              {flat ? '2D 结构图' : ready ? '3D 模型已就绪' : '加载三维模型'}
            </span>
            <button onClick={() => show('library')}>
              <Database size={13} />
              {sourceCount} 份资料
            </button>
            <span className="mono">REV 2.1</span>
          </div>
        </section>
        <aside className="assistant">
          <div className="assistanthead">
            <div>
              <Sparkles size={19} />
              诊断助手
            </div>
            <button
              title="新问题"
              aria-label="新问题"
              onClick={() => {
                write('')
                warn('')
                setFresh(true)
                box.current?.focus()
              }}
            >
              <Plus size={18} />
            </button>
          </div>
          <div className="reading" ref={scrolling}>
            {fresh && !busy ? (
              <div className="guide">
                <b>开始新的诊断</b>
                <p>输入故障码、批次号或问题。此次提问不会使用此前的对话。</p>
                <button
                  className="primary"
                  onClick={() => {
                    write(issues[part])
                    ask(issues[part])
                  }}
                >
                  分析{parts[part]} <ArrowUpRight size={14} />
                </button>
              </div>
            ) : (
              <>
                <div className="context">
                  <span>
                    {live && isSeed ? '内置示例' : busy ? '正在分析' : isSeed ? '示例问题' : '当前问题'}
                  </span>
                  <span className="mono">
                    {part.toUpperCase()} / {issue || 'QA'}
                  </span>
                </div>
                <h2>{busy ? q || '正在检索知识库…' : selected.q}</h2>
                {busy ? (
                  <div className="waiting">
                    <LoaderCircle className="spin" size={22} />
                    正在匹配手册与故障记录…
                  </div>
                ) : (
                  <>
                    <div className="assistanttitle">
                      <div className="aisymbol">
                        <Sparkles size={16} />
                      </div>
                      {selected.sources.length ? '诊断分析' : '资料不足'}
                      <span>
                        <Clock3 size={12} />
                        {selected.elapsed} ms
                      </span>
                    </div>
                    <div className="answer">
                      {selected.answer.split('\n').map((l, i) => (
                        <p key={i}>
                          {l
                            .split(/(±\d+\.\d+ mm|E\d{2}|[0-9]+ 次)/g)
                            .map((v, k) => (k % 2 ? <strong key={k}>{v}</strong> : v))}
                        </p>
                      ))}
                    </div>
                    {selected.sources.length > 0 && (
                      <div className="sourcestack">
                        <div className="srchead">
                          <FileText size={15} />
                          参考依据 <span>{selected.sources.length}</span>
                        </div>
                        {selected.sources.map((s, i) => (
                          <button key={s.id} onClick={() => setProof(s)}>
                            <span className="snum">{String(i + 1).padStart(2, '0')}</span>
                            <span className="srcname">
                              {s.doc === 'lab' ? s.title : s.name}
                              <small>
                                v{s.version} · 第 {s.page} 页
                              </small>
                            </span>
                            <ArrowUpRight size={16} />
                          </button>
                        ))}
                      </div>
                    )}
                    {live && (
                      <small className="usage">
                        {selected.engine} · {selected.tokens} tokens · 估算 ¥{selected.cost.toFixed(5)}
                      </small>
                    )}
                  </>
                )}
              </>
            )}
          </div>
          <div className="compose">
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <div className="suggest">
              {(fresh ? ['E17 标签偏移', '首件抽检多少件？'] : prompts).map((t) => (
                <button
                  key={t}
                  disabled={busy}
                  onClick={() => {
                    write(t)
                    ask(t)
                  }}
                >
                  {t}
                  <ArrowUpRight size={12} />
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                ask(q)
              }}
            >
              <textarea
                aria-label="诊断问题"
                ref={box}
                value={q}
                rows={2}
                maxLength={500}
                onChange={(e) => write(e.target.value)}
                placeholder="输入故障码或描述设备异常…"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    ask(q)
                  }
                }}
              />
              <div>
                <span>
                  <Activity size={14} />
                  {live ? '千问 · 混合检索' : '本地文档检索'}
                </span>
                <button aria-label="发送问题" disabled={busy || !q.trim()}>
                  {busy ? <LoaderCircle className="spin" size={18} /> : <ArrowUp size={19} />}
                </button>
              </div>
            </form>
            <small>虚构设备资料 · 仅供演示，不用于实际维修</small>
          </div>
        </aside>
      </main>
      {tab === 'library' && !proof && (
        <Library extra={extra} update={changeDoc} close={close} open={setProof} />
      )}
      {tab === 'tests' && <Evaluation close={close} />}
      {proof && <Proof source={proof} open={setProof} close={() => setProof(null)} />}
      {tab === 'history' && (
        <Sheet title="诊断记录" onClose={close}>
          <div className="records">
            已提问 {history.length} 次 · 共 {history.reduce((n, h) => n + h.tokens, 0)} tokens · 估算 ¥
            {history.reduce((n, h) => n + h.cost, 0).toFixed(5)}
          </div>
          {!history.length && (
            <p className="hint">还没有诊断记录。在助手中提出问题后，记录将出现在这里。</p>
          )}
          {history.map((h, i) => (
            <button
              className="record"
              key={i}
              onClick={() => {
                setFresh(false)
                pick(h)
                setPart((h.sources[0]?.part || 'all') as Part)
                close()
              }}
            >
              <span>
                {h.q}
                <small>
                  {h.engine} · {h.sources.length} 条依据 · {h.elapsed} ms
                </small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </Sheet>
      )}
      {tab === 'help' && (
        <Sheet title="90 秒体验机鉴" onClose={close}>
          <div className="guide">
            <b>01 探索设备</b>
            <p>选择爆炸拆解，拖动模型，再点选贴标模块定位故障。切换 2D 可查看结构图。</p>
            <b>02 核实依据</b>
            <p>输入 E17 或 A071，点击参考依据，查看高亮原文及历史阈值。</p>
            <b>03 检验边界</b>
            <p>查询设备手册未覆盖的问题，或进入检索评测查看命中结果。</p>
            <p>
              {live
                ? '本机模式连接百炼，费用基于公开单价估算，以实际账单为准。'
                : '演示模式从内置文档和当前页面上传的文本中提取答案，不调用云端模型。'}
            </p>
          </div>
        </Sheet>
      )}
      {tab === 'reset' && (
        <Sheet title="重置演示" onClose={close}>
          <p className="hint">清除诊断记录和已导入的资料，恢复内置的四份模拟文档和默认视图。</p>
          <button className="primary" onClick={clear}>
            确认重置
          </button>
        </Sheet>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
