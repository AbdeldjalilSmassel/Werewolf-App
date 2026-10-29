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
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import {
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  CATEGORIES,
} from "../data/roles";
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  validateSetup,
} from "../game/validation";
import { countAssignedRoles } from "../game/distribution";
import {
  validateCustomPresetName,
  validateCustomPresetComposition,
} from "../services/CustomPresetService";
import GothicCard from "./GothicCard";
import GothicIcon from "./GothicIcon";
import GameButton from "./GameButton";
import IconButton from "./IconButton";

export default function CustomPresetModal({
  visible,
  preset = null,
  existingPresets = [],
  onSave,
  onClose,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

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

  // Total assigned roles
  const totalAssigned = useMemo(
    () => countAssignedRoles(roleQuantities),
    [roleQuantities],
  );

  const remainingVillagers = Math.max(0, playerCount - totalAssigned);

  // Validation
  const nameValidation = useMemo(() => {
    if (!name.trim()) {
      return { valid: false, code: "NAME_REQUIRED" };
    }
    return validateCustomPresetName(
      name,
      existingPresets,
      preset?.id || null,
    );
  }, [name, existingPresets, preset?.id]);

  const compositionValidation = useMemo(() => {
    return validateCustomPresetComposition({
      roleQuantities,
      playerCount,
    });
  }, [roleQuantities, playerCount]);

  // Localized error message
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
      if (firstError?.code === "NO_WEREWOLF") {
        return t("errorNoWerewolf");
      }
      if (firstError?.code === "TOO_MANY_ROLES") {
        return t("errorTooManyRoles");
      }
      if (firstError?.code === "WOLVES_ALREADY_WIN") {
        return t("errorWolvesAlreadyWin");
      }
      if (firstError?.code === "MIN_PLAYERS") {
        return t("errorMinPlayers");
      }
      if (firstError?.code === "MAX_PLAYERS") {
        return t("errorMaxPlayers");
      }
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
      const next = Math.max(0, current + delta);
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

  // Group roles by category
  const rolesByCategory = useMemo(() => {
    const grouped = {};
    grouped[CATEGORIES.WEREWOLF] = [];
    grouped[CATEGORIES.VILLAGE] = [];
    grouped[CATEGORIES.NEUTRAL] = [];

    CONFIGURABLE_ROLES.forEach((r) => {
      const cat = r.category || CATEGORIES.VILLAGE;
      if (!grouped[cat]) grouped[cat] = [];
      grouped[cat].push(r);
    });
    return grouped;
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: "rgba(5, 7, 13, 0.88)" }]}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.keyboardContainer}
        >
          <GothicCard
            variant="gold"
            elevated
            style={[styles.card, { direction: isRTL ? "rtl" : "ltr" }]}
          >
            {/* Modal Header */}
            <View
              style={[
                styles.headerRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="scroll" size={32} medallion variant="gold" />
              <View style={styles.headerTitleCol}>
                <Text
                  style={[
                    styles.kicker,
                    type.caption,
                    { color: colors.primary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  PRESET ARCHIVES
                </Text>
                <Text
                  style={[
                    styles.title,
                    type.card,
                    { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {isEdit ? t("editPreset") : t("createYourOwnPreset")}
                </Text>
              </View>
            </View>

            <ScrollView
              style={styles.scrollArea}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {/* Preset Name Field */}
              <View style={styles.fieldSection}>
                <Text
                  style={[
                    styles.fieldLabel,
                    type.caption,
                    { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {t("presetName").toUpperCase()}
                </Text>
                <View style={styles.inputContainer}>
                  <TextInput
                    style={[
                      styles.textInput,
                      type.body,
                      {
                        color: "#FDE68A",
                        backgroundColor: colors.surfaceElevated || "#18140E",
                        borderColor: nameValidation.valid ? colors.primary : colors.border,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                    value={name}
                    onChangeText={(val) => {
                      setName(val);
                      setErrorMessage(null);
                    }}
                    placeholder={t("presetNamePlaceholder")}
                    placeholderTextColor="#7C6F59"
                    maxLength={32}
                  />
                </View>
              </View>

              {/* Player Count Stepper */}
              <View style={styles.fieldSection}>
                <View
                  style={[
                    styles.playerCountRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View style={styles.playerCountLabelCol}>
                    <Text
                      style={[
                        styles.fieldLabel,
                        type.caption,
                        { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {t("numberOfPlayers").toUpperCase()}
                    </Text>
                    <Text
                      style={[
                        type.caption,
                        { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
                      ]}
                    >
                      {MIN_PLAYERS} – {MAX_PLAYERS} {t("players")}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.stepperBox,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <IconButton
                      label="–"
                      onPress={() => handleAdjustPlayerCount(-1)}
                      disabled={playerCount <= MIN_PLAYERS}
                      size={36}
                    />
                    <View style={styles.playerCountBadge}>
                      <Text style={[styles.playerCountNum, type.card]}>
                        {playerCount}
                      </Text>
                    </View>
                    <IconButton
                      label="+"
                      onPress={() => handleAdjustPlayerCount(1)}
                      disabled={playerCount >= MAX_PLAYERS}
                      size={36}
                    />
                  </View>
                </View>
              </View>

              {/* Summary Composition Badge */}
              <View
                style={[
                  styles.summaryBadge,
                  {
                    backgroundColor: compositionValidation.valid
                      ? "rgba(212, 175, 55, 0.12)"
                      : "rgba(185, 43, 39, 0.16)",
                    borderColor: compositionValidation.valid ? "#967341" : "#8B1E1E",
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <GothicIcon
                  name={compositionValidation.valid ? "shield" : "warning"}
                  size={18}
                  color={compositionValidation.valid ? "#D4AF37" : "#E04F4B"}
                />
                <Text
                  style={[
                    styles.summaryText,
                    type.caption,
                    {
                      color: compositionValidation.valid ? "#FDE68A" : "#F08C89",
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("selectedRoles")}: {totalAssigned} / {playerCount} | {t("villager")}: {remainingVillagers}
                </Text>
              </View>

              {/* Error banner if invalid */}
              {displayError && (
                <View
                  style={[
                    styles.errorBanner,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <GothicIcon name="warning" size={16} color="#E04F4B" />
                  <Text style={[styles.errorText, type.caption]}>
                    {displayError}
                  </Text>
                </View>
              )}

              {/* Role Quantities Selection */}
              <View style={styles.rolesSection}>
                <Text
                  style={[
                    styles.sectionHeader,
                    type.caption,
                    { color: colors.primary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {t("selectedRoles").toUpperCase()}
                </Text>

                {/* WEREWOLVES */}
                <View style={styles.categoryBlock}>
                  <Text style={[styles.categoryTitle, { color: "#F08C89" }]}>
                    {t("teamWerewolf").toUpperCase()}
                  </Text>
                  {rolesByCategory[CATEGORIES.WEREWOLF]?.map((role) => {
                    const qty = roleQuantities[role.id] || 0;
                    return (
                      <View
                        key={role.id}
                        style={[
                          styles.roleRow,
                          {
                            backgroundColor: qty > 0 ? "#231115" : colors.surfaceElevated || "#18140E",
                            borderColor: qty > 0 ? "rgba(224, 79, 75, 0.45)" : colors.border,
                            flexDirection: isRTL ? "row-reverse" : "row",
                          },
                        ]}
                      >
                        <View style={styles.roleNameCol}>
                          <Text
                            style={[
                              styles.roleName,
                              type.body,
                              {
                                color: qty > 0 ? "#FDE68A" : colors.textPrimary,
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                          >
                            {localize(role.names)}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.stepperBox,
                            { flexDirection: isRTL ? "row-reverse" : "row" },
                          ]}
                        >
                          <IconButton
                            label="–"
                            onPress={() => handleAdjustRole(role.id, -1)}
                            disabled={qty <= 0}
                            size={32}
                          />
                          <View style={styles.qtyBadge}>
                            <Text style={[styles.qtyText, type.card]}>
                              {qty}
                            </Text>
                          </View>
                          <IconButton
                            label="+"
                            onPress={() => handleAdjustRole(role.id, 1)}
                            disabled={totalAssigned >= playerCount}
                            size={32}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* VILLAGE ROLES */}
                <View style={styles.categoryBlock}>
                  <Text style={[styles.categoryTitle, { color: "#D4AF37" }]}>
                    {t("teamVillage").toUpperCase()}
                  </Text>
                  {rolesByCategory[CATEGORIES.VILLAGE]?.map((role) => {
                    const qty = roleQuantities[role.id] || 0;
                    return (
                      <View
                        key={role.id}
                        style={[
                          styles.roleRow,
                          {
                            backgroundColor: qty > 0 ? "#2A2110" : colors.surfaceElevated || "#18140E",
                            borderColor: qty > 0 ? "rgba(212, 175, 55, 0.45)" : colors.border,
                            flexDirection: isRTL ? "row-reverse" : "row",
                          },
                        ]}
                      >
                        <View style={styles.roleNameCol}>
                          <Text
                            style={[
                              styles.roleName,
                              type.body,
                              {
                                color: qty > 0 ? "#FDE68A" : colors.textPrimary,
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                          >
                            {localize(role.names)}
                          </Text>
                        </View>
                        <View
                          style={[
                            styles.stepperBox,
                            { flexDirection: isRTL ? "row-reverse" : "row" },
                          ]}
                        >
                          <IconButton
                            label="–"
                            onPress={() => handleAdjustRole(role.id, -1)}
                            disabled={qty <= 0}
                            size={32}
                          />
                          <View style={styles.qtyBadge}>
                            <Text style={[styles.qtyText, type.card]}>
                              {qty}
                            </Text>
                          </View>
                          <IconButton
                            label="+"
                            onPress={() => handleAdjustRole(role.id, 1)}
                            disabled={totalAssigned >= playerCount}
                            size={32}
                          />
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* SPECIAL / NEUTRAL ROLES */}
                {rolesByCategory[CATEGORIES.NEUTRAL]?.length > 0 && (
                  <View style={styles.categoryBlock}>
                    <Text style={[styles.categoryTitle, { color: "#C4A062" }]}>
                      {t("teamNeutral").toUpperCase()}
                    </Text>
                    {rolesByCategory[CATEGORIES.NEUTRAL].map((role) => {
                      const qty = roleQuantities[role.id] || 0;
                      return (
                        <View
                          key={role.id}
                          style={[
                            styles.roleRow,
                            {
                              backgroundColor: qty > 0 ? "#2A2110" : colors.surfaceElevated || "#18140E",
                              borderColor: qty > 0 ? "rgba(212, 175, 55, 0.45)" : colors.border,
                              flexDirection: isRTL ? "row-reverse" : "row",
                            },
                          ]}
                        >
                          <View style={styles.roleNameCol}>
                            <Text
                              style={[
                                styles.roleName,
                                type.body,
                                {
                                  color: qty > 0 ? "#FDE68A" : colors.textPrimary,
                                  textAlign: isRTL ? "right" : "left",
                                },
                              ]}
                            >
                              {localize(role.names)}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.stepperBox,
                              { flexDirection: isRTL ? "row-reverse" : "row" },
                            ]}
                          >
                            <IconButton
                              label="–"
                              onPress={() => handleAdjustRole(role.id, -1)}
                              disabled={qty <= 0}
                              size={32}
                            />
                            <View style={styles.qtyBadge}>
                              <Text style={[styles.qtyText, type.card]}>
                                {qty}
                              </Text>
                            </View>
                            <IconButton
                              label="+"
                              onPress={() => handleAdjustRole(role.id, 1)}
                              disabled={totalAssigned >= playerCount}
                              size={32}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                )}
              </View>
            </ScrollView>

            {/* Modal Actions */}
            <View
              style={[
                styles.actionsRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GameButton
                label={t("cancel")}
                onPress={onClose}
                variant="iron"
                size="regular"
                style={styles.actionBtn}
              />
              <GameButton
                label={t("savePreset")}
                onPress={handleSave}
                disabled={!canSave}
                variant="gold"
                size="regular"
                style={styles.actionBtn}
              />
            </View>
          </GothicCard>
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
    padding: spacing.md,
  },
  keyboardContainer: {
    width: "100%",
    maxWidth: 500,
    maxHeight: "92%",
  },
  card: {
    padding: spacing.md,
    maxHeight: "100%",
    display: "flex",
    flexDirection: "column",
  },
  headerRow: {
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  headerTitleCol: {
    flex: 1,
  },
  kicker: {
    letterSpacing: 1.5,
    fontWeight: "800",
  },
  title: {
    fontSize: 18,
    lineHeight: 24,
    fontWeight: "900",
  },
  scrollArea: {
    maxHeight: 460,
  },
  scrollContent: {
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  fieldSection: {
    gap: 6,
  },
  fieldLabel: {
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  inputContainer: {
    width: "100%",
  },
  textInput: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    fontSize: 15,
  },
  playerCountRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  playerCountLabelCol: {
    flex: 1,
  },
  stepperBox: {
    alignItems: "center",
    gap: 8,
  },
  playerCountBadge: {
    minWidth: 42,
    height: 36,
    borderWidth: gothicBorders.beveled,
    borderColor: "#D4AF37",
    backgroundColor: "#2A2110",
    borderRadius: gothicBorders.radii.subtle,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  playerCountNum: {
    color: "#FDE68A",
    fontSize: 16,
    fontWeight: "900",
  },
  summaryBadge: {
    borderWidth: 1,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    alignItems: "center",
    gap: 8,
  },
  summaryText: {
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  errorBanner: {
    backgroundColor: "rgba(185, 43, 39, 0.2)",
    borderWidth: 1,
    borderColor: "#E04F4B",
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: "center",
    gap: 6,
  },
  errorText: {
    color: "#F08C89",
    fontWeight: "700",
    flex: 1,
  },
  rolesSection: {
    gap: spacing.xs,
  },
  sectionHeader: {
    letterSpacing: 1.2,
    fontWeight: "800",
    marginBottom: 4,
  },
  categoryBlock: {
    gap: 6,
    marginBottom: spacing.xs,
  },
  categoryTitle: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 4,
  },
  roleRow: {
    borderWidth: 1,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "space-between",
  },
  roleNameCol: {
    flex: 1,
  },
  roleName: {
    fontSize: 14,
    fontWeight: "700",
  },
  qtyBadge: {
    minWidth: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  qtyText: {
    color: "#FDE68A",
    fontSize: 14,
    fontWeight: "800",
  },
  actionsRow: {
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
  },
  actionBtn: {
    flex: 1,
  },
});
