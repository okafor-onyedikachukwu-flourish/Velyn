/**
 * Saying words out loud. Velyn uses, in order:
 * 1. the learner's own recording of that word, if they made one;
 * 2. the phone's text-to-speech voice for the language, if the phone has one;
 * 3. nothing — and the screen suggests recording a voice instead.
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import type { Language } from '../content';
import { hasRecording } from './progress';
import { recordingFile } from './recordings';

type Voice = { identifier: string; language: string };

let voices: Voice[] | null = null;
let loading: Promise<Voice[]> | null = null;

/** Some phones still use old codes for a few languages. */
const OLD_CODES: Record<string, string[]> = { he: ['iw'], id: ['in'], fil: ['tl'], nb: ['no', 'nn'], ak: ['tw'] };

function norm(tag: string) {
  return tag.replace('_', '-').toLowerCase();
}

/** Loads the phone's voices once; later calls reuse them. */
export function loadVoices(): Promise<Voice[]> {
  if (voices) return Promise.resolve(voices);
  if (!loading) {
    loading = Speech.getAvailableVoicesAsync()
      .then((list) => (voices = list.map((v) => ({ identifier: v.identifier, language: norm(v.language) }))))
      .catch(() => (voices = []));
  }
  return loading;
}

/** The best phone voice for a language: same country first, then any voice for the language. */
function pickVoice(list: Voice[], lang: Language): Voice | undefined {
  const tag = norm(lang.tts);
  const base = tag.split('-')[0];
  const bases = [base, ...(OLD_CODES[base] ?? [])];
  return (
    list.find((v) => v.language === tag) ??
    list.find((v) => bases.some((b) => v.language === b || v.language.startsWith(b + '-')))
  );
}

/** true / false once the voices are loaded; null while still checking. */
export function useHasVoice(lang: Language | undefined): boolean | null {
  const [has, setHas] = useState<boolean | null>(() => (voices && lang ? !!pickVoice(voices, lang) : null));
  useEffect(() => {
    let active = true;
    if (lang) loadVoices().then((list) => active && setHas(!!pickVoice(list, lang)));
    return () => {
      active = false;
    };
  }, [lang]);
  return has;
}

let player: AudioPlayer | null = null;

/** Stops anything that is playing or speaking. */
export function stopSpeaking() {
  Speech.stop().catch(() => undefined);
  player?.pause();
}

export type SayResult = 'recording' | 'voice' | 'none';

/** Says a word or phrase. `itemId` lets the learner's own recording win over the phone's voice. */
export async function say(lang: Language, text: string, itemId?: string): Promise<SayResult> {
  stopSpeaking();
  if (itemId && hasRecording(lang.code, itemId)) {
    const file = recordingFile(lang.code, itemId);
    if (file.exists) {
      await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => undefined);
      if (!player) player = createAudioPlayer(null);
      player.replace({ uri: file.uri });
      player.play();
      return 'recording';
    }
  }
  const voice = pickVoice(await loadVoices(), lang);
  if (!voice) return 'none';
  // "…" stands for a name or place the learner fills in; don't read it out.
  Speech.speak(text.replace(/…/g, ' '), { language: voice.language, voice: voice.identifier, rate: 0.85 });
  return 'voice';
}
