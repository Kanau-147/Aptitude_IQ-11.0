import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readyTopics, selectReadyChallenge, type ReadyBankQuestion } from '../readyChallenge.ts';

const bank=[
  ...JSON.parse(fs.readFileSync(new URL('../rag_aptitude_solver/data/practice_bank.json',import.meta.url),'utf8')),
  ...JSON.parse(fs.readFileSync(new URL('../rag_aptitude_solver/data/ready_challenge_extra.json',import.meta.url),'utf8')),
  ...JSON.parse(fs.readFileSync(new URL('../rag_aptitude_solver/data/offline_challenge_expansion.json',import.meta.url),'utf8')),
] as ReadyBankQuestion[];

for(const [category,track] of [
  ['quantitative',''],['reasoning',''],['puzzles',''],['verbal',''],['mixed',''],
  ['gate','Mixed'],['gate','Verbal'],['gate','Quantitative & DI'],
  ['gate','Analytical'],['gate','Spatial'],['gate','Engineering Mathematics'],
]){
  test(`ready ${category} ${track} has 30 distinct solved questions`,()=>{
    const questions=selectReadyChallenge(bank,category,track,true,30);
    assert.equal(questions.length,30);
    assert.equal(new Set(questions.map(q=>q.question)).size,30);
    assert.ok(questions.every(q=>q.step_by_step.length>0));
    assert.ok(questions.every(q=>q.kind!=='MCQ'||q.options?.includes(q.answer)));
    if(category==='gate')assert.ok(questions.every(q=>q.kind==='MCQ'||q.kind==='NAT'));
  });
}

test('a selected topic fills the challenge',()=>{
  const topics=readyTopics(bank,'quantitative','');
  assert.ok(topics.length>15);
  const focus='Ages';
  const questions=selectReadyChallenge(bank,'quantitative','',false,15,[],focus);
  assert.equal(questions.length,15);
  assert.equal(questions.filter(q=>q.topic===focus).length,15);
});

test('all offline topics have at least 75 eligible solved questions',()=>{
  const counts=new Map<string,number>();
  for(const q of bank){
    if(q.approval_status==='approved'&&q.step_by_step?.trim()){
      const key=`${q.subject}:${q.topic}`;
      counts.set(key,(counts.get(key)||0)+1);
    }
  }
  assert.equal(counts.size,49);
  assert.ok([...counts.values()].every(count=>count>=75));
});

test('every topic can fill a 50-question offline challenge by itself',()=>{
  const selections:[string,string][]=[['quantitative',''],['reasoning',''],['verbal',''],['gate','Engineering Mathematics']];
  let checked=0;
  for(const [category,track] of selections){
    for(const {topic} of readyTopics(bank,category,track)){
      const questions=selectReadyChallenge(bank,category,track,false,50,[],topic);
      assert.equal(questions.length,50,topic);
      assert.ok(questions.every(q=>q.topic===topic),topic);
      assert.equal(new Set(questions.map(q=>q.question)).size,50,topic);
      checked++;
    }
  }
  assert.ok(checked>=47);
});
