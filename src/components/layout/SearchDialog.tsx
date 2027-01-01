import { useEffect, useRef, useState } from 'react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { routeFor, searchLessons } from '../../study';

export function SearchDialog({ close }: { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const matches = searchLessons(query);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    ref.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' });
  }, [index, query]);
  return (
    <dialog className="lab-search" ref={ref} aria-label="搜索全部实验" onCancel={close}
      onClick={event => { if (event.target === ref.current) close(); }}>
      <div>
        <form onSubmit={event => {
          event.preventDefault();
          if (matches[index]) { window.location.hash = routeFor(matches[index]); close(); }
        }}>
          <Search size={20}/>
          <input type="search" role="combobox" aria-expanded="true" aria-controls="results"
            aria-activedescendant={matches.length ? 'result-' + index : undefined}
            placeholder="输入算法名、章节号或关键词" aria-label="搜索算法" value={query}
            onChange={e => { setQuery(e.target.value); setIndex(0); }}
            onKeyDown={e => {
              if (e.nativeEvent.isComposing || !matches.length) return;
              if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                setIndex((index + (e.key === 'ArrowDown' ? 1 : -1) + matches.length) % matches.length);
              }
            }}/>
          <button type="button" onClick={close} aria-label="关闭搜索"><X size={18}/></button>
        </form>
        <div id="results" role="listbox" aria-label="搜索结果">
          {matches.map((a, i) => (
            <a href={routeFor(a)} key={a.id} id={'result-' + i} role="option" tabIndex={-1}
              aria-selected={i === index} onClick={close}>
              <span>{a.sectionCode.split('-')[0]}</span>{a.title}{i === index && <CornerDownLeft size={16}/>}
            </a>
          ))}
          {!matches.length && <p>没有匹配的实验，试试「红黑树」「KMP」或「14」。</p>}
        </div>
        <footer>{matches.length} 个实验 <span>↑ ↓ 选择　Enter 打开　Esc 关闭</span></footer>
      </div>
    </dialog>
  );
}
