import { ArrowLeft } from 'lucide-react';
import type { ChapterMeta } from '../../types/curriculum';

interface ChapterPlaceholderProps {
  chapter: ChapterMeta;
  onGoToCh14: () => void;
}

export function ChapterPlaceholder({ chapter, onGoToCh14 }: ChapterPlaceholderProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-16">
      <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 space-y-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3.5 py-1 text-xs font-bold text-blue-800">
            Chapter {String(chapter.number).padStart(2, '0')}
          </span>
          <button
            type="button"
            onClick={onGoToCh14}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition"
          >
            <ArrowLeft className="h-4 w-4" />
            返回其他章节
          </button>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[var(--ink-primary)]">
            第 {chapter.number} 章 · {chapter.title}
          </h1>
          <p className="mt-2 text-base leading-8 text-[var(--ink-secondary)]">
            {chapter.englishTitle} — {chapter.summary}
          </p>
        </div>
      </div>
    </div>
  );
}
