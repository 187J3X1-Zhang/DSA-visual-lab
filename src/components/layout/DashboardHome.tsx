import { ArrowRight, BookOpen, FolderOpen, Play } from 'lucide-react';
import { CURRICULUM } from '../../registry/curriculum';
import { collections, lessons, routeFor, type Study } from '../../study';
import { StudyActions } from './StudyActions';
import { Diagram } from './Diagram';
import { TreeDemo } from './TreeDemo';

export function DashboardHome({ current, study }: { current: string; study: Study }) {
  const collection = current === 'saved' || current === 'learned' ? current : null;
  const selected = CURRICULUM.find(c => c.id === current);
  const recent = lessons.find(a => a.id === study.recent);
  const chapters = selected ? [selected] : CURRICULUM;
  return <div className="lab-dashboard">
    {collection ? <h1>{collections[collection]} <small>{study[collection].length}</small></h1> :
      !selected && <div className="lab-hero">
        <div className="hero-copy">
          <span><BookOpen size={16}/>{chapters.length} 章 <i/> {lessons.length} 个交互实验</span>
          <h1>数据结构与算法</h1>
          <p>逐步播放算法，对照代码，推导时间复杂度。</p>
          <a href={routeFor(recent ?? lessons[0])}><Play size={15} fill="currentColor"/>
            {recent ? '继续学习' : '开始学习'}<ArrowRight size={16}/></a>
          {recent && <small>{recent.title}</small>}
        </div>
        <TreeDemo/>
      </div>}
    {collection && !study[collection].length && <div className="lab-empty">
      <FolderOpen size={36}/>
      <h2>{collection === 'saved' ? '还没有收藏实验' : '还没有标记掌握的实验'}</h2>
      <p>{collection === 'saved' ? '点击实验卡片右上角的书签，方便下次复习。' : '能独立完成推演后，点击「标记掌握」记录进度。'}</p>
      <a href="#/">浏览全部实验 <ArrowRight size={15}/></a>
    </div>}
    {chapters.map(ch => {
      const items = ch.algorithms.filter(a => a.component && (!collection || study[collection].includes(a.id)));
      if (!items.length) return null;
      return <section key={ch.id} data-chapter={ch.number}>
        <div className="lab-group">
          <span>CH {String(ch.number).padStart(2,'0')}</span>
          <h2>{ch.title}</h2>
          <small>{items.length} 个实验</small>
        </div>
        {selected && <p className="lab-summary">{ch.summary}</p>}
        <div className="lab-grid">
          {items.map(a => <article className="lab-card" key={a.id} aria-label={a.title}>
            <div className="lab-graphic"><Diagram id={a.id} chapter={ch.number}/></div>
            <div className="lab-card-body">
              <small>{a.sectionCode}</small>
              <h3><a href={routeFor(a)}>{a.title}</a></h3>
              <p>{a.subtitle}</p>
            </div>
            <div className="lab-card-actions">
              <StudyActions study={study} id={a.id}/>
              <span>进入实验 <ArrowRight size={15}/></span>
            </div>
          </article>)}
        </div>
      </section>;
    })}
  </div>;
}
