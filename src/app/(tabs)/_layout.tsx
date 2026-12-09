import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useColors } from '../../components/theme';
import { dueItemIds } from '../../lib/progress';
import { useAppState } from '../../lib/store';

export default function TabsLayout() {
  const colors = useColors();
  // Room for the phone's own buttons or gesture bar under the tabs (the app draws edge to edge).
  const insets = useSafeAreaInsets();
  const s = useAppState();
  const due = s.current ? dueItemIds(s, s.current).length : 0;
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 62 + insets.bottom, paddingTop: 6, paddingBottom: insets.bottom + 6 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '800' },
        headerTitleStyle: { color: colors.text, fontWeight: '900', fontSize: 22 },
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colors.bg },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Learn',
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'school' : 'school-outline'} color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="cards"
        options={{
          title: 'Cards',
          tabBarBadge: due > 0 ? due : undefined,
          tabBarBadgeStyle: { backgroundColor: colors.accent, fontWeight: '800' },
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'albums' : 'albums-outline'} color={color as string} size={size} />,
        }}
      />
      <Tabs.Screen
        name="me"
        options={{
          title: 'Me',
          tabBarIcon: ({ color, size, focused }) => <Ionicons name={focused ? 'person-circle' : 'person-circle-outline'} color={color as string} size={size} />,
        }}
      />
    </Tabs>
  );
}
