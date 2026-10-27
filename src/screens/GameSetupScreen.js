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
  elevation,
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
import { getAllPresets, getPresetById } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ParchmentBanner from "../components/ParchmentBanner";
import IconButton from "../components/IconButton";
import RoleQuantityRow from "../components/RoleQuantityRow";
import RoleInfoModal from "../components/RoleInfoModal";
import ConfirmDialog from "../components/ConfirmDialog";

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

function SummaryLine({ label, value, colors, isRTL }) {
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
          color: colors.textPrimary,
          ...type.helper,
          fontWeight: "700",
          flexShrink: 0,
          textAlign: isRTL ? "left" : "right",
        }}
      >
        {value}
      </Text>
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
  } = useGame();
  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const navLockRef = useRef(false);
  const { width: screenWidth } = useWindowDimensions();
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - 12) / 2);

  const isManualMode = setup.assignmentMode === ASSIGNMENT_MODES.MANUAL;

  const allPresets = useMemo(() => getAllPresets(), []);
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId),
    [setup.selectedPresetId],
  );

  const validation = useMemo(() => {
    if (!isManualMode) {
      return validateSetup(setup);
    }
    const errors = [];
    const count = Number(setup.playerCount) || 0;
    if (count < MIN_PLAYERS) {
      errors.push({ code: "MIN_PLAYERS", params: { min: MIN_PLAYERS } });
    }
    if (count > MAX_PLAYERS) {
      errors.push({ code: "MAX_PLAYERS", params: { max: MAX_PLAYERS } });
    }
    const trimmed = Array.from({ length: count }, (_, i) =>
      ((setup.playerNames || [])[i] || "").trim(),
    );
    if (trimmed.some((n) => n.length === 0)) {
      errors.push({ code: "PLAYER_NAMES_REQUIRED" });
    } else {
      const seen = new Set();
      let hasDup = false;
      for (const n of trimmed) {
        const key = n.toLowerCase();
        if (seen.has(key)) {
          hasDup = true;
          break;
        }
        seen.add(key);
      }
      if (hasDup) {
        errors.push({ code: "PLAYER_NAMES_DUPLICATE" });
      }
    }
    return {
      valid: errors.length === 0,
      errors,
      assigned: 0,
      remainingVillagers: 0,
    };
  }, [setup, isManualMode]);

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
    if (isManualMode) {
      navigation.navigate("ManualRoleAssignment");
    } else {
      navigation.navigate("DistributionConfirmation");
    }
    setTimeout(() => {
      navLockRef.current = false;
    }, 350);
  }, [validation.valid, isManualMode, navigation]);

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
        <View
          style={[
            styles.topBar,
            { alignItems: isRTL ? "flex-end" : "flex-start" },
          ]}
        >
          <GameButton
            label={`← ${t("home")}`}
            onPress={() => setLeaveVisible(true)}
            variant="iron"
            size="compact"
            style={styles.homeButton}
          />
        </View>

        <View style={styles.headerBlock}>
          <Text
            style={[
              styles.kicker,
              type.gothicKicker,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            ◈ PREPARE THE VILLAGE ASSEMBLY ◈
          </Text>
          <Text
            style={[
              styles.header,
              type.gothicTitle,
              { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("gameSetup").toUpperCase()}
          </Text>
        </View>

        <Text
          style={[
            styles.label,
            type.caption,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          ◈ {t("gameMode").toUpperCase()}
        </Text>
        <View style={styles.modeContainer}>
          <Pressable
            onPress={() => setGameMode(GAME_MODES.PASS_AND_PLAY)}
            style={[
              styles.modeCard,
              {
                backgroundColor:
                  setup.gameMode === GAME_MODES.PASS_AND_PLAY
                    ? colors.selectedSurface || colors.surfaceElevated
                    : colors.surface,
                borderColor:
                  setup.gameMode === GAME_MODES.PASS_AND_PLAY
                    ? colors.primary
                    : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.modeHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color:
                      setup.gameMode === GAME_MODES.PASS_AND_PLAY
                        ? colors.primary
                        : colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {setup.gameMode === GAME_MODES.PASS_AND_PLAY ? "◈ " : ""}
                {t("modePassAndPlay")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                {
                  color: colors.textSecondary,
                  marginTop: 4,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("modePassAndPlayDesc")}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setGameMode(GAME_MODES.NARRATOR)}
            style={[
              styles.modeCard,
              {
                backgroundColor:
                  setup.gameMode === GAME_MODES.NARRATOR
                    ? colors.selectedSurface || colors.surfaceElevated
                    : colors.surface,
                borderColor:
                  setup.gameMode === GAME_MODES.NARRATOR
                    ? colors.primary
                    : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.modeHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color:
                      setup.gameMode === GAME_MODES.NARRATOR
                        ? colors.primary
                        : colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {setup.gameMode === GAME_MODES.NARRATOR ? "◈ " : ""}
                {t("modeNarrator")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                {
                  color: colors.textSecondary,
                  marginTop: 4,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("modeNarratorDesc")}
            </Text>
          </Pressable>
        </View>

        {/* Role Assignment Mode Selector */}
        <Text
          style={[
            styles.label,
            type.caption,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          ◈ {t("roleAssignment").toUpperCase()}
        </Text>
        <View style={styles.modeContainer}>
          <Pressable
            onPress={() => setAssignmentMode(ASSIGNMENT_MODES.RANDOM)}
            style={[
              styles.modeCard,
              {
                backgroundColor: !isManualMode
                  ? colors.selectedSurface || colors.surfaceElevated
                  : colors.surface,
                borderColor: !isManualMode ? colors.primary : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.modeHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color: !isManualMode ? colors.primary : colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {!isManualMode ? "◈ " : ""}
                {t("randomAssignment")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                {
                  color: colors.textSecondary,
                  marginTop: 4,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("randomAssignmentDesc")}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setAssignmentMode(ASSIGNMENT_MODES.MANUAL)}
            style={[
              styles.modeCard,
              {
                backgroundColor: isManualMode
                  ? colors.selectedSurface || colors.surfaceElevated
                  : colors.surface,
                borderColor: isManualMode ? colors.primary : colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.modeHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color: isManualMode ? colors.primary : colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {isManualMode ? "◈ " : ""}
                {t("manualAssignment")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                {
                  color: colors.textSecondary,
                  marginTop: 4,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("manualAssignmentDesc")}
            </Text>
          </Pressable>
        </View>

        {!isManualMode && (
          <>
            {/* Game Presets Selector */}
            <Text
              style={[
                styles.label,
                type.caption,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ {t("gamePresets").toUpperCase()}
            </Text>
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
                        ? colors.selectedSurface || colors.surfaceElevated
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
                          ? colors.primary
                          : colors.textPrimary,
                      fontWeight: "800",
                    },
                  ]}
                >
                  {t("customPreset")}
                </Text>
              </Pressable>

              {allPresets.map((preset) => {
                const isSelected = setup.selectedPresetId === preset.id;
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => applyPreset(preset.id)}
                    style={[
                      styles.presetCard,
                      {
                        backgroundColor: isSelected
                          ? colors.selectedSurface || colors.surfaceElevated
                          : colors.surface,
                        borderColor: isSelected ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.presetTitle,
                        type.body,
                        {
                          color: isSelected
                            ? colors.primary
                            : colors.textPrimary,
                          fontWeight: "800",
                        },
                      ]}
                    >
                      {preset.playerCount} {t("players")}
                    </Text>
                  </Pressable>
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
          </>
        )}

        <Text
          style={[
            styles.label,
            type.caption,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {t("numberOfPlayers")}
        </Text>
        <View
          style={[
            styles.playerRow,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <IconButton
            label="–"
            onPress={() => adjustPlayerCount(-1)}
            disabled={setup.playerCount <= MIN_PLAYERS}
          />
          <TextInput
            style={[
              styles.playerInput,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
            value={String(setup.playerCount)}
            onChangeText={handlePlayerCountChange}
            keyboardType="number-pad"
            maxLength={3}
          />
          <IconButton
            label="+"
            onPress={() => adjustPlayerCount(1)}
            disabled={setup.playerCount >= MAX_PLAYERS}
          />
        </View>

        {!isManualMode && (
          <View
            style={[
              styles.nameOption,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <View style={styles.nameOptionCopy}>
              <Text
                style={[
                  styles.nameOptionTitle,
                  type.card,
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
                    ? colors.primary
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
                      ? colors.onPrimary
                      : colors.textSecondary,
                    alignSelf: setup.collectPlayerNames
                      ? "flex-end"
                      : "flex-start",
                  },
                ]}
              />
            </Pressable>
          </View>
        )}

        {(setup.collectPlayerNames || isManualMode) && (
          <View style={styles.namesBlock}>
            <Text
              style={[
                styles.categoryTitle,
                type.caption,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("playerNames").toUpperCase()}
            </Text>
            {Array.from({ length: setup.playerCount }, (_, index) => (
              <TextInput
                key={index}
                value={setup.playerNames[index] || ""}
                onChangeText={(value) => setPlayerNameAt(index, value)}
                placeholder={t("playerNameNumber", { number: index + 1 })}
                placeholderTextColor={colors.textSecondary}
                autoCorrect={false}
                style={[
                  styles.nameInput,
                  type.body,
                  {
                    color: colors.textPrimary,
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              />
            ))}
          </View>
        )}

        {!isManualMode && (
          <>
            {CATEGORY_ORDER.map((category) => {
              const rolesInCategory = getRolesByCategory(category).filter(
                (role) => CONFIGURABLE_ROLES.includes(role),
              );
              if (rolesInCategory.length === 0) return null;
              const isWolfCat = category === "werewolf";
              return (
                <View key={category} style={styles.categoryBlock}>
                  <Text
                    style={[
                      styles.categoryTitle,
                      type.caption,
                      {
                        color: isWolfCat ? colors.danger : colors.primary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    ◈ {t(`category_${category}`).toUpperCase()} ◈
                  </Text>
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

            {(setup.roleQuantities.witch || 0) > 0 && (
              <View
                style={[
                  styles.potionCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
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
                {[
                  ["witchHealingPotions", t("healingPotions")],
                  ["witchPoisonPotions", t("poisonPotions")],
                ].map(([key, label]) => (
                  <View
                    key={key}
                    style={[
                      styles.potionRow,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <Text
                      style={[styles.potionLabel, { color: colors.textPrimary }]}
                    >
                      {label}
                    </Text>
                    <IconButton
                      label="–"
                      onPress={() => setWitchPotionQuantity(key, setup[key] - 1)}
                      disabled={!setup[key]}
                    />
                    <Text
                      style={[styles.potionCount, { color: colors.primary }]}
                    >
                      {setup[key]}
                    </Text>
                    <IconButton
                      label="+"
                      onPress={() => setWitchPotionQuantity(key, setup[key] + 1)}
                    />
                  </View>
                ))}
              </View>
            )}

            <GothicCard
              variant="iron"
              hasCorners={true}
              style={styles.summaryCard}
            >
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
                ◈ {t("villageCensus") || "VILLAGE CENSUS"} ◈
              </Text>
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
              />
              <SummaryLine
                label={t("remainingVillagers")}
                value={String(validation.remainingVillagers)}
                colors={colors}
                isRTL={isRTL}
              />
            </GothicCard>
          </>
        )}

        {validation.errors.length > 0 && (
          <GothicCard variant="crimson" style={styles.validationCard}>
            <Text
              style={[
                styles.validationTitle,
                type.section,
                { color: colors.danger, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ⚠ {t("covenantErrors") || "COVENANT IMPERFECTIONS"}
            </Text>
            {validation.errors.map((err) => (
              <Text
                key={err.code}
                style={[
                  styles.errorText,
                  type.helper,
                  {
                    color: "#FF858D",
                    textAlign: isRTL ? "right" : "left",
                    marginTop: 4,
                  },
                ]}
              >
                ◈ {t(errorKeyFor(err.code), err.params)}
              </Text>
            ))}
          </GothicCard>
        )}

        {validation.valid && (
          <ParchmentBanner
            title={isManualMode ? t("assignRolesManually") : t("configReady")}
            subtitle={
              isManualMode
                ? t("manualRoleAssignmentSubtitle")
                : "The village census is verified. The fateful night may begin."
            }
          />
        )}
      </ScrollView>

      <View style={styles.footer}>
        <GameButton
          label={
            isManualMode
              ? validation.valid
                ? `⚔️  ${t("assignRolesManually").toUpperCase()}`
                : t("assignRolesManually").toUpperCase()
              : validation.valid
              ? `⚔️  ${t("continue").toUpperCase()}`
              : t("continue").toUpperCase()
          }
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  keyboardAvoid: { flex: 1, width: "100%" },
  scroll: { paddingBottom: spacing.xxl + 48, paddingTop: spacing.sm },
  topBar: { alignItems: "flex-start", marginBottom: spacing.md },
  homeButton: { minWidth: 90 },
  headerBlock: { marginBottom: spacing.lg },
  kicker: {
    letterSpacing: 2,
    marginBottom: spacing.xs,
  },
  header: { marginBottom: spacing.xs },
  label: {
    ...typography.caption,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 1.2,
    fontWeight: "800",
  },
  playerRow: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    paddingVertical: spacing.md,
    marginBottom: spacing.xl,
    ...elevation.low,
  },
  playerInput: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "900",
    minWidth: 60,
    flexShrink: 0,
  },
  nameOption: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.md,
    marginBottom: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    ...elevation.low,
  },
  nameOptionCopy: { flex: 1, minWidth: 0 },
  nameOptionTitle: { fontWeight: "800" },
  nameOptionHint: { marginTop: 2 },
  switchTrack: {
    width: 48,
    height: 28,
    borderRadius: 14,
    padding: 3,
    borderWidth: 1,
    justifyContent: "center",
  },
  switchThumb: { width: 20, height: 20, borderRadius: 10 },
  namesBlock: { marginBottom: spacing.xl, gap: spacing.sm },
  nameInput: {
    minHeight: 50,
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
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.md,
  },
  potionTitle: { ...typography.card },
  potionRow: { alignItems: "center", gap: spacing.sm },
  potionLabel: { flex: 1, ...typography.body, fontWeight: "600" },
  potionCount: {
    minWidth: 28,
    textAlign: "center",
    ...typography.card,
  },
  categoryTitle: {
    ...typography.caption,
    letterSpacing: 1,
    marginBottom: 8,
  },
  summaryCard: {
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    gap: spacing.sm,
  },
  summaryTitle: {
    letterSpacing: 1.5,
    marginBottom: 4,
    fontWeight: "800",
  },
  summaryLine: { justifyContent: "space-between" },
  validationCard: {
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  validationTitle: {
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 4,
  },
  errorText: {
    lineHeight: 20,
    fontWeight: "600",
  },
  footer: { paddingVertical: spacing.lg },
  modeContainer: {
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  modeCard: {
    borderWidth: 1.5,
    borderRadius: radii.md,
    padding: spacing.md,
    ...elevation.low,
  },
  modeHeaderRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  modeTitle: {
    fontSize: 16,
    fontWeight: "800",
  },
  presetContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  presetCard: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1.5,
    minHeight: 44,
    justifyContent: "center",
    alignItems: "center",
    ...elevation.low,
  },
  presetTitle: {
    fontSize: 14,
  },
  presetInfoBanner: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginBottom: spacing.lg,
  },
});
