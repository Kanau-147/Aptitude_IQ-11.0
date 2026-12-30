import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measureFace, visualIssue } from '../src/proctorSignals.ts';

function landmarks() {
  const points = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5 }));
  Object.assign(points[33], { x: 0.30, y: 0.40 });
  Object.assign(points[133], { x: 0.42, y: 0.40 });
  Object.assign(points[263], { x: 0.70, y: 0.40 });
  Object.assign(points[362], { x: 0.58, y: 0.40 });
  Object.assign(points[159], { x: 0.36, y: 0.385 });
  Object.assign(points[145], { x: 0.36, y: 0.415 });
  Object.assign(points[386], { x: 0.64, y: 0.385 });
  Object.assign(points[374], { x: 0.64, y: 0.415 });
  Object.assign(points[468], { x: 0.36, y: 0.40 });
  Object.assign(points[473], { x: 0.64, y: 0.40 });
  return points;
}

const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const measure = (points = landmarks(), transform = matrix) => {
  const signal = measureFace(points, transform, 640, 480);
  assert.ok(signal);
  return signal;
};

test('straight-ahead gaze does not warn and sustained eye movement has a signal', () => {
  const base = measure();
  assert.equal(visualIssue(base, base), '');
  const moved = landmarks();
  moved[468].x += 0.035;
  moved[473].x += 0.035;
  assert.equal(visualIssue(measure(moved), base), 'gaze-away');
});

test('head turn and sideways head tilt have separate warning signals', () => {
  const base = measure();
  const turned = [...matrix]; turned[8] = 0.5;
  assert.equal(visualIssue(measure(landmarks(), turned), base), 'look-away');
  const tilted = landmarks(); tilted[263].y += 0.18;
  assert.equal(visualIssue(measure(tilted), base), 'head-tilt');
});

test('missing iris landmarks never create a gaze warning', () => {
  const base = measure();
  const points = landmarks().slice(0, 468);
  const signal = measure(points);
  assert.equal(signal.gazeX, undefined);
  assert.equal(visualIssue(signal, base), '');
});
