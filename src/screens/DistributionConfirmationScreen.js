import React, { useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
  radii,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE, getRoleById } from "../data/roles";
import {
  ASSIGNMENT_MODES,
  reconcileManualAssignments,
  validateSetup,
} from "../game/validation";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";
import IconButton from "../components/IconButton";
import ParchmentBanner from "../components/ParchmentBanner";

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

export default function DistributionConfirmationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    startDistribution,
    startManualDistribution,
    setManualRoleAt,
    clearManualRoles,
    setWitchPotionQuantity,
    resetSetup,
  } = useGame();

  const [leaveVisible, setLeaveVisible] = useState(false);
  const [infoRole, setInfoRole] = useState(null);
  const [pickerPlayerIndex, setPickerPlayerIndex] = useState(null);
  const { width: screenWidth } = useWindowDimensions();

  const isManualMode = setup.assignmentMode === ASSIGNMENT_MODES.MANUAL;
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - 12) / 2);

  const validation = useMemo(() => validateSetup(setup), [setup]);

  // Reconciled manual role assignments matching setup
  const activeManualRoleIds = useMemo(() => {
    return reconcileManualAssignments(setup.manualRoleIds, setup);
  }, [setup]);

  // List of configured roles in this setup session with their total quantities
  const poolList = useMemo(() => {
    const list = CONFIGURABLE_ROLES.map((role) => ({
      role,
      total: setup.roleQuantities[role.id] || 0,
    })).filter((entry) => entry.total > 0);

    if (validation.remainingVillagers > 0 && FALLBACK_ROLE) {
      list.push({
        role: FALLBACK_ROLE,
        total: validation.remainingVillagers,
      });
    }
    return list;
  }, [setup.roleQuantities, validation.remainingVillagers]);

  // Role usage map: roleId -> number of copies currently assigned
  const assignedCountsByRoleId = useMemo(() => {
    const counts = {};
    activeManualRoleIds.forEach((roleId) => {
      if (roleId) {
        counts[roleId] = (counts[roleId] || 0) + 1;
      }
    });
    return counts;
  }, [activeManualRoleIds]);

  const assignedPlayersCount = useMemo(() => {
    return activeManualRoleIds.filter(Boolean).length;
  }, [activeManualRoleIds]);

  const unassignedPlayersCount = Math.max(
    0,
    setup.playerCount - assignedPlayersCount,
  );
  const allManualAssigned = unassignedPlayersCount === 0;

  // Assign a role to a player and auto-switch to next unassigned player
  const handleAssignRoleToCurrentPlayer = useCallback(
    (roleId) => {
      if (pickerPlayerIndex === null) return;
      const targetIdx = pickerPlayerIndex;
      setManualRoleAt(targetIdx, roleId);

      // Find next unassigned player after targetIdx
      const nextUnassigned = activeManualRoleIds.findIndex(
        (id, idx) => idx !== targetIdx && !id,
      );

      if (nextUnassigned !== -1) {
        setPickerPlayerIndex(nextUnassigned);
      } else {
        setPickerPlayerIndex(null);
      }
    },
    [pickerPlayerIndex, activeManualRoleIds, setManualRoleAt],
  );

  const handleUnassignPlayer = useCallback(
    (playerIndex) => {
      setManualRoleAt(playerIndex, null);
    },
    [setManualRoleAt],
  );

  const handleFillRemainingWithVillagers = useCallback(() => {
    const villagerId = FALLBACK_ROLE?.id || "villager";
    const villagerEntry = poolList.find((e) => e.role.id === villagerId);
    const totalVillagers = villagerEntry ? villagerEntry.total : 0;
    let usedVillagers = assignedCountsByRoleId[villagerId] || 0;

    activeManualRoleIds.forEach((roleId, idx) => {
      if (!roleId && usedVillagers < totalVillagers) {
        setManualRoleAt(idx, villagerId);
        usedVillagers += 1;
      }
    });
  }, [activeManualRoleIds, assignedCountsByRoleId, poolList, setManualRoleAt]);

  const handleStartGame = useCallback(() => {
    if (isManualMode) {
      if (!allManualAssigned || !validation.valid) return;
      startManualDistribution(activeManualRoleIds);
      navigation.replace("RoleReveal");
    } else {
      if (!validation.valid) return;
      startDistribution();
      navigation.replace("RoleReveal");
    }
  }, [
    isManualMode,
    allManualAssigned,
    validation.valid,
    startManualDistribution,
    activeManualRoleIds,
    startDistribution,
    navigation,
  ]);

  const getPlayerDisplayName = useCallback(
    (index) => {
      if (setup.playerNames && setup.playerNames[index]) {
        const trimmed = setup.playerNames[index].trim();
        if (trimmed) return trimmed;
      }
      return t("playerNameNumber", { number: index + 1 });
    },
    [setup.playerNames, t],
  );

  // Selected player for the picker modal
  const selectedPickerPlayerName =
    pickerPlayerIndex !== null ? getPlayerDisplayName(pickerPlayerIndex) : "";
  const selectedPickerPlayerRoleId =
    pickerPlayerIndex !== null ? activeManualRoleIds[pickerPlayerIndex] : null;

  return (
    <ScreenContainer phase="twilight">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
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

        <GothicCard variant="dark" elevated style={styles.headerCard}>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MILLERS HOLLOW COVENANTS ◈
          </Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {isManualMode
              ? t("manualAssignmentTitle").toUpperCase()
              : t("gameReady").toUpperCase()}
          </Text>
          <Text
            style={[
              styles.playerCount,
              type.body,
              { color: colors.primary },
            ]}
          >
            ◈ {setup.playerCount} {t("players").toUpperCase()}{" "}
            {isManualMode
              ? `• ${assignedPlayersCount}/${setup.playerCount} ${t("assigned").toUpperCase() || "ASSIGNED"}`
              : "READY TO RECEIVE DESTINY"}{" "}
            ◈
          </Text>
        </GothicCard>

        {/* Section 1: Configured Role Deck Pool */}
        <View style={styles.sectionHeader}>
          <Text
            style={[
              styles.sectionTitle,
              type.caption,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            ◈ {t("configuredRolePool").toUpperCase()} ◈
          </Text>
        </View>

        <View
          style={[
            styles.cardGrid,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {poolList.map(({ role, total }) => {
            const assigned = assignedCountsByRoleId[role.id] || 0;
            const remaining = Math.max(0, total - assigned);
            const badgeLabel = isManualMode
              ? remaining === 0
                ? t("allCopiesAssigned", { total }) || `0/${total}`
                : `${remaining}/${total}`
              : `×${total}`;

            return (
              <View
                key={role.id}
                style={{ width: cardColumnWidth, alignItems: "center" }}
              >
                <RoleCard
                  role={role}
                  width={cardColumnWidth}
                  selected={isManualMode ? remaining > 0 : true}
                  disabled={isManualMode && remaining === 0}
                  badge={badgeLabel}
                  onPress={() => setInfoRole(role)}
                />
                {isManualMode && (
                  <View
                    style={[
                      styles.deckRoleStatus,
                      {
                        backgroundColor:
                          remaining === 0
                            ? colors.surface
                            : colors.surfaceElevated,
                        borderColor:
                          remaining === 0
                            ? colors.border
                            : colors.borderStrong,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.deckRoleStatusText,
                        type.caption,
                        {
                          color:
                            remaining === 0
                              ? colors.textSecondary
                              : colors.primary,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {remaining === 0
                        ? t("allCopiesAssigned", { total })
                        : t("availableCopies", { remaining, total })}
                    </Text>
                  </View>
                )}
              </View>
            );
          })}
        </View>

        {/* Section 2: In Manual Mode, display Players and their assigned cards */}
        {isManualMode && (
          <View style={styles.manualPlayersSection}>
            <View
              style={[
                styles.playersHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.sectionTitle,
                  type.caption,
                  { color: colors.primary },
                ]}
              >
                ◈ {t("playersAssignment").toUpperCase()} (
                {assignedPlayersCount}/{setup.playerCount}) ◈
              </Text>
            </View>

            {/* Quick Actions Row */}
            <View
              style={[
                styles.quickActionsRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GameButton
                label={t("fillRemainingVillagers")}
                onPress={handleFillRemainingWithVillagers}
                variant="iron"
                size="compact"
                disabled={
                  unassignedPlayersCount === 0 ||
                  (assignedCountsByRoleId[FALLBACK_ROLE?.id || "villager"] || 0) >=
                    (poolList.find(
                      (e) => e.role.id === (FALLBACK_ROLE?.id || "villager"),
                    )?.total || 0)
                }
                style={styles.quickActionBtn}
              />
              <GameButton
                label={t("clearAllAssignments")}
                onPress={clearManualRoles}
                variant="iron"
                size="compact"
                disabled={assignedPlayersCount === 0}
                style={styles.quickActionBtn}
              />
            </View>

            {/* Players Grid */}
            <View
              style={[
                styles.cardGrid,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {Array.from({ length: setup.playerCount }, (_, index) => {
                const pName = getPlayerDisplayName(index);
                const roleId = activeManualRoleIds[index];
                const assignedRole = roleId ? getRoleById(roleId) : null;
                const isAssigned = Boolean(assignedRole);

                return (
                  <View
                    key={index}
                    style={[
                      styles.playerSlotCard,
                      {
                        width: cardColumnWidth,
                        backgroundColor: colors.surface,
                        borderColor: isAssigned
                          ? colors.primary
                          : colors.border,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.playerSlotHeader,
                        {
                          backgroundColor: isAssigned
                            ? colors.selectedSurface || colors.surfaceElevated
                            : colors.surfaceElevated,
                          borderBottomColor: colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.playerSlotName,
                          type.card,
                          {
                            color: isAssigned
                              ? colors.primary
                              : colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {index + 1}. {pName}
                      </Text>
                    </View>

                    <View style={styles.playerCardWrapper}>
                      <RoleCard
                        role={assignedRole || FALLBACK_ROLE}
                        width={cardColumnWidth - 16}
                        faceDown={!isAssigned}
                        selected={isAssigned}
                        onPress={() => setPickerPlayerIndex(index)}
                      />
                    </View>

                    <View
                      style={[
                        styles.playerSlotActions,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <Pressable
                        onPress={() => setPickerPlayerIndex(index)}
                        style={[
                          styles.assignBtn,
                          {
                            backgroundColor: isAssigned
                              ? colors.surfaceElevated
                              : colors.primary,
                            borderColor: isAssigned
                              ? colors.borderStrong
                              : colors.primary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.assignBtnText,
                            type.caption,
                            {
                              color: isAssigned
                                ? colors.textPrimary
                                : colors.onPrimary,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {isAssigned
                            ? t("changeRoleCard")
                            : t("tapToChooseRole")}
                        </Text>
                      </Pressable>

                      {isAssigned && (
                        <Pressable
                          onPress={() => handleUnassignPlayer(index)}
                          hitSlop={6}
                          accessibilityLabel={t("unassignPlayer")}
                          style={[
                            styles.unassignSmallBtn,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.unassignSmallBtnText,
                              { color: colors.danger },
                            ]}
                          >
                            ✕
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* Witch Potion Configuration */}
        {(setup.roleQuantities.witch || 0) > 0 && (
          <GothicCard variant="gold" elevated style={styles.potionCard}>
            <Text
              style={[
                styles.potionTitle,
                {
                  color: colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              ◈ {t("witchConfiguration").toUpperCase()} ◈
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
                  size={32}
                />
                <Text style={[styles.potionCount, { color: colors.primary }]}>
                  {setup[key]}
                </Text>
                <IconButton
                  label="+"
                  onPress={() => setWitchPotionQuantity(key, setup[key] + 1)}
                  size={32}
                />
              </View>
            ))}
          </GothicCard>
        )}

        {/* Validation Banners */}
        {isManualMode ? (
          allManualAssigned && validation.valid ? (
            <ParchmentBanner
              title={t("configReady")}
              subtitle={t("allRolesAssignedDesc")}
            />
          ) : (
            <GothicCard variant="crimson" style={styles.validationCard}>
              <Text
                style={[
                  styles.validationTitle,
                  type.section,
                  { color: colors.danger, textAlign: isRTL ? "right" : "left" },
                ]}
              >
                ⚠ {t("covenantErrors") || "ROLE ASSIGNMENT REQUIRED"}
              </Text>
              {!allManualAssigned && (
                <Text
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
                  ◈{" "}
                  {t("errorUnassignedPlayers", {
                    unassigned: unassignedPlayersCount,
                  })}
                </Text>
              )}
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
          )
        ) : validation.valid ? (
          <View style={styles.validBanner}>
            <Text style={[styles.good, { color: colors.success }]}>
              ✓ {t("everythingLooksGood").toUpperCase()}
            </Text>
          </View>
        ) : (
          validation.errors.map((err) => (
            <Text
              key={err.code}
              style={[
                styles.error,
                { color: colors.danger, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ⚠ {t(errorKeyFor(err.code), err.params)}
            </Text>
          ))
        )}
      </ScrollView>

      {/* Footer */}
      <View style={styles.footer}>
        <GameButton
          label={
            isManualMode
              ? allManualAssigned && validation.valid
                ? `⚔️  ${t("confirmManualAssignments").toUpperCase()}`
                : t("confirmManualAssignments").toUpperCase()
              : validation.valid
              ? `⚔️  ${t("startDistribution").toUpperCase()}`
              : t("startDistribution").toUpperCase()
          }
          onPress={handleStartGame}
          disabled={isManualMode ? !allManualAssigned || !validation.valid : !validation.valid}
          variant={
            (isManualMode ? allManualAssigned && validation.valid : validation.valid)
              ? "crimson"
              : "iron"
          }
          size="large"
          hasOrnaments
        />
        <GameButton
          label={t("editSetup")}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="regular"
          style={{ marginTop: spacing.xs }}
        />
      </View>

      {/* Role Picker Modal for Manual Assignment */}
      <Modal
        visible={pickerPlayerIndex !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPickerPlayerIndex(null)}
      >
        <View style={styles.modalOverlay}>
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalKicker,
                  type.caption,
                  { color: colors.primary },
                ]}
              >
                ◈ {t("manualAssignmentTitle").toUpperCase()} ◈
              </Text>
              <Text
                style={[
                  styles.modalTitle,
                  type.card,
                  { color: colors.textPrimary },
                ]}
              >
                {t("chooseRoleForPlayer", {
                  name: selectedPickerPlayerName,
                })}
              </Text>
            </View>

            {/* Horizontal Player Switcher Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.playerStripScroll,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {Array.from({ length: setup.playerCount }, (_, idx) => {
                const isSelected = idx === pickerPlayerIndex;
                const hasRole = Boolean(activeManualRoleIds[idx]);
                return (
                  <Pressable
                    key={idx}
                    onPress={() => setPickerPlayerIndex(idx)}
                    style={[
                      styles.playerStripPill,
                      {
                        backgroundColor: isSelected
                          ? colors.primary
                          : hasRole
                          ? colors.surfaceElevated
                          : colors.surface,
                        borderColor: isSelected
                          ? colors.primary
                          : hasRole
                          ? colors.borderStrong
                          : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.playerStripText,
                        type.caption,
                        {
                          color: isSelected
                            ? colors.onPrimary
                            : hasRole
                            ? colors.textPrimary
                            : colors.textSecondary,
                          fontWeight: isSelected ? "800" : "600",
                        },
                      ]}
                    >
                      {idx + 1}. {getPlayerDisplayName(idx)}
                      {hasRole ? " ✓" : ""}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Configured Role Options */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.pickerDeckScroll}
            >
              <View
                style={[
                  styles.pickerCardGrid,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                {poolList.map(({ role, total }) => {
                  const assigned = assignedCountsByRoleId[role.id] || 0;
                  const isCurrent = selectedPickerPlayerRoleId === role.id;
                  // If this player currently holds it, remaining effectively includes their copy
                  const remaining = Math.max(
                    0,
                    total - assigned + (isCurrent ? 1 : 0),
                  );
                  const canAssign = remaining > 0;

                  return (
                    <Pressable
                      key={role.id}
                      disabled={!canAssign}
                      onPress={() => handleAssignRoleToCurrentPlayer(role.id)}
                      style={[
                        styles.pickerRoleOption,
                        {
                          width: cardColumnWidth,
                          opacity: canAssign ? 1 : 0.45,
                          borderColor: isCurrent
                            ? colors.primary
                            : canAssign
                            ? colors.border
                            : "transparent",
                          backgroundColor: isCurrent
                            ? colors.selectedSurface || colors.surfaceElevated
                            : colors.surfaceElevated,
                        },
                      ]}
                    >
                      <RoleCard
                        role={role}
                        width={cardColumnWidth - 12}
                        selected={isCurrent}
                        disabled={!canAssign}
                        badge={isCurrent ? t("currentlyAssigned") : `${remaining}/${total}`}
                      />

                      <View style={styles.pickerOptionFooter}>
                        <Text
                          style={[
                            styles.pickerOptionLabel,
                            type.card,
                            {
                              color: isCurrent
                                ? colors.primary
                                : colors.textPrimary,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {localize(role.names)}
                        </Text>
                        <Text
                          style={[
                            styles.pickerOptionSub,
                            type.caption,
                            {
                              color: isCurrent
                                ? colors.primary
                                : canAssign
                                ? colors.textSecondary
                                : colors.danger,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {isCurrent
                            ? `✓ ${t("currentlyAssigned")}`
                            : canAssign
                            ? t("availableCopies", { remaining, total })
                            : t("noCopiesAvailable")}
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>

            {/* Modal Bottom Actions */}
            <View style={styles.modalFooter}>
              {selectedPickerPlayerRoleId && (
                <GameButton
                  label={t("unassignPlayer")}
                  onPress={() => {
                    handleUnassignPlayer(pickerPlayerIndex);
                  }}
                  variant="iron"
                  size="compact"
                  style={{ marginBottom: spacing.xs }}
                />
              )}
              <GameButton
                label={t("done")}
                onPress={() => setPickerPlayerIndex(null)}
                variant="gold"
                size="regular"
              />
            </View>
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
  scroll: { paddingTop: spacing.xs, paddingBottom: spacing.xxl + 40 },
  topBar: { alignItems: "flex-start", marginBottom: spacing.sm },
  homeButton: { minWidth: 90 },
  headerCard: {
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
    marginBottom: 2,
  },
  title: {
    ...typography.screen,
    fontWeight: "900",
    letterSpacing: 1.5,
    marginBottom: spacing.xs,
    textAlign: "center",
  },
  playerCount: {
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
  },
  sectionHeader: {
    marginBottom: spacing.sm,
    marginTop: spacing.xs,
  },
  sectionTitle: {
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "flex-start",
    marginBottom: spacing.md,
  },
  deckRoleStatus: {
    marginTop: 4,
    paddingVertical: 3,
    paddingHorizontal: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    width: "100%",
  },
  deckRoleStatusText: {
    fontSize: 10,
    fontWeight: "700",
  },
  manualPlayersSection: {
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  playersHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.sm,
  },
  quickActionsRow: {
    gap: spacing.sm,
    marginBottom: spacing.md,
    flexWrap: "wrap",
  },
  quickActionBtn: {
    flex: 1,
    minWidth: 140,
  },
  playerSlotCard: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    paddingBottom: 8,
    ...gothicElevation.low,
  },
  playerSlotHeader: {
    width: "100%",
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    alignItems: "center",
  },
  playerSlotName: {
    fontSize: 13,
    fontWeight: "900",
  },
  playerCardWrapper: {
    marginVertical: 8,
    alignItems: "center",
  },
  playerSlotActions: {
    width: "100%",
    paddingHorizontal: 8,
    alignItems: "center",
    gap: 6,
  },
  assignBtn: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 34,
  },
  assignBtnText: {
    fontSize: 11,
    fontWeight: "800",
  },
  unassignSmallBtn: {
    width: 32,
    height: 34,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  unassignSmallBtnText: {
    fontSize: 14,
    fontWeight: "900",
  },
  potionCard: {
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  potionRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  potionLabel: {
    flex: 1,
    ...typography.body,
    fontWeight: "600",
  },
  potionCount: {
    minWidth: 28,
    textAlign: "center",
    ...typography.card,
  },
  validBanner: {
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: "rgba(46, 125, 50, 0.15)",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "#2E7D32",
    alignItems: "center",
  },
  good: {
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  error: {
    marginTop: spacing.md,
    fontWeight: "700",
    textAlign: "center",
  },
  potionTitle: { fontWeight: "900", letterSpacing: 1 },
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
  footer: {
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    maxHeight: "88%",
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
    ...gothicElevation.high,
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  modalKicker: {
    letterSpacing: 2,
    fontWeight: "800",
    marginBottom: 2,
  },
  modalTitle: {
    fontWeight: "900",
    fontSize: 16,
    textAlign: "center",
  },
  playerStripScroll: {
    paddingVertical: 6,
    gap: 8,
    alignItems: "center",
  },
  playerStripPill: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radii.md,
    borderWidth: 1,
  },
  playerStripText: {
    fontSize: 12,
  },
  pickerDeckScroll: {
    paddingVertical: spacing.md,
  },
  pickerCardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  pickerRoleOption: {
    borderRadius: radii.md,
    borderWidth: 1.5,
    padding: 6,
    alignItems: "center",
  },
  pickerOptionFooter: {
    marginTop: 4,
    alignItems: "center",
    width: "100%",
  },
  pickerOptionLabel: {
    fontSize: 12,
    fontWeight: "800",
  },
  pickerOptionSub: {
    fontSize: 10,
    fontWeight: "600",
    marginTop: 1,
  },
  modalFooter: {
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
  },
});
