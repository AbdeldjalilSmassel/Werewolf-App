import React, { memo } from "react";
import { View, Text, Image, StyleSheet, Pressable } from "react-native";
import { getTypography, gothicElevation } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import {
  getRoleCardAsset,
  getRoleCardMeta,
  ARTWORK_ASPECT_RATIO,
} from "../data/roleCards";

const WEREWOLF_CREST = require("../../assets/werewolf-crest.png");

const SIZES = {
  hero: { width: 252, height: 396, radius: 14, borderWidth: 2.5 },
  large: { width: 200, height: 318, radius: 12, borderWidth: 2 },
  medium: { width: 140, height: 228, radius: 10, borderWidth: 1.75 },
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
      ? 34
      : numericWidth >= 150
      ? 30
      : 26
    : 0;

  const dim =
    typeof customWidth === "number"
      ? {
          width: customWidth,
          height:
            Math.round(customWidth / ARTWORK_ASPECT_RATIO) + footerAllowance,
          radius: customWidth >= 180 ? 12 : customWidth >= 110 ? 10 : 8,
          borderWidth: customWidth >= 180 ? 2.2 : 1.75,
        }
      : size === "fill" && !shouldShowFooter
      ? { ...baseDim, aspectRatio: ARTWORK_ASPECT_RATIO }
      : baseDim;

  // Collectible dark medieval frame colors
  const borderColor = faceDown
    ? selected
      ? "#D4AF37"
      : "#967341"
    : disabled
    ? "#3B4254"
    : isWerewolf
    ? selected
      ? "#E04F4B"
      : "#9E2A2B"
    : selected
    ? "#D4AF37"
    : "#967341";

  const glowStyle = disabled
    ? gothicElevation.low
    : selected
    ? isWerewolf
      ? gothicElevation.crimsonGlow
      : gothicElevation.goldGlow
    : gothicElevation.ironDepth;

  const roleName = role ? localize(role.names) : "";
  const factionLabel = isWerewolf ? t("teamWerewolf") : t("teamVillage");
  const computedA11yLabel =
    accessibilityLabel ||
    (faceDown
      ? t("tapCardToReveal")
      : [roleName, factionLabel, badge ? `${badge}` : null]
          .filter(Boolean)
          .join(", "));

  const plaqueBg = selected
    ? isWerewolf
      ? "#281317"
      : "#231C12"
    : isWerewolf
    ? "#1A1118"
    : "#121829";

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
          backgroundColor: "#0E1323",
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
        // Face-down ornate medieval card back with wolf-and-moon crest
        <View
          style={[
            styles.cardBack,
            { borderRadius: Math.max(2, dim.radius - 2) },
          ]}
        >
          <View style={styles.backLattice}>
            <View
              style={[
                styles.backInnerBorder,
                { borderColor: selected ? "#D4AF37" : "#967341" },
              ]}
            >
              {/* Subtle geometric cross-axis filigree lines */}
              <View pointerEvents="none" style={styles.backAxisVertical} />
              <View pointerEvents="none" style={styles.backAxisHorizontal} />

              <View style={[styles.cornerTL, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerTR, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerBL, { borderColor: "#D4AF37" }]} />
              <View style={[styles.cornerBR, { borderColor: "#D4AF37" }]} />

              <View style={styles.backSeal}>
                {!isSmallCard && (
                  <View style={styles.backDiamondAccent} />
                )}
                <View
                  style={[
                    styles.backSealOuterRing,
                    isSmallCard && {
                      width: 34,
                      height: 34,
                      borderRadius: 17,
                      padding: 2,
                    },
                    numericWidth >= 200 && {
                      width: 88,
                      height: 88,
                      borderRadius: 44,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.backSealInnerRing,
                      isSmallCard && { borderRadius: 14 },
                      numericWidth >= 200 && { borderRadius: 38 },
                    ]}
                  >
                    <Image
                      source={WEREWOLF_CREST}
                      fadeDuration={0}
                      style={styles.backCrestImage}
                      resizeMode="contain"
                    />
                  </View>
                </View>
                {!isSmallCard && (
                  <View style={styles.backTitleBlock}>
                    <Text
                      style={[
                        styles.backTitle,
                        type.caption,
                        numericWidth >= 200 && { fontSize: 11, letterSpacing: 2 },
                      ]}
                      numberOfLines={1}
                    >
                      THE WEREWOLF
                    </Text>
                    <View style={styles.backRule} />
                  </View>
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
                backgroundColor: cardMeta.backgroundColor || "#0E1323",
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
                  backgroundColor: plaqueBg,
                  borderTopColor: isWerewolf
                    ? selected
                      ? "#E04F4B"
                      : "rgba(185, 43, 39, 0.65)"
                    : selected
                    ? "#D4AF37"
                    : "rgba(150, 115, 65, 0.65)",
                },
              ]}
            >
              {showFaction && (
                <View style={styles.factionRow}>
                  <View
                    style={[
                      styles.factionDot,
                      {
                        backgroundColor: isWerewolf ? "#E04F4B" : "#D4AF37",
                      },
                    ]}
                  />
                  <Text
                    style={[
                      styles.factionText,
                      type.caption,
                      {
                        color: isWerewolf ? "#F08C89" : "#E5C168",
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
                      {
                        backgroundColor: isWerewolf ? "#E04F4B" : "#D4AF37",
                      },
                    ]}
                  />
                </View>
              )}
              <Text
                style={[
                  styles.roleTitle,
                  type.card,
                  {
                    color: disabled ? "#8A8275" : "#F2E8D5",
                    fontSize:
                      numericWidth >= 220
                        ? 14
                        : numericWidth >= 150
                        ? 12
                        : 10.5,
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
                top: isSmallCard ? 2.5 : 3.5,
                left: isSmallCard ? 2.5 : 3.5,
                right: isSmallCard ? 2.5 : 3.5,
                bottom: isSmallCard ? 2.5 : 3.5,
                borderColor: disabled
                  ? "rgba(138, 130, 117, 0.25)"
                  : isWerewolf
                  ? selected
                    ? "rgba(224, 79, 75, 0.65)"
                    : "rgba(185, 43, 39, 0.42)"
                  : selected
                  ? "rgba(212, 175, 55, 0.65)"
                  : "rgba(150, 115, 65, 0.42)",
                borderRadius: Math.max(2, dim.radius - 4),
              },
            ]}
          >
            <View
              style={[
                styles.cornerTL,
                {
                  borderColor: disabled
                    ? "#525866"
                    : isWerewolf
                    ? "#E04F4B"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerTR,
                {
                  borderColor: disabled
                    ? "#525866"
                    : isWerewolf
                    ? "#E04F4B"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerBL,
                {
                  borderColor: disabled
                    ? "#525866"
                    : isWerewolf
                    ? "#E04F4B"
                    : "#D4AF37",
                },
              ]}
            />
            <View
              style={[
                styles.cornerBR,
                {
                  borderColor: disabled
                    ? "#525866"
                    : isWerewolf
                    ? "#E04F4B"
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
                  backgroundColor: isWerewolf ? "#6E1418" : "#2D2310",
                  borderColor: isWerewolf ? "#E04F4B" : "#D4AF37",
                },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: isWerewolf ? "#FFD6D8" : "#FDE68A" },
                ]}
              >
                {badge}
              </Text>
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
    backgroundColor: "#0E1323",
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
    backgroundColor: "rgba(8, 11, 20, 0.44)",
  },
  innerBorder: {
    position: "absolute",
    borderWidth: 1,
  },
  cornerTL: {
    position: "absolute",
    top: 2,
    left: 2,
    width: 7,
    height: 7,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerTR: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 7,
    height: 7,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
  },
  cornerBL: {
    position: "absolute",
    bottom: 2,
    left: 2,
    width: 7,
    height: 7,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
  },
  cornerBR: {
    position: "absolute",
    bottom: 2,
    right: 2,
    width: 7,
    height: 7,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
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
  statusBadge: {
    position: "absolute",
    top: 7,
    left: 7,
    zIndex: 10,
  },
  // Collectible Card Back styles
  cardBack: {
    flex: 1,
    backgroundColor: "#0B0F1C",
    padding: 5,
  },
  backLattice: {
    flex: 1,
    backgroundColor: "#13192B",
    borderRadius: 6,
    padding: 5,
    borderWidth: 1,
    borderColor: "rgba(150, 115, 65, 0.35)",
  },
  backInnerBorder: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 4,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#090D18",
    overflow: "hidden",
  },
  backAxisVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    backgroundColor: "rgba(212, 175, 55, 0.12)",
  },
  backAxisHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.12)",
  },
  backSeal: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 6,
  },
  backDiamondAccent: {
    width: 6,
    height: 6,
    backgroundColor: "#D4AF37",
    transform: [{ rotate: "45deg" }],
    opacity: 0.85,
  },
  backSealOuterRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
    borderColor: "#D4AF37",
    backgroundColor: "#141A2C",
    padding: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  backSealInnerRing: {
    flex: 1,
    width: "100%",
    height: "100%",
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.45)",
    backgroundColor: "#0B0F1C",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  backCrestImage: {
    width: "88%",
    height: "88%",
  },
  backTitleBlock: {
    alignItems: "center",
    gap: 3,
  },
  backTitle: {
    color: "#D4AF37",
    fontWeight: "900",
    letterSpacing: 1.6,
    fontSize: 9.5,
    textAlign: "center",
  },
  backRule: {
    width: 32,
    height: 1.5,
    backgroundColor: "#967341",
    borderRadius: 1,
  },
});
