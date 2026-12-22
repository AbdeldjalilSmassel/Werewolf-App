import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import {
  CATEGORY_ORDER,
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  getMaxQuantityForRole,
  getRolesByCategory,
} from "../data/roles";
import { checkInitialComposition } from "../game/engine/WinCondition";
import { countAssignedRoles } from "../game/distribution";
import { getAllPresets, getPresetById, builtInPresets } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import { MAYOR_OPTIONS } from "../game/settings";
import { isRoleLockedInGameMode } from "../game/validation";
import { StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  OrnamentDivider,
  SealButton,
  Banner,
  Dialog,
} from "../components/storybook";
import SetupStepIndicator from "../components/SetupStepIndicator";
import RoleQuantityRow from "../components/RoleQuantityRow";
import CustomPresetModal from "../components/CustomPresetModal";

const SETUP_MIN_PLAYERS = 4;
const SETUP_MAX_PLAYERS = 24;
const COLUMN_GAP = 12;
const CONFIGURABLE_ROLES_SET = new Set(CONFIGURABLE_ROLES);
const CONFIGURABLE_ROLES_BY_CATEGORY = Object.freeze(
  Object.fromEntries(
    CATEGORY_ORDER.map((category) => [
      category,
      getRolesByCategory(category).filter((role) =>
        CONFIGURABLE_ROLES_SET.has(role),
      ),
    ]),
  ),
);

function errorKeyFor(code) {
  switch (code) {
    case "MIN_PLAYERS":
      return "errorMinPlayers";
    case "MAX_PLAYERS":
      return "errorMaxPlayers";
    case "TOO_MANY_ROLES":
      return "errorTooManyRoles";
    case "NO_WEREWOLF":
      return "errorNoWerewolf";
    case "WOLVES_ALREADY_WIN":
      return "errorWolvesAlreadyWin";
    case "MAYOR_ROLE_REQUIRED":
      return "errorMayorRoleRequired";
    case "MAYOR_ROLE_DISALLOWED":
      return "errorMayorRoleDisallowed";
    case "MAYOR_MAX_EXCEEDED":
      return "errorMayorMaxExceeded";
    case "NARRATOR_ONLY_ROLE_DISALLOWED":
      return "errorNarratorOnlyRoleDisallowed";
    default:
      return code;
  }
}

