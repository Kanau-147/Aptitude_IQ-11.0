import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { offlineTutorAnswer } from '../offlineTutor.ts';

describe('offline tutor fallback', () => {
  it('returns a checked worked answer only for an exact approved question', () => {
    const bank = [{ question: 'What is 25% of 320?', answer: '80', step_by_step: '25 / 100 × 320 = 80.', approval_status: 'approved' }];
    const result = offlineTutorAnswer('What is 25% of 320?', bank, []);
    assert.match(result.answer, /Offline worked answer/);
    assert.match(result.answer, /Answer: 80/);
  });

  it('does not claim a different question has the same answer', () => {
    const bank = [{ question: 'What is 25% of 320?', answer: '80', approval_status: 'approved' }];
    const result = offlineTutorAnswer('What is 25% of 300?', bank, []);
    assert.doesNotMatch(result.answer, /Answer: 80/);
    assert.match(result.answer, /cannot give a verified answer/);
  });

  it('uses relevant notes for new questions without presenting them as exact solutions', () => {
    const notes = [{ source: 'aptitude/percentages.md', title: 'Percentages', subject: 'Aptitude', text: 'Percentage = part / whole × 100.', score: 0.4 }];
    const result = offlineTutorAnswer('Find a percentage', [], notes);
    assert.match(result.answer, /Offline study guidance/);
    assert.match(result.answer, /cannot verify a new answer/);
    assert.equal(result.citations.length, 1);
  });
});
