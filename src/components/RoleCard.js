import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  AccessibilityInfo,
  Platform,
} from "react-native";
import { getTypography, gothicElevation } from "../theme";
import GothicIcon from "./GothicIcon";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import {
  getRoleCardAsset,
  getRoleCardMeta,
  ARTWORK_ASPECT_RATIO,
} from "../data/roleCards";

export const CARD_LORE_FONT_FAMILY = Platform.select({
  ios: "Georgia",
  android: "serif",
  web: "Georgia, 'Times New Roman', serif",
  default: "serif",
});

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

export function resolveRoleDescription(role, localize, fallback = "") {
  if (!role || typeof localize !== "function") return fallback;
  const source = role.detailedDescriptions || role.descriptions;
  const text = source ? localize(source) : "";
  if (typeof text === "string" && text.trim().length > 0) {
    return text;
  }
  return fallback;
}

export function resolveRoleShortDescription(role, localize, fallback = "") {
  if (!role || typeof localize !== "function") return fallback;
  const source = role.descriptions;
  const text = source ? localize(source) : "";
  if (typeof text === "string" && text.trim().length > 0) {
    return text.trim();
  }
  return fallback;
}

export function renderFormattedRoleMechanics(text, isRTL, isWerewolf, numericWidth, type) {
  if (!text || typeof text !== "string") return null;

  const lines = text.split("\n");
  const elements = [];

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const trimmed = rawLine.trim();
    if (!trimmed) {
      elements.push(<View key={"sp-" + i} style={{ height: 4 }} />);
      continue;
    }

    const isBullet = trimmed.startsWith("- ") || trimmed.startsWith("• ") || trimmed.startsWith("* ");
    if (isBullet) {
      const bulletContent = trimmed.replace(/^[-•*]\s*/, "");
      const colonIdx = bulletContent.indexOf(":");

      let heading = null;
      let body = bulletContent;
      if (colonIdx !== -1) {
        heading = bulletContent.substring(0, colonIdx).trim();
        body = bulletContent.substring(colonIdx + 1).trim();
      }

      elements.push(
        <View
          key={"line-" + i}
          style={[
            styles.bulletRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Text
            style={[
              styles.bulletGem,
              {
                color: isWerewolf ? "#E04F4B" : "#D4AF37",
                marginRight: isRTL ? 0 : 2,
                marginLeft: isRTL ? 2 : 0,
              },
            ]}
          >
            ◈{" "}
          </Text>
          <Text
            style={[
              styles.loreDescriptionText,
              type.body,
              {
                fontFamily: isRTL ? undefined : CARD_LORE_FONT_FAMILY,
                color: "#F2E8D5",
                fontSize:
                  numericWidth >= 200
                    ? 11.5
                    : numericWidth >= 145
                    ? 10.2
                    : 9.2,
                lineHeight:
                  numericWidth >= 200
                    ? 16.5
                    : numericWidth >= 145
                    ? 14.5
                    : 13,
                textAlign: isRTL ? "right" : "left",
                writingDirection: isRTL ? "rtl" : "ltr",
                flex: 1,
              },
            ]}
          >
            {heading ? (
              <Text
                style={{
                  fontWeight: "800",
                  color: isWerewolf ? "#FFD6D8" : "#FDE68A",
                }}
              >
                {heading}:{" "}
              </Text>
            ) : null}
            {body}
          </Text>
        </View>
      );
    } else {
      elements.push(
        <Text
          key={"line-" + i}
          style={[
            styles.loreDescriptionText,
            type.body,
            {
              fontFamily: isRTL ? undefined : CARD_LORE_FONT_FAMILY,
              color: "#F2E8D5",
              fontSize:
                numericWidth >= 200
                  ? 12
                  : numericWidth >= 145
                  ? 10.8
                  : 9.8,
              lineHeight:
                numericWidth >= 200
                  ? 17
                  : numericWidth >= 145
                  ? 15
                  : 13.5,
              textAlign: isRTL ? "right" : "left",
              writingDirection: isRTL ? "rtl" : "ltr",
              marginBottom: 4,
            },
          ]}
        >
          {trimmed}
        </Text>
      );
    }
  }

  return elements;
}

function RoleCard({
  role: roleProp,
  size = "medium",
  width: customWidth,
  faceDown = false,
  neutralBack = false,
  flippable = false,
  flipped: controlledFlipped,
  defaultFlipped = false,
  onFlipChange,
  showFlipBadge = true,
  showShortDescription = false,
  onScrollBeginDrag: externalOnScrollBeginDrag,
  onScrollEndDrag: externalOnScrollEndDrag,
  playerId,
  resetKey,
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

  const canFlip = Boolean(flippable && !faceDown && role);
  const isControlled = typeof controlledFlipped === "boolean";
  const [internalFlipped, setInternalFlipped] = useState(Boolean(defaultFlipped));
  const isFlipped = canFlip
    ? isControlled
      ? controlledFlipped
      : internalFlipped
    : false;

  const isFlippedRef = useRef(isFlipped);
  isFlippedRef.current = isFlipped;

  const targetValue = isFlipped ? 1 : 0;
  const currentFlippedTargetRef = useRef(targetValue);

  const flipAnim = useRef(new Animated.Value(targetValue)).current;
  const reduceMotionRef = useRef(false);
  const lastTapTimeRef = useRef(0);

  const scrollRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [visibleHeight, setVisibleHeight] = useState(0);
  const [scrollY, setScrollY] = useState(0);
  const [isAtBottom, setIsAtBottom] = useState(false);

  // Gesture discrimination refs
  const touchStartYRef = useRef(0);
  const touchStartXRef = useRef(0);
  const touchStartTimeRef = useRef(0);
  const hasMovedRef = useRef(false);
  const isDraggingRef = useRef(false);
  const lastScrollActivityRef = useRef(0);

  // Reset scroll position to top when role or player changes
  useEffect(() => {
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    setScrollY(0);
    setIsAtBottom(false);
  }, [resolvedRoleId, playerId, resetKey]);

  // Reset scroll position when card is placed face down
  useEffect(() => {
    if (faceDown) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      setScrollY(0);
      setIsAtBottom(false);
    }
  }, [faceDown]);

  useEffect(() => {
    let mounted = true;
    if (AccessibilityInfo && typeof AccessibilityInfo.isReduceMotionEnabled === "function") {
      AccessibilityInfo.isReduceMotionEnabled()
        .then((enabled) => {
          if (mounted) reduceMotionRef.current = Boolean(enabled);
        })
        .catch(() => {});
    }
    return () => {
      mounted = false;
    };
  }, []);

  // Reset internal flip state if the underlying role changes
  useEffect(() => {
    if (!isControlled) {
      const resetValue = defaultFlipped ? 1 : 0;
      setInternalFlipped(Boolean(defaultFlipped));
      isFlippedRef.current = Boolean(defaultFlipped);
      currentFlippedTargetRef.current = resetValue;
      flipAnim.stopAnimation();
      flipAnim.setValue(resetValue);
    }
  }, [resolvedRoleId, defaultFlipped, isControlled, flipAnim]);

  // Synchronize animation whenever controlled or internal flip state updates
  useEffect(() => {
    if (!canFlip) {
      flipAnim.stopAnimation();
      flipAnim.setValue(0);
      currentFlippedTargetRef.current = 0;
      return;
    }
    const nextTarget = isFlipped ? 1 : 0;
    if (currentFlippedTargetRef.current === nextTarget) {
      return;
    }
    currentFlippedTargetRef.current = nextTarget;
    flipAnim.stopAnimation();
    if (reduceMotionRef.current) {
      flipAnim.setValue(nextTarget);
    } else {
      Animated.timing(flipAnim, {
        toValue: nextTarget,
        duration: 340,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    }
  }, [isFlipped, canFlip, flipAnim]);

  const handleToggleFlip = useCallback(() => {
    if (!canFlip) {
      if (onPress) onPress();
      return;
    }

    // If currently flipped to the back, prevent flip if user was scrolling or dragging
    if (isFlippedRef.current) {
      const now = Date.now();
      const timeSinceScroll = now - lastScrollActivityRef.current;
      const touchDuration =
        touchStartTimeRef.current > 0 ? now - touchStartTimeRef.current : 0;
      if (
        hasMovedRef.current ||
        isDraggingRef.current ||
        timeSinceScroll < 600 ||
        (touchStartTimeRef.current > 0 && touchDuration > 350)
      ) {
        hasMovedRef.current = false;
        return;
      }
    }

    const now = Date.now();
    if (now - lastTapTimeRef.current < 80) {
      return;
    }
    lastTapTimeRef.current = now;

    const next = !isFlippedRef.current;
    isFlippedRef.current = next;
    if (!isControlled) {
      setInternalFlipped(next);
    }
    if (onFlipChange) {
      onFlipChange(next, role);
    }
    if (onPress) {
      onPress(role, next);
    }
  }, [canFlip, isControlled, onFlipChange, onPress, role]);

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
  const shortDescriptionText = showShortDescription
    ? resolveRoleShortDescription(role, localize, "")
    : "";
  const hasShortDescription = Boolean(
    showShortDescription && shortDescriptionText && !isSmallCard
  );
  const shouldShowFooter = Boolean(showName && role && !isSmallCard);
  const footerAllowance = shouldShowFooter
    ? hasShortDescription
      ? numericWidth >= 220
        ? 96
        : numericWidth >= 150
        ? 82
        : 68
      : numericWidth >= 220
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
  const roleDescription = resolveRoleDescription(
    role,
    localize,
    t("roleDescriptionUnavailable"),
  );

  const computedA11yLabel =
    accessibilityLabel ||
    (faceDown
      ? t("tapCardToReveal")
      : canFlip
      ? isFlipped
        ? `${roleName}, ${factionLabel}. ${roleDescription}. ${t("tapCardToFlipBack")}`
        : `${roleName}, ${factionLabel}${badge ? `, ${badge}` : ""}. ${t("tapCardToFlip")}`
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

  const innerCornerColor = disabled
    ? "#525866"
    : isWerewolf
    ? "#E04F4B"
    : "#D4AF37";

  const innerHairlineColor = disabled
    ? "rgba(138, 130, 117, 0.25)"
    : isWerewolf
    ? selected
      ? "rgba(224, 79, 75, 0.65)"
      : "rgba(185, 43, 39, 0.42)"
    : selected
    ? "rgba(212, 175, 55, 0.65)"
    : "rgba(150, 115, 65, 0.42)";

  // Built-in subtle flip affordance badge when flippable and no custom statusBadge is provided
  const resolvedStatusBadge =
    statusBadge !== undefined && statusBadge !== null ? (
      statusBadge
    ) : canFlip && showFlipBadge && !isSmallCard ? (
      <View
        pointerEvents="none"
        style={[
          styles.flipHintPill,
          {
            borderColor: isWerewolf
              ? selected
                ? "#E04F4B"
                : "#9E2A2B"
              : selected
              ? "#D4AF37"
              : "#967341",
          },
        ]}
      >
        <Text
          style={[
            styles.flipHintPillText,
            { color: isWerewolf ? "#F08C89" : "#FDE68A" },
          ]}
        >
          i
        </Text>
      </View>
    ) : null;

  const frontFaceContent = (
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

          {hasShortDescription && (
            <View style={styles.shortDescContainer}>
              <View
                style={[
                  styles.shortDescDivider,
                  {
                    backgroundColor: isWerewolf
                      ? "rgba(224, 79, 75, 0.35)"
                      : "rgba(212, 175, 55, 0.35)",
                  },
                ]}
              />
              <Text
                style={[
                  styles.shortDescText,
                  type.body,
                  {
                    fontFamily: isRTL ? undefined : CARD_LORE_FONT_FAMILY,
                    color: isWerewolf ? "#F6C5C7" : "#F2E8D5",
                    fontSize:
                      numericWidth >= 220
                        ? 11
                        : numericWidth >= 150
                        ? 9.5
                        : 8.5,
                    lineHeight:
                      numericWidth >= 220
                        ? 15
                        : numericWidth >= 150
                        ? 13
                        : 11.5,
                    textAlign: "center",
                    writingDirection: isRTL ? "rtl" : "ltr",
                  },
                ]}
                numberOfLines={3}
              >
                {shortDescriptionText}
              </Text>
            </View>
          )}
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
            borderColor: innerHairlineColor,
            borderRadius: Math.max(2, dim.radius - 4),
          },
        ]}
      >
        <View style={[styles.cornerTL, { borderColor: innerCornerColor }]} />
        <View style={[styles.cornerTR, { borderColor: innerCornerColor }]} />
        <View style={[styles.cornerBL, { borderColor: innerCornerColor }]} />
        <View style={[styles.cornerBR, { borderColor: innerCornerColor }]} />
      </View>

      {/* Top-left status badge if provided */}
      {resolvedStatusBadge !== null && (
        <View style={styles.statusBadge}>{resolvedStatusBadge}</View>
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
  );

  const canScroll = Boolean(visibleHeight > 0 && contentHeight > visibleHeight + 4);

  const handleScroll = useCallback((e) => {
    const y = e.nativeEvent?.contentOffset?.y ?? 0;
    setScrollY(y);
    if (isDraggingRef.current) {
      lastScrollActivityRef.current = Date.now();
    }
    const layoutH = e.nativeEvent?.layoutMeasurement?.height ?? visibleHeight;
    const contentH = e.nativeEvent?.contentSize?.height ?? contentHeight;
    const atBottom = y >= contentH - layoutH - 8;
    setIsAtBottom(atBottom);
  }, [visibleHeight, contentHeight]);

  const handleContentSizeChange = useCallback((_w, h) => {
    setContentHeight(h);
  }, []);

  const handleScrollViewLayout = useCallback((e) => {
    setVisibleHeight(e.nativeEvent.layout.height);
  }, []);

  const handleScrollBeginDrag = useCallback(
    (e) => {
      isDraggingRef.current = true;
      hasMovedRef.current = true;
      lastScrollActivityRef.current = Date.now();
      if (externalOnScrollBeginDrag) {
        externalOnScrollBeginDrag(e);
      }
    },
    [externalOnScrollBeginDrag]
  );

  const handleScrollEndDrag = useCallback(
    (e) => {
      isDraggingRef.current = false;
      lastScrollActivityRef.current = Date.now();
      if (externalOnScrollEndDrag) {
        externalOnScrollEndDrag(e);
      }
    },
    [externalOnScrollEndDrag]
  );

  const handleMomentumScrollBegin = useCallback(() => {
    isDraggingRef.current = true;
    lastScrollActivityRef.current = Date.now();
  }, []);

  const handleMomentumScrollEnd = useCallback(() => {
    isDraggingRef.current = false;
    lastScrollActivityRef.current = Date.now();
  }, []);

  const handleTouchStart = useCallback((e) => {
    touchStartTimeRef.current = Date.now();
    touchStartYRef.current = e.nativeEvent?.pageY ?? 0;
    touchStartXRef.current = e.nativeEvent?.pageX ?? 0;
    hasMovedRef.current = false;
  }, []);

  const handleTouchMove = useCallback((e) => {
    const pageY = e.nativeEvent?.pageY ?? 0;
    const pageX = e.nativeEvent?.pageX ?? 0;
    const dy = Math.abs(pageY - touchStartYRef.current);
    const dx = Math.abs(pageX - touchStartXRef.current);
    if (dy > 6 || dx > 6) {
      hasMovedRef.current = true;
      lastScrollActivityRef.current = Date.now();
    }
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (hasMovedRef.current) {
      lastScrollActivityRef.current = Date.now();
    }
  }, []);

  const handleTouchEndBack = useCallback(
    (e) => {
      const pageY = e.nativeEvent?.pageY ?? touchStartYRef.current;
      const pageX = e.nativeEvent?.pageX ?? touchStartXRef.current;
      const dy = Math.abs(pageY - touchStartYRef.current);
      const dx = Math.abs(pageX - touchStartXRef.current);
      const now = Date.now();
      const timeSinceScroll = now - lastScrollActivityRef.current;
      const touchDuration =
        touchStartTimeRef.current > 0 ? now - touchStartTimeRef.current : 0;

      if (
        hasMovedRef.current ||
        isDraggingRef.current ||
        dy > 6 ||
        dx > 6 ||
        timeSinceScroll < 600 ||
        (touchStartTimeRef.current > 0 && touchDuration > 350)
      ) {
        hasMovedRef.current = false;
        return;
      }
      handleToggleFlip();
    },
    [handleToggleFlip]
  );

  // Reverse Lore/Description side for flippable role cards
  const descriptionBackContent = canFlip ? (
    <View
      style={[
        styles.loreBackOuter,
        {
          borderRadius: Math.max(2, dim.radius - 2),
          backgroundColor: isWerewolf ? "#110B10" : "#0B0F1C",
        },
      ]}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEndBack}
    >
      <View
        style={[
          styles.loreBackChamber,
          {
            backgroundColor: isWerewolf ? "#1A1016" : "#111626",
            borderColor: innerHairlineColor,
            borderRadius: Math.max(2, dim.radius - 4),
            paddingHorizontal: numericWidth >= 200 ? 12 : numericWidth >= 145 ? 9 : 7,
            paddingTop: numericWidth >= 200 ? 11 : numericWidth >= 145 ? 8 : 6,
            paddingBottom: numericWidth >= 200 ? 8 : 6,
          },
        ]}
      >
        {/* Gothic corner brackets matching front face */}
        <View pointerEvents="none" style={[styles.cornerTL, { borderColor: innerCornerColor }]} />
        <View pointerEvents="none" style={[styles.cornerTR, { borderColor: innerCornerColor }]} />
        <View pointerEvents="none" style={[styles.cornerBL, { borderColor: innerCornerColor }]} />
        <View pointerEvents="none" style={[styles.cornerBR, { borderColor: innerCornerColor }]} />

        {/* Header: Faction & Role Title (tappable to flip back) */}
        <View style={styles.loreHeaderPressable}>
          <View
            style={[
              styles.factionRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.factionDot,
                { backgroundColor: isWerewolf ? "#E04F4B" : "#D4AF37" },
              ]}
            />
            <Text
              style={[
                styles.factionText,
                type.caption,
                {
                  color: isWerewolf ? "#F08C89" : "#E5C168",
                  fontSize: numericWidth >= 200 ? 9.5 : numericWidth >= 145 ? 8 : 7,
                },
              ]}
              numberOfLines={1}
            >
              {factionLabel}
            </Text>
            <View
              style={[
                styles.factionDot,
                { backgroundColor: isWerewolf ? "#E04F4B" : "#D4AF37" },
              ]}
            />
          </View>

          <Text
            style={[
              styles.loreRoleTitle,
              type.card,
              {
                color: isWerewolf ? "#FFD6D8" : "#FDE68A",
                fontSize:
                  numericWidth >= 200
                    ? 14.5
                    : numericWidth >= 145
                    ? 12
                    : 10.5,
              },
            ]}
            numberOfLines={1}
          >
            {roleName.toUpperCase()}
          </Text>

          <View style={styles.loreDividerRow}>
            <View
              style={[
                styles.loreDividerLine,
                {
                  backgroundColor: isWerewolf
                    ? "rgba(224, 79, 75, 0.42)"
                    : "rgba(212, 175, 55, 0.42)",
                },
              ]}
            />
            <View
              style={[
                styles.loreDividerGem,
                { backgroundColor: isWerewolf ? "#E04F4B" : "#D4AF37" },
              ]}
            />
            <View
              style={[
                styles.loreDividerLine,
                {
                  backgroundColor: isWerewolf
                    ? "rgba(224, 79, 75, 0.42)"
                    : "rgba(212, 175, 55, 0.42)",
                },
              ]}
            />
          </View>
        </View>

        {/* Scrollable authoritative role description */}
        <ScrollView
          ref={scrollRef}
          style={styles.loreScroll}
          contentContainerStyle={[styles.loreScrollContent, { alignItems: isRTL ? "flex-end" : "flex-start" }]}
          nestedScrollEnabled={true}
          showsVerticalScrollIndicator={canScroll}
          bounces={false}
          scrollEventThrottle={16}
          onScroll={handleScroll}
          onContentSizeChange={handleContentSizeChange}
          onLayout={handleScrollViewLayout}
          onScrollBeginDrag={handleScrollBeginDrag}
          onScrollEndDrag={handleScrollEndDrag}
          onMomentumScrollBegin={handleMomentumScrollBegin}
          onMomentumScrollEnd={handleMomentumScrollEnd}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <View style={styles.loreBodyPressable}>
            {renderFormattedRoleMechanics(
              roleDescription,
              isRTL,
              isWerewolf,
              numericWidth,
              type
            )}
          </View>
        </ScrollView>

        {/* Subtle scroll indication when content exceeds visible viewport */}
        {canScroll && !isAtBottom && (
          <View pointerEvents="none" style={styles.scrollHintContainer}>
            <View
              style={[
                styles.scrollHintBadge,
                {
                  borderColor: isWerewolf
                    ? "rgba(224, 79, 75, 0.45)"
                    : "rgba(212, 175, 55, 0.45)",
                  backgroundColor: isWerewolf
                    ? "rgba(35, 17, 21, 0.92)"
                    : "rgba(27, 24, 18, 0.92)",
                },
              ]}
            >
              <Text
                style={[
                  styles.scrollHintGlyph,
                  { color: isWerewolf ? "#F08C89" : "#D4AF37" },
                ]}
              >
                ▾
              </Text>
            </View>
          </View>
        )}

        {/* Subtle bottom flip-back footer */}
        <View
          style={[
            styles.loreFooterRow,
            {
              borderTopColor: isWerewolf
                ? "rgba(224, 79, 75, 0.25)"
                : "rgba(212, 175, 55, 0.25)",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <Text
            style={[
              styles.loreFlipBackHint,
              type.caption,
              {
                color: isWerewolf ? "#F08C89" : "#D4AF37",
                fontSize: numericWidth >= 200 ? 9.5 : 8,
              },
            ]}
            numberOfLines={1}
          >
            ↻ {t("tapCardToFlipBack")}
          </Text>
        </View>
      </View>
    </View>
  ) : null;

  if (canFlip) {
    const frontRotateY = flipAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ["0deg", "180deg"],
      extrapolate: "clamp",
    });
    const backRotateY = flipAnim.interpolate({
      inputRange: [0, 1],
      outputRange: ["-180deg", "0deg"],
      extrapolate: "clamp",
    });
    const frontOpacity = flipAnim.interpolate({
      inputRange: [0, 0.49, 0.5, 1],
      outputRange: [1, 1, 0, 0],
      extrapolate: "clamp",
    });
    const backOpacity = flipAnim.interpolate({
      inputRange: [0, 0.5, 0.51, 1],
      outputRange: [0, 0, 1, 1],
      extrapolate: "clamp",
    });

    const faceDimensions =
      dim.width === "100%"
        ? { width: "100%", aspectRatio: dim.aspectRatio }
        : { width: dim.width, height: dim.height, aspectRatio: dim.aspectRatio };

    const containerDimensions = faceDimensions;

    return (
      <Pressable
        disabled={isFlipped}
        onPress={handleToggleFlip}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        cancelable={true}
        blockNativeResponder={false}
        accessibilityRole="button"
        accessibilityLabel={computedA11yLabel}
        style={({ pressed }) => [
          styles.pressable,
          containerDimensions,
          {
            borderRadius: dim.radius,
            position: "relative",
          },
          glowStyle,
          pressed && !isFlipped && styles.pressed,
          style,
        ]}
        testID={testID}
      >
        {/* Front Face */}
        <Animated.View
          pointerEvents={isFlipped ? "none" : "auto"}
          style={[
            styles.flipFaceContainer,
            faceDimensions,
            {
              borderRadius: dim.radius,
              borderColor,
              borderWidth: dim.borderWidth,
              backgroundColor: "#0E1323",
              opacity: frontOpacity,
              transform: [{ perspective: 1000 }, { rotateY: frontRotateY }],
              zIndex: isFlipped ? 0 : 2,
            },
          ]}
        >
          {frontFaceContent}
        </Animated.View>

        {/* Reverse Description Face */}
        <Animated.View
          pointerEvents={isFlipped ? "auto" : "none"}
          style={[
            styles.flipFaceContainer,
            styles.flipFaceBack,
            faceDimensions,
            {
              borderRadius: dim.radius,
              borderColor,
              borderWidth: dim.borderWidth,
              backgroundColor: isWerewolf ? "#110B10" : "#0B0F1C",
              opacity: backOpacity,
              transform: [{ perspective: 1000 }, { rotateY: backRotateY }],
              zIndex: isFlipped ? 2 : 0,
            },
          ]}
        >
          {descriptionBackContent}
        </Animated.View>
      </Pressable>
    );
  }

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
                    {neutralBack ? (
                      <GothicIcon
                        name="lock"
                        size={isSmallCard ? 16 : numericWidth >= 200 ? 38 : 26}
                        color={selected ? "#FDE68A" : "#D4AF37"}
                      />
                    ) : (
                      <Image
                        source={WEREWOLF_CREST}
                        fadeDuration={0}
                        style={styles.backCrestImage}
                        resizeMode="contain"
                      />
                    )}
                  </View>
                </View>
                {!isSmallCard && (
                  <View style={styles.backTitleBlock}>
                    <Text
                      style={[
                        styles.backTitle,
                        type.caption,
                        numericWidth >= 200 && { fontSize: 11, letterSpacing: 2 },
                        neutralBack && { color: selected ? "#FDE68A" : "#D4AF37" },
                      ]}
                      numberOfLines={1}
                    >
                      {neutralBack
                        ? (t("secretRoleCard") || "SECRET ROLE").toUpperCase()
                        : "THE WEREWOLF"}
                    </Text>
                    <View style={styles.backRule} />
                  </View>
                )}
              </View>
            </View>
          </View>
        </View>
      ) : (
        frontFaceContent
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
  pressedFace: {
    opacity: 0.94,
  },
  fullFillPressable: {
    flex: 1,
    width: "100%",
    height: "100%",
  },
  flipFaceContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
    backfaceVisibility: "hidden",
  },
  flipFaceBack: {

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
  flipHintPill: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.2,
    backgroundColor: "rgba(11, 15, 28, 0.88)",
    alignItems: "center",
    justifyContent: "center",
  },
  flipHintPillText: {
    fontSize: 11.5,
    fontWeight: "900",
    fontStyle: "italic",
  },
  // Reverse Description Back styles
  loreBackOuter: {
    flex: 1,
    width: "100%",
    height: "100%",
    padding: 3.5,
  },
  loreBackChamber: {
    flex: 1,
    borderWidth: 1,
    position: "relative",
    justifyContent: "space-between",
    overflow: "hidden",
  },
  loreHeaderPressable: {
    alignItems: "center",
    paddingBottom: 4,
  },
  loreRoleTitle: {
    fontWeight: "900",
    letterSpacing: 0.9,
    marginTop: 2,
    textAlign: "center",
  },
  loreDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    width: "88%",
    marginTop: 5,
    gap: 5,
  },
  loreDividerLine: {
    flex: 1,
    height: 1,
  },
  loreDividerGem: {
    width: 4,
    height: 4,
    transform: [{ rotate: "45deg" }],
  },
  loreScroll: {
    flex: 1,
    width: "100%",
    minHeight: 0,
  },
  loreScrollContent: {
    flexGrow: 1,
    justifyContent: "flex-start",
    paddingTop: 6,
    paddingBottom: 16,
    paddingHorizontal: 4,
  },
  scrollHintContainer: {
    position: "absolute",
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  scrollHintBadge: {
    width: 20,
    height: 14,
    borderRadius: 4,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  scrollHintGlyph: {
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "900",
  },
  loreBodyPressable: {
    flexGrow: 1,
    justifyContent: "flex-start",
    width: "100%",
    alignSelf: "stretch",
  },
  loreDescriptionText: {
    fontWeight: "500",
  },
  shortDescContainer: {
    width: "100%",
    alignItems: "center",
    marginTop: 4,
    paddingTop: 3,
  },
  shortDescDivider: {
    width: "80%",
    height: 1,
    marginBottom: 4,
  },
  shortDescText: {
    fontWeight: "500",
    fontStyle: "italic",
    paddingHorizontal: 4,
  },
  bulletRow: {
    width: "100%",
    alignItems: "flex-start",
    marginBottom: 4,
  },
  bulletGem: {
    fontSize: 10,
    lineHeight: 16,
    marginRight: 2,
  },
  loreFooterRow: {
    borderTopWidth: 1,
    paddingTop: 4,
    marginTop: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  loreFlipBackHint: {
    fontWeight: "800",
    letterSpacing: 0.6,
    textTransform: "uppercase",
    opacity: 0.9,
  },
  // Collectible Sealed Card Back styles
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
