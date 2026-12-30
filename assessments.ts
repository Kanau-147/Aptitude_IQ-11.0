import { providerMessage } from './providerStatus.ts';
import { generateChallenge, generateDrill, isCategory, practiceConcepts, tracks, type ChallengeCheckpoint, type Model } from './gate.ts';
import { registerLearning, type Trace } from './learning.ts';
import crypto from 'node:crypto';
import type { Express, Request } from 'express';
import type Database from 'libsql';
import type { DatabaseSync } from 'node:sqlite';
import { examDurations, examQuestionCount } from './src/exam-format.ts';
import { readyTopics, selectReadyChallenge, type ReadyBankQuestion } from './readyChallenge.ts';

type Question = { kind?:string; penalty?:number; id: string; question: string; answer: string; options?: string[]; topic: string; subject: string; difficulty: string; step_by_step?: string };
type Attempt = { id: string; owner: number; category: string; duration: number; deadline: number; questions: string; answers: string; events: string; status: string; reason: string; created: number };
const eventTypes = new Set(['look-away', 'no-face', 'multiple-faces', 'noise', 'tab-switch', 'fullscreen-exit', 'device-lost']);

export function registerAssessments(app: Express, db: Database.Database | DatabaseSync, account: (req: Request) => { id: number } | null, match: (a: string, b: string) => boolean, aiFeedback: (prompt: string) => Promise<string>, gateModel: Model, readyBank: readonly ReadyBankQuestion[] = []) {
  db.exec(`CREATE TABLE IF NOT EXISTS assessments (id TEXT PRIMARY KEY, owner INTEGER NOT NULL, category TEXT NOT NULL, duration INTEGER NOT NULL, deadline INTEGER NOT NULL, questions TEXT NOT NULL, answers TEXT NOT NULL DEFAULT '{}', events TEXT NOT NULL DEFAULT '[]', status TEXT NOT NULL DEFAULT 'active', reason TEXT NOT NULL DEFAULT '', created INTEGER NOT NULL)`);
  db.exec(`CREATE TABLE IF NOT EXISTS question_reports (owner INTEGER NOT NULL, exam TEXT NOT NULL, question TEXT NOT NULL, reason TEXT NOT NULL, created INTEGER NOT NULL, PRIMARY KEY(owner,exam,question))`);
  db.exec(`CREATE TABLE IF NOT EXISTS challenge_checkpoints (owner INTEGER PRIMARY KEY, request_key TEXT NOT NULL, checkpoint TEXT NOT NULL, expires INTEGER NOT NULL)`);
  app.use('/api/assessment', (req, res, next) => {
    if (!account(req)) { res.status(401).json({ ok: false, error: 'Please sign in to take an assessment.' }); return; }
    next();
  });
  app.post('/api/assessment/:id/report',(req,res)=>{
    const owner=account(req)!.id;
    const row=db.prepare('SELECT questions,status FROM assessments WHERE id=? AND owner=?').get(req.params.id,owner) as {questions:string;status:string}|undefined;
    const {question,reason}=req.body||{};
    if(!row||row.status!=='submitted'){res.status(404).json({ok:false,error:'Submit the assessment before reporting a question.'});return;}
    if(typeof question!=='string'||typeof reason!=='string'||reason.trim().length<10||reason.length>500||
      !(JSON.parse(row.questions) as Question[]).some(item=>item.id===question)){
      res.status(400).json({ok:false,error:'Select a question and describe the problem in 10 to 500 characters.'});return;
    }
    db.prepare('INSERT OR REPLACE INTO question_reports(owner,exam,question,reason,created) VALUES(?,?,?,?,?)')
      .run(owner,req.params.id,question,reason.trim(),Date.now());
    res.json({ok:true});
  });
  registerLearning(app,db,account,(owner,since)=>{
    const rows=db.prepare("SELECT * FROM assessments WHERE owner=? AND created>=? AND status='submitted' ORDER BY created").all(owner,since) as Attempt[];
    return rows.map(row=>({...publicAttempt(row,false),trace:since?undefined:readTrace(row.id),created:row.created}));
  });
  function readTrace(id:string):Trace[]{
    const row=db.prepare("SELECT trace FROM exam_trace WHERE exam=?").get(id) as {trace:string}|undefined;
    return row?JSON.parse(row.trace):[];
  }
  function record(row:Attempt,index:number,changes:Record<string,string>={},end=false){
    const trace=readTrace(row.id);
    const at=Math.min(Date.now(),row.deadline)-row.created;
    const questions:Question[]=JSON.parse(row.questions);
    const old=JSON.parse(row.answers);
    const prev=[...trace].reverse().find(e=>e.action==='Opened');
    questions.forEach((q,i)=>{
      const value=changes[q.id]||'';
      if((old[q.id]||'')!==value)trace.push({at,index:i,action:value?(old[q.id]?'Changed':'Answered'):'Cleared',value});
    });
    if(questions[index]&&index!==prev?.index)trace.push({at,index,action:'Opened'});
    if(end)trace.push({at,index:-1,action:'Submitted'});
    if(trace.length<=3000||end)db.prepare('INSERT OR REPLACE INTO exam_trace VALUES(?,?)').run(row.id,JSON.stringify(trace));
  }
  function finish(row: Attempt, reason: string) {
    if (row.status !== 'active') return row;
    record(row,-1,JSON.parse(row.answers),true);
    db.prepare("UPDATE assessments SET status = 'submitted', reason = ? WHERE id = ? AND status = 'active'").run(reason, row.id);
    return { ...row, status: 'submitted', reason };
  }
  function load(id: string, owner: number) {
    let row = db.prepare('SELECT * FROM assessments WHERE id = ? AND owner = ?').get(id, owner) as Attempt | undefined;
    if (row?.status === 'active' && Date.now() >= row.deadline) row = finish(row, 'Time completed');
    return row;
  }
  function publicAttempt(row: Attempt,details=true) {
    const questions: Question[] = JSON.parse(row.questions);
    const answers = JSON.parse(row.answers);
    const review = questions.map(q => ({ ...q, user_answer: answers[q.id] || '', is_correct: q.kind ? q.kind==='NAT' ? /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test((answers[q.id]||'').trim()) && Number(answers[q.id])===Number(q.answer) : answers[q.id]===q.answer : match(String(answers[q.id] || ''), q.answer) }));
    const score = review.filter(q => q.is_correct).length;
    return { ok: true, id: row.id, category: row.category, duration: row.duration, deadline: row.deadline, server_now: Date.now(), status: row.status, reason: row.reason, answers, events: JSON.parse(row.events),
      questions: questions.map(({ answer, step_by_step, ...q }) => q),
      ...(row.status !== 'active' ? { review, score,
        marks:Math.round(100*(score-review.reduce((sum,q)=>sum+(!q.is_correct&&q.user_answer?q.penalty||0:0),0)))/100,
        ...(details?{trace:readTrace(row.id),labels:Object.fromEntries((db.prepare('SELECT q,label FROM reflections WHERE exam=? AND owner=?').all(row.id,row.owner) as {q:string;label:string}[]).map(r=>[r.q,r.label]))}:{}),
        total: questions.length, accuracy: Math.round(score / questions.length * 100) } : {}) };
  }
  const drafts = new Map<number,{token:string; category:string; track:string; penalty:boolean; duration?:number; expires:number; questions:Question[]}>();
  const preparation = new Map<number,{verified:number;total:number}>();
  const generating = new Set<number>();
  app.get('/api/assessment/prepare-status',(req,res)=>{
    const state=preparation.get(account(req)!.id);
    res.json({ok:true,active:generating.has(account(req)!.id),verified:state?.verified??0,total:state?.total??0});
  });
  app.get('/api/assessment/ready-topics',(req,res)=>{
    const category=String(req.query.category||'');
    const track=category==='gate'?String(req.query.track||'Mixed'):'';
    if(!isCategory(category)||category==='gate'&&!['Mixed',...tracks].includes(track)){
      res.status(400).json({ok:false,error:'Choose a valid category and track.'});return;
    }
    res.json({ok:true,topics:readyTopics(readyBank,category,track)});
  });
  app.post('/api/assessment/prepare-ready',(req,res)=>{
    const owner=account(req)!.id;
    const category=req.body?.category;
    const duration=req.body?.duration;
    const track=category==='gate'?(req.body?.track??'Mixed'):'';
    const penalty=category==='gate'&&req.body?.negative!==false;
    const topic=String(req.body?.topic||'').trim();
    const requestedCount=req.body?.count===undefined?examQuestionCount(duration):Number(req.body.count);
    if(!isCategory(category)||!examDurations.includes(duration)||category==='gate'&&!['Mixed',...tracks].includes(track)){
      res.status(400).json({ok:false,error:'Choose a valid category, track, and duration.'});return;
    }
    if(![10,15,20,30,40,50].includes(requestedCount)){
      res.status(400).json({ok:false,error:'Choose 10, 15, 20, 30, 40, or 50 questions.'});return;
    }
    if(generating.has(owner)){res.status(409).json({ok:false,error:'Wait for the current preparation to finish.'});return;}
    const past=(db.prepare('SELECT questions FROM assessments WHERE owner=? AND category=? ORDER BY created DESC LIMIT 5').all(owner,category) as {questions:string}[])
      .flatMap(row=>(JSON.parse(row.questions) as Question[]).map(q=>q.question));
    try{
      const questions=selectReadyChallenge(readyBank,category,track,penalty,requestedCount,past,topic);
      const token=crypto.randomUUID();
      drafts.set(owner,{token,category,track,penalty,duration,questions,expires:Date.now()+20*60000});
      res.json({ok:true,token,count:questions.length,mode:'ready'});
    }catch(error){res.status(503).json({ok:false,error:error instanceof Error?error.message:'Could not prepare a ready question set.'});}
  });
  app.post(['/api/assessment/prepare','/api/assessment/prepare-gate'], async (req,res) => {
    const owner=account(req)!.id;
    const category=req.body?.category ?? (req.path.endsWith('/prepare-gate')?'gate':undefined);
    const duration=req.body?.duration;
    if(duration!==undefined&&!examDurations.includes(duration)){
      res.status(400).json({ok:false,error:'Choose a valid exam duration.'});return;
    }
    if(!isCategory(category)){
      res.status(400).json({ok:false,error:'Choose a valid challenge category.'});return;
    }
    const track=category==='gate'?(req.body?.track??'Mixed'):'';
    const penalty=category==='gate'&&req.body?.negative!==false;
    if(category==='gate'&&!['Mixed',...tracks].includes(track)){
      res.status(400).json({ok:false,error:'Choose a valid GATE track.'});return;
    }
    if(generating.has(owner)){
      res.status(409).json({ok:false,error:'A challenge is already being prepared.'});return;
    }
    const now=Date.now();
    for(const [id,draft] of drafts)if(draft.expires<=now)drafts.delete(id);
    const requestKey=JSON.stringify({category,track,penalty,duration:duration??null});
    const saved=db.prepare('SELECT request_key,checkpoint,expires FROM challenge_checkpoints WHERE owner=?').get(owner) as {request_key:string;checkpoint:string;expires:number}|undefined;
    if(saved&&(saved.expires<=now||saved.request_key!==requestKey))db.prepare('DELETE FROM challenge_checkpoints WHERE owner=?').run(owner);
    const checkpoint:ChallengeCheckpoint=saved&&saved.expires>now&&saved.request_key===requestKey
      ?JSON.parse(saved.checkpoint) as ChallengeCheckpoint:{blueprint:[],completed:[],rejected:[]};
    generating.add(owner);
    preparation.set(owner,{verified:checkpoint.completed.length,total:duration===undefined?6:examQuestionCount(duration)});
    try{
      const rows=db.prepare("SELECT questions FROM assessments WHERE owner=? AND category=? ORDER BY created DESC LIMIT 5").all(owner,category) as {questions:string}[];
      const past=rows.flatMap(r=>(JSON.parse(r.questions) as Question[]).map(q=>q.question));
      const reported=db.prepare('SELECT a.questions,r.question FROM question_reports r JOIN assessments a ON a.id=r.exam WHERE r.owner=? ORDER BY r.created DESC LIMIT 30').all(owner) as {questions:string;question:string}[];
      for(const row of reported){
        const flagged=(JSON.parse(row.questions) as Question[]).find(question=>question.id===row.question);
        if(flagged)past.push(flagged.question);
      }
      const questions=await generateChallenge(gateModel,category,track,penalty,past,duration===undefined?undefined:examQuestionCount(duration),(verified,total)=>{
        preparation.set(owner,{verified,total});
      },checkpoint);
      db.prepare('DELETE FROM challenge_checkpoints WHERE owner=?').run(owner);
      const token=crypto.randomUUID();
      drafts.set(owner,{token,category,track,penalty,duration,questions,expires:Date.now()+20*60000});
      res.json({ok:true,token,count:questions.length});
    }catch(error){
      if(checkpoint.blueprint.length)db.prepare('INSERT OR REPLACE INTO challenge_checkpoints(owner,request_key,checkpoint,expires) VALUES(?,?,?,?)')
        .run(owner,requestKey,JSON.stringify(checkpoint),Date.now()+24*60*60*1000);
      res.status(503).json({ok:false,error:providerMessage(error,'Could not prepare a verified question set. Try again in a moment.')});
    }finally{
      generating.delete(owner);
      preparation.delete(owner);
    }
  });
  const drills = new Map<number,{token:string;question:string;answer:string;solution:string;expires:number}>();
  app.post('/api/assessment/prepare-drill',async (req,res)=>{
    const owner=account(req)!.id;
    const {concept,level}=req.body||{};
    if(!practiceConcepts.includes(concept)||![1,2,3].includes(level)){
      res.status(400).json({ok:false,error:'Choose a valid practice concept and level.'});return;
    }
    if(generating.has(owner)){
      res.status(409).json({ok:false,error:'A question set is already being prepared.'});return;
    }
    generating.add(owner);
    try{
      const previous=drills.get(owner)?.question||'';
      for(const [id,drill] of drills)if(drill.expires<=Date.now())drills.delete(id);
      const drill=await generateDrill(gateModel,concept,level,previous);
      const token=crypto.randomUUID();
      drills.set(owner,{...drill,token,expires:Date.now()+20*60000});
      res.json({ok:true,token,question:drill.question});
    }catch(error){
      res.status(503).json({ok:false,error:providerMessage(error,'Could not prepare a verified exercise. Try again.')});
    }finally{
      generating.delete(owner);
    }
  });
  app.post('/api/assessment/check-drill',(req,res)=>{
    const owner=account(req)!.id;
    const drill=drills.get(owner);
    if(!drill || drill.token!==req.body?.token || drill.expires<=Date.now()){
      res.status(409).json({ok:false,error:'Generate a new exercise first.'});return;
    }
    const value=req.body?.answer;
    if(typeof value!=='string'||!value.trim()||value.length>80||!Number.isFinite(Number(value))){
      res.status(400).json({ok:false,error:'Enter a valid numerical answer.'});return;
    }
    res.json({ok:true,correct:Number(value)===Number(drill.answer),answer:drill.answer,solution:drill.solution});
  });
  app.post('/api/assessment/start', (req, res) => {
    const owner = account(req)!.id;
    const active = db.prepare("SELECT id FROM assessments WHERE owner = ? AND status = 'active' ORDER BY created DESC LIMIT 1").get(owner) as { id: string } | undefined;
    if (active) { const row = load(active.id, owner)!; if (row.status === 'active') { res.json(publicAttempt(row)); return; } }
    const category = String(req.body.category);
    const duration = Number(req.body.duration);
    if (!isCategory(category) || !examDurations.includes(duration)) {
      res.status(400).json({ ok: false, error: 'Choose a valid subject and duration.' }); return;
    }
    const track=category==='gate'?(req.body.track??'Mixed'):'';
    if(category==='gate'&&!['Mixed',...tracks].includes(track)){res.status(400).json({ok:false,error:'Unknown track'});return;}
    const draft=drafts.get(owner);
    if(!draft || draft.category!==category || draft.token!==req.body.draft || draft.track!==track ||
      (draft.duration!==undefined&&draft.duration!==duration) ||
      draft.penalty!==(category==='gate'&&req.body.negative!==false) || draft.expires<=Date.now()){
      res.status(409).json({ok:false,error:'Prepare a new challenge from setup first.'});return;
    }
    const questions=draft.questions;
    const now = Date.now(); const id = crypto.randomUUID();
    db.prepare('INSERT INTO assessments (id, owner, category, duration, deadline, questions, created) VALUES (?, ?, ?, ?, ?, ?, ?)').run(id, owner, category, duration, now + duration * 60000, JSON.stringify(questions), now);
    drafts.delete(owner);
    const started=load(id, owner)!; record(started,0); res.json(publicAttempt(started));
  });
  app.get('/api/assessment/history', (req, res) => {
    const rows = db.prepare('SELECT * FROM assessments WHERE owner = ? ORDER BY created DESC LIMIT 30').all(account(req)!.id) as Attempt[];
    res.json({ ok: true, attempts: rows.map(r => { const a = publicAttempt(load(r.id, r.owner)!,false); return { id: a.id, category: a.category, duration: a.duration, status: a.status, score: a.score, total: a.total, accuracy: a.accuracy, created: r.created, warnings: a.events.length, reason: a.reason }; }) });
  });
  app.get('/api/assessment/:id', (req, res) => {
    const row = load(String(req.params.id), account(req)!.id);
    if (!row) { res.status(404).json({ ok: false, error: 'Assessment not found.' }); return; }
    res.json(publicAttempt(row));
  });
  for (const action of ['save', 'event', 'submit']) app.post(`/api/assessment/:id/${action}`, (req, res) => {
    let row = load(String(req.params.id), account(req)!.id);
    if (!row) { res.status(404).json({ ok: false, error: 'Assessment not found.' }); return; }
    if (row.status === 'active') {
      const ids = new Set((JSON.parse(row.questions) as Question[]).map(q => q.id));
      const incoming = req.body.answers;
      if (incoming && typeof incoming === 'object' && !Array.isArray(incoming)) {
        const answers = Object.fromEntries(Object.entries(incoming).filter(([id, v]) => ids.has(id) && typeof v === 'string' && v.length <= 2000));
        record(row,Number(req.body.index),answers as Record<string,string>);
        row.answers = JSON.stringify(answers);
        db.prepare('UPDATE assessments SET answers = ? WHERE id = ?').run(row.answers, row.id);
      }
      if (action === 'event') {
        if (!eventTypes.has(req.body.type)) { res.status(400).json({ ok: false, error: 'Invalid monitoring event.' }); return; }
        const events = JSON.parse(row.events);
        // Event IDs make network retries safe: one incident counts only once.
        const eventId = String(req.body.event_id || '').slice(0, 80);
        if (!eventId) { res.status(400).json({ ok: false, error: 'Event ID required.' }); return; }
        if (!events.some((e: { id: string }) => e.id === eventId)) events.push({ id: eventId, type: req.body.type, at: Date.now() });
        row.events = JSON.stringify(events);
        db.prepare('UPDATE assessments SET events = ? WHERE id = ?').run(row.events, row.id);
        if (events.length >= 3) row = finish(row, 'Three monitoring warnings');
      }
      if (action === 'submit') row = finish(row, 'Submitted by student');
    }
    res.json(publicAttempt(row));
  });
  app.post('/api/assessment/:id/feedback', async (req, res) => {
    const row = load(String(req.params.id), account(req)!.id);
    if (!row || row.status === 'active') { res.status(400).json({ ok: false, error: 'Submit the exam before requesting feedback.' }); return; }
    const result = publicAttempt(row);
    try {
      const feedback = await aiFeedback(JSON.stringify({ score: result.score, total: result.total, review: result.review?.map(q => ({ topic: q.topic, question: q.question, correct_answer: q.answer, submitted_answer: q.user_answer, correct: q.is_correct })) }));
      res.json({ ok: true, feedback });
    } catch(error) { res.status(503).json({ok:false,error:providerMessage(error,'AI feedback is unavailable. Try again shortly.')+' Your answer-key score is available below.'}); }
  });
}

