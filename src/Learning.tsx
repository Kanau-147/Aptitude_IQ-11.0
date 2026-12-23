import {Activity, BookOpen, BrainCircuit, ChevronRight, FlaskConical, Target} from 'lucide-react';
import React,{useEffect,useState} from 'react';
import {api,subject,type Attempt,type Review} from './portal';
import './learning.css';
import {families,generate} from './variants';

export const tracks=['Mixed','Verbal','Quantitative & DI','Analytical','Spatial','Engineering Mathematics'];
export function Tracks({value,onChange}:{value:string;onChange:(s:string)=>void}){
  return <select aria-label="GATE track" value={value} onChange={e=>onChange(e.target.value)}>{tracks.map(t=><option key={t}>{t}</option>)}</select>
}
const reasons=['Concept','Calculation','Formula','Timing','Interpretation'];
const tips=['Review the definition and solve a simpler example.','Estimate the answer first, then check signs and units.','Write the formula before substituting values.','Skip slow questions on the first pass and revisit them.','Underline the requested quantity and restate the question.'];
export function Reflection({exam,q}:{exam:Attempt;q:Review}){
  const [label,set]=useState(exam.labels?.[q.id]||'');
  const [status,message]=useState('');
  if(q.is_correct)return null;
  return <div className="lab">Mistake DNA · What happened? <select aria-label="Cause of mistake" disabled={status==='Saving…'} value={label} onChange={async e=>{
    const value=e.target.value;message('Saving…');
    try{await api('/learning/reflect',{exam:exam.id,q:q.id,label:value});set(value);message('Saved');}catch{message('Could not save. Try again.')}
  }}><option value="">Unsure</option>{reasons.map(r=><option key={r}>{r}</option>)}</select> {status}<p>{tips[reasons.indexOf(label)]}</p></div>
}

