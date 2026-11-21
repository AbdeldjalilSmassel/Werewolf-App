// ---------------------------------------------------------------------------
// Hand-Authored Storybook Scenery Illustrations (react-native-svg)
// Forest treeline edge, village cottages with lit lantern windows,
// crescent moon sky, and compact empty-state village vignette.
// All colors passed via design tokens; zero hard-coded hex values.
// TODO: replace with final artwork
// ---------------------------------------------------------------------------

import React, { memo } from "react";
import Svg, { Path, Circle, Rect, G } from "react-native-svg";

export const ForestEdge = memo(function ForestEdge({
  primaryColor,
  secondaryColor,
  height = 44,
  style,
}) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 360 44"
      preserveAspectRatio="none"
      style={style}
    >
      {/* Distant rolling ridge */}
      <Path
        d="M0 44 V30 Q60 18 125 27 T255 24 T360 28 V44 Z"
        fill={secondaryColor}
        opacity={0.35}
      />
      {/* Hand-drawn pine treeline silhouette */}
      <Path
        d="M0 44 V36 L10 18 L18 33 L26 11 L37 32 L45 20 L54 34 L66 15 L77 35 L90 25 L100 36 L112 19 L123 35 L140 28 L156 36 L172 22 L183 35 L198 16 L210 34 L224 23 L236 35 L252 14 L264 33 L278 21 L290 35 L306 12 L318 33 L332 19 L345 34 L354 22 L360 32 V44 Z"
        fill={primaryColor}
        opacity={0.82}
      />
    </Svg>
  );
});

export const VillageSkyline = memo(function VillageSkyline({
  primaryColor,
  secondaryColor,
  windowColor,
  moonColor,
  showMoon = true,
  height = 68,
  style,
}) {
  return (
    <Svg
      width="100%"
      height={height}
      viewBox="0 0 360 68"
      preserveAspectRatio="xMidYMax slice"
      style={style}
    >
      {/* Moon + subtle stars tucked cleanly away from top-right badge area */}
      {showMoon && (
        <G>
          <Circle cx="180" cy="18" r="10.5" fill={moonColor} opacity={0.9} />
          <Circle cx="184.5" cy="15.5" r="9" fill={secondaryColor} opacity={0.18} />
          <Circle cx="136" cy="14" r="1.2" fill={moonColor} opacity={0.65} />
          <Circle cx="226" cy="12" r="1.4" fill={moonColor} opacity={0.7} />
          <Circle cx="244" cy="24" r="1" fill={moonColor} opacity={0.5} />
        </G>
      )}

      {/* Soft hills behind village */}
      <Path
        d="M0 68 V46 Q90 32 180 42 T360 40 V68 Z"
        fill={secondaryColor}
        opacity={0.32}
      />

      {/* Flanking woodland pines */}
      <Path
        d="M0 68 V52 L14 30 L26 52 L38 24 L52 54 L66 36 L78 58 H0 Z"
        fill={primaryColor}
        opacity={0.78}
      />
      <Path
        d="M282 58 L296 34 L308 54 L322 25 L336 52 L348 32 L360 50 V68 H282 Z"
        fill={primaryColor}
        opacity={0.78}
      />

      {/* Left gabled cottage */}
      <Path d="M88 68 V47 L106 34 L124 47 V68 Z" fill={primaryColor} />
      <Rect x="102" y="51" width="6" height="7" rx="1" fill={windowColor} />

      {/* Center village watchtower / spire */}
      <Path d="M164 68 V36 L180 18 L196 36 V68 Z" fill={primaryColor} />
      <Rect x="177" y="42" width="6" height="10" rx="3" fill={windowColor} />

      {/* Right cottage with chimney */}
      <Path d="M224 68 V46 L244 33 L264 46 V68 Z" fill={primaryColor} />
      <Rect x="252" y="34" width="5" height="9" fill={primaryColor} />
      <Rect x="236" y="50" width="6" height="7" rx="1" fill={windowColor} />
      <Rect x="247" y="50" width="5" height="6" rx="1" fill={windowColor} opacity={0.85} />

      {/* Foreground ground bar */}
      <Rect x="0" y="63" width="360" height="5" fill={primaryColor} />
    </Svg>
  );
});

export const CrescentMoonScene = memo(function CrescentMoonScene({
  moonColor,
  accentColor,
  width = 120,
  height = 56,
  style,
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 120 56" style={style}>
      {/* Soft crescent */}
      <Path
        d="M68 38.5 A15.5 15.5 0 0 1 51.5 14.5 A16 16 0 1 0 68 38.5 Z"
        fill={moonColor}
      />
      {/* Four-point storybook stars */}
      <Path
        d="M28 20 L29.5 24.5 L34 26 L29.5 27.5 L28 32 L26.5 27.5 L22 26 L26.5 24.5 Z"
        fill={accentColor}
        opacity={0.85}
      />
      <Path
        d="M92 16 L93.2 19.6 L96.8 20.8 L93.2 22 L92 25.6 L90.8 22 L87.2 20.8 L90.8 19.6 Z"
        fill={accentColor}
        opacity={0.9}
      />
      <Circle cx="38" cy="14" r="1.4" fill={accentColor} opacity={0.65} />
      <Circle cx="84" cy="36" r="1.3" fill={accentColor} opacity={0.6} />
      <Circle cx="102" cy="32" r="1" fill={moonColor} opacity={0.5} />
    </Svg>
  );
});

export const EmptyVillageVignette = memo(function EmptyVillageVignette({
  frameColor,
  surfaceColor,
  primaryColor,
  windowColor,
  moonColor,
  width = 176,
  height = 104,
  style,
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 176 104" style={style}>
      {/* Arch bookplate frame */}
      <Path
        d="M12 98 V46 C12 20 44 6 88 6 C132 6 164 20 164 46 V98 Z"
        fill={surfaceColor}
        stroke={frameColor}
        strokeWidth={1.6}
      />
      {/* Crescent moon & stars inside arch */}
      <Path
        d="M96 38 A10 10 0 0 1 85 22.5 A10.5 10.5 0 1 0 96 38 Z"
        fill={moonColor}
      />
      <Circle cx="52" cy="32" r="1.3" fill={moonColor} opacity={0.7} />
      <Circle cx="126" cy="30" r="1.5" fill={moonColor} opacity={0.75} />
      {/* Woodland pines & quiet cottage */}
      <Path
        d="M16 96 L28 62 L40 96 M36 96 L50 54 L64 96 M112 96 L126 56 L140 96 M134 96 L148 64 L160 96"
        fill={primaryColor}
        opacity={0.78}
      />
      <Path d="M68 96 V70 L88 55 L108 70 V96 Z" fill={primaryColor} />
      <Rect x="84" y="75" width="8" height="9" rx="1.5" fill={windowColor} />
    </Svg>
  );
});
