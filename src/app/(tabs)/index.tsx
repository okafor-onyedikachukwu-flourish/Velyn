import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Animated, Easing, Pressable, ScrollView, Text, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SpeakButton } from '../../components/audio';
import { LanguageBadge, ProgressRing, StatPill, Stars } from '../../components/bits';
import { createStyles, radius, space, useColors } from '../../components/theme';
import { UpdateBanner } from '../../components/UpdateBanner';
import type { IconName } from '../../components/ui';
import { getLanguage, LANGUAGES, proverbOfTheDay, UNITS, type Language, type Unit } from '../../content';
import { currentStreak, langProgress, todayXp, totalXp, unitStatus, type UnitStatus } from '../../lib/progress';
import { useAppState } from '../../lib/store';

/** Zig-zag positions for the unit path, repeating. */
const OFFSETS = [0, 64, 0, -64];

export default function Learn() {
  const styles = useStyles();
  const colors = useColors();
  const s = useAppState();
  const insets = useSafeAreaInsets();
  const lang = getLanguage(s.current ?? '') ?? LANGUAGES[0];
  const streak = currentStreak(s);
  const today = todayXp(s);
  const goalMet = today >= s.dailyGoal;
  const proverb = proverbOfTheDay(lang.code);
  const statuses = UNITS.map((_, i) => unitStatus(s, lang.code, i));
  const nextIndex = statuses.findIndex((st) => st === 'ready');
  const progress = langProgress(s, lang.code);
  const nextUnit = nextIndex >= 0 ? UNITS[nextIndex] : null;
  const started = !!progress.units[UNITS[0].id]?.plays;

  // Scroll the path so the unit to do next is in view when the screen opens.
  const scroller = useRef<ScrollViewInstance>(null);
  const nextY = useRef(0);
  useEffect(() => {
    const t = setTimeout(() => {
      if (nextY.current > 0) scroller.current?.scrollTo({ y: Math.max(0, nextY.current - 260), animated: true });
    }, 450);
    return () => clearTimeout(t);
  }, [lang.code, nextIndex]);

  function openNext() {
    if (nextUnit) router.push({ pathname: '/lesson/[unit]', params: { unit: nextUnit.id } });
  }

  return (
    <ScrollView ref={scroller} contentContainerStyle={[styles.page, { paddingTop: insets.top + space.md }]}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.push('/languages')} style={styles.langChip} accessibilityLabel={`Learning ${lang.name}. Change language`}>
          <LanguageBadge lang={lang} size={30} />
          <Text style={styles.langName} numberOfLines={1}>
            {lang.name}
          </Text>
          <Ionicons name="chevron-down" size={16} color={colors.muted} />
        </Pressable>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <StatPill icon="flame" value={streak} color={streak > 0 ? colors.flame : colors.faint} onPress={() => router.push('/me')} />
          <StatPill icon="diamond" value={totalXp(s)} color={colors.gold} onPress={() => router.push('/me')} />
        </View>
      </View>

      <UpdateBanner />

      <View style={styles.goalCard}>
        <ProgressRing value={today / s.dailyGoal} size={72} stroke={9} color={goalMet ? colors.success : colors.gold}>
          <Ionicons name={goalMet ? 'checkmark' : 'flame'} size={28} color={goalMet ? colors.success : colors.flame} />
        </ProgressRing>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.goalTitle}>{goalMet ? 'Daily goal done!' : "Today's goal"}</Text>
          <Text style={styles.goalText}>
            {Math.min(today, s.dailyGoal)} / {s.dailyGoal} XP
            {streak > 0 ? ` · ${streak}-day streak` : ''}
          </Text>
          <Text style={styles.goalHint}>
            {goalMet
              ? 'Come back tomorrow to keep your streak.'
              : today > 0
                ? `${s.dailyGoal - today} XP to go — a lesson or some flashcards will do it.`
                : streak > 0
                  ? 'Keep your streak alive — learn a little today.'
                  : 'Finish a lesson to start a streak.'}
          </Text>
        </View>
      </View>

      {nextUnit ? (
        <Pressable
          onPress={openNext}
          accessibilityRole="button"
          accessibilityLabel={`${started ? 'Continue' : 'Start'}: ${nextUnit.title}`}
          style={({ pressed }) => [styles.continueCard, pressed && styles.continuePressed]}
        >
          <View style={styles.continueIcon}>
            <Ionicons name={nextUnit.icon as IconName} size={26} color={colors.onColor} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.continueKicker}>{started ? 'CONTINUE' : 'START HERE'}</Text>
            <Text style={styles.continueTitle}>{nextUnit.title}</Text>
            <Text style={styles.continueSub}>
              {nextUnit.items.length} words · about 3 minutes
            </Text>
          </View>
          <Ionicons name="play-circle" size={40} color={colors.primary} />
        </Pressable>
      ) : null}

      {proverb ? <ProverbCard lang={lang} proverb={proverb} /> : null}

      <Text style={styles.pathTitle}>Your {lang.name} path</Text>
      <View style={styles.path}>
        {UNITS.map((unit, i) => (
          <View
            key={unit.id}
            onLayout={(e) => {
              if (i === nextIndex) nextY.current = e.nativeEvent.layout.y;
            }}
          >
            <UnitNode
              unit={unit}
              index={i}
              status={statuses[i]}
              stars={progress.units[unit.id]?.stars ?? 0}
              isNext={i === nextIndex}
              offset={OFFSETS[i % OFFSETS.length]}
            />
          </View>
        ))}
        <View style={styles.trophy}>
          <Ionicons name="trophy" size={34} color={statuses.every((st) => st === 'done') ? colors.gold : colors.locked} />
          <Text style={styles.trophyText}>
            {statuses.every((st) => st === 'done') ? `You finished the ${lang.name} course!` : 'Finish every unit to win the trophy'}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

