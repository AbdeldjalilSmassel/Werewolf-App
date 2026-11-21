import React, { memo, useCallback, useMemo, useRef, useState } from "react";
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
import {
  useTheme,
  spacing,
  radii,
  typography,
  getTypography,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import {
  CATEGORY_ORDER,
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  getMaxQuantityForRole,
  getRolesByCategory,
} from "../data/roles";
import {
  checkInitialComposition,
} from "../game/engine/WinCondition";
import { countAssignedRoles } from "../game/distribution";
import { getAllPresets, getPresetById, GAME_PRESETS, builtInPresets } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import { MAYOR_OPTIONS } from "../game/settings";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import IconButton from "../components/IconButton";
import RoleQuantityRow from "../components/RoleQuantityRow";
import ConfirmDialog from "../components/ConfirmDialog";
import CustomPresetModal from "../components/CustomPresetModal";
import SetupStepIndicator from "../components/SetupStepIndicator";

const SETUP_MIN_PLAYERS = 4;
const SETUP_MAX_PLAYERS = 24;
const CONFIGURABLE_ROLES_SET = new Set(CONFIGURABLE_ROLES);
const CONFIGURABLE_ROLES_BY_CATEGORY = Object.freeze(
  Object.fromEntries(
    CATEGORY_ORDER.map((category) => [
      category,
      getRolesByCategory(category).filter((role) => CONFIGURABLE_ROLES_SET.has(role)),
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
    default:
      return code;
  }
}

const SummaryLine = memo(function SummaryLine({ label, value, colors, isRTL, highlight }) {
  const type = getTypography(isRTL);
  return (
    <View
      style={[
        styles.summaryLine,
        { flexDirection: isRTL ? "row-reverse" : "row" },
      ]}
    >
      <Text
        style={{
          color: colors.textSecondary,
          ...type.helper,
          flex: 1,
          minWidth: 0,
          textAlign: isRTL ? "right" : "left",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          color: highlight ? "#FDE68A" : colors.textPrimary,
          ...type.helper,
          fontWeight: "800",
          flexShrink: 0,
          textAlign: isRTL ? "left" : "right",
        }}
      >
        {value}
      </Text>
    </View>
  );
});

const StageDivider = memo(function StageDivider({ icon, title, accent = "gold", isRTL }) {
  const type = getTypography(isRTL);
  const isCrimson = accent === "crimson";
  const color = isCrimson ? "#F08C89" : "#D4AF37";
  const lineColor = isCrimson
    ? "rgba(185, 43, 39, 0.38)"
    : "rgba(150, 115, 65, 0.38)";
  return (
    <View
      style={[
        styles.stageDivider,
        { flexDirection: isRTL ? "row-reverse" : "row" },
      ]}
    >
      <GothicIcon
        name={icon}
        size={24}
        medallion
        variant={isCrimson ? "crimson" : "gold"}
      />
      <Text
        style={[
          styles.stageDividerTitle,
          type.caption,
          { color, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {title.toUpperCase()}
      </Text>
      <View style={[styles.stageDividerLine, { backgroundColor: lineColor }]} />
    </View>
  );
});

export default function GameSetupScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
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
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [editingPreset, setEditingPreset] = useState(null);
  const [presetToDelete, setPresetToDelete] = useState(null);
  const navLockRef = useRef(false);

  const { width: screenWidth } = useWindowDimensions();
  const COLUMN_GAP = 12;
  const TOTAL_HORIZONTAL_PADDING = spacing.lg * 2 + spacing.md * 2;
  const availableWidth = Math.max(260, screenWidth - TOTAL_HORIZONTAL_PADDING);
  const cardColumnWidth = Math.floor((availableWidth - COLUMN_GAP) / 2);

  const allPresets = useMemo(
    () => getAllPresets(customPresets),
    [customPresets],
  );
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId, customPresets),
    [setup.selectedPresetId, customPresets],
  );

  // Step 1 Validation (Game Basics: player count, role count, werewolves, composition)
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
        sum + Math.max(0, Math.floor((setup.roleQuantities && setup.roleQuantities[role.id]) || 0)),
      0,
    );

    const villagerCount = Math.max(0, count - werewolfCount);
    const compositionCheck = checkInitialComposition({
      werewolfCount,
      villagerCount,
      wolfWinCondition: setup.settings?.wolfWinCondition ?? setup.settings?.werewolfWinCondition,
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

    const mayorQuantity = Math.max(0, Math.floor((setup.roleQuantities && setup.roleQuantities.mayor) || 0));
    if (setup.mayorOption === MAYOR_OPTIONS.ROLE) {
      if (mayorQuantity === 0) {
        errors.push({ code: "MAYOR_ROLE_REQUIRED" });
      }
      if (mayorQuantity > 1) {
        errors.push({ code: "MAYOR_MAX_EXCEEDED" });
      }
    } else {
      if (mayorQuantity > 0) {
        errors.push({ code: "MAYOR_ROLE_DISALLOWED" });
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
  }, [setup.playerCount, setup.roleQuantities, setup.mayorOption, setup.settings]);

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

  const handleSelectMayorOption = useCallback(
    (option) => {
      const hadMayor =
        setup.mayorOption === MAYOR_OPTIONS.ROLE &&
        ((Number(setup.roleQuantities?.mayor) || 0) > 0 ||
          (Array.isArray(setup.manualRoleIds) && setup.manualRoleIds.includes("mayor")));

      const rolesWithoutMayor = { ...(setup.roleQuantities || {}) };
      delete rolesWithoutMayor.mayor;
      const assignedWithoutMayor = countAssignedRoles(rolesWithoutMayor);
      const availableVillagers = Math.max(0, (setup.playerCount || 0) - assignedWithoutMayor);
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
    [setup.mayorOption, setup.playerCount, setup.roleQuantities, setup.manualRoleIds, setMayorOption, t],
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
      const presetNonVillagerNoMayor = Object.entries(preset?.roleQuantities || {}).reduce(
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

  const renderSelectCard = ({
    active,
    onPress,
    icon,
    title,
    description,
  }) => (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.modeCard,
        {
          backgroundColor: active ? "#231C11" : colors.surface,
          borderColor: active ? colors.primary : colors.border,
          flexDirection: isRTL ? "row-reverse" : "row",
        },
        active ? gothicElevation.goldGlow : gothicElevation.low,
        pressed && { opacity: 0.9 },
      ]}
    >
      <GothicIcon
        name={icon}
        size={38}
        medallion
        variant={active ? "gold" : "stone"}
      />
      <View style={styles.modeCardCopy}>
        <Text
          style={[
            styles.modeTitle,
            {
              color: active ? "#FDE68A" : colors.textPrimary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {title}
        </Text>
        <Text
          style={[
            type.caption,
            {
              color: colors.textSecondary,
              marginTop: 3,
              lineHeight: 17,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {description}
        </Text>
      </View>
      <View
        style={[
          styles.radioSeal,
          {
            borderColor: active ? "#D4AF37" : colors.border,
            backgroundColor: active ? "#D4AF37" : "transparent",
          },
        ]}
      >
        {active && <GothicIcon name="check" size={12} color="#120D03" />}
      </View>
    </Pressable>
  );

  return (
    <ScreenContainer>
      <KeyboardAvoidingView
        style={styles.keyboardAvoid}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {/* Top Bar with Home Confirmation & Player Badge */}
          <View
            style={[
              styles.topBar,
              {
                flexDirection: isRTL ? "row-reverse" : "row",
                justifyContent: "space-between",
              },
            ]}
          >
            <GameButton
              label={`← ${t("home")}`}
              onPress={() => setLeaveVisible(true)}
              variant="iron"
              size="compact"
              style={styles.homeButton}
            />
            <View style={styles.topSealBadge}>
              <GothicIcon name="wolf" size={20} />
              <Text style={[styles.topSealText, type.caption]}>
                {setup.playerCount} {t("players").toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Step Indicator */}
          <SetupStepIndicator currentStep={1} totalSteps={3} />

          {/* Screen Title Header */}
          <View style={styles.headerBlock}>
            <Text
              style={[
                styles.kicker,
                type.gothicKicker,
                { color: colors.primary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {t("step1Title").toUpperCase()}
            </Text>
            <Text
              style={[
                styles.header,
                type.gothicTitle,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("gameSetup").toUpperCase()}
            </Text>
            <Text
              style={[
                styles.subtitle,
                type.helper,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("step1Subtitle")}
            </Text>
          </View>

          {/* 1. Player Count Stepper Panel */}
          <GothicCard variant="iron" style={styles.assemblyPanel}>
            <View
              style={[
                styles.playerStepperRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View style={styles.playerLabelCol}>
                <Text
                  style={[
                    styles.playerPanelLabel,
                    type.card,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("numberOfPlayers")}
                </Text>
                <Text
                  style={[
                    type.caption,
                    {
                      color: colors.textSecondary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {SETUP_MIN_PLAYERS} – {SETUP_MAX_PLAYERS} {t("players")}
                </Text>
              </View>

              <View
                style={[
                  styles.stepperControls,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <IconButton
                  label="–"
                  onPress={() => adjustPlayerCount(-1)}
                  disabled={setup.playerCount <= SETUP_MIN_PLAYERS}
                />
                <View style={styles.playerCountMedallion}>
                  <TextInput
                    style={[
                      styles.playerInput,
                      { color: "#FDE68A", textAlign: "center" },
                    ]}
                    value={String(setup.playerCount)}
                    onChangeText={handlePlayerCountChange}
                    keyboardType="number-pad"
                    maxLength={3}
                  />
                </View>
                <IconButton
                  label="+"
                  variant="gold"
                  onPress={() => adjustPlayerCount(1)}
                  disabled={setup.playerCount >= SETUP_MAX_PLAYERS}
                />
              </View>
            </View>
          </GothicCard>

          {/* 2. Game Mode Selection */}
          <StageDivider
            icon="moon"
            title={t("gameMode")}
            accent="gold"
            isRTL={isRTL}
          />
          <View style={styles.modeContainer}>
            {renderSelectCard({
              active: setup.gameMode === GAME_MODES.PASS_AND_PLAY,
              onPress: () => setGameMode(GAME_MODES.PASS_AND_PLAY),
              icon: "user",
              title: t("modePassAndPlay"),
              description: t("modePassAndPlayDesc"),
            })}
            {renderSelectCard({
              active: setup.gameMode === GAME_MODES.NARRATOR,
              onPress: () => setGameMode(GAME_MODES.NARRATOR),
              icon: "scroll",
              title: t("modeNarrator"),
              description: t("modeNarratorDesc"),
            })}
          </View>

          {/* 3. Mayor Option (ORDERED BEFORE ROLE SELECTION) */}
          <StageDivider
            icon="crown"
            title={t("mayorOption")}
            accent="gold"
            isRTL={isRTL}
          />
          <View style={styles.modeContainer}>
            {renderSelectCard({
              active: setup.mayorOption === MAYOR_OPTIONS.ELECTED,
              onPress: () => handleSelectMayorOption(MAYOR_OPTIONS.ELECTED),
              icon: "scroll",
              title: t("mayorOptionElected"),
              description: t("mayorOptionElectedDesc"),
            })}
            {renderSelectCard({
              active: isMayorRoleActive,
              onPress: () => handleSelectMayorOption(MAYOR_OPTIONS.ROLE),
              icon: "crown",
              title: t("mayorOptionRole"),
              description: t("mayorOptionRoleDesc"),
            })}
          </View>
          {mayorNotice?.scope === "mayorSwitch" && (
            <Pressable onPress={() => setMayorNotice(null)} accessibilityRole="button">
              <ParchmentBanner
                accent="crimson"
                title={`🎖️ ${mayorNotice.message}`}
                subtitle={t("close")}
              />
            </Pressable>
          )}

          {/* 4. Game Presets */}
          <StageDivider
            icon="village"
            title={t("gamePresets")}
            accent="gold"
            isRTL={isRTL}
          />

          <View
            style={[
              styles.presetHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GameButton
              label={`+ ${t("createYourOwnPreset")}`}
              onPress={() => {
                setEditingPreset(null);
                setCustomModalVisible(true);
              }}
              variant="secondary"
              size="compact"
            />
          </View>

          <View
            style={[
              styles.presetContainer,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Pressable
              onPress={() => handleSelectPreset("custom")}
              style={[
                styles.presetCard,
                {
                  backgroundColor:
                    setup.selectedPresetId === "custom" || !setup.selectedPresetId
                      ? "#231C11"
                      : colors.surface,
                  borderColor:
                    setup.selectedPresetId === "custom" || !setup.selectedPresetId
                      ? colors.primary
                      : colors.border,
                },
                (setup.selectedPresetId === "custom" || !setup.selectedPresetId) &&
                  gothicElevation.goldGlow,
              ]}
            >
              <Text
                style={[
                  styles.presetTitle,
                  type.body,
                  {
                    color:
                      setup.selectedPresetId === "custom" || !setup.selectedPresetId
                        ? "#FDE68A"
                        : colors.textPrimary,
                    fontWeight: "800",
                    textAlign: isRTL ? "right" : "left",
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
                  style={[
                    styles.presetCard,
                    {
                      backgroundColor: isSelected ? "#231C11" : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                    isSelected && gothicElevation.goldGlow,
                  ]}
                >
                  <Text
                    style={[
                      styles.presetTitle,
                      type.body,
                      {
                        color: isSelected ? "#FDE68A" : colors.textPrimary,
                        fontWeight: "800",
                        textAlign: isRTL ? "right" : "left",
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
                    styles.presetCard,
                    styles.customPresetCard,
                    {
                      backgroundColor: isSelected ? "#231C11" : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                    isSelected && gothicElevation.goldGlow,
                  ]}
                >
                  <Pressable
                    onPress={() => handleSelectPreset(preset.id)}
                    style={styles.customPresetTouch}
                  >
                    <Text
                      style={[
                        styles.presetTitle,
                        type.body,
                        {
                          color: isSelected ? "#FDE68A" : colors.textPrimary,
                          fontWeight: "800",
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {preset.name} ({preset.playerCount}p)
                    </Text>
                  </Pressable>
                  <View
                    style={[
                      styles.presetActionButtons,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <Pressable
                      onPress={() => {
                        setEditingPreset(preset);
                        setCustomModalVisible(true);
                      }}
                      hitSlop={8}
                      style={styles.presetMiniBtn}
                    >
                      <Text style={styles.presetMiniBtnText}>✎</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setPresetToDelete(preset)}
                      hitSlop={8}
                      style={[
                        styles.presetMiniBtn,
                        { borderColor: "rgba(224, 79, 75, 0.45)" },
                      ]}
                    >
                      <Text style={[styles.presetMiniBtnText, { color: "#F08C89" }]}>
                        ✕
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          {mayorNotice?.scope === "preset" && (
            <Pressable onPress={() => setMayorNotice(null)} accessibilityRole="button">
              <ParchmentBanner
                accent="crimson"
                title={`🎖️ ${mayorNotice.message}`}
                subtitle={t("close")}
              />
            </Pressable>
          )}

          {activePreset && (
            <ParchmentBanner
              title={
                activePreset.playerCount
                  ? `${activePreset.playerCount} ${t("players")}`
                  : t("customPreset")
              }
              subtitle={localize(activePreset.descriptions)}
            />
          )}

          {/* 5. Role Selection */}
          {CATEGORY_ORDER.map((category) => {
            const rolesInCategory =
              CONFIGURABLE_ROLES_BY_CATEGORY[category] || [];
            if (rolesInCategory.length === 0) {
              return null;
            }
            const isWolfCat = category === "werewolf";
            return (
              <View key={category} style={styles.categoryBlock}>
                <StageDivider
                  icon={isWolfCat ? "wolf" : "shield"}
                  title={t(`category_${category}`)}
                  accent={isWolfCat ? "crimson" : "gold"}
                  isRTL={isRTL}
                />
                <View
                  style={[
                    styles.cardGrid,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  {rolesInCategory.map((role) => {
                    const isMayorLocked = role.id === "mayor" && !isMayorRoleActive;
                    const maxForRole = getMaxQuantityForRole(role);
                    const qty = isMayorLocked ? 0 : setup.roleQuantities[role.id] || 0;
                    return (
                      <RoleQuantityRow
                        key={role.id}
                        role={role}
                        cardWidth={cardColumnWidth}
                        quantity={qty}
                        locked={isMayorLocked}
                        lockedWarning={isMayorLocked ? t("mayorOption1LockedWarning") : null}
                        onLockedPress={isMayorLocked ? handleLockedMayorPress : undefined}
                        maxQuantity={maxForRole}
                        onIncrementRole={handleIncrementRole}
                        onDecrementRole={handleDecrementRole}
                        incrementDisabled={
                          isMayorLocked ||
                          validation.assigned >= setup.playerCount ||
                          qty >= maxForRole
                        }
                      />
                    );
                  })}
                  {category === "village" && FALLBACK_ROLE && (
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
          })}

          {/* 6. Village Census Summary */}
          <GothicCard
            variant="iron"
            hasCorners={true}
            style={styles.summaryCard}
          >
            <View
              style={[
                styles.censusHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="scroll" size={18} color={colors.primary} />
              <Text
                style={[
                  styles.summaryTitle,
                  type.caption,
                  {
                    color: colors.primary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {(t("villageCensus") || "VILLAGE CENSUS").toUpperCase()}
              </Text>
            </View>
            <SummaryLine
              label={t("players")}
              value={String(setup.playerCount)}
              colors={colors}
              isRTL={isRTL}
            />
            <SummaryLine
              label={t("selectedRoles")}
              value={`${validation.assigned} / ${setup.playerCount}`}
              colors={colors}
              isRTL={isRTL}
              highlight
            />
            <SummaryLine
              label={t("remainingVillagers")}
              value={String(Math.max(0, validation.remainingVillagers))}
              colors={colors}
              isRTL={isRTL}
            />
          </GothicCard>

          {/* Inline Validation Errors */}
          {validation.errors.length > 0 && (
            <GothicCard variant="crimson" style={styles.validationCard}>
              <View
                style={[
                  styles.validationHeaderRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <GothicIcon
                  name="warning"
                  size={24}
                  medallion
                  variant="crimson"
                />
                <Text
                  style={[
                    styles.validationTitle,
                    type.section,
                    {
                      color: "#F08C89",
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("covenantErrors") || "COVENANT IMPERFECTIONS"}
                </Text>
              </View>
              {validation.errors.map((err) => (
                <Text
                  key={err.code}
                  style={[
                    styles.errorText,
                    type.helper,
                    {
                      color: "#FFD6D8",
                      textAlign: isRTL ? "right" : "left",
                      marginTop: 4,
                    },
                  ]}
                >
                  • {t(errorKeyFor(err.code), err.params)}
                </Text>
              ))}
            </GothicCard>
          )}

          {validation.valid && (
            <ParchmentBanner
              title={t("configReady")}
              subtitle={t("step1Subtitle")}
            />
          )}
        </ScrollView>

        {/* Sticky Footer with Live Deck Status & Next Step Button */}
        <View
          style={[
            styles.footer,
            {
              backgroundColor: colors.background,
              borderTopColor: "rgba(150, 115, 65, 0.3)",
            },
          ]}
        >
          <View
            style={[
              styles.footerStatusStrip,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text style={[styles.footerStatusItem, { color: colors.textSecondary }]}>
              {t("players")}:{" "}
              <Text style={{ color: colors.textPrimary, fontWeight: "900" }}>
                {setup.playerCount}
              </Text>
            </Text>
            <View style={styles.footerDot} />
            <Text style={[styles.footerStatusItem, { color: colors.textSecondary }]}>
              {t("selectedRoles")}:{" "}
              <Text style={{ color: "#FDE68A", fontWeight: "900" }}>
                {validation.assigned}/{setup.playerCount}
              </Text>
            </Text>
            <View style={styles.footerDot} />
            <Text style={[styles.footerStatusItem, { color: colors.textSecondary }]}>
              {t("remainingVillagers")}:{" "}
              <Text style={{ color: colors.textPrimary, fontWeight: "900" }}>
                {Math.max(0, validation.remainingVillagers)}
              </Text>
            </Text>
          </View>

          <View
            style={[
              styles.footerButtonRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GameButton
              label={t("home")}
              onPress={() => setLeaveVisible(true)}
              variant="iron"
              size="large"
              style={{ flex: 1 }}
            />
            <GameButton
              label={`${t("next")} →`}
              icon={validation.valid ? "swords" : undefined}
              onPress={handleNext}
              disabled={!validation.valid}
              variant={validation.valid ? "gold" : "iron"}
              size="large"
              hasOrnaments={true}
              style={{ flex: 2 }}
            />
          </View>
        </View>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        message={t("leaveConfirmBody")}
        confirmText={t("leaveGame")}
        cancelText={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          navigation.navigate("Main");
        }}
        onCancel={() => setLeaveVisible(false)}
      />

      <ConfirmDialog
        visible={mayorLockDialogVisible}
        title={t("mayorOption1LockedTitle")}
        body={t("mayorOption1LockedWarning")}
        confirmLabel={t("close")}
        destructive={false}
        onConfirm={() => setMayorLockDialogVisible(false)}
        onCancel={() => setMayorLockDialogVisible(false)}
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

      {presetToDelete && (
        <ConfirmDialog
          visible={!!presetToDelete}
          title={t("deletePresetConfirmTitle")}
          message={t("deletePresetConfirmBody")}
          confirmText={t("deletePreset")}
          cancelText={t("cancel")}
          onConfirm={async () => {
            const id = presetToDelete.id;
            setPresetToDelete(null);
            await deleteCustomPreset(id);
            if (setup.selectedPresetId === id) {
              applyPreset("custom");
            }
          }}
          onCancel={() => setPresetToDelete(null)}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: 110,
  },
  topBar: {
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  homeButton: {
    alignSelf: "flex-start",
  },
  topSealBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#18140E",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.45)",
    borderRadius: radii.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
    gap: 8,
  },
  topSealText: {
    color: "#FDE68A",
    fontWeight: "900",
    letterSpacing: 1,
  },
  headerBlock: {
    marginBottom: spacing.md,
    marginTop: spacing.xs,
  },
  kicker: {
    marginBottom: 2,
  },
  header: {
    fontSize: 24,
    lineHeight: 28,
  },
  subtitle: {
    marginTop: 4,
  },
  assemblyPanel: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  playerStepperRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  playerLabelCol: {
    flex: 1,
  },
  playerPanelLabel: {
    fontWeight: "800",
  },
  stepperControls: {
    alignItems: "center",
    gap: 8,
  },
  playerCountMedallion: {
    width: 58,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: "#100C06",
    borderWidth: 1.5,
    borderColor: "#D4AF37",
    alignItems: "center",
    justifyContent: "center",
  },
  playerInput: {
    fontSize: 20,
    fontWeight: "900",
    padding: 0,
    width: "100%",
  },
  stageDivider: {
    alignItems: "center",
    marginVertical: spacing.md,
    gap: 10,
  },
  stageDividerTitle: {
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  stageDividerLine: {
    flex: 1,
    height: 1,
  },
  modeContainer: {
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  modeCard: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: "center",
    gap: 12,
  },
  modeCardCopy: {
    flex: 1,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  radioSeal: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  presetHeaderRow: {
    justifyContent: "flex-end",
    marginBottom: spacing.xs,
  },
  presetContainer: {
    flexWrap: "wrap",
    gap: 8,
    marginBottom: spacing.sm,
  },
  presetCard: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  customPresetCard: {
    alignItems: "center",
    paddingRight: 6,
    gap: 8,
  },
  customPresetTouch: {
    flexShrink: 1,
  },
  presetTitle: {
    fontSize: 13,
  },
  presetActionButtons: {
    alignItems: "center",
    gap: 4,
  },
  presetMiniBtn: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.4)",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#16120B",
  },
  presetMiniBtnText: {
    fontSize: 11,
    color: "#FDE68A",
    fontWeight: "700",
  },
  categoryBlock: {
    marginBottom: spacing.sm,
  },
  cardGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "flex-start",
    columnGap: 12,
    rowGap: spacing.sm,
  },
  summaryCard: {
    padding: spacing.md,
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  censusHeaderRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: spacing.sm,
  },
  summaryTitle: {
    fontWeight: "900",
    letterSpacing: 1,
  },
  summaryLine: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  validationCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  validationHeaderRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  validationTitle: {
    fontWeight: "900",
  },
  errorText: {
    lineHeight: 18,
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 8,
  },
  footerStatusStrip: {
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  footerStatusItem: {
    fontSize: 12,
  },
  footerDot: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
    backgroundColor: "rgba(212, 175, 55, 0.5)",
  },
  footerButtonRow: {
    alignItems: "center",
    gap: 10,
  },
});
