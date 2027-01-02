import { lazy, Suspense, useEffect, useMemo, useRef, useState, createContext } from 'react'
import {
  Github,
  Keyboard,
  BookOpen,
  Search,
  Bookmark,
  PanelLeft,
  ChevronDown,
  ChevronRight,
  Download,
  CircleCheck,
  Menu,
  ArrowUpRight,
  House,
  Check,
} from 'lucide-react'
import { CURRICULUM } from '../content/curriculum'
import { buildHref, parseRoute, read, save } from './router'
import { useStudy, routeFor, searchLessons, collections, type Study, lessons } from './study'
import { Modal, IconButton } from '../ui/Controls'
import { Catalog } from './Catalog'
import type { Lesson } from '../lesson/types'
const Gallery = lazy(() => import('./Gallery'))
const repo = 'https://github.com/187J3X1-Zhang/DSA-visual-lab'
export const Context = createContext<{
  study: Study
  lesson: Lesson
  focus: boolean
  toggleFocus: () => void
  query: string
}>(null!)
export function StudyActions({
  study,
  lesson: a,
  small = false,
}: {
  study: Study
  lesson: Lesson
  small?: boolean
}) {
  return (
    <div className="actions">
      {(['saved', 'learned'] as const).map((type, i) => {
        const active = study[type].includes(a.id),
          Icon = i ? CircleCheck : Bookmark,
          label = i ? (active ? '已掌握' : '标记掌握') : active ? '已收藏' : '收藏'
        return (
          <button
            key={type}
            className={small ? 'icon' : 'action'}
            aria-label={label}
            data-tip={small ? label : undefined}
            aria-pressed={active}
            onClick={() => study.toggle(type, a.id)}
          >
            <Icon fill={active && !i ? 'currentColor' : 'none'} />
            {!small && <span>{label}</span>}
          </button>
        )
      })}
    </div>
  )
}
function Sidebar({
  route,
  study,
  close,
}: {
  route: ReturnType<typeof parseRoute>
  study: Study
  close: () => void
}) {
  const [fold, setFold] = useState<Record<string, boolean>>(() => read('sections', {}))
  return (
    <nav
      className="directory"
      aria-label="课程目录"
      onClick={(e) => {
        if ((e.target as Element).closest('a')) close()
      }}
    >
      {[
        ['', '课程总览', House],
        ['saved', '我的收藏', Bookmark],
        ['learned', '已掌握', CircleCheck],
      ].map(([id, name, icon]) => {
        const Icon = icon as typeof House
        return (
          <a
            key={String(id)}
            className="navlink"
            href={buildHref(String(id))}
            aria-current={route.id === id ? 'page' : undefined}
          >
            <Icon />
            {String(name)}
            <small>{id ? study[id as 'saved' | 'learned'].length : lessons.length}</small>
          </a>
        )
      })}
      <div className="dir-head">
        <BookOpen />
        课程目录
      </div>
      {CURRICULUM.map((ch) => {
        const open = fold[ch.id] ?? route.id === ch.id
        return (
          <div key={ch.id} className="chapter-nav">
            <div className="chapter-line">
              <button
                aria-label={ch.title + (open ? ' 收起' : ' 展开')}
                aria-expanded={open}
                onClick={() => {
                  const f = { ...fold, [ch.id]: !open }
                  setFold(f)
                  save('sections', f)
                }}
              >
                {open ? <ChevronDown /> : <ChevronRight />}
              </button>
              <a href={buildHref(ch.id)} aria-current={route.id === ch.id && !route.active ? 'page' : undefined}>
                <span>{ch.id.slice(2)}</span>
                {ch.title}
              </a>
            </div>
            {open &&
              ch.algorithms.map((a) => (
                <a
                  key={a.id}
                  className="sub"
                  aria-current={a === route.active ? 'page' : undefined}
                  href={routeFor(a)}
                >
                  {a.title}
                  {study.learned.includes(a.id) ? <Check /> : study.visited?.includes(a.id) ? <i /> : null}
                </a>
              ))}
          </div>
        )
      })}
      <div className="study-meter">
        <div className="between">
          <span>已掌握</span>
          <span>
            {study.learned.length} / {lessons.length}
          </span>
        </div>
        <progress aria-label="已掌握的实验数" max={lessons.length} value={study.learned.length} />
        <small className="between">
          {study.temporary ? '本次记录仅在当前页面保留' : '保存在此浏览器'}
          <span>{Math.round((study.learned.length * 100) / lessons.length)}%</span>
        </small>
      </div>
    </nav>
  )
}
function SearchBox({ close }: { close: () => void }) {
  const [q, set] = useState(''),
    [idx, select] = useState(0),
    list = searchLessons(q),
    ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' })
  }, [idx, q])
  return (
    <Modal title="搜索课程" close={close} kind="searchbox">
      <label className="search-input">
        <Search />
        <input
          role="combobox"
          aria-autocomplete="list"
          aria-label="搜索关键词"
          aria-controls="course-results"
          aria-expanded="true"
          aria-activedescendant={list.length ? 'course-' + idx : undefined}
          placeholder="课程名、章号或缩写，如 13 KMP"
          value={q}
          onChange={(e) => {
            set(e.target.value)
            select(0)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing || !list.length) return
            if (e.key === 'Enter') {
              location.hash = routeFor(list[idx])
              close()
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              select((idx + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length)
            }
          }}
        />
      </label>
      <div ref={ref} className="results" role="listbox" id="course-results" aria-label="搜索结果">
        {!list.length && <p>没有匹配的课程，试试章号或更短的关键词。</p>}
        {list.map((a, i) => (
          <div key={a.id}>
            {list[i - 1]?.chapterId !== a.chapterId && (
              <small>
                第 {Number(a.chapterId.slice(2))} 章　{CURRICULUM.find((c) => c.id === a.chapterId)?.title}
              </small>
            )}
            <a
              role="option"
              aria-selected={i === idx}
              tabIndex={-1}
              id={'course-' + i}
              href={routeFor(a)}
              aria-current={i === idx ? true : undefined}
              onClick={close}
            >
              {a.title}
              <ArrowUpRight />
            </a>
          </div>
        ))}
      </div>
      <small className="between search-tips">
        <span>{list.length} 个实验</span>↑ ↓ 选择　Enter 打开　Esc 关闭
      </small>
    </Modal>
  )
}
export default function App() {
  const [route, setRoute] = useState(() => parseRoute()),
    [collapsed, fold] = useState(() => read('collapsed', false)),
    [popup, open] = useState(''),
    [focus, setFocus] = useState(false)
  const { active, chapter, id, query } = route,
    study = useStudy(active)
  const Course = useMemo(() => (active ? lazy(active.load) : null), [active])
  useEffect(() => {
    const change = () => {
      open('')
      setRoute(parseRoute())
      setFocus(false)
      window.scrollTo(0, 0)
    }
    const key = (e: KeyboardEvent) => {
      if (
        e.isComposing ||
        e.defaultPrevented ||
        document.querySelector('dialog[open]') ||
        (e.target as HTMLElement)?.closest?.('input,select,textarea,[contenteditable=true]')
      )
        return
      const mod = e.metaKey || e.ctrlKey
      if ((mod && e.key.toLowerCase() === 'k') || (!mod && e.key === '/')) {
        e.preventDefault()
        open('search')
      }
      if (!mod && e.key === '?') {
        e.preventDefault()
        open('help')
      }
      if (e.key === 'Escape') setFocus(false)
    }
    window.addEventListener('hashchange', change)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('hashchange', change)
      window.removeEventListener('keydown', key)
    }
  }, [])
  useEffect(() => {
    document.title =
      (active?.title ?? chapter?.title ?? collections[id as keyof typeof collections] ?? '课程总览') +
      ' · DSA 可视化实验室'
  }, [active, chapter, id])
  const close = () => open('')
  const nav = <Sidebar key={id} route={route} study={study} close={close} />
  return (
    <div className={'app' + (focus ? ' focused' : '') + (collapsed ? ' collapsed' : '')}>
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <marker
            id="viz-arrow"
            viewBox="0 0 10 10"
            refX="9"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M0 0L10 5L0 10Z" fill="context-stroke" />
          </marker>
          <pattern id="viz-hatch" width="6" height="6" patternUnits="userSpaceOnUse">
            <rect width="6" height="6" fill="var(--viz-muted-fill)" />
            <path d="M0 6L6 0" stroke="var(--viz-muted-stroke)" />
          </pattern>
        </defs>
      </svg>
      <header className="top">
        <div className="brand">
          <div className="desktop">
            <IconButton
              aria-expanded={!collapsed}
              label={collapsed ? '展开侧栏' : '收起侧栏'}
              onClick={() => {
                save('collapsed', !collapsed)
                fold(!collapsed)
              }}
            >
              <PanelLeft />
            </IconButton>
          </div>
          <div className="mobile">
            <IconButton label="打开目录" onClick={() => open('drawer')}>
              <Menu />
            </IconButton>
          </div>
          <a href={buildHref()}>
            <svg viewBox="0 0 30 30" className="mark">
              <rect width="30" height="30" rx="7" />
              <path d="M15 8v6H8q-1 0-1 1v5m8-6h7q1 0 1 1v5" stroke="white" strokeWidth="1.8" fill="none" />
              {[
                [15, 8],
                [7, 21],
                [23, 21],
              ].map(([x, y]) => (
                <circle key={x} cx={x} cy={y} r="3.2" fill="white" />
              ))}
            </svg>
            DSA 可视化实验室
          </a>
        </div>
        <nav className="crumb" aria-label="当前位置">
          {id && (
            <>
              <a href={buildHref()}>课程总览</a>
              <ChevronRight />
            </>
          )}
          {chapter ? (
            <>
              <a href={buildHref(chapter.id)}>
                第 {chapter.number} 章　{chapter.title}
              </a>
              {active && (
                <>
                  <ChevronRight />
                  {active.title}
                </>
              )}
            </>
          ) : (
            (collections[id as keyof typeof collections] ?? '课程总览')
          )}
        </nav>
        <div className="top-actions">
          <button className="trigger" aria-label="搜索课程" onClick={() => open('search')}>
            <Search />
            <span>搜索课程</span>
            <kbd>Ctrl K</kbd>
          </button>
          <IconButton label="快捷键" onClick={() => open('help')}>
            <Keyboard />
          </IconButton>
          <a className="icon" href={repo} target="_blank" rel="noreferrer" data-tip="GitHub" aria-label="GitHub">
            <Github />
          </a>
          {location.protocol !== 'file:' && (
            <a
              aria-label="下载离线版"
              data-tip="下载离线版"
              className="icon"
              href="./DSA-Visual-Lab.html"
              download
            >
              <Download />
            </a>
          )}
        </div>
      </header>
      {!collapsed && !focus && <aside>{nav}</aside>}
      <main>
        <Suspense fallback={<p className="empty">正在载入课程…</p>}>
          {Course && active ? (
            <Context.Provider value={{ lesson: active, study, focus, toggleFocus: () => setFocus(!focus), query }}>
              <Course key={active.id + query} />
            </Context.Provider>
          ) : id === '_gallery' ? (
            <Gallery />
          ) : (
            <Catalog chapter={chapter} study={study} filter={id} search={() => open('search')} />
          )}
        </Suspense>
      </main>
      {popup === 'drawer' && (
        <Modal title="课程目录" kind="drawer" close={close}>
          {nav}
        </Modal>
      )}
      {popup === 'search' && <SearchBox close={close} />}
      {popup === 'help' && (
        <Modal title="键盘快捷键" close={close}>
          <div className="shortcuts">
            {[
              'Ctrl / ⌘ K 或 /|搜索课程',
              'Space|播放或暂停',
              '←　→|后退或前进一步',
              'Shift + ← / →|跳至前后关键事件',
              'Home / End|第一步或最后一步',
              '1　2　3　4|0.5×、1×、2×、4×',
              'R|重置场景',
              'F|切换专注模式',
              '?|快捷键帮助',
              'Esc|关闭对话框或退出专注',
            ].map((s) => (
              <div className="between" key={s}>
                <kbd>{s.split('|')[0]}</kbd>
                {s.split('|')[1]}
              </div>
            ))}
          </div>
        </Modal>
      )}
    </div>
  )
}