function ProverbCard({ lang, proverb }: { lang: Language; proverb: NonNullable<ReturnType<typeof proverbOfTheDay>> }) {
  const styles = useStyles();
  const colors = useColors();
  return (
    <View style={styles.proverb}>
      <View style={styles.proverbHead}>
        <Ionicons name="sparkles" size={16} color={colors.accentText} />
        <Text style={styles.proverbLabel}>Proverb of the day</Text>
        <View style={{ flex: 1 }} />
        <SpeakButton lang={lang} text={proverb.text} size={36} />
      </View>
      <Text style={[styles.proverbText, lang.rtl && { writingDirection: 'rtl' }]}>{proverb.text}</Text>
      {proverb.roman ? <Text style={styles.proverbRoman}>{proverb.roman}</Text> : null}
      <Text style={styles.proverbLiteral}>“{proverb.literal}”</Text>
      <Text style={styles.proverbMeaning}>{proverb.meaning}</Text>
    </View>
  );
}

function UnitNode({
  unit,
  index,
  status,
  stars,
  isNext,
  offset,
}: {
  unit: Unit;
  index: number;
  status: UnitStatus;
  stars: number;
  isNext: boolean;
  offset: number;
}) {
  const styles = useStyles();
  const colors = useColors();
  const [bounce] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (!isNext) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, duration: 700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [isNext, bounce]);

  const bg = status === 'done' ? colors.gold : status === 'ready' ? colors.primary : colors.locked;
  const shadow = status === 'done' ? colors.shadowGold : status === 'ready' ? colors.shadowPrimary : colors.shadowLocked;
  const icon: IconName = status === 'locked' ? 'lock-closed' : (unit.icon as IconName);

  function open() {
    if (status === 'locked') {
      Alert.alert('Locked for now', `Finish “${UNITS[index - 1]?.title}” to open “${unit.title}”.`);
      return;
    }
    router.push({ pathname: '/lesson/[unit]', params: { unit: unit.id } });
  }

  const translateY = bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });
  return (
    <View style={[styles.nodeWrap, { transform: [{ translateX: offset }] }]}>
      {isNext ? (
        <Animated.View style={[styles.startBubble, { transform: [{ translateY }] }]}>
          <Text style={styles.startText}>{stars || status === 'done' ? 'PRACTISE' : 'START'}</Text>
          <View style={styles.startTail} />
        </Animated.View>
      ) : null}
      <Pressable
        onPress={open}
        accessibilityRole="button"
        accessibilityLabel={`${unit.title}, ${status === 'locked' ? 'locked' : status === 'done' ? `${stars} stars` : 'ready'}`}
        style={({ pressed }) => [styles.node, { backgroundColor: bg, borderBottomColor: shadow }, pressed && styles.nodePressed]}
      >
        <Ionicons name={icon} size={32} color={colors.onColor} />
      </Pressable>
      <Text style={[styles.nodeTitle, status === 'locked' && { color: colors.faint }]}>{unit.title}</Text>
      {status === 'done' ? <Stars count={stars} size={14} /> : <Text style={styles.nodeSub}>{unit.items.length} words</Text>}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  page: { padding: space.lg, paddingBottom: 48 },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm, marginBottom: space.lg },
  langChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: 4,
    paddingRight: space.md,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    flexShrink: 1,
  },
  langName: { fontSize: 16, fontWeight: '800', color: colors.text, flexShrink: 1 },
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: space.md,
  },
  continueCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.primary,
    borderBottomWidth: 5,
    borderBottomColor: colors.shadowPrimary,
    marginBottom: space.md,
  },
  continuePressed: { borderBottomWidth: 2, marginTop: 3, opacity: 0.95 },
  continueIcon: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  continueKicker: { fontSize: 12, fontWeight: '900', color: colors.primary, letterSpacing: 1 },
  continueTitle: { fontSize: 20, fontWeight: '900', color: colors.text },
  continueSub: { fontSize: 13, color: colors.muted },
  goalTitle: { fontSize: 18, fontWeight: '900', color: colors.text },
  goalText: { fontSize: 15, fontWeight: '700', color: colors.accentText },
  goalHint: { fontSize: 13, color: colors.muted },
  proverb: {
    padding: space.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.accentSoft,
    gap: 4,
    marginBottom: space.md,
  },
  proverbHead: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: space.xs },
  proverbLabel: { fontSize: 13, fontWeight: '800', color: colors.accentText, textTransform: 'uppercase', letterSpacing: 0.6 },
  proverbText: { fontSize: 20, lineHeight: 27, fontWeight: '800', color: colors.text },
  proverbRoman: { fontSize: 14, fontStyle: 'italic', color: colors.muted },
  proverbLiteral: { fontSize: 15, color: colors.text, marginTop: space.xs },
  proverbMeaning: { fontSize: 14, color: colors.muted },
  pathTitle: { fontSize: 20, fontWeight: '900', color: colors.text, marginTop: space.lg, marginBottom: space.md },
  path: { alignItems: 'center', gap: space.lg },
  nodeWrap: { alignItems: 'center', gap: 4 },
  node: {
    width: 84,
    height: 80,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 6,
  },
  nodePressed: { borderBottomWidth: 2, marginTop: 4, height: 76 },
  nodeTitle: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 4 },
  nodeSub: { fontSize: 12, color: colors.faint },
  startBubble: {
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: 6,
    marginBottom: 6,
  },
  startText: { fontSize: 13, fontWeight: '900', color: colors.primary, letterSpacing: 1 },
  startTail: {
    position: 'absolute',
    bottom: -7,
    alignSelf: 'center',
    width: 12,
    height: 12,
    backgroundColor: colors.card,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.border,
    transform: [{ rotate: '45deg' }],
  },
  trophy: { alignItems: 'center', gap: 4, marginTop: space.md, paddingHorizontal: space.xl },
  trophyText: { fontSize: 14, color: colors.muted, textAlign: 'center' },
}));
