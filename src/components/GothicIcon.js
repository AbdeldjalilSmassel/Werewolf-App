import React, { memo } from "react";
import { Image, StyleSheet, View } from "react-native";

const WEREWOLF_CREST = require("../../assets/werewolf-crest.png");

const EMOJI_TO_ICON_MAP = {
  "🐺": "wolf",
  "⚔️": "swords",
  "⚔": "swords",
  "📜": "scroll",
  "⚙️": "cog",
  "⚙": "cog",
  "🌙": "moon",
  "☀️": "sun",
  "☀": "sun",
  "🎖️": "crown",
  "👑": "crown",
  "⚖️": "scales",
  "🗳️": "scales",
  "🗣️": "speech",
  "🤫": "mute",
  "🤐": "mute",
  "🏹": "bow",
  "🎯": "bow",
  "🏆": "trophy",
  "⏳": "hourglass",
  "⏱": "hourglass",
  "🔐": "lock",
  "🔮": "eye",
  "🛡️": "shield",
  "💉": "shield",
  "🧪": "potion",
  "☠️": "skull",
  "⚰️": "skull",
  "🩸": "blood",
  "💘": "heart",
  "🔔": "bell",
  "🕊️": "village",
  "🏠": "village",
  "👤": "user",
  "🧬": "blood",
  "🐻": "warning",
  "🧒": "user",
  "🐦": "scroll",
  "💧": "potion",
  "🦊": "eye",
  "⚠": "warning",
  "⚠️": "warning",
  "▶": "play",
  "⏸": "pause",
  "↺": "reset",
};

const VARIANT_PALETTES = {
  gold: {
    fg: "#D4AF37",
    bg: "#1B1812",
    border: "#967341",
    inner: "rgba(212, 175, 55, 0.16)",
  },
  crimson: {
    fg: "#E04F4B",
    bg: "#231115",
    border: "#8B1E1E",
    inner: "rgba(185, 43, 39, 0.22)",
  },
  brass: {
    fg: "#C4A062",
    bg: "#161926",
    border: "#785B32",
    inner: "rgba(150, 115, 65, 0.16)",
  },
  stone: {
    fg: "#F2E8D5",
    bg: "#141A2B",
    border: "#2A324B",
    inner: "rgba(242, 232, 213, 0.08)",
  },
  emerald: {
    fg: "#52B788",
    bg: "#10211B",
    border: "#2D6A4F",
    inner: "rgba(82, 183, 136, 0.18)",
  },
  amber: {
    fg: "#E5A93C",
    bg: "#211910",
    border: "#96651B",
    inner: "rgba(229, 169, 60, 0.18)",
  },
};

export function normalizeIconName(name) {
  if (!name) return "diamond";
  if (EMOJI_TO_ICON_MAP[name]) return EMOJI_TO_ICON_MAP[name];
  return String(name).trim();
}

