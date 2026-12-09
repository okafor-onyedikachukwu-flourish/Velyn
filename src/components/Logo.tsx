import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Velyn's mark: a white V with a coral "tone mark" above it, on a teal square. Same design as the app icon. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="velynBg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#14A383" />
          <Stop offset="1" stopColor="#0B5E4F" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" rx="26" fill="url(#velynBg)" />
      <Path d="M28 38 L50 76 L72 38" stroke="#FFFFFF" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M54 27 L66 15" stroke="#FF7A45" strokeWidth={8} strokeLinecap="round" />
    </Svg>
  );
}
