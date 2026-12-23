export const examDurations = [10, 15, 20, 30, 45, 60];

export function examQuestionCount(duration: number) {
  return Math.min(duration, 30);
}
