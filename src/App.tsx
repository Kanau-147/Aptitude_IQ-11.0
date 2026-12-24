import { ChartColumn } from 'lucide-react';
import { Welcome } from './Welcome';
import { FailureLab, FailureSuggestion } from './FailureLab';
import { ArrowLeft, FlaskConical } from 'lucide-react';
import { QuestionChat } from './components/QuestionChat';
import { Learning, Tracks, Reflection, Replay, type LabView } from './Learning';
import { StudyMaterials } from './components/StudyMaterials';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import './portal.css';
import { BookOpen, ArrowRight, ArrowUpRight, Camera, Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, FileCheck2, Flag, LayoutDashboard, LogOut, Mic, RotateCcw, ShieldCheck, Sparkles, Target, TriangleAlert, X } from 'lucide-react';
import { useProctor } from './useProctor';
import { MarkdownText } from './components/MarkdownText';
import { api, Auth, Brand, Dashboard, HistoryList, incidentLabel, Primary, subject, SUBJECTS, tokenKey, type Attempt, type History } from './portal';
import { examDurations, examQuestionCount } from './exam-format';
import type { UserAccount } from './types';

type Screen='dashboard'|'setup'|'check'|'exam'|'result'|'lab'|'study'|'history'|'failure';
const browsable = new Set<Screen>(['dashboard','lab','study','history','failure']);

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [loading, setLoading] = useState(true);
  const [screen, renderScreen] = useState<Screen>('dashboard');
  const [showAuth,setShowAuth]=useState(false);
  const [aiConfigured,setAiConfigured]=useState<boolean>();
  const [liveRoomOpen,setLiveRoomOpen]=useState(false);
  const [suggestedCase,setSuggestedCase]=useState<string>();
  const [labStart,setLabStart]=useState<{view:LabView;topic?:string}>({view:'mastery'});
  const [studySlug,setStudySlug]=useState<string>();
  const [navigation,setNavigation]=useState<{pages:Screen[];index:number}>({pages:['dashboard'],index:0});
  const setScreen=useCallback((next:Screen)=>{
    renderScreen(next);
    if(browsable.has(next))setNavigation(current=>{
      if(current.pages[current.index]===next)return current;
      const pages=[...current.pages.slice(0,current.index+1),next].slice(-35);
      return {pages,index:pages.length-1};
    });
  },[]);
  const currentPage=navigation.pages[navigation.index];
  const locked=screen==='exam'||screen==='check';
  const backIndex=screen===currentPage?navigation.index-1:navigation.index;
  const forwardIndex=screen===currentPage?navigation.index+1:navigation.pages.length;
  const [challengeDraft,setChallengeDraft]=useState('');
  const [preparation,setPreparation]=useState<{verified:number;total:number}>();
  const [preparationSeconds,setPreparationSeconds]=useState(0);
  const [track,setTrack]=useState('Mixed');
  const [readyTopics,setReadyTopics]=useState<{topic:string;count:number}[]>([]);
  const [readyTopic,setReadyTopic]=useState('');
  const [negative,setNegative]=useState(true);
  const currentIndex=useRef(0);
  const [category, setCategory] = useState('quantitative'); const [duration, setDuration] = useState(15);
  const [attempt, setAttempt] = useState<Attempt | null>(null); const [history, setHistory] = useState<History[]>([]);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [index, setIndex] = useState(0); const [flags, setFlags] = useState<string[]>([]); const [remaining, setRemaining] = useState(0);
  currentIndex.current=index;
  const [warning, setWarning] = useState(''); const [consent, setConsent] = useState(false); const [confirm, setConfirm] = useState(false);
  const [feedback, setFeedback] = useState(''); const [feedbackBusy, setFeedbackBusy] = useState(false); const [feedbackError, setFeedbackError] = useState('');
  useEffect(()=>{
    if(screen!=='setup'||!user)return;
    let cancelled=false;
    setReadyTopic('');setReadyTopics([]);
    void api(`/assessment/ready-topics?category=${encodeURIComponent(category)}&track=${encodeURIComponent(track)}`)
      .then(data=>{if(!cancelled)setReadyTopics(data.topics);}).catch(()=>{});
    return()=>{cancelled=true;};
  },[screen,category,track,user]);
  const attemptRef = useRef(attempt); attemptRef.current = attempt;
  const operation = useRef(Promise.resolve()); const deadlineOffset = useRef(0);
  const pendingWarnings = useRef(new Map<string, string>());
  const proctorRef = useRef<ReturnType<typeof useProctor> | null>(null);
  const refreshHistory = () => api('/assessment/history').then(data => setHistory(data.attempts)).catch(() => {});
  const showResult = useCallback((data: Attempt) => {
    setAttempt(data); setScreen('result'); setWarning(''); setConfirm(false); pendingWarnings.current.clear(); proctorRef.current?.stop();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); void refreshHistory();
  }, []);
  const update = useCallback((action: string, extra: object = {}) => {
    const snapshot = attemptRef.current; if (!snapshot) return;
    const task = async () => {
      const data: Attempt = await api(`/assessment/${snapshot.id}/${action}`, { answers: snapshot.answers, index:currentIndex.current, ...extra });
      if (data.status !== 'active') showResult(data);
      else setAttempt(current => current?.id === data.id ? { ...current, events: data.events } : current);
      return data;
    };
    const next = operation.current.then(task); operation.current = next.then(() => {}, () => {}); return next;
  }, [showResult]);
  const onIncident = useCallback((type: string) => {
    setWarning(type); const id = crypto.randomUUID(); pendingWarnings.current.set(id, type);
    void update('event', { type, event_id: id })?.then(() => pendingWarnings.current.delete(id)).catch(e => setError(`Warning could not sync: ${e.message}. It will retry automatically. Stay on this page.`));
  }, [update]);
  const proctor = useProctor(onIncident, screen === 'exam'); proctorRef.current = proctor;
  useEffect(() => { api('/bootstrap').then(data => { setUser(data.user);setAiConfigured(Boolean(data.any_llm_ready)); if (data.user) void refreshHistory(); }).catch(() => setError('Cannot connect to the server. Check that it is running, then reload.')).finally(() => setLoading(false)); }, []);
  useEffect(() => {
    if (screen !== 'exam' || !attempt) return;
    const tick = () => { const seconds = Math.max(0, Math.ceil((attempt.deadline - Date.now() - deadlineOffset.current) / 1000)); setRemaining(seconds); if (seconds === 0) void update('save')?.catch(e => setError(e.message)); };
    tick(); const timer = setInterval(tick, 1000); return () => clearInterval(timer);
  }, [screen, attempt?.id, update]);
  useEffect(() => {
    if (screen !== 'exam') return;
    const timer = setInterval(() => {
      for (const [id, type] of pendingWarnings.current) void update('event', { type, event_id: id })?.then(() => pendingWarnings.current.delete(id)).catch(() => {});
      void update('save')?.then(() => setError('')).catch(e => setError(`Connection problem. Answers and warnings will retry automatically: ${e.message}`));
    }, 5000);
    return () => clearInterval(timer);
  }, [screen, update]);
  useEffect(() => {
    if (screen !== 'exam') return;
    const timer = setTimeout(() => { void update('save')?.catch(e => setError(`Could not save yet: ${e.message}`)); }, 500);
    return () => clearTimeout(timer);
  }, [attempt?.answers, screen, update]);
  useEffect(()=>{
    if(screen==='exam')void update('save')?.catch(e=>setError(e.message));
  },[screen,index,update]);
  const choose = (id: string) => { const active = history.find(h => h.status === 'active'); if (active) { void openAttempt(active.id); return; } setCategory(id); setScreen('setup'); setError(''); setFeedback(''); setFeedbackError(''); };
  const openAttempt = async (id: string) => {
    setBusy(true); setError(''); setFeedback(''); setFeedbackError('');
    try { const data = await api(`/assessment/${id}`); setAttempt(data); setCategory(data.category); setDuration(data.duration); if (data.status === 'active') { setConsent(false); setScreen('check'); } else showResult(data); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const prepare = async () => {
    setAttempt(null);setConsent(false);setError('');
    setPreparation({verified:0,total:examQuestionCount(duration)});
    setPreparationSeconds(0);
    setBusy(true);
    const startedAt=Date.now();
    const elapsedTimer=setInterval(()=>setPreparationSeconds(Math.floor((Date.now()-startedAt)/1000)),1000);
    const progressTimer=setInterval(()=>{
      void api('/assessment/prepare-status').then(status=>{
        if(status.active)setPreparation({verified:status.verified,total:status.total});
      }).catch(()=>{});
    },1200);
    try{
      const data=await api('/assessment/prepare',{category,track,negative,duration});
      setChallengeDraft(data.token);
    }catch(e){setError((e as Error).message);return;}
    finally{clearInterval(progressTimer);clearInterval(elapsedTimer);setBusy(false);setPreparation(undefined);}
    setScreen('check');
  };
  const prepareReady = async () => {
    setAttempt(null);setConsent(false);setError('');setBusy(true);
    try{
      const data=await api('/assessment/prepare-ready',{category,track,negative,duration,topic:readyTopic});
      setChallengeDraft(data.token);
      setScreen('check');
    }catch(e){setError((e as Error).message);}
    finally{setBusy(false);}
  };
  const start = async () => {
    if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen){
      setError('This browser does not support the required fullscreen exam mode. You can still use Study Materials, the tutor, and Make It Fail here.');
      return;
    }
    if (!consent || !proctor.ready || !proctor.calibrate()) return;
    setBusy(true); setError('');
    try { await document.documentElement.requestFullscreen();
      const data: Attempt = attempt?.status === 'active' ? await api(`/assessment/${attempt.id}`) : await api('/assessment/start', { category, duration,track,negative,draft:challengeDraft });
      deadlineOffset.current = data.server_now - Date.now(); setAttempt(data); setIndex(0); setFlags([]);
      if (data.status !== 'active') showResult(data); else setScreen('exam');
    } catch (e) { setError(`Could not start: ${(e as Error).message}. Fullscreen must be allowed.`); if (document.fullscreenElement) void document.exitFullscreen(); }
    finally { setBusy(false); }
  };
  const submit = async () => { setBusy(true); setError(''); try { await update('submit'); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } };
  const logout = async () => { try { await api('/auth/logout', {}); localStorage.removeItem(tokenKey); setUser(null); setShowAuth(false); setAttempt(null); setNavigation({pages:['dashboard'],index:0}); renderScreen('dashboard'); setHistory([]); } catch (e) { setError((e as Error).message); } };
  const openStudyForTopic = async (topic?:string) => {
    setStudySlug(undefined);
    setScreen('study');
    if (!topic) return;
    try {
      const {materials}=await api('/study-materials') as {materials:{slug:string;title:string;topics?:string[]}[]};
      const terms=topic.toLowerCase().split(/[^a-z]+/).filter(word=>word.length>3);
      const ranked=materials.map(material=>({
        material,
        score:terms.filter(word=>(material.title+' '+(material.topics||[]).join(' ')).toLowerCase().includes(word)).length,
      })).sort((a,b)=>b.score-a.score);
      if(ranked[0]?.score)setStudySlug(ranked[0].material.slug);
    }catch{}
  };
  const currentSubject = subject(category);
  if (loading) return <div className="loading-screen"><Brand/><span className="spinner"/><p>Preparing your workspace…</p></div>;
  if (!user) return showAuth?<><button type="button" className="welcome-auth-back" onClick={()=>setShowAuth(false)}>Back to welcome</button>
    <Auth onDone={u=>{setUser(u);setError('');void refreshHistory();}} serverError={error}/></>:<Welcome enter={()=>setShowAuth(true)}/>;
  const go=(position:number)=>{
    if(locked||position<0||position>=navigation.pages.length)return;
    proctor.stop();setError('');
    const next=navigation.pages[position];
    setNavigation(value=>({...value,index:position}));
    renderScreen(next);
    if(next==='history')void refreshHistory();
  };
  const cameraPanel = <div className="camera-panel"><div className="camera-frame"><video ref={proctor.attachVideo} autoPlay playsInline muted/>{!proctor.ready && <div className="camera-placeholder"><Camera size={32}/><span>Your camera preview</span></div>}<span className="camera-badge"><span className={proctor.ready ? 'dot' : 'dot neutral'}/>{proctor.ready ? 'LIVE · ON DEVICE' : 'CAMERA OFF'}</span></div><div className="camera-info"><span><Camera size={15}/>{proctor.face}</span><span><Mic size={15}/><i className="audio-meter"><i style={{ width: `${proctor.level}%` }}/></i></span></div></div>;
  return <div className={`app-shell ${screen === 'exam' ? 'exam-shell' : ''}`}>
    {screen !== 'exam' && <aside className="sidebar"><Brand/><div className="workspace-label">YOUR WORKSPACE</div><nav><span className="sidebar-section-label">Home</span><button className={['dashboard','setup','check'].includes(screen) ? 'active' : ''} onClick={() => { proctor.stop(); setScreen('dashboard'); }}><LayoutDashboard size={19}/>Overview</button><button className={screen === 'history' || screen === 'result' ? 'active' : ''} onClick={() => { proctor.stop(); setScreen('history'); void refreshHistory(); }}><FileCheck2 size={19}/>My assessments<span className="nav-count">{history.filter(h => h.status === 'submitted').length}</span></button><span className="sidebar-section-label">Learn</span><button className={screen === 'study' ? 'active' : ''} onClick={() => { proctor.stop(); setStudySlug(undefined);setScreen('study'); }}><BookOpen size={19}/>Study Materials</button><button className="daily-nav" onClick={()=>{proctor.stop();setLabStart({view:'daily'});setScreen('lab')}}><Target size={19}/>Daily Practice</button><button className={screen==='lab'?'active':''} onClick={()=>{proctor.stop();setLabStart({view:'mastery'});setScreen('lab')}}><ChartColumn size={19}/>Learning lab</button><span className="sidebar-section-label">Exams and challenges</span><button className={screen==='failure'?'active':''} onClick={()=>{proctor.stop();setSuggestedCase(undefined);setScreen('failure')}}><FlaskConical size={19}/>Make It Fail</button></nav><div className="sidebar-tip"><span className="tip-symbol"><Sparkles size={21}/></span><h4>A little practice.<br/>A lot of possibility.</h4><p>Build your confidence, one assessment at a time.</p><span className="tip-line"/></div><div className="sidebar-bottom"><span><ShieldCheck size={16}/>A focused space to grow</span><div className="profile"><div className="avatar">{user.display_name.charAt(0).toUpperCase()}</div><div><strong>{user.display_name}</strong><small>Student workspace</small></div><button className="icon-button" onClick={logout} title="Sign out" aria-label="Sign out"><LogOut size={17}/></button></div></div></aside>}
    <main className="main"><header className="topbar">{screen === 'exam' ? <Brand/> : <div className="workspace-nav"><div className="workspace-arrows" aria-label="Workspace navigation">
      <button type="button" aria-label="Back" title="Back" disabled={locked||backIndex<0} onClick={()=>go(backIndex)}><ArrowLeft size={17}/></button>
      <button type="button" aria-label="Forward" title="Forward" disabled={locked||forwardIndex>=navigation.pages.length} onClick={()=>go(forwardIndex)}><ArrowRight size={17}/></button>
      </div><div className="breadcrumb">Workspace <ChevronRight size={14}/><strong>{({failure:'Make It Fail',lab:'Learning lab',study:'Study Materials', dashboard:'Overview', setup:'Create assessment',check:'Device check',history:'My assessments',result:'Your results'})[screen]}</strong></div></div>}<div className="topbar-right"><span className="private-tag"><ShieldCheck size={15}/>{screen === 'exam' ? 'Monitored assessment' : 'Your next step starts here'}</span><span className="mini-avatar">{user.display_name.charAt(0).toUpperCase()}</span></div></header>
    <div className={`content content-${screen} ${screen === 'exam' ? 'exam-content' : ''}`}>
      {error && <div className="error-banner" role="alert"><TriangleAlert size={18}/>{error}<button className="icon-button" onClick={() => setError('')} aria-label="Dismiss error"><X size={16}/></button></div>}
      {screen==='lab'&&<Learning initialView={labStart.view} initialTopic={labStart.topic} onStudy={openStudyForTopic} key={screen} open={openAttempt}/>}
      {screen==='failure'&&<FailureLab suggested={suggestedCase}/>}
      {screen === 'study' && <StudyMaterials initialSlug={studySlug}/>}
      {screen==='dashboard'&&<>
        <Dashboard user={user} history={history} choose={choose} open={openAttempt} viewAll={()=>setScreen('history')} onStudy={()=>{setStudySlug(undefined);setScreen('study');}} onDaily={()=>{setLabStart({view:'daily'});setScreen('lab');}} onFailure={()=>{setSuggestedCase(undefined);setScreen('failure');}}/>
      </>}
      {screen==='setup'&&aiConfigured===false&&<section className="lab panel"><h2>AI unavailable for new questions</h2><p>Use a ready question set below for a complete timed challenge, or open Offline Drills.</p><button onClick={()=>{setLabStart({view:'offline'});setScreen('lab');}}>Open Offline Drills</button></section>}
      {screen === 'setup' && <><button className="back-button" onClick={() => setScreen('dashboard')}><ChevronLeft size={16}/>Back to overview</button><div className="page-heading"><div><div className="eyebrow">YOUR CHALLENGE, YOUR PACE</div><h1>Make it your assessment.</h1><p>Pick a skill and a time window. We’ll put the test together.</p></div><Steps step={1}/></div><div className="setup-grid"><div><section className="panel"><div className="panel-title"><span>01</span><h2>What would you like to work on?</h2></div><div className="subject-picker">{SUBJECTS.map(s => <button key={s.id} className={category === s.id ? `chosen ${s.color}` : ''} disabled={busy} onClick={() => setCategory(s.id)}><span className={`picker-icon ${s.color}`}><s.icon size={22}/></span><div><strong>{s.title}</strong><small>{s.tags}</small></div><span className="radio">{category === s.id && <span/>}</span></button>)}</div>{category==='gate'&&<div className="lab"><h3>GATE practice track</h3><Tracks value={track} onChange={setTrack}/><label><input type="checkbox" checked={negative} onChange={e=>setNegative(e.target.checked)}/> Deduct ⅓ for incorrect MCQs</label><p>One mark per question. Select every correct option for MSQs. Skips and incorrect MSQ or numerical answers earn zero. AI mode generates original questions. Ready mode uses checked, solved questions.</p><p><a href="https://gate2027.iitm.ac.in/download" target="_blank" rel="noreferrer"><u>Official GATE past papers and answer keys</u></a></p></div>}</section><section className="panel"><div className="panel-title"><span>02</span><h2>How much time do you have?</h2></div><div className="duration-grid">{examDurations.map(d => <button key={d} className={duration === d ? 'selected' : ''} disabled={busy} onClick={() => setDuration(d)}><Clock3 size={18}/><strong>{d} <small>min</small></strong>{d === 15 && <span className="recommended">POPULAR</span>}</button>)}</div><p className="muted small">The timer starts when you enter the exam, after your device check.</p></section></div><aside className="summary panel"><div className="eyebrow">ASSESSMENT PREVIEW</div><span className={`summary-icon ${currentSubject.color}`}><currentSubject.icon size={32}/></span><h2>{currentSubject.title}</h2><p>{'Choose AI-generated questions or start immediately with checked, solved questions.'}</p><div className="summary-row"><span>Duration</span><strong>{duration} minutes</strong></div><div className="summary-row"><span>Questions</span><strong>{examQuestionCount(duration)}</strong></div><div className="summary-row"><span>Evaluation</span><strong>Instant + AI feedback*</strong></div><div className="summary-row"><span>Monitoring</span><strong>Camera + microphone</strong></div><div className="rule-note"><ShieldCheck size={20}/><span>The third monitoring warning ends and submits your exam.</span></div><Primary disabled={busy||aiConfigured===false} onClick={prepare}>{busy ? `Verified ${preparation?.verified ?? 0} of ${preparation?.total ?? examQuestionCount(duration)} questions…` : 'Generate AI challenge'}<Sparkles size={17}/></Primary><label className="ready-topic-picker">Ready set topic<select value={readyTopic} disabled={busy} onChange={event=>setReadyTopic(event.target.value)}><option value="">All topics in this category</option>{readyTopics.map(item=><option key={item.topic} value={item.topic}>{item.topic} ({item.count})</option>)}</select></label><button className="secondary ready-challenge-button" disabled={busy} onClick={prepareReady}><BookOpen size={17}/>Use ready solved questions</button><p className="ready-challenge-note">Starts a full timed challenge without an AI provider. If a topic has fewer questions than your exam length, related topics fill the remaining places. Solutions appear after submission.</p>{busy && <p className="preparation-status" role="status" aria-live="polite"><Clock3 size={16}/>Preparing and checking questions · {Math.floor(preparationSeconds/60)}:{String(preparationSeconds%60).padStart(2,'0')} elapsed. Local Ollama may take several minutes. Keep this page open.</p>}<p className="fine-print">*Answer-key scoring works immediately. AI coaching requires a configured AI provider.</p></aside></div></>}
      {screen === 'check' && <><button className="back-button" onClick={() => { proctor.stop(); setScreen('setup'); }}><ChevronLeft size={16}/>Back to assessment setup</button><div className="page-heading"><div><div className="eyebrow">A MOMENT TO GET READY</div><h1>Set yourself up for focus.</h1><p>{attempt?.status === 'active' ? 'Check your devices to resume. Your existing exam timer is still running.' : 'Check your devices before your timer starts.'}</p></div><Steps step={2}/></div><div className="check-grid"><section className="panel device-panel">{cameraPanel}<div className="device-heading"><h2>Camera & microphone check</h2><span className={`status-pill ${proctor.ready ? 'ok' : ''}`}>{proctor.ready ? 'Connected' : 'Not connected'}</span></div><p className="muted">Sit in good light, keep one face in view, and look directly at the screen. Your position is calibrated when you start.</p>{proctor.error && <p className="inline-error" role="alert">{proctor.error}</p>}<button className="secondary" onClick={proctor.connect} disabled={proctor.busy}>{proctor.busy ? <><span className="spinner"/>Connecting & loading face model…</> : <><Camera size={17}/>{proctor.ready ? 'Reconnect devices' : 'Enable camera & microphone'}</>}</button><label className="noise-setting">Noise sensitivity<select value={proctor.sensitivity} onChange={e => proctor.setSensitivity(Number(e.target.value))}><option value={0.08}>Quiet room (more sensitive)</option><option value={0.12}>Normal room</option><option value={0.2}>Noisy room (less sensitive)</option></select></label><p className="fine-print">The meter responds to sound. Sustained loud sound for 1 second triggers an alert. It does not identify speech or who made a sound.</p></section><section className="panel rules-panel"><div className="eyebrow">BEFORE YOU BEGIN</div><h2>A fair test starts here.</h2><Rule icon={Camera} title="Keep your attention on the screen">Looking away, leaving the frame, or having multiple faces visible for 1 second triggers a warning. Head direction is estimated; eye gaze is not tracked.</Rule><Rule icon={Mic} title="Find a quiet place">Sustained sound above your selected threshold triggers a warning.</Rule><Rule icon={LayoutDashboard} title="Stay in the exam window">Switching tabs, losing window focus, exiting fullscreen, or disconnecting a device triggers a warning.</Rule><div className="warning-rule"><TriangleAlert size={21}/><div><strong>3 warnings = automatic submission</strong><p>The third incident ends the exam and saves your result. Repeat alerts have a 1-second cooldown.</p></div></div><p className="privacy-note"><ShieldCheck size={17}/>Camera and microphone analysis happens on your device. No recordings are uploaded. Answers and warning timestamps are saved. Optional AI coaching sends question and answer text to your configured AI provider.</p><label className="consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/><span>I understand and consent to these monitoring rules. Automated alerts may be inaccurate and should be reviewed by my instructor.</span></label><Primary disabled={!proctor.ready || !consent || busy || proctor.face !== 'Face detected'} onClick={start}>{busy ? 'Preparing your exam…' : attempt?.status === 'active' ? 'Resume assessment' : 'Start assessment'}<ArrowRight size={18}/></Primary><span className="start-note"><Clock3 size={13}/>{duration} minutes · Fullscreen required</span></section></div></>}
      {screen === 'exam' && attempt && (() => { const q = attempt.questions[index];
        const selected=(attempt.answers[q.id]||'').split(' | ').filter(Boolean);
        const pickOption=(o:string)=>q.kind==='MSQ'?(selected.includes(o)?selected.filter(v=>v!==o):[...selected,o]).sort().join(' | '):selected.includes(o)?'':o; const answered = Object.values(attempt.answers).filter(Boolean).length; return <><div className="exam-heading"><div><div className="eyebrow">{subject(attempt.category).title.toUpperCase()}</div><h1>Stay curious. Stay focused.</h1></div><div className={`timer ${remaining < 60 ? 'urgent' : ''}`}><Clock3 size={22}/><div><small>TIME REMAINING</small><strong>{String(Math.floor(remaining/60)).padStart(2,'0')}:{String(remaining%60).padStart(2,'0')}</strong></div></div></div><div className="exam-grid"><section className="panel question-panel"><div className="question-header"><span>QUESTION {String(index+1).padStart(2,'0')} <span className="muted">/ {attempt.questions.length}</span></span><button className={`flag-button ${flags.includes(q.id) ? 'flagged' : ''}`} onClick={() => setFlags(f => f.includes(q.id) ? f.filter(id => id !== q.id) : [...f,q.id])}><Flag size={15}/>{flags.includes(q.id) ? 'Flagged' : 'Flag for review'}</button></div><div className="question-tags"><span>{q.topic}</span><span>{q.difficulty}</span></div><h2 className="question-text">{q.question}</h2><p className="answer-label">{q.kind==='MSQ'?'MSQ · Select all correct answers.':q.kind==='NAT'?'NAT · Enter a number.':q.kind==='MCQ'?(q.penalty?'MCQ · One answer, −⅓ for a wrong answer.':'MCQ · Choose one answer.'):q.options?.length ? 'Choose one answer.' : 'Enter your answer. Include units only if the question asks for them.'}</p>{q.options?.length ? <div className="options">{q.options.map((o,i) => <button key={o} className={selected.includes(o) ? 'selected' : ''} onClick={() => setAttempt(a => a ? { ...a, answers: { ...a.answers, [q.id]: pickOption(o) } } : a)}><span>{String.fromCharCode(65+i)}</span>{o}{selected.includes(o) && <Check size={18}/>}</button>)}</div> : <input className="answer-input" aria-label="Your answer" placeholder="Type your answer here…" value={attempt.answers[q.id] || ''} onChange={e => setAttempt(a => a ? { ...a, answers: { ...a.answers, [q.id]: e.target.value } } : a)}/>}<button className="text-button clear-answer" onClick={() => setAttempt(a => a ? { ...a, answers: { ...a.answers, [q.id]: '' } } : a)}>Clear answer</button><div className="question-navigation"><button className="secondary" disabled={index === 0} onClick={() => setIndex(i => i-1)}><ChevronLeft size={17}/>Previous</button><span>{answered} of {attempt.questions.length} answered</span><Primary disabled={index === attempt.questions.length-1} onClick={() => setIndex(i => i+1)}>Next question<ChevronRight size={17}/></Primary></div><div className="autosave"><span className="dot"/>Answers sync every 5 seconds. Timer is enforced by the server.</div></section><aside className="exam-aside">{cameraPanel}{proctor.error && <div className="error-banner">{proctor.error}<button className="secondary" onClick={proctor.connect} disabled={proctor.busy}>Reconnect</button></div>}<div className="panel question-map"><div className="device-heading"><h3>Your progress</h3><span>{answered}/{attempt.questions.length}</span></div><div className="progress-track"><span style={{ width: `${answered/attempt.questions.length*100}%` }}/></div><div className="question-numbers">{attempt.questions.map((q,i) => <button key={q.id} aria-label={`Question ${i+1}`} className={`${index === i ? 'current' : ''} ${attempt.answers[q.id] ? 'answered' : ''} ${flags.includes(q.id) ? 'flagged' : ''}`} onClick={() => setIndex(i)}>{i+1}</button>)}</div><div className="map-legend"><span><i className="legend-answer"/>Answered</span><span><i className="legend-flag"/>Flagged</span></div><div className={`warning-count ${attempt.events.length ? 'has-warning' : ''}`}><ShieldCheck size={18}/><strong>{attempt.events.length} / 3 warnings</strong></div><button className="primary" onClick={() => setConfirm(true)}>Submit assessment<CheckCircle2 size={17}/></button><p className="fine-print">Submission is final. Skipped questions score zero.</p></div></aside></div></>; })()}
      {screen === 'result' && attempt && <><div className="page-heading"><div><div className="eyebrow">EVERY RESULT IS A NEW START</div><h1>Your effort, in perspective.</h1><p>{subject(attempt.category).title} · {attempt.duration} minutes · {attempt.reason}</p></div><button className="secondary" onClick={() => choose(attempt.category)}><RotateCcw size={16}/>Try another assessment</button></div><Replay a={attempt}/><ReviewAction attempt={attempt} practice={topic=>{setLabStart({view:'offline',topic});setScreen('lab');}} mistakes={()=>{setLabStart({view:'mistakes'});setScreen('lab');}}/><FailureSuggestion attempt={attempt} open={key=>{setSuggestedCase(key);setScreen('failure');}}/><section className="result-hero"><div className="score-ring" style={{ '--score': `${attempt.accuracy}%` } as React.CSSProperties}><div><strong>{attempt.accuracy}<small>%</small></strong><span>YOUR SCORE</span></div></div><div><span className="hero-label"><CheckCircle2 size={15}/>ASSESSMENT SAVED</span><h2>{(attempt.accuracy||0) >= 70 ? 'A strong step forward.' : 'You’ve found your starting point.'}</h2><p>{attempt.score} correct answers out of {attempt.total}. Review the explanations and choose what to practice next.</p><div className="result-metrics"><span><strong>{attempt.score}</strong>Correct</span><span><strong>{(attempt.total||0)-(attempt.score||0)-(attempt.review?.filter(q => !q.user_answer).length||0)}</strong>Incorrect</span><span><strong>{attempt.review?.filter(q => !q.user_answer).length}</strong>Skipped</span><span><strong>{attempt.events.length}/3</strong>Warnings</span></div></div></section><section className="panel ai-panel"><div><span className="summary-icon mint"><Sparkles size={24}/></span><h2>Your next step, with AI.</h2><p className="muted">Coaching based on your answers. Your answer-key score stays fixed.</p></div><button className="secondary" disabled={feedbackBusy} onClick={async () => { setFeedbackBusy(true); setFeedbackError(''); try { const data = await api(`/assessment/${attempt.id}/feedback`, {}); setFeedback(data.feedback); } catch(e) { setFeedbackError((e as Error).message); } finally { setFeedbackBusy(false); } }}>{feedbackBusy ? 'Evaluating your answers…' : feedback ? 'Refresh AI feedback' : 'Generate AI feedback'}<Sparkles size={16}/></button>{feedbackError && <p className="inline-error full-width" role="alert">{feedbackError}</p>}{feedback && <div className="ai-feedback full-width"><MarkdownText content={feedback}/></div>}</section><div className="section-heading"><h2>Learn from every answer</h2><span className="section-note">ANSWER-KEY EVALUATION</span></div><div className="review-list">{attempt.review?.map((q,i) => <details key={q.id} className="review-item"><summary><span className={`review-mark ${q.is_correct ? 'correct' : ''}`}>{q.is_correct ? <Check size={16}/> : <X size={16}/>}</span><span><small>QUESTION {i+1} · {q.topic}</small><strong>{q.question}</strong></span><ChevronRight size={17}/></summary><div className="review-body"><p><span>Your answer</span><strong>{q.user_answer || 'Not answered'}</strong></p><p><span>Correct answer</span><strong>{q.answer}</strong></p><Reflection exam={attempt} q={q}/><div className="explanation"><strong>How to solve it</strong><p>{q.step_by_step || 'Compare the question with the correct answer, then practice a similar problem.'}</p></div><QuestionReport exam={attempt.id} question={q.id}/></div></details>)}</div>{attempt.events.length > 0 && <section className="panel event-log"><h3>Monitoring record</h3><p className="muted small">Signals can be affected by lighting, devices, or ambient noise. An instructor should review them.</p>{attempt.events.map((e,i) => <div key={e.id}><span>{i+1}. {incidentLabel[e.type]}</span><time>{new Date(e.at).toLocaleTimeString()}</time></div>)}</section>}</>}
      {screen === 'history' && <><div className="page-heading"><div><div className="eyebrow">SEE HOW FAR YOU’VE COME</div><h1>Every attempt counts.</h1><p>Your assessments, results, and next opportunities to grow.</p></div><Primary onClick={() => choose('mixed')}>New assessment<ArrowRight size={17}/></Primary></div><HistoryList history={history} onOpen={openAttempt}/></>}
      <footer><Brand/><span>Small steps. Sharper thinking.</span><span><ShieldCheck size={14}/>Built for focused learning</span></footer>
    </div></main>
    {screen === 'exam' && (!proctor.ready || !proctor.calibrated) && <div className="modal-backdrop"><section className="warning-modal" role="dialog" aria-modal="true" aria-labelledby="reconnect-title"><Camera size={32}/><h2 id="reconnect-title">Reconnect to continue.</h2><p>Your timer is still running. Restore your camera and microphone, then look at the screen and recalibrate.</p><p className="fine-print">{proctor.face}</p>{proctor.error && <p className="inline-error">{proctor.error}</p>}{!proctor.ready ? <Primary onClick={proctor.connect} disabled={proctor.busy}>{proctor.busy ? 'Reconnecting…' : 'Reconnect devices'}</Primary> : <Primary disabled={proctor.face !== 'Face detected'} onClick={async () => { if (!proctor.calibrate()) return; if (!document.fullscreenElement) await document.documentElement.requestFullscreen().catch(() => setError('Please allow fullscreen.')); setWarning(''); }}>Recalibrate & continue</Primary>}</section></div>}
    {warning && screen === 'exam' && proctor.ready && proctor.calibrated && <div className="modal-backdrop"><section className="warning-modal" role="alertdialog" aria-modal="true" aria-labelledby="warning-title"><span className="warning-icon"><TriangleAlert size={30}/></span><span className="eyebrow">MONITORING ALERT · {attempt?.events.length || 1} OF 3</span><h2 id="warning-title">Let’s bring your focus back.</h2><p>{incidentLabel[warning]}. Please face the screen, keep your room quiet, and stay in the exam window.</p><div className="warning-rule">The third warning automatically submits your exam. Your timer continues while this alert is open.</div><Primary onClick={async () => { if (!document.fullscreenElement) { try { await document.documentElement.requestFullscreen(); } catch { setError('Please allow fullscreen to continue.'); return; } } setWarning(''); }}>I understand — continue<ArrowRight size={17}/></Primary></section></div>}
    <QuestionChat available={!['setup','check','exam'].includes(screen)} onStudy={slug=>{setStudySlug(slug);setScreen('study');}}/>
    {confirm && screen === 'exam' && <div className="modal-backdrop"><section className="warning-modal" role="dialog" aria-modal="true" aria-labelledby="submit-title"><FileCheck2 size={35}/><h2 id="submit-title">Ready to submit?</h2><p>You’ve answered {Object.values(attempt?.answers||{}).filter(Boolean).length} of {attempt?.questions.length} questions. Submission is final.</p><Primary disabled={busy} onClick={submit}>{busy ? 'Saving your result…' : 'Submit & see my results'}<ArrowRight size={17}/></Primary><button className="text-button" disabled={busy} onClick={() => setConfirm(false)}>Keep working</button></section></div>}
  </div>;
}
function Steps({ step }: { step: number }) { return <div className="step-pills"><span className={step===1 ? 'current' : 'done'}>{step>1 ? <Check size={14}/> : '1'}<strong>Customize</strong></span><i/><span className={step===2 ? 'current' : ''}>2<strong>Device check</strong></span><i/><span>3<strong>Assessment</strong></span></div>; }
function Rule({ icon: Icon, title, children }: { icon: typeof Camera; title: string; children: React.ReactNode }) { return <div className="rule-item"><Icon size={22}/><div><strong>{title}</strong><p>{children}</p></div></div>; }

function QuestionReport({exam,question}:{exam:string;question:string}){
  const [open,setOpen]=useState(false);
  const [reason,setReason]=useState('');
  const [status,setStatus]=useState('');
  const [pending,setPending]=useState(false);
  async function submit(){
    setPending(true);setStatus('');
    try{await api(`/assessment/${exam}/report`,{question,reason});setStatus('Report saved.');setOpen(false);}
    catch(error){setStatus((error as Error).message);}
    finally{setPending(false);}
  }
  return <div className="lab">
    <button className="light" onClick={()=>setOpen(value=>!value)}>Report a problem with this question</button>
    {open&&<div><label>What is unclear or incorrect?<textarea value={reason} maxLength={500} onChange={event=>setReason(event.target.value)}/></label>
      <button disabled={pending||reason.trim().length<10} onClick={submit}>Send report</button></div>}
    {status&&<p role="status">{status}</p>}
  </div>;
}


function ReviewAction({attempt,practice,mistakes}:{attempt:Attempt;practice:(topic:string)=>void;mistakes:()=>void}){
  const counts=new Map<string,number>();
  for(const q of attempt.review||[])if(!q.is_correct)counts.set(q.topic,(counts.get(q.topic)||0)+1);
  const candidate=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0];
  return <section className="lab panel review-action">
    <h2>What to do next</h2>
    {candidate?<p>Review <strong>{candidate[0]}</strong>. {candidate[1]} {candidate[1]===1?'question was':'questions were'} missed or skipped in this assessment.</p>:<p>Build on this result with a short offline drill.</p>}
    <button onClick={()=>practice(candidate?.[0]||'')}>Open practice</button>
    {candidate&&<button className="light" onClick={mistakes}>Review mistake patterns</button>}
  </section>;
}
