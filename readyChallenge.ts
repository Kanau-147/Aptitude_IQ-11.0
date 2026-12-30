import { randomInt, randomUUID } from 'node:crypto';

export type ReadyBankQuestion = {
  id:string;subject:string;topic:string;difficulty:string;question_type:string;
  question:string;answer:string;options?:string[];step_by_step?:string;
  approval_status?:string;
};

function eligible(q:ReadyBankQuestion):boolean{
  if(q.approval_status!=='approved'||!q.id||!q.question.trim()||!q.step_by_step?.trim())return false;
  if(q.question_type==='mcq')return q.options?.length===4&&new Set(q.options).size===4&&q.options.includes(q.answer) || false;
  if(q.question_type==='numeric')return /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(q.answer)&&Number.isFinite(Number(q.answer));
  return q.question_type==='short_text'&&Boolean(q.answer.trim());
}

function matches(q:ReadyBankQuestion,category:string,track:string):boolean{
  const spatial=/cubes|geometry|mensuration|coordinate|trigonometry|vectors|vector calculus|matrices/i.test(q.topic);
  if(category==='quantitative')return q.subject==='Quantitative Aptitude';
  if(category==='reasoning')return q.subject==='Logical Reasoning';
  if(category==='puzzles')return q.subject==='Logical Reasoning'||/probability|combinations|discrete|number system/i.test(q.topic);
  if(category==='verbal')return q.subject==='Verbal Aptitude';
  if(category==='mixed')return ['Quantitative Aptitude','Logical Reasoning','Verbal Aptitude'].includes(q.subject);
  if(category==='gate'){
    if(q.question_type==='short_text')return false;
    if(track==='Verbal')return q.subject==='Verbal Aptitude'&&q.question_type!=='short_text';
    if(track==='Quantitative & DI')return q.subject==='Quantitative Aptitude';
    if(track==='Analytical')return q.subject==='Logical Reasoning'||/discrete|sets|linear word/i.test(q.topic);
    if(track==='Spatial')return spatial;
    if(track==='Engineering Mathematics')return q.subject==='Mathematics';
    return ['Mathematics','Quantitative Aptitude','Logical Reasoning','Verbal Aptitude'].includes(q.subject);
  }
  return false;
}

export function readyTopics(bank:readonly ReadyBankQuestion[],category:string,track:string){
  const counts=new Map<string,number>();
  for(const q of bank.filter(q=>eligible(q)&&matches(q,category,track)))counts.set(q.topic,(counts.get(q.topic)||0)+1);
  return [...counts].map(([topic,count])=>({topic,count})).sort((a,b)=>a.topic.localeCompare(b.topic));
}

export function selectReadyChallenge(bank:readonly ReadyBankQuestion[],category:string,track:string,penalty:boolean,count:number,previous:readonly string[]=[],focusTopic=''){
  const old=new Set(previous.map(q=>q.trim().toLowerCase()));
  const pool=bank.filter(q=>eligible(q)&&matches(q,category,track));
  if(pool.length<count)throw new Error(`Only ${pool.length} checked questions are available for this selection. Choose a shorter assessment.`);
  if(focusTopic&&!pool.some(q=>q.topic===focusTopic))throw new Error('Choose an available topic for this challenge.');
  const groups=new Map<string,ReadyBankQuestion[]>();
  for(const q of pool){
    const group=category==='mixed'||category==='gate'&&track==='Mixed'?`${q.subject}:${q.topic}`:q.topic;
    const list=groups.get(group)||[];list.push(q);groups.set(group,list);
  }
  const buckets=[...groups.values()];
  for(let i=buckets.length-1;i>0;i--){const j=randomInt(i+1);[buckets[i],buckets[j]]=[buckets[j],buckets[i]];}
  for(const bucket of buckets){
    for(let i=bucket.length-1;i>0;i--){const j=randomInt(i+1);[bucket[i],bucket[j]]=[bucket[j],bucket[i]];}
    bucket.sort((a,b)=>Number(old.has(a.question.toLowerCase()))-Number(old.has(b.question.toLowerCase())));
  }
  const selected:ReadyBankQuestion[]=[];
  const selectedStems=new Set<string>();
  if(focusTopic){
    const focused=pool.filter(q=>q.topic===focusTopic);
    for(let i=focused.length-1;i>0;i--){const j=randomInt(i+1);[focused[i],focused[j]]=[focused[j],focused[i]];}
    focused
      .sort((a,b)=>Number(old.has(a.question.toLowerCase()))-Number(old.has(b.question.toLowerCase())));
    for(const q of focused){if(selectedStems.has(q.question))continue;selected.push(q);selectedStems.add(q.question);if(selected.length===count)break;}
    for(const bucket of buckets){
      for(let i=bucket.length-1;i>=0;i--)if(selected.includes(bucket[i]))bucket.splice(i,1);
    }
  }
  while(selected.length<count){
    const before=selected.length;
    for(const bucket of buckets){
      const next=bucket.shift();
      if(next&&!selectedStems.has(next.question)){selected.push(next);selectedStems.add(next.question);}
      if(selected.length===count)break;
    }
    if(selected.length===before&&buckets.every(bucket=>bucket.length===0))throw new Error('Not enough distinct questions are available for this selection. Choose a shorter assessment.');
  }
  return selected.map(q=>({
    id:randomUUID(),question:q.question,answer:q.answer,options:q.question_type==='mcq'?q.options:[],
    kind:q.question_type==='mcq'?'MCQ':q.question_type==='numeric'?'NAT':'TEXT',
    step_by_step:q.step_by_step!,topic:q.topic,difficulty:q.difficulty,
    subject:category==='gate'?'GATE':category==='puzzles'?'Puzzles':q.subject,
    penalty:category==='gate'&&q.question_type==='mcq'&&penalty?1/3:0,
  }));
}
