import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text } from 'react-native';
import { LanguageBadge } from '../components/bits';
import { LanguageList } from '../components/LanguageList';
import { createStyles, space, useColors } from '../components/theme';
import { Group, ListRow, Screen, SectionTitle } from '../components/ui';
import { getLanguage } from '../content';
import { chooseLanguage, langProgress } from '../lib/progress';
import { useAppState } from '../lib/store';

/** Switch between the languages you're learning, or start a new one. */
export default function Languages() {
  const styles = useStyles();
  const colors = useColors();
  const s = useAppState();
  const mine = s.languages.map(getLanguage).filter((l) => !!l);

  function pick(code: string) {
    chooseLanguage(code);
    router.back();
  }

  return (
    <Screen>
      <SectionTitle>Your languages</SectionTitle>
      <Group>
        {mine.map((l) => {
          const done = Object.keys(langProgress(s, l.code).units).length;
          return (
            <ListRow
              key={l.code}
              title={l.name}
              subtitle={`${l.native} · ${done} of 8 units done`}
              right={
                <>
                  <LanguageBadge lang={l} size={32} />
                  {s.current === l.code ? <Ionicons name="checkmark-circle" size={22} color={colors.primary} /> : null}
                </>
              }
              onPress={() => pick(l.code)}
            />
          );
        })}
      </Group>
      <SectionTitle>Add a language</SectionTitle>
      <Text style={styles.hint}>Each language keeps its own progress. Your streak and XP count across all of them.</Text>
      <LanguageList exclude={s.languages} onPick={(l) => pick(l.code)} />
    </Screen>
  );
}

const useStyles = createStyles((colors) => ({
  hint: { fontSize: 14, color: colors.muted, marginBottom: space.md },
}));
