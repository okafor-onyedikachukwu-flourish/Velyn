/** The four kinds of quiz question. Each calls onAnswer once with whether it was right. */
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import type { Language, Word } from '../content';
import { shuffle, type Question } from '../lib/quiz';
import { say } from '../lib/speech';
import { SpeakButton } from './audio';
import { TargetText } from './bits';
import { createStyles, radius, space, useColors } from './theme';

type Mark = 'idle' | 'right' | 'wrong' | 'dim';

function OptionButton({
  label,
  sub,
  mark,
  rtl,
  onPress,
  compact,
}: {
  label: string;
  sub?: string;
  mark: Mark;
  rtl?: boolean;
  onPress: () => void;
  compact?: boolean;
}) {
  const styles = useStyles();
  const colors = useColors();
  const tone =
    mark === 'right'
      ? { bg: colors.successSoft, border: colors.success, fg: colors.success }
      : mark === 'wrong'
        ? { bg: colors.dangerSoft, border: colors.danger, fg: colors.danger }
        : { bg: colors.card, border: colors.border, fg: colors.text };
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={mark !== 'idle'}
      style={({ pressed }) => [
        styles.option,
        compact && styles.optionCompact,
        { backgroundColor: tone.bg, borderColor: tone.border },
        mark === 'dim' && { opacity: 0.45 },
        pressed && { transform: [{ translateY: 2 }], borderBottomWidth: 2 },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.optionText, compact && { fontSize: 16 }, { color: tone.fg }, rtl && { writingDirection: 'rtl' }]}>{label}</Text>
        {sub ? <Text style={styles.optionSub}>{sub}</Text> : null}
      </View>
      {mark === 'right' ? <Ionicons name="checkmark-circle" size={22} color={colors.success} /> : null}
      {mark === 'wrong' ? <Ionicons name="close-circle" size={22} color={colors.danger} /> : null}
    </Pressable>
  );
}

function feedback(right: boolean) {
  Haptics.notificationAsync(right ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Error).catch(() => undefined);
}

/** Multiple choice: "meaning", "word" and "listen" questions. */
export function ChoiceQuestion({
  q,
  lang,
  onAnswer,
}: {
  q: Extract<Question, { kind: 'meaning' | 'word' | 'listen' }>;
  lang: Language;
  onAnswer: (right: boolean) => void;
}) {
  const styles = useStyles();
  const [picked, setPicked] = useState<string | null>(null);
  const answerKey = q.kind === 'meaning' ? q.word.en : q.word.itemId;

  useEffect(() => {
    if (q.kind === 'listen') say(lang, q.word.text, q.word.itemId).catch(() => undefined);
  }, [q, lang]);

  function pick(key: string) {
    if (picked) return;
    setPicked(key);
    const right = key === answerKey;
    feedback(right);
    if (q.kind !== 'listen') say(lang, q.word.text, q.word.itemId).catch(() => undefined);
    onAnswer(right);
  }

  const markFor = (key: string): Mark => (!picked ? 'idle' : key === answerKey ? 'right' : key === picked ? 'wrong' : 'dim');

  return (
    <View style={styles.question}>
      {q.kind === 'meaning' ? (
        <>
          <Text style={styles.prompt}>What does this mean?</Text>
          <View style={styles.promptCard}>
            <TargetText lang={lang} word={q.word} size={34} />
            <SpeakButton lang={lang} text={q.word.text} itemId={q.word.itemId} />
          </View>
        </>
      ) : q.kind === 'word' ? (
        <>
          <Text style={styles.prompt}>How do you say this in {lang.name}?</Text>
          <View style={styles.promptCard}>
            <Text style={styles.english}>“{q.word.en}”</Text>
          </View>
        </>
      ) : (
        <>
          <Text style={styles.prompt}>Listen. Which one did you hear?</Text>
          <View style={[styles.promptCard, { paddingVertical: space.xl }]}>
            <SpeakButton lang={lang} text={q.word.text} itemId={q.word.itemId} size={88} tone="solid" />
            <Text style={styles.tapAgain}>Tap to hear it again</Text>
          </View>
        </>
      )}
      <View style={styles.options}>
        {q.kind === 'meaning'
          ? q.options.map((en) => <OptionButton key={en} label={en} mark={markFor(en)} onPress={() => pick(en)} />)
          : q.options.map((w: Word) => (
              <OptionButton key={w.itemId} label={w.text} sub={w.roman} rtl={lang.rtl} mark={markFor(w.itemId)} onPress={() => pick(w.itemId)} />
            ))}
      </View>
    </View>
  );
}

