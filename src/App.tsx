import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { CURRICULUM } from './registry/curriculum';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardHome } from './components/layout/DashboardHome';
import { ChapterPlaceholder } from './components/layout/ChapterPlaceholder';

interface RouteState {
  chapterId: string | null;
  algorithmId: string | null;
}

function parseHash(): RouteState {
  const raw = window.location.hash.replace(/^#\/?/, '').trim();
  if (!raw) return { chapterId: null, algorithmId: null };
  const [chapterId, algorithmId] = raw.split('/');
  const chapter = CURRICULUM.find((c) => c.id === chapterId);
  if (!chapter) return { chapterId: null, algorithmId: null };
  if (algorithmId && chapter.algorithms.some((a) => a.id === algorithmId)) {
    return { chapterId: chapter.id, algorithmId };
  }
  return { chapterId: chapter.id, algorithmId: null };
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parseHash());
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (chapterId: string | null, algorithmId: string | null) => {
    const nextHash = chapterId
      ? algorithmId
        ? `#/${chapterId}/${algorithmId}`
        : `#/${chapterId}`
      : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute({ chapterId, algorithmId });
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const activeChapter = route.chapterId
    ? CURRICULUM.find((c) => c.id === route.chapterId) ?? null
    : null;
  const activeAlgorithm =
    activeChapter && route.algorithmId
      ? activeChapter.algorithms.find((a) => a.id === route.algorithmId) ?? null
      : null;

  const ActiveComponent = activeAlgorithm?.component;

  return (
    <div className="min-h-screen flex bg-[var(--surface-page)] text-[var(--ink-primary)]">
      <Sidebar
        chapters={CURRICULUM}
        activeChapterId={route.chapterId}
        activeAlgorithmId={route.algorithmId}
        onSelectHome={() => navigate(null, null)}
        onSelectChapter={(cid) => navigate(cid, null)}
        onSelectAlgorithm={(cid, aid) => navigate(cid, aid)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border-soft)] bg-white/95 backdrop-blur px-4 py-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-sm font-semibold text-blue-900"
          >
            <Menu className="h-4.5 w-4.5" />
            <span>目录</span>
          </button>
          <span className="text-sm font-bold text-[var(--ink-primary)] truncate max-w-[65vw]">
            {activeAlgorithm
              ? activeAlgorithm.title
              : activeChapter
                ? `第 ${activeChapter.number} 章 · ${activeChapter.title}`
                : 'DSA Visual Lab'}
          </span>
        </header>

        <main className="flex-1 px-5 sm:px-10 py-7 sm:py-10">
          {ActiveComponent ? (
            <ActiveComponent />
          ) : activeChapter ? (
            <ChapterPlaceholder
              chapter={activeChapter}
              onGoToCh14={() => navigate('ch06', 'bst-ops')}
            />
          ) : (
            <DashboardHome
              chapters={CURRICULUM}
              onSelectChapter={(cid) => navigate(cid, null)}
              onSelectAlgorithm={(cid, aid) => navigate(cid, aid)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
