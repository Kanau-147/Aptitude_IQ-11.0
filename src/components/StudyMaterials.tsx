import { useEffect, useState } from 'react';
import { api } from '../portal';
import { MarkdownText } from './MarkdownText';
import './study.css';

type Entry = { slug: string; title: string; level: string; folder: string; topics?: string[]; hasFormulas: boolean };
type Lesson = Entry & { content: string; formulas: string };

export function StudyMaterials({initialSlug}:{initialSlug?:string}) {
  const [catalog, setCatalog] = useState<Entry[]>([]);
  const [slug, select] = useState('');
  const [quick, setQuick] = useState(false);
  const [lesson, setLesson] = useState<Lesson>();
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setError('');
    api('/study-materials' + (slug ? '/' + encodeURIComponent(slug) : ''))
      .then(data => {
        if (!active) return;
        if (slug) setLesson(data.material);
        else if (data.materials.length) {
          setCatalog(data.materials);
          const chosen=data.materials.find((entry:Entry)=>entry.slug===initialSlug);
          select(chosen?.slug||data.materials[0].slug);
        } else setError('No lessons are available.');
      })
      .catch(() => { if (active) setError('Unable to load study materials.'); });
    return () => { active = false; };
  }, [slug, retry,initialSlug]);

  useEffect(()=>{if(initialSlug&&catalog.some(entry=>entry.slug===initialSlug)){setQuick(false);select(initialSlug);}},[initialSlug,catalog]);
  const entries = catalog.filter(item => !quick || item.hasFormulas);
  const levels = [...new Set(entries.map(item => item.level))];
  const current = entries.find(item => item.slug === slug);
  function switchView(next: boolean) {
    if (next && !current?.hasFormulas) select(catalog.find(item => item.hasFormulas)?.slug || '');
    setQuick(next);
  }

  return <section className="study">
    <div className="study-head">
      <h1>Study Materials</h1>
      <div role="group" aria-label="Reading mode">
        <button aria-pressed={!quick} onClick={() => switchView(false)}>Full lessons</button>
        <button aria-pressed={quick} disabled={!catalog.some(item => item.hasFormulas)}
          onClick={() => switchView(true)}>Key Formulas</button>
      </div>
    </div>
    {quick && <p>Showing guides with dedicated formula sections.</p>}
    {current && <div className="study-pickers">
      <label>Level<select value={current.level} onChange={event =>
        select(entries.find(item => item.level === event.target.value)!.slug)}>
        {levels.map(level => <option key={level}>{level}</option>)}
      </select></label>
      <label>Guide<select value={slug} onChange={event => select(event.target.value)}>
        {entries.filter(item => item.level === current.level).map(item =>
          <option key={item.slug} value={item.slug}>
            {item.folder.startsWith('puc_') ? item.folder.replace('_',' ').toUpperCase() + ' • ' : ''}
            {item.title}
          </option>)}
      </select></label>
    </div>}
    {error ? <p role="alert">{error} <button onClick={() => setRetry(retry + 1)}>Retry</button></p>
      : lesson?.slug === slug ? <article className="panel" key={slug + quick}>
        <MarkdownText content={quick ? '# ' + lesson.title + '\n\n' + lesson.formulas : lesson.content}/>
      </article> : <p role="status">Loading study materials…</p>}
  </section>;
}
