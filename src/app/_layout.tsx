import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useColors } from '../components/theme';
import { ErrorView } from '../components/ui';
import { friendlyError } from '../lib/errors';
import { useAppState } from '../lib/store';

export default function RootLayout() {
  const colors = useColors();
  // Keep the screen behind the app the same colour, so no white flash shows in dark mode.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(colors.bg).catch(() => undefined);
  }, [colors]);
  return (
    <SafeAreaProvider>
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      <RootNavigator />
    </SafeAreaProvider>
  );
}

/** Shown if a screen crashes, so the learner sees a message instead of a blank screen. */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return <ErrorView message={friendlyError(error)} onRetry={retry} />;
}

function RootNavigator() {
  const colors = useColors();
  const ready = useAppState().setUpDone;
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text, fontWeight: '800' },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      {/* First open: pick a language and a daily goal, then straight to the app. */}
      <Stack.Protected guard={!ready}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="lesson/[unit]" options={{ headerShown: false, gestureEnabled: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="review" options={{ headerShown: false, gestureEnabled: false, animation: 'slide_from_bottom' }} />
        <Stack.Screen name="languages" options={{ title: 'Languages', presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
