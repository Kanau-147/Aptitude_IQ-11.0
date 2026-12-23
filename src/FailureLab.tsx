import {MarkdownText} from './components/MarkdownText';
import {useEffect,useState,type FormEvent} from 'react';
import {api,type Attempt} from './portal';
import './final-edition.css';

type Phase={prompt:string;options?:string[]};
type Run={id:string;key:string;title:string;scenario:string;step:number;total:number;phase?:Phase;due:number;rematched:boolean;rematch?:Phase};
type Catalog={daily:string;cases:{key:string;title:string}[];runs:Run[]};

function UserQuestion(){
  const [question,setQuestion]=useState('');
  const [reasoning,setReasoning]=useState('');
  const [feedback,setFeedback]=useState('');
  const [error,setError]=useState('');
  const [pending,setPending]=useState(false);
  async function review(event:FormEvent){
    event.preventDefault();
    if(!question.trim()||pending)return;
    setPending(true);setError('');setFeedback('');
    try{
      const input=question.trim()+(reasoning.trim()?'\n\nProposed solution to review:\n'+reasoning.trim():'');
      const result=await api('/solve',{question:input,mode:'check-flaw'});
      if(typeof result.answer!=='string'||!result.answer.trim())throw Error('The AI reviewer returned an empty response. Try again.');
      setFeedback(result.answer);
    }catch(e){setError((e as Error).message);}
    finally{setPending(false);}
  }
  return <section className="panel question-review">
    <h2>Bring your own question</h2>
    <p>Paste an aptitude or math question. Add your solution if you want feedback on a specific step. This review uses AI and stays separate from your completed cases.</p>
    <form onSubmit={review}>
      <label>Your question<textarea placeholder="Enter a question to investigate" value={question} onChange={e=>setQuestion(e.target.value)} maxLength={1900} rows={3} required disabled={pending}/></label>
      <details><summary>Add your solution (optional)</summary><label>Proposed solution<textarea placeholder="Show the steps you used" value={reasoning} onChange={e=>setReasoning(e.target.value)} maxLength={1900} rows={3} disabled={pending}/></label></details>
      <button disabled={pending||!question.trim()} type="submit">{pending?'Checking your question…':'Investigate with AI'}</button>
    </form>
    {error&&<p role="alert">{error} You can work on a built-in case below without AI.</p>}
    {feedback&&<div className="lab-focus" role="status"><h3>AI review</h3><MarkdownText content={feedback}/></div>}
  </section>;
}

