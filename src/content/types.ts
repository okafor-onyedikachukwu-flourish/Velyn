/**
 * One language's words, keyed by the item ids in course.ts.
 * A value is the word as written, or "written|romanized" for languages not written in Latin letters
 * (e.g. 'こんにちは|konnichiwa').
 */
export type Words = Record<string, string>;

/** [proverb (may also be "written|romanized"), word-for-word meaning, what it teaches]. */
export type Proverb = [string, string, string];

export type LangPack = { w: Words; p: Proverb[] };

export type Language = {
  code: string;
  /** English name. */
  name: string;
  /** The language's own name for itself. */
  native: string;
  /** Text-to-speech language tag tried on the phone. */
  tts: string;
  /** Written right to left (Arabic, Hebrew, Persian, Urdu). */
  rtl?: boolean;
  region: 'Nigeria' | 'Africa' | 'Europe' | 'Asia' | 'Middle East' | 'Americas';
};
