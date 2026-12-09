import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LanguageBadge } from '../components/bits';
import { HeroGreetings } from '../components/HeroGreetings';
import { LanguageList } from '../components/LanguageList';
import { Logo } from '../components/Logo';
import { createStyles, radius, space, useColors } from '../components/theme';
import { Button } from '../components/ui';
import { getLanguage, type Language } from '../content';
import { DAILY_GOALS, finishSetup } from '../lib/progress';

type Step = 'intro' | 'language' | 'goal';

/** First open only: say hello, pick a language, pick a daily goal. */
export default function Welcome() {
  const styles = useStyles();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<Step>('intro');
  const [lang, setLang] = useState<Language | null>(null);
  const [goal, setGoal] = useState(20);

  if (step === 'intro') {
    return (
      <View style={[styles.page, { paddingTop: insets.top + space.xl, paddingBottom: insets.bottom + space.xl }]}>
        <View style={styles.brandRow}>
          <Logo size={40} />
          <Text style={styles.brand}>Velyn</Text>
        </View>
        <HeroGreetings />
        <View style={{ gap: space.sm }}>
          <Text style={styles.title}>Say hello to the world</Text>
          <Text style={styles.subtitle}>
            Learn any of 50 languages — from Igbo and Yoruba to French and Japanese — in a few fun minutes a day.
          </Text>
        </View>
        <Button title="Get started" icon="arrow-forward" onPress={() => setStep('language')} />
      </View>
    );
  }

  if (step === 'language') {
    return (
      <View style={[styles.flex, { paddingTop: insets.top }]}>
        <Header onBack={() => setStep('intro')} title="What do you want to learn?" step={1} />
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 48 }]} keyboardShouldPersistTaps="handled">
          <LanguageList
            selected={lang?.code}
            onPick={(l) => {
              setLang(l);
              setStep('goal');
            }}
          />
        </ScrollView>
      </View>
    );
  }

  const chosen = lang ? getLanguage(lang.code) : undefined;
  return (
    <View style={[styles.flex, { paddingTop: insets.top }]}>
      <Header onBack={() => setStep('language')} title="Pick a daily goal" step={2} />
      <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 48 }]}>
        {chosen ? (
          <View style={styles.chosen}>
            <LanguageBadge lang={chosen} size={44} />
            <Text style={styles.chosenText}>
              Great choice! You’re learning <Text style={{ fontWeight: '800', color: colors.text }}>{chosen.name}</Text>.
            </Text>
          </View>
        ) : null}
        <Text style={styles.subtitle}>Earn XP in lessons and flashcards. Reach your goal each day to grow your streak.</Text>
        <View style={{ gap: space.sm, marginVertical: space.lg }}>
          {DAILY_GOALS.map((g) => {
            const on = g.xp === goal;
            return (
              <Pressable
                key={g.xp}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => setGoal(g.xp)}
                style={[styles.goal, on && styles.goalOn]}
              >
                <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? colors.primary : colors.faint} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.goalTitle}>{g.label}</Text>
                  <Text style={styles.goalHint}>{g.hint}</Text>
                </View>
                <Text style={[styles.goalXp, on && { color: colors.primary }]}>{g.xp} XP</Text>
              </Pressable>
            );
          })}
        </View>
        <Button title="Start learning" icon="rocket-outline" disabled={!lang} onPress={() => lang && finishSetup(lang.code, goal)} />
      </ScrollView>
    </View>
  );
}

function Header({ title, step, onBack }: { title: string; step: number; onBack: () => void }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.header}>
      <Pressable onPress={onBack} hitSlop={10} accessibilityLabel="Back" style={styles.back}>
        <Ionicons name="arrow-back" size={22} color={colors.text} />
      </Pressable>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepText}>Step {step} of 2</Text>
        <Text style={styles.headerTitle}>{title}</Text>
      </View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  flex: { flex: 1, backgroundColor: colors.bg },
  page: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.xl, justifyContent: 'space-between' },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'center' },
  brand: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.5 },
  title: { fontSize: 30, fontWeight: '900', color: colors.text, textAlign: 'center', letterSpacing: -0.5 },
  subtitle: { fontSize: 16, lineHeight: 23, color: colors.muted, textAlign: 'center' },
  scroll: { padding: space.lg },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  back: { width: 40, height: 40, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  stepText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  headerTitle: { fontSize: 22, fontWeight: '900', color: colors.text },
  chosen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
    marginBottom: space.lg,
  },
  chosenText: { flex: 1, fontSize: 16, color: colors.muted },
  goal: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
  },
  goalOn: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  goalTitle: { fontSize: 17, fontWeight: '800', color: colors.text },
  goalHint: { fontSize: 14, color: colors.muted },
  goalXp: { fontSize: 16, fontWeight: '800', color: colors.muted },
}));
