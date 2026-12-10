import Storage from 'expo-sqlite/kv-store';
import { useSyncExternalStore } from 'react';

/** A flashcard in the Leitner system: box 1 is reviewed often, box 5 rarely. `due` is a day key. */
export type CardState = { box: number; due: string };

export type UnitResult = { stars: number; plays: number };

export type LangProgress = {
  units: Record<string, UnitResult>;
  cards: Record<string, CardState>;
};

export type AppState = {
  /** The welcome screens have been completed. */
  setUpDone: boolean;
  /** XP to earn each day to keep the streak going. */
  dailyGoal: number;
  /** The language being learned right now. */
  current: string | null;
  /** Every language the learner has started, in the order they were added. */
  languages: string[];
  /** XP earned per day (all languages together). */
  xpByDay: Record<string, number>;
  bestStreak: number;
  progress: Record<string, LangProgress>;
  /** Words the learner has recorded their own voice for, as "code/itemId". */
  recordings: Record<string, true>;
};

const KEY = 'velyn.state.v1';

const INITIAL: AppState = {
  setUpDone: false,
  dailyGoal: 20,
  current: null,
  languages: [],
  xpByDay: {},
  bestStreak: 0,
  progress: {},
  recordings: {},
};

function load(): AppState {
  try {
    const raw = Storage.getItemSync(KEY);
    if (raw) return { ...INITIAL, ...(JSON.parse(raw) as Partial<AppState>) };
  } catch {
    // A damaged save shouldn't stop the app from opening; start fresh instead.
  }
  return INITIAL;
}

let state: AppState = load();
const listeners = new Set<() => void>();

export function getState(): AppState {
  return state;
}

/** Changes the state, saves it on the phone and refreshes every screen that uses it. */
export function update(change: (s: AppState) => AppState) {
  state = change(state);
  try {
    Storage.setItemSync(KEY, JSON.stringify(state));
  } catch {
    // Saving failed (e.g. the phone is full); keep going with what's in memory.
  }
  listeners.forEach((l) => l());
}

/**
 * Puts a restored backup in place of everything on the phone.
 * Unknown or missing fields fall back to the defaults, so an older backup still opens.
 * Recordings are not in a backup, so the ones on this phone are kept.
 */
export function replaceState(restored: Partial<AppState>) {
  update((s) => ({ ...INITIAL, ...restored, recordings: s.recordings }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The whole app state; the screen re-renders whenever it changes. */
export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getState, getState);
}
