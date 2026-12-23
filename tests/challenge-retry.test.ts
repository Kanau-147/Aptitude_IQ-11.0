import {test} from 'node:test';
import assert from 'node:assert/strict';
import {generateChallenge,type Model} from '../gate.ts';

for(const [category,track] of [
  ['quantitative',''],['reasoning',''],['puzzles',''],['verbal',''],['mixed',''],
  ['gate','Mixed'],['gate','Engineering Mathematics'],
]){
test(`${category} ${track} retains verified questions across repeated rejection`, async()=>{
  const sizes:number[]=[];
  const reviewSizes:number[]=[];
  let authors=0,reviews=0;
  const model:Model=async(stage,prompt)=>{
    if(stage==='author'){
      const slots=JSON.parse(prompt.split('Blueprint: ')[1].split('\n')[0]) as {kind:string;skill:string;retry?:{reason:string;stem:string}}[];
      if(authors>0){
        assert.match(slots[0].retry?.reason??'',/independent reviewer/);
        assert.match(slots[0].retry?.stem??'',/Practice problem/);
      }
      sizes.push(slots.length);
      authors++;
      return JSON.stringify({questions:slots.map((slot,i)=>({
        kind:slot.kind,
        question:'Practice problem with a unique context about '+slot.skill+' and '+String.fromCharCode(65+i)+' version '+String.fromCharCode(65+authors),
        options:slot.kind==='NAT'?[]:['oak','elm','ash','pine'],
        answer:slot.kind==='NAT'?12:slot.kind==='MCQ'?'oak':'oak | elm',
        step_by_step:'This fixture supplies a worked solution.',
      }))});
    }
    reviews++;
    const submitted=JSON.parse(prompt.split('Problems: ')[1]) as {kind:string}[];
    reviewSizes.push(submitted.length);
    return JSON.stringify({reviews:submitted.map((item,index)=>({
      valid:reviews>=5||index!==0,
      answer:item.kind==='NAT'?12:item.kind==='MCQ'?'oak':'elm | oak',
      solution:'This fixture supplies an independent worked solution.',
    }))});
  };
  const result=await generateChallenge(model,category,track,false,[]);
  assert.deepEqual(sizes,[6,1,1,1,1]);
  assert.deepEqual(reviewSizes,sizes);
  assert.equal(result.length,6);
  assert.equal(result.filter(q=>q.question.endsWith('version B')).length,5);
  assert.ok(result[0].question.endsWith('version F'));
});
}
