import { Ionicons } from '@expo/vector-icons';
import * as Application from 'expo-application';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { openVoiceSettings } from '../../components/audio';
import { LanguageBadge } from '../../components/bits';
import { createStyles, radius, space, useColors } from '../../components/theme';
import { Banner, Button, Chip, confirm, Group, ListRow, Screen, SectionTitle } from '../../components/ui';
import { getLanguage, LANGUAGES } from '../../content';
import { weekday } from '../../lib/dates';
import { restoreBackup, saveBackup } from '../../lib/backup';
import { friendlyError } from '../../lib/errors';
import { currentStreak, DAILY_GOALS, learnedItemIds, recentXp, setDailyGoal, totalXp } from '../../lib/progress';
import { useHasVoice } from '../../lib/speech';
import { useAppState } from '../../lib/store';
import { checkForUpdate, downloadAndInstall } from '../../lib/updates';

const REPO = 'https://github.com/okafor-onyedikachukwu-flourish/velyn';

export default function Me() {
  const styles = useStyles();
  const colors = useColors();
  const s = useAppState();
  const lang = getLanguage(s.current ?? '') ?? LANGUAGES[0];
  const hasVoice = useHasVoice(lang);
  const week = recentXp(s, 7);
  const top = Math.max(s.dailyGoal, ...week.map((d) => d.xp));
  const words = s.languages.reduce((n, code) => n + learnedItemIds(s, code).length, 0);
  const recordings = Object.keys(s.recordings).filter((k) => k.startsWith(`${lang.code}/`)).length;
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState<'save' | 'restore' | null>(null);

  async function backUp() {
    setBusy('save');
    try {
      const { shared, name } = await saveBackup();
      if (!shared) Alert.alert('Backup saved', `Your progress was saved as ${name} in the app's files.`);
    } catch (e) {
      Alert.alert("Couldn't save the backup", friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  async function restore() {
    if (!(await confirm('Restore a backup?', 'Your progress on this phone will be replaced by whatever is in the backup file. Your voice recordings are kept.', 'Choose file'))) return;
    setBusy('restore');
    try {
      const done = await restoreBackup();
      if (done) {
        Alert.alert(
          'Progress restored',
          `Your backup${done.savedOn ? ` from ${done.savedOn}` : ''} is back${done.languages ? `, with ${done.languages} language${done.languages === 1 ? '' : 's'}` : ''}.`,
        );
      }
    } catch (e) {
      Alert.alert("Couldn't restore", friendlyError(e));
    } finally {
      setBusy(null);
    }
  }

  function suggestFix() {
    const title = `Fix in ${lang.name}: `;
    const body = `Language: ${lang.name} (${lang.code})\nWord or phrase (English):\nWhat Velyn shows:\nWhat it should be:\nHow do you know? (e.g. I'm a native speaker)\n`;
    WebBrowser.openBrowserAsync(`${REPO}/issues/new?title=${encodeURIComponent(title)}&body=${encodeURIComponent(body)}`).catch(() => undefined);
  }

  async function update() {
    setChecking(true);
    try {
      const u = await checkForUpdate(true);
      if (!u) Alert.alert("You're up to date", 'This is the newest version of Velyn.');
      else
        Alert.alert('Update available', `Build ${u.build} (${u.sizeMb} MB) is ready.`, [
          { text: 'Later', style: 'cancel' },
          { text: 'Update now', onPress: () => downloadAndInstall(u, () => undefined).catch((e) => Alert.alert("Couldn't update", friendlyError(e))) },
        ]);
    } catch (e) {
      Alert.alert("Couldn't check", friendlyError(e));
    } finally {
      setChecking(false);
    }
  }

  return (
    <Screen>
      <View style={styles.grid}>
        <Tile icon="flame" color={colors.flame} value={currentStreak(s)} label="day streak" />
        <Tile icon="trophy" color={colors.gold} value={s.bestStreak} label="best streak" />
        <Tile icon="diamond" color={colors.info} value={totalXp(s)} label="total XP" />
        <Tile icon="book" color={colors.primary} value={words} label="words learned" />
      </View>

      <SectionTitle>This week</SectionTitle>
      <View style={styles.chart}>
        {week.map((d) => {
          const met = d.xp >= s.dailyGoal;
          return (
            <View key={d.day} style={styles.barCol}>
              <Text style={styles.barValue}>{d.xp || ''}</Text>
              <View style={styles.barTrack}>
                <View style={[styles.bar, { height: `${Math.round((d.xp / top) * 100)}%`, backgroundColor: met ? colors.primary : colors.gold }]} />
              </View>
              <Text style={styles.barLabel}>{weekday(d.day)}</Text>
            </View>
          );
        })}
      </View>

      <SectionTitle>Daily goal</SectionTitle>
      <View style={styles.chips}>
        {DAILY_GOALS.map((g) => (
          <Chip key={g.xp} label={`${g.label} · ${g.xp} XP`} selected={s.dailyGoal === g.xp} onPress={() => setDailyGoal(g.xp)} />
        ))}
      </View>

      <SectionTitle>Languages</SectionTitle>
      <Group>
        <ListRow
          title={lang.name}
          subtitle={`Learning now · ${s.languages.length} language${s.languages.length === 1 ? '' : 's'} started`}
          right={<LanguageBadge lang={lang} size={32} />}
          onPress={() => router.push('/languages')}
        />
      </Group>

      <SectionTitle>Voice</SectionTitle>
      <Banner
        tone={hasVoice ? 'success' : 'info'}
        icon={hasVoice ? 'volume-high-outline' : 'mic-outline'}
        title={hasVoice === null ? 'Checking voices…' : hasVoice ? `This phone can speak ${lang.name}` : `No ${lang.name} voice on this phone`}
        text={
          hasVoice
            ? `You've also recorded ${recordings} word${recordings === 1 ? '' : 's'} in your own voice.`
            : `Record words yourself with the mic button in lessons — ask a ${lang.name} speaker to help! You can also look for a voice in your phone's text-to-speech settings. (${recordings} recorded so far.)`
        }
        action={<Button small variant="secondary" icon="settings-outline" title="Voice settings" onPress={openVoiceSettings} />}
      />

      <SectionTitle>Backup</SectionTitle>
      <Group>
        <ListRow
          icon="save-outline"
          title={busy === 'save' ? 'Saving…' : 'Save a backup'}
          subtitle="Keep your streak, XP and flashcards in a file"
          onPress={busy ? undefined : backUp}
        />
        <ListRow
          icon="download-outline"
          title={busy === 'restore' ? 'Restoring…' : 'Restore from a backup'}
          subtitle="Put a saved backup back on this phone"
          onPress={busy ? undefined : restore}
        />
      </Group>
      <Text style={styles.note}>Velyn has no account, so a backup is how your progress moves to a new phone. Voice recordings stay on this phone.</Text>

      <SectionTitle>About</SectionTitle>
      <Banner
        tone="warning"
        icon="chatbubbles-outline"
        title="Spotted a mistake?"
        text="Velyn's lessons were written with the help of AI, so some words may be wrong — especially in less widely spoken languages. Native speakers can help fix them."
        action={<Button small variant="secondary" icon="create-outline" title="Suggest a fix" onPress={suggestFix} />}
      />
      <View style={{ height: space.md }} />
      <Group>
        <ListRow
          icon="information-circle-outline"
          title={`Velyn ${Application.nativeApplicationVersion ?? ''}`}
          subtitle={`Build ${Application.nativeBuildVersion ?? 'dev'} · 50 languages · 8 units each`}
        />
        <ListRow icon="cloud-download-outline" title={checking ? 'Checking…' : 'Check for updates'} onPress={checking ? undefined : update} />
        <ListRow icon="logo-github" title="Velyn on GitHub" onPress={() => WebBrowser.openBrowserAsync(REPO).catch(() => undefined)} />
      </Group>
    </Screen>
  );
}

function Tile({ icon, color, value, label }: { icon: 'flame' | 'trophy' | 'diamond' | 'book'; color: string; value: number; label: string }) {
  const styles = useStyles();
  return (
    <View style={styles.tile}>
      <Ionicons name={icon} size={22} color={color} />
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 2,
  },
  tileValue: { fontSize: 26, fontWeight: '900', color: colors.text, marginTop: space.xs },
  tileLabel: { fontSize: 13, color: colors.muted },
  chart: {
    flexDirection: 'row',
    gap: space.sm,
    padding: space.lg,
    height: 190,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barValue: { fontSize: 11, fontWeight: '700', color: colors.muted, height: 14 },
  barTrack: { flex: 1, width: '70%', justifyContent: 'flex-end', borderRadius: 8, backgroundColor: colors.field, overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8 },
  barLabel: { fontSize: 11, color: colors.faint, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  note: { fontSize: 13, color: colors.faint, marginTop: space.sm, lineHeight: 18 },
}));
