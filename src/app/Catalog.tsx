import { TreeDemo } from './TreeDemo'
import { ArrowRight, Search, ArrowUpRight, Play, Bookmark, CircleCheck } from 'lucide-react'
import { CURRICULUM, type Chapter } from '../content/curriculum'
import { lessons, routeFor, collections, type Study } from './study'
import { buildHref, read } from './router'
import { MathFormula } from '../ui/MathFormula'
import type { Lesson, Saved } from '../lesson/types'
import { Thumbnail } from '../lesson/Thumbnail'
export function Chips({ lesson: a }: { lesson: Lesson }) {
  return (
    <div className="chips">
      {a.complexity.map(([op, tex]) => (
        <span key={op}>
          <MathFormula tex={tex} />
          {op}
        </span>
      ))}
    </div>
  )
}
export function Table({ items }: { items: Lesson[] }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>操作或指标</th>
            <th>复杂度与结论</th>
            <th>适用条件</th>
          </tr>
        </thead>
        <tbody>
          {items.flatMap((a) =>
            a.complexity.map(([op, tex, note]) => (
              <tr key={a.id + op}>
                <td>
                  {items.length > 1 && <a href={routeFor(a)}>{a.section}　</a>}
                  {op}
                </td>
                <td>
                  <MathFormula tex={tex} />
                </td>
                <td>{note}</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  )
}
export function Catalog({
  chapter,
  study,
  filter,
  search,
}: {
  chapter?: Chapter
  study: Study
  filter: string
  search: () => void
}) {
  const collection = filter === 'saved' || filter === 'learned' ? filter : null
  const home = !collection && !chapter
  const recent = lessons.find((a) => a.id === study.recent)
  const last = recent && read<Saved | null>('position:' + recent.id, null)
  return (
    <div className="catalog">
      {home ? (
        <>
          <div className="welcome">
            <div className="welcome-intro">
              <h1>数据结构与算法</h1>
              <p>从一次查找开始，看算法怎样一步步得到答案。</p>
              <div className="welcome-controls">
                <a
                  className={'primary ' + (recent ? 'resume' : 'start')}
                  href={recent ? buildHref(recent.chapterId, recent.id, 'resume=1') : routeFor(lessons[0])}
                >
                  <Play fill="currentColor" />
                  {recent ? '继续学习' : '开始学习'}
                </a>
                <button className="big-search" onClick={search}>
                  <Search />
                  搜索算法或概念…<kbd>Ctrl K</kbd>
                </button>
              </div>
              {recent && (
                <small className="last-lesson">
                  上次学到　{recent.title}
                  {last && ' · 第 ' + (last.index + 1) + ' 步'}
                </small>
              )}
            </div>
            <TreeDemo />
          </div>
          <div className="jump">
            {CURRICULUM.map((c) => (
              <button
                key={c.id}
                data-chapter={c.number}
                onClick={() =>
                  document.getElementById(c.id)?.scrollIntoView({
                    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
                  })
                }
              >
                {c.id.slice(2)}　{c.title}
              </button>
            ))}
          </div>
        </>
      ) : chapter ? (
        <>
          <small>第 {chapter.number} 章</small>
          <h1>{chapter.title}</h1>
          <p className="intro">{chapter.intro}</p>
        </>
      ) : (
        collection && (
          <h1>
            {collections[collection]} <small>{study[collection].length} 个实验</small>
          </h1>
        )
      )}
      {collection && !study[collection].length && (
        <div className="empty">
          {collection === 'saved'
            ? '点击课程卡的书签收藏实验，方便下次复习。'
            : '能独立完成推演后，点击卡片上的勾选图标标记掌握。'}
          　<a href={buildHref()}>浏览课程总览</a>
        </div>
      )}
      {(chapter ? [chapter] : CURRICULUM).map((c) => {
        const items = c.algorithms.filter((a) => !collection || study[collection].includes(a.id))
        return (
          !!items.length && (
            <section id={c.id} key={c.id} data-chapter={c.number}>
              {!chapter ? (
                <div className="between chapter-title">
                  <h2>
                    <span>{c.id.slice(2)}</span>
                    {c.title}
                  </h2>
                  <a href={buildHref(c.id)}>
                    章节导读 <ArrowRight />
                  </a>
                </div>
              ) : (
                <h2>推荐学习顺序</h2>
              )}
              {home && <p className="abstract">{c.intro.split('。')[0]}。</p>}
              <div className={chapter ? 'course-list' : 'cards'}>
                {items.map((a, i) => {
                  const pre = lessons.find((l) => l.id === a.prereq)
                  return (
                    <div className="card" key={a.id} aria-label={a.title}>
                      {chapter && <span className="ordinal">{i + 1}</span>}
                      <a href={routeFor(a)} className="card-content">
                        <div className="illustration">
                          <Thumbnail id={a.id} />
                        </div>
                        <div className="card-text">
                          <small className="mono">
                            {a.section}
                            {study.visited?.includes(a.id) && '　访问过'}
                          </small>
                          <h3>
                            {a.title}
                            <ArrowUpRight />
                          </h3>
                          <p>{a.tagline}</p>
                          <Chips lesson={a} />
                        </div>
                      </a>
                      {chapter && pre && (
                        <a className="pre" href={routeFor(pre)}>
                          建议先学　{pre.title} →
                        </a>
                      )}
                      <div className="card-actions">
                        <button
                          aria-label={(study.learned.includes(a.id) ? '取消掌握' : '标记掌握') + a.title}
                          data-tip={study.learned.includes(a.id) ? '已掌握' : '标记掌握'}
                          aria-pressed={study.learned.includes(a.id)}
                          onClick={() => study.toggle('learned', a.id)}
                        >
                          <CircleCheck />
                        </button>
                        <button
                          data-tip={study.saved.includes(a.id) ? '已收藏' : '收藏'}
                          aria-label={(study.saved.includes(a.id) ? '取消收藏' : '收藏') + a.title}
                          aria-pressed={study.saved.includes(a.id)}
                          onClick={() => study.toggle('saved', a.id)}
                        >
                          <Bookmark fill={study.saved.includes(a.id) ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        )
      })}
      {chapter && (
        <section>
          <h2>本章复杂度速查</h2>
          <Table items={chapter.algorithms} />
        </section>
      )}
    </div>
  )
}
