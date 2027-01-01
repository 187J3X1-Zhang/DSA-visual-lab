import { Bookmark, CheckCircle2, Circle } from 'lucide-react';
import type { Study } from '../../study';

export function StudyActions({ study, id }: { study: Study; id: string }) {
  const saved = study.saved.includes(id);
  const learned = study.learned.includes(id);
  return <>
    <button className="lab-master" aria-pressed={learned} onClick={() => study.toggle('learned', id)}>
      {learned ? <CheckCircle2 size={16}/> : <Circle size={16}/>}
      {learned ? '已掌握' : '标记掌握'}
    </button>
    <button className="lab-save" aria-pressed={saved} aria-label="收藏实验"
      title={saved ? '取消收藏' : '收藏实验'} onClick={() => study.toggle('saved', id)}>
      <Bookmark size={18} fill={saved ? 'currentColor' : 'none'}/>
    </button>
  </>;
}
