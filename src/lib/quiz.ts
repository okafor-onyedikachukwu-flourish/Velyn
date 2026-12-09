/** Builds a lesson's quiz from a unit's words. */
import { UNITS, unitWords, type Unit, type Word } from '../content';

export type Question =
  /** See the word, pick its English meaning. */
  | { kind: 'meaning'; word: Word; options: string[] }
  /** See the English, pick the word. */
  | { kind: 'word'; word: Word; options: Word[] }
  /** Hear the word, pick it. */
  | { kind: 'listen'; word: Word; options: Word[] }
  /** Match four words to their meanings. */
  | { kind: 'match'; pairs: Word[] };

export function shuffle<T>(list: T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Three wrong answers: from the same unit first, then from other units. Never two options with the same text. */
function distractors(code: string, unit: Unit, answer: Word, by: (w: Word) => string): Word[] {
  const pool = [...shuffle(unitWords(code, unit)), ...shuffle(UNITS.filter((u) => u.id !== unit.id).flatMap((u) => unitWords(code, u)))];
  const picked: Word[] = [];
  for (const w of pool) {
    if (picked.length === 3) break;
    if (w.itemId === answer.itemId || same(by(w), by(answer)) || picked.some((p) => same(by(p), by(w)))) continue;
    picked.push(w);
  }
  return picked;
}

/**
 * One question per word, mixing the three kinds, plus one "match the pairs" round in the middle.
 * `canHear` says whether a word can be played (phone voice or the learner's recording).
 */
export function buildQuiz(code: string, unit: Unit, canHear: (w: Word) => boolean): Question[] {
  const words = shuffle(unitWords(code, unit));
  const questions: Question[] = words.map((word, i) => {
    const kinds: ('meaning' | 'word' | 'listen')[] = canHear(word) ? ['meaning', 'word', 'listen'] : ['meaning', 'word'];
    const kind = kinds[i % kinds.length];
    if (kind === 'meaning') {
      return { kind, word, options: shuffle([word, ...distractors(code, unit, word, (w) => w.en)]).map((w) => w.en) };
    }
    return { kind, word, options: shuffle([word, ...distractors(code, unit, word, (w) => w.text)]) };
  });
  const pairs = shuffle(words).slice(0, 4);
  const middle = Math.floor(questions.length / 2);
  return [...questions.slice(0, middle), { kind: 'match', pairs }, ...questions.slice(middle)];
}

/** 2 XP per question right first time, 5 for finishing, 5 more for a perfect lesson. */
export function lessonXp(firstTry: number, total: number): number {
  return firstTry * 2 + 5 + (firstTry === total ? 5 : 0);
}

export function lessonStars(firstTry: number, total: number): number {
  const score = total ? firstTry / total : 0;
  return score >= 0.9 ? 3 : score >= 0.7 ? 2 : 1;
}
