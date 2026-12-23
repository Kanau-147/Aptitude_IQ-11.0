import {ArrowRight, BookOpen, BrainCircuit, CheckCircle2, GraduationCap, Target} from 'lucide-react';
import {Brand} from './portal';
import './final-edition.css';

export function Welcome({enter}:{enter:()=>void}){
  return <div className="welcome">
    <header className="welcome-bar"><Brand/><button className="welcome-signin" onClick={enter}>Sign in <ArrowRight size={17}/></button></header>
    <main>
      <section className="welcome-hero" aria-labelledby="welcome-title">
        <div className="welcome-copy">
          <p className="welcome-label">Learn · Practise · Assess</p>
          <h1 id="welcome-title">Know the answer.<br/><em>Understand why.</em></h1>
          <p>Work through a difficult question, test yourself in a timed challenge, and learn from the steps that cost you marks.</p>
          <button className="primary" onClick={enter}>Enter your workspace <ArrowRight size={19}/></button>
        </div>
        <aside className="welcome-preview" aria-label="Make It Fail example">
          <span className="welcome-preview-tag"><BrainCircuit size={18}/> Make It Fail · Sample case</span>
          <h2>Can a correct-looking shortcut give the wrong answer?</h2>
          <p>A cyclist covers the same distance at 24 km/h and 48 km/h. Is their average speed 36 km/h?</p>
          <div className="welcome-worked"><CheckCircle2 size={20}/><span><strong>Try 48 km each way.</strong><br/>96 km in 3 hours gives 32 km/h.</span></div>
        </aside>
      </section>
      <section className="welcome-features" aria-label="Portal features">
        <article><BookOpen size={22}/><h2>Study and ask</h2><p>Open a formula guide or ask the tutor to walk through a question.</p></article>
        <article><Target size={22}/><h2>Daily Practice</h2><p>Work on three suggested topics and see a worked answer after each question.</p></article>
        <article><GraduationCap size={22}/><h2>Take a challenge</h2><p>Practise GATE and other aptitude topics in a timed assessment.</p></article>
      </section>
    </main>
  </div>;
}
