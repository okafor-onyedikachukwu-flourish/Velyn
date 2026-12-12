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

const RATE = 0.85;
/** How long to wait for the phone's voice to start before deciding it never will. */
const START_TIMEOUT = 1500;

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

/**
 * Stops anything playing or speaking, and waits until it really has stopped.
 * Starting a new word before the old one has stopped makes Android drop the new one.
 */
export async function stopSpeaking(): Promise<void> {
  player?.pause();
  try {
    if (await Speech.isSpeakingAsync()) await Speech.stop();
  } catch {
    // Nothing was speaking, or the engine is unavailable; either way there is nothing to stop.
  }
}

/**
 * Plays the learner's own recording and says whether it really started.
 * The player is built around the file itself: a player made empty and pointed at a file
 * afterwards can still be loading when play() is called, and then nothing is heard.
 */
async function playRecording(uri: string, mine: number): Promise<boolean> {
  try {
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false });
  } catch {
    // Keep going: the phone may not need the audio mode changed.
  }
  if (mine !== turn) return true; // a newer word took over; this one is finished with
  try {
    player?.remove();
    player = createAudioPlayer({ uri });
    player.play();
    // Give a slow phone a moment to open the file before deciding it failed.
    for (let i = 0; i < 6; i++) {
      if (player.playing || player.currentTime > 0) return true;
      await new Promise((r) => setTimeout(r, 50));
      if (mine !== turn) return true;
    }
    return player.isLoaded;
  } catch {
    return false;
  }
}

/**
 * Speaks once and says whether the phone's voice actually started.
 * Android lists voices whose sound files were never downloaded: asking those to speak
 * produces silence and no error, so a voice that doesn't start in time counts as a failure.
 */
function speakOnce(text: string, options: Speech.SpeechOptions): Promise<boolean> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (started: boolean) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(started);
    };
    const timer = setTimeout(() => finish(false), START_TIMEOUT);
    try {
      Speech.speak(text, {
        ...options,
        rate: RATE,
        onStart: () => finish(true),
        onDone: () => finish(true),
        onStopped: () => finish(true),
        onError: () => finish(false),
      });
    } catch {
      finish(false);
    }
  });
}

/** Voices that were asked to speak and stayed silent, so they aren't tried first again. */
const brokenVoices = new Set<string>();

/** Newer taps win: an older call that is still waiting must not stop the newer word. */
let turn = 0;

export type SayResult = 'recording' | 'voice' | 'none';

/** Says a word or phrase. `itemId` lets the learner's own recording win over the phone's voice. */
export async function say(lang: Language, text: string, itemId?: string): Promise<SayResult> {
  // "…" stands for a name or place the learner fills in; don't read it out.
  const words = text.replace(/…/g, ' ').trim();
  const mine = ++turn;
  await stopSpeaking();
  if (!words || mine !== turn) return 'none';

  if (itemId && hasRecording(lang.code, itemId)) {
    const file = recordingFile(lang.code, itemId);
    if (file.exists && (await playRecording(file.uri, mine))) return 'recording';
    // The recording wouldn't play, so fall through to the phone's voice rather than stay silent.
  }

  const voice = pickVoice(await loadVoices(), lang);
  if (!voice || mine !== turn) return 'none';

  // Ask for the exact voice first. If that voice has no sound files on this phone, ask again
  // for the language on its own and let the engine choose.
  if (!brokenVoices.has(voice.identifier)) {
    if (await speakOnce(words, { voice: voice.identifier, language: voice.language })) return 'voice';
    if (mine !== turn) return 'none';
    brokenVoices.add(voice.identifier);
    await stopSpeaking();
    if (mine !== turn) return 'none';
  }
  if (await speakOnce(words, { language: voice.language })) return 'voice';
  return 'none';
}
