import React, { useMemo, useState, useEffect } from "react";
import {
  Modal,
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  Pressable,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import {
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  CATEGORIES,
  getMaxQuantityForRole,
} from "../data/roles";
import { MIN_PLAYERS, MAX_PLAYERS } from "../game/validation";
import { countAssignedRoles } from "../game/distribution";
import {
  validateCustomPresetName,
  validateCustomPresetComposition,
} from "../services/CustomPresetService";
import { StorybookIcon } from "../assets";
import { Banner, OrnamentDivider, SealButton } from "./storybook";

export default function CustomPresetModal({
  visible,
  preset = null,
  existingPresets = [],
  onSave,
  onClose,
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
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, localize } = useI18n();

  const isEdit = Boolean(preset && preset.id);

  const [name, setName] = useState("");
  const [playerCount, setPlayerCount] = useState(8);
  const [roleQuantities, setRoleQuantities] = useState({ werewolf: 2 });
  const [witchHealingPotions, setWitchHealingPotions] = useState(1);
  const [witchPoisonPotions, setWitchPoisonPotions] = useState(1);
  const [errorMessage, setErrorMessage] = useState(null);

  useEffect(() => {
    if (visible) {
      if (preset) {
        setName(preset.name || preset.names?.en || "");
        setPlayerCount(Number(preset.playerCount) || 8);
        setRoleQuantities({ ...(preset.roleQuantities || { werewolf: 2 }) });
        setWitchHealingPotions(preset.witchHealingPotions ?? 1);
        setWitchPoisonPotions(preset.witchPoisonPotions ?? 1);
      } else {
        setName("");
        setPlayerCount(8);
        setRoleQuantities({ werewolf: 2 });
        setWitchHealingPotions(1);
        setWitchPoisonPotions(1);
      }
      setErrorMessage(null);
    }
  }, [visible, preset]);

  const totalAssigned = useMemo(
    () => countAssignedRoles(roleQuantities),
    [roleQuantities],
  );
  const remainingVillagers = Math.max(0, playerCount - totalAssigned);

  const nameValidation = useMemo(() => {
    if (!name.trim()) {
      return { valid: false, code: "NAME_REQUIRED" };
    }
    return validateCustomPresetName(name, existingPresets, preset?.id || null);
  }, [name, existingPresets, preset?.id]);

  const compositionValidation = useMemo(
    () => validateCustomPresetComposition({ roleQuantities, playerCount }),
    [roleQuantities, playerCount],
  );

  const displayError = useMemo(() => {
    if (errorMessage) return errorMessage;
    if (!name.trim()) return t("errorPresetNameRequired");
    if (!nameValidation.valid) {
      if (nameValidation.code === "NAME_DUPLICATE") {
        return t("errorPresetNameDuplicate");
      }
      if (nameValidation.code === "NAME_CONFLICTS_BUILTIN") {
        return t("errorPresetNameBuiltin");
      }
      return t("errorPresetNameRequired");
    }
    if (!compositionValidation.valid) {
      const firstError = compositionValidation.errors?.[0];
      if (firstError?.code === "NO_WEREWOLF") return t("errorNoWerewolf");
      if (firstError?.code === "TOO_MANY_ROLES") return t("errorTooManyRoles");
      if (firstError?.code === "WOLVES_ALREADY_WIN") {
        return t("errorWolvesAlreadyWin");
      }
      if (firstError?.code === "MIN_PLAYERS") return t("errorMinPlayers");
      if (firstError?.code === "MAX_PLAYERS") return t("errorMaxPlayers");
      return t("errorPresetInvalid");
    }
    return null;
  }, [errorMessage, name, nameValidation, compositionValidation, t]);

  const canSave = nameValidation.valid && compositionValidation.valid;

  const handleAdjustPlayerCount = (delta) => {
    const next = Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, playerCount + delta));
    setPlayerCount(next);
  };

  const handleAdjustRole = (roleId, delta) => {
    setRoleQuantities((prev) => {
      const current = Math.max(0, Number(prev[roleId]) || 0);
      const maxForRole = getMaxQuantityForRole(roleId);
      const next = Math.min(maxForRole, Math.max(0, current + delta));
      const copy = { ...prev };
      if (next > 0) {
        copy[roleId] = next;
      } else {
        delete copy[roleId];
      }
      return copy;
    });
  };

  const handleSave = async () => {
    if (!canSave) return;
    try {
      const payload = {
        id: preset?.id,
        name: name.trim(),
        playerCount,
        roleQuantities,
        witchHealingPotions,
        witchPoisonPotions,
      };
      await onSave(payload);
      onClose();
    } catch (err) {
      setErrorMessage(err.message || t("errorPresetInvalid"));
    }
  };

  const rolesByCategory = useMemo(() => {
    const grouped = {
      [CATEGORIES.WEREWOLF]: [],
      [CATEGORIES.VILLAGE]: [],
      [CATEGORIES.NEUTRAL]: [],
    };
    CONFIGURABLE_ROLES.forEach((r) => {
      const cat = r.category || CATEGORIES.VILLAGE;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(r);
    });
    return grouped;
  }, []);

  const hasWitch = (Number(roleQuantities.witch) || 0) > 0;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.overlay,
          { backgroundColor: colors.scrim, padding: spacing.lg },
        ]}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardContainer}
        >
          <View
            style={[
              styles.card,
              elevation.floating,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.borderStrong,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                direction: isRTL ? "rtl" : "ltr",
              },
            ]}
          >
            {/* Header */}
            <View
              style={[
                styles.headerRow,
                { flexDirection: rowDirection, gap: spacing.sm, marginBottom: spacing.md },
              ]}
            >
              <View
                style={[
                  styles.iconBadge,
                  {
                    backgroundColor: colors.goldSurface,
                    borderColor: colors.goldLeaf,
                    borderWidth: borders.hairline,
                    borderRadius: radii.pill,
                  },
                ]}
              >
                <StorybookIcon name="scroll" size={18} color={colors.goldOnSurface} />
              </View>
              <View style={styles.flex}>
                <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
                  {t("presetArchivesKicker")}
                </Text>
                <Text style={[type.section, { color: colors.inkPrimary, textAlign }]}>
                  {isEdit ? t("editPreset") : t("createYourOwnPreset")}
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel={t("close")}
                hitSlop={8}
                style={[styles.closeBtn, { minWidth: spacing.touchMin, minHeight: spacing.touchMin }]}
              >
                <StorybookIcon name="close" size={18} color={colors.inkSecondary} />
              </Pressable>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={{ gap: spacing.md, paddingBottom: spacing.sm }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Preset Name Input */}
              <View style={{ gap: spacing.xs }}>
                <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
                  {t("presetName")}
                </Text>
                <TextInput
                  value={name}
                  onChangeText={(val) => {
                    setErrorMessage(null);
                    setName(val);
                  }}
                  placeholder={t("presetNamePlaceholder")}
                  placeholderTextColor={colors.inkMuted}
                  maxLength={32}
                  style={[
                    type.body,
                    styles.textInput,
                    {
                      color: colors.inkPrimary,
                      backgroundColor: colors.surface,
                      borderColor: !nameValidation.valid && name.length > 0
                        ? colors.semantic.error.border
                        : colors.borderStrong,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      paddingHorizontal: spacing.md,
                      minHeight: spacing.touchMin,
                      textAlign,
                    },
                  ]}
                />
              </View>

              {/* Player Count Stepper */}
              <View
                style={[
                  styles.stepperRow,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderWidth: borders.hairline,
                    borderRadius: radii.sm,
                    padding: spacing.sm,
                  },
                ]}
              >
                <View style={styles.flex}>
                  <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
                    {t("numberOfPlayers")}
                  </Text>
                  <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
                    {t("remainingVillagers")}: {remainingVillagers}
                  </Text>
                </View>

                <View style={[styles.stepperControls, { flexDirection: rowDirection, gap: spacing.xs }]}>
                  <Pressable
                    onPress={() => handleAdjustPlayerCount(-1)}
                    disabled={playerCount <= MIN_PLAYERS}
                    accessibilityRole="button"
                    style={[
                      styles.stepBtn,
                      {
                        minWidth: spacing.touchMin,
                        minHeight: spacing.touchMin,
                        borderRadius: radii.sm,
                        backgroundColor: colors.surfaceSunken,
                        borderColor: colors.borderStrong,
                        borderWidth: borders.hairline,
                        opacity: playerCount <= MIN_PLAYERS ? 0.35 : 1,
                      },
                    ]}
                  >
                    <StorybookIcon name="minus" size={16} color={colors.inkPrimary} />
                  </Pressable>
                  <Text style={[type.section, styles.countText, { color: colors.goldInk }]}>
                    {playerCount}
                  </Text>
                  <Pressable
                    onPress={() => handleAdjustPlayerCount(1)}
                    disabled={playerCount >= MAX_PLAYERS}
                    accessibilityRole="button"
                    style={[
                      styles.stepBtn,
                      {
                        minWidth: spacing.touchMin,
                        minHeight: spacing.touchMin,
                        borderRadius: radii.sm,
                        backgroundColor: colors.goldSurface,
                        borderColor: colors.goldLeaf,
                        borderWidth: borders.hairline,
                        opacity: playerCount >= MAX_PLAYERS ? 0.35 : 1,
                      },
                    ]}
                  >
                    <StorybookIcon name="plus" size={16} color={colors.goldOnSurface} />
                  </Pressable>
                </View>
              </View>

              {/* Roles List by Category */}
              {[CATEGORIES.WEREWOLF, CATEGORIES.VILLAGE, CATEGORIES.NEUTRAL].map((cat) => {
                const list = rolesByCategory[cat] || [];
                if (list.length === 0) return null;
                const isWolf = cat === CATEGORIES.WEREWOLF;
                return (
                  <View key={cat} style={{ gap: spacing.xs }}>
                    <OrnamentDivider
                      label={t(`category_${cat}`)}
                      icon={isWolf ? "paw" : "shield"}
                      tone={isWolf ? "werewolf" : "gold"}
                      pageMode={STORYBOOK_MODES.DAY}
                      style={{ marginVertical: spacing.xs }}
                    />
                    {list.map((role) => {
                      const qty = Number(roleQuantities[role.id]) || 0;
                      const maxQty = getMaxQuantityForRole(role);
                      const atMax = qty >= maxQty || totalAssigned >= playerCount;
                      const factionPal = isWolf
                        ? colors.factions.werewolf
                        : colors.factions.village;
                      return (
                        <View
                          key={role.id}
                          style={[
                            styles.roleRow,
                            {
                              flexDirection: rowDirection,
                              backgroundColor: qty > 0 ? factionPal.bg : colors.surface,
                              borderColor: qty > 0 ? factionPal.border : colors.border,
                              borderWidth: borders.hairline,
                              borderRadius: radii.sm,
                              paddingHorizontal: spacing.sm,
                              paddingVertical: spacing.xs,
                              gap: spacing.sm,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              type.bodyStrong,
                              styles.flex,
                              {
                                color: qty > 0 ? factionPal.text : colors.inkPrimary,
                                textAlign,
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {localize(role.names)}
                          </Text>
                          <View style={[styles.stepperControls, { flexDirection: rowDirection, gap: spacing.xs }]}>
                            <Pressable
                              onPress={() => handleAdjustRole(role.id, -1)}
                              disabled={qty <= 0}
                              accessibilityRole="button"
                              style={[
                                styles.miniStepBtn,
                                {
                                  borderRadius: radii.xs,
                                  borderColor: colors.borderStrong,
                                  borderWidth: borders.hairline,
                                  backgroundColor: colors.surfaceElevated,
                                  opacity: qty <= 0 ? 0.35 : 1,
                                },
                              ]}
                            >
                              <StorybookIcon name="minus" size={14} color={colors.inkPrimary} />
                            </Pressable>
                            <Text
                              style={[
                                type.cardTitle,
                                styles.miniCount,
                                { color: qty > 0 ? factionPal.text : colors.inkMuted },
                              ]}
                            >
                              {qty}
                            </Text>
                            <Pressable
                              onPress={() => handleAdjustRole(role.id, 1)}
                              disabled={atMax}
                              accessibilityRole="button"
                              style={[
                                styles.miniStepBtn,
                                {
                                  borderRadius: radii.xs,
                                  borderColor: colors.borderStrong,
                                  borderWidth: borders.hairline,
                                  backgroundColor: colors.surfaceElevated,
                                  opacity: atMax ? 0.35 : 1,
                                },
                              ]}
                            >
                              <StorybookIcon name="plus" size={14} color={colors.inkPrimary} />
                            </Pressable>
                          </View>
                        </View>
                      );
                    })}
                    {cat === CATEGORIES.VILLAGE && FALLBACK_ROLE && (
                      <View
                        style={[
                          styles.roleRow,
                          {
                            flexDirection: rowDirection,
                            backgroundColor: colors.surfaceSunken,
                            borderColor: colors.border,
                            borderWidth: borders.hairline,
                            borderRadius: radii.sm,
                            paddingHorizontal: spacing.sm,
                            paddingVertical: spacing.sm,
                          },
                        ]}
                      >
                        <Text style={[type.helper, styles.flex, { color: colors.inkSecondary, textAlign }]}>
                          {localize(FALLBACK_ROLE.names)} ({t("remainingVillagers")})
                        </Text>
                        <Text style={[type.cardTitle, { color: colors.inkPrimary }]}>
                          ×{remainingVillagers}
                        </Text>
                      </View>
                    )}
                  </View>
                );
              })}

              {/* Witch Potions (when Witch included) */}
              {hasWitch && (
                <View
                  style={{
                    backgroundColor: colors.goldSurface,
                    borderColor: colors.goldLeaf,
                    borderWidth: borders.hairline,
                    borderRadius: radii.sm,
                    padding: spacing.sm,
                    gap: spacing.xs,
                  }}
                >
                  <Text style={[type.bodyStrong, { color: colors.goldOnSurface, textAlign }]}>
                    {t("witchConfiguration")}
                  </Text>
                  {[
                    [t("healingPotions"), witchHealingPotions, setWitchHealingPotions],
                    [t("poisonPotions"), witchPoisonPotions, setWitchPoisonPotions],
                  ].map(([label, val, setter]) => (
                    <View
                      key={label}
                      style={[styles.roleRow, { flexDirection: rowDirection }]}
                    >
                      <Text style={[type.helper, styles.flex, { color: colors.inkPrimary, textAlign }]}>
                        {label}
                      </Text>
                      <View style={[styles.stepperControls, { flexDirection: rowDirection, gap: spacing.xs }]}>
                        <Pressable
                          onPress={() => setter(Math.max(0, val - 1))}
                          disabled={val <= 0}
                          style={[
                            styles.miniStepBtn,
                            {
                              borderRadius: radii.xs,
                              borderColor: colors.borderStrong,
                              borderWidth: borders.hairline,
                              backgroundColor: colors.surfaceElevated,
                              opacity: val <= 0 ? 0.35 : 1,
                            },
                          ]}
                        >
                          <StorybookIcon name="minus" size={14} color={colors.inkPrimary} />
                        </Pressable>
                        <Text style={[type.cardTitle, styles.miniCount, { color: colors.goldOnSurface }]}>
                          {val}
                        </Text>
                        <Pressable
                          onPress={() => setter(Math.min(5, val + 1))}
                          disabled={val >= 5}
                          style={[
                            styles.miniStepBtn,
                            {
                              borderRadius: radii.xs,
                              borderColor: colors.borderStrong,
                              borderWidth: borders.hairline,
                              backgroundColor: colors.surfaceElevated,
                              opacity: val >= 5 ? 0.35 : 1,
                            },
                          ]}
                        >
                          <StorybookIcon name="plus" size={14} color={colors.inkPrimary} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </ScrollView>

            {/* Inline Validation & Actions */}
            <View style={{ marginTop: spacing.sm, gap: spacing.sm }}>
              {Boolean(displayError) && (
                <Banner
                  variant="error"
                  tornEdge={false}
                  message={displayError}
                  pageMode={STORYBOOK_MODES.DAY}
                />
              )}
              <View style={[styles.footerActions, { flexDirection: rowDirection, gap: spacing.sm }]}>
                <SealButton
                  label={t("cancel")}
                  variant="secondary"
                  size="regular"
                  onPress={onClose}
                  pageMode={STORYBOOK_MODES.DAY}
                  style={styles.flex}
                />
                <SealButton
                  label={t("savePreset")}
                  variant="primary"
                  size="regular"
                  disabled={!canSave}
                  onPress={handleSave}
                  pageMode={STORYBOOK_MODES.DAY}
                  style={styles.flex}
                />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  keyboardContainer: {
    width: "100%",
    maxWidth: 440,
    maxHeight: "90%",
  },
  card: {
    width: "100%",
    maxHeight: "100%",
  },
  flex: {
    flex: 1,
    minWidth: 0,
  },
  headerRow: {
    alignItems: "center",
  },
  iconBadge: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  closeBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  scrollArea: {
    flexGrow: 0,
  },
  textInput: {
    width: "100%",
  },
  stepperRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperControls: {
    alignItems: "center",
  },
  stepBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  countText: {
    minWidth: 36,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  roleRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  miniStepBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  miniCount: {
    minWidth: 26,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  footerActions: {
    width: "100%",
  },
});
