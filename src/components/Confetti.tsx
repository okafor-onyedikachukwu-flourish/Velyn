import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useColors } from './theme';

/** A short, quiet burst of paper when a lesson is finished. It falls once and stops. */
export function Confetti({ count = 18 }: { count?: number }) {
  const colors = useColors();
  const { width } = useWindowDimensions();
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      key: i,
      x: Math.random() * 0.9 + 0.05,
      delay: Math.random() * 500,
      spin: Math.random() > 0.5 ? 1 : -1,
      size: 7 + Math.random() * 6,
      t: new Animated.Value(0),
    })),
  );

  useEffect(() => {
    Animated.stagger(
      40,
      pieces.map((p) =>
        Animated.timing(p.t, { toValue: 1, duration: 1900, delay: p.delay, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ),
    ).start();
  }, [pieces]);

  const palette = [colors.primary, colors.accent, colors.gold, colors.success];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p) => (
        <Animated.View
          key={p.key}
          style={{
            position: 'absolute',
            top: -20,
            left: p.x * width,
            width: p.size,
            height: p.size * 1.6,
            borderRadius: 2,
            backgroundColor: palette[p.key % palette.length],
            opacity: p.t.interpolate({ inputRange: [0, 0.75, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: p.t.interpolate({ inputRange: [0, 1], outputRange: [0, 620] }) },
              { translateX: p.t.interpolate({ inputRange: [0, 1], outputRange: [0, p.spin * 40] }) },
              { rotate: p.t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin * 540}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}
