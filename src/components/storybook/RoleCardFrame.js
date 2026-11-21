import React, { memo } from "react";
import { View, Text, Image, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import {
  ROLE_CARDS,
  ROLE_CARDS_META,
  CREST_ASSET,
  ORNAMENTS,
  StorybookIcon,
} from "../../assets";

const { CornerFlourish } = ORNAMENTS;

// Standard portrait ratio matching normalized 720x1040 card JPEGs
const PLATE_ASPECT_RATIO = 720 / 1040;

function RoleCardFrame({
  roleId,
  roleName,
  faction = "village", // "village" | "werewolf" | "neutral"
  factionLabel,
  badgeText,
  faceDown = false,
  selected = false,
  locked = false,
  width = 160,
  showName = true,
  showFaction = false,
  showCorners = true,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  style,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
  } = useStorybookTheme(pageMode, modeOverride, isRTLOverride);

  const isWolf = faction === "werewolf" || faction === "werewolves";
  const isNeutral = faction === "neutral";
  const factionPalette = isWolf
    ? colors.factions.werewolf
    : isNeutral
    ? colors.factions.neutral
    : colors.factions.village;

  const assetSource = roleId ? ROLE_CARDS[roleId] : null;
  const meta = roleId ? ROLE_CARDS_META[roleId] : null;
  // Mayor artwork already has a baked-in gothic frame; keep inner mat sleeker to soften double-framing
  const isSelfFramedArt = roleId === "mayor";
  const matPadding = isSelfFramedArt ? 2 : width >= 180 ? 6 : 4;

  const borderColor = locked
    ? colors.border
    : selected
    ? factionPalette.border
    : colors.borderStrong;

  const imageHeight = Math.round((width - matPadding * 2 - 4) / PLATE_ASPECT_RATIO);
  const cornerSize = width >= 180 ? 18 : 13;

  return (
    <View
      style={[
        styles.frame,
        selected ? elevation.card : elevation.none,
        {
          width,
          backgroundColor: colors.cardMat,
          borderColor,
          borderWidth: selected ? borders.strong : borders.hairline,
          borderRadius: radii.md,
          opacity: locked ? 0.58 : 1,
        },
        style,
      ]}
    >
      {/* Tipped-in artwork plate */}
      <View
        style={[
          styles.matWrap,
          {
            padding: matPadding,
            backgroundColor: colors.cardMat,
          },
        ]}
      >
        <View
          style={[
            styles.artViewport,
            {
              height: imageHeight,
              borderRadius: radii.xs,
              borderColor: colors.border,
              borderWidth: isSelfFramedArt ? 0 : borders.hairline,
              backgroundColor: faceDown
                ? colors.cardPlateBg
                : meta?.backgroundColor || colors.cardPlateBg,
            },
          ]}
        >
          {faceDown ? (
            <View style={styles.faceDownCenter}>
              <Image
                source={CREST_ASSET}
                style={{
                  width: Math.round(width * 0.48),
                  height: Math.round(width * 0.48),
                }}
                resizeMode="contain"
                fadeDuration={0}
              />
            </View>
          ) : assetSource ? (
            <Image
              source={assetSource}
              style={styles.artImage}
              resizeMode="cover"
              fadeDuration={0}
            />
          ) : (
            <View style={styles.faceDownCenter}>
              <StorybookIcon
                name={isWolf ? "wolf" : "shield"}
                size={28}
                color={colors.inkMuted}
              />
            </View>
          )}

          {/* Subtle corner flourishes on hero / grid plates */}
          {showCorners && !isSelfFramedArt && (
            <>
              <View pointerEvents="none" style={[styles.corner, styles.cornerTL]}>
                <CornerFlourish color={colors.goldLeaf} size={cornerSize} position="tl" />
              </View>
              <View pointerEvents="none" style={[styles.corner, styles.cornerTR]}>
                <CornerFlourish color={colors.goldLeaf} size={cornerSize} position="tr" />
              </View>
              <View pointerEvents="none" style={[styles.corner, styles.cornerBL]}>
                <CornerFlourish color={colors.goldLeaf} size={cornerSize} position="bl" />
              </View>
              <View pointerEvents="none" style={[styles.corner, styles.cornerBR]}>
                <CornerFlourish color={colors.goldLeaf} size={cornerSize} position="br" />
              </View>
            </>
          )}

          {/* Top-corner quantity / status badge */}
          {Boolean(badgeText) && (
            <View
              style={[
                styles.badge,
                isRTL ? styles.badgeLeft : styles.badgeRight,
                {
                  backgroundColor: factionPalette.accent,
                  borderRadius: radii.sm,
                  paddingHorizontal: spacing.sm,
                  paddingVertical: spacing.xxs,
                },
              ]}
            >
              <Text style={[type.caption, { color: factionPalette.onAccent }]}>
                {badgeText}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Bottom storybook ribbon nameplate */}
      {showName && !faceDown && (
        <View
          style={[
            styles.nameplate,
            {
              backgroundColor: selected ? factionPalette.bg : colors.surface,
              borderTopColor: selected ? factionPalette.border : colors.divider,
              borderTopWidth: borders.hairline,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs + 2,
            },
          ]}
        >
          {showFaction && Boolean(factionLabel) && (
            <View
              style={[
                styles.factionLine,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <StorybookIcon
                name={isWolf ? "paw" : isNeutral ? "compass" : "shield"}
                size={11}
                color={factionPalette.text}
              />
              <Text
                style={[type.caption, { color: factionPalette.text }]}
                numberOfLines={1}
              >
                {factionLabel}
              </Text>
            </View>
          )}
          <Text
            style={[
              type.cardTitle,
              styles.roleName,
              { color: selected ? factionPalette.text : colors.inkPrimary },
            ]}
            numberOfLines={1}
          >
            {roleName}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: "hidden",
  },
  matWrap: {
    width: "100%",
  },
  artViewport: {
    width: "100%",
    overflow: "hidden",
    position: "relative",
  },
  artImage: {
    width: "100%",
    height: "100%",
  },
  faceDownCenter: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  corner: {
    position: "absolute",
  },
  cornerTL: { top: 3, left: 3 },
  cornerTR: { top: 3, right: 3 },
  cornerBL: { bottom: 3, left: 3 },
  cornerBR: { bottom: 3, right: 3 },
  badge: {
    position: "absolute",
    top: 6,
  },
  badgeRight: {
    right: 6,
  },
  badgeLeft: {
    left: 6,
  },
  nameplate: {
    alignItems: "center",
    justifyContent: "center",
  },
  factionLine: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 2,
  },
  roleName: {
    textAlign: "center",
  },
});

export default memo(RoleCardFrame);
