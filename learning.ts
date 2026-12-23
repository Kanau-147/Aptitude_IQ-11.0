import type {Express,Request} from 'express';
import type Database from 'libsql';
import type { DatabaseSync } from 'node:sqlite';
import {families} from './src/variants.ts';

export type Trace={at:number; index:number; action:string; value?:string};
type Result={trace?:Trace[];id:string; created:number; category:string; duration:number; events:{type:string}[];
  review?:{answer:string;id:string;topic:string;difficulty:string;is_correct:boolean;user_answer:string}[]};
export function registerLearning(app:Express,db:Database.Database | DatabaseSync,account:(req:Request)=>{id:number}|null,
  results:(id:number,since:number)=>Result[]){
  db.exec(`CREATE TABLE IF NOT EXISTS reflections(owner INTEGER,exam TEXT,q TEXT,label TEXT,PRIMARY KEY(owner,exam,q));
    CREATE TABLE IF NOT EXISTS daily_practice(owner INTEGER,day TEXT,topic TEXT,correct INTEGER,PRIMARY KEY(owner,day,topic));
    CREATE TABLE IF NOT EXISTS exam_trace(exam TEXT PRIMARY KEY,trace TEXT);`);
  function profile(owner:number,since=0){
    const exams=results(owner,since);
    const topics=new Map<string,{weight:number;earned:number;recent:number[];hits:number;last:number;delay:number[];returning:boolean}>();
    const mistakes:Record<string,number>={};
    const labels=db.prepare('SELECT * FROM reflections WHERE owner=?').all(owner) as {exam:string;q:string;label:string}[];
    const lookup=new Map(labels.map(l=>[l.exam+'_'+l.q,l.label]));
    const signals={revised:0,slow:0,unvisited:0};
    const history=exams.map(e=>{
      const review=e.review!;
      if(!since&&e.trace?.some(t=>t.action==='Opened')){
        const elapsed=new Map<number,number>();
        const onceRight=new Set<number>();
        let start=0,index=-1;
        for(const t of e.trace){
          if(t.action==='Opened'||t.action==='Submitted'){
            if(index>=0)elapsed.set(index,(elapsed.get(index)||0)+t.at-start);
            start=t.at;index=t.index;
          }else if(t.value&&t.value===review[t.index]?.answer)onceRight.add(t.index);
        }
        review.forEach((q,i)=>{
          if(q.is_correct)return;
          if(onceRight.has(i))signals.revised++;
          if(!elapsed.has(i)&&!q.user_answer)signals.unvisited++;
          if((elapsed.get(i)||0)>60000*e.duration/review.length)signals.slow++;
        });
      }
      for(const q of review){
        const t=topics.get(q.topic) || {weight:0,earned:0,recent:[],hits:0,last:0,delay:[],returning:false};
        const w=q.difficulty==='Hard'?1.15:q.difficulty==='Easy'?0.85:1;
        if(t.last!==e.created)t.returning=t.last>0&&e.created-t.last>=86400000;
        if(t.returning)t.delay.push(Number(q.is_correct));
        t.last=e.created;
        t.weight+=w;
        t.earned+=Number(q.is_correct)*w;
        t.hits+=Number(q.is_correct);
        t.recent.push(Number(q.is_correct));
        topics.set(q.topic,t);
        if(!q.is_correct){
          const label=lookup.get(e.id+'_'+q.id) || (q.user_answer?'Unclassified':'Skipped');
          mistakes[label]=(mistakes[label]||0)+1;
        }
      }
      return {id:e.id,created:e.created,category:e.category,minutes:e.duration,topics:[...new Set(review.map(q=>q.topic))],
        score:review.filter(q=>q.is_correct).length,total:review.length,incidents:e.events.map(v=>v.type)};
    });
    const skills=Array.from(topics,([topic,t])=>{
      const recent=t.recent.slice(-5);
      const mastery=Math.round(65*t.earned/t.weight+35*recent.reduce((x,y)=>x+y,0)/recent.length);
      const mean=(arr:number[])=>arr.reduce((a,b)=>a+b,0)/arr.length;
      const trend=t.recent.length>=10?Math.round(100*(mean(recent)-mean(t.recent.slice(-10,-5)))):null;
      const repeat=t.delay.length?Math.round(100*mean(t.delay)):null;
      return {topic,mastery,trend,repeat,count:t.recent.length,hits:t.hits,last:t.last};
    }).sort((a,b)=>a.mastery-b.mastery);
    return {skills,history,signals,mistakes:since?{}:mistakes};
  }
  app.use('/api/learning',(req,res,next)=>{
    const user=account(req);
    if(!user){res.status(401).json({ok:false,error:'Sign in first.'});return;}
    res.locals.uid=user.id;
    next();
  });
  app.get('/api/learning',(_req,res)=>{
    const uid=res.locals.uid as number;
    res.json({ok:true,...profile(uid),students:[]});
  });
  function dailyTopics(uid:number){
    const skills=profile(uid).skills as {topic:string;mastery:number;last:number}[];
    const patterns=[/speed|distance|train|boat/i,/percent|discount|profit|quantitative/i,/algebra|equation/i,/calculus|derivat|engineering math/i,/combination|permutation/i,/cube|spatial/i,/ratio|proportion|mix/i,/work|pump|pipes/i,/interest|principal/i,/probab|dice|conditional/i];
    const supported=skills.flatMap(skill=>{
      const index=patterns.findIndex(pattern=>pattern.test(skill.topic));
      return index<0?[]:[{...skill,topic:families[index]}];
    });
    const ranked=[...supported].sort((a,b)=>{
      const priority=(skill:typeof a)=>(100-skill.mastery)+Math.min(30,Math.floor((Date.now()-skill.last)/86400000)*5);
      return priority(b)-priority(a);
    });
    const topics=[...new Set(ranked.map(skill=>skill.topic))].slice(0,2);
    const strongest=[...supported].sort((a,b)=>b.mastery-a.mastery).find(skill=>!topics.includes(skill.topic));
    if(strongest)topics.push(strongest.topic);
    for(const topic of ['Speed and time','Percentage change','Ratios and sharing']){
      if(topics.length===3)break;
      if(!topics.includes(topic))topics.push(topic);
    }
    return topics;
  }
  app.get('/api/learning/daily',(_req,res)=>{
    const uid=res.locals.uid as number;
    const day=new Date().toISOString().slice(0,10);
    const completed=db.prepare('SELECT topic,correct FROM daily_practice WHERE owner=? AND day=?').all(uid,day) as {topic:string;correct:number}[];
    const done=new Map(completed.map(item=>[item.topic,Boolean(item.correct)]));
    res.json({ok:true,day,topics:dailyTopics(uid).map(topic=>({topic,completed:done.has(topic),correct:done.get(topic)}))});
  });
  app.post('/api/learning/daily', (req,res)=>{
    const uid=res.locals.uid as number;
    const {topic,correct}=req.body||{};
    if(typeof topic!=='string'||topic.length>150||typeof correct!=='boolean'){
      res.status(400).json({ok:false,error:'Invalid practice result.'});return;
    }
    const day=new Date().toISOString().slice(0,10);
    if(!dailyTopics(uid).includes(topic)){res.status(400).json({ok:false,error:'Choose a topic from your plan.'});return;}
    db.prepare('INSERT OR IGNORE INTO daily_practice(owner,day,topic,correct) VALUES(?,?,?,?)').run(uid,day,topic,Number(correct));
    res.json({ok:true});
  });
  app.post('/api/learning/reflect',(req,res)=>{
    const uid=res.locals.uid as number;
    const {exam,q,label}=req.body||{};
    if(typeof exam!=='string'||typeof q!=='string'||!['Concept','Calculation','Formula','Timing','Interpretation',''].includes(label)){
      res.status(400).json({ok:false,error:'Choose a valid reflection.'});return;
    }
    if(!db.prepare("SELECT 1 FROM assessments WHERE id=? AND owner=? AND status='submitted'").get(exam,uid)){
      res.status(400).json({ok:false,error:'Assessment unavailable.'});return;
    }
    db.prepare('INSERT OR REPLACE INTO reflections VALUES(?,?,?,?)').run(uid,exam,q,label);
    res.json({ok:true});
  });
}
