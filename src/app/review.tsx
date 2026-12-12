import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpeakButton } from '../components/audio';
import { ProgressBar, TargetText } from '../components/bits';
import { createStyles, radius, space, useColors } from '../components/theme';
import { Button } from '../components/ui';
import { getLanguage, getWord, LANGUAGES } from '../content';
import { addXp, dueItemIds, learnedItemIds, reviewCard } from '../lib/progress';
import { shuffle } from '../lib/quiz';
import { say, stopSpeaking } from '../lib/speech';
import { getState } from '../lib/store';

const SESSION = 20;

type Slot = { id: string; again: boolean };

/** A flashcard session: due cards, or (in practice mode) any learned words. */
export default function Review() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const [code] = useState(() => getState().current ?? LANGUAGES[0].code);
  const lang = getLanguage(code) ?? LANGUAGES[0];
  const [queue, setQueue] = useState<Slot[]>(() => {
    const s = getState();
    const ids = mode === 'practice' ? learnedItemIds(s, code) : dueItemIds(s, code);
    return shuffle(ids)
      .slice(0, SESSION)
      .map((id) => ({ id, again: false }));
  });
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [xp, setXp] = useState(0);
  const [flip] = useState(() => new Animated.Value(0));

  // Leaving the screen should silence whatever is being said.
  useEffect(() => () => void stopSpeaking(), []);

  const done = pos >= queue.length;
  const slot = queue[pos];
  const word = slot ? getWord(code, slot.id) : null;
  // Alternate which side shows first: the word, or its English meaning.
  const wordFirst = pos % 2 === 0;

  function turn() {
    if (!word) return;
    Animated.spring(flip, { toValue: flipped ? 0 : 1, friction: 7, tension: 60, useNativeDriver: true }).start();
    if (!flipped && !wordFirst) say(lang, word.text, word.itemId).catch(() => undefined);
    setFlipped(!flipped);
  }

  function answer(gotIt: boolean) {
    if (!slot) return;
    Haptics.impactAsync(gotIt ? Haptics.ImpactFeedbackStyle.Light : Haptics.ImpactFeedbackStyle.Medium).catch(() => undefined);
    if (!slot.again) {
      if (mode !== 'practice') reviewCard(code, slot.id, gotIt);
      addXp(1);
      setXp((x) => x + 1);
    }
    if (!gotIt && !slot.again) setQueue((q) => [...q, { id: slot.id, again: true }]);
    flip.setValue(0);
    setFlipped(false);
    setPos((p) => p + 1);
  }

  if (done) {
    return (
      <View style={[styles.page, styles.center, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.lg }]}>
        <View style={styles.doneIcon}>
          <Ionicons name={queue.length ? 'checkmark-done' : 'cafe'} size={52} color={colors.onColor} />
        </View>
        <Text style={styles.doneTitle}>{queue.length ? 'Cards done!' : 'Nothing to review'}</Text>
        <Text style={styles.doneText}>
          {queue.length ? `You reviewed ${queue.filter((q) => !q.again).length} words and earned ${xp} XP.` : 'Come back later — your words will be ready again soon.'}
        </Text>
        <Button title="Finish" icon="checkmark" onPress={() => router.back()} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const front = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const back = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });

  const wordSide = word ? (
    <View style={{ alignItems: 'center', gap: space.md }}>
      <TargetText lang={lang} word={word} size={36} />
      <SpeakButton lang={lang} text={word.text} itemId={word.itemId} size={52} />
    </View>
  ) : null;
  const englishSide = word ? <Text style={styles.english}>{word.en}</Text> : null;

  return (
    <View style={[styles.page, { paddingTop: insets.top + space.sm, paddingBottom: insets.bottom + space.lg }]}>
      <View style={styles.top}>
        <Pressable onPress={() => router.back()} hitSlop={10} accessibilityLabel="Close">
          <Ionicons name="close" size={28} color={colors.faint} />
        </Pressable>
        <ProgressBar value={pos / queue.length} color={colors.accent} />
        <Text style={styles.count}>
          {pos + 1}/{queue.length}
        </Text>
      </View>

      <Text style={styles.hint}>{slot?.again ? 'One more try' : mode === 'practice' ? 'Practice' : 'Review'} · tap the card to flip it</Text>

      <Pressable onPress={turn} style={styles.cardArea} accessibilityRole="button" accessibilityLabel="Flip card">
        <Animated.View style={[styles.card, { transform: [{ perspective: 1000 }, { rotateY: front }] }]}>
          <Text style={styles.side}>{wordFirst ? lang.name : 'English'}</Text>
          {wordFirst ? wordSide : englishSide}
        </Animated.View>
        <Animated.View style={[styles.card, styles.cardBack, { transform: [{ perspective: 1000 }, { rotateY: back }] }]}>
          <Text style={styles.side}>{wordFirst ? 'English' : lang.name}</Text>
          {wordFirst ? englishSide : wordSide}
        </Animated.View>
      </Pressable>

      {flipped ? (
        <View style={styles.buttons}>
          <Button title="Again" icon="refresh" variant="danger" onPress={() => answer(false)} style={{ flex: 1 }} />
          <Button title="Got it" icon="checkmark" onPress={() => answer(true)} style={{ flex: 1 }} />
        </View>
      ) : (
        <Button title="Show answer" icon="sync" variant="secondary" onPress={turn} />
      )}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  page: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  center: { alignItems: 'center', justifyContent: 'center', gap: space.md },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  count: { fontSize: 14, fontWeight: '800', color: colors.muted, minWidth: 40, textAlign: 'right' },
  hint: { fontSize: 14, color: colors.faint, textAlign: 'center', marginVertical: space.md },
  cardArea: { flex: 1, marginBottom: space.lg },
  card: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.xl,
    gap: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 6,
    backfaceVisibility: 'hidden',
  },
  cardBack: { backgroundColor: colors.primarySoft, borderColor: colors.primary },
  side: { position: 'absolute', top: space.lg, fontSize: 12, fontWeight: '900', color: colors.faint, letterSpacing: 1, textTransform: 'uppercase' },
  english: { fontSize: 32, fontWeight: '800', color: colors.text, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: space.sm },
  doneIcon: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  doneTitle: { fontSize: 30, fontWeight: '900', color: colors.text },
  doneText: { fontSize: 16, color: colors.muted, textAlign: 'center', marginBottom: space.lg },
}));
