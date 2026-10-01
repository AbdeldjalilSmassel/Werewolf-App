import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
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
  getRolesByCategory,
} from "../data/roles";
import { MAX_PLAYERS, MIN_PLAYERS, validateSetup } from "../game/validation";
import { getAllPresets, getPresetById } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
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
    setPlayerCount,
    setRoleQuantity,
    setWitchPotionQuantity,
    setCollectPlayerNames,
    setPlayerNameAt,
    resetSetup,
  } = useGame();
  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);

  const allPresets = useMemo(() => getAllPresets(), []);
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId),
    [setup.selectedPresetId],
  );

  const validation = useMemo(() => validateSetup(setup), [setup]);

  const handlePlayerCountChange = (text) => {
    const digits = text.replace(/[^0-9]/g, "");
    const value = parseInt(digits, 10);
    setPlayerCount(Number.isNaN(value) ? 0 : value);
  };

  const adjustPlayerCount = (delta) => {
    const next = Math.min(
      MAX_PLAYERS,
      Math.max(MIN_PLAYERS, setup.playerCount + delta),
    );
    setPlayerCount(next);
  };

  const handleContinue = () => {
    if (validation.valid) navigation.navigate("DistributionConfirmation");
  };

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        <View
          style={[
            styles.topBar,
            { alignItems: isRTL ? "flex-end" : "flex-start" },
          ]}
        >
          <PrimaryButton
            label={t("home")}
            onPress={() => setLeaveVisible(true)}
            variant="outline"
            style={styles.homeButton}
          />
        </View>
        <Text
          style={[
            styles.header,
            type.screen,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("gameSetup")}
        </Text>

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
          {t("gameMode")}
        </Text>
        <View style={styles.modeContainer}>
          <Pressable
            onPress={() => setGameMode(GAME_MODES.PASS_AND_PLAY)}
            style={[
              styles.modeCard,
              {
                backgroundColor:
                  setup.gameMode === GAME_MODES.PASS_AND_PLAY
                    ? colors.primary + "18"
                    : colors.surface,
                borderColor:
                  setup.gameMode === GAME_MODES.PASS_AND_PLAY
                    ? colors.primary
                    : colors.border,
              },
            ]}
          >
            <View style={[styles.modeHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={{ fontSize: 20 }}>📱</Text>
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
                {t("modePassAndPlay")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                { color: colors.textSecondary, marginTop: 4, textAlign: isRTL ? "right" : "left" },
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
                    ? colors.primary + "18"
                    : colors.surface,
                borderColor:
                  setup.gameMode === GAME_MODES.NARRATOR
                    ? colors.primary
                    : colors.border,
              },
            ]}
          >
            <View style={[styles.modeHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={{ fontSize: 20 }}>🎭</Text>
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
                {t("modeNarrator")}
              </Text>
            </View>
            <Text
              style={[
                type.caption,
                { color: colors.textSecondary, marginTop: 4, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {t("modeNarratorDesc")}
            </Text>
          </Pressable>
        </View>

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
          {t("gamePresets")}
        </Text>
        <View style={[styles.presetContainer, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <Pressable
            onPress={() => applyPreset("custom")}
            style={[
              styles.presetCard,
              {
                backgroundColor:
                  setup.selectedPresetId === "custom" || !setup.selectedPresetId
                    ? colors.primary + "18"
                    : colors.surface,
                borderColor:
                  setup.selectedPresetId === "custom" || !setup.selectedPresetId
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
                    setup.selectedPresetId === "custom" || !setup.selectedPresetId
                      ? colors.primary
                      : colors.textPrimary,
                  fontWeight: "700",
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
                      ? colors.primary + "18"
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
                      color: isSelected ? colors.primary : colors.textPrimary,
                      fontWeight: "700",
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
          <View
            style={[
              styles.presetInfoBanner,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Text
              style={[
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              📋 {localize(activePreset.descriptions)}
            </Text>
          </View>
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
                  alignSelf: setup.collectPlayerNames ? "flex-end" : "flex-start",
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

        {CATEGORY_ORDER.map((category) => {
          const rolesInCategory = getRolesByCategory(category).filter((role) =>
            CONFIGURABLE_ROLES.includes(role),
          );
          if (rolesInCategory.length === 0) return null;
          return (
            <View key={category} style={styles.categoryBlock}>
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
                {t(`category_${category}`).toUpperCase()}
              </Text>
              {rolesInCategory.map((role) => (
                <RoleQuantityRow
                  key={role.id}
                  role={role}
                  quantity={setup.roleQuantities[role.id] || 0}
                  onIncrement={() =>
                    setRoleQuantity(
                      role.id,
                      (setup.roleQuantities[role.id] || 0) + 1,
                    )
                  }
                  onDecrement={() =>
                    setRoleQuantity(
                      role.id,
                      Math.max(0, (setup.roleQuantities[role.id] || 0) - 1),
                    )
                  }
                  incrementDisabled={validation.assigned >= setup.playerCount}
                  onInfoPress={setInfoRole}
                />
              ))}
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
                <Text style={[styles.potionCount, { color: colors.primary }]}>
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

        <View
          style={[
            styles.summary,
            { backgroundColor: colors.surfaceVariant, borderColor: colors.border },
          ]}
        >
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
        </View>

        {validation.errors.map((err) => (
          <Text
            key={err.code}
            style={[
              styles.error,
              { color: colors.danger, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t(errorKeyFor(err.code), err.params)}
          </Text>
        ))}

        {validation.valid && (
          <Text
            style={[
              styles.ready,
              { color: colors.success, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("configReady")}
          </Text>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <PrimaryButton
          label={t("continue")}
          onPress={handleContinue}
          disabled={!validation.valid}
        />
      </View>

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
  scroll: { paddingBottom: spacing.lg, paddingTop: spacing.sm },
  topBar: { alignItems: "flex-start", marginBottom: spacing.sm },
  homeButton: { minWidth: 100 },
  header: { ...typography.screen, marginBottom: spacing.xl },
  label: {
    ...typography.caption,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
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
  summary: {
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.lg,
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  summaryLine: { justifyContent: "space-between" },
  error: { ...typography.helper, marginTop: spacing.sm, fontWeight: "600" },
  ready: { ...typography.helper, marginTop: spacing.sm, fontWeight: "700" },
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
