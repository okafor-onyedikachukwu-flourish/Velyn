import { Ionicons } from '@expo/vector-icons';
import { RecordingPresets, requestRecordingPermissionsAsync, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import * as Haptics from 'expo-haptics';
import * as IntentLauncher from 'expo-intent-launcher';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Platform, Pressable, Text, View } from 'react-native';
import type { Language } from '../content';
import { friendlyError } from '../lib/errors';
import { hasRecording } from '../lib/progress';
import { deleteRecording, saveRecording } from '../lib/recordings';
import { say } from '../lib/speech';
import { useAppState } from '../lib/store';
import { createStyles, radius, useColors } from './theme';

/** Opens Android's text-to-speech settings, where more voices can be downloaded. */
export function openVoiceSettings() {
  if (Platform.OS !== 'android') return;
  IntentLauncher.startActivityAsync('com.android.settings.TTS_SETTINGS').catch(() =>
    IntentLauncher.startActivityAsync(IntentLauncher.ActivityAction.SETTINGS).catch(() => undefined),
  );
}

export function noVoiceMessage(lang: Language) {
  Alert.alert(
    `Can't say this in ${lang.name}`,
    `This phone has no working ${lang.name} voice. Tap the microphone to record how the word is said (ask a speaker you know!), or look for a ${lang.name} voice in your phone's text-to-speech settings.`,
    [
      { text: 'Voice settings', onPress: openVoiceSettings },
      { text: 'OK', style: 'cancel' },
    ],
  );
}

/** Round speaker button that says a word. */
export function SpeakButton({
  lang,
  text,
  itemId,
  size = 44,
  tone = 'soft',
}: {
  lang: Language;
  text: string;
  itemId?: string;
  size?: number;
  tone?: 'soft' | 'solid';
}) {
  const styles = useStyles();
  const colors = useColors();
  const recorded = useAppState().recordings[`${lang.code}/${itemId}`];
  async function onPress() {
    Haptics.selectionAsync().catch(() => undefined);
    const result = await say(lang, text, itemId);
    if (result === 'none') noVoiceMessage(lang);
  }
  const solid = tone === 'solid';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Say ${text}`}
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size, backgroundColor: solid ? colors.primary : colors.primarySoft },
        pressed && { transform: [{ scale: 0.92 }] },
      ]}
    >
      <Ionicons name="volume-high" size={size * 0.48} color={solid ? colors.onColor : colors.primary} />
      {recorded ? <View style={styles.recordedDot} /> : null}
    </Pressable>
  );
}

/**
 * Tap to record your own pronunciation of a word, tap again to stop (it stops by itself after 8 seconds).
 * Long-press to delete a recording.
 */
export function RecordButton({ lang, itemId, size = 44 }: { lang: Language; itemId: string; size?: number }) {
  const styles = useStyles();
  const colors = useColors();
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recording, setRecording] = useState(false);
  const recorded = !!useAppState().recordings[`${lang.code}/${itemId}`];
  const [pulse] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!recording) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 600, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [recording, pulse]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function start() {
    const permission = await requestRecordingPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Microphone needed', 'Allow Velyn to use the microphone so you can record how words are said.');
      return;
    }
    await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
    await recorder.prepareToRecordAsync();
    recorder.record();
    setRecording(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    timer.current = setTimeout(() => {
      stop().catch(() => undefined);
    }, 8000);
  }

  async function stop() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    await recorder.stop();
    setRecording(false);
    await setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true });
    if (recorder.uri) {
      await saveRecording(lang.code, itemId, recorder.uri);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
    }
  }

  async function onPress() {
    try {
      if (recording) await stop();
      else await start();
    } catch (e) {
      setRecording(false);
      Alert.alert("Couldn't record", friendlyError(e));
    }
  }

  function onLongPress() {
    if (!hasRecording(lang.code, itemId)) return;
    Alert.alert('Delete your recording?', 'Velyn will go back to the phone voice for this word.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteRecording(lang.code, itemId) },
    ]);
  }

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.35] });
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      {recording ? (
        <Animated.View style={[styles.round, styles.halo, { width: size, height: size, transform: [{ scale }] }]} />
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : recorded ? 'Record again' : 'Record your voice'}
        onPress={onPress}
        onLongPress={onLongPress}
        hitSlop={12}
        style={({ pressed }) => [
          styles.round,
          { width: size, height: size, backgroundColor: recording ? colors.danger : colors.accentSoft },
          pressed && { transform: [{ scale: 0.92 }] },
        ]}
      >
        <Ionicons name={recording ? 'stop' : 'mic'} size={size * 0.46} color={recording ? colors.onColor : colors.accentText} />
      </Pressable>
    </View>
  );
}

/** Small hint under the record button. */
export function RecordHint({ recorded }: { recorded: boolean }) {
  const styles = useStyles();
  return <Text style={styles.hint}>{recorded ? 'Your voice is saved · hold the mic to delete' : 'Tap the mic to record your own voice'}</Text>;
}

const useStyles = createStyles((colors) => ({
  round: { borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', backgroundColor: colors.dangerSoft },
  recordedDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.accent,
    borderWidth: 2,
    borderColor: colors.card,
  },
  hint: { fontSize: 12, color: colors.faint, textAlign: 'center' },
}));
