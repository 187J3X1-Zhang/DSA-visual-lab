import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Compass,
  Layers,
  X,
} from 'lucide-react';
import type { ChapterMeta } from '../../types/curriculum';

interface SidebarProps {
  chapters: ChapterMeta[];
  activeChapterId: string | null;
  activeAlgorithmId: string | null;
  onSelectHome: () => void;
  onSelectChapter: (chapterId: string) => void;
  onSelectAlgorithm: (chapterId: string, algorithmId: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  chapters,
  activeChapterId,
  activeAlgorithmId,
  onSelectHome,
  onSelectChapter,
  onSelectAlgorithm,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => ({
    [activeChapterId ?? 'ch06']: true,
  }));

  const isChapterOpen = (id: string) => expanded[id] ?? (activeChapterId === id);

  const toggleExpand = (id: string) => {
    setExpanded((prev) => ({ ...prev, [id]: !isChapterOpen(id) }));
  };

  const content = (
    <div className="flex h-full flex-col bg-white border-r border-[var(--border-soft)]">
      {/* Brand header */}
      <div className="flex items-center justify-between border-b border-[var(--border-soft)] bg-gradient-to-r from-blue-900 to-blue-700 px-5 py-4.5 text-white">
        <button
          type="button"
          onClick={() => {
            onSelectHome();
            onCloseMobile();
          }}
          className="flex items-center gap-3 text-left group"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/15 border border-white/25 text-white font-mono text-xs font-bold">
            DSA
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white group-hover:text-blue-100 transition leading-snug">
              DSA Visual Lab
            </div>
            <div className="text-xs text-blue-100/90 leading-snug">
              算法原理与复杂度可视化
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden rounded-lg p-1.5 text-blue-100 hover:bg-white/15"
          aria-label="关闭侧边栏"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Nav list */}
      <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1.5">
        <button
          type="button"
          onClick={() => {
            onSelectHome();
            onCloseMobile();
          }}
          className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
            activeChapterId === null
              ? 'bg-blue-50 text-blue-900 border-l-3 border-blue-700'
              : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          <Compass className="h-4 w-4 text-blue-700" />
          <span>章节总览</span>
        </button>

        <div className="px-3 pt-4 pb-1 text-xs font-bold tracking-wider text-[var(--ink-muted)]">
          目录导航
        </div>

        {chapters.map((chapter) => {
          const isReady = chapter.status === 'ready';
          const isOpen = isChapterOpen(chapter.id);
          const isCurrentChapter = activeChapterId === chapter.id;

          const groups: { title: string; items: typeof chapter.algorithms }[] = [];
          if (isReady) {
            for (const alg of chapter.algorithms) {
              const last = groups[groups.length - 1];
              if (!last || last.title !== alg.groupTitle) {
                groups.push({ title: alg.groupTitle, items: [alg] });
              } else {
                last.items.push(alg);
              }
            }
          }

          return (
            <div key={chapter.id} className="space-y-1">
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => {
                    if (isReady) {
                      toggleExpand(chapter.id);
                    } else {
                      onSelectChapter(chapter.id);
                      onCloseMobile();
                    }
                  }}
                  className={`flex flex-1 items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition ${
                    isCurrentChapter && !activeAlgorithmId
                      ? 'bg-blue-50 text-blue-900 font-bold'
                      : isReady
                        ? 'text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] font-semibold'
                        : 'text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {isReady ? (
                      isOpen ? (
                        <ChevronDown className="h-4 w-4 shrink-0 text-blue-700" />
                      ) : (
                        <ChevronRight className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" />
                      )
                    ) : (
                      <Layers className="h-4 w-4 shrink-0 opacity-50" />
                    )}
                    <span className="font-mono text-xs text-blue-700/80 font-semibold">
                      {String(chapter.number).padStart(2, '0')}
                    </span>
                    <span className="truncate">{chapter.title}</span>
                  </span>
                </button>
              </div>

              {isReady && isOpen && (
                <div className="ml-4 border-l-2 border-blue-100 pl-3 py-1 space-y-2.5">
                  {groups.map((grp) => (
                    <div key={grp.title} className="space-y-1">
                      <div className="px-2 py-0.5 text-xs font-bold text-[var(--ink-muted)]">
                        {grp.title}
                      </div>
                      {grp.items.map((alg) => {
                        const isAlgActive =
                          isCurrentChapter && activeAlgorithmId === alg.id;
                        return (
                          <button
                            key={alg.id}
                            type="button"
                            onClick={() => {
                              onSelectAlgorithm(chapter.id, alg.id);
                              onCloseMobile();
                            }}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm leading-snug transition ${
                              isAlgActive
                                ? 'bg-blue-50 text-blue-900 font-bold border border-blue-200 shadow-2xs'
                                : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-blue-900'
                            }`}
                          >
                            <span className="truncate">{alg.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-76 shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-80 max-w-[88vw] h-full shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
