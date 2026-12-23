import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
process.env.NODE_ENV='test';
process.env.DATA_DIR=fs.mkdtempSync(path.join(os.tmpdir(),'aiq-paper-'));
const {retrieveKBContext,KB_NOTES,db}=await import('./server.ts');
const queries=[
 ['Percent change','How do I calculate the percentage increase from the original price?','percentages.md'],
 ['Profit and loss','How do I find profit percent from cost price and selling price?','profit_and_loss.md'],
 ['Ratio','How do I divide a total in the ratio of two given values?','ratio_and_proportion.md'],
 ['Time and work','How do I calculate the combined work rate of two workers finishing the same job?','time_and_work.md'],
 ['Average speed','What is the average speed when the travel distance is equal in both directions?','time_speed_and_distance.md'],
 ['Compound interest','What is the formula for compound interest with annual compounding?','simple_and_compound_interest.md'],
 ['Eigenvectors','How do I compute eigenvalues and eigenvectors of a square matrix?','engineering_linear_algebra_eigenvalues.md'],
 ['Differential equations','How do I solve a first-order ordinary differential equation?','engineering_differential_equations.md'],
 ['Syllogisms','How do I check the conclusion in a syllogism using Venn diagrams?','syllogisms_seating_and_puzzles.md'],
 ['Mixtures','How can I find the mix proportions using the alligation rule?','mixtures_and_alligations.md'],
 ['Probability','How do I calculate the probability of drawing two red balls without replacement?','permutations_probability_clocks.md'],
 ['Verbal ability','How do I find synonyms and antonyms from a vocabulary question?','verbal_ability.md'],
];
const rows=queries.map(([name,query,expected])=>{
 const hits=retrieveKBContext(query,8);
 const rank=hits.findIndex(v=>v.source.endsWith('/'+expected))+1;
 return {name,query,expected,rank,first:hits[0]?.source||''};
});
console.log(JSON.stringify({guides:KB_NOTES.length,sameFileAt1:rows.filter(r=>r.rank===1).length,sameFileAt8:rows.filter(r=>r.rank>0).length,rows},null,2));
db.close();
fs.rmSync(process.env.DATA_DIR,{recursive:true,force:true});
