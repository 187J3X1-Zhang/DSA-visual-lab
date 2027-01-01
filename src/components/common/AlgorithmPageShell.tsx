import { useRef, type ReactNode } from 'react';
import { Sparkles, BookOpen, Sigma } from 'lucide-react';
import type { ComplexityMetric } from '../../types/curriculum';
import { ComplexityCards } from './ComplexityCards';

interface AlgorithmPageShellProps {
  sectionCode: string;
  title: string;
  subtitle: string;
  coreIdea: string;
  complexityMetrics: ComplexityMetric[];
  visualization: ReactNode;
  explanation: ReactNode;
  complexityLab: ReactNode;
}

export function AlgorithmPageShell({
  sectionCode,
  title,
  subtitle,
  coreIdea,
  complexityMetrics,
  visualization,
  explanation,
  complexityLab,
}: AlgorithmPageShellProps) {
  const stage = useRef<HTMLElement>(null);
  const concepts = useRef<HTMLElement>(null);
  const proof = useRef<HTMLElement>(null);
  return (
    <div className="mx-auto max-w-6xl space-y-11 pb-24">
      {/* Header + Core Idea */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center rounded-full bg-blue-50 border border-blue-200 px-3.5 py-0.5 text-xs font-bold tracking-wide text-blue-800">
            {sectionCode}
          </span>
          <span className="text-sm text-[var(--ink-muted)]">{subtitle}</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink-primary)]">
          {title}
        </h1>
        <div className="flex items-start gap-3.5 rounded-2xl border border-blue-200/90 border-l-4 border-l-blue-700 bg-gradient-to-r from-blue-50/85 to-white px-6 py-4.5 shadow-2xs">
          <Sparkles className="mt-1.5 h-5 w-5 shrink-0 text-blue-700" />
          <p className="text-base leading-8 text-[var(--ink-primary)]">
            <span className="font-bold text-blue-900">核心思路：</span>
            {coreIdea}
          </p>
        </div>
        <nav className="lab-jump" aria-label="实验内跳转">
          <button onClick={() => stage.current?.scrollIntoView()}>交互演示</button>
          <button className="jump-player" onClick={() => stage.current?.querySelector('[data-player]')?.scrollIntoView({ block: 'center' })}>播放控制</button>
          <button onClick={() => concepts.current?.scrollIntoView()}>算法原理</button>
          <button onClick={() => proof.current?.scrollIntoView()}>复杂度证明</button>
        </nav>
      </header>

      {/* Hero Interactive Visualization Stage */}
      <section
        ref={stage} aria-label="交互式可视化舞台"
        className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        {visualization}
      </section>

      {/* Algorithm Principle & Key Insights */}
      <section ref={concepts} className="space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-soft)] pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <h2 className="text-xl font-bold text-[var(--ink-primary)]">
            算法原理与关键难点
          </h2>
        </div>
        <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-6 sm:p-8 space-y-6 text-base leading-8 text-[var(--ink-secondary)] shadow-2xs">
          {explanation}
        </div>
      </section>

      {/* Dedicated Complexity Analysis & Interactive Proof Lab */}
      <section ref={proof} className="space-y-5">
        <div className="flex items-center gap-2.5 border-b border-[var(--border-soft)] pb-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <Sigma className="h-4.5 w-4.5" />
          </span>
          <h2 className="text-xl font-bold text-[var(--ink-primary)]">
            复杂度分析与交互式证明
          </h2>
        </div>
        <ComplexityCards metrics={complexityMetrics} />
        <div className="space-y-6">
          {complexityLab}
        </div>
      </section>
    </div>
  );
}
