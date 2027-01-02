import { useState, useEffect, useLayoutEffect, useMemo, useRef, useContext, Suspense } from 'react'
import { ArrowRight, ArrowLeft, Play, Lightbulb, TriangleAlert } from 'lucide-react'
import { Context, StudyActions } from '../app/App'
import { lessons, routeFor } from '../app/study'
import { read, save } from '../app/router'
import { Chips, Table } from '../app/Catalog'
import { RichText } from '../ui/RichText'
import { restore, prepare, href, locateDemo } from '../viz/player/state'
import { useTracePlayer } from '../viz/player/useTracePlayer'
import { PlaybackBar } from '../viz/player/PlaybackBar'
import { Narration } from '../viz/lab/Narration'
import { VizCanvas } from '../viz/lab/VizCanvas'
import { Toolbar, Question } from '../viz/lab/LabToolbar'
import type { Config, Content, Definition } from './types'
const sections = ['演示', '原理', '复杂度', '易错点']
function jump(i: number) {
  document
    .getElementById('section-' + i)
    ?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' })
}
export function LessonPage({ lab, content }: { lab: Definition; content: Content }) {
  const { lesson: a, query, study, focus, toggleFocus } = useContext(Context)
  const [initial] = useState(() => restore(lab, a.id, query))
  const [c, config] = useState<Config>(initial),
    [msg, setMsg] = useState(initial.message)
  const [predict, toggle] = useState(() => read('predict', false))
  const [current, select] = useState(0),
    [available, height] = useState(580)
  const ref = useRef<HTMLDivElement>(null)
  const run = useMemo(() => prepare(lab, c), [lab, c.mode, c.scenario, c.variant, c.custom])
  const player = useTracePlayer(run.steps, initial.index, content.quizzes, predict, toggleFocus)
  const position = player.index
  const idx = lessons.indexOf(a)
  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => {
      const top = el.getBoundingClientRect().top + window.scrollY
      height(Math.max(436, Math.min(780, window.innerHeight - top - 18)))
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(document.querySelector('.lesson-head')!)
    window.addEventListener('resize', measure)
    return () => {
      resize.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [focus])
  useEffect(() => {
    const change = () => {
      const i =
        [3, 2, 1, 0].find(
          (i) => (document.getElementById('section-' + i)?.getBoundingClientRect().top ?? 999) < 150,
        ) ?? 0
      select(window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 3 ? 3 : Math.max(i, 0))
    }
    window.addEventListener('scroll', change, { passive: true })
    return () => window.removeEventListener('scroll', change)
  }, [])
  useEffect(() => {
    save('position:' + a.id, { ...c, index: position })
    try {
      if (location.hash.split('?')[0] === routeFor(a))
        history.replaceState(null, '', href(a.chapterId, a.id, c, position))
    } catch {
      /* file URLs may disallow history writes */
    }
  }, [a, c, position])
  function replace(next: Config) {
    player.reset()
    config(next)
    setMsg('')
  }
  function demo(i: number) {
    const target = locateDemo(lab, content.demos[i])
    config(target.config)
    setMsg('')
    player.reset(target.index)
    jump(0)
  }
  const Proof = lab.proof
  return (
    <div className="lesson">
      <div className="lesson-head">
        <div className="between">
          <h1>
            <span className="mono">{a.section}</span>
            {a.title}
          </h1>
          <StudyActions study={study} lesson={a} />
        </div>
        <p>{a.tagline}</p>
        <Chips lesson={a} />
      </div>
      <nav className="sections" aria-label="课内导航">
        {sections.map((s, i) => (
          <button key={s} aria-current={i === current ? 'location' : undefined} onClick={() => jump(i)}>
            {s}
          </button>
        ))}
      </nav>
      <div
        id="section-0"
        ref={ref}
        className="lab"
        style={{ '--height': available + 'px' } as React.CSSProperties}
      >
        <Toolbar
          lab={lab}
          c={c}
          apply={replace}
          position={position}
          changeOptions={(options) => config({ ...c, options })}
          predict={predict}
          toggle={() => {
            toggle(!predict)
            save('predict', !predict)
          }}
        />
        {msg && (
          <button className="notice" onClick={() => setMsg('')}>
            {msg}　关闭
          </button>
        )}
        <VizCanvas p={player} options={c.options ?? []} />
        <PlaybackBar p={player} />
        <Narration p={player} />
        {player.quiz && <Question quiz={player.quiz} done={player.resolve} />}
      </div>
      <section id="section-1">
        <h2>关键思路</h2>
        <p className="reading">
          <RichText text={content.intro} />
        </p>
        <div className="ideas">
          {content.ideas.map(([title, body], i) => (
            <article key={title}>
              <h3>
                <Lightbulb />
                {title}
              </h3>
              <p>
                <RichText text={body} />
              </p>
              <button onClick={() => demo(i)}>
                <Play />
                在演示中查看
              </button>
            </article>
          ))}
        </div>
      </section>
      <section id="section-2">
        <h2>复杂度与证明</h2>
        <p className="reading">
          <RichText text={content.cost} />
        </p>
        <Table items={[a]} />
        <Suspense fallback={<p>载入交互证明…</p>}>
          <Proof
            key={JSON.stringify([c.mode, c.scenario, c.variant, c.mode === 'height' ? null : c.custom])}
            mode={c.mode}
            seek={(n) => {
              player.reset(n)
              jump(0)
            }}
            apply={(v, focus = true) => {
              replace({ ...c, custom: v, random: false })
              if (focus) jump(0)
            }}
            values={run.data}
            index={position}
            variant={c.variant}
            scene={c.scenario}
          />
        </Suspense>
      </section>
      <section id="section-3">
        <h2>易错点</h2>
        <div className="pitfalls">
          {content.pitfalls.map(([title, explanation]) => (
            <article key={title}>
              <h3>
                <TriangleAlert />
                {title}
              </h3>
              <p>
                <RichText text={explanation} />
              </p>
            </article>
          ))}
        </div>
      </section>
      <nav className="pager">
        {[idx - 1, idx + 1].map((n, i) =>
          lessons[n] ? (
            <a key={n} href={routeFor(lessons[n])}>
              {!i && <ArrowLeft />}
              <div>
                <small>{i ? '下一节' : '上一节'}</small>
                <h3>{lessons[n].title}</h3>
              </div>
              {!!i && <ArrowRight />}
            </a>
          ) : (
            <span key={n} />
          ),
        )}
      </nav>
    </div>
  )
}
