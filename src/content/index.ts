/** Everything the screens need from the course content. */
import { ITEM_BY_ID, UNITS, type Item, type Unit } from './course';
import { LANGUAGE_BY_CODE, LANGUAGES } from './languages';
import { af, am, rw, sn, so, sw, tw, wo, xh, zu } from './langs/africa';
import { bn, fil, hi, id, ja, ko, ms, ta, th, ur, vi, zh } from './langs/asia';
import { cs, el, hu, pl, ro, ru, uk } from './langs/europe-east';
import { ca, da, fi, ga, nb, sv, tr } from './langs/europe-north';
import { de, es, fr, it, nl, pt } from './langs/europe-west';
import { ar, fa, he, ht } from './langs/middle-east-americas';
import { ha, ig, pcm, yo } from './langs/nigeria';
import type { LangPack, Language } from './types';

export { ITEM_BY_ID, LANGUAGE_BY_CODE, LANGUAGES, UNITS };
export type { Item, Language, Unit };

const PACKS: Record<string, LangPack> = {
  ig, yo, ha, pcm, sw, zu, xh, am, so, tw, wo, sn, rw, af,
  fr, es, pt, de, it, nl, ru, pl, uk, el, cs, ro, hu, sv, nb, da, fi, ga, ca, tr,
  zh, ja, ko, hi, bn, ur, ta, vi, th, id, ms, fil, fa, he, ar, ht,
};

/** A word or phrase as shown to the learner. `roman` is set for languages not written in Latin letters. */
export type Word = { itemId: string; en: string; text: string; roman?: string };

export type ProverbView = { text: string; roman?: string; literal: string; meaning: string };

function split(value: string): { text: string; roman?: string } {
  const bar = value.indexOf('|');
  return bar === -1 ? { text: value } : { text: value.slice(0, bar), roman: value.slice(bar + 1) };
}

export function getLanguage(code: string): Language | undefined {
  return LANGUAGE_BY_CODE[code];
}

export function getWord(code: string, itemId: string): Word {
  const raw = PACKS[code]?.w[itemId] ?? '';
  return { itemId, en: ITEM_BY_ID[itemId]?.en ?? itemId, ...split(raw) };
}

export function unitWords(code: string, unit: Unit): Word[] {
  return unit.items.map((i) => getWord(code, i.id));
}

export function getProverbs(code: string): ProverbView[] {
  return (PACKS[code]?.p ?? []).map(([raw, literal, meaning]) => ({ ...split(raw), literal, meaning }));
}

/** The same proverb all day, a different one each day. */
export function proverbOfTheDay(code: string, date = new Date()): ProverbView | null {
  const list = getProverbs(code);
  if (list.length === 0) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000);
  return list[day % list.length];
}
