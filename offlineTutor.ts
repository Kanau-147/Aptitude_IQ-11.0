type PracticeItem = {
  question: string;
  answer: string;
  step_by_step?: string;
  expected_method?: string;
  topic?: string;
  approval_status?: string;
};

type NoteHit = {
  source: string;
  title: string;
  subject: string;
  text: string;
  score: number;
};

const normalized = (text: string) => text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ');

export function offlineTutorAnswer(question: string, bank: PracticeItem[], hits: NoteHit[]) {
  const exact = bank.find(item =>
    item.approval_status === 'approved' &&
    normalized(item.question) === normalized(question) &&
    item.answer.trim()
  );

  if (exact) {
    const explanation = exact.step_by_step || exact.expected_method || 'Check the relevant formula in Study Materials.';
    return {
      answer: `**Offline worked answer**\n\nThis matches a verified practice question in the local bank.\n\n${explanation}\n\n**Answer: ${exact.answer}**`,
      citations: [],
    };
  }

  const relevant = hits.filter(hit => hit.score > 0.08).slice(0, 2);
  if (relevant.length) {
    return {
      answer: `**Offline study guidance**\n\nThe AI service is currently at its limit, so I cannot verify a new answer to this exact question. These local notes may help you solve it:\n\n${relevant.map((hit, i) => `**${i + 1}. ${hit.title}**\n\n${hit.text.slice(0, 950)}`).join('\n\n')}\n\nTry the question again when the AI service is available for a checked, step-by-step answer.`,
      citations: relevant,
    };
  }

  return {
    answer: '**Offline study guidance**\n\nThe AI service is currently at its limit, and I could not find a close match in the local question bank or study notes. I cannot give a verified answer to this question right now. Try again when the AI service is available.',
    citations: [],
  };
}
