import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Velyn's mark: a speech bubble holding a V with a tone mark. Same design as the app icon. */
export function Logo({ size = 44 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="velynBg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#7C3AED" />
          <Stop offset="1" stopColor="#FF7A1A" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" rx="24" fill="url(#velynBg)" />
      {/* The bubble, with its tail at the bottom left. */}
      <Path d="M28 14 H72 A18 18 0 0 1 90 32 V58 A18 18 0 0 1 72 76 H46 L24 93 V74.5 A18 18 0 0 1 10 57 V32 A18 18 0 0 1 28 14 Z" fill="#FFFFFF" />
      <Path d="M33 30 L50 61 L67 30" stroke="#5B21B6" strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <Path d="M56 24 L68 12" stroke="#FF7A1A" strokeWidth={8} strokeLinecap="round" />
    </Svg>
  );
}
