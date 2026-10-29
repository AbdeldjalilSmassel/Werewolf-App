import React, { useCallback, useMemo, useRef, useState } from "react";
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
  getRolesByCategory,
} from "../data/roles";
import {
  ASSIGNMENT_MODES,
  MAX_PLAYERS,
  MIN_PLAYERS,
  validateSetup,
} from "../game/validation";
import { getAllPresets, getPresetById, GAME_PRESETS, builtInPresets } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import IconButton from "../components/IconButton";
import RoleQuantityRow from "../components/RoleQuantityRow";
import RoleInfoModal from "../components/RoleInfoModal";
import ConfirmDialog from "../components/ConfirmDialog";
import CustomPresetModal from "../components/CustomPresetModal";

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
    case "PLAYER_NAMES_REQUIRED":
      return "errorPlayerNamesRequired";
    case "PLAYER_NAMES_DUPLICATE":
      return "errorPlayerNamesDuplicate";
    default:
      return code;
  }
}

function SummaryLine({ label, value, colors, isRTL, highlight }) {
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
}

function StageDivider({ icon, title, accent = "gold", isRTL }) {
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
}

export default function GameSetupScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    applyPreset,
    setGameMode,
    setAssignmentMode,
    setPlayerCount,
    setRoleQuantity,
    adjustRoleQuantity,
    setWitchPotionQuantity,
    setCollectPlayerNames,
    setPlayerNameAt,
    resetSetup,
    customPresets = [],
    saveCustomPreset,
    deleteCustomPreset,
  } = useGame();
  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [customModalVisible, setCustomModalVisible] = useState(false);
  const [editingPreset, setEditingPreset] = useState(null);
  const [presetToDelete, setPresetToDelete] = useState(null);
  const navLockRef = useRef(false);
  const { width: screenWidth } = useWindowDimensions();
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - 12) / 2);

  const isManualMode = setup.assignmentMode === ASSIGNMENT_MODES.MANUAL;

  const allPresets = useMemo(
    () => getAllPresets(customPresets),
    [customPresets],
  );
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId, customPresets),
    [setup.selectedPresetId, customPresets],
  );

  const validation = useMemo(() => validateSetup(setup), [setup]);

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
        MAX_PLAYERS,
        Math.max(MIN_PLAYERS, setup.playerCount + delta),
      );
      setPlayerCount(next);
    },
    [setup.playerCount, setPlayerCount],
  );

  const handleIncrementRole = useCallback(
    (roleId) => {
      if (adjustRoleQuantity) {
        adjustRoleQuantity(roleId, 1);
      } else {
        setRoleQuantity(roleId, (setup.roleQuantities[roleId] || 0) + 1);
      }
    },
    [adjustRoleQuantity, setRoleQuantity, setup.roleQuantities],
  );

  const handleDecrementRole = useCallback(
    (roleId) => {
      if (adjustRoleQuantity) {
        adjustRoleQuantity(roleId, -1);
      } else {
        setRoleQuantity(
          roleId,
          Math.max(0, (setup.roleQuantities[roleId] || 0) - 1),
        );
      }
    },
    [adjustRoleQuantity, setRoleQuantity, setup.roleQuantities],
  );

  const handleContinue = useCallback(() => {
    if (!validation.valid || navLockRef.current) return;
    navLockRef.current = true;
    Keyboard.dismiss();
    navigation.navigate("DistributionConfirmation");
    setTimeout(() => {
      navLockRef.current = false;
    }, 350);
  }, [validation.valid, navigation]);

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
          {/* Top Navigation Bar */}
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

          {/* Screen Title Header */}
          <View style={styles.headerBlock}>
            <Text
              style={[
                styles.kicker,
                type.gothicKicker,
                { color: colors.primary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              PREPARE THE VILLAGE ASSEMBLY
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
          </View>

          {/* 1. Game Mode Selection */}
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

          {/* 2. Role Assignment Mode */}
          <StageDivider
            icon="swords"
            title={t("roleAssignment")}
            accent="gold"
            isRTL={isRTL}
          />
          <View style={styles.modeContainer}>
            {renderSelectCard({
              active: !isManualMode,
              onPress: () => setAssignmentMode(ASSIGNMENT_MODES.RANDOM),
              icon: "swords",
              title: t("randomAssignment"),
              description: t("randomAssignmentDesc"),
            })}
            {renderSelectCard({
              active: isManualMode,
              onPress: () => setAssignmentMode(ASSIGNMENT_MODES.MANUAL),
              icon: "crown",
              title: t("manualAssignment"),
              description: t("manualAssignmentDesc"),
            })}
          </View>

          {/* 3. Presets & Player Count */}
          <StageDivider
            icon="village"
            title={t("gamePresets")}
            accent="gold"
            isRTL={isRTL}
          />

          {/* Create Preset Button */}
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
              onPress={() => applyPreset("custom")}
              style={[
                styles.presetCard,
                {
                  backgroundColor:
                    setup.selectedPresetId === "custom" ||
                    !setup.selectedPresetId
                      ? "#231C11"
                      : colors.surface,
                  borderColor:
                    setup.selectedPresetId === "custom" ||
                    !setup.selectedPresetId
                      ? colors.primary
                      : colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.presetTitle,
                  type.body,
                  {
                    color:
                      setup.selectedPresetId === "custom" ||
                      !setup.selectedPresetId
                        ? "#FDE68A"
                        : colors.textPrimary,
                    fontWeight: "800",
                  },
                ]}
              >
                {t("customPreset")}
              </Text>
            </Pressable>

            {/* Built-in Presets (Protected from edit and delete) */}
            {builtInPresets.map((preset) => {
              const isSelected = setup.selectedPresetId === preset.id;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => applyPreset(preset.id)}
                  style={[
                    styles.presetCard,
                    {
                      backgroundColor: isSelected ? "#231C11" : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetTitle,
                      type.body,
                      {
                        color: isSelected ? "#FDE68A" : colors.textPrimary,
                        fontWeight: "800",
                      },
                    ]}
                  >
                    {preset.playerCount} {t("players")}
                  </Text>
                </Pressable>
              );
            })}

            {/* User Custom Presets (With Edit & Delete options) */}
            {customPresets.map((preset) => {
              const isSelected = setup.selectedPresetId === preset.id;
              return (
                <View
                  key={preset.id}
                  style={[
                    styles.customPresetCard,
                    {
                      backgroundColor: isSelected ? "#231C11" : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => applyPreset(preset.id)}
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

          {/* Tactile Player Count & Name Roster Panel */}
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
                  {MIN_PLAYERS} – {MAX_PLAYERS} {t("players")}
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
                  disabled={setup.playerCount <= MIN_PLAYERS}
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
                  disabled={setup.playerCount >= MAX_PLAYERS}
                />
              </View>
            </View>

            <View style={styles.panelDivider} />

            {/* Collect Player Names Toggle */}
            <View
              style={[
                styles.nameOptionRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View style={styles.nameOptionCopy}>
                <Text
                  style={[
                    styles.nameOptionTitle,
                    type.body,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("enterNamesBefore")}
                </Text>
                <Text
                  style={[
                    styles.nameOptionHint,
                    type.helper,
                    {
                      color: colors.textSecondary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("enterNamesBeforeHint")}
                </Text>
              </View>
              <Pressable
                accessibilityRole="switch"
                accessibilityState={{ checked: setup.collectPlayerNames }}
                onPress={() => setCollectPlayerNames(!setup.collectPlayerNames)}
                style={[
                  styles.switchTrack,
                  {
                    backgroundColor: setup.collectPlayerNames
                      ? "#33270F"
                      : colors.surfaceVariant,
                    borderColor: setup.collectPlayerNames
                      ? colors.primary
                      : colors.border,
                  },
                ]}
              >
                <View
                  style={[
                    styles.switchThumb,
                    {
                      backgroundColor: setup.collectPlayerNames
                        ? "#D4AF37"
                        : colors.textSecondary,
                      alignSelf: setup.collectPlayerNames
                        ? "flex-end"
                        : "flex-start",
                    },
                  ]}
                />
              </Pressable>
            </View>

            {setup.collectPlayerNames && (
              <View style={styles.namesBlock}>
                <Text
                  style={[
                    styles.categoryTitle,
                    type.caption,
                    {
                      color: colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("playerNames").toUpperCase()}
                </Text>
                {Array.from({ length: setup.playerCount }, (_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.nameInputRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <View style={styles.seatIndexBadge}>
                      <Text style={styles.seatIndexText}>{index + 1}</Text>
                    </View>
                    <TextInput
                      value={setup.playerNames[index] || ""}
                      onChangeText={(value) => setPlayerNameAt(index, value)}
                      placeholder={t("playerNameNumber", { number: index + 1 })}
                      placeholderTextColor={colors.textTertiary}
                      autoCorrect={false}
                      style={[
                        styles.nameInput,
                        type.body,
                        {
                          color: colors.textPrimary,
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.border,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    />
                  </View>
                ))}
              </View>
            )}
          </GothicCard>

          {/* 4. Role Deck Categories & 2-Column Collectible Card Grid */}
          {CATEGORY_ORDER.map((category) => {
            const rolesInCategory = getRolesByCategory(category).filter((role) =>
              CONFIGURABLE_ROLES.includes(role),
            );
            if (rolesInCategory.length === 0) return null;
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
                  {rolesInCategory.map((role) => (
                    <RoleQuantityRow
                      key={role.id}
                      role={role}
                      cardWidth={cardColumnWidth}
                      quantity={setup.roleQuantities[role.id] || 0}
                      onIncrementRole={handleIncrementRole}
                      onDecrementRole={handleDecrementRole}
                      incrementDisabled={
                        validation.assigned >= setup.playerCount
                      }
                      onInfoPress={setInfoRole}
                    />
                  ))}
                  {category === "village" && FALLBACK_ROLE && (
                    <RoleQuantityRow
                      key={FALLBACK_ROLE.id}
                      role={FALLBACK_ROLE}
                      cardWidth={cardColumnWidth}
                      quantity={Math.max(0, validation.remainingVillagers)}
                      isAutoFallback={true}
                      incrementDisabled={true}
                      onInfoPress={setInfoRole}
                    />
                  )}
                </View>
              </View>
            );
          })}

          {/* 5. Witch Potion Configuration */}
          {(setup.roleQuantities.witch || 0) > 0 && (
            <GothicCard variant="gold" style={styles.potionCard}>
              <View
                style={[
                  styles.potionHeaderRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <GothicIcon
                  name="potion"
                  size={30}
                  medallion
                  variant="emerald"
                />
                <Text
                  style={[
                    styles.potionTitle,
                    type.card,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("witchConfiguration")}
                </Text>
              </View>
              {[
                ["witchHealingPotions", t("healingPotions"), "potion"],
                ["witchPoisonPotions", t("poisonPotions"), "skull"],
              ].map(([key, label, iconName]) => (
                <View
                  key={key}
                  style={[
                    styles.potionRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <GothicIcon
                    name={iconName}
                    size={18}
                    color={iconName === "skull" ? "#E04F4B" : "#52B788"}
                  />
                  <Text
                    style={[
                      styles.potionLabel,
                      {
                        color: colors.textPrimary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {label}
                  </Text>
                  <IconButton
                    label="–"
                    onPress={() => setWitchPotionQuantity(key, setup[key] - 1)}
                    disabled={!setup[key]}
                  />
                  <Text
                    style={[styles.potionCount, { color: "#FDE68A" }]}
                  >
                    {setup[key]}
                  </Text>
                  <IconButton
                    label="+"
                    variant="gold"
                    onPress={() => setWitchPotionQuantity(key, setup[key] + 1)}
                  />
                </View>
              ))}
            </GothicCard>
          )}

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
              value={String(validation.remainingVillagers)}
              colors={colors}
              isRTL={isRTL}
            />
          </GothicCard>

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
              subtitle={
                isManualMode
                  ? t("manualAssignmentDesc")
                  : "The village census is verified. The fateful night may begin."
              }
            />
          )}
        </ScrollView>

        {/* Sticky Footer with Live Deck Status & Primary Continue Button */}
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
          <GameButton
            label={t("continue").toUpperCase()}
            icon={validation.valid ? "swords" : undefined}
            onPress={handleContinue}
            disabled={!validation.valid}
            variant={validation.valid ? "crimson" : "iron"}
            size="large"
            hasOrnaments={true}
          />
        </View>
      </KeyboardAvoidingView>

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />
      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          resetSetup();
          navigation.reset({ index: 0, routes: [{ name: "Main" }] });
        }}
        onCancel={() => setLeaveVisible(false)}
      />
      <ConfirmDialog
        visible={Boolean(presetToDelete)}
        title={t("deletePresetConfirmTitle")}
        body={t("deletePresetConfirmBody")}
        confirmLabel={t("deletePreset")}
        cancelLabel={t("cancel")}
        destructive={true}
        onConfirm={async () => {
          if (presetToDelete) {
            const toDeleteId = presetToDelete.id;
            setPresetToDelete(null);
            await deleteCustomPreset(toDeleteId);
            if (setup.selectedPresetId === toDeleteId) {
              applyPreset("custom");
            }
          }
        }}
        onCancel={() => setPresetToDelete(null)}
      />
      <CustomPresetModal
        visible={customModalVisible}
        preset={editingPreset}
        existingPresets={customPresets}
        onSave={async (presetData) => {
          const saved = await saveCustomPreset(presetData);
          if (saved?.id) {
            applyPreset(saved.id);
          }
        }}
        onClose={() => {
          setCustomModalVisible(false);
          setEditingPreset(null);
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: { flex: 1, width: "100%" },
  scroll: { paddingBottom: spacing.xxl + 24, paddingTop: spacing.xs },
  topBar: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
  homeButton: { minWidth: 92 },
  topSealBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#141A2C",
    borderWidth: 1,
    borderColor: "#967341",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  topSealText: {
    color: "#FDE68A",
    fontWeight: "900",
    letterSpacing: 1,
  },
  headerBlock: { marginBottom: spacing.md },
  kicker: {
    letterSpacing: 2,
    marginBottom: 2,
  },
  header: { marginBottom: spacing.xs },
  stageDivider: {
    alignItems: "center",
    gap: 10,
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  stageDividerTitle: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  stageDividerLine: {
    flex: 1,
    height: 1.5,
  },
  modeContainer: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  modeCard: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: "center",
    gap: spacing.md,
  },
  modeCardCopy: {
    flex: 1,
    minWidth: 0,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: "800",
    letterSpacing: 0.4,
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
    marginBottom: spacing.xs + 2,
  },
  customPresetCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    minHeight: 44,
    alignItems: "center",
    paddingLeft: spacing.sm + 4,
    paddingRight: spacing.xs,
    paddingVertical: 4,
    gap: 8,
  },
  customPresetTouch: {
    justifyContent: "center",
  },
  presetActionButtons: {
    alignItems: "center",
    gap: 4,
  },
  presetMiniBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: "#967341",
    backgroundColor: "#1B1710",
    alignItems: "center",
    justifyContent: "center",
  },
  presetMiniBtnText: {
    color: "#FDE68A",
    fontSize: 12,
    fontWeight: "700",
  },
  presetContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  presetCard: {
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
  },
  presetTitle: {
    fontSize: 14,
  },
  assemblyPanel: {
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
    padding: spacing.md,
  },
  playerStepperRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  playerLabelCol: {
    flex: 1,
  },
  playerPanelLabel: {
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  stepperControls: {
    alignItems: "center",
    gap: spacing.sm,
  },
  playerCountMedallion: {
    minWidth: 64,
    height: 44,
    borderRadius: 10,
    backgroundColor: "#1B2236",
    borderWidth: 1.5,
    borderColor: "#D4AF37",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  playerInput: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    minWidth: 46,
    padding: 0,
  },
  panelDivider: {
    height: 1,
    backgroundColor: "rgba(150, 115, 65, 0.25)",
    marginVertical: spacing.md,
  },
  nameOptionRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  nameOptionCopy: { flex: 1, minWidth: 0 },
  nameOptionTitle: { fontWeight: "800" },
  nameOptionHint: { marginTop: 2 },
  switchTrack: {
    width: 50,
    height: 28,
    borderRadius: 14,
    padding: 3,
    borderWidth: 1.5,
    justifyContent: "center",
  },
  switchThumb: { width: 20, height: 20, borderRadius: 10 },
  namesBlock: {
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: "rgba(150, 115, 65, 0.2)",
    gap: spacing.sm,
  },
  nameInputRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  seatIndexBadge: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: "#231C11",
    borderWidth: 1,
    borderColor: "#967341",
    alignItems: "center",
    justifyContent: "center",
  },
  seatIndexText: {
    color: "#FDE68A",
    fontSize: 12,
    fontWeight: "900",
  },
  nameInput: {
    flex: 1,
    minHeight: 46,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
  },
  categoryBlock: { marginBottom: spacing.lg },
  cardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "flex-start",
  },
  potionCard: {
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  potionHeaderRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  potionTitle: { ...typography.card, fontWeight: "900" },
  potionRow: { alignItems: "center", gap: spacing.sm },
  potionLabel: { flex: 1, ...typography.body, fontWeight: "700" },
  potionCount: {
    minWidth: 32,
    textAlign: "center",
    ...typography.card,
    fontWeight: "900",
  },
  categoryTitle: {
    ...typography.caption,
    letterSpacing: 1.2,
    marginBottom: 4,
    fontWeight: "800",
  },
  summaryCard: {
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  censusHeaderRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  summaryTitle: {
    letterSpacing: 1.5,
    fontWeight: "900",
  },
  summaryLine: { justifyContent: "space-between" },
  validationCard: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  validationHeaderRow: {
    alignItems: "center",
    gap: 10,
    marginBottom: 6,
  },
  validationTitle: {
    fontWeight: "900",
    letterSpacing: 1,
    flexShrink: 1,
  },
  errorText: {
    lineHeight: 20,
    fontWeight: "600",
  },
  footer: {
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    gap: spacing.xs + 2,
  },
  footerStatusStrip: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 2,
  },
  footerStatusItem: {
    fontSize: 12,
    fontWeight: "700",
  },
  footerDot: {
    width: 4,
    height: 4,
    backgroundColor: "#967341",
    transform: [{ rotate: "45deg" }],
  },
});
