import React, { memo, useCallback, useState } from "react";
import { View, Text, Image, Pressable, StyleSheet } from "react-native";
import { getTypography, useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import {
  getRoleCardAsset,
  getRoleCardMeta,
  ARTWORK_ASPECT_RATIO,
} from "../data/roleCards";
import RoleCard from "./RoleCard";

/**
 * Ultra-lightweight grid card for 28-card screens (GameSetup, RoleInformation).
 * Renders a static front face with ZERO Animated.Value, ZERO useEffect, ZERO
 * SVG corner flourishes, and guaranteed thumbnail JPEGs until tapped.
 * On first tap, mounts the full interactive RoleCard flipped to its lore back.
 */
function LazyRoleCard({
  role: roleProp,
  width: numericWidth = 160,
  flippable = true,
  selected = false,
  disabled = false,
  showName = true,
  showFaction = true,
  badge = null,
  pageMode = STORYBOOK_MODES.DAY,
  onScrollBeginDrag,
  onScrollEndDrag,
  style,
  testID,
}) {
  const [activated, setActivated] = useState(false);
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { colors: sbColors } = useStorybookTheme(pageMode);

  const handleActivate = useCallback(() => {
    setActivated(true);
  }, []);

  if (activated) {
    return (
      <RoleCard
        role={roleProp}
        width={numericWidth}
        flippable={flippable}
        defaultFlipped={true}
        selected={selected}
        disabled={disabled}
        showName={showName}
        showFaction={showFaction}
        badge={badge}
        pageMode={pageMode}
        thumbnail={true}
        onScrollBeginDrag={onScrollBeginDrag}
        onScrollEndDrag={onScrollEndDrag}
        style={style}
        testID={testID}
      />
    );
  }

  const role = typeof roleProp === "string" ? getRoleById(roleProp) : roleProp;
  const resolvedRoleId =
    role?.id || (typeof roleProp === "string" ? roleProp : null);
  const cardAsset = getRoleCardAsset(resolvedRoleId || roleProp, {
    thumbnail: true,
  });
  const cardMeta = getRoleCardMeta(resolvedRoleId);

  const isWerewolf =
    role?.category === "werewolf" || role?.category === "werewolves";
  const isNeutral = role?.category === "neutral";
  const factionPalette = isWerewolf
    ? sbColors.factions.werewolf
    : isNeutral
    ? sbColors.factions.neutral
    : sbColors.factions.village;

  const isSmallCard = numericWidth < 96;
  const shouldShowFooter = Boolean(showName && role && !isSmallCard);
  const footerAllowance = shouldShowFooter
    ? numericWidth >= 220
      ? 34
      : numericWidth >= 150
      ? 30
      : 26
    : 0;
  const cardHeight =
    Math.round(numericWidth / ARTWORK_ASPECT_RATIO) + footerAllowance;
  const radius = numericWidth >= 180 ? 12 : numericWidth >= 110 ? 10 : 8;
  const borderWidth = numericWidth >= 180 ? 2.2 : 1.75;
  const borderColor = disabled
    ? sbColors.border
    : selected
    ? factionPalette.border
    : sbColors.borderStrong;
  const plaqueBg = selected ? factionPalette.bg : sbColors.surface;
  const plaqueBorderColor = selected ? factionPalette.border : sbColors.divider;
  const plaqueTitleColor = disabled
    ? sbColors.inkDisabled
    : selected
    ? factionPalette.text
    : sbColors.inkPrimary;
  const plaqueFactionColor = disabled
    ? sbColors.inkDisabled
    : factionPalette.text;

  const roleName = role ? localize(role.names) : "";
  const factionLabel = isWerewolf ? t("teamWerewolf") : t("teamVillage");

  const cardInner = (
    <View
      style={[
        styles.cardFace,
        {
          borderRadius: Math.max(2, radius - 2),
          backgroundColor: sbColors.cardMat,
        },
      ]}
    >
      <View
        style={[
          styles.artworkViewport,
          { backgroundColor: cardMeta.backgroundColor || sbColors.cardPlateBg },
        ]}
      >
        {cardAsset && (
          <Image
            source={cardAsset}
            fadeDuration={0}
            style={[
              styles.artworkImage,
              cardMeta.imageScale && cardMeta.imageScale !== 1
                ? { transform: [{ scale: cardMeta.imageScale }] }
                : null,
            ]}
            resizeMode="cover"
          />
        )}
        {disabled && (
          <View
            pointerEvents="none"
            style={[styles.disabledOverlay, { backgroundColor: sbColors.scrim }]}
          />
        )}
      </View>

      {shouldShowFooter && (
        <View
          style={[
            styles.plaque,
            {
              backgroundColor: plaqueBg,
              borderTopColor: plaqueBorderColor,
            },
          ]}
        >
          {showFaction && (
            <View style={styles.factionRow}>
              <View
                style={[
                  styles.factionDot,
                  { backgroundColor: plaqueFactionColor },
                ]}
              />
              <Text
                style={[
                  styles.factionText,
                  type.caption,
                  {
                    color: plaqueFactionColor,
                    fontSize:
                      numericWidth >= 220
                        ? 9.5
                        : numericWidth >= 150
                        ? 8.5
                        : 7.5,
                  },
                ]}
                numberOfLines={1}
              >
                {factionLabel}
              </Text>
              <View
                style={[
                  styles.factionDot,
                  { backgroundColor: plaqueFactionColor },
                ]}
              />
            </View>
          )}
          <Text
            style={[
              styles.roleTitle,
              type.card,
              {
                color: plaqueTitleColor,
                fontSize:
                  numericWidth >= 220 ? 14 : numericWidth >= 150 ? 12 : 10.5,
                textAlign: "center",
              },
            ]}
            numberOfLines={1}
          >
            {roleName.toUpperCase()}
          </Text>
        </View>
      )}

      {badge !== undefined && badge !== null && (
        <View
          style={[
            styles.badge,
            {
              backgroundColor: factionPalette.accent,
              borderColor: factionPalette.border,
            },
          ]}
        >
          <Text style={[styles.badgeText, { color: factionPalette.onAccent }]}>
            {badge}
          </Text>
        </View>
      )}
    </View>
  );

  return (
    <Pressable
      onPress={flippable ? handleActivate : undefined}
      disabled={!flippable}
      accessibilityRole="button"
      accessibilityLabel={`${roleName}, ${factionLabel}${badge ? `, ${badge}` : ""}. ${t("tapCardToFlip")}`}
      testID={testID}
      style={({ pressed }) => [
        styles.container,
        {
          width: numericWidth,
          height: cardHeight,
          borderRadius: radius,
          borderColor,
          borderWidth,
          backgroundColor: sbColors.cardMat,
        },
        pressed && flippable && styles.pressed,
        style,
      ]}
    >
      {cardInner}
    </Pressable>
  );
}

export default memo(LazyRoleCard);

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
  pressed: {
    opacity: 0.92,
  },
  cardFace: {
    flex: 1,
    width: "100%",
    height: "100%",
    overflow: "hidden",
  },
  artworkViewport: {
    flex: 1,
    width: "100%",
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  artworkImage: {
    width: "100%",
    height: "100%",
  },
  disabledOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  plaque: {
    width: "100%",
    borderTopWidth: 1.5,
    paddingVertical: 5,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  factionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  factionDot: {
    width: 3.5,
    height: 3.5,
    transform: [{ rotate: "45deg" }],
  },
  factionText: {
    letterSpacing: 1,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  roleTitle: {
    fontWeight: "900",
    letterSpacing: 0.9,
    marginTop: 1,
  },
  badge: {
    position: "absolute",
    top: 7,
    right: 7,
    minWidth: 26,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    zIndex: 10,
  },
  badgeText: {
    fontSize: 11.5,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
});
