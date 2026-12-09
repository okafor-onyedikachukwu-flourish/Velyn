import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGUAGES, type Language } from '../content';
import { LanguageBadge } from './bits';
import { createStyles, radius, space, useColors } from './theme';
import { Input } from './ui';

const REGIONS: Language['region'][] = ['Nigeria', 'Africa', 'Europe', 'Asia', 'Middle East', 'Americas'];

/** Searchable list of every language, grouped by where it's spoken. */
export function LanguageList({
  onPick,
  exclude = [],
  selected,
}: {
  onPick: (lang: Language) => void;
  exclude?: string[];
  selected?: string | null;
}) {
  const styles = useStyles();
  const colors = useColors();
  const [query, setQuery] = useState('');
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const shown = LANGUAGES.filter(
      (l) => !exclude.includes(l.code) && (!q || l.name.toLowerCase().includes(q) || l.native.toLowerCase().includes(q)),
    );
    return REGIONS.map((region) => ({ region, langs: shown.filter((l) => l.region === region) })).filter((g) => g.langs.length);
  }, [query, exclude]);

  return (
    <View style={{ gap: space.md }}>
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.faint} />
        <Input
          value={query}
          onChangeText={setQuery}
          placeholder="Search 50 languages"
          autoCorrect={false}
          style={styles.searchInput}
        />
      </View>
      {groups.length === 0 ? <Text style={styles.none}>No language matches “{query}”.</Text> : null}
      {groups.map((g) => (
        <View key={g.region} style={{ gap: space.sm }}>
          <Text style={styles.region}>{g.region === 'Nigeria' ? 'Nigerian languages' : g.region}</Text>
          <View style={styles.grid}>
            {g.langs.map((l) => {
              const isSelected = selected === l.code;
              return (
                <Pressable
                  key={l.code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => onPick(l)}
                  style={({ pressed }) => [styles.tile, isSelected && styles.tileSelected, pressed && { transform: [{ scale: 0.97 }] }]}
                >
                  <LanguageBadge lang={l} size={38} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.name} numberOfLines={1}>
                      {l.name}
                    </Text>
                    <Text style={styles.native} numberOfLines={1}>
                      {l.native}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingLeft: space.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, borderWidth: 0, backgroundColor: 'transparent', paddingLeft: 0 },
  region: { fontSize: 13, fontWeight: '800', color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.6, marginTop: space.sm },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  tile: {
    flexBasis: '48%',
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    padding: space.sm,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
  },
  tileSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  name: { fontSize: 15, fontWeight: '700', color: colors.text },
  native: { fontSize: 13, color: colors.muted },
  none: { fontSize: 15, color: colors.muted, textAlign: 'center', paddingVertical: space.xl },
}));