const SegmentedChoice = memo(function SegmentedChoice({
  label,
  options,
  activeValue,
  activeDescription,
  onSelect,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
        {label}
      </Text>
      <View
        style={[
          styles.segmentedTrack,
          {
            flexDirection: rowDirection,
            backgroundColor: colors.surfaceSunken,
            borderColor: colors.border,
            borderWidth: borders.hairline,
            borderRadius: radii.sm,
            padding: spacing.xxs,
            gap: spacing.xxs,
          },
        ]}
      >
        {options.map((opt) => {
          const active = opt.value === activeValue;
          return (
            <Pressable
              key={opt.value}
              onPress={() => onSelect(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected: active }}
              style={({ pressed }) => [
                styles.segmentedBtn,
                {
                  flexDirection: rowDirection,
                  minHeight: spacing.touchMin,
                  borderRadius: radii.xs + 2,
                  paddingHorizontal: spacing.sm,
                  gap: spacing.xs,
                  backgroundColor: active ? colors.goldSurface : "transparent",
                  borderColor: active ? colors.goldLeaf : "transparent",
                  borderWidth: borders.hairline,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              {Boolean(opt.icon) && (
                <StorybookIcon
                  name={opt.icon}
                  size={15}
                  color={active ? colors.goldOnSurface : colors.inkMuted}
                />
              )}
              <Text
                style={[
                  type.caption,
                  {
                    color: active ? colors.goldOnSurface : colors.inkSecondary,
                    flexShrink: 1,
                    textAlign: "center",
                  },
                ]}
                numberOfLines={2}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {Boolean(activeDescription) && (
        <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
          {activeDescription}
        </Text>
      )}
    </View>
  );
});

export default function GameSetupScreen({ navigation }) {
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
  const {
    setup,
    applyPreset,
    setGameMode,
    setMayorOption,
    setPlayerCount,
    adjustRoleQuantity,
    customPresets = [],
    saveCustomPreset,
    deleteCustomPreset,
  } = useGame();

  const [leaveVisible, setLeaveVisible] = useState(false);
  const [mayorNotice, setMayorNotice] = useState(null);
  const [mayorLockDialogVisible, setMayorLockDialogVisible] = useState(false);
  const [narratorRoleLockDialogVisible, setNarratorRoleLockDialogVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [editingPreset, setEditingPreset] = useState(null);
  const [presetToDelete, setPresetToDelete] = useState(null);
  const [visibleRoleCount, setVisibleRoleCount] = useState(6);
  const navLockRef = useRef(false);

  // Progressive Frame-1 mounting so opening "New Game" paints instantly
  // instead of synchronously constructing all 28 role cards in one frame.
  useEffect(() => {
    const totalRoles = CONFIGURABLE_ROLES.length;
    if (visibleRoleCount >= totalRoles) return undefined;
    const rafId = requestAnimationFrame(() => {
      setVisibleRoleCount((prev) =>
        prev < 16 ? 16 : totalRoles,
      );
    });
    return () => cancelAnimationFrame(rafId);
  }, [visibleRoleCount]);

  const { width: screenWidth } = useWindowDimensions();
  const availableWidth = Math.max(260, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - COLUMN_GAP) / 2);

  const allPresets = useMemo(
    () => getAllPresets(customPresets),
    [customPresets],
  );
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId, customPresets),
    [setup.selectedPresetId, customPresets],
  );

  // Step 1 Validation
  const validation = useMemo(() => {
    const errors = [];
    const count = Number(setup.playerCount) || 0;
    const assigned = countAssignedRoles(setup.roleQuantities);
    const remainingVillagers = count - assigned;

    if (!count || count < SETUP_MIN_PLAYERS) {
      errors.push({ code: "MIN_PLAYERS", params: { min: SETUP_MIN_PLAYERS } });
    } else if (count > SETUP_MAX_PLAYERS) {
      errors.push({ code: "MAX_PLAYERS", params: { max: SETUP_MAX_PLAYERS } });
    }

    if (count > 0 && assigned > count) {
      errors.push({
        code: "TOO_MANY_ROLES",
        params: { assigned, players: count, over: assigned - count },
      });
    }

    const werewolfCount = CONFIGURABLE_ROLES.filter(
      (role) => role.category === "werewolf",
    ).reduce(
      (sum, role) =>
        sum +
        Math.max(
          0,
          Math.floor((setup.roleQuantities && setup.roleQuantities[role.id]) || 0),
        ),
      0,
    );

    const villagerCount = Math.max(0, count - werewolfCount);
    const compositionCheck = checkInitialComposition({
      werewolfCount,
      villagerCount,
      wolfWinCondition:
        setup.settings?.wolfWinCondition ?? setup.settings?.werewolfWinCondition,
    });
    if (!compositionCheck.valid) {
      if (compositionCheck.code === "NO_WEREWOLF") {
        errors.push({ code: "NO_WEREWOLF" });
      } else {
        errors.push({
          code: compositionCheck.code,
          params: {
            werewolfCount,
            villagerCount,
            reason: compositionCheck.reason,
          },
        });
      }
    }

    const mayorQuantity = Math.max(
      0,
      Math.floor((setup.roleQuantities && setup.roleQuantities.mayor) || 0),
    );
    if (setup.mayorOption === MAYOR_OPTIONS.ROLE) {
      if (mayorQuantity === 0) {
        errors.push({ code: "MAYOR_ROLE_REQUIRED" });
      }
      if (mayorQuantity > 1) {
        errors.push({ code: "MAYOR_MAX_EXCEEDED" });
      }
    } else if (mayorQuantity > 0) {
      errors.push({ code: "MAYOR_ROLE_DISALLOWED" });
    }

    if (setup.gameMode === GAME_MODES.PASS_AND_PLAY) {
      const hasLockedRole = Object.entries(setup.roleQuantities || {}).some(
        ([roleId, count]) =>
          Number(count) > 0 && isRoleLockedInGameMode(roleId, setup.gameMode),
      );
      if (hasLockedRole) {
        errors.push({ code: "NARRATOR_ONLY_ROLE_DISALLOWED" });
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      assigned,
      remainingVillagers,
      werewolfCount,
      villagerCount,
    };
  }, [setup.playerCount, setup.roleQuantities, setup.mayorOption, setup.gameMode, setup.settings]);

  const handlePlayerCountChange = useCallback(
    (text) => {
      const digits = text.replace(/[^0-9]/g, "");
      const value = parseInt(digits, 10);
      setPlayerCount(Number.isNaN(value) ? 0 : value);
    },
    [setPlayerCount],
  );

  const adjustPlayerCount = useCallback(
    (delta) => {
      const next = Math.min(
        SETUP_MAX_PLAYERS,
        Math.max(SETUP_MIN_PLAYERS, setup.playerCount + delta),
      );
      setPlayerCount(next);
    },
    [setup.playerCount, setPlayerCount],
  );

  const handleIncrementRole = useCallback(
    (roleId) => {
      if (adjustRoleQuantity) {
        adjustRoleQuantity(roleId, 1);
      }
    },
    [adjustRoleQuantity],
  );

  const mayorQuantity = Number(setup.roleQuantities?.mayor) || 0;

  const handleDecrementRole = useCallback(
    (roleId) => {
      if (
        roleId === "mayor" &&
        setup.mayorOption === MAYOR_OPTIONS.ROLE &&
        mayorQuantity <= 1
      ) {
        setMayorNotice({
          scope: "mayorSwitch",
          message: t("mayorLockedNotice"),
        });
        return;
      }
      if (adjustRoleQuantity) {
        adjustRoleQuantity(roleId, -1);
      }
    },
    [adjustRoleQuantity, setup.mayorOption, mayorQuantity, t],
  );

  const handleLockedMayorPress = useCallback(() => {
    setMayorLockDialogVisible(true);
  }, []);

  const handleLockedNarratorRolePress = useCallback(() => {
    setNarratorRoleLockDialogVisible(true);
  }, []);

  const handleSelectMayorOption = useCallback(
    (option) => {
      const hadMayor =
        setup.mayorOption === MAYOR_OPTIONS.ROLE &&
        ((Number(setup.roleQuantities?.mayor) || 0) > 0 ||
          (Array.isArray(setup.manualRoleIds) &&
            setup.manualRoleIds.includes("mayor")));

      const rolesWithoutMayor = { ...(setup.roleQuantities || {}) };
      delete rolesWithoutMayor.mayor;
      const assignedWithoutMayor = countAssignedRoles(rolesWithoutMayor);
      const availableVillagers = Math.max(
        0,
        (setup.playerCount || 0) - assignedWithoutMayor,
      );
      const mayorBlockedNoVillager =
        option === MAYOR_OPTIONS.ROLE &&
        !(Number(setup.roleQuantities?.mayor) > 0) &&
        availableVillagers < 1;

      if (option === MAYOR_OPTIONS.ELECTED && hadMayor) {
        setMayorNotice({
          scope: "mayorSwitch",
          message: t("mayorRemovedOnSwitchNotice"),
        });
      } else if (mayorBlockedNoVillager) {
        setMayorNotice({
          scope: "mayorSwitch",
          message: t("mayorRequiresVillagerNotice"),
        });
      } else {
        setMayorNotice(null);
      }
      setMayorOption(option);
    },
    [
      setup.mayorOption,
      setup.playerCount,
      setup.roleQuantities,
      setup.manualRoleIds,
      setMayorOption,
      t,
    ],
  );

  const handleSelectPreset = useCallback(
    (presetId) => {
      const preset =
        presetId && presetId !== "custom"
          ? getPresetById(presetId, customPresets)
          : null;
      const dropsMayor =
        Boolean(preset) &&
        setup.mayorOption !== MAYOR_OPTIONS.ROLE &&
        (Number(preset?.roleQuantities?.mayor) || 0) > 0;
      const hasExplicitMayor = (Number(preset?.roleQuantities?.mayor) || 0) > 0;
      const presetNonVillagerNoMayor = Object.entries(
        preset?.roleQuantities || {},
      ).reduce(
        (sum, [rId, q]) =>
          rId === "mayor" || rId === "villager"
            ? sum
            : sum + Math.max(0, Math.floor(Number(q) || 0)),
        0,
      );
      const presetAvailableVillagers = Math.max(
        0,
        (preset?.playerCount || 0) - presetNonVillagerNoMayor,
      );
      const blockedNoVillager =
        Boolean(preset) &&
        setup.mayorOption === MAYOR_OPTIONS.ROLE &&
        !hasExplicitMayor &&
        presetAvailableVillagers < 1;

      if (dropsMayor) {
        setMayorNotice({
          scope: "preset",
          message: t("mayorDroppedFromPresetNotice"),
        });
      } else if (blockedNoVillager) {
        setMayorNotice({
          scope: "preset",
          message: t("mayorRequiresVillagerNotice"),
        });
      } else {
        setMayorNotice(null);
      }
      applyPreset(presetId);
    },
    [applyPreset, customPresets, setup.mayorOption, t],
  );

  const handleNext = useCallback(() => {
    if (!validation.valid || navLockRef.current) return;
    navLockRef.current = true;
    Keyboard.dismiss();
    navigation.navigate("GameSetupPlayers");
    setTimeout(() => {
      navLockRef.current = false;
    }, 350);
  }, [validation.valid, navigation]);

  const isMayorRoleActive = setup.mayorOption === MAYOR_OPTIONS.ROLE;

  const gameModeOptions = useMemo(
    () => [
      {
        value: GAME_MODES.PASS_AND_PLAY,
        label: t("modePassAndPlay"),
        icon: "users",
      },
      {
        value: GAME_MODES.NARRATOR,
        label: t("modeNarrator"),
        icon: "scroll",
      },
    ],
    [t],
  );

  const mayorOptions = useMemo(
    () => [
      {
        value: MAYOR_OPTIONS.ELECTED,
        label: t("mayorOptionElected"),
        icon: "scales",
      },
      {
        value: MAYOR_OPTIONS.ROLE,
        label: t("mayorOptionRole"),
        icon: "crown",
      },
    ],
    [t],
  );

  const firstErrorText =
    validation.errors.length > 0
      ? validation.errors
          .map((err) => `• ${t(errorKeyFor(err.code), err.params)}`)
          .join("\n")
      : null;

  return (
    <Page pageMode={STORYBOOK_MODES.DAY} padded={false}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xs,
            paddingBottom: spacing.xl,
            gap: spacing.md,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <ScreenHeader
            backLabel={t("home")}
            onBack={() => setLeaveVisible(true)}
            badgeText={`${setup.playerCount} ${t("players")}`}
            badgeIcon="users"
            scenery="forest"
            pageMode={STORYBOOK_MODES.DAY}
          />

          <SetupStepIndicator currentStep={1} totalSteps={3} />

          {/* Core Configuration Card: Player Count, Mode, Mayor Option */}
          <View
            style={[
              styles.surfaceCard,
              elevation.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderWidth: borders.hairline,
                borderRadius: radii.md,
                padding: spacing.md,
                gap: spacing.md,
              },
            ]}
          >
            {/* Player Count Stepper */}
            <View
              style={[
                styles.stepperRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <View style={styles.flex}>
                <Text
                  style={[
                    type.cardTitle,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {t("numberOfPlayers")}
                </Text>
                <Text
                  style={[
                    type.helper,
                    { color: colors.inkSecondary, textAlign },
                  ]}
                >
                  {SETUP_MIN_PLAYERS} – {SETUP_MAX_PLAYERS} {t("players")}
                </Text>
              </View>

              <View
                style={[
                  styles.stepperControls,
                  { flexDirection: rowDirection, gap: spacing.xs },
                ]}
              >
                <Pressable
                  onPress={() => adjustPlayerCount(-1)}
                  disabled={setup.playerCount <= SETUP_MIN_PLAYERS}
                  accessibilityRole="button"
                  accessibilityLabel="Decrease players"
                  style={({ pressed }) => [
                    styles.countBtn,
                    {
                      minWidth: spacing.touchMin,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.sm,
                      backgroundColor: colors.surfaceSunken,
                      borderColor: colors.borderStrong,
                      borderWidth: borders.hairline,
                      opacity:
                        setup.playerCount <= SETUP_MIN_PLAYERS
                          ? 0.35
                          : pressed
                          ? 0.75
                          : 1,
                    },
                  ]}
                >
                  <StorybookIcon name="minus" size={18} color={colors.inkPrimary} />
                </Pressable>

                <TextInput
                  value={String(setup.playerCount)}
                  onChangeText={handlePlayerCountChange}
                  keyboardType="number-pad"
                  maxLength={3}
                  accessibilityLabel={t("numberOfPlayers")}
                  style={[
                    type.section,
                    styles.countInput,
                    {
                      color: colors.goldOnSurface,
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      minHeight: spacing.touchMin,
                    },
                  ]}
                />

                <Pressable
                  onPress={() => adjustPlayerCount(1)}
                  disabled={setup.playerCount >= SETUP_MAX_PLAYERS}
                  accessibilityRole="button"
                  accessibilityLabel="Increase players"
                  style={({ pressed }) => [
                    styles.countBtn,
                    {
                      minWidth: spacing.touchMin,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.sm,
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                      opacity:
                        setup.playerCount >= SETUP_MAX_PLAYERS
                          ? 0.35
                          : pressed
                          ? 0.75
                          : 1,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="plus"
                    size={18}
                    color={colors.goldOnSurface}
                  />
                </Pressable>
              </View>
            </View>

            <View
              style={{
                height: borders.hairline,
                backgroundColor: colors.divider,
              }}
            />

            {/* Game Mode */}
            <SegmentedChoice
              label={t("gameMode")}
              options={gameModeOptions}
              activeValue={setup.gameMode}
              activeDescription={
                setup.gameMode === GAME_MODES.PASS_AND_PLAY
                  ? t("modePassAndPlayDesc")
                  : t("modeNarratorDesc")
              }
              onSelect={setGameMode}
            />

            <View
              style={{
                height: borders.hairline,
                backgroundColor: colors.divider,
              }}
            />

            {/* Mayor Option */}
            <SegmentedChoice
              label={t("mayorOption")}
              options={mayorOptions}
              activeValue={setup.mayorOption}
              activeDescription={
                isMayorRoleActive
                  ? t("mayorOptionRoleDesc")
                  : t("mayorOptionElectedDesc")
              }
              onSelect={handleSelectMayorOption}
            />

            {mayorNotice?.scope === "mayorSwitch" && (
              <Banner
                variant="warning"
                message={mayorNotice.message}
                onDismiss={() => setMayorNotice(null)}
                dismissLabel={t("close")}
                pageMode={STORYBOOK_MODES.DAY}
              />
            )}
          </View>

          {/* Presets Ribbon */}
          <View style={{ gap: spacing.sm }}>
            <View
              style={[
                styles.presetHeaderRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <View style={styles.flex}>
                <OrnamentDivider
                  label={t("gamePresets")}
                  icon="book"
                  pageMode={STORYBOOK_MODES.DAY}
                  style={{ marginVertical: 0 }}
                />
              </View>
              <SealButton
                label={`+ ${t("createYourOwnPreset")}`}
                variant="ghost"
                size="compact"
                onPress={() => {
                  setEditingPreset(null);
                  setCustomModalVisible(true);
                }}
                pageMode={STORYBOOK_MODES.DAY}
              />
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.presetStrip,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <Pressable
                onPress={() => handleSelectPreset("custom")}
                accessibilityRole="button"
                style={({ pressed }) => [
                  styles.presetChip,
                  {
                    minHeight: spacing.touchMin,
                    paddingHorizontal: spacing.md,
                    borderRadius: radii.sm,
                    backgroundColor:
                      setup.selectedPresetId === "custom" ||
                      !setup.selectedPresetId
                        ? colors.goldSurface
                        : colors.surface,
                    borderColor:
                      setup.selectedPresetId === "custom" ||
                      !setup.selectedPresetId
                        ? colors.goldLeaf
                        : colors.borderStrong,
                    borderWidth: borders.hairline,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    type.bodyStrong,
                    {
                      color:
                        setup.selectedPresetId === "custom" ||
                        !setup.selectedPresetId
                          ? colors.goldOnSurface
                          : colors.inkPrimary,
                    },
                  ]}
                >
                  {t("customPreset")}
                </Text>
              </Pressable>

              {builtInPresets.map((preset) => {
                const isSelected = setup.selectedPresetId === preset.id;
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => handleSelectPreset(preset.id)}
                    accessibilityRole="button"
                    style={({ pressed }) => [
                      styles.presetChip,
                      {
                        minHeight: spacing.touchMin,
                        paddingHorizontal: spacing.md,
                        borderRadius: radii.sm,
                        backgroundColor: isSelected
                          ? colors.goldSurface
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.goldLeaf
                          : colors.borderStrong,
                        borderWidth: borders.hairline,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.bodyStrong,
                        {
                          color: isSelected
                            ? colors.goldOnSurface
                            : colors.inkPrimary,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {preset.playerCount} {t("players")}
                    </Text>
                  </Pressable>
                );
              })}

              {customPresets.map((preset) => {
                const isSelected = setup.selectedPresetId === preset.id;
                return (
                  <View
                    key={preset.id}
                    style={[
                      styles.customPresetChip,
                      {
                        flexDirection: rowDirection,
                        minHeight: spacing.touchMin,
                        borderRadius: radii.sm,
                        backgroundColor: isSelected
                          ? colors.goldSurface
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.goldLeaf
                          : colors.borderStrong,
                        borderWidth: borders.hairline,
                        paddingHorizontal: spacing.sm,
                        gap: spacing.xs,
                      },
                    ]}
                  >
                    <Pressable
                      onPress={() => handleSelectPreset(preset.id)}
                      style={styles.customPresetTouch}
                    >
                      <Text
                        style={[
                          type.bodyStrong,
                          {
                            color: isSelected
                              ? colors.goldOnSurface
                              : colors.inkPrimary,
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {preset.name} ({preset.playerCount})
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setEditingPreset(preset);
                        setCustomModalVisible(true);
                      }}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t("editPreset")}
                      style={styles.miniActionBtn}
                    >
                      <StorybookIcon
                        name="edit"
                        size={15}
                        color={colors.inkSecondary}
                      />
                    </Pressable>
                    <Pressable
                      onPress={() => setPresetToDelete(preset)}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t("deletePreset")}
                      style={styles.miniActionBtn}
                    >
                      <StorybookIcon
                        name="trash"
                        size={15}
                        color={colors.semantic.error.icon}
                      />
                    </Pressable>
                  </View>
                );
              })}
            </ScrollView>

            {mayorNotice?.scope === "preset" && (
              <Banner
                variant="warning"
                message={mayorNotice.message}
                onDismiss={() => setMayorNotice(null)}
                dismissLabel={t("close")}
                pageMode={STORYBOOK_MODES.DAY}
              />
            )}

            {activePreset && (
              <Banner
                variant="info"
                tornEdge={false}
                title={
                  activePreset.playerCount
                    ? `${activePreset.playerCount} ${t("players")}`
                    : t("customPreset")
                }
                message={localize(activePreset.descriptions)}
                pageMode={STORYBOOK_MODES.DAY}
              />
            )}
          </View>

          {/* 2-Column Role Grid by Faction */}
          {(() => {
            let renderedSoFar = 0;
            return CATEGORY_ORDER.map((category) => {
              const allRolesInCategory =
                CONFIGURABLE_ROLES_BY_CATEGORY[category] || [];
              if (allRolesInCategory.length === 0) return null;
              const remainingBudget = visibleRoleCount - renderedSoFar;
              if (remainingBudget <= 0) return null;
              const rolesInCategory =
                remainingBudget >= allRolesInCategory.length
                  ? allRolesInCategory
                  : allRolesInCategory.slice(0, remainingBudget);
              renderedSoFar += rolesInCategory.length;
              const showFallback =
                category === "village" &&
                FALLBACK_ROLE &&
                visibleRoleCount >= CONFIGURABLE_ROLES.length;
              const isWolfCat = category === "werewolf";
              const isVillageCat = category === "village";
              return (
                <View key={category} style={{ gap: spacing.sm }}>
                  <OrnamentDivider
                    label={t(`category_${category}`)}
                    icon={isWolfCat ? "paw" : isVillageCat ? "shield" : "compass"}
                    tone={isWolfCat ? "werewolf" : isVillageCat ? "gold" : "neutral"}
                    pageMode={STORYBOOK_MODES.DAY}
                    style={{ marginVertical: spacing.xs }}
                  />

                  {/* Visible inline warning Banner whenever Mayor card is locked */}
                  {isVillageCat && !isMayorRoleActive && (
                    <Banner
                      variant="warning"
                      title={t("mayorOption1LockedTitle")}
                      message={t("mayorOption1LockedWarning")}
                      actionLabel={t("mayorSwitchToRoleAction")}
                      onAction={() => handleSelectMayorOption(MAYOR_OPTIONS.ROLE)}
                      pageMode={STORYBOOK_MODES.DAY}
                    />
                  )}

                  {/* Visible inline warning Banner for narrator-only roles in Pass & Play */}
                  {isVillageCat && setup.gameMode === GAME_MODES.PASS_AND_PLAY && (
                    <Banner
                      variant="warning"
                      title={t("narratorOnlyRoleLockedTitle")}
                      message={t("narratorOnlyRoleLockedWarning")}
                      actionLabel={t("switchToNarratorAction")}
                      onAction={() => setGameMode(GAME_MODES.NARRATOR)}
                      pageMode={STORYBOOK_MODES.DAY}
                    />
                  )}

                  <View
                    style={[
                      styles.cardGrid,
                      {
                        flexDirection: rowDirection,
                        gap: COLUMN_GAP,
                      },
                    ]}
                  >
                    {rolesInCategory.map((role) => {
                      const isMayorLocked =
                        role.id === "mayor" && !isMayorRoleActive;
                      const isNarratorOnlyLocked = isRoleLockedInGameMode(
                        role.id,
                        setup.gameMode,
                      );
                      const isRoleLocked = isMayorLocked || isNarratorOnlyLocked;
                      const maxForRole = getMaxQuantityForRole(role);
                      const qty = isRoleLocked
                        ? 0
                        : setup.roleQuantities[role.id] || 0;
                      return (
                        <RoleQuantityRow
                          key={role.id}
                          role={role}
                          cardWidth={cardColumnWidth}
                          quantity={qty}
                          locked={isRoleLocked}
                          lockedWarning={
                            isMayorLocked
                              ? t("mayorOption1LockedWarning")
                              : isNarratorOnlyLocked
                                ? t("narratorOnlyRoleLockedWarning")
                                : null
                          }
                          onLockedPress={
                            isMayorLocked
                              ? handleLockedMayorPress
                              : isNarratorOnlyLocked
                                ? handleLockedNarratorRolePress
                                : undefined
                          }
                          maxQuantity={maxForRole}
                          onIncrementRole={handleIncrementRole}
                          onDecrementRole={handleDecrementRole}
                          incrementDisabled={
                            isRoleLocked ||
                            validation.assigned >= setup.playerCount ||
                            qty >= maxForRole
                          }
                        />
                      );
                    })}

                    {showFallback && (
                      <RoleQuantityRow
                        key={FALLBACK_ROLE.id}
                        role={FALLBACK_ROLE}
                        cardWidth={cardColumnWidth}
                        quantity={Math.max(0, validation.remainingVillagers)}
                        isAutoFallback={true}
                        incrementDisabled={true}
                      />
                    )}
                  </View>
                </View>
              );
            });
          })()}
        </ScrollView>

        {/* Docked Parchment Footer: Inline Errors + Live Balance + Single Next CTA */}
        <View
          style={[
            styles.footer,
            elevation.floating,
            {
              backgroundColor: colors.surfaceElevated,
              borderTopColor: colors.borderStrong,
              borderTopWidth: borders.hairline,
              paddingHorizontal: spacing.lg,
              paddingTop: spacing.sm,
              paddingBottom: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          {Boolean(firstErrorText) && (
            <Banner
              variant="error"
              tornEdge={false}
              message={firstErrorText}
              pageMode={STORYBOOK_MODES.DAY}
            />
          )}

          <View
            style={[
              styles.footerStats,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {t("players")}:{" "}
              <Text style={{ color: colors.inkPrimary }}>{setup.playerCount}</Text>
            </Text>
            <Text style={[type.caption, { color: colors.borderStrong }]}>·</Text>
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {t("selectedRoles")}:{" "}
              <Text style={{ color: colors.goldInk }}>
                {validation.assigned}/{setup.playerCount}
              </Text>
            </Text>
            <Text style={[type.caption, { color: colors.borderStrong }]}>·</Text>
            <Text style={[type.caption, { color: colors.inkSecondary }]}>
              {t("remainingVillagers")}:{" "}
              <Text style={{ color: colors.inkPrimary }}>
                {Math.max(0, validation.remainingVillagers)}
              </Text>
            </Text>
          </View>

          <SealButton
            label={t("nextToPlayers")}
            icon="arrowForward"
            onPress={handleNext}
            disabled={!validation.valid}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.DAY}
          />
        </View>
      </KeyboardAvoidingView>

      <Dialog
        visible={leaveVisible}
        destructive
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          navigation.navigate("Main");
        }}
        onCancel={() => setLeaveVisible(false)}
        pageMode={STORYBOOK_MODES.DAY}
      />

      <Dialog
        visible={mayorLockDialogVisible}
        destructive={false}
        icon="crown"
        title={t("mayorOption1LockedTitle")}
        body={t("mayorOption1LockedWarning")}
        confirmLabel={t("mayorSwitchToRoleAction")}
        cancelLabel={t("close")}
        onConfirm={() => {
          setMayorLockDialogVisible(false);
          handleSelectMayorOption(MAYOR_OPTIONS.ROLE);
        }}
        onCancel={() => setMayorLockDialogVisible(false)}
        pageMode={STORYBOOK_MODES.DAY}
      />

      <Dialog
        visible={narratorRoleLockDialogVisible}
        destructive={false}
        icon="lock"
        title={t("narratorOnlyRoleLockedTitle")}
        body={t("narratorOnlyRoleLockedWarning")}
        confirmLabel={t("switchToNarratorAction")}
        cancelLabel={t("close")}
        onConfirm={() => {
          setNarratorRoleLockDialogVisible(false);
          setGameMode(GAME_MODES.NARRATOR);
        }}
        onCancel={() => setNarratorRoleLockDialogVisible(false)}
        pageMode={STORYBOOK_MODES.DAY}
      />

      {customModalVisible && (
        <CustomPresetModal
          visible={customModalVisible}
          preset={editingPreset}
          existingPresets={allPresets}
          onSave={async (presetData) => {
            const saved = await saveCustomPreset(presetData);
            setCustomModalVisible(false);
            setEditingPreset(null);
            handleSelectPreset(saved.id);
          }}
          onClose={() => {
            setCustomModalVisible(false);
            setEditingPreset(null);
          }}
        />
      )}

      <Dialog
        visible={Boolean(presetToDelete)}
        destructive
        title={t("deletePresetConfirmTitle")}
        body={t("deletePresetConfirmBody")}
        confirmLabel={t("deletePreset")}
        cancelLabel={t("cancel")}
        onConfirm={async () => {
          if (!presetToDelete) return;
          const id = presetToDelete.id;
          setPresetToDelete(null);
          await deleteCustomPreset(id);
          if (setup.selectedPresetId === id) {
            applyPreset("custom");
          }
        }}
        onCancel={() => setPresetToDelete(null)}
        pageMode={STORYBOOK_MODES.DAY}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  surfaceCard: {
    width: "100%",
  },
  stepperRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperControls: {
    alignItems: "center",
  },
  countBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  countInput: {
    width: 56,
    textAlign: "center",
    paddingVertical: 4,
  },
  segmentedTrack: {
    width: "100%",
    alignItems: "stretch",
  },
  segmentedBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
  },
  presetHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  presetStrip: {
    alignItems: "center",
    paddingVertical: 2,
  },
  presetChip: {
    alignItems: "center",
    justifyContent: "center",
  },
  customPresetChip: {
    alignItems: "center",
  },
  customPresetTouch: {
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  miniActionBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  cardGrid: {
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 14,
  },
  footer: {
    width: "100%",
  },
  footerStats: {
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
  },
});
