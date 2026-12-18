export const CATEGORY_CONFIG = {
  control: {
    key: 'control',
    label: 'Controls',
    plural: 'controls',
    limit: 8,
    minimum: 6,
    accent: '#2563eb',
  },
  rule: {
    key: 'rule',
    label: 'Rules',
    plural: 'rules',
    limit: 28,
    minimum: 22,
    accent: '#0f766e',
  },
  sign: {
    key: 'sign',
    label: 'Signs',
    plural: 'signs',
    limit: 28,
    minimum: 23,
    accent: '#f59e0b',
  },
};

export const CATEGORY_ORDER = ['control', 'rule', 'sign'];
export const TEST_DURATION_SECONDS = 60 * 60;

export function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

export function normalizeQuestion(question, category) {
  return {
    ...question,
    category,
    stableId: `${category}-${question.question_id}`,
    selectedAnswer: null,
    flagged: false,
  };
}

export function scoreQuestions(questions) {
  const scores = Object.fromEntries(
    CATEGORY_ORDER.map((category) => [
      category,
      {
        ...CATEGORY_CONFIG[category],
        correct: 0,
        total: 0,
      },
    ]),
  );

  for (const question of questions) {
    const category = question.category;
    const selected = Number(question.selectedAnswer);
    const correctOption = Number(question.correct_option);
    scores[category].total += 1;
    if (selected === correctOption) {
      scores[category].correct += 1;
    }
  }

  const total = Object.values(scores).reduce(
    (result, category) => ({
      correct: result.correct + category.correct,
      total: result.total + category.total,
    }),
    { correct: 0, total: 0 },
  );

  const passed = CATEGORY_ORDER.every((category) => {
    const score = scores[category];
    return score.correct >= score.minimum;
  });

  return {
    categories: scores,
    totalCorrect: total.correct,
    totalQuestions: total.total,
    percentage: total.total ? Math.round((total.correct / total.total) * 100) : 0,
    passed,
  };
}

export function formatDuration(totalSeconds) {
  const safeSeconds = Math.max(0, Number(totalSeconds) || 0);
  const hours = Math.floor(safeSeconds / 3600);
  const minutes = Math.floor((safeSeconds % 3600) / 60);
  const seconds = safeSeconds % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function toTimeString(date = new Date()) {
  return date.toTimeString().slice(0, 8);
}

export function toDateString(date = new Date()) {
  return date.toISOString().slice(0, 10);
}
