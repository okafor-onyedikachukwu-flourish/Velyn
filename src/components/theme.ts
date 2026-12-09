/**
 * Velyn's look: violet and sunset orange, in a light and a dark set.
 *
 * Screens get their colours with `useColors()` and their styles with a sheet made by
 * `createStyles`, so everything changes together when the phone switches to dark mode.
 */
import { useMemo } from 'react';
import { StyleSheet, useColorScheme, type ImageStyle, type TextStyle, type ViewStyle } from 'react-native';

export const radius = { sm: 10, md: 14, lg: 20, xl: 26, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };

export const light = {
  dark: false,
  primary: '#7C3AED',
  primaryDark: '#5B21B6',
  primarySoft: '#F1EAFF',
  /** Text on a soft-primary background. */
  primaryText: '#5B21B6',
  accent: '#FF7A1A',
  accentSoft: '#FFF0E2',
  accentText: '#B4480A',
  gold: '#FFC531',
  goldSoft: '#FFF6DC',
  goldText: '#946200',
  flame: '#FF5A1F',
  bg: '#FAF7FF',
  card: '#FFFFFF',
  /** A second surface on top of a card (option rows, fields). */
  surface: '#F6F2FF',
  text: '#1E1533',
  muted: '#5D5473',
  faint: '#8B839E',
  border: '#E7E1F5',
  field: '#F6F2FF',
  success: '#0F9D58',
  successSoft: '#E4F6EC',
  danger: '#DC2626',
  dangerSoft: '#FDEAEA',
  warning: '#B4480A',
  warningSoft: '#FFF0E2',
  info: '#2563EB',
  infoSoft: '#E8F0FE',
  locked: '#CFC7E0',
  /** Text on top of primary, accent, gold or danger. */
  onColor: '#FFFFFF',
  /** The 3D "under edge" of buttons and path nodes. */
  shadowPrimary: '#5B21B6',
  shadowGold: '#C78F00',
  shadowLocked: '#B4AAC8',
};

export type Colors = typeof light;

export const dark: Colors = {
  dark: true,
  primary: '#A77DFF',
  primaryDark: '#C4A6FF',
  primarySoft: '#2A2142',
  primaryText: '#D9C7FF',
  accent: '#FF9145',
  accentSoft: '#3A2415',
  accentText: '#FFB783',
  gold: '#FFCE4D',
  goldSoft: '#3A2F12',
  goldText: '#FFD978',
  flame: '#FF7A45',
  bg: '#140F1F',
  card: '#1E1830',
  surface: '#2A2142',
  text: '#F4F1FA',
  muted: '#B4ABC8',
  faint: '#8B829F',
  border: '#332A4A',
  field: '#2A2142',
  success: '#4ADE80',
  successSoft: '#16301F',
  danger: '#FF7B72',
  dangerSoft: '#3A1A19',
  warning: '#FFB783',
  warningSoft: '#3A2415',
  info: '#7FA8FF',
  infoSoft: '#1B2440',
  locked: '#3E3458',
  onColor: '#1A1127',
  shadowPrimary: '#6B46C1',
  shadowGold: '#B88F1F',
  shadowLocked: '#2E2744',
};

/** The colours for the phone's current light or dark setting. */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? dark : light;
}

type NamedStyles = Record<string, ViewStyle | TextStyle | ImageStyle>;

/**
 * Makes a style sheet that knows about colours:
 *
 *   const useStyles = createStyles((c) => ({ card: { backgroundColor: c.card } }));
 *   ...
 *   const styles = useStyles();
 *
 * Each set is built once and kept, so switching to dark mode doesn't rebuild it every render.
 */
export function createStyles<T extends NamedStyles>(make: (c: Colors) => T) {
  const cache = new Map<boolean, T>();
  return function useStyles(): T {
    const c = useColors();
    return useMemo(() => {
      const hit = cache.get(c.dark);
      if (hit) return hit;
      const sheet = StyleSheet.create(make(c)) as T;
      cache.set(c.dark, sheet);
      return sheet;
    }, [c]);
  };
}
