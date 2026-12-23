import type { Express, Request } from 'express';

const aiRoutes=[
  '/api/solve',
  '/api/assessment/prepare', '/api/assessment/prepare-gate',
  '/api/assessment/prepare-drill', '/api/assessment/:id/feedback',
  '/api/live-mocks/create',
];
const windowMs=60_000;
const accountLimit=6;
const serviceLimit=30;

export function registerHostedAiGuard(app:Express,account:(req:Request)=>{id:number}|null){
  let ends=0;
  let total=0;
  const byAccount=new Map<number,number>();
  app.post(aiRoutes,(req,res,next)=>{
    if(process.env.NODE_ENV!=='production'&&process.env.PUBLIC_AI_GUARD!=='1'){next();return;}
    const user=account(req);
    if(!user){
      res.status(401).json({ok:false,error:'Sign in to use AptitudeIQ AI.'});
      return;
    }
    const now=Date.now();
    if(now>=ends){
      total=0;
      byAccount.clear();
      ends=now+windowMs;
    }
    const used=byAccount.get(user.id)||0;
    if(used>=accountLimit||total>=serviceLimit){
      res.set('Retry-After',String(Math.ceil((ends-now)/1000)));
      res.status(429).json({ok:false,error:used>=accountLimit?'You have reached the AI request limit. Try again in about a minute.':'AptitudeIQ is handling a lot of AI requests. Try again in about a minute.'});
      return;
    }
    byAccount.set(user.id,used+1);
    total++;
    next();
  });
}
