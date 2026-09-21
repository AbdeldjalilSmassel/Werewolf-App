import React from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useTheme, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { getRoleCardAsset } from "../data/roleCards";
import IconButton from "./IconButton";
import PrimaryButton from "./PrimaryButton";
import AbilityCounter from "./AbilityCounter";

/**
 * Reusable RoleCard component.
 *
 * DESIGN PRINCIPLE: THE ARTWORK IS THE CARD.
 * - No outer borders, boxes, or card backgrounds around the artwork.
 * - No separate role name text rendered outside the card (the artwork contains the role name).
 * - Small 'i' info button is positioned INSIDE the card boundaries as an overlay.
 *
 * Supported variants:
 * - 'normal': Role card image with overlay 'i' info button.
 * - 'setup': Role card image in 2-column grid + minimal [- count +] stepper directly below.
 * - 'reveal': Centered, prominent responsive role card for the Role Reveal screen.
 * - 'inspection': Focused, well-proportioned role card for narrator player inspection.
 * - 'roster': Minimal player name header + role card in 2-column grid + narrator controls.
 */
export default function RoleCard({
  role,
  variant = "normal", // 'normal' | 'setup' | 'reveal' | 'inspection' | 'roster'
  onInfoPress,
  onPress,
  // Setup variant props
  quantity = 0,
  onIncrement,
  onDecrement,
  incrementDisabled = false,
  // Roster variant props
  playerName,
  isAlive = true,
  onToggleAlive,
  abilities = [],
  abilityState = {},
  onAbilityChange,
  style,
}) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  if (!role) return null;

  const cardAsset = getRoleCardAsset(role);
  const isSelected = variant === "setup" && quantity > 0;
  const isDead = variant === "roster" && !isAlive;
  const isGrid = variant === "setup" || variant === "roster";
  const isReveal = variant === "reveal";
  const isInspection = variant === "inspection";

  const handleInfoPress = (e) => {
    e?.stopPropagation?.();
    if (onInfoPress) {
      onInfoPress(role);
    }
  };

  // Card aspect ratio: 1024 / 1228 = 0.833876 (Height = Width * 1.1992)
  const CARD_RATIO = 1024 / 1228;

  let cardWidth;
  let cardHeight;

  if (isReveal) {
    // Reveal: prominent centerpiece.
    // Leave space for topBar, progress badge, "You are", and "Hide Role" button (~270px non-card space).
    const maxAvailableH = Math.max(180, (screenHeight - 270) * 0.82);
    const maxAvailableW = Math.min(screenWidth - 48, 280);
    cardWidth = maxAvailableW;
    cardHeight = Math.round(cardWidth / CARD_RATIO);
    if (cardHeight > maxAvailableH) {
      cardHeight = Math.round(maxAvailableH);
      cardWidth = Math.round(cardHeight * CARD_RATIO);
    }
  } else if (isInspection) {
    // Inspection: focused card leaving room for player name, description box, and "Done" button (~320px non-card space).
    const maxAvailableH = Math.max(150, (screenHeight - 330) * 0.65);
    const maxAvailableW = Math.min(screenWidth - 64, 210);
    cardWidth = maxAvailableW;
    cardHeight = Math.round(cardWidth / CARD_RATIO);
    if (cardHeight > maxAvailableH) {
      cardHeight = Math.round(maxAvailableH);
      cardWidth = Math.round(cardHeight * CARD_RATIO);
    }
  }

  return (
    <View
      style={[
        isGrid ? styles.gridContainer : styles.standaloneContainer,
        style,
      ]}
    >
      {/* Roster variant: Minimal Player Name Header */}
      {variant === "roster" && playerName && (
        <View
          style={[
            styles.playerHeader,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Text style={styles.playerAvatar}>{isDead ? "💀" : "👤"}</Text>
          <Text
            numberOfLines={1}
            style={[
              styles.playerNameText,
              type.card,
              {
                color: isDead ? colors.textSecondary : colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {playerName}
          </Text>
        </View>
      )}

      {/* Role Card Image — THE ARTWORK IS THE CARD.
          Deterministic dimensions prevent any overflow, jumping, or clipping. */}
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          isGrid
            ? styles.gridImageWrapper
            : { width: cardWidth, height: cardHeight },
          isDead && styles.deadImageWrapper,
          pressed && onPress && styles.imagePressed,
        ]}
      >
        {cardAsset ? (
          <Image
            source={cardAsset}
            style={styles.cardImage}
            resizeMode="contain"
          />
        ) : (
          <View style={styles.imageFallback}>
            <Text style={{ fontSize: isReveal ? 54 : 36 }}>
              {role.icon || "🃏"}
            </Text>
          </View>
        )}

        {/* Small 'i' info button positioned INSIDE the card boundaries */}
        {onInfoPress && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("roleInformation")}
            hitSlop={12}
            onPress={handleInfoPress}
            style={[
              styles.infoButton,
              {
                [isRTL ? "left" : "right"]: 8,
              },
            ]}
          >
            <Text style={styles.infoButtonText}>i</Text>
          </Pressable>
        )}
      </Pressable>

      {/* Setup variant: Add / Remove controls immediately BELOW the card (minimal UI controls, no outer box) */}
      {variant === "setup" && (
        <View
          style={[
            styles.stepperRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <IconButton
            label="–"
            size={34}
            onPress={onDecrement}
            disabled={quantity <= 0}
          />
          <View style={styles.stepperQuantityWrap}>
            <Text
              style={[
                styles.stepperQuantity,
                type.card,
                {
                  color: isSelected ? colors.primary : colors.textSecondary,
                  fontWeight: isSelected ? "800" : "600",
                },
              ]}
            >
              {quantity}
            </Text>
          </View>
          <IconButton
            label="+"
            size={34}
            onPress={onIncrement}
            disabled={incrementDisabled}
          />
        </View>
      )}

      {/* Roster variant: Narrator controls immediately BELOW the card */}
      {variant === "roster" && (
        <View style={styles.rosterControls}>
          {onToggleAlive && (
            <PrimaryButton
              label={isAlive ? t("markDead") : t("markAlive")}
              variant={isAlive ? "danger" : "primary"}
              onPress={onToggleAlive}
              style={styles.rosterActionButton}
            />
          )}

          {/* Limited abilities counters */}
          {abilities && abilities.length > 0 && (
            <View
              style={[
                styles.rosterAbilities,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.rosterAbilitiesTitle,
                  type.caption,
                  {
                    color: colors.textSecondary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("abilities")}
              </Text>
              {abilities.map((ability) => {
                const current = abilityState?.[ability.id] || 0;
                return (
                  <AbilityCounter
                    key={ability.id}
                    ability={ability}
                    value={current}
                    onChange={(value) =>
                      onAbilityChange && onAbilityChange(ability.id, value)
                    }
                  />
                );
              })}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  gridContainer: {
    flex: 1,
    minWidth: 0,
    marginBottom: spacing.md,
    alignItems: "center",
  },
  standaloneContainer: {
    alignItems: "center",
    justifyContent: "center",
    flexGrow: 0,
    flexShrink: 0,
  },
  playerHeader: {
    paddingHorizontal: spacing.xs,
    marginBottom: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    width: "100%",
  },
  playerAvatar: {
    fontSize: 14,
  },
  playerNameText: {
    fontWeight: "700",
    fontSize: 13,
  },
  gridImageWrapper: {
    width: "100%",
    aspectRatio: 1024 / 1228,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  deadImageWrapper: {
    opacity: 0.48,
  },
  imagePressed: {
    opacity: 0.85,
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  imageFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  infoButton: {
    position: "absolute",
    top: 8,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.75)",
    backgroundColor: "rgba(20, 24, 28, 0.68)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    ...Platform.select({
      web: { cursor: "pointer" },
      default: {},
    }),
  },
  infoButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
    fontFamily: Platform.select({ ios: "Georgia", default: "serif" }),
    fontStyle: "italic",
    textAlign: "center",
    marginTop: Platform.select({ ios: -1, android: -1.5, default: 0 }),
  },
  stepperRow: {
    marginTop: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    width: "100%",
  },
  stepperQuantityWrap: {
    minWidth: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperQuantity: {
    fontSize: 16,
    textAlign: "center",
  },
  rosterControls: {
    marginTop: 6,
    gap: spacing.xs,
    width: "100%",
  },
  rosterActionButton: {
    minHeight: 38,
    paddingVertical: spacing.xs,
  },
  rosterAbilities: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.xs,
    gap: spacing.xs,
    marginTop: 4,
  },
  rosterAbilitiesTitle: {
    fontWeight: "800",
    fontSize: 11,
    textTransform: "uppercase",
  },
});
