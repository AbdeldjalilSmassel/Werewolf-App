// ---------------------------------------------------------------------------
// Hand-Authored Woodcut Storybook Icons (react-native-svg)
// Consistent 1.75px rounded ink stroke weight, zero hard-coded colors.
// TODO: replace with final artwork
// ---------------------------------------------------------------------------

import React, { memo } from "react";
import Svg, { Path, Circle, Line, Polyline, Rect } from "react-native-svg";

const DIRECTIONAL_ICONS = new Set(["arrowBack", "chevron", "arrowForward"]);

function renderGlyph(name, color) {
  const stroke = color;
  const sw = 1.75;
  switch (name) {
    case "arrowBack":
      return (
        <>
          <Line x1="19" y1="12" x2="5" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Polyline points="11 6 5 12 11 18" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "arrowForward":
      return (
        <>
          <Line x1="5" y1="12" x2="19" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Polyline points="13 6 19 12 13 18" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "chevron":
      return (
        <Polyline points="9 6 15 12 9 18" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "chevronDown":
      return (
        <Polyline points="6 9 12 15 18 9" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "chevronUp":
      return (
        <Polyline points="6 15 12 9 18 15" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "moon":
      return (
        <>
          <Path d="M19.5 14.2A7.8 7.8 0 0 1 9.8 4.5a7.8 7.8 0 1 0 9.7 9.7Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="16.8" cy="6.2" r="0.9" fill={stroke} />
        </>
      );
    case "sun":
      return (
        <>
          <Circle cx="12" cy="12" r="4.2" fill="none" stroke={stroke} strokeWidth={sw} />
          <Line x1="12" y1="2.5" x2="12" y2="5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="12" y1="19" x2="12" y2="21.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="2.5" y1="12" x2="5" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="19" y1="12" x2="21.5" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="5.3" y1="5.3" x2="7.1" y2="7.1" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="16.9" y1="16.9" x2="18.7" y2="18.7" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="18.7" y1="5.3" x2="16.9" y2="7.1" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="7.1" y1="16.9" x2="5.3" y2="18.7" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "wolf":
      return (
        <>
          <Path d="M4.5 10.5 6 4l4 3.2h4L18 4l1.5 6.5L17 16l-5 4-5-4-2.5-5.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="9.4" cy="11.5" r="0.9" fill={stroke} />
          <Circle cx="14.6" cy="11.5" r="0.9" fill={stroke} />
          <Path d="M10.5 15.2 12 16.4l1.5-1.2" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "paw":
      return (
        <>
          <Path d="M12 13.2c-2.6 0-4.4 1.8-4.4 3.6 0 1.4 1.2 2.2 2.4 2.2.8 0 1.4-.3 2-.3s1.2.3 2 .3c1.2 0 2.4-.8 2.4-2.2 0-1.8-1.8-3.6-4.4-3.6Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <Circle cx="7.2" cy="10.2" r="1.4" fill="none" stroke={stroke} strokeWidth={sw} />
          <Circle cx="10.4" cy="7.4" r="1.4" fill="none" stroke={stroke} strokeWidth={sw} />
          <Circle cx="13.6" cy="7.4" r="1.4" fill="none" stroke={stroke} strokeWidth={sw} />
          <Circle cx="16.8" cy="10.2" r="1.4" fill="none" stroke={stroke} strokeWidth={sw} />
        </>
      );
    case "crown":
      return (
        <>
          <Path d="M3.5 17.5 5 8.5l4.2 3.5L12 6.5l2.8 5.5L19 8.5l1.5 9h-17Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="4.5" y1="20" x2="19.5" y2="20" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "book":
      return (
        <>
          <Path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="8.5" y1="7.5" x2="16" y2="7.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="8.5" y1="11" x2="14" y2="11" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "scroll":
      return (
        <>
          <Path d="M7 4h10.5a2 2 0 0 1 2 2v1H7V6a2 2 0 0 0-4 0v12a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-1H7" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="7" y1="7" x2="7" y2="17" stroke={stroke} strokeWidth={sw} />
          <Line x1="10" y1="10.5" x2="15.5" y2="10.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="10" y1="13.8" x2="14" y2="13.8" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "compass":
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" fill="none" stroke={stroke} strokeWidth={sw} />
          <Path d="M15.4 8.6 13.5 13.5 8.6 15.4 10.5 10.5 15.4 8.6Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        </>
      );
    case "shield":
      return (
        <Path d="M12 3.2 5 6.2v5.4c0 4.5 2.9 7.8 7 9.2 4.1-1.4 7-4.7 7-9.2V6.2l-7-3Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "swords":
      return (
        <>
          <Line x1="5" y1="19" x2="19" y2="5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="15.5" y1="5" x2="19" y2="5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="19" y1="5" x2="19" y2="8.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="5" y1="5" x2="19" y2="19" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="6.5" y1="14.5" x2="9.5" y2="17.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="14.5" y1="17.5" x2="17.5" y2="14.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "eye":
      return (
        <>
          <Path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Circle cx="12" cy="12" r="2.6" fill="none" stroke={stroke} strokeWidth={sw} />
        </>
      );
    case "potion":
      return (
        <>
          <Path d="M9.5 3.5h5M10.5 3.5v4.2L5.8 15.8A3 3 0 0 0 8.4 20h7.2a3 3 0 0 0 2.6-4.2l-4.7-8.1V3.5" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="7.5" y1="14.5" x2="16.5" y2="14.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "heart":
      return (
        <Path d="M12 20s-7.5-4.8-7.5-10.2A4.4 4.4 0 0 1 12 6.6a4.4 4.4 0 0 1 7.5 3.2C19.5 15.2 12 20 12 20Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "feather":
      return (
        <>
          <Path d="M19.5 4.5c-4.5.3-9.3 3.4-11.5 8.5L5.5 18.5l5.5-2.5c5.1-2.2 8.2-7 8.5-11.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Line x1="5.5" y1="18.5" x2="15" y2="9" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "lock":
      return (
        <>
          <Rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" fill="none" stroke={stroke} strokeWidth={sw} />
          <Path d="M8.5 10.5V7.8a3.5 3.5 0 0 1 7 0v2.7" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Circle cx="12" cy="15.2" r="1.1" fill={stroke} />
        </>
      );
    case "timer":
      return (
        <>
          <Circle cx="12" cy="13" r="7.5" fill="none" stroke={stroke} strokeWidth={sw} />
          <Line x1="9.5" y1="3" x2="14.5" y2="3" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="12" y1="13" x2="12" y2="9" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="12" y1="13" x2="15" y2="14.8" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "scales":
      return (
        <>
          <Line x1="12" y1="4" x2="12" y2="19.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="8" y1="19.5" x2="16" y2="19.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="5" y1="7.5" x2="19" y2="7.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M5 7.5 3 13a2.5 2.5 0 0 0 4 0L5 7.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <Path d="M19 7.5 17 13a2.5 2.5 0 0 0 4 0L19 7.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
        </>
      );
    case "flip":
      return (
        <>
          <Path d="M17.5 8.5A6.5 6.5 0 0 0 6.8 6.8L4.5 9" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Polyline points="4.5 5.2 4.5 9 8.3 9" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Path d="M6.5 15.5a6.5 6.5 0 0 0 10.7 1.7l2.3-2.2" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
          <Polyline points="19.5 18.8 19.5 15 15.7 15" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "warning":
      return (
        <>
          <Path d="M10.4 4.6 3.2 17.4A1.8 1.8 0 0 0 4.8 20h14.4a1.8 1.8 0 0 0 1.6-2.6L13.6 4.6a1.8 1.8 0 0 0-3.2 0Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <Line x1="12" y1="9.5" x2="12" y2="13.8" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Circle cx="12" cy="16.8" r="0.95" fill={stroke} />
        </>
      );
    case "error":
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" fill="none" stroke={stroke} strokeWidth={sw} />
          <Line x1="12" y1="8" x2="12" y2="13" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Circle cx="12" cy="16.2" r="0.95" fill={stroke} />
        </>
      );
    case "info":
      return (
        <>
          <Circle cx="12" cy="12" r="8.5" fill="none" stroke={stroke} strokeWidth={sw} />
          <Circle cx="12" cy="8.2" r="0.95" fill={stroke} />
          <Line x1="12" y1="11.2" x2="12" y2="16.2" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "check":
      return (
        <Polyline points="5 12.5 9.8 17.2 19 7.5" fill="none" stroke={stroke} strokeWidth={sw + 0.25} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "close":
      return (
        <>
          <Line x1="6.5" y1="6.5" x2="17.5" y2="17.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="17.5" y1="6.5" x2="6.5" y2="17.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "plus":
      return (
        <>
          <Line x1="12" y1="5.5" x2="12" y2="18.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Line x1="5.5" y1="12" x2="18.5" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "minus":
      return (
        <Line x1="5.5" y1="12" x2="18.5" y2="12" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
      );
    case "users":
      return (
        <>
          <Circle cx="9" cy="8.5" r="3" fill="none" stroke={stroke} strokeWidth={sw} />
          <Path d="M3.8 19a5.2 5.2 0 0 1 10.4 0" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Circle cx="16.2" cy="9.5" r="2.2" fill="none" stroke={stroke} strokeWidth={sw} />
          <Path d="M16 14.2a4 4 0 0 1 4.2 4.3" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "settings":
      return (
        <>
          <Circle cx="12" cy="12" r="3.2" fill="none" stroke={stroke} strokeWidth={sw} />
          <Path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M5.9 5.9l1.6 1.6M16.5 16.5l1.6 1.6M18.1 5.9l-1.6 1.6M7.5 16.5l-1.6 1.6" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      );
    case "trash":
      return (
        <>
          <Line x1="4.5" y1="6.5" x2="19.5" y2="6.5" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <Path d="M9.5 4h5M7 6.5l.8 12.5a1.5 1.5 0 0 0 1.5 1.4h5.4a1.5 1.5 0 0 0 1.5-1.4L17 6.5" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
        </>
      );
    case "edit":
      return (
        <Path d="M15.8 4.8 19.2 8.2 9.2 18.2 5 19l.8-4.2 10-10Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
      );
    case "sparkles":
    default:
      return (
        <>
          <Path d="M12 3.5 13.8 9.2 19.5 11l-5.7 1.8L12 18.5l-1.8-5.7L4.5 11l5.7-1.8L12 3.5Z" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <Circle cx="18.2" cy="5.2" r="0.8" fill={stroke} />
        </>
      );
  }
}

function StorybookIcon({ name = "sparkles", size = 20, color, isRTL = false, style }) {
  const shouldFlip = isRTL && DIRECTIONAL_ICONS.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      style={[
        shouldFlip ? { transform: [{ scaleX: -1 }] } : null,
        style,
      ]}
    >
      {renderGlyph(name, color)}
    </Svg>
  );
}

export default memo(StorybookIcon);
