import type { Express, Request } from 'express';
import type Database from 'libsql';
import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

type User={id:number};
type Phase={prompt:string; options?:string[]; answer:string|number; explanation:string};
type Case={title:string; scenario:string; steps:Phase[]; rematch:Phase};
type Stored={id:string;owner:number;key:string;round:string|null;step:number;tries:number;due:number;rematched:number};
const day=86400000;

export const cases:Record<string,Case>={
  speed:{
    title:'The average-speed shortcut',
    scenario:'A cyclist rides to a park at 24 km/h and returns along the same route at 48 km/h. A student says the round-trip average speed is 36 km/h.',
    steps:[
      {prompt:'Which step needs to be challenged?',options:['The total distance includes both journeys.','Add the two speeds and divide by two.','Average speed is total distance divided by total time.'],answer:'Add the two speeds and divide by two.',explanation:'Equal distances can take unequal times. The two speeds need different time weights.'},
      {prompt:'Test the shortcut. If each leg is 48 km, what is the true average speed in km/h?',answer:32,explanation:'The legs take 2 hours and 1 hour. Divide 96 km by 3 hours to get 32 km/h.'},
      {prompt:'What change would make 36 km/h correct?',options:['Make the two legs equal in time.','Make the two legs equal in distance.','Double both distances.'],answer:'Make the two legs equal in time.',explanation:'With the same time at each speed, each contributes half of the travel time.'},
    ],
    rematch:{prompt:'A boat covers half its travel time at 12 km/h. Its average speed for the whole trip is 18 km/h. What speed did it use in the other half, in km/h?',answer:24,explanation:'The times are equal. Solve (12 + v) ÷ 2 = 18 to get v = 24.'},
  },
  percent:{
    title:'The discount that supposedly cancels',
    scenario:'A vendor raises a price by 25% and later offers a 25% discount. A sign says the customer pays the original price.',
    steps:[
      {prompt:'Which assumption breaks the argument?',options:['The increase and the discount use the same base.','The price changes twice.','A percentage rates a change relative to a base.'],answer:'The increase and the discount use the same base.',explanation:'The discount is calculated on the increased price.'},
      {prompt:'Start from ₹400. What is the final price in rupees?',answer:375,explanation:'The increase takes the price to ₹500. A 25% discount removes ₹125, leaving ₹375.'},
      {prompt:'After the 25% increase, which discount really restores the original price?',options:['25%','20%','15%'],answer:'20%',explanation:'The increase added ₹100. As a share of ₹500, that is 20%.'},
    ],
    rematch:{prompt:'After a 25% discount, a club fee is ₹600. In rupees, how much must the fee increase to return to its original price?',answer:200,explanation:'₹600 equals 75% of ₹800. The amount to restore is ₹200.'},
  },
  ratio:{
    title:'The average batch ratio',
    scenario:'Batch A has 2 litres of syrup and 3 litres of water. Batch B has 4 litres of syrup and 1 litre of water. A student says mixing them gives a syrup fraction of 60% because you can always average two concentrations.',
    steps:[
      {prompt:'Which claim is too broad?',options:['A fraction compares syrup volume to total volume.','The arithmetic mean always gives the combined concentration.','The two given batches have equal total volumes.'],answer:'The arithmetic mean always gives the combined concentration.',explanation:'60% happens to be right for these two equal-sized batches. For different batch sizes the mean must be weighted.'},
      {prompt:'Keep Batch A and add two full copies of Batch B. What is the syrup fraction as a percentage? Round to two decimals.',answer:66.67,explanation:'There are 10 litres of syrup in 15 litres of liquid. The result is 66.67%.'},
      {prompt:'For which condition is the simple average guaranteed to work for any concentrations?',options:['Both batches contain the same total volume.','Both batches are larger than one litre.','The darker syrup is added first.'],answer:'Both batches contain the same total volume.',explanation:'Equal total volumes contribute equally to the combined concentration.'},
    ],
    rematch:{prompt:'Mix 3 litres at 20% concentration with 1 litre at an unknown concentration. The mixture is 30%. Give the unknown concentration as a percentage.',answer:60,explanation:'The mixture needs 1.2 litres of solute. The first batch gives 0.6, so the 1-litre batch must also give 0.6.'},
  },
  probability:{
    title:'Drawing the same odds twice',
    scenario:'A bag has 3 red and 2 blue tokens. A player draws twice without replacement and claims that the chance of two reds is (3/5) × (3/5).',
    steps:[
      {prompt:'Which part of the reasoning fails?',options:['The first draw has a 3/5 chance of red.','The second draw still has a 3/5 chance after a red is removed.','The probability of both reds uses multiplication.'],answer:'The second draw still has a 3/5 chance after a red is removed.',explanation:'After one red, two reds remain among four tokens.'},
      {prompt:'Give the correct probability as a percentage.',answer:30,explanation:'(3/5) × (2/4) = 3/10, or 30%.'},
      {prompt:'What rule would make the original multiplication valid?',options:['Return and mix the first token before drawing again.','Remove one extra red after the first draw.','Draw from the same bag without replacement.'],answer:'Return and mix the first token before drawing again.',explanation:'Replacement restores the starting composition before the second draw.'},
    ],
    rematch:{prompt:'An envelope holds 4 winning and 6 losing tickets. Two are drawn without replacement. What is the probability, as a percentage, of getting no winning ticket? Round to two decimals.',answer:33.33,explanation:'Both tickets must lose. (6/10) × (5/9) = 1/3, or 33.33%.'},
  },
};

