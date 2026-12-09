/** Small pieces shared by several screens. */
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import type { Language, Word } from '../content';
import { colors, radius, space } from './theme';

const BADGE_COLORS = ['#0E7C66', '#E0663A', '#2563EB', '#9333EA', '#C2410C', '#0F766E', '#BE185D', '#4D7C0F', '#B45309', '#1D4ED8'];

/** A coloured tile with the language code, used instead of flags (a language isn't a country). */
export function LanguageBadge({ lang, size = 40 }: { lang: Language; size?: number }) {
  let hash = 0;
  for (const ch of lang.code) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size * 0.32, backgroundColor: BADGE_COLORS[hash % BADGE_COLORS.length] }]}>
      <Text style={[styles.badgeText, { fontSize: size * (lang.code.length > 2 ? 0.3 : 0.36) }]}>{lang.code.toUpperCase()}</Text>
    </View>
  );
}

/** A word in the language being learned, with its romanization underneath when it has one. */
export function TargetText({
  lang,
  word,
  size = 32,
  align = 'center',
  style,
}: {
  lang: Language;
  word: Pick<Word, 'text' | 'roman'>;
  size?: number;
  align?: 'center' | 'left';
  style?: StyleProp<TextStyle>;
}) {
  return (
    <View style={{ alignItems: align === 'center' ? 'center' : 'flex-start', gap: 2 }}>
      <Text
        style={[
          { fontSize: size, lineHeight: size * 1.3, fontWeight: '800', color: colors.text, textAlign: align },
          lang.rtl && { writingDirection: 'rtl' },
          style,
        ]}
      >
        {word.text}
      </Text>
      {word.roman ? (
        <Text style={{ fontSize: Math.max(13, size * 0.45), color: colors.muted, fontStyle: 'italic', textAlign: align }}>{word.roman}</Text>
      ) : null}
    </View>
  );
}

/** A ring that fills up as today's XP gets closer to the daily goal. */
export function ProgressRing({ value, size = 64, stroke = 8, color = colors.gold, children }: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: React.ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.border} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - v)}
          strokeLinecap="round"
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      {children}
    </View>
  );
}

export function Stars({ count, size = 16 }: { count: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 2 }}>
      {[1, 2, 3].map((i) => (
        <Ionicons key={i} name={i <= count ? 'star' : 'star-outline'} size={size} color={i <= count ? colors.gold : colors.locked} />
      ))}
    </View>
  );
}

/** Streak flame or XP gem with a number, for headers. */
export function StatPill({ icon, value, color, onPress }: { icon: 'flame' | 'diamond'; value: number; color: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.pill} accessibilityLabel={`${value} ${icon === 'flame' ? 'day streak' : 'XP'}`}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={[styles.pillText, { color }]}>{value}</Text>
    </Pressable>
  );
}

export function ProgressBar({ value, color = colors.primary }: { value: number; color?: string }) {
  return (
    <View style={styles.track}>
      <View style={[styles.fill, { width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#FFFFFF', fontWeight: '900', letterSpacing: 0.5 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: space.md,
    height: 36,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pillText: { fontSize: 15, fontWeight: '800' },
  track: { flex: 1, height: 14, borderRadius: radius.pill, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: radius.pill },
});
