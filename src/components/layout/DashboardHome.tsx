import { useState } from 'react';
import { ArrowRight, BookOpen } from 'lucide-react';
import type { ChapterMeta } from '../../types/curriculum';

interface DashboardHomeProps {
  chapters: ChapterMeta[];
  onSelectChapter: (chapterId: string) => void;
  onSelectAlgorithm: (chapterId: string, algorithmId: string) => void;
}

export function DashboardHome({
  chapters,
  onSelectChapter,
  onSelectAlgorithm,
}: DashboardHomeProps) {
  const readyChapters = chapters.filter((c) => c.status === 'ready');
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    readyChapters[0]?.id ?? 'ch06',
  );

  const activeChapter =
    chapters.find((c) => c.id === selectedChapterId) ?? readyChapters[0] ?? chapters[0];

  return (
    <div className="mx-auto max-w-6xl space-y-10 pb-24">
      {/* Refined Academic Hero */}
      <section className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-900 via-blue-800 to-blue-700 px-7 py-8 sm:px-10 sm:py-10 text-white shadow-sm space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1 text-xs font-semibold tracking-wide text-blue-50">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Data Structures &amp; Algorithms · 交互式原理与复杂度实验室</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
          数据结构与算法可视化导览
        </h1>
        <p className="max-w-3xl text-base leading-8 text-blue-50/95">
          先在交互舞台中逐步观察指针、树形与数据的演化，再对照下方原理剖析与复杂度证明，把握每种算法的核心权衡与易错难点。
        </p>
      </section>

      {/* Chapter Selector Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-[var(--ink-primary)]">
            选择章节
          </h2>
          <span className="text-sm text-[var(--ink-muted)]">
            点击章节切换下方实验列表
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {chapters.map((ch) => {
            const isReady = ch.status === 'ready';
            const isSelected = activeChapter?.id === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => {
                  if (isReady) {
                    setSelectedChapterId(ch.id);
                  } else {
                    onSelectChapter(ch.id);
                  }
                }}
                className={`rounded-2xl border p-5 text-left transition ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50/90 shadow-sm ring-2 ring-blue-600/20'
                    : 'border-[var(--border-soft)] bg-white hover:border-blue-400 hover:shadow-2xs'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-xs font-bold ${
                      isSelected ? 'text-blue-800' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    CH {String(ch.number).padStart(2, '0')}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      isSelected
                        ? 'bg-blue-700 text-white'
                        : 'bg-blue-50 text-blue-800'
                    }`}
                  >
                    {ch.algorithms.length} 节
                  </span>
                </div>
                <div className="mt-2.5 text-lg font-bold text-[var(--ink-primary)]">
                  {ch.title}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)] line-clamp-2">
                  {ch.summary}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Chapter Modules Panel */}
      {activeChapter && activeChapter.algorithms.length > 0 && (
        <section className="space-y-6 rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 shadow-sm">
          <div className="border-b border-[var(--border-soft)] pb-5">
            <div className="text-xs font-bold tracking-wider uppercase text-blue-700">
              Chapter {String(activeChapter.number).padStart(2, '0')} · {activeChapter.englishTitle}
            </div>
            <h3 className="text-2xl font-bold text-[var(--ink-primary)] mt-1">
              第 {activeChapter.number} 章 · {activeChapter.title}
            </h3>
            <p className="text-base text-[var(--ink-secondary)] mt-2 leading-8">
              {activeChapter.summary}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {activeChapter.algorithms.map((alg) => (
              <button
                key={alg.id}
                type="button"
                onClick={() => onSelectAlgorithm(activeChapter.id, alg.id)}
                className="group flex flex-col justify-between rounded-2xl border border-[var(--border-soft)] bg-[#f9fbff] p-6 text-left transition hover:border-blue-600 hover:bg-white hover:shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-blue-50 border border-blue-200 px-2.5 py-0.5 text-xs font-bold text-blue-800">
                      {alg.sectionCode}
                    </span>
                    <ArrowRight className="h-5 w-5 text-[var(--ink-muted)] transition-transform group-hover:translate-x-1 group-hover:text-blue-700" />
                  </div>
                  <div className="text-xl font-bold text-[var(--ink-primary)] group-hover:text-blue-900">
                    {alg.title}
                  </div>
                  <p className="text-sm leading-7 text-[var(--ink-secondary)]">
                    {alg.coreIdea}
                  </p>
                </div>
                <div className="mt-5 pt-3.5 border-t border-[var(--border-soft)] flex flex-wrap gap-2">
                  {alg.complexityHighlights.slice(0, 3).map((m) => (
                    <span
                      key={m.label}
                      className="rounded-md bg-white border border-blue-100 px-3 py-0.5 text-xs font-medium text-blue-900/85"
                    >
                      {m.label}
                    </span>
                  ))}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
