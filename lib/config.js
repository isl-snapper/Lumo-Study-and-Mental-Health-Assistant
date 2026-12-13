export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const MODES = {
  quiz: {
    label: 'Quiz prep',
    blurb: 'Pick weeks and question mix',
    weeks: null,
    limits: { mcq: 15, short: 8, long: 4 },
  },
  mids: {
    label: 'Mids prep',
    blurb: 'Weeks 1-8 chosen for you',
    weeks: range(1, 8),
    limits: { mcq: 25, short: 10, long: 5 },
  },
  finals: {
    label: 'Finals prep',
    blurb: 'Weeks 1-17 chosen for you',
    weeks: range(1, 17).filter((w) => w !== 9),
    limits: { mcq: 30, short: 12, long: 6 },
  },
};

export const DIFFICULTIES = [
  { level: 1, label: 'Beginner', hint: 'recall and definitions' },
  { level: 2, label: 'Easy', hint: 'direct use of a single concept' },
  { level: 3, label: 'Medium', hint: 'combining two concepts' },
  { level: 4, label: 'Hard', hint: 'multi-step reasoning and edge cases' },
  { level: 5, label: 'Expert', hint: 'top-of-class problems, design and trade-offs' },
];

export const MARK_RANGE = { mcq: [1, 2], short: [1, 4], long: [4, 10] };
