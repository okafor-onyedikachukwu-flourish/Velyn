import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { SpeakButton } from '../../components/audio';
import { TargetText } from '../../components/bits';
import { createStyles, radius, space, useColors } from '../../components/theme';
import { Button, EmptyState, Group, Screen, SectionTitle } from '../../components/ui';
import { getLanguage, getWord, LANGUAGES, UNITS } from '../../content';
import { dueItemIds, langProgress, learnedItemIds } from '../../lib/progress';
import { useAppState } from '../../lib/store';

const BOX_NAMES = ['New', 'Learning', 'Getting there', 'Strong', 'Mastered'];

/** Flashcards: words come back just before you'd forget them. */
export default function Cards() {
  const styles = useStyles();
  const colors = useColors();
  const s = useAppState();
  const lang = getLanguage(s.current ?? '') ?? LANGUAGES[0];
  const due = dueItemIds(s, lang.code);
  const learned = learnedItemIds(s, lang.code);
  const cards = langProgress(s, lang.code).cards;

  if (learned.length === 0) {
    return (
      <Screen>
        <EmptyState
          icon="albums-outline"
          title="No flashcards yet"
          text={`Finish your first ${lang.name} lesson and its words will show up here for quick reviews.`}
          action={<Button title="Go to lessons" icon="school-outline" onPress={() => router.navigate('/')} />}
        />
      </Screen>
    );
  }

  const mastered = learned.filter((id) => cards[id].box >= 4).length;
  return (
    <Screen>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <Ionicons name={due.length ? 'albums' : 'checkmark-done'} size={30} color={colors.onColor} />
        </View>
        <Text style={styles.heroNumber}>{due.length}</Text>
        <Text style={styles.heroLabel}>{due.length === 1 ? 'card to review' : 'cards to review'}</Text>
        <Text style={styles.heroHint}>
          {due.length ? 'Each card you review earns 1 XP.' : "You're all caught up! Practise anyway to stay sharp."}
        </Text>
        <View style={{ alignSelf: 'stretch', gap: space.sm, marginTop: space.md }}>
          {due.length ? (
            <Button title="Review now" icon="play" onPress={() => router.push('/review')} />
          ) : (
            <Button title="Practise anyway" icon="shuffle" variant="secondary" onPress={() => router.push({ pathname: '/review', params: { mode: 'practice' } })} />
          )}
        </View>
      </View>

      <View style={styles.statsRow}>
        <Stat value={learned.length} label="words learned" />
        <Stat value={mastered} label="words strong" />
      </View>

      {UNITS.map((unit) => {
        const ids = unit.items.map((i) => i.id).filter((id) => cards[id]);
        if (!ids.length) return null;
        return (
          <View key={unit.id}>
            <SectionTitle>{unit.title}</SectionTitle>
            <Group>
              {ids.map((id) => {
                const w = getWord(lang.code, id);
                return (
                  <View key={id} style={styles.row}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <TargetText lang={lang} word={w} size={18} align="left" />
                      <Text style={styles.en}>
                        {w.en} · <Text style={styles.box}>{BOX_NAMES[cards[id].box - 1]}</Text>
                      </Text>
                    </View>
                    <SpeakButton lang={lang} text={w.text} itemId={id} size={38} />
                  </View>
                );
              })}
            </Group>
          </View>
        );
      })}
    </Screen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  hero: {
    alignItems: 'center',
    padding: space.xl,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  heroIcon: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-6deg' }],
    marginBottom: space.sm,
  },
  heroNumber: { fontSize: 48, fontWeight: '900', color: colors.text },
  heroLabel: { fontSize: 16, fontWeight: '700', color: colors.muted, marginTop: -4 },
  heroHint: { fontSize: 14, color: colors.faint, textAlign: 'center', marginTop: space.sm },
  statsRow: { flexDirection: 'row', gap: space.md, marginTop: space.md },
  stat: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.primarySoft,
  },
  statValue: { fontSize: 24, fontWeight: '900', color: colors.primaryDark },
  statLabel: { fontSize: 13, color: colors.primaryDark },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: 12, paddingHorizontal: space.lg },
  en: { fontSize: 14, color: colors.muted },
  box: { color: colors.primary, fontWeight: '700' },
}));
