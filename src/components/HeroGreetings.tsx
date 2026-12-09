import { useEffect, useState } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import { createStyles, radius } from './theme';

const GREETINGS = [
  ['Ndewo', 'Igbo'],
  ['Jambo', 'Swahili'],
  ['Bonjour', 'French'],
  ['こんにちは', 'Japanese'],
  ['Sannu', 'Hausa'],
  ['Hola', 'Spanish'],
  ['नमस्ते', 'Hindi'],
  ['Ẹ n lẹ́', 'Yoruba'],
  ['مرحبا', 'Arabic'],
  ['안녕하세요', 'Korean'],
  ['Sawubona', 'Zulu'],
  ['Olá', 'Portuguese'],
];

const FLOATERS = [
  { text: 'Merhaba', top: '6%', left: '4%', delay: 0 },
  { text: '你好', top: '12%', left: '72%', delay: 400 },
  { text: 'Hallo', top: '72%', left: '8%', delay: 800 },
  { text: 'Привет', top: '78%', left: '62%', delay: 1200 },
  { text: 'Akwaaba', top: '40%', left: '78%', delay: 600 },
  { text: 'Ciao', top: '44%', left: '2%', delay: 1000 },
] as const;

function Floater({ text, top, left, delay }: (typeof FLOATERS)[number]) {
  const styles = useStyles();
  const [t] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(t, { toValue: 1, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: 1800, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [t, delay]);
  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -10] });
  return (
    <Animated.View style={[styles.floater, { top, left, transform: [{ translateY }] }]}>
      <Text style={styles.floaterText}>{text}</Text>
    </Animated.View>
  );
}

/** "Hello" in one language after another, with more greetings drifting around it. */
export function HeroGreetings() {
  const styles = useStyles();
  const [index, setIndex] = useState(0);
  const [fade] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const id = setInterval(() => {
      Animated.timing(fade, { toValue: 0, duration: 220, useNativeDriver: true }).start(() => {
        setIndex((i) => (i + 1) % GREETINGS.length);
        Animated.timing(fade, { toValue: 1, duration: 320, easing: Easing.out(Easing.back(1.6)), useNativeDriver: true }).start();
      });
    }, 1700);
    return () => clearInterval(id);
  }, [fade]);

  const [word, lang] = GREETINGS[index];
  const scale = fade.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] });
  return (
    <View style={styles.hero}>
      {FLOATERS.map((f) => (
        <Floater key={f.text} {...f} />
      ))}
      <Animated.View style={[styles.bubble, { opacity: fade, transform: [{ scale }] }]}>
        <Text style={styles.word} numberOfLines={1} adjustsFontSizeToFit>
          {word}
        </Text>
        <Text style={styles.lang}>{lang}</Text>
        <View style={styles.tail} />
      </Animated.View>
    </View>
  );
}

const useStyles = createStyles((colors) => ({
  hero: { height: 260, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  bubble: {
    minWidth: 200,
    maxWidth: '80%',
    paddingVertical: 22,
    paddingHorizontal: 28,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    alignItems: 'center',
    shadowColor: colors.primaryDark,
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  word: { fontSize: 40, fontWeight: '900', color: colors.onColor },
  lang: { fontSize: 14, fontWeight: '700', color: colors.onColor, opacity: 0.75, marginTop: 2, textTransform: 'uppercase', letterSpacing: 1 },
  tail: {
    position: 'absolute',
    bottom: -10,
    left: 40,
    width: 22,
    height: 22,
    backgroundColor: colors.primary,
    transform: [{ rotate: '45deg' }],
    borderRadius: 4,
  },
  floater: {
    position: 'absolute',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  floaterText: { fontSize: 14, fontWeight: '700', color: colors.accentText },
}));
