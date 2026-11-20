import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  Modal,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import {
  CATEGORY_ORDER,
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  MAYOR_ROLE,
  getRoleById,
  getRolesByCategory,
} from "../data/roles";
import { countAssignedRoles } from "../game/distribution";
import { ASSIGNMENT_MODES } from "../game/validation";
import { checkInitialComposition } from "../game/engine/WinCondition";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";
import ConfirmDialog from "../components/ConfirmDialog";
import SetupStepIndicator from "../components/SetupStepIndicator";

const COLUMN_GAP = 12;

function errorKeyFor(code) {
  switch (code) {
    case "PLAYER_NAMES_REQUIRED":
      return "errorPlayerNamesRequired";
    case "PLAYER_NAMES_DUPLICATE":
      return "errorPlayerNamesDuplicate";
    case "UNASSIGNED_PLAYERS":
      return "errorUnassignedPlayers";
    case "NO_WEREWOLF":
      return "errorNoWerewolf";
    case "WOLVES_ALREADY_WIN":
      return "errorWolvesAlreadyWin";
    default:
      return code;
  }
}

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

export default function GameSetupPlayersScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    setAssignmentMode,
    setCollectPlayerNames,
    setPlayerNameAt,
    setManualRoleAt,
    clearManualRoles,
    fillRemainingManualRolesWithVillager,
  } = useGame();

  const [selectedPlayerIndex, setSelectedPlayerIndex] = useState(null);
  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [fillFeedback, setFillFeedback] = useState(null);
  const navLockRef = useRef(false);

  const { width: screenWidth } = useWindowDimensions();
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const modalCardWidth = Math.floor((availableWidth - spacing.md * 2 - COLUMN_GAP) / 2);

  const isManualMode = setup.assignmentMode === ASSIGNMENT_MODES.MANUAL;

  // The configured pool of roles established on Screen 1
  const configuredPool = useMemo(() => {
    const pool = { ...(setup.roleQuantities || {}) };
    const assignedRolesCount = countAssignedRoles(pool);
    const remainingVillagers = Math.max(0, setup.playerCount - assignedRolesCount);
    const fallbackId = FALLBACK_ROLE?.id || "villager";
    if (remainingVillagers > 0) {
      pool[fallbackId] = (pool[fallbackId] || 0) + remainingVillagers;
    }
    return pool;
  }, [setup.roleQuantities, setup.playerCount]);

  // Unique list of role definitions that exist in this configured pool
  const poolRoleDefinitions = useMemo(() => {
    const list = [];
    for (const [roleId, count] of Object.entries(configuredPool)) {
      if (count > 0) {
        const r = getRoleById(roleId);
        if (r && !list.some((item) => item.id === r.id)) {
          list.push(r);
        }
      }
    }
    return list;
  }, [configuredPool]);

  // Manual role assignments array normalized to setup.playerCount
  const manualRoleIds = useMemo(
    () =>
      Array.from(
        { length: setup.playerCount },
        (_, idx) => setup.manualRoleIds?.[idx] || null,
      ),
    [setup.playerCount, setup.manualRoleIds],
  );

  // Tally how many copies of each role are currently assigned
  const assignedRoleCounts = useMemo(() => {
    const counts = {};
    manualRoleIds.forEach((roleId) => {
      if (roleId) {
        counts[roleId] = (counts[roleId] || 0) + 1;
      }
    });
    return counts;
  }, [manualRoleIds]);

  const availableVillagersToFill = useMemo(() => {
    const fallbackId = FALLBACK_ROLE?.id || "villager";
    const totalInPool = configuredPool[fallbackId] || 0;
    const alreadyAssigned = assignedRoleCounts[fallbackId] || 0;
    return Math.max(0, totalInPool - alreadyAssigned);
  }, [configuredPool, assignedRoleCounts]);

  // Step 2 Validation (Player Names & Manual Assignments)
  const validation = useMemo(() => {
    const errors = [];
    const fieldErrors = {};

    // 1. Names validation (if collectPlayerNames)
    if (setup.collectPlayerNames) {
      const trimmedNames = [];
      let hasEmpty = false;
      for (let i = 0; i < setup.playerCount; i++) {
        const raw = setup.playerNames?.[i] || "";
        const trimmed = raw.trim();
        if (!trimmed) {
          fieldErrors[i] = "nameRequired";
          hasEmpty = true;
        }
        trimmedNames.push(trimmed.toLowerCase());
      }
      if (hasEmpty) {
        errors.push({ code: "PLAYER_NAMES_REQUIRED" });
      }

      const seen = new Map();
      let hasDup = false;
      for (let i = 0; i < setup.playerCount; i++) {
        const lower = trimmedNames[i];
        if (lower) {
          if (seen.has(lower)) {
            fieldErrors[i] = "nameAlreadyUsed";
            fieldErrors[seen.get(lower)] = "nameAlreadyUsed";
            hasDup = true;
          } else {
            seen.set(lower, i);
          }
        }
      }
      if (hasDup) {
        errors.push({ code: "PLAYER_NAMES_DUPLICATE" });
      }
    }

    // 2. Manual role assignment validation
    let werewolfCount = 0;
    let villagerCount = 0;
    let assignedCount = 0;
    let unassignedCount = 0;

    if (isManualMode) {
      manualRoleIds.forEach((roleId) => {
        if (!roleId) {
          unassignedCount++;
        } else {
          assignedCount++;
          const role = getRoleById(roleId);
          if (role?.category === "werewolf" || role?.category === "werewolves") {
            werewolfCount++;
          } else {
            villagerCount++;
          }
        }
      });

      if (unassignedCount > 0) {
        errors.push({
          code: "UNASSIGNED_PLAYERS",
          params: { count: unassignedCount },
        });
      }

      if (assignedCount === setup.playerCount) {
        const comp = checkInitialComposition({
          werewolfCount,
          villagerCount,
          wolfWinCondition: setup.settings?.wolfWinCondition ?? setup.settings?.werewolfWinCondition,
        });
        if (!comp.valid) {
          if (comp.code === "NO_WEREWOLF") {
            errors.push({ code: "NO_WEREWOLF" });
          } else {
            errors.push({
              code: comp.code,
              params: {
                werewolfCount,
                villagerCount,
                reason: comp.reason,
              },
            });
          }
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
      fieldErrors,
      assignedCount,
      unassignedCount,
      werewolfCount,
      villagerCount,
    };
  }, [
    setup.collectPlayerNames,
    setup.playerNames,
    setup.playerCount,
    isManualMode,
    manualRoleIds,
    setup.settings,
  ]);

  const handleNext = useCallback(() => {
    if (!validation.valid || navLockRef.current) return;
    navLockRef.current = true;
    Keyboard.dismiss();
    navigation.navigate("GameSetupSettings");
    setTimeout(() => {
      navLockRef.current = false;
    }, 350);
  }, [validation.valid, navigation]);

  const handleFillRemainingVillagers = useCallback(() => {
    const result = fillRemainingManualRolesWithVillager();
    if (result) {
      setFillFeedback(result);
    }
  }, [fillRemainingManualRolesWithVillager]);

  const handleClearManualRoles = useCallback(() => {
    setFillFeedback(null);
    clearManualRoles();
  }, [clearManualRoles]);

  const handleSelectRoleForPlayer = useCallback(
    (roleId) => {
      setFillFeedback(null);
      if (selectedPlayerIndex === null) return;
      setManualRoleAt(selectedPlayerIndex, roleId);

      // Automatically advance to the next unassigned seat if available
      const nextUnassigned = manualRoleIds.findIndex(
        (existingRole, idx) => idx !== selectedPlayerIndex && !existingRole,
      );
      if (nextUnassigned !== -1) {
        setSelectedPlayerIndex(nextUnassigned);
      } else {
        setSelectedPlayerIndex(null);
      }
    },
    [selectedPlayerIndex, manualRoleIds, setManualRoleAt],
  );

  const activePlayerLabel = useMemo(() => {
    if (selectedPlayerIndex === null) return "";
    if (setup.collectPlayerNames && setup.playerNames[selectedPlayerIndex]) {
      return setup.playerNames[selectedPlayerIndex].trim();
    }
    return t("playerSeatNumber", { number: selectedPlayerIndex + 1 });
  }, [selectedPlayerIndex, setup.collectPlayerNames, setup.playerNames, t]);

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
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { flexGrow: 1 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          nestedScrollEnabled={true}
        >
          {/* Top Bar with Back and Home */}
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
              label={`← ${t("back")}`}
              onPress={() => navigation.goBack()}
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
          <SetupStepIndicator currentStep={2} totalSteps={3} />

          {/* Screen Title Header */}
          <View style={styles.headerBlock}>
            <Text
              style={[
                styles.kicker,
                type.gothicKicker,
                { color: colors.primary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {t("step2Title").toUpperCase()}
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
              {t("step2Title").toUpperCase()}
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
              {t("step2Subtitle")}
            </Text>
          </View>

          {/* 1. Role Assignment Mode */}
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

          {/* 2. Player Names Collection Mode */}
          <StageDivider
            icon="scroll"
            title={t("playerNamesMode")}
            accent="gold"
            isRTL={isRTL}
          />
          <View style={styles.modeContainer}>
            {renderSelectCard({
              active: setup.collectPlayerNames,
              onPress: () => setCollectPlayerNames(true),
              icon: "scroll",
              title: t("namesEnteredBefore"),
              description: t("namesEnteredBeforeDesc"),
            })}
            {renderSelectCard({
              active: !setup.collectPlayerNames,
              onPress: () => setCollectPlayerNames(false),
              icon: "moon",
              title: t("namesEnteredPassing"),
              description: t("namesEnteredPassingDesc"),
            })}
          </View>

          {/* 3. Player Names Input List (Shown if collectPlayerNames is true) */}
          {setup.collectPlayerNames && (
            <GothicCard variant="iron" style={styles.namesCard}>
              <Text
                style={[
                  styles.categoryTitle,
                  type.caption,
                  {
                    color: colors.primary,
                    textAlign: isRTL ? "right" : "left",
                    marginBottom: spacing.sm,
                  },
                ]}
              >
                ◈ {t("playerNames").toUpperCase()} ◈
              </Text>
              {Array.from({ length: setup.playerCount }, (_, index) => {
                const errorKey = validation.fieldErrors[index];
                return (
                  <View key={`name-input-${index}`} style={styles.nameRowContainer}>
                    <View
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
                        multiline={false}
                        numberOfLines={1}
                        textAlignVertical="center"
                        style={[
                          styles.nameInput,
                          type.body,
                          {
                            color: colors.textPrimary,
                            backgroundColor: colors.surfaceElevated,
                            borderColor: errorKey ? colors.danger : colors.border,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      />
                    </View>
                    {errorKey && (
                      <Text
                        style={[
                          styles.fieldErrorText,
                          type.helper,
                          {
                            color: "#FF858D",
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        • {t(errorKey)}
                      </Text>
                    )}
                  </View>
                );
              })}
            </GothicCard>
          )}

          {/* 4. Manual Role Assignment (Shown if isManualMode is true) */}
          {isManualMode && (
            <View style={styles.manualBlock}>
              <StageDivider
                icon="crown"
                title={t("manualAssignmentTitle")}
                accent="gold"
                isRTL={isRTL}
              />
              <ParchmentBanner
                title={`👑 ${t("manualAssignmentTitle")}`}
                subtitle={
                  setup.collectPlayerNames
                    ? t("manualAssignmentSubtitle")
                    : t("manualAssignmentSubtitle") +
                      " (" +
                      t("playerSeatNumber", { number: 1 }) +
                      " – " +
                      t("playerSeatNumber", { number: setup.playerCount }) +
                      ")"
                }
              />

              {/* Helper Quick Actions */}
              <View
                style={[
                  styles.helperActionsRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <GameButton
                  label={t("fillRemainingVillagers")}
                  onPress={handleFillRemainingVillagers}
                  disabled={
                    validation.unassignedCount === 0 ||
                    availableVillagersToFill === 0
                  }
                  variant="iron"
                  size="compact"
                  style={styles.helperBtn}
                />
                <GameButton
                  label={t("clearAllAssignments")}
                  onPress={handleClearManualRoles}
                  disabled={validation.assignedCount === 0}
                  variant="iron"
                  size="compact"
                  style={styles.helperBtn}
                />
              </View>

              {availableVillagersToFill === 0 && validation.unassignedCount > 0 && (
                <Text
                  style={[
                    styles.helperNote,
                    type.helper,
                    {
                      color: colors.textSecondary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  {t("noVillagersInPoolNote")}
                </Text>
              )}

              {fillFeedback && (
                <ParchmentBanner
                  title={
                    fillFeedback.remainingUnassigned > 0
                      ? t("filledVillagersPartialTitle", {
                          filled: fillFeedback.filledCount,
                        })
                      : t("filledVillagersAllTitle", {
                          filled: fillFeedback.filledCount,
                        })
                  }
                  subtitle={
                    fillFeedback.remainingUnassigned > 0
                      ? t("filledVillagersPartialDesc", {
                          remaining: fillFeedback.remainingUnassigned,
                        })
                      : t("filledVillagersAllDesc")
                  }
                  accent={
                    fillFeedback.remainingUnassigned > 0 ? "crimson" : "gold"
                  }
                />
              )}

              {/* Player/Seat Assignment List */}
              <View style={styles.playerList}>
                {Array.from({ length: setup.playerCount }, (_, index) => {
                  const label =
                    setup.collectPlayerNames && setup.playerNames[index]
                      ? setup.playerNames[index].trim()
                      : t("playerSeatNumber", { number: index + 1 });
                  const roleId = manualRoleIds[index];
                  const role = roleId ? getRoleById(roleId) : null;
                  const isWerewolf =
                    role?.category === "werewolf" ||
                    role?.category === "werewolves";

                  return (
                    <Pressable
                      key={`manual-player-${index}`}
                      onPress={() => setSelectedPlayerIndex(index)}
                      delayPressIn={50}
                      style={({ pressed }) => [
                        styles.playerRow,
                        {
                          flexDirection: isRTL ? "row-reverse" : "row",
                          backgroundColor: role
                            ? isWerewolf
                              ? "#261216"
                              : "#231C11"
                            : colors.surface,
                          borderColor: role
                            ? isWerewolf
                              ? "#E04F4B"
                              : colors.primary
                            : colors.borderStrong,
                          borderStyle: role ? "solid" : "dashed",
                        },
                        pressed && styles.pressed,
                      ]}
                    >
                      <RoleCard
                        role={role}
                        faceDown={!role}
                        size="roster"
                        selected={!!role}
                        showName={!!role}
                        showFaction={false}
                      />

                      <View style={styles.playerInfoColumn}>
                        <View
                          style={[
                            styles.playerHeaderLine,
                            { flexDirection: isRTL ? "row-reverse" : "row" },
                          ]}
                        >
                          <View
                            style={[
                              styles.indexBadge,
                              {
                                backgroundColor: colors.surfaceElevated,
                                borderColor: colors.borderStrong,
                              },
                            ]}
                          >
                            <Text
                              style={[type.caption, { color: colors.primary }]}
                            >
                              #{index + 1}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.playerName,
                              type.card,
                              {
                                color: colors.textPrimary,
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                            numberOfLines={1}
                          >
                            {label}
                          </Text>
                        </View>

                        {role ? (
                          <>
                            <Text
                              style={[
                                styles.assignedRoleTitle,
                                type.card,
                                {
                                  color: isWerewolf
                                    ? "#F08C89"
                                    : colors.primary,
                                  textAlign: isRTL ? "right" : "left",
                                },
                              ]}
                            >
                              ◈ {localize(role.names).toUpperCase()} ◈
                            </Text>
                            <Text
                              style={[
                                styles.roleDesc,
                                type.caption,
                                {
                                  color: colors.textSecondary,
                                  textAlign: isRTL ? "right" : "left",
                                },
                              ]}
                              numberOfLines={2}
                            >
                              {localize(role.descriptions)}
                            </Text>
                          </>
                        ) : (
                          <Text
                            style={[
                              styles.unassignedLabel,
                              type.helper,
                              {
                                color: colors.warning || colors.primary,
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                          >
                            {t("unassignedRole")} — {t("tapToChooseRole")}
                          </Text>
                        )}

                        <View
                          style={[
                            styles.rowActionLine,
                            { flexDirection: isRTL ? "row-reverse" : "row" },
                          ]}
                        >
                          <View
                            style={[
                              styles.choosePill,
                              {
                                backgroundColor: role
                                  ? colors.surface
                                  : colors.primary,
                                borderColor: colors.primary,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                type.caption,
                                {
                                  color: role ? colors.primary : colors.onPrimary,
                                  fontWeight: "900",
                                },
                              ]}
                            >
                              {role ? t("changeRoleCard") : t("tapToChooseRole")}
                            </Text>
                          </View>

                          {role && (
                            <Pressable
                              onPress={() => setInfoRole(role)}
                              hitSlop={8}
                              style={[
                                styles.infoBtn,
                                {
                                  backgroundColor: colors.surface,
                                  borderColor: colors.borderStrong,
                                },
                              ]}
                            >
                              <Text style={styles.infoBtnText}>i</Text>
                            </Pressable>
                          )}
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          )}

          {/* Validation Errors Card */}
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
              subtitle={t("step2Subtitle")}
            />
          )}
        </ScrollView>

        {/* Sticky Footer */}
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
              styles.footerButtonRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GameButton
              label={`← ${t("back")}`}
              onPress={() => navigation.goBack()}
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

      {/* Role Picker Modal for Selected Seat */}
      <Modal
        visible={selectedPlayerIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlayerIndex(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.background,
                borderColor: colors.primary,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: colors.border,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.modalKicker,
                    type.caption,
                    {
                      color: colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                >
                  ◈ {t("manualAssignmentKicker")} ◈
                </Text>
                <Text
                  style={[
                    styles.modalTitle,
                    type.card,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t("chooseRoleForPlayer", { name: activePlayerLabel })}
                </Text>
              </View>
              <GameButton
                label={t("close")}
                onPress={() => setSelectedPlayerIndex(null)}
                variant="iron"
                size="compact"
              />
            </View>

            {/* Quick seat switcher strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.playerTabsScroll,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
              style={[
                styles.playerTabsBar,
                { borderBottomColor: colors.border },
              ]}
            >
              {Array.from({ length: setup.playerCount }, (_, idx) => {
                const label =
                  setup.collectPlayerNames && setup.playerNames[idx]
                    ? setup.playerNames[idx].trim()
                    : t("playerSeatNumber", { number: idx + 1 });
                const assignedRole = manualRoleIds[idx]
                  ? getRoleById(manualRoleIds[idx])
                  : null;
                const isCurrent = idx === selectedPlayerIndex;
                return (
                  <Pressable
                    key={`seat-tab-${idx}`}
                    onPress={() => setSelectedPlayerIndex(idx)}
                    style={[
                      styles.playerTabChip,
                      {
                        backgroundColor: isCurrent
                          ? colors.selectedSurface || colors.surfaceElevated
                          : colors.surface,
                        borderColor: isCurrent
                          ? colors.primary
                          : assignedRole
                          ? colors.borderStrong
                          : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.caption,
                        {
                          color: isCurrent
                            ? colors.primary
                            : assignedRole
                            ? colors.textPrimary
                            : colors.textSecondary,
                          fontWeight: isCurrent ? "900" : "700",
                        },
                      ]}
                    >
                      #{idx + 1} {label}
                      {assignedRole ? ` • ${localize(assignedRole.names)}` : " • ?"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Available Roles from Screen 1 Pool */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalCardList}
            >
              <View
                style={[
                  styles.cardGrid,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                {poolRoleDefinitions.map((role) => {
                  const maxAllowed = configuredPool[role.id] || 0;
                  const currentlyAssigned = assignedRoleCounts[role.id] || 0;
                  const isCurrentSeatRole =
                    selectedPlayerIndex !== null &&
                    manualRoleIds[selectedPlayerIndex] === role.id;
                  const isExhausted =
                    currentlyAssigned >= maxAllowed && !isCurrentSeatRole;

                  const infoPill = (
                    <Pressable
                      onPress={() => setInfoRole(role)}
                      hitSlop={6}
                      style={styles.infoPill}
                    >
                      <Text style={styles.infoPillText}>i</Text>
                    </Pressable>
                  );

                  return (
                    <View
                      key={role.id}
                      style={{
                        width: modalCardWidth,
                        alignItems: "center",
                        opacity: isExhausted ? 0.4 : 1,
                      }}
                    >
                      <RoleCard
                        role={role}
                        width={modalCardWidth}
                        selected={isCurrentSeatRole}
                        disabled={isExhausted}
                        badge={`${currentlyAssigned}/${maxAllowed}`}
                        statusBadge={infoPill}
                        onPress={() => {
                          if (!isExhausted) {
                            handleSelectRoleForPlayer(role.id);
                          }
                        }}
                      />
                      {isExhausted && (
                        <Text
                          style={[
                            type.caption,
                            {
                              color: colors.textSecondary,
                              marginTop: 2,
                              fontSize: 10,
                            },
                          ]}
                        >
                          {t("poolExhausted")}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>

              {/* Button to clear role on this seat */}
              {selectedPlayerIndex !== null &&
                manualRoleIds[selectedPlayerIndex] && (
                  <View style={{ marginTop: spacing.md, alignItems: "center" }}>
                    <GameButton
                      label={t("unassignedRole")}
                      onPress={() => handleSelectRoleForPlayer(null)}
                      variant="iron"
                      size="compact"
                    />
                  </View>
                )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />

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
  namesCard: {
    padding: spacing.md,
    marginVertical: spacing.sm,
  },
  categoryTitle: {
    fontWeight: "900",
    letterSpacing: 1,
  },
  nameRowContainer: {
    marginBottom: spacing.sm,
  },
  nameInputRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  seatIndexBadge: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: "#18140E",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  seatIndexText: {
    color: "#FDE68A",
    fontWeight: "900",
    fontSize: 13,
  },
  nameInput: {
    flex: 1,
    minHeight: 42,
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: Platform.OS === "ios" ? 10 : 6,
  },
  fieldErrorText: {
    marginTop: 4,
    paddingHorizontal: 40,
    fontSize: 11,
  },
  manualBlock: {
    marginTop: spacing.sm,
  },
  helperActionsRow: {
    gap: 10,
    marginVertical: spacing.sm,
  },
  helperNote: {
    paddingHorizontal: spacing.xs,
    fontSize: 12,
    marginBottom: spacing.xs,
  },
  helperBtn: {
    flex: 1,
  },
  playerList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  playerRow: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: spacing.sm,
    alignItems: "center",
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },
  playerInfoColumn: {
    flex: 1,
    gap: 4,
  },
  playerHeaderLine: {
    alignItems: "center",
    gap: 8,
  },
  indexBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  playerName: {
    flex: 1,
    fontWeight: "800",
  },
  assignedRoleTitle: {
    fontWeight: "900",
    fontSize: 14,
  },
  roleDesc: {
    lineHeight: 16,
  },
  unassignedLabel: {
    fontStyle: "italic",
  },
  rowActionLine: {
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 4,
  },
  choosePill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  infoBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  infoBtnText: {
    color: "#D4AF37",
    fontWeight: "700",
    fontSize: 12,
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
  },
  footerButtonRow: {
    alignItems: "center",
    gap: 10,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "85%",
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    borderWidth: 2,
    borderBottomWidth: 0,
    padding: spacing.md,
  },
  modalHeader: {
    alignItems: "center",
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
  },
  modalKicker: {
    letterSpacing: 1,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: "900",
  },
  playerTabsBar: {
    maxHeight: 46,
    borderBottomWidth: 1,
    marginVertical: spacing.xs,
  },
  playerTabsScroll: {
    gap: 6,
    paddingVertical: 6,
  },
  playerTabChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  modalCardList: {
    paddingVertical: spacing.md,
  },
  cardGrid: {
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  infoPill: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    borderWidth: 1,
    borderColor: "#D4AF37",
    alignItems: "center",
    justifyContent: "center",
  },
  infoPillText: {
    color: "#FDE68A",
    fontSize: 11,
    fontWeight: "700",
  },
});
