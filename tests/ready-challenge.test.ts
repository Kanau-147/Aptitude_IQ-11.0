import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readyTopics, selectReadyChallenge, type ReadyBankQuestion } from '../readyChallenge.ts';

const bank=[
  ...JSON.parse(fs.readFileSync(new URL('../rag_aptitude_solver/data/practice_bank.json',import.meta.url),'utf8')),
  ...JSON.parse(fs.readFileSync(new URL('../rag_aptitude_solver/data/ready_challenge_extra.json',import.meta.url),'utf8')),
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

test('a selected topic is included before related topics fill the set',()=>{
  const topics=readyTopics(bank,'quantitative','');
  assert.ok(topics.length>15);
  const focus='Ages';
  const questions=selectReadyChallenge(bank,'quantitative','',false,15,[],focus);
  assert.equal(questions.length,15);
  assert.equal(questions.filter(q=>q.topic===focus).length,topics.find(item=>item.topic===focus)?.count);
});
