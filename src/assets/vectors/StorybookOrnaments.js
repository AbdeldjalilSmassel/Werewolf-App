// ---------------------------------------------------------------------------
// Hand-Authored Illuminated Storybook Ornaments (react-native-svg)
// Vines, crescent moon, wolf paw dividers, corner flourishes, wax seal,
// notched bookmark ribbon, torn note edge, and drop-cap frame.
// TODO: replace with final artwork
// ---------------------------------------------------------------------------

import React, { memo } from "react";
import Svg, { Path, Circle, Line, G } from "react-native-svg";

export const DividerVines = memo(function DividerVines({
  color,
  accentColor,
  width = 240,
  height = 18,
}) {
  const stroke = accentColor || color;
  return (
    <Svg width={width} height={height} viewBox="0 0 240 18">
      <Path
        d="M6 9 H92 M148 9 H234"
        stroke={color}
        strokeWidth={1.2}
        strokeLinecap="round"
        opacity={0.75}
      />
      {/* Left botanical leaf curl */}
      <Path
        d="M92 9 C99 4, 106 4, 111 9 C106 14, 99 14, 92 9 Z"
        fill="none"
        stroke={stroke}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Right botanical leaf curl */}
      <Path
        d="M148 9 C141 4, 134 4, 129 9 C134 14, 141 14, 148 9 Z"
        fill="none"
        stroke={stroke}
        strokeWidth={1.4}
        strokeLinejoin="round"
      />
      {/* Center diamond seed */}
      <Path
        d="M120 4 L125 9 L120 14 L115 9 Z"
        fill={stroke}
      />
      <Circle cx="78" cy="9" r="1.5" fill={stroke} opacity={0.7} />
      <Circle cx="162" cy="9" r="1.5" fill={stroke} opacity={0.7} />
    </Svg>
  );
});

export const DividerMoon = memo(function DividerMoon({
  color,
  accentColor,
  width = 240,
  height = 20,
}) {
  const stroke = accentColor || color;
  return (
    <Svg width={width} height={height} viewBox="0 0 240 20">
      <Line x1="8" y1="10" x2="96" y2="10" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <Line x1="144" y1="10" x2="232" y2="10" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <Circle cx="104" cy="10" r="1.6" fill={stroke} />
      <Circle cx="136" cy="10" r="1.6" fill={stroke} />
      <Path
        d="M123.5 14.2 A5.4 5.4 0 0 1 116.8 6.1 A5.6 5.6 0 1 0 123.5 14.2 Z"
        fill={stroke}
      />
    </Svg>
  );
});

export const DividerPaw = memo(function DividerPaw({
  color,
  accentColor,
  width = 240,
  height = 20,
}) {
  const stroke = accentColor || color;
  return (
    <Svg width={width} height={height} viewBox="0 0 240 20">
      <Line x1="8" y1="10" x2="98" y2="10" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <Line x1="142" y1="10" x2="232" y2="10" stroke={color} strokeWidth={1.2} strokeLinecap="round" opacity={0.7} />
      <Path
        d="M120 11.2 c-2 0-3.4 1.3-3.4 2.6 0 1 .9 1.6 1.8 1.6.6 0 1.1-.2 1.6-.2s1 .2 1.6.2c.9 0 1.8-.6 1.8-1.6 0-1.3-1.4-2.6-3.4-2.6 Z"
        fill={stroke}
      />
      <Circle cx="115.6" cy="9" r="1.2" fill={stroke} />
      <Circle cx="118.4" cy="6.6" r="1.2" fill={stroke} />
      <Circle cx="121.6" cy="6.6" r="1.2" fill={stroke} />
      <Circle cx="124.4" cy="9" r="1.2" fill={stroke} />
    </Svg>
  );
});

export const CornerFlourish = memo(function CornerFlourish({
  color,
  size = 18,
  position = "tl", // "tl" | "tr" | "bl" | "br"
  style,
}) {
  const transforms = {
    tl: undefined,
    tr: [{ scaleX: -1 }],
    bl: [{ scaleY: -1 }],
    br: [{ scaleX: -1 }, { scaleY: -1 }],
  };
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      style={[transforms[position] ? { transform: transforms[position] } : null, style]}
    >
      <Path
        d="M2 18 V4.5 C2 3 3 2 4.5 2 H18"
        fill="none"
        stroke={color}
        strokeWidth={1.6}
        strokeLinecap="round"
      />
      <Path
        d="M5.5 11.5 C5.5 7.5 7.5 5.5 11.5 5.5"
        fill="none"
        stroke={color}
        strokeWidth={1.2}
        strokeLinecap="round"
        opacity={0.85}
      />
      <Circle cx="5.5" cy="5.5" r="1.2" fill={color} />
    </Svg>
  );
});

export const WaxSealMedallion = memo(function WaxSealMedallion({
  fillColor,
  ringColor,
  size = 34,
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40">
      {/* Hand-stamped slightly organic scalloped wax edge */}
      <Path
        d="M20 2.5 C23 2.5 24.5 4.8 27.3 5.2 C30.1 5.6 32.5 7.6 33.4 10.4 C34.3 13.1 36.8 14.9 36.8 18 C36.8 21.1 34.8 23.1 34.1 25.9 C33.4 28.7 31.3 31.3 28.6 32.5 C25.9 33.7 23.8 36.6 20.6 36.8 C17.4 37 15.1 34.6 12.4 33.8 C9.7 33 7.2 30.8 6.2 28 C5.2 25.2 3 23.1 3.2 20 C3.4 16.9 5.5 14.9 6.3 12.1 C7.1 9.3 9.2 6.8 11.9 5.6 C14.6 4.4 17 2.5 20 2.5 Z"
        fill={fillColor}
      />
      <Circle
        cx="20"
        cy="19.8"
        r="12.2"
        fill="none"
        stroke={ringColor}
        strokeWidth={1.3}
        opacity={0.75}
      />
    </Svg>
  );
});

export const BookmarkRibbonTail = memo(function BookmarkRibbonTail({
  fillColor,
  borderColor,
  width = 14,
  height = 36,
  isRTL = false,
}) {
  return (
    <Svg
      width={width}
      height={height}
      viewBox="0 0 14 36"
      style={isRTL ? { transform: [{ scaleX: -1 }] } : null}
    >
      <Path
        d="M0 1 H13 L8 18 L13 35 H0 Z"
        fill={fillColor}
      />
      <Path
        d="M0 1 H13 L8 18 L13 35 H0"
        fill="none"
        stroke={borderColor}
        strokeWidth={1.2}
        strokeLinejoin="round"
      />
    </Svg>
  );
});

export const TornNoteEdge = memo(function TornNoteEdge({
  color,
  width = 320,
  height = 8,
}) {
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} 8`} preserveAspectRatio="none">
      <Path
        d="M0 8 L0 4 Q16 1 32 4 T64 3 T96 4.5 T128 2.5 T160 4 T192 2.5 T224 4.5 T256 3 T288 4 Q304 2 320 4 L320 8 Z"
        fill={color}
      />
    </Svg>
  );
});

export const DropCapFrame = memo(function DropCapFrame({
  borderColor,
  fillColor,
  size = 42,
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 42 42">
      <G>
        <Path
          d="M5 2 H37 L40 5 V37 L37 40 H5 L2 37 V5 Z"
          fill={fillColor}
          stroke={borderColor}
          strokeWidth={1.4}
        />
        <Path
          d="M7 5 H35 L37 7 V35 L35 37 H7 L5 35 V7 Z"
          fill="none"
          stroke={borderColor}
          strokeWidth={0.9}
          opacity={0.65}
        />
      </G>
    </Svg>
  );
});
