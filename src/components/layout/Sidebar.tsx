import { useState } from 'react';
import { Bookmark, CircleCheck, ChevronDown, LayoutGrid, Network, X } from 'lucide-react';
import { CURRICULUM } from '../../registry/curriculum';
import { lessons, routeFor, type Study } from '../../study';

interface Props {
  study: Study;
  current: string;
  activeId?: string;
  close: () => void;
}

export function Sidebar({ study, current, activeId, close }: Props) {
  const [expanded, setExpanded] = useState<string | null>(null);
  const links = [
    { id: '', name: '实验总览', icon: LayoutGrid },
    { id: 'saved', name: '我的收藏', icon: Bookmark, count: study.saved.length },
    { id: 'learned', name: '已掌握', icon: CircleCheck, count: study.learned.length },
  ];
  const progress = Math.round(study.learned.length / lessons.length * 100);
  return (
    <div className="lab-sidebar">
      <div className="lab-brand">
        <a href="#/" onClick={close}><Network size={33} strokeWidth={2.3}/>DSA Visual Lab</a>
        <button className="lab-mobile" onClick={close} aria-label="关闭目录"><X size={20}/></button>
      </div>
      <nav aria-label="实验目录">
        {links.map(({ id, name, icon: Icon, count }) => (
          <a key={id} className="nav-entry" href={'#/' + id} onClick={close}
            aria-current={current === id ? 'page' : undefined}>
            <Icon size={18}/>{name}<span className="nav-count">{count}</span>
          </a>
        ))}
        <h2>课程章节</h2>
        {CURRICULUM.map(ch => {
          const open = (expanded ?? (activeId ? current : '')) === ch.id;
          return <div key={ch.id}>
            <div className={'nav-chapter' + (ch.id === current ? ' selected' : '')}>
              <a href={'#/' + ch.id} onClick={close} aria-current={ch.id === current && !activeId ? 'page' : undefined}>
                <span>{String(ch.number).padStart(2,'0')}</span>{ch.title}
              </a>
              <button aria-expanded={open} aria-label={(open ? '收起' : '展开') + ch.title}
                onClick={() => setExpanded(open ? '' : ch.id)}><ChevronDown size={15}/></button>
            </div>
            {open && <div className="nav-lessons">{ch.algorithms.map(a => (
              <a key={a.id} aria-current={a.id === activeId ? 'page' : undefined}
                href={routeFor(a)} onClick={close}>{a.title}</a>
            ))}</div>}
          </div>;
        })}
      </nav>
      <footer>
        <div>掌握进度 <b>{study.learned.length} / {lessons.length}</b></div>
        <progress value={study.learned.length} max={lessons.length} aria-label="已掌握的实验数"/>
        <small>{study.temporary ? '当前无法保存，仅本次有效' : '保存在此浏览器'} · {progress}%</small>
      </footer>
    </div>
  );
}