function clock(ms:number){const s=Math.floor(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
export function Replay({a}:{a:Attempt}){
  const trace=a.trace||[], times=a.questions.map(()=>0);
  const visits=a.questions.map(()=>0);
  let active=-1,start=0;
  const lines=trace.map((event,i)=>{
    const {index,at,action,value}=event;
    if(action==='Opened'||action==='Submitted'){
      if(active>=0)times[active]+=at-start;
      start=at;active=index;
    }
    const q=a.review?.[index];
    const text=action==='Opened'&&visits[index]++?'Revisited':action;
    const prior=action==='Changed'||action==='Cleared'?trace.slice(0,i).reverse().find(t=>t.index===index&&t.value):undefined;
    return <li key={i}><b>{clock(at)}</b> {index>=0?'Q'+(index+1):''} {text} {value}{prior&&q&&prior.value===q.answer&&value!==q.answer?' · Moved away from the correct answer':''}</li>
  });
  return <div className="lab panel">
    {a.category==='gate'&&<h3>GATE practice · {a.marks} / {a.total} marks after penalties</h3>}
    <details><summary>Exam replay · {trace.length} events</summary>
      {!trace.some(t=>t.action==='Opened')?<p>Visit data is unavailable for this attempt.</p>:<>
        <p>Time is estimated from server saves and includes idle time. Rapid edits between saves may be grouped.</p>
        <div className="chips">{times.map((t,i)=><span key={i} className={t>a.duration*60000/times.length?'slow':''}>Q{i+1} · {visits[i]?clock(t):'Unvisited'} {!a.answers[a.questions[i].id]?'• skipped':''}</span>)}</div>
        <p>Amber indicates more than an equal share of the time budget.</p>
        <ol>{lines}</ol></>}
    </details>
    <p>Open missed questions below to record the cause in Mistake DNA.</p>
  </div>
}

function AiMutation({initial,offline}:{initial:number;offline:()=>void}){
  const [concept,setConcept]=useState(families[initial]);
  const [level,setLevel]=useState(1);
  const [drill,setDrill]=useState<{token:string;question:string}>();
  const [answer,setAnswer]=useState('');
  const [performance,setPerformance]=useState({right:0,total:0});
  const [result,setResult]=useState<{correct:boolean;answer:string;solution:string}>();
  const [pending,busy]=useState(false),[error,message]=useState('');
  async function generate(next=level){
    busy(true);message('');
    try{
      setDrill(await api('/assessment/prepare-drill',{concept,level:next}));
      setResult(undefined);setAnswer('');setLevel(next);
    }catch(e){message((e as Error).message);}
    finally{busy(false);}
  }
  async function check(){
    if(!drill)return;
    busy(true);message('');
    try{
      const reviewed=await api('/assessment/check-drill',{token:drill.token,answer});
      setResult(reviewed);
      setPerformance(p=>({right:p.right+Number(reviewed.correct),total:p.total+1}));
    }
    catch(e){message((e as Error).message);}
    finally{busy(false);}
  }
  return <section className="panel">
    <h2>AI Question Mutation</h2>
    <p>Try a new reasoning problem and get a worked solution. This feature uses your configured AI provider.</p>
    <div className="chips"><span>Level {level} of 3</span><span>{performance.right}/{performance.total} correct this session</span></div>
    <label>Concept <select value={concept} disabled={pending} onChange={e=>{setConcept(e.target.value);setDrill(undefined);setResult(undefined);setLevel(1);}}>
      {families.map(f=><option key={f}>{f}</option>)}
    </select></label>
    <button disabled={pending} onClick={()=>generate(result?.correct?Math.min(3,level+1):level)}>{pending?'Working…':drill?'Generate another exercise':'Generate AI exercise'}</button>
    {error&&<div role="alert"><p>{error}</p><button className="light" onClick={offline}>Open Offline Drills</button></div>}
    {drill&&<div><h3>Level {level} · {drill.question}</h3>
      <input type="number" step="any" inputMode="decimal" aria-label="AI exercise answer" value={answer} disabled={pending||!!result} onChange={e=>setAnswer(e.target.value)}/>
      <button disabled={pending||!answer||!!result} onClick={check}>Check answer</button>
      {result&&<p role="status">{result.correct?'Correct.':'Answer: '+result.answer+'.'} {result.solution}</p>}
    </div>}
  </section>;
}
function Mutation({initial}:{initial:number}){
  const [f,family]=useState(initial),[l,level]=useState(0),[q,set]=useState(()=>generate(initial,0));
  const [value,input]=useState(''),[checked,check]=useState(false);
  const [practice,setPractice]=useState({right:0,total:0,streak:0});
  const correct=Number(value)===q[1];
  function fresh(i:number,j:number){
    let next=generate(i,j);
    for(let n=0;n<8&&next[0]===q[0];n++)next=generate(i,j);
    family(i);level(j);set(next);input('');check(false);
  }
  return <section className="panel"><h2>Offline Drills</h2><p>Practise with instant checking and formula explanations. A correct answer unlocks the next level, up to level 3.</p>
    <div className="chips"><span>{practice.right}/{practice.total} correct this session</span><span>Current streak: {practice.streak}</span><span>No AI required</span></div>
    <select aria-label="Concept" value={f} onChange={e=>fresh(+e.target.value,0)}>{families.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
    <b> Level {l+1} / 3</b><h3>{q[0]}</h3>
    <input type="number" step="any" inputMode="decimal" disabled={checked} aria-label="Practice answer" placeholder="Your answer" value={value} onChange={e=>input(e.target.value)}/>
    {checked?<><p>{correct?'Correct.':'Answer: '+q[1]+'.'} {q[2]}.</p><button onClick={()=>fresh(f,Math.min(2,l+Number(correct)))}>Next variant</button></>:<button disabled={!value} onClick={()=>{check(true);setPractice(p=>({total:p.total+1,right:p.right+Number(correct),streak:correct?p.streak+1:0}));}}>Check answer</button>}
    <button className="light" onClick={()=>fresh(f,l)}>Change numbers</button>
  </section>
}

type Skill={topic:string;mastery:number;count:number;hits:number;last:number;trend:number|null;repeat:number|null};
type Exam={id:string;category:string;created:number;score:number;total:number;topics:string[];minutes:number;incidents:string[]};
type Profile={skills:Skill[];history:Exam[];mistakes:Record<string,number>;name:string};
type Data=Profile&{signals:{revised:number;slow:number;unvisited:number}};
function pct(e:Exam){return Math.round(100*e.score/e.total)}export type LabView='daily'|'mastery'|'mistakes'|'ai'|'offline';
const views=[
  {id:'daily',title:'Daily Practice',detail:'Three topics for today',icon:Target},
  {id:'mastery',title:'Topic Mastery',detail:'Find your next topic',icon:Activity},
  {id:'mistakes',title:'Mistake DNA',detail:'Review what went wrong',icon:Target},
  {id:'ai',title:'AI Practice',detail:'Generate a new problem',icon:BrainCircuit},
  {id:'offline',title:'Offline Drills',detail:'Practise without an AI key',icon:FlaskConical},
] as const;
const skillPatterns=[/speed|distance|train|boat/i,/percent|discount|profit|quantitative/i,/algebra|equation/i,/calculus|derivat|engineering math/i,/combination|permutation/i,/cube|spatial/i,/ratio|proportion|mix/i,/work|pump|pipes/i,/interest|principal/i,/probab|dice|conditional/i];
const matchedFamily=(topic:string)=>skillPatterns.findIndex(pattern=>pattern.test(topic));
const emptyProfile:Data={name:'',skills:[],history:[],mistakes:{},signals:{revised:0,slow:0,unvisited:0}};

type DailyTopic={topic:string;completed:boolean;correct?:boolean};
function DailyPractice({onStudy}:{onStudy:(topic?:string)=>void}){
  const [topics,setTopics]=useState<DailyTopic[]>([]);
  const [selected,setSelected]=useState('');
  const [exercise,setExercise]=useState<[string,number,string]>();
  const [aiExercise,setAiExercise]=useState<{token:string;question:string}>();
  const [answer,setAnswer]=useState('');
  const [result,setResult]=useState<{correct:boolean;answer:string;solution:string}>();
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{api('/learning/daily').then(data=>setTopics(data.topics)).catch(e=>setError(e.message));},[]);
  async function begin(topic:string,useAi:boolean){
    setSelected(topic);setResult(undefined);setAnswer('');setExercise(undefined);setAiExercise(undefined);setError('');
    const family=Math.max(0,matchedFamily(topic));
    if(useAi){
      setLoading(true);
      try{setAiExercise(await api('/assessment/prepare-drill',{concept:families[family],level:1}));}
      catch(e){setError((e as Error).message);}
      finally{setLoading(false);}
    }else setExercise(generate(family,0));
  }
  async function check(){
    if(!answer.trim())return;
    setLoading(true);setError('');
    try{
      const checked=aiExercise
        ? await api('/assessment/check-drill',{token:aiExercise.token,answer})
        : {correct:Number(answer)===exercise![1],answer:String(exercise![1]),solution:exercise![2]};
      await api('/learning/daily',{topic:selected,correct:checked.correct});
      setResult(checked);
      setTopics(current=>current.map(item=>item.topic===selected?{...item,completed:true,correct:checked.correct}:item));
    }catch(e){setError((e as Error).message);}
    finally{setLoading(false);}
  }
  const current=topics.find(item=>item.topic===selected);
  return <section className="panel daily-practice">
    <h2>Daily Practice</h2><p>Try one question from each suggested topic. Your completed topics are saved for today.</p>
    <div className="chips"><span>{topics.filter(item=>item.completed).length}/{topics.length} completed</span></div>
    {!topics.length&&<p>Loading today's topics…</p>}
    {topics.map(item=><div className="daily-topic" key={item.topic}><strong>{item.topic}</strong><span>{item.completed?(item.correct?'Correct today':'Practised today'):'Ready'}</span>
      {!item.completed&&<><button disabled={loading} onClick={()=>begin(item.topic,true)}>AI question</button>
      <button className="light" disabled={loading} onClick={()=>begin(item.topic,false)}>Quick question</button></>}</div>)}
    {current&&!current.completed&&(aiExercise||exercise)&&<div className="lab">
      <h3>{selected}</h3><p>{aiExercise?.question||exercise?.[0]}</p>
      <input type="number" step="any" inputMode="decimal" aria-label="Daily practice answer" value={answer} onChange={event=>setAnswer(event.target.value)}/>
      <button disabled={loading||!answer.trim()} onClick={check}>Check answer</button>
    </div>}
    {result&&<p role="status">{result.correct?'Correct.':'Answer: '+result.answer+'.'} {result.solution}</p>}
    {error&&<p role="alert">{error}</p>}
    <button className="light" onClick={()=>onStudy(selected)}><BookOpen size={15}/> {selected?'Read a related study guide':'Browse study materials'}</button>
  </section>;
}

function MasteryView({skills,onPractice,onStudy}:{skills:Skill[];onPractice:(topic:string)=>void;onStudy:()=>void}){
  const [filter,find]=useState('');
  const [sort,order]=useState('priority');
  const weakest=[...skills].filter(s=>s.count>=3).sort((a,b)=>a.mastery-b.mastery)[0]||skills[0];
  const visible=skills.filter(s=>s.topic.toLowerCase().includes(filter.trim().toLowerCase())).sort((a,b)=>
    sort==='recent'?b.last-a.last:sort==='strength'?b.mastery-a.mastery:a.mastery-b.mastery);
  return <>
    <section className="panel lab-brief"><h2>Topic Mastery</h2>
      <p>See which topics need another attempt and how much evidence each estimate is based on.</p>
      {weakest?<div className="lab-focus"><span>Suggested next topic</span><strong>{weakest.topic}</strong><small>{weakest.hits} correct out of {weakest.count} attempted. {weakest.count<3?'Early estimate.':'Based on your saved assessments.'}</small>
        <div><button onClick={()=>onPractice(weakest.topic)}>Practise this topic</button><button className="light" onClick={onStudy}><BookOpen size={15}/> Study materials</button></div></div>:
        <p>Submit an assessment to start building your topic profile. You can still practise in Offline Drills.</p>}
      <details><summary>How mastery is estimated</summary><p>65% difficulty-weighted accuracy and 35% accuracy on up to five recent questions. Trend compares two groups of five. Delayed accuracy uses return attempts after at least one day.</p></details>
    </section>
    {skills.length>0&&<section className="panel"><h2>Your topics</h2>
      <div className="lab-filter"><label>Find a topic<input type="search" value={filter} onChange={e=>find(e.target.value)} placeholder="Search your results"/></label>
        <label>Sort by<select value={sort} onChange={e=>order(e.target.value)}><option value="priority">Practice priority</option><option value="recent">Recently practised</option><option value="strength">Strongest first</option></select></label></div>
      {!visible.length&&<p>No matching topics.</p>}
      {visible.map(s=><div className="skill" key={s.topic}><span><b>{s.topic}</b><br/>{s.hits}/{s.count} correct</span><progress aria-label={s.topic+' estimated mastery'} max={100} value={s.mastery}/><b>{s.mastery}%</b><span>{s.count<3?'Early estimate':s.trend!==null?'Change '+(s.trend>0?'+':'')+s.trend+' pp':'Building baseline'}{s.repeat!==null?' · Delayed accuracy '+s.repeat+'%':''}</span></div>)}
    </section>}
  </>;
}
function MistakesView({data,open,practice}:{data:Data;open:(id:string)=>void;practice:()=>void}){
  const parts=Object.entries(data.mistakes).sort((a,b)=>b[1]-a[1]);
  const total=parts.reduce((sum,[,count])=>sum+count,0);
  return <>
    <section className="panel"><h2>Mistake DNA</h2><p>Separate the causes you recorded from the patterns the app observed.</p>
      <div className="lab-metrics"><div><strong>{total}</strong><span>Missed or skipped</span></div><div><strong>{data.signals.revised}</strong><span>Correct answers changed</span></div><div><strong>{data.signals.slow}</strong><span>Misses over time budget</span></div><div><strong>{data.signals.unvisited}</strong><span>Unvisited skips</span></div></div>
      <h3>Recorded causes</h3>{parts.length?parts.map(([key,count])=><div className="lab-mistake" key={key}><span><b>{key}</b> · {count} ({Math.round(count*100/total)}%)</span><progress aria-label={key} max={total} value={count}/><small>{tips[reasons.indexOf(key)]||'Add a cause from the answer review when you know what happened.'}</small></div>):<p>No missed or skipped answers recorded yet.</p>}
      <p>Patterns can overlap, and time can include idle periods. Use the answer review to identify the cause.</p>
      <button onClick={practice}>Try a short drill</button>
    </section>
    <section className="panel"><h2>Revisit an assessment</h2>
      {data.history.length?data.history.slice(-6).reverse().map(e=><button className="light" key={e.id} onClick={()=>open(e.id)}>{subject(e.category).title} · {pct(e)}% · {new Date(e.created).toLocaleDateString()}</button>):<p>Your completed assessments will appear here.</p>}
    </section>
  </>;
}

export function Learning({open,initialView='mastery',initialTopic='',onStudy}:{initialView?:LabView;initialTopic?:string;onStudy:(topic?:string)=>void;open:(id:string)=>void}){
  const [data,set]=useState<Data>(),[error,msg]=useState('');
  const [view,setView]=useState<LabView>(initialView);
  const [selectedTopic,setSelectedTopic]=useState(initialTopic);
  const [pending,setPending]=useState(false);
  async function run(){
    setPending(true);msg('');
    try{set(await api('/learning'));}
    catch(e){msg((e as Error).message);}
    finally{setPending(false);}
  }
  useEffect(()=>{void run()},[]);
  const issue=error&&<p role="alert">{error} <button onClick={()=>run()}>Reload</button></p>;
  if(!data&&!error)return issue||<p role="status">Loading results…</p>;
  const profile=data||emptyProfile;
  const {skills}=profile;
  const topic = selectedTopic || skills[0]?.topic || '';
  const family = Math.max(0,matchedFamily(topic));
  const openPractice=(target:string)=>{setSelectedTopic(target);setView('offline');};
  return <div className="lab"><h1>Learning lab</h1>{issue}
    <p>Choose where to focus. Your topic profile and reflections are saved with your account.</p>
    <nav className="lab-navigation" aria-label="Learning Lab sections">{views.map(item=>
      <button key={item.id} type="button" aria-pressed={view===item.id} onClick={()=>setView(item.id)}>
        <item.icon size={20}/><span><strong>{item.title}</strong><small>{item.detail}</small></span><ChevronRight size={15}/>
      </button>)}</nav>
    <div hidden={view!=='daily'}><DailyPractice onStudy={onStudy}/></div>
    <div hidden={view!=='mastery'}><MasteryView skills={skills} onPractice={openPractice} onStudy={onStudy}/></div>
    <div hidden={view!=='mistakes'}><MistakesView data={profile} open={open} practice={()=>openPractice(topic)}/></div>
    <div hidden={view!=='ai'}><AiMutation key={'ai'+family} initial={family} offline={()=>setView('offline')}/></div>
    <div hidden={view!=='offline'}>{selectedTopic&&matchedFamily(selectedTopic)<0&&<p>There is no offline drill for <strong>{selectedTopic}</strong> yet. Pick a related skill below, or review your notes in <button className="light" onClick={()=>onStudy(selectedTopic)}>Study Materials</button>.</p>}<Mutation key={'offline'+family} initial={family}/></div>
  </div>
}
