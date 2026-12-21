import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  Animated,
  Easing,
  Platform,
} from "react-native";
import {
  getCachedReduceMotion,
  loadReduceMotionPreference,
} from "../utils/reduceMotion";
import {
  getTypography,
  useStorybookTheme,
  STORYBOOK_MODES,
  STORYBOOK_NIGHT_COLORS,
} from "../theme";
import { StorybookIcon, ORNAMENTS, CREST_ASSET } from "../assets";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import {
  getRoleCardAsset,
  getRoleCardMeta,
  ARTWORK_ASPECT_RATIO,
} from "../data/roleCards";

const { CornerFlourish } = ORNAMENTS;

export const CARD_LORE_FONT_FAMILY = Platform.select({
  ios: "Georgia",
  android: "serif",
  web: "Georgia, 'Times New Roman', serif",
  default: "serif",
});

const WEREWOLF_CREST = CREST_ASSET;

const SIZES = {
  hero: { width: 252, height: 414, radius: 14, borderWidth: 2.5 },
  large: { width: 200, height: 332, radius: 12, borderWidth: 2 },
  medium: { width: 140, height: 238, radius: 10, borderWidth: 1.75 },
  roster: { width: 108, height: 188, radius: 9, borderWidth: 1.5 },
  compact: { width: 84, height: 126, radius: 8, borderWidth: 1.5 },
  mini: { width: 52, height: 78, radius: 6, borderWidth: 1.2 },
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
                color: isWerewolf
                  ? STORYBOOK_NIGHT_COLORS.factions.werewolf.text
                  : STORYBOOK_NIGHT_COLORS.goldInk,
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
                  color: isWerewolf
                    ? STORYBOOK_NIGHT_COLORS.factions.werewolf.text
                    : STORYBOOK_NIGHT_COLORS.goldInk,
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
  pageMode = STORYBOOK_MODES.DAY,
  style,
  testID,
}) {
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { colors: sbColors, elevation: sbElevation } = useStorybookTheme(pageMode);
  const nightBack = STORYBOOK_NIGHT_COLORS;

  const role = typeof roleProp === "string" ? getRoleById(roleProp) : roleProp;
  const resolvedRoleId =
    role?.id || (typeof roleProp === "string" ? roleProp : null);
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
  const useThumbnail = numericWidth <= 185 && size !== "hero" && size !== "large";
  const cardAsset = getRoleCardAsset(resolvedRoleId || roleProp, {
    thumbnail: useThumbnail,
  });
  const cardMeta = getRoleCardMeta(resolvedRoleId);

  const canFlip = Boolean(flippable && !faceDown && role);
  const isControlled = typeof controlledFlipped === "boolean";
  const [internalFlipped, setInternalFlipped] = useState(Boolean(defaultFlipped));
  const isFlipped = canFlip
    ? isControlled
      ? controlledFlipped
      : internalFlipped
    : false;
  const [hasFlippedOnce, setHasFlippedOnce] = useState(Boolean(defaultFlipped || isFlipped));
  const [loreReady, setLoreReady] = useState(Boolean(defaultFlipped || isFlipped));
  const shouldRenderLoreBack = Boolean(canFlip && (isFlipped || hasFlippedOnce));

  const isFlippedRef = useRef(isFlipped);
  isFlippedRef.current = isFlipped;

  const targetValue = isFlipped ? 1 : 0;
  const currentFlippedTargetRef = useRef(targetValue);

  const flipAnim = useRef(new Animated.Value(targetValue)).current;
  const reduceMotionRef = useRef(getCachedReduceMotion());
  const lastTapTimeRef = useRef(0);

  const scrollRef = useRef(null);
  const [contentHeight, setContentHeight] = useState(0);
  const [visibleHeight, setVisibleHeight] = useState(0);
  const scrollYRef = useRef(0);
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
    scrollYRef.current = 0;
    setIsAtBottom(false);
  }, [resolvedRoleId, playerId, resetKey]);

  // Reset scroll position when card is placed face down
  useEffect(() => {
    if (faceDown) {
      scrollRef.current?.scrollTo({ y: 0, animated: false });
      scrollYRef.current = 0;
      setIsAtBottom(false);
    }
  }, [faceDown]);

  useEffect(() => {
    let mounted = true;
    loadReduceMotionPreference().then((enabled) => {
      if (mounted) reduceMotionRef.current = Boolean(enabled);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (isFlipped && !hasFlippedOnce) {
      setHasFlippedOnce(true);
    }
  }, [isFlipped, hasFlippedOnce]);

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
      if (nextTarget === 1) setLoreReady(true);
    } else {
      Animated.timing(flipAnim, {
        toValue: nextTarget,
        duration: 180,
        easing: Easing.out(Easing.quad),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished && nextTarget === 1) {
          setLoreReady(true);
        }
      });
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
    if (next && !hasFlippedOnce) {
      setHasFlippedOnce(true);
    }
    if (!isControlled) {
      setInternalFlipped(next);
    }
    if (onFlipChange) {
      onFlipChange(next, role);
    }
    if (onPress) {
      onPress(role, next);
    }
  }, [canFlip, isControlled, hasFlippedOnce, onFlipChange, onPress, role]);

  const isWerewolf =
    role?.category === "werewolf" || role?.category === "werewolves";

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

  const isNeutral = role?.category === "neutral";
  const factionPalette = isWerewolf
    ? sbColors.factions.werewolf
    : isNeutral
    ? sbColors.factions.neutral
    : sbColors.factions.village;
  const nightFactionPalette = isWerewolf
    ? nightBack.factions.werewolf
    : isNeutral
    ? nightBack.factions.neutral
    : nightBack.factions.village;

  // Illuminated Storybook tipped-in book-plate framing colors (Day & Night aware)
  const borderColor = faceDown
    ? selected
      ? sbColors.goldLeaf
      : sbColors.borderStrong
    : disabled
    ? sbColors.border
    : selected
    ? factionPalette.border
    : sbColors.borderStrong;

  const glowStyle = disabled || numericWidth < 180
    ? sbElevation.none
    : selected
    ? sbElevation.card
    : sbElevation.none;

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

  const innerCornerColor = disabled
    ? sbColors.border
    : selected
    ? sbColors.goldLeaf
    : sbColors.borderStrong;

  const innerHairlineColor = disabled
    ? sbColors.border
    : selected
    ? factionPalette.border
    : sbColors.borderStrong;

  const cornerFlourishSize = numericWidth >= 180 ? 16 : 12;

  const resolvedStatusBadge =
    statusBadge !== undefined && statusBadge !== null ? statusBadge : null;

  const frontFaceContent = (
    <View
      style={[
        styles.cardFace,
        {
          borderRadius: Math.max(2, dim.radius - 2),
          backgroundColor: sbColors.cardMat,
        },
      ]}
    >
      <View
        style={[
          styles.artworkViewport,
          {
            backgroundColor: cardMeta.backgroundColor || sbColors.cardPlateBg,
            borderRadius: 0,
            borderWidth: 0,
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
            resizeMode="cover"
          />
        )}

        {/* Subtle dim overlay when disabled or eliminated */}
        {disabled && (
          <View
            pointerEvents="none"
            style={[styles.disabledOverlay, { backgroundColor: sbColors.scrim }]}
          />
        )}
      </View>

      {/* Non-overlapping integrated storybook ribbon nameplate */}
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
                  { backgroundColor: plaqueBorderColor, opacity: 0.45 },
                ]}
              />
              <Text
                style={[
                  styles.shortDescText,
                  type.body,
                  {
                    fontFamily: isRTL ? undefined : CARD_LORE_FONT_FAMILY,
                    color: sbColors.inkSecondary,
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

      {/* Subtle botanical corner flourishes on large/hero focal plates only */}
      {numericWidth >= 180 && (
        <View
          pointerEvents="none"
          style={[
            styles.innerBorder,
            {
              top: 3,
              left: 3,
              right: 3,
              bottom: 3,
              borderColor: "transparent",
              borderRadius: Math.max(2, dim.radius - 4),
            },
          ]}
        >
          <View style={styles.flourishTL}>
            <CornerFlourish color={innerCornerColor} size={cornerFlourishSize} position="tl" />
          </View>
          <View style={styles.flourishTR}>
            <CornerFlourish color={innerCornerColor} size={cornerFlourishSize} position="tr" />
          </View>
        </View>
      )}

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
              backgroundColor: factionPalette.accent,
              borderColor: factionPalette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              { color: factionPalette.onAccent },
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
    const y = Math.round(e.nativeEvent?.contentOffset?.y ?? 0);
    scrollYRef.current = y;
    if (isDraggingRef.current) {
      lastScrollActivityRef.current = Date.now();
    }
    const layoutH = e.nativeEvent?.layoutMeasurement?.height ?? visibleHeight;
    const contentH = e.nativeEvent?.contentSize?.height ?? contentHeight;
    const atBottom = y >= contentH - layoutH - 8;
    setIsAtBottom((prev) => (prev === atBottom ? prev : atBottom));
  }, [visibleHeight, contentHeight]);

  const handleContentSizeChange = useCallback((_w, h) => {
    const next = Math.round(Number(h) || 0);
    setContentHeight((prev) => (Math.abs(prev - next) < 1 ? prev : next));
  }, []);

  const handleScrollViewLayout = useCallback((e) => {
    const next = Math.round(Number(e?.nativeEvent?.layout?.height) || 0);
    setVisibleHeight((prev) => (Math.abs(prev - next) < 1 ? prev : next));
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

  const formattedRoleMechanics = useMemo(
    () =>
      shouldRenderLoreBack && loreReady
        ? renderFormattedRoleMechanics(
            roleDescription,
            isRTL,
            isWerewolf,
            numericWidth,
            type,
          )
        : null,
    [shouldRenderLoreBack, loreReady, roleDescription, isRTL, isWerewolf, numericWidth, type],
  );

  // Reverse Lore/Description side for flippable role cards (Moonlit Indigo book-lining folio)
  const descriptionBackContent = canFlip ? (
    <View
      style={[
        styles.loreBackOuter,
        {
          borderRadius: Math.max(2, dim.radius - 2),
          backgroundColor: nightBack.surfaceSunken,
        },
      ]}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEndBack}
    >
      {shouldRenderLoreBack && (
      <View
        style={[
          styles.loreBackChamber,
          {
            backgroundColor: nightBack.surface,
            borderColor: nightFactionPalette.border,
            borderRadius: Math.max(2, dim.radius - 4),
            paddingHorizontal: numericWidth >= 200 ? 12 : numericWidth >= 145 ? 9 : 7,
            paddingTop: numericWidth >= 200 ? 11 : numericWidth >= 145 ? 8 : 6,
            paddingBottom: numericWidth >= 200 ? 8 : 6,
          },
        ]}
      >
        {/* Botanical corner flourishes on large/hero lore folios only */}
        {numericWidth >= 180 && (
          <>
            <View pointerEvents="none" style={styles.flourishTL}>
              <CornerFlourish color={nightBack.goldLeaf} size={12} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.flourishTR}>
              <CornerFlourish color={nightBack.goldLeaf} size={12} position="tr" />
            </View>
          </>
        )}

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
                { backgroundColor: nightFactionPalette.text },
              ]}
            />
            <Text
              style={[
                styles.factionText,
                type.caption,
                {
                  color: nightFactionPalette.text,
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
                { backgroundColor: nightFactionPalette.text },
              ]}
            />
          </View>

          <Text
            style={[
              styles.loreRoleTitle,
              type.card,
              {
                color: nightBack.inkPrimary,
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
                { backgroundColor: nightFactionPalette.border, opacity: 0.65 },
              ]}
            />
            <View
              style={[
                styles.loreDividerGem,
                { backgroundColor: nightBack.goldLeaf },
              ]}
            />
            <View
              style={[
                styles.loreDividerLine,
                { backgroundColor: nightFactionPalette.border, opacity: 0.65 },
              ]}
            />
          </View>
        </View>

        {/* Scrollable authoritative role description (mounted after flip completes for 60fps spin) */}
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
            {loreReady ? formattedRoleMechanics : null}
          </View>
        </ScrollView>

        {/* Subtle scroll indication when content exceeds visible viewport */}
        {canScroll && !isAtBottom && (
          <View pointerEvents="none" style={styles.scrollHintContainer}>
            <View
              style={[
                styles.scrollHintBadge,
                {
                  borderColor: nightFactionPalette.border,
                  backgroundColor: nightBack.surfaceElevated,
                },
              ]}
            >
              <Text
                style={[
                  styles.scrollHintGlyph,
                  { color: nightBack.goldInk },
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
              borderTopColor: nightBack.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <Text
            style={[
              styles.loreFlipBackHint,
              type.caption,
              {
                color: nightBack.goldInk,
                fontSize: numericWidth >= 200 ? 9.5 : 8,
              },
            ]}
            numberOfLines={1}
          >
            ↻ {t("tapCardToFlipBack")}
          </Text>
        </View>
      </View>
      )}
    </View>
  ) : null;

  if (canFlip) {
    const faceDimensions =
      dim.width === "100%"
        ? { width: "100%", aspectRatio: dim.aspectRatio }
        : { width: dim.width, height: dim.height, aspectRatio: dim.aspectRatio };

    const containerDimensions = faceDimensions;

    if (!shouldRenderLoreBack) {
      return (
        <Pressable
          disabled={isFlipped}
          onPress={handleToggleFlip}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          {...(Platform.OS !== "web"
            ? { cancelable: true, blockNativeResponder: false }
            : null)}
          accessibilityRole="button"
          accessibilityLabel={computedA11yLabel}
          style={({ pressed }) => [
            styles.pressable,
            containerDimensions,
            {
              borderRadius: dim.radius,
              borderColor,
              borderWidth: dim.borderWidth,
              backgroundColor: sbColors.cardMat,
              overflow: "hidden",
            },
            glowStyle,
            pressed && styles.pressed,
            style,
          ]}
          testID={testID}
        >
          {frontFaceContent}
        </Pressable>
      );
    }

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

    return (
      <Pressable
        disabled={isFlipped}
        onPress={handleToggleFlip}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        {...(Platform.OS !== "web"
          ? { cancelable: true, blockNativeResponder: false }
          : null)}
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
              backgroundColor: sbColors.cardMat,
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
              borderColor: nightFactionPalette.border,
              borderWidth: dim.borderWidth,
              backgroundColor: nightBack.surfaceSunken,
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
          backgroundColor: faceDown ? nightBack.surfaceSunken : sbColors.cardMat,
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
        // Face-down Illuminated Storybook sealed card back with crest
        <View
          style={[
            styles.cardBack,
            {
              borderRadius: Math.max(2, dim.radius - 2),
              backgroundColor: nightBack.surfaceSunken,
            },
          ]}
        >
          <View
            style={[
              styles.backLattice,
              {
                backgroundColor: nightBack.surface,
                borderColor: nightBack.borderStrong,
              },
            ]}
          >
            <View
              style={[
                styles.backInnerBorder,
                {
                  borderColor: selected ? nightBack.goldLeaf : nightBack.borderStrong,
                  backgroundColor: nightBack.canvas,
                },
              ]}
            >
              <View
                pointerEvents="none"
                style={[styles.backAxisVertical, { backgroundColor: nightBack.border }]}
              />
              <View
                pointerEvents="none"
                style={[styles.backAxisHorizontal, { backgroundColor: nightBack.border }]}
              />

              <View style={styles.flourishTL}>
                <CornerFlourish color={nightBack.goldLeaf} size={13} position="tl" />
              </View>
              <View style={styles.flourishTR}>
                <CornerFlourish color={nightBack.goldLeaf} size={13} position="tr" />
              </View>
              <View style={styles.flourishBL}>
                <CornerFlourish color={nightBack.goldLeaf} size={13} position="bl" />
              </View>
              <View style={styles.flourishBR}>
                <CornerFlourish color={nightBack.goldLeaf} size={13} position="br" />
              </View>

              <View style={styles.backSeal}>
                {!isSmallCard && (
                  <View
                    style={[
                      styles.backDiamondAccent,
                      { backgroundColor: nightBack.goldLeaf },
                    ]}
                  />
                )}
                <View
                  style={[
                    styles.backSealOuterRing,
                    {
                      borderColor: nightBack.goldLeaf,
                      backgroundColor: nightBack.surfaceElevated,
                    },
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
                      {
                        borderColor: nightBack.borderStrong,
                        backgroundColor: nightBack.canvas,
                      },
                      isSmallCard && { borderRadius: 14 },
                      numericWidth >= 200 && { borderRadius: 38 },
                    ]}
                  >
                    {neutralBack ? (
                      <StorybookIcon
                        name="lock"
                        size={isSmallCard ? 16 : numericWidth >= 200 ? 34 : 24}
                        color={nightBack.goldInk}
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
                        { color: nightBack.goldInk },
                        numericWidth >= 200 && { fontSize: 11, letterSpacing: 2 },
                      ]}
                      numberOfLines={1}
                    >
                      {neutralBack
                        ? (t("secretRoleCard") || "SECRET ROLE").toUpperCase()
                        : t("appName").toUpperCase()}
                    </Text>
                    <View
                      style={[
                        styles.backRule,
                        { backgroundColor: nightBack.borderStrong },
                      ]}
                    />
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
  },
  artworkMat: {
    flex: 1,
    width: "100%",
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
  innerBorder: {
    position: "absolute",
  },
  flourishTL: { position: "absolute", top: 3, left: 3 },
  flourishTR: { position: "absolute", top: 3, right: 3 },
  flourishBL: { position: "absolute", bottom: 3, left: 3 },
  flourishBR: { position: "absolute", bottom: 3, right: 3 },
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
    padding: 5,
  },
  backLattice: {
    flex: 1,
    borderRadius: 6,
    padding: 5,
    borderWidth: 1,
  },
  backInnerBorder: {
    flex: 1,
    borderWidth: 1.5,
    borderRadius: 4,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  backAxisVertical: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
    opacity: 0.45,
  },
  backAxisHorizontal: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 1,
    opacity: 0.45,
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
    transform: [{ rotate: "45deg" }],
    opacity: 0.85,
  },
  backSealOuterRing: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 1.5,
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
    fontWeight: "900",
    letterSpacing: 1.6,
    fontSize: 9.5,
    textAlign: "center",
  },
  backRule: {
    width: 32,
    height: 1.5,
    borderRadius: 1,
  },
});
