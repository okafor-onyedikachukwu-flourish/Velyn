/** Everything that changes the learner's progress: setup, XP, streaks, units and flashcards. */
import { UNITS } from '../content';
import { addDays, dayKey } from './dates';
import { getState, update, type AppState, type LangProgress } from './store';

export const DAILY_GOALS = [
  { xp: 10, label: 'Casual', hint: 'About 5 minutes a day' },
  { xp: 20, label: 'Regular', hint: 'About 10 minutes a day' },
  { xp: 30, label: 'Serious', hint: 'About 15 minutes a day' },
  { xp: 50, label: 'Intense', hint: '20 minutes or more a day' },
];

/** Days until a card in each box comes back (box 1 is index 0). */
const BOX_DAYS = [1, 1, 3, 7, 16];

const EMPTY: LangProgress = { units: {}, cards: {} };

export function langProgress(s: AppState, code: string): LangProgress {
  return s.progress[code] ?? EMPTY;
}

function withLang(s: AppState, code: string, change: (p: LangProgress) => LangProgress): AppState {
  return { ...s, progress: { ...s.progress, [code]: change(langProgress(s, code)) } };
}

// ---- Setup and languages ----

export function finishSetup(code: string, dailyGoal: number) {
  update((s) => ({
    ...s,
    setUpDone: true,
    dailyGoal,
    current: code,
    languages: s.languages.includes(code) ? s.languages : [...s.languages, code],
  }));
}

/** Starts learning a language (if new) and makes it the current one. */
export function chooseLanguage(code: string) {
  update((s) => ({
    ...s,
    current: code,
    languages: s.languages.includes(code) ? s.languages : [...s.languages, code],
  }));
}

export function setDailyGoal(xp: number) {
  update((s) => ({ ...s, dailyGoal: xp }));
}

// ---- XP and streaks ----

export function todayXp(s: AppState): number {
  return s.xpByDay[dayKey()] ?? 0;
}

export function totalXp(s: AppState): number {
  return Object.values(s.xpByDay).reduce((a, b) => a + b, 0);
}

/** Days in a row the daily goal was met, ending today (or yesterday, if today's goal isn't met yet). */
export function currentStreak(s: AppState): number {
  const today = dayKey();
  let day = (s.xpByDay[today] ?? 0) >= s.dailyGoal ? today : addDays(today, -1);
  let streak = 0;
  while ((s.xpByDay[day] ?? 0) >= s.dailyGoal) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export function addXp(xp: number) {
  if (xp <= 0) return;
  update((s) => {
    const today = dayKey();
    const next = { ...s, xpByDay: { ...s.xpByDay, [today]: (s.xpByDay[today] ?? 0) + xp } };
    return { ...next, bestStreak: Math.max(next.bestStreak, currentStreak(next)) };
  });
}

/** XP for each of the last `days` days, oldest first. */
export function recentXp(s: AppState, days = 7): { day: string; xp: number }[] {
  const today = dayKey();
  return Array.from({ length: days }, (_, i) => {
    const day = addDays(today, i - (days - 1));
    return { day, xp: s.xpByDay[day] ?? 0 };
  });
}

// ---- Units ----

export type UnitStatus = 'locked' | 'ready' | 'done';

/** A unit opens once the one before it has been finished. */
export function unitStatus(s: AppState, code: string, index: number): UnitStatus {
  const p = langProgress(s, code);
  if (p.units[UNITS[index].id]?.plays) return 'done';
  if (index === 0 || p.units[UNITS[index - 1].id]?.plays) return 'ready';
  return 'locked';
}

/** Saves a finished lesson and adds its words to the flashcards. */
export function completeUnit(code: string, unitId: string, stars: number) {
  const unit = UNITS.find((u) => u.id === unitId);
  if (!unit) return;
  const today = dayKey();
  update((s) =>
    withLang(s, code, (p) => {
      const before = p.units[unitId];
      const cards = { ...p.cards };
      for (const item of unit.items) if (!cards[item.id]) cards[item.id] = { box: 1, due: today };
      return {
        units: { ...p.units, [unitId]: { stars: Math.max(stars, before?.stars ?? 0), plays: (before?.plays ?? 0) + 1 } },
        cards,
      };
    }),
  );
}

// ---- Flashcards ----

export function learnedItemIds(s: AppState, code: string): string[] {
  return Object.keys(langProgress(s, code).cards);
}

export function dueItemIds(s: AppState, code: string): string[] {
  const today = dayKey();
  return Object.entries(langProgress(s, code).cards)
    .filter(([, c]) => c.due <= today)
    .map(([id]) => id);
}

/** "Got it" moves a card up a box so it comes back later; "Again" sends it back to box 1. */
export function reviewCard(code: string, itemId: string, gotIt: boolean) {
  const today = dayKey();
  update((s) =>
    withLang(s, code, (p) => {
      const card = p.cards[itemId] ?? { box: 1, due: today };
      const box = gotIt ? Math.min(5, card.box + 1) : 1;
      return { ...p, cards: { ...p.cards, [itemId]: { box, due: addDays(today, BOX_DAYS[box - 1]) } } };
    }),
  );
}

// ---- Recordings ----

export function setRecorded(code: string, itemId: string, recorded: boolean) {
  update((s) => {
    const recordings = { ...s.recordings };
    if (recorded) recordings[`${code}/${itemId}`] = true;
    else delete recordings[`${code}/${itemId}`];
    return { ...s, recordings };
  });
}

export function hasRecording(code: string, itemId: string, s: AppState = getState()): boolean {
  return !!s.recordings[`${code}/${itemId}`];
}
