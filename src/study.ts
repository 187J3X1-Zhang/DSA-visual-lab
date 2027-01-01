import { useEffect, useState } from 'react';
import type { AlgorithmMeta } from './types/curriculum';
import { CURRICULUM } from './registry/curriculum';

export const lessons = CURRICULUM.flatMap(ch => ch.algorithms.filter(a => a.component && a.status === 'ready'));
export const routeFor = (a: AlgorithmMeta) => '#/' + a.chapterId + '/' + a.id;
export const collections = { saved: '我的收藏', learned: '已掌握' };
type Collection = keyof typeof collections;

const aliases: Record<string, string> = {
  'red-black': 'rbt 双红 双黑', 'b-tree': 'B树', 'boyer-moore': 'BM BC GS SS',
  'karp-rabin': 'KR RK', 'skip-list': '跳表', 'range-tree': '分数级联 fractional cascading',
  'quicksort': '快速排序', 'hash-lazy': '哈希表', 'collision-probing': '哈希 平方试探',
  'binary-heap': 'heapify', 'splay-tree': '伸展树', 'avl-fib-proof': '斐波那契',
};

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().replace(/[\s·–-]/g, '');
export function searchLessons(query: string) {
  const terms = query.trim().split(/\s+/).map(normalize);
  return lessons.filter(a => {
    const chapter = CURRICULUM.find(c => c.id === a.chapterId)!;
    const text = normalize([a.title, a.subtitle, a.sectionCode, a.id, a.coreIdea, aliases[a.id],
      chapter.title, '第' + chapter.number + '章', a.chapterId].join(' '));
    return terms.every(term => {
      const number = /^(?:ch|第)?0?(\d{1,2})章?$/.exec(term);
      return number ? chapter.number === Number(number[1]) : text.includes(term);
    });
  });
}

interface Progress { saved: string[]; learned: string[]; recent?: string }
const key = 'dsa-visual-lab:study:v1';
function readProgress(): Progress {
  try {
    const data = JSON.parse(localStorage.getItem(key) ?? '{}');
    const valid = (value: unknown) => lessons.filter(a => Array.isArray(value) && value.includes(a.id)).map(a => a.id);
    return { saved: valid(data.saved), learned: valid(data.learned), recent: data.recent };
  } catch {
    return { saved: [], learned: [] };
  }
}

export function useStudy(active?: AlgorithmMeta) {
  const [progress, set] = useState(readProgress);
  const [temporary, setTemporary] = useState(false);
  useEffect(() => {
    if (active) set(old => ({ ...old, recent: active.id }));
  }, [active]);
  useEffect(() => {
    try {
      const value = JSON.stringify(progress);
      if (localStorage.getItem(key) !== value) localStorage.setItem(key, value);
    } catch { setTemporary(true); }
  }, [progress]);
  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) set(readProgress());
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function toggle(type: Collection, id: string) {
    set(old => {
      const ids = old[type];
      return { ...old, [type]: ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id] };
    });
  }
  return { ...progress, toggle, temporary };
}
export type Study = ReturnType<typeof useStudy>;
