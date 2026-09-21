import React from "react";
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  Platform,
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
 * NOTE: The artwork image itself IS the card (it contains its own frame/border).
 * There are NO surrounding card borders, boxes, backgrounds, or elevations.
 *
 * Supported variants:
 * - 'normal': Role image + role name + 'i' info button.
 * - 'setup': Role image + role name + 'i' info button + minimal [- count +] stepper below.
 * - 'reveal': Hero presentation on Role Reveal screen.
 * - 'roster': Player name + role image + role name + 'i' info button + narrator controls below.
 */
export default function RoleCard({
  role,
  variant = "normal", // 'normal' | 'setup' | 'reveal' | 'roster'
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
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  if (!role) return null;

  const cardAsset = getRoleCardAsset(role);
  const localizedName = localize(role.names);
  const isSelected = variant === "setup" && quantity > 0;
  const isDead = variant === "roster" && !isAlive;
  const isReveal = variant === "reveal";

  const handleInfoPress = (e) => {
    e?.stopPropagation?.();
    if (onInfoPress) {
      onInfoPress(role);
    }
  };

  return (
    <View style={[styles.container, style]}>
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

      {/* Role Image — The image ITSELF is the card. No outer border, no card container. */}
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [
          styles.imageWrapper,
          isReveal && styles.revealImageWrapper,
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
            <Text style={{ fontSize: isReveal ? 54 : 36 }}>{role.icon || "🃏"}</Text>
          </View>
        )}
      </Pressable>

      {/* Role Name + Info Button Row */}
      <View
        style={[
          styles.nameRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <Text
          style={[
            styles.roleName,
            isReveal ? type.display : type.card,
            {
              color: isDead ? colors.textSecondary : colors.textPrimary,
              textAlign: "center",
            },
          ]}
        >
          {localizedName}
        </Text>

        {onInfoPress && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("roleInformation")}
            hitSlop={8}
            onPress={handleInfoPress}
            style={[
              styles.infoButton,
              {
                borderColor: colors.borderStrong || colors.border,
                backgroundColor: colors.surfaceVariant,
              },
            ]}
          >
            <Text
              style={[
                styles.infoButtonText,
                { color: colors.textPrimary },
              ]}
            >
              i
            </Text>
          </Pressable>
        )}
      </View>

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
  container: {
    flex: 1,
    minWidth: 0,
    marginBottom: spacing.lg,
    alignItems: "center",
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
  imageWrapper: {
    width: "100%",
    aspectRatio: 1024 / 1228,
    alignItems: "center",
    justifyContent: "center",
  },
  revealImageWrapper: {
    width: "100%",
    maxWidth: 320,
    aspectRatio: 1024 / 1228,
    alignSelf: "center",
  },
  deadImageWrapper: {
    opacity: 0.52,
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
  nameRow: {
    marginTop: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 2,
    flexWrap: "wrap",
    width: "100%",
  },
  roleName: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: "700",
    textAlign: "center",
    flexShrink: 1,
  },
  infoButton: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    ...Platform.select({
      web: { cursor: "pointer" },
      default: {},
    }),
  },
  infoButtonText: {
    fontSize: 12,
    fontWeight: "800",
    fontFamily: Platform.select({ ios: "Georgia", default: "serif" }),
    fontStyle: "italic",
    textAlign: "center",
    marginTop: Platform.select({ ios: -1, android: -1.5, default: 0 }),
  },
  stepperRow: {
    marginTop: 8,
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
    marginTop: 8,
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