/** Tap a word, then its meaning, until every pair is matched. Right only if there were no wrong matches. */
export function MatchQuestion({ pairs, lang, onAnswer }: { pairs: Word[]; lang: Language; onAnswer: (right: boolean) => void }) {
  const styles = useStyles();
  const [left] = useState(() => shuffle(pairs));
  const [right] = useState(() => shuffle(pairs));
  const [selL, setSelL] = useState<string | null>(null);
  const [selR, setSelR] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<[string, string] | null>(null);
  const [mistakes, setMistakes] = useState(0);

  /** Called when one word and one meaning are both chosen. */
  function check(l: string, r: string) {
    if (l === r) {
      Haptics.selectionAsync().catch(() => undefined);
      const w = pairs.find((p) => p.itemId === l);
      if (w) say(lang, w.text, w.itemId).catch(() => undefined);
      const next = [...matched, l];
      setMatched(next);
      setSelL(null);
      setSelR(null);
      if (next.length === pairs.length) {
        feedback(mistakes === 0);
        onAnswer(mistakes === 0);
      }
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => undefined);
    setSelL(l);
    setSelR(r);
    setWrong([l, r]);
    setMistakes((m) => m + 1);
    setTimeout(() => {
      setWrong(null);
      setSelL(null);
      setSelR(null);
    }, 550);
  }

  function tapLeft(id: string) {
    if (wrong || matched.includes(id)) return;
    if (selR) check(id, selR);
    else setSelL(id);
  }

  function tapRight(id: string) {
    if (wrong || matched.includes(id)) return;
    if (selL) check(selL, id);
    else setSelR(id);
  }

  const mark = (id: string, side: 'l' | 'r'): Mark => {
    if (matched.includes(id)) return 'right';
    if (wrong && wrong[side === 'l' ? 0 : 1] === id) return 'wrong';
    return 'idle';
  };
  const selectedStyle = (id: string, side: 'l' | 'r') => ((side === 'l' ? selL : selR) === id ? styles.selected : null);

  return (
    <View style={styles.question}>
      <Text style={styles.prompt}>Match the pairs</Text>
      <View style={styles.columns}>
        <View style={styles.column}>
          {left.map((w) => (
            <View key={w.itemId} style={selectedStyle(w.itemId, 'l')}>
              <OptionButton compact label={w.text} sub={w.roman} rtl={lang.rtl} mark={mark(w.itemId, 'l')} onPress={() => tapLeft(w.itemId)} />
            </View>
          ))}
        </View>
        <View style={styles.column}>
          {right.map((w) => (
            <View key={w.itemId} style={selectedStyle(w.itemId, 'r')}>
              <OptionButton compact label={w.en} mark={mark(w.itemId, 'r')} onPress={() => tapRight(w.itemId)} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  question: { gap: space.lg },
  prompt: { fontSize: 22, fontWeight: '900', color: colors.text },
  promptCard: {
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  english: { fontSize: 26, fontWeight: '800', color: colors.text, textAlign: 'center' },
  tapAgain: { fontSize: 13, color: colors.faint },
  options: { gap: space.sm },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: 62,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderBottomWidth: 4,
  },
  optionCompact: { minHeight: 68, paddingHorizontal: space.md },
  optionText: { fontSize: 18, fontWeight: '700' },
  optionSub: { fontSize: 13, color: colors.muted, fontStyle: 'italic' },
  columns: { flexDirection: 'row', gap: space.sm },
  column: { flex: 1, gap: space.sm },
  selected: { borderRadius: radius.lg + 3, borderWidth: 3, borderColor: colors.info, margin: -3 },
}));
