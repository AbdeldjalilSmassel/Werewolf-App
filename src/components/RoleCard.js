import React, { memo } from "react";
import { View, Text, Image, StyleSheet, Pressable } from "react-native";
import { getTypography, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import {
  getRoleCardAsset,
  getRoleCardMeta,
  CARD_ASPECT_RATIO,
  ARTWORK_ASPECT_RATIO,
} from "../data/roleCards";

const SIZES = {
  hero: { width: 252, height: 394, radius: 14, borderWidth: 2.5 },
  large: { width: 200, height: 316, radius: 12, borderWidth: 2 },
  medium: { width: 140, height: 226, radius: 10, borderWidth: 1.75 },
  roster: { width: 108, height: 178, radius: 9, borderWidth: 1.5 },
  compact: { width: 84, height: 122, radius: 8, borderWidth: 1.5 },
  mini: { width: 52, height: 76, radius: 6, borderWidth: 1.2 },
  fill: {
    width: "100%",
    aspectRatio: 0.625,
    radius: 12,
    borderWidth: 2,
  },
};

function RoleCard({
  role: roleProp,
  size = "medium",
  width: customWidth,
  faceDown = false,
  selected = false,
  disabled = false,
  showName = true,
  showFaction = true,
  badge,
  statusBadge,
  onPress,
  accessibilityLabel,
  style,
  testID,
}) {
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const role = typeof roleProp === "string" ? getRoleById(roleProp) : roleProp;
  const resolvedRoleId =
    role?.id || (typeof roleProp === "string" ? roleProp : null);
  const cardAsset = getRoleCardAsset(resolvedRoleId || roleProp);
  const cardMeta = getRoleCardMeta(resolvedRoleId);

  const isWerewolf =
    role?.category === "werewolf" || role?.category === "werewolves";

  const baseDim = SIZES[size] || SIZES.medium;
  const numericWidth =
    typeof customWidth === "number"
      ? customWidth
      : typeof baseDim.width === "number"
      ? baseDim.width
      : size === "hero"
      ? 252
      : size === "large"
      ? 200
      : 150;

  const isSmallCard = numericWidth < 96 || size === "compact" || size === "mini";
  const shouldShowFooter = Boolean(showName && role && !isSmallCard);
  const footerAllowance = shouldShowFooter
    ? numericWidth >= 220
      ? 30
      : numericWidth >= 150
      ? 27
      : 24
    : 0;

  const dim =
    typeof customWidth === "number"
      ? {
          width: customWidth,
          height:
            Math.round(customWidth / ARTWORK_ASPECT_RATIO) + footerAllowance,
          radius: customWidth >= 180 ? 12 : customWidth >= 110 ? 10 : 8,
          borderWidth: customWidth >= 180 ? 2 : 1.5,
        }
      : size === "fill" && !shouldShowFooter
      ? { ...baseDim, aspectRatio: ARTWORK_ASPECT_RATIO }
      : baseDim;

  // Collectible dark medieval frame colors
  const borderColor = faceDown
    ? "#8A7036"
    : disabled
    ? "#4A4238"
    : isWerewolf
    ? selected
      ? "#E63946"
      : "#9E2A2B"
    : selected
    ? "#FDE68A"
    : "#C5A059";

  const glowStyle = disabled
    ? gothicElevation.subtle
    : selected
    ? isWerewolf
      ? gothicElevation.crimsonGlow
      : gothicElevation.goldGlow
    : gothicElevation.medium;

  const roleName = role ? localize(role.names) : "";
  const factionLabel = isWerewolf ? t("teamWerewolf") : t("teamVillage");
  const computedA11yLabel =
    accessibilityLabel ||
    (faceDown
      ? t("tapCardToReveal")
      : [roleName, factionLabel, badge ? `${badge}` : null]
          .filter(Boolean)
          .join(", "));

  const cardContent = (
    <View
      style={[
        styles.cardContainer,
        {
          width: dim.width,
          height: dim.height,
          aspectRatio: dim.aspectRatio,
          borderRadius: dim.radius,
          borderColor,
          borderWidth: dim.borderWidth,
          backgroundColor: "#0D0B10",
        },
        glowStyle,
        style,
      ]}
      testID={testID}
      accessible={!onPress}
      accessibilityRole={!onPress ? "image" : undefined}
      accessibilityLabel={!onPress ? computedA11yLabel : undefined}
    >
      {faceDown ? (
        // Face-down ornate medieval card back
        <View
          style={[
            styles.cardBack,
            { borderRadius: Math.max(2, dim.radius - 2) },
          ]}
        >
          <View style={styles.backLattice}>
            <View style={[styles.backInnerBorder, { borderColor: "#8A7036" }]}>
              <View style={[styles.cornerTL, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerTR, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerBL, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerBR, { borderColor: "#D4AF37" }]} />

              <View style={styles.backSeal}>
                <View
                  style={[
                    styles.backSealRing,
                    isSmallCard && { width: 32, height: 32, borderRadius: 16 },
                  ]}
                >
                  <Text
                    style={[
                      styles.backSealGlyph,
                      isSmallCard && { fontSize: 14 },
                    ]}
                  >
                    ⚔
                  </Text>
                </View>
                {!isSmallCard && (
                  <Text style={[styles.backTitle, type.caption]}>
                    ◈ THE WEREWOLF ◈
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      ) : (
        // Face-up collectible role card with dedicated non-overlapping artwork viewport + footer
        <View
          style={[
            styles.cardFace,
            { borderRadius: Math.max(2, dim.radius - 2) },
          ]}
        >
          <View
            style={[
              styles.artworkViewport,
              {
                backgroundColor: cardMeta.backgroundColor || "#0D0B10",
              },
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
                resizeMode="contain"
              />
            )}

            {/* Subtle dim overlay when disabled or eliminated */}
            {disabled && (
              <View pointerEvents="none" style={styles.disabledOverlay} />
            )}
          </View>

          {/* Non-overlapping integrated bottom nameplate plaque */}
          {shouldShowFooter && (
            <View
              style={[
                styles.plaque,
                {
                  borderTopColor: isWerewolf
                    ? "rgba(230, 57, 70, 0.5)"
                    : "rgba(212, 175, 55, 0.5)",
                },
              ]}
            >
              {showFaction && (
                <Text
                  style={[
                    styles.factionText,
                    type.caption,
                    {
                      color: isWerewolf ? "#FF858D" : "#E6C770",
                      fontSize:
                        numericWidth >= 220 ? 9.5 : numericWidth >= 150 ? 8.5 : 7.5,
                    },
                  ]}
                  numberOfLines={1}
                >
                  ◈ {factionLabel} ◈
                </Text>
              )}
              <Text
                style={[
                  styles.roleTitle,
                  type.card,
                  {
                    color: disabled ? "#A89F91" : "#F9F6EE",
                    fontSize:
                      numericWidth >= 220
                        ? 14
                        : numericWidth >= 150
                        ? 12
                        : 10,
                    textAlign: "center",
                  },
                ]}
                numberOfLines={1}
              >
                {roleName.toUpperCase()}
              </Text>
            </View>
          )}

          {/* Inner beveled hairline border with gothic corner brackets */}
          <View
            pointerEvents="none"
            style={[
              styles.innerBorder,
              {
                top: isSmallCard ? 3 : 4,
                left: isSmallCard ? 3 : 4,
                right: isSmallCard ? 3 : 4,
                bottom: isSmallCard ? 3 : 4,
                borderColor: disabled
                  ? "rgba(160, 148, 130, 0.25)"
                  : isWerewolf
                  ? "rgba(230, 57, 70, 0.42)"
                  : "rgba(212, 175, 55, 0.42)",
                borderRadius: Math.max(2, dim.radius - 4),
              },
            ]}
          >
            <View
              style={[
                styles.cornerTL,
                {
                  borderColor: disabled
                    ? "#6E6254"
                    : isWerewolf
                    ? "#E63946"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerTR,
                {
                  borderColor: disabled
                    ? "#6E6254"
                    : isWerewolf
                    ? "#E63946"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerBL,
                {
                  borderColor: disabled
                    ? "#6E6254"
                    : isWerewolf
                    ? "#E63946"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerBR,
                {
                  borderColor: disabled
                    ? "#6E6254"
                    : isWerewolf
                    ? "#E63946"
                    : "#D4AF37",
                },
              ]}
            />
          </View>

          {/* Top-left status badge if provided */}
          {statusBadge !== undefined && statusBadge !== null && (
            <View style={styles.statusBadge}>{statusBadge}</View>
          )}

          {/* Top-right quantity/count badge overlay (e.g. x2) */}
          {badge !== undefined && badge !== null && (
            <View
              style={[
                styles.badge,
                {
                  backgroundColor: isWerewolf ? "#8B1E22" : "#8A6D2F",
                  borderColor: isWerewolf ? "#FF858D" : "#FDE68A",
                },
              ]}
            >
              <Text style={styles.badgeText}>{badge}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={computedA11yLabel}
        style={({ pressed }) => [
          styles.pressable,
          dim.width === "100%" && { width: "100%" },
          pressed && styles.pressed,
        ]}
      >
        {cardContent}
      </Pressable>
    );
  }

  return cardContent;
}

export default memo(RoleCard);

const styles = StyleSheet.create({
  pressable: {
    alignSelf: "center",
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  cardContainer: {
    position: "relative",
    overflow: "hidden",
  },
  cardFace: {
    flex: 1,
    width: "100%",
    height: "100%",
    flexDirection: "column",
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0D0B10",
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
    backgroundColor: "rgba(10, 8, 12, 0.36)",
  },
  innerBorder: {
    position: "absolute",
    borderWidth: 1,
  },
  cornerTL: {
    position: "absolute",
    top: 2,
    left: 2,
    width: 6,
    height: 6,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerTR: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 6,
    height: 6,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
  },
  cornerBL: {
    position: "absolute",
    bottom: 2,
    left: 2,
    width: 6,
    height: 6,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerBR: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 6,
    height: 6,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
  },
  plaque: {
    width: "100%",
    backgroundColor: "#0E0B12",
    borderTopWidth: 1,
    paddingVertical: 4,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  factionText: {
    letterSpacing: 0.8,
    fontWeight: "800",
    textTransform: "uppercase",
  },
  roleTitle: {
    fontWeight: "900",
    letterSpacing: 0.8,
    marginTop: 0.5,
  },
  badge: {
    position: "absolute",
    top: 7,
    right: 7,
    minWidth: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    zIndex: 10,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "900",
  },
  statusBadge: {
    position: "absolute",
    top: 7,
    left: 7,
    zIndex: 10,
  },
  // Card Back styles
  cardBack: {
    flex: 1,
    backgroundColor: "#120E17",
    padding: 6,
  },
  backLattice: {
    flex: 1,
    backgroundColor: "#1A1524",
    borderRadius: 6,
    padding: 6,
  },
  backInnerBorder: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 4,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(10, 8, 14, 0.7)",
  },
  backSeal: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  backSealRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  backSealGlyph: {
    fontSize: 22,
    color: "#FDE68A",
  },
  backTitle: {
    color: "#D4AF37",
    fontWeight: "800",
    letterSpacing: 1.5,
    fontSize: 10,
  },
});