function GothicIcon({
  name,
  size = 20,
  color,
  variant = "none",
  medallion = false,
  style,
}) {
  const resolvedName = normalizeIconName(name);
  const palette = VARIANT_PALETTES[variant] || VARIANT_PALETTES.gold;
  const fgColor = color || palette.fg || "#D4AF37";
  const glyphSize = medallion ? Math.round(size * 0.58) : size;
  const stroke = Math.max(1.5, Math.round(glyphSize * 0.11));

  const renderGlyph = () => {
    switch (resolvedName) {
      case "wolf":
      case "crest":
        return (
          <Image
            source={WEREWOLF_CREST}
            style={{
              width: medallion ? Math.round(size * 0.82) : glyphSize,
              height: medallion ? Math.round(size * 0.82) : glyphSize,
            }}
            resizeMode="contain"
          />
        );

      case "swords":
      case "battle":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                position: "absolute",
                width: stroke * 1.15,
                height: glyphSize * 0.92,
                backgroundColor: fgColor,
                borderRadius: 1,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.34,
                height: stroke,
                backgroundColor: fgColor,
                transform: [{ rotate: "-45deg" }, { translateY: glyphSize * 0.2 }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: stroke * 1.15,
                height: glyphSize * 0.92,
                backgroundColor: fgColor,
                borderRadius: 1,
                transform: [{ rotate: "-45deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.34,
                height: stroke,
                backgroundColor: fgColor,
                transform: [{ rotate: "45deg" }, { translateY: glyphSize * 0.2 }],
              }}
            />
            <View
              style={{
                width: stroke * 2.1,
                height: stroke * 2.1,
                backgroundColor: fgColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
          </View>
        );

      case "scroll":
      case "codex":
      case "grimoire":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.78,
                height: stroke * 1.5,
                borderRadius: stroke,
                backgroundColor: fgColor,
                marginBottom: 1,
              }}
            />
            <View
              style={{
                width: glyphSize * 0.64,
                height: glyphSize * 0.56,
                borderWidth: stroke,
                borderColor: fgColor,
                borderRadius: 2,
                 alignItems: "center",
                justifyContent: "space-evenly",
                paddingVertical: 2,
              }}
            >
              <View style={{ width: "62%", height: Math.max(1, stroke * 0.75), backgroundColor: fgColor }} />
              <View style={{ width: "46%", height: Math.max(1, stroke * 0.75), backgroundColor: fgColor }} />
            </View>
            <View
              style={{
                width: glyphSize * 0.78,
                height: stroke * 1.5,
                borderRadius: stroke,
                backgroundColor: fgColor,
                marginTop: 1,
              }}
            />
          </View>
        );

      case "cog":
      case "settings":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.72,
                height: glyphSize * 0.72,
                borderWidth: stroke,
                borderColor: fgColor,
                borderRadius: 2,
              }}
            />
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.72,
                height: glyphSize * 0.72,
                borderWidth: stroke,
                borderColor: fgColor,
                borderRadius: 2,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <View
              style={{
                width: glyphSize * 0.34,
                height: glyphSize * 0.34,
                borderRadius: glyphSize,
                borderWidth: stroke,
                borderColor: fgColor,
                backgroundColor: medallion ? palette.bg : "#080B14",
              }}
            />
          </View>
        );

      case "moon":
      case "night":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.76,
                height: glyphSize * 0.76,
                borderRadius: glyphSize,
                borderWidth: stroke * 1.2,
                borderColor: fgColor,
                backgroundColor: "transparent",
              }}
            />
            <View
              style={{
                position: "absolute",
                right: glyphSize * 0.14,
                top: glyphSize * 0.12,
                width: glyphSize * 0.3,
                height: glyphSize * 0.3,
                backgroundColor: fgColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
          </View>
        );

      case "sun":
      case "dawn":
      case "day":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.68,
                height: glyphSize * 0.68,
                borderWidth: stroke * 0.9,
                borderColor: fgColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.68,
                height: glyphSize * 0.68,
                borderWidth: stroke * 0.9,
                borderColor: fgColor,
              }}
            />
            <View
              style={{
                width: glyphSize * 0.44,
                height: glyphSize * 0.44,
                borderRadius: glyphSize,
                backgroundColor: fgColor,
              }}
            />
          </View>
        );

      case "crown":
      case "mayor":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View style={{ flexDirection: "row", alignItems: "flex-end", height: glyphSize * 0.48, gap: glyphSize * 0.08 }}>
              <View
                style={{
                  width: glyphSize * 0.2,
                  height: glyphSize * 0.34,
                  backgroundColor: fgColor,
                  transform: [{ rotate: "-12deg" }],
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                }}
              />
              <View
                style={{
                  width: glyphSize * 0.24,
                  height: glyphSize * 0.46,
                  backgroundColor: fgColor,
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                }}
              />
              <View
                style={{
                  width: glyphSize * 0.2,
                  height: glyphSize * 0.34,
                  backgroundColor: fgColor,
                  transform: [{ rotate: "12deg" }],
                  borderTopLeftRadius: 2,
                  borderTopRightRadius: 2,
                }}
              />
            </View>
            <View
              style={{
                width: glyphSize * 0.78,
                height: stroke * 1.6,
                backgroundColor: fgColor,
                borderRadius: 2,
                marginTop: 2,
              }}
            />
          </View>
        );

      case "scales":
      case "vote":
      case "justice":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View style={{ width: glyphSize * 0.78, height: stroke, backgroundColor: fgColor }} />
            <View style={{ width: stroke, height: glyphSize * 0.62, backgroundColor: fgColor }} />
            <View
              style={{
                position: "absolute",
                left: glyphSize * 0.08,
                top: glyphSize * 0.36,
                width: glyphSize * 0.26,
                height: glyphSize * 0.16,
                borderBottomLeftRadius: glyphSize,
                borderBottomRightRadius: glyphSize,
                borderWidth: stroke,
                borderColor: fgColor,
              }}
            />
            <View
              style={{
                position: "absolute",
                right: glyphSize * 0.08,
                top: glyphSize * 0.36,
                width: glyphSize * 0.26,
                height: glyphSize * 0.16,
                borderBottomLeftRadius: glyphSize,
                borderBottomRightRadius: glyphSize,
                borderWidth: stroke,
                borderColor: fgColor,
              }}
            />
            <View style={{ width: glyphSize * 0.48, height: stroke * 1.3, backgroundColor: fgColor, borderRadius: 2 }} />
          </View>
        );

      case "shield":
      case "protector":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.7,
                height: glyphSize * 0.78,
                borderWidth: stroke * 1.2,
                borderColor: fgColor,
                borderTopLeftRadius: 3,
                borderTopRightRadius: 3,
                borderBottomLeftRadius: glyphSize * 0.4,
                borderBottomRightRadius: glyphSize * 0.4,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View style={{ width: stroke, height: "65%", backgroundColor: fgColor }} />
              <View style={{ position: "absolute", width: "60%", height: stroke, backgroundColor: fgColor }} />
            </View>
          </View>
        );

      case "eye":
      case "seer":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.64,
                height: glyphSize * 0.64,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                borderTopLeftRadius: glyphSize * 0.45,
                borderBottomRightRadius: glyphSize * 0.45,
                borderTopRightRadius: 3,
                borderBottomLeftRadius: 3,
                transform: [{ rotate: "45deg" }],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: glyphSize * 0.26,
                  height: glyphSize * 0.26,
                  borderRadius: glyphSize,
                  backgroundColor: fgColor,
                }}
              />
            </View>
          </View>
        );

      case "potion":
      case "life":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View style={{ width: glyphSize * 0.28, height: stroke * 1.5, backgroundColor: fgColor, borderRadius: 1 }} />
            <View
              style={{
                width: glyphSize * 0.62,
                height: glyphSize * 0.58,
                borderRadius: glyphSize * 0.3,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                alignItems: "center",
                justifyContent: "flex-end",
                overflow: "hidden",
                marginTop: 1,
              }}
            >
              <View style={{ width: "100%", height: "55%", backgroundColor: fgColor, opacity: 0.75 }} />
            </View>
          </View>
        );

      case "skull":
      case "poison":
      case "death":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.86,
                height: stroke,
                backgroundColor: fgColor,
                transform: [{ rotate: "35deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                width: glyphSize * 0.86,
                height: stroke,
                backgroundColor: fgColor,
                transform: [{ rotate: "-35deg" }],
              }}
            />
            <View
              style={{
                width: glyphSize * 0.54,
                height: glyphSize * 0.54,
                borderRadius: glyphSize * 0.27,
                backgroundColor: medallion ? palette.bg : "#0E1323",
                borderWidth: stroke * 1.15,
                borderColor: fgColor,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-evenly",
              }}
            >
              <View style={{ width: stroke * 1.2, height: stroke * 1.2, borderRadius: stroke, backgroundColor: fgColor }} />
              <View style={{ width: stroke * 1.2, height: stroke * 1.2, borderRadius: stroke, backgroundColor: fgColor }} />
            </View>
          </View>
        );

      case "blood":
      case "flame":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.56,
                height: glyphSize * 0.56,
                backgroundColor: fgColor,
                borderTopLeftRadius: 2,
                borderTopRightRadius: glyphSize * 0.3,
                borderBottomLeftRadius: glyphSize * 0.3,
                borderBottomRightRadius: glyphSize * 0.3,
                transform: [{ rotate: "45deg" }],
              }}
            />
          </View>
        );

      case "heart":
      case "lovers":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.52,
                height: glyphSize * 0.52,
                backgroundColor: fgColor,
                transform: [{ rotate: "45deg" }],
              }}
            />
            <View
              style={{
                position: "absolute",
                top: glyphSize * 0.14,
                left: glyphSize * 0.14,
                width: glyphSize * 0.42,
                height: glyphSize * 0.42,
                borderRadius: glyphSize,
                backgroundColor: fgColor,
              }}
            />
            <View
              style={{
                position: "absolute",
                top: glyphSize * 0.14,
                right: glyphSize * 0.14,
                width: glyphSize * 0.42,
                height: glyphSize * 0.42,
                borderRadius: glyphSize,
                backgroundColor: fgColor,
              }}
            />
          </View>
        );

      case "hourglass":
      case "timer":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View style={{ width: glyphSize * 0.68, height: stroke * 1.3, backgroundColor: fgColor }} />
            <View
              style={{
                width: glyphSize * 0.44,
                height: glyphSize * 0.44,
                borderWidth: stroke,
                borderColor: fgColor,
                transform: [{ rotate: "45deg" }],
                marginVertical: 1,
              }}
            />
            <View style={{ width: glyphSize * 0.68, height: stroke * 1.3, backgroundColor: fgColor }} />
          </View>
        );

      case "lock":
      case "vault":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.42,
                height: glyphSize * 0.32,
                borderTopLeftRadius: glyphSize,
                borderTopRightRadius: glyphSize,
                borderWidth: stroke * 1.1,
                borderBottomWidth: 0,
                borderColor: fgColor,
              }}
            />
            <View
              style={{
                width: glyphSize * 0.66,
                height: glyphSize * 0.48,
                borderRadius: 3,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View style={{ width: stroke * 1.4, height: stroke * 1.8, borderRadius: 1, backgroundColor: fgColor }} />
            </View>
          </View>
        );

      case "bow":
      case "hunter":
      case "target":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.72,
                height: glyphSize * 0.72,
                borderRadius: glyphSize,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View style={{ width: stroke * 1.6, height: stroke * 1.6, borderRadius: stroke, backgroundColor: fgColor }} />
            </View>
            <View style={{ position: "absolute", width: glyphSize * 0.92, height: stroke * 0.85, backgroundColor: fgColor }} />
            <View style={{ position: "absolute", width: stroke * 0.85, height: glyphSize * 0.92, backgroundColor: fgColor }} />
          </View>
        );

      case "trophy":
      case "victory":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.62,
                height: glyphSize * 0.44,
                borderBottomLeftRadius: glyphSize * 0.3,
                borderBottomRightRadius: glyphSize * 0.3,
                borderWidth: stroke * 1.2,
                borderColor: fgColor,
              }}
            />
            <View style={{ width: stroke * 1.3, height: glyphSize * 0.2, backgroundColor: fgColor }} />
            <View style={{ width: glyphSize * 0.5, height: stroke * 1.4, backgroundColor: fgColor, borderRadius: 2 }} />
          </View>
        );

      case "user":
      case "player":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.36,
                height: glyphSize * 0.36,
                borderRadius: glyphSize,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                marginBottom: 2,
              }}
            />
            <View
              style={{
                width: glyphSize * 0.68,
                height: glyphSize * 0.32,
                borderTopLeftRadius: glyphSize * 0.34,
                borderTopRightRadius: glyphSize * 0.34,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
              }}
            />
          </View>
        );

      case "speech":
      case "mute":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.74,
                height: glyphSize * 0.56,
                borderRadius: 4,
                borderWidth: stroke * 1.1,
                borderColor: fgColor,
                alignItems: "center",
                justifyContent: "space-evenly",
                paddingVertical: 2,
              }}
            >
              <View style={{ width: "60%", height: stroke * 0.85, backgroundColor: fgColor }} />
              <View style={{ width: "40%", height: stroke * 0.85, backgroundColor: fgColor }} />
            </View>
            {resolvedName === "mute" ? (
              <View
                style={{
                  position: "absolute",
                  width: glyphSize * 0.92,
                  height: stroke * 1.2,
                  backgroundColor: fgColor,
                  transform: [{ rotate: "-40deg" }],
                }}
              />
            ) : null}
          </View>
        );

      case "bell":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.58,
                height: glyphSize * 0.54,
                borderTopLeftRadius: glyphSize * 0.3,
                borderTopRightRadius: glyphSize * 0.3,
                borderWidth: stroke * 1.15,
                borderColor: fgColor,
              }}
            />
            <View style={{ width: glyphSize * 0.74, height: stroke * 1.3, backgroundColor: fgColor, borderRadius: 2 }} />
            <View
              style={{
                width: stroke * 1.6,
                height: stroke * 1.6,
                borderRadius: stroke,
                backgroundColor: fgColor,
                marginTop: 1,
              }}
            />
          </View>
        );

      case "village":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.5,
                height: glyphSize * 0.5,
                borderTopWidth: stroke * 1.3,
                borderLeftWidth: stroke * 1.3,
                borderColor: fgColor,
                transform: [{ rotate: "45deg" }, { translateY: glyphSize * 0.12 }],
              }}
            />
            <View
              style={{
                width: glyphSize * 0.58,
                height: glyphSize * 0.42,
                borderWidth: stroke * 1.1,
                borderTopWidth: 0,
                borderColor: fgColor,
              }}
            />
          </View>
        );

      case "warning":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.66,
                height: glyphSize * 0.66,
                borderWidth: stroke * 1.15,
                borderColor: fgColor,
                transform: [{ rotate: "45deg" }],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: stroke * 1.25,
                  height: glyphSize * 0.34,
                  backgroundColor: fgColor,
                  transform: [{ rotate: "-45deg" }],
                }}
              />
            </View>
          </View>
        );

      case "play":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: 0,
                height: 0,
                borderTopWidth: glyphSize * 0.32,
                borderBottomWidth: glyphSize * 0.32,
                borderLeftWidth: glyphSize * 0.52,
                borderTopColor: "transparent",
                borderBottomColor: "transparent",
                borderLeftColor: fgColor,
                marginLeft: glyphSize * 0.08,
              }}
            />
          </View>
        );

      case "pause":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize, flexDirection: "row", gap: glyphSize * 0.18 }]}>
            <View style={{ width: stroke * 1.5, height: glyphSize * 0.62, backgroundColor: fgColor, borderRadius: 1 }} />
            <View style={{ width: stroke * 1.5, height: glyphSize * 0.62, backgroundColor: fgColor, borderRadius: 1 }} />
          </View>
        );

      case "reset":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.68,
                height: glyphSize * 0.68,
                borderRadius: glyphSize,
                borderWidth: stroke * 1.2,
                borderColor: fgColor,
                borderRightColor: "transparent",
              }}
            />
          </View>
        );

      case "check":
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.32,
                height: glyphSize * 0.56,
                borderRightWidth: stroke * 1.4,
                borderBottomWidth: stroke * 1.4,
                borderColor: fgColor,
                transform: [{ rotate: "40deg" }, { translateY: -glyphSize * 0.05 }],
              }}
            />
          </View>
        );

      default:
        return (
          <View style={[styles.glyphBox, { width: glyphSize, height: glyphSize }]}>
            <View
              style={{
                width: glyphSize * 0.58,
                height: glyphSize * 0.58,
                borderWidth: stroke * 1.15,
                borderColor: fgColor,
                transform: [{ rotate: "45deg" }],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <View
                style={{
                  width: glyphSize * 0.22,
                  height: glyphSize * 0.22,
                  backgroundColor: fgColor,
                }}
              />
            </View>
          </View>
        );
    }
  };

  if (!medallion) {
    return (
      <View style={[styles.glyphBox, { width: size, height: size }, style]}>
        {renderGlyph()}
      </View>
    );
  }

  return (
    <View
      style={[
        styles.medallionOuter,
        {
          width: size,
          height: size,
          borderRadius: Math.round(size * 0.28),
          backgroundColor: palette.bg,
          borderColor: palette.border,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.medallionInner,
          {
            borderRadius: Math.max(4, Math.round(size * 0.28) - 3),
            borderColor: palette.inner,
          },
        ]}
      >
        {renderGlyph()}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glyphBox: {
    alignItems: "center",
    justifyContent: "center",
  },
  medallionOuter: {
    borderWidth: 1.5,
    padding: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  medallionInner: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

export default memo(GothicIcon);
