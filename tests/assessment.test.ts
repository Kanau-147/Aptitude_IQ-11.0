import { GoogleGenAI } from '@google/genai';
import assert from 'node:assert/strict';
import { after, before, describe, it, mock } from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type http from 'node:http';
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'aiq-assessment-'));
process.env.NODE_ENV = 'test'; process.env.DATA_DIR = temp;
const { app, db } = await import('../server.ts');
let server: http.Server; let url = ''; let token = ''; let other = '';
async function startPrepared(category:string,duration:number){
  const draft=await request('/assessment/prepare',{category});
  assert.equal(draft.status,200);
  return request('/assessment/start',{category,duration,draft:draft.data.token});
}
async function request(route: string, body?: unknown, auth = token) {
  const res = await fetch(`${url}/api${route}`, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', 'X-Session-Token': auth }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  return { status: res.status, data: await res.json() };
}
before(async () => {
  await new Promise<void>(resolve => { server = app.listen(0, '127.0.0.1', () => { const a = server.address(); if (a && typeof a === 'object') url = `http://127.0.0.1:${a.port}`; resolve(); }); });
  for (const name of ['one', 'two']) {
    const result = await request('/auth/signup', { display_name: `Test ${name}`, email: `${name}@example.test`, password: 'TestPassword123!', recovery_pin: '1234', accept_terms: true });
    assert.equal(result.status, 201); if (name === 'one') token = result.data.token; else other = result.data.token;
  }
});
after(async () => { await new Promise<void>(resolve => server.close(() => resolve())); db.close(); fs.rmSync(temp, { recursive: true, force: true }); });
  const realFetch=globalThis.fetch;
  const variables=['LLM_PROVIDER','MISTRAL_API_KEY','MISTRAL_MODEL','GEMINI_API_KEY','OPENROUTER_API_KEY','OLLAMA_BASE_URL','OLLAMA_API_KEY','OLLAMA_MODEL'];
  const configs=variables.map(k=>process.env[k]);
  let mismatch=false;
  let limitMistral=false,limitOpenRouter=false,openRouterCalls=0;
  let authorCalls=0;
  let reviewCalls=0;
  before(()=>{
    for(const k of variables)delete process.env[k];
    process.env.LLM_PROVIDER='mistral';
    process.env.MISTRAL_API_KEY='mock-key-only';
    mock.method(globalThis,'fetch',async (input:RequestInfo|URL,options?:RequestInit)=>{
      const isMistral=String(input).startsWith('https://api.mistral.ai/');
      const isOpenRouter=String(input).startsWith('https://openrouter.ai/');
      if(!isMistral&&!isOpenRouter)return realFetch(input,options);
      if(isOpenRouter)openRouterCalls++;
      if(isMistral&&JSON.parse(String(options?.body)).model==='retired-test-model')return Response.json({error:{message:'Model not found'}},{status:404});
      if((isMistral&&limitMistral)||(isOpenRouter&&limitOpenRouter))return Response.json({error:{message:'Free-tier quota reached'}},{status:429});
      const prompt=JSON.parse(String(options?.body)).messages.at(-1).content as string;
      const opts=['oak','birch','maple','elm'];
      const blueprint=prompt.match(/Blueprint: (\[[^\n]+\])/);
      let content;
      if(prompt.includes('Check my rectangle argument')){
        const messages=JSON.parse(String(options?.body)).messages;
        assert.ok(messages.some((m:{role:string;content:string})=>m.role==='system'&&m.content.includes('Act as a reviewer for Make It Fail')));
        return Response.json({choices:[{message:{content:'A rectangle with sides 2 and 3 has area 6. The proposed step adds the sides instead of multiplying them.'}}]});
      }
      if(prompt.includes('What unit should I use in the final answer?')){
        const messages=JSON.parse(String(options?.body)).messages;
        assert.ok(messages.some((m:{content:string})=>m.content.includes('180 km in 3 hours')));
        assert.ok(messages.some((m:{content:string})=>m.content.includes('180 divided by 3')));
        return Response.json({choices:[{message:{content:'Use kilometres per hour (km/h). The speed is 60 km/h.'}}]});
      }
      if(blueprint){
        authorCalls++;
        content=JSON.parse(blueprint[1]).map((b:{kind:string;skill:string},i:number)=>({
          question:'Synthetic distinct exercise for '+b.skill+' '+String.fromCharCode(65+i)+' in fixture '+String.fromCodePoint(65+authorCalls),
          kind:b.kind,options:b.kind==='NAT'?[]:opts,
          answer:b.kind==='NAT'?'12':b.kind==='MCQ'?'oak':'oak | birch',
          step_by_step:'The fixture checks the expected format.',
        }));
      }else if(prompt.startsWith('Create one original numerical exercise')){
        content=[{question:'Compute the elapsed time for this test scenario.',kind:'NAT',options:[],answer:'12',step_by_step:'Work out the elapsed time using the supplied values.'}];
      }else if(prompt.startsWith('Solve the problem independently')){
        content=[{valid:true,answer:'12',solution:'The independently calculated duration is twelve.'}];
      }else{
        reviewCalls++;
        content=JSON.parse(prompt.split('Problems: ')[1]).map((q:{kind:string})=>({
          valid:true,answer:mismatch?'wrong':q.kind==='NAT'?'12':q.kind==='MCQ'?'oak':'birch | oak',
          solution:'A separately produced fixture explanation.',
        }));
      }
      return Response.json({choices:[{message:{content:JSON.stringify(content)}}]});
    });
  });
  after(()=>{
    mock.restoreAll();
    variables.forEach((k,i)=>{if(configs[i]===undefined)delete process.env[k];else process.env[k]=configs[i];});
  });

describe('Monitored assessment lifecycle', () => {
  it('requires authentication and validates category and duration', async () => {
    assert.equal((await request('/assessment/history', undefined, '')).status, 401);
    for (const duration of [0, 14, 'wrong', 999]) assert.equal((await request('/assessment/start', { category: 'reasoning', duration })).status, 400);
    assert.equal((await request('/assessment/start', { category: 'unknown', duration: 15 })).status, 400);
  });
  it('keeps answers private, resumes the same deadline, saves progress and blocks another account', async () => {
    const a = (await startPrepared('quantitative',10)).data;
    assert.equal(a.questions.length, 6); assert.equal(a.status, 'active');
    assert.ok(a.questions.every((q: any) => !('answer' in q) && !('step_by_step' in q)));
    const resume = (await request('/assessment/start', { category: 'verbal', duration: 60 })).data;
    assert.equal(resume.id, a.id); assert.equal(resume.deadline, a.deadline);
    assert.equal((await request(`/assessment/${a.id}`, undefined, other)).status, 404);
    const q = a.questions[0];
    const stored=db.prepare('SELECT questions FROM assessments WHERE id=?').get(a.id) as {questions:string};
    const answer=JSON.parse(stored.questions)[0].answer;
    await request(`/assessment/${a.id}/save`, { answers: { [q.id]: answer, fake: 'bad' } });
    const saved = (await request(`/assessment/${a.id}`)).data;
    assert.equal(saved.answers[q.id], answer); assert.equal(saved.answers.fake, undefined);
    assert.equal((await request(`/assessment/${a.id}/feedback`, {})).status, 400);
    const result = (await request(`/assessment/${a.id}/submit`, { answers: saved.answers })).data;
    assert.equal(result.score, 1); assert.equal(result.review[0].answer, answer);
    const repeat = (await request(`/assessment/${a.id}/submit`, { answers: {} })).data;
    assert.equal(repeat.score, 1); assert.equal(repeat.status, 'submitted');
  });
  it('deduplicates warnings and submits exactly on the third incident', async () => {
    const a = (await startPrepared('puzzles',15)).data;
    assert.equal(a.questions.length, 6); assert.ok(a.questions.every((q: any) => q.subject === 'Puzzles'));
    const first = { type: 'look-away', event_id: 'incident-1', answers: { [a.questions[0].id]: '123' } };
    const one = (await request(`/assessment/${a.id}/event`, first)).data;
    assert.equal(one.events.length, 1); assert.equal(one.status, 'active');
    assert.equal((await request(`/assessment/${a.id}/event`, first)).data.events.length, 1);
    const two = (await request(`/assessment/${a.id}/event`, { type: 'noise', event_id: 'incident-2' })).data;
    assert.equal(two.events.length, 2); assert.equal(two.status, 'active');
    const three = (await request(`/assessment/${a.id}/event`, { type: 'tab-switch', event_id: 'incident-3' })).data;
    assert.equal(three.events.length, 3); assert.equal(three.status, 'submitted'); assert.equal(three.reason, 'Three monitoring warnings');
    assert.equal(three.answers[a.questions[0].id], '123');
    assert.equal((await request(`/assessment/${a.id}/event`, { type: 'noise', event_id: 'incident-4' })).data.events.length, 3);
  });
  it('enforces expiration on the server and rejects late answer changes', async () => {
    const a = (await startPrepared('reasoning',20)).data;
    db.prepare('UPDATE assessments SET deadline = ? WHERE id = ?').run(Date.now() - 100, a.id);
    const expired = (await request(`/assessment/${a.id}/save`, { answers: { [a.questions[0].id]: 'late answer' } })).data;
    assert.equal(expired.status, 'submitted'); assert.equal(expired.reason, 'Time completed'); assert.deepEqual(expired.answers, {});
    const history = (await request('/assessment/history')).data.attempts;
    assert.equal(history.length, 3); assert.ok(history.every((a: any) => a.status === 'submitted'));
  });
});

describe('AI challenge categories',()=>{
  it('checks fresh sets for verbal and mixed challenges and binds drafts to their category',async()=>{
    assert.equal((await request('/assessment/prepare-status',undefined,'')).status,401);
    assert.equal((await request('/assessment/prepare-status')).data.active,false);
    const draft=await request('/assessment/prepare',{category:'verbal',duration:15});
    assert.equal(draft.status,200);
    assert.equal(draft.data.count,15);
    assert.equal((await request('/assessment/start',{category:'verbal',duration:10,draft:draft.data.token})).status,409);
    assert.equal((await request('/assessment/start',{category:'mixed',duration:15,draft:draft.data.token})).status,409);
    const verbal=(await request('/assessment/start',{category:'verbal',duration:15,draft:draft.data.token})).data;
    assert.equal(verbal.questions.length,15);
    assert.ok(verbal.questions.every((q:{subject:string})=>q.subject==='Verbal Aptitude'));
    await request('/assessment/'+verbal.id+'/submit',{answers:{}});
    const reported=await request('/assessment/'+verbal.id+'/report',{question:verbal.questions[0].id,reason:'The first question is ambiguous.'});
    assert.equal(reported.status,200);
    assert.equal((await request('/assessment/'+verbal.id+'/report',{question:'unknown',reason:'The answer is incorrect.'})).status,400);
    assert.equal((await request('/assessment/'+verbal.id+'/report',{question:verbal.questions[0].id,reason:'The question is unclear.'},other)).status,404);
    assert.equal((await request('/assessment/start',{category:'verbal',duration:15,draft:draft.data.token})).status,409);
    const mixed=(await startPrepared('mixed',15)).data;
    assert.equal(mixed.questions.length,6);
    assert.deepEqual([...new Set(mixed.questions.map((q:{subject:string})=>q.subject))],['Quantitative Aptitude','Logical Reasoning','Verbal Aptitude']);
    await request('/assessment/'+mixed.id+'/submit',{answers:{}});
  });
});

it('daily practice persists only the signed-in student’s completion',async()=>{
  assert.equal((await request('/learning/daily',undefined,'')).status,401);
  const plan=(await request('/learning/daily')).data;
  assert.equal(plan.topics.length,3);
  const topic=plan.topics[0].topic;
  assert.equal((await request('/learning/daily',{topic,correct:true})).status,200);
  assert.equal((await request('/learning/daily')).data.topics[0].completed,true);
  assert.equal((await request('/learning/daily',undefined,other)).data.topics[0].completed,false);
  assert.equal((await request('/learning/daily',{topic:'Unknown topic',correct:true})).status,400);
});
it('treats legacy teacher accounts as student accounts',async()=>{
  db.exec('CREATE TABLE IF NOT EXISTS verified_teachers(account_id INTEGER PRIMARY KEY)');
  db.prepare('INSERT OR IGNORE INTO verified_teachers(account_id) SELECT id FROM user_accounts WHERE email=?').run('two@example.test');
  const login=await request('/auth/login',{email:'two@example.test',password:'TestPassword123!',teacher_code:'unused'});
  assert.equal(login.status,200);
  assert.equal(login.data.user.role,'student');
  assert.equal((await request('/bootstrap',undefined,login.data.token)).data.user.role,'student');
  assert.equal((await request('/learning/teacher',undefined,login.data.token)).status,404);
});

describe('GATE practice and learning',()=>{
  it('keeps GATE questions private and student routes isolated',async()=>{
    assert.equal((await request('/learning',undefined,'')).status,401);
    assert.equal((await request('/learning/teacher')).status,404);
    assert.equal((await request('/learning/classroom')).status,404);
    assert.equal((await request('/live-mocks')).status,404);
    const draft=await request('/assessment/prepare-gate',{track:'Mixed'});
    assert.equal(draft.status,200);
    assert.equal(draft.data.count,6);
    assert.equal(draft.data.questions,undefined);
    assert.equal((await request('/assessment/start',{category:'gate',duration:30,draft:draft.data.token},other)).status,409);
    const attempt=(await request('/assessment/start',{category:'gate',duration:30,draft:draft.data.token})).data;
    assert.equal(attempt.questions.length,6);
    assert.ok(attempt.questions.every((q:any)=>!q.answer&&!q.step_by_step));
    const stored=db.prepare('SELECT questions FROM assessments WHERE id=?').get(attempt.id) as {questions:string};
    const first=JSON.parse(stored.questions)[0];
    const result=(await request('/assessment/'+attempt.id+'/submit',{answers:{[first.id]:first.answer},index:0})).data;
    assert.equal(result.score,1);
    assert.equal((await request('/learning/reflect',{exam:attempt.id,q:first.id,label:'Concept'},other)).status,400);
    assert.equal((await request('/learning/reflect',{exam:attempt.id,q:first.id,label:'Concept'})).status,200);
  });  it('prepares an AI drill with a private key and checks the submitted answer',async()=>{
    const draft=await request('/assessment/prepare-drill',{concept:'Speed and time',level:1});
    assert.equal(draft.status,200);
    assert.equal(draft.data.answer,undefined);
    const input={token:draft.data.token,answer:'12'};
    assert.equal((await request('/assessment/check-drill',input,other)).status,409);
    assert.equal((await request('/assessment/check-drill',{...input,answer:'11'})).data.correct,false);
    assert.equal((await request('/assessment/check-drill',input)).data.correct,true);
  });
  it('validates tracks and allows penalty-free focused practice',async()=>{
    assert.equal((await request('/assessment/start',{category:'gate',track:'bad',duration:10})).status,400);
    mismatch=true;
    const refused=await request('/assessment/prepare-gate',{track:'Verbal'});
    assert.equal(refused.status,503);
    assert.ok(authorCalls>=2 && reviewCalls>=2);
    mismatch=false;
    const draft=await request('/assessment/prepare-gate',{track:'Engineering Mathematics',negative:false});
    assert.equal(draft.status,200);
    const a=(await request('/assessment/start',{category:'gate',track:'Engineering Mathematics',duration:10,negative:false,draft:draft.data.token})).data;
    assert.equal(a.questions.length,6);
    assert.ok(a.questions.every((q:any)=>q.topic==='Engineering Mathematics'&&!q.penalty));
    await request('/assessment/'+a.id+'/submit',{answers:{}});
  });
});

import {generate,families} from '../src/variants.ts';
it('constructs valid practice variants',()=>{
  for(let i=0;i<40;i++){
    for(let f=0;f<families.length;f++)for(let l=0;l<3;l++){
      const [prompt,answer,hint]=generate(f,l);
      assert.ok(prompt&&hint&&Number.isFinite(answer));
    }

  }
});

it('solves a chat follow-up using the supplied history',async()=>{
  const r=await request('/solve',{
    question:'What unit should I use in the final answer?',
    mode:'direct',
    history:[
      {role:'user',text:'Find the speed for 180 km in 3 hours.'},
      {role:'assistant',text:'180 divided by 3 equals 60.'},
    ],
  });
  assert.equal(r.status,200);
  assert.match(r.data.answer,/60 km\/h/);
});

describe('Make It Fail',()=>{
  it('checks all stages, protects case ownership and unlocks the rematch after the wait',async()=>{
    const mine=await request('/failure-lab/open',{key:'speed'});
    assert.equal(mine.status,200);
    const id=mine.data.run.id;
    assert.equal(mine.data.run.phase.answer,undefined);
    assert.equal((await request('/failure-lab/check',{id,step:0,answer:'Add the two speeds and divide by two.'},other)).status,404);
    assert.equal((await request('/failure-lab/check',{id,step:1,answer:'32'})).status,409);
    const missed=await request('/failure-lab/check',{id,step:0,answer:'The total distance includes both journeys.'});
    assert.equal(missed.data.correct,false);
    assert.equal(missed.data.run.step,0);
    await request('/failure-lab/check',{id,step:0,answer:'Add the two speeds and divide by two.'});
    await request('/failure-lab/check',{id,step:1,answer:'32'});
    const finished=await request('/failure-lab/check',{id,step:2,answer:'Make the two legs equal in time.'});
    assert.equal(finished.data.run.step,3);
    assert.ok(finished.data.run.due>Date.now());
    assert.equal((await request('/failure-lab/check',{id,step:'rematch',answer:'24'})).status,409);
    db.prepare('UPDATE failure_runs SET due=? WHERE id=?').run(Date.now()-1000,id);
    const rematch=await request('/failure-lab/check',{id,step:'rematch',answer:'24'});
    assert.equal(rematch.data.run.rematched,true);
  });


});

it('tries another model when the configured challenge model is rejected',async()=>{
  const before=process.env.MISTRAL_MODEL;
  process.env.MISTRAL_MODEL='retired-test-model';
  try{
    const result=await request('/assessment/prepare',{category:'puzzles'});
    assert.equal(result.status,200);
    assert.equal(result.data.count,6);
  }finally{
    if(before===undefined)delete process.env.MISTRAL_MODEL;
    else process.env.MISTRAL_MODEL=before;
  }
});
it('reviews a custom Make It Fail question through the configured tutor provider',async()=>{
  const reply=await request('/solve',{mode:'check-flaw',question:'Check my rectangle argument. For sides 2 and 3 I added the side lengths to find the area.'});
  assert.equal(reply.status,200);
  assert.match(reply.data.answer,/area 6/);
});
it('prepares a verified challenge with Gemini Interactions as the only configured provider',async()=>{
  const old=process.env.MISTRAL_API_KEY;
  delete process.env.MISTRAL_API_KEY;
  process.env.GEMINI_API_KEY='mock-gemini-only';
  const client=new GoogleGenAI({apiKey:'dummy'});
  const calls=mock.method(Object.getPrototypeOf(client.interactions),'create',async ({input}:{input:string})=>{
    const blueprint=input.match(/Blueprint: (\[[^\n]+\])/);
    const data=blueprint
      ? JSON.parse(blueprint[1]).map((slot:{kind:string;skill:string})=>({question:'Gemini fixture problem concerning '+slot.skill,kind:slot.kind,options:slot.kind==='NAT'?[]:['oak','birch','maple','elm'],answer:slot.kind==='NAT'?'12':slot.kind==='MCQ'?'oak':'oak | birch',step_by_step:'This fixture supplies a worked explanation.'}))
      : JSON.parse(input.split('Problems: ')[1]).map((q:{kind:string})=>({valid:true,answer:q.kind==='NAT'?'12':q.kind==='MCQ'?'oak':'oak | birch',solution:'This fixture supplies a reviewed explanation.'}));
    return {output_text:JSON.stringify(data)};
  });
  try{
    const ready=await request('/assessment/prepare',{category:'quantitative'});
    assert.equal(ready.status,200);
    assert.equal(ready.data.count,6);
    assert.equal(calls.mock.callCount(),2);
  }finally{
    calls.mock.restore();
    if(old===undefined)delete process.env.MISTRAL_API_KEY;
    else process.env.MISTRAL_API_KEY=old;
    delete process.env.GEMINI_API_KEY;
  }
});
it('switches providers on quota errors and reports when all are limited without starting an exam',async()=>{
  process.env.OPENROUTER_API_KEY='mock-fallback';
  try{
    limitMistral=true;
    const switched=await request('/assessment/prepare',{category:'quantitative'});
    assert.equal(switched.status,200);
    assert.ok(openRouterCalls>=2);
    const answer=await request('/solve',{question:'What unit should I use in the final answer?',history:[{role:'user',text:'Find speed for 180 km in 3 hours.'},{role:'assistant',text:'180 divided by 3 is 60.'}]});
    assert.equal(answer.status,200);
    assert.match(answer.data.failover_notice,/reached its limit/i);
    limitOpenRouter=true;
    const limited=await request('/assessment/prepare',{category:'mixed'});
    assert.equal(limited.status,503);
    assert.match(limited.data.error,/quota or rate limit/);
    const chat=await request('/solve',{question:'Calculate 2 + 2'});
    assert.equal(chat.status,200);
    assert.equal(chat.data.offline,true);
    assert.match(chat.data.answer,/Offline study guidance/);
    const history=(await request('/assessment/history')).data.attempts;
    assert.ok(history.every((a:{status:string})=>a.status==='submitted'));
  }finally{
    limitMistral=false;
    limitOpenRouter=false;
    delete process.env.OPENROUTER_API_KEY;
  }
});

it('protects deployed AI endpoints and limits repeated requests per signed-in account',async()=>{
  process.env.PUBLIC_AI_GUARD='1';
  try{
    const guest=await request('/solve',{question:'Calculate 2 + 2'},'');
    assert.equal(guest.status,401);
    assert.equal((await request('/assessment/prepare',{category:'mixed'},'')).status,401);
    for(let i=0;i<6;i++){
      assert.equal((await request('/solve',{question:''})).status,400);
    }
    const over=await request('/assessment/prepare',{category:'mixed'});
    assert.equal(over.status,429);
    assert.match(over.data.error,/request limit/);
    assert.equal((await request('/solve',{question:''},other)).status,400);
    assert.equal((await request('/health',undefined,'')).status,200);
  }finally{
    delete process.env.PUBLIC_AI_GUARD;
  }
});

it('starts and scores a complete ready challenge without exposing its answer key',async()=>{
  assert.equal((await request('/assessment/prepare-ready',{category:'gate',track:'Spatial',duration:30},'')).status,401);
  const listed=await request('/assessment/ready-topics?category=gate&track=Spatial');
  assert.equal(listed.status,200);
  assert.ok(listed.data.topics.some((item:{topic:string})=>item.topic==='Mensuration'));
  const draft=await request('/assessment/prepare-ready',{category:'gate',track:'Spatial',duration:30,negative:true,topic:'Mensuration',count:50});
  assert.equal(draft.status,200);
  assert.equal(draft.data.count,50);
  assert.equal(draft.data.mode,'ready');
  const started=await request('/assessment/start',{category:'gate',track:'Spatial',duration:30,negative:true,draft:draft.data.token});
  assert.equal(started.status,200);
  assert.equal(started.data.questions.length,50);
  assert.ok(started.data.questions.some((q:{topic:string})=>q.topic==='Mensuration'));
  assert.ok(started.data.questions.every((q:{answer?:string;step_by_step?:string})=>!q.answer&&!q.step_by_step));
  const saved=db.prepare('SELECT questions FROM assessments WHERE id=?').get(started.data.id) as {questions:string};
  const answer=JSON.parse(saved.questions)[0].answer;
  const result=await request(`/assessment/${started.data.id}/submit`,{answers:{[started.data.questions[0].id]:answer}});
  assert.equal(result.status,200);
  assert.equal(result.data.score,1);
  assert.ok(result.data.review[0].step_by_step);
});
