import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, BackHandler, Easing, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RecordButton, RecordHint, SpeakButton } from '../../components/audio';
import { ProgressBar, Stars, TargetText } from '../../components/bits';
import { Confetti } from '../../components/Confetti';
import { ChoiceQuestion, MatchQuestion } from '../../components/QuizViews';
import { createStyles, radius, space, useColors } from '../../components/theme';
import { Button, confirm } from '../../components/ui';
import { getLanguage, LANGUAGES, UNITS, unitWords, type Language, type Word } from '../../content';
import { addXp, completeUnit, currentStreak, hasRecording, langProgress, todayXp } from '../../lib/progress';
import { buildQuiz, lessonStars, lessonXp, type Question } from '../../lib/quiz';
import { say, stopSpeaking, useHasVoice } from '../../lib/speech';
import { getState, useAppState } from '../../lib/store';

type Phase = 'learn' | 'quiz' | 'done';
type Slot = { q: Question; origin: number; retry: boolean };
type Result = { xp: number; stars: number; firstTry: number; total: number };

const PRAISE = ['Nice!', 'Great job!', 'Correct!', 'You got it!', 'Brilliant!', 'Well done!'];

/** One unit: learn its words one card at a time, then a quiz, then the results. */
export default function Lesson() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { unit: unitId } = useLocalSearchParams<{ unit: string }>();
  const s = useAppState();
  const lang = getLanguage(s.current ?? '') ?? LANGUAGES[0];
  const unit = UNITS.find((u) => u.id === unitId) ?? UNITS[0];
  const words = useMemo(() => unitWords(lang.code, unit), [lang.code, unit]);
  const [replay] = useState(() => !!langProgress(getState(), lang.code).units[unit.id]?.plays);
  const hasVoice = useHasVoice(lang);

  const [phase, setPhase] = useState<Phase>('learn');
  const [card, setCard] = useState(0);
  const [queue, setQueue] = useState<Slot[]>([]);
  const [pos, setPos] = useState(0);
  const [answer, setAnswer] = useState<null | boolean>(null);
  const [firstTry, setFirstTry] = useState<Record<number, boolean>>({});
  const [result, setResult] = useState<Result | null>(null);

  // Say each new card out loud when there's a voice or a recording for it.
  useEffect(() => {
    if (phase !== 'learn') return;
    const w = words[card];
    say(lang, w.text, w.itemId).catch(() => undefined);
  }, [phase, card, words, lang]);

  // Leaving the screen should silence whatever is being said.
  useEffect(() => () => void stopSpeaking(), []);

  // Android's back button asks before leaving a lesson halfway.
  useEffect(() => {
    if (phase === 'done') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      quit();
      return true;
    });
    return () => sub.remove();
  }, [phase]);

  async function quit() {
    if (await confirm('Quit this lesson?', "You'll lose your progress in this lesson.", 'Quit')) router.back();
  }

  function startQuiz() {
    stopSpeaking();
    const qs = buildQuiz(lang.code, unit, (w) => hasVoice === true || hasRecording(lang.code, w.itemId));
    setQueue(qs.map((q, i) => ({ q, origin: i, retry: false })));
    setPos(0);
    setAnswer(null);
    setFirstTry({});
    setResult(null);
    setPhase('quiz');
  }

  function onAnswer(right: boolean) {
    const slot = queue[pos];
    setAnswer(right);
    if (!slot.retry) setFirstTry((f) => ({ ...f, [slot.origin]: right }));
  }

  function next() {
    const slot = queue[pos];
    let q = queue;
    // A missed question comes back once at the end (not the matching round).
    if (answer === false && !slot.retry && slot.q.kind !== 'match') {
      q = [...queue, { ...slot, retry: true }];
      setQueue(q);
    }
    if (pos + 1 < q.length) {
      setPos(pos + 1);
      setAnswer(null);
      return;
    }
    finish();
  }

  function finish() {
    const total = queue.filter((x) => !x.retry).length;
    const right = Object.values(firstTry).filter(Boolean).length;
    const r = { xp: lessonXp(right, total), stars: lessonStars(right, total), firstTry: right, total };
    completeUnit(lang.code, unit.id, r.stars);
    addXp(r.xp);
    setResult(r);
    setPhase('done');
  }

  if (phase === 'done' && result) {
    return (
      <Results
        result={result}
        unitTitle={unit.title}
        langName={lang.name}
        streak={currentStreak(s)}
        goalMet={todayXp(s) >= s.dailyGoal}
        onAgain={startQuiz}
        insetsTop={insets.top}
        insetsBottom={insets.bottom}
      />
    );
  }

  const progress = phase === 'learn' ? (card + 1) / words.length : queue.length ? (pos + (answer === null ? 0 : 1)) / queue.length : 0;
  const slot = queue[pos];

  return (
    <View style={[styles.page, { paddingTop: insets.top + space.sm }]}>
      <View style={styles.top}>
        <Pressable onPress={quit} hitSlop={10} accessibilityLabel="Quit lesson">
          <Ionicons name="close" size={28} color={colors.faint} />
        </Pressable>
        <ProgressBar value={progress} color={phase === 'learn' ? colors.accent : colors.primary} />
      </View>

      {phase === 'learn' ? (
        <>
          <ScrollView contentContainerStyle={styles.body}>
            <View style={styles.learnHead}>
              <Text style={styles.kicker}>
                {unit.title} · word {card + 1} of {words.length}
              </Text>
              {replay ? (
                <Pressable onPress={startQuiz} hitSlop={8}>
                  <Text style={styles.skip}>Skip to quiz</Text>
                </Pressable>
              ) : null}
            </View>
            <LearnCard key={words[card].itemId} lang={lang} word={words[card]} />
          </ScrollView>
          <View style={[styles.footer, { paddingBottom: insets.bottom + space.lg }]}>
            <Button title="Back" variant="secondary" icon="arrow-back" disabled={card === 0} onPress={() => setCard(card - 1)} style={{ flex: 1 }} />
            {card + 1 < words.length ? (
              <Button title="Next" icon="arrow-forward" onPress={() => setCard(card + 1)} style={{ flex: 2 }} />
            ) : (
              <Button title="Start quiz" icon="flash" onPress={startQuiz} style={{ flex: 2 }} />
            )}
          </View>
        </>
      ) : slot ? (
        <>
          <ScrollView contentContainerStyle={styles.body}>
            {slot.retry ? <Text style={styles.retry}>Let’s try this one again</Text> : null}
            {slot.q.kind === 'match' ? (
              <MatchQuestion key={pos} pairs={slot.q.pairs} lang={lang} onAnswer={onAnswer} />
            ) : (
              <ChoiceQuestion key={pos} q={slot.q} lang={lang} onAnswer={onAnswer} />
            )}
          </ScrollView>
          {answer !== null ? (
            <Feedback right={answer} slot={slot} langRtl={!!lang.rtl} pos={pos} onNext={next} bottom={insets.bottom} />
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** One new word: big text, its meaning, a speaker and a microphone. */
function LearnCard({ lang, word: w }: { lang: Language; word: Word }) {
  const styles = useStyles();
  const recorded = !!useAppState().recordings[`${lang.code}/${w.itemId}`];
  return (
    <View style={styles.learnCard}>
      <View style={styles.newBadge}>
        <Text style={styles.newText}>NEW WORD</Text>
      </View>
      <TargetText lang={lang} word={w} size={w.text.length > 18 ? 30 : 40} />
      <Text style={styles.meaning}>{w.en}</Text>
      <View style={styles.learnButtons}>
        <SpeakButton lang={lang} text={w.text} itemId={w.itemId} size={64} tone="solid" />
        <RecordButton lang={lang} itemId={w.itemId} size={64} />
      </View>
      <RecordHint recorded={recorded} />
    </View>
  );
}

function Feedback({ right, slot, langRtl, pos, onNext, bottom }: { right: boolean; slot: Slot; langRtl: boolean; pos: number; onNext: () => void; bottom: number }) {
  const styles = useStyles();
  const colors = useColors();
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(rise, { toValue: 1, duration: 220, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [rise]);
  const q = slot.q;
  const solution =
    q.kind === 'match' ? null : q.kind === 'meaning' ? q.word.en : `${q.word.text}${q.word.roman ? ` (${q.word.roman})` : ''} — ${q.word.en}`;
  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [80, 0] });
  return (
    <Animated.View
      style={[
        styles.feedback,
        { backgroundColor: right ? colors.successSoft : colors.dangerSoft, paddingBottom: bottom + space.lg, transform: [{ translateY }] },
      ]}
    >
      <View style={styles.feedbackHead}>
        <Ionicons name={right ? 'checkmark-circle' : 'close-circle'} size={28} color={right ? colors.success : colors.danger} />
        <Text style={[styles.feedbackTitle, { color: right ? colors.success : colors.danger }]}>
          {right ? PRAISE[pos % PRAISE.length] : q.kind === 'match' ? 'All matched — a few slips' : 'Not quite'}
        </Text>
      </View>
      {!right && solution ? (
        <Text style={[styles.solution, langRtl && q.kind !== 'meaning' && { writingDirection: 'rtl' }]}>Answer: {solution}</Text>
      ) : null}
      <Button title="Continue" onPress={onNext} style={right ? undefined : { backgroundColor: colors.danger, borderColor: colors.danger }} />
    </Animated.View>
  );
}

function Results({
  result,
  unitTitle,
  langName,
  streak,
  goalMet,
  onAgain,
  insetsTop,
  insetsBottom,
}: {
  result: Result;
  unitTitle: string;
  langName: string;
  streak: number;
  goalMet: boolean;
  onAgain: () => void;
  insetsTop: number;
  insetsBottom: number;
}) {
  const styles = useStyles();
  const colors = useColors();
  const [pop] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 80, useNativeDriver: true }).start();
  }, [pop]);
  const pct = Math.round((result.firstTry / Math.max(1, result.total)) * 100);
  const title = result.stars === 3 ? 'Amazing!' : result.stars === 2 ? 'Great work!' : 'Lesson complete!';
  return (
    <View style={[styles.page, styles.results, { paddingTop: insetsTop + space.xl, paddingBottom: insetsBottom + space.lg }]}>
      <Confetti />
      <View style={{ alignItems: 'center', gap: space.md }}>
        <Animated.View style={[styles.trophy, { transform: [{ scale: pop }] }]}>
          <Ionicons name="trophy" size={64} color={colors.onColor} />
        </Animated.View>
        <Text style={styles.resultTitle}>{title}</Text>
        <Text style={styles.resultSub}>
          You finished “{unitTitle}” in {langName}.
        </Text>
        <Stars count={result.stars} size={34} />
      </View>
      <View style={styles.resultStats}>
        <View style={[styles.resultStat, { backgroundColor: colors.goldSoft }]}>
          <Ionicons name="diamond" size={22} color={colors.gold} />
          <Text style={styles.resultValue}>+{result.xp}</Text>
          <Text style={styles.resultLabel}>XP earned</Text>
        </View>
        <View style={[styles.resultStat, { backgroundColor: colors.primarySoft }]}>
          <Ionicons name="checkmark-done" size={22} color={colors.primary} />
          <Text style={styles.resultValue}>{pct}%</Text>
          <Text style={styles.resultLabel}>right first time</Text>
        </View>
      </View>
      {goalMet && streak > 0 ? (
        <View style={styles.streakNote}>
          <Ionicons name="flame" size={20} color={colors.flame} />
          <Text style={styles.streakText}>
            {streak === 1 ? "Day 1 — your streak has started!" : `${streak} days in a row. Today's goal is done.`}
          </Text>
        </View>
      ) : null}
      <Text style={styles.resultHint}>These words are now in your flashcards.</Text>
      <View style={{ gap: space.sm, alignSelf: 'stretch' }}>
        <Button title="Continue" icon="arrow-forward" onPress={() => router.back()} />
        <Button title="Practise again" variant="secondary" icon="refresh" onPress={onAgain} />
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  page: { flex: 1, backgroundColor: colors.bg },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm },
  body: { padding: space.lg, paddingBottom: 220, flexGrow: 1 },
  learnHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  kicker: { fontSize: 14, fontWeight: '800', color: colors.muted },
  skip: { fontSize: 14, fontWeight: '800', color: colors.primary },
  learnCard: {
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.xl,
    paddingHorizontal: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomWidth: 5,
  },
  newBadge: { backgroundColor: colors.accentSoft, paddingHorizontal: space.md, paddingVertical: 4, borderRadius: radius.pill },
  newText: { fontSize: 12, fontWeight: '900', color: colors.accentText, letterSpacing: 1 },
  meaning: { fontSize: 20, fontWeight: '600', color: colors.muted, textAlign: 'center' },
  learnButtons: { flexDirection: 'row', gap: space.xl, marginTop: space.md },
  footer: { flexDirection: 'row', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md, borderTopWidth: 1, borderTopColor: colors.border, backgroundColor: colors.bg },
  retry: { fontSize: 14, fontWeight: '800', color: colors.accentText, marginBottom: space.sm },
  feedback: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: space.lg, gap: space.md, borderTopLeftRadius: radius.xl, borderTopRightRadius: radius.xl },
  feedbackHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  feedbackTitle: { fontSize: 22, fontWeight: '900' },
  solution: { fontSize: 16, color: colors.text },
  results: { paddingHorizontal: space.xl, justifyContent: 'space-between', alignItems: 'center' },
  trophy: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 8,
    borderBottomColor: colors.shadowGold,
  },
  resultTitle: { fontSize: 32, fontWeight: '900', color: colors.text },
  resultSub: { fontSize: 16, color: colors.muted, textAlign: 'center' },
  resultStats: { flexDirection: 'row', gap: space.md, alignSelf: 'stretch' },
  resultStat: { flex: 1, alignItems: 'center', gap: 2, padding: space.lg, borderRadius: radius.lg },
  resultValue: { fontSize: 28, fontWeight: '900', color: colors.text },
  resultLabel: { fontSize: 13, color: colors.muted },
  resultHint: { fontSize: 14, color: colors.faint },
  streakNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: space.sm,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    backgroundColor: colors.accentSoft,
  },
  streakText: { fontSize: 15, fontWeight: '700', color: colors.accentText },
}));
