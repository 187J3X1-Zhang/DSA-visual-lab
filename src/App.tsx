import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Menu, PanelLeft, Search } from 'lucide-react';
import { CURRICULUM } from './registry/curriculum';
import { Sidebar } from './components/layout/Sidebar';
import { DashboardHome } from './components/layout/DashboardHome';
import { SearchDialog } from './components/layout/SearchDialog';
import { StudyActions } from './components/layout/StudyActions';
import { collections, lessons, routeFor, useStudy } from './study';
import './lab.css';

function parseHash() {
  const [id, moduleId] = location.hash.replace(/^#\/?/, '').split('/');
  const chapter = CURRICULUM.find(c => c.id === id);
  const active = chapter?.algorithms.find(a => a.id === moduleId && a.component);
  const current = chapter?.id ?? (id === 'saved' || id === 'learned' ? id : '');
  return { current, chapter, active };
}

export default function App() {
  const [{ current, chapter, active }, setRoute] = useState(parseHash);
  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const study = useStudy(active);
  const label = chapter?.title ?? (current === 'saved' || current === 'learned' ? collections[current] : '实验总览');
  const Active = active?.component;
  const index = active ? lessons.indexOf(active) : -1;

  useEffect(() => {
    const change = () => {
      drawer.current?.close();
      setSearch(false);
      setRoute(parseHash());
      window.scrollTo(0, 0);
    };
    const shortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        drawer.current?.close();
        setSearch(true);
      }
    };
    window.addEventListener('hashchange', change);
    window.addEventListener('keydown', shortcut);
    return () => {
      window.removeEventListener('hashchange', change);
      window.removeEventListener('keydown', shortcut);
    };
  }, []);
  useEffect(() => {
    document.title = (active?.title ?? label) + ' · DSA Visual Lab';
  }, [active, label]);

  const nav = <Sidebar key={current} current={current} study={study} activeId={active?.id}
    close={() => drawer.current?.close()}/>;
  return <div className="lab-app">
    {!collapsed && <aside className="lab-desktop">{nav}</aside>}
    <dialog ref={drawer} className="lab-drawer" aria-label="课程目录"
      onClick={event => { if (event.target === drawer.current) drawer.current.close(); }}>{nav}</dialog>
    <div className="lab-main">
      <header className="lab-tools">
        <button className="lab-mobile" aria-label="打开目录" onClick={() => drawer.current?.showModal()}><Menu size={21}/></button>
        <button className="lab-desktop" title={collapsed ? '展开目录' : '收起目录'} aria-expanded={!collapsed}
          onClick={() => setCollapsed(!collapsed)}><PanelLeft size={19}/></button>
        <nav aria-label="当前位置">
          {current && <><a href="#/">实验总览</a><ChevronRight size={15}/></>}
          {active ? <><a href={'#/' + current}>{label}</a><ChevronRight size={15}/><b>{active.title}</b></> : <b>{label}</b>}
        </nav>
        <button className="search-trigger" aria-label="搜索实验" onClick={() => setSearch(true)}>
          <Search size={17}/><span>搜索实验</span><kbd>Ctrl K</kbd>
        </button>
        {active && <StudyActions study={study} id={active.id}/>}
      </header>
      <main>
        {Active && active ? <div className="lab-lesson">
          <Active key={active.id}/>
          <nav className="lab-pager" aria-label="切换实验">
            {lessons[index-1] && <a href={routeFor(lessons[index-1])}><ArrowLeft size={16}/> {lessons[index-1].title}</a>}
            {lessons[index+1] && <a href={routeFor(lessons[index+1])}>{lessons[index+1].title} <ArrowRight size={16}/></a>}
          </nav>
        </div> : <DashboardHome current={current} study={study}/>}
      </main>
    </div>
    {search && <SearchDialog close={() => setSearch(false)}/>}
  </div>;
}