const ids=Object.keys(cases);
const validKey=(key:unknown):key is string=>typeof key==='string'&&Object.hasOwn(cases,key);
const publicPhase=({prompt,options}:Phase)=>({prompt,options});
function correct(phase:Phase,input:unknown){
  if(typeof input!=='string'||input.length>220)return false;
  if(typeof phase.answer==='string')return input===phase.answer;
  return /^[-+]?(?:\d+\.?\d*|\.\d+)$/.test(input.trim())&&Math.abs(Number(input)-phase.answer)<0.000001;
}

export function registerFailureLab(app:Express,db:Database.Database | DatabaseSync,account:(req:Request)=>User|null){
  db.exec(`
    CREATE TABLE IF NOT EXISTS failure_runs(id TEXT PRIMARY KEY,owner INTEGER,key TEXT,round TEXT NOT NULL DEFAULT '',
      step INTEGER NOT NULL DEFAULT 0,tries INTEGER NOT NULL DEFAULT 0,due INTEGER NOT NULL DEFAULT 0,rematched INTEGER NOT NULL DEFAULT 0,
      UNIQUE(owner,key,round));
  `);
  app.use('/api/failure-lab',(req,res,next)=>{
    const user=account(req);
    if(!user){res.status(401).json({ok:false,error:'Sign in to start a case.'});return;}
    res.locals.failureUser=user;next();
  });
  function view(run:Stored){
    const item=cases[run.key];
    return {id:run.id,key:run.key,title:item.title,scenario:item.scenario,step:run.step,total:item.steps.length,
      phase:run.step<item.steps.length?publicPhase(item.steps[run.step]):undefined,
      due:run.due,rematched:!!run.rematched,
      rematch:run.due&&run.due<=Date.now()&&!run.rematched?publicPhase(item.rematch):undefined};
  }
  app.get('/api/failure-lab',(_req,res)=>{
    const user=res.locals.failureUser as User;
    const runs=db.prepare("SELECT * FROM failure_runs WHERE owner=? AND round=''").all(user.id) as Stored[];
    res.json({ok:true,cases:ids.map(key=>({key,title:cases[key].title})),daily:ids[Math.floor(Date.now()/day)%ids.length],runs:runs.map(view)});
  });
  app.post('/api/failure-lab/open',(req,res)=>{
    const user=res.locals.failureUser as User;
    const key=req.body?.key;
    if(!validKey(key)){res.status(400).json({ok:false,error:'Choose a case.'});return;}
    db.prepare("INSERT OR IGNORE INTO failure_runs(id,owner,key,round) VALUES(?,?,?,'')").run(randomUUID(),user.id,key);
    const run=db.prepare("SELECT * FROM failure_runs WHERE owner=? AND key=? AND round=''").get(user.id,key) as Stored;
    res.json({ok:true,run:view(run)});
  });  app.post('/api/failure-lab/check',(req,res)=>{
    const user=res.locals.failureUser as User;
    const {id,step,answer}=req.body||{};
    const run=typeof id==='string'?db.prepare('SELECT * FROM failure_runs WHERE id=? AND owner=?').get(id,user.id) as Stored|undefined:undefined;
    if(!run){res.status(404).json({ok:false,error:'Case unavailable.'});return;}
    const item=cases[run.key];
    const rematch=step==='rematch'&&run.step===item.steps.length&&run.due>0&&run.due<=Date.now()&&!run.rematched;
    const phase=rematch?item.rematch:typeof step==='number'&&step===run.step?item.steps[run.step]:undefined;
    if(!phase){res.status(409).json({ok:false,error:'Refresh the case to continue.'});return;}
    const passes=correct(phase,answer);
    run.tries++;
    if(passes&&rematch)run.rematched=1;
    else if(passes){
      run.step++;
      if(run.step===item.steps.length)run.due=Date.now()+day;
    }
    db.prepare('UPDATE failure_runs SET step=?,tries=?,due=?,rematched=? WHERE id=?').run(run.step,run.tries,run.due,run.rematched,run.id);
    res.json({ok:true,correct:passes,explanation:passes?phase.explanation:undefined,run:view(run)});
  });
}
