// Measurements are relative to the student's straight-ahead calibration.
// A webcam provides warning signals, not evidence of intent or identity.
type Point = { x: number; y: number };

export type FaceSignal = {
  yaw: number;
  pitch: number;
  roll: number;
  gazeX?: number;
  gazeY?: number;
};

function eyeGaze(points: readonly Point[], outer: number, inner: number, upper: number, lower: number, iris: number) {
  const a = points[outer], b = points[inner], top = points[upper], bottom = points[lower], pupil = points[iris];
  if (!a || !b || !top || !bottom || !pupil) return null;
  const width = Math.abs(a.x - b.x), height = Math.abs(top.y - bottom.y);
  // Closed eyes and very small or partially obscured faces cannot give a reliable gaze estimate.
  if (width < 0.015 || height < 0.003 || height / width < 0.10) return null;
  return {
    x: (pupil.x - Math.min(a.x, b.x)) / width,
    y: (pupil.y - Math.min(top.y, bottom.y)) / height,
  };
}

export function measureFace(points: readonly Point[], matrix: ArrayLike<number> | undefined, videoWidth: number, videoHeight: number): FaceSignal | null {
  if (!matrix || matrix.length < 11 || !points[33] || !points[263]) return null;
  const yaw = Math.atan2(matrix[8], matrix[10]);
  const pitch = Math.atan2(-matrix[9], Math.hypot(matrix[8], matrix[10]));
  const roll = Math.atan2((points[263].y - points[33].y) * videoHeight, (points[263].x - points[33].x) * videoWidth);
  const left = eyeGaze(points, 33, 133, 159, 145, 468);
  const right = eyeGaze(points, 263, 362, 386, 374, 473);
  const gaze = left && right ? { x: (left.x + right.x) / 2, y: (left.y + right.y) / 2 } : null;
  if (![yaw, pitch, roll].every(Number.isFinite)) return null;
  return { yaw, pitch, roll, ...(gaze ? { gazeX: gaze.x, gazeY: gaze.y } : {}) };
}

function angularDistance(a: number, b: number) {
  return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

export function visualIssue(current: FaceSignal, baseline: FaceSignal): 'look-away' | 'head-tilt' | 'gaze-away' | '' {
  if (angularDistance(current.yaw, baseline.yaw) > 0.38 || angularDistance(current.pitch, baseline.pitch) > 0.34) return 'look-away';
  if (angularDistance(current.roll, baseline.roll) > 0.30) return 'head-tilt';
  if (current.gazeX !== undefined && baseline.gazeX !== undefined && Math.abs(current.gazeX - baseline.gazeX) > 0.16) return 'gaze-away';
  if (current.gazeY !== undefined && baseline.gazeY !== undefined && Math.abs(current.gazeY - baseline.gazeY) > 0.19) return 'gaze-away';
  return '';
}
