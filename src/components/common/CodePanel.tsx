import { useState } from 'react';
import { Code2, ChevronDown, ChevronUp } from 'lucide-react';

interface CodePanelProps {
  title?: string;
  lines: string[];
  activeLines?: number[];
  defaultOpen?: boolean;
}

export function CodePanel({
  title = '参考实现（C++）',
  lines,
  activeLines = [],
  defaultOpen = true,
}: CodePanelProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-[var(--border-soft)] bg-white overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-sm font-semibold text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] transition"
      >
        <span className="inline-flex items-center gap-2">
          <Code2 className="h-4.5 w-4.5 text-blue-700" />
          {title}
        </span>
        {open ? <ChevronUp className="h-4.5 w-4.5" /> : <ChevronDown className="h-4.5 w-4.5" />}
      </button>

      {open && (
        <div className="border-t border-[var(--border-soft)] bg-[#f8fbff] py-3 font-mono text-[15px] leading-7 overflow-x-auto">
          {lines.map((line, idx) => {
            const lineNo = idx + 1;
            const isActive = activeLines.includes(lineNo);
            return (
              <div
                key={lineNo}
                className={`flex items-start px-4 py-0.5 transition-colors ${
                  isActive
                    ? 'bg-blue-100/80 border-l-4 border-blue-700 text-[var(--ink-primary)] font-semibold'
                    : 'border-l-4 border-transparent text-[var(--ink-secondary)]'
                }`}
              >
                <span className="w-8 shrink-0 select-none text-right pr-3.5 text-xs text-[var(--ink-muted)] opacity-70">
                  {lineNo}
                </span>
                <pre className="whitespace-pre m-0 font-mono">{line}</pre>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