export function FailureLab({suggested}:{suggested?:string}){
  const [catalog,setCatalog]=useState<Catalog>();
  const [run,setRun]=useState<Run>();
  const [choice,setChoice]=useState('');
  const [feedback,setFeedback]=useState<{text:string;right:boolean}>();
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [loading,setLoading]=useState(false);
  const [loaded,setLoaded]=useState(false);
  async function fetchCatalog(){
    setLoading(true);
    try{setCatalog(await api('/failure-lab'));setError('');}
    catch(e){setError((e as Error).message);}
    finally{setLoaded(true);setLoading(false);}
  }
  // Refresh saved case progress after checking an answer.
  useEffect(()=>{void fetchCatalog();},[]);
  async function action(name:string,body:object){
    if(busy)return;
    setBusy(true);setError('');
    try{
      const response=await api('/failure-lab/'+name,body);
      if(response.run){setRun(response.run);setChoice('');}
      if(name==='check'){
        const right=response.correct===true;
        setFeedback({right,text:right?response.explanation:'That answer does not resolve the flaw. Try another option or check the calculation.'});
      }else setFeedback(undefined);
      if(name==='check')await fetchCatalog();
    }catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  }
  const phase=run?.phase||run?.rematch;
  const labels=['Find the flaw','Prove it','Repair the rule'];
  function check(e:FormEvent){
    e.preventDefault();
    if(run&&phase&&choice.trim())void action('check',{id:run.id,step:run.phase?run.step:'rematch',answer:choice.trim()});
  }

  return <div className="lab failure-lab">
    <header className="failure-heading">
      <p className="failure-kicker">AptitudeIQ · Reasoning practice</p>
      <h1>Make It Fail</h1>
      <p>Challenge a convincing solution, prove where it breaks, then work out when its shortcut would actually work.</p>
    </header>
    {!run&&<UserQuestion/>}
    {error&&<p role="alert">{error} <button className="light" onClick={fetchCatalog}>Refresh</button></p>}
    {!loaded?<p role="status">Loading cases…</p>:null}
    {catalog&&<>
      {!run&&<section className="panel"><h2>Choose a case</h2>
        {suggested&&<p>Suggested from your last assessment: <strong>{catalog.cases.find(c=>c.key===suggested)?.title}</strong></p>}
        <div className="failure-case-list">{catalog.cases.map(c=>{
          const progress=catalog.runs.find(r=>r.key===c.key);
          return <button disabled={busy} className={c.key===catalog.daily?'':'light'} key={c.key} onClick={()=>action('open',{key:c.key})}>
            <strong>{c.title}</strong><small>{progress?.rematched?'Rematch passed':progress?.rematch?'Rematch ready':progress?.due?'Solved · rematch pending':progress?.step?'Resume step '+(progress.step+1):c.key===catalog.daily?'Case of the day':'Ready to start'}</small>
          </button>;
        })}</div>
        {catalog.runs.some(r=>r.rematch)&&<><h3>Rematches ready</h3>{catalog.runs.filter(r=>r.rematch).map(r=><button className="light" key={r.id} onClick={()=>{setRun(r);setChoice('');setFeedback(undefined);}}>{r.title}</button>)}</>}
      </section>}
    </>}
    {run&&<section className="panel" aria-labelledby="failure-run">
      <button className="light" disabled={busy} onClick={()=>{setRun(undefined);setChoice('');setFeedback(undefined);}}>All cases</button>
      <h2 id="failure-run">{run.title}</h2>
      {run.step<run.total&&<blockquote>{run.scenario}</blockquote>}
      {feedback&&<p role={feedback.right?'status':'alert'} className={feedback.right?'failure-right':'failure-retry'}>{feedback.text}</p>}
      {phase?<form onSubmit={check}>
        <h3>{run.phase?`Step ${run.step+1} of ${run.total} · ${labels[run.step]}`:'Rematch · apply the idea in a fresh problem'}</h3>
        <fieldset><legend>{phase.prompt}</legend>
          {phase.options?<div className="failure-options">{phase.options.map(option=><label key={option}>
            <input type="radio" name="failure-answer" disabled={busy} checked={choice===option} onChange={()=>setChoice(option)}/>{option}
          </label>)}</div>:<input type="text" inputMode="decimal" aria-label="Numerical answer" value={choice} disabled={busy} onChange={e=>setChoice(e.target.value)}/>}
        </fieldset>
        <button disabled={busy||!choice.trim()} type="submit">Check answer</button>
      </form>:run.rematched?<p><b>Rematch passed.</b> You applied the rule in a different problem.</p>:
        <p><b>Case solved.</b> Your rematch unlocks on {new Date(run.due).toLocaleString()}. You can work on a different case while you wait.</p>}
    </section>}
  </div>;
}


export function FailureSuggestion({attempt,open}:{attempt:Attempt;open:(key:string)=>void}){
  const patterns:[string,RegExp][]=[
    ['speed',/speed|distance|trains|boats/i],
    ['percent',/percent|discount|profit|interest/i],
    ['probability',/probab|draws|replacement|dice/i],
    ['ratio',/ratio|mixture|concentration/i],
  ];
  const missed=attempt.review?.filter(q=>!q.is_correct)||[];
  if(!missed.length)return null;
  const relevant=patterns.find(([,test])=>missed.some(q=>test.test(q.topic+' '+q.question)));
  return <section className="lab panel">
    <h3>Make It Fail</h3>
    <p>{relevant?'Investigate a shortcut related to a question you missed.':'Try an error-finding case before your next assessment.'}</p>
    <button onClick={()=>open(relevant?.[0]||'')}>Open reasoning practice</button>
  </section>;
}
