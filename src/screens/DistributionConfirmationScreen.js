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
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE, getRoleById } from "../data/roles";
import {
  ASSIGNMENT_MODES,
  reconcileManualAssignments,
  validateSetup,
} from "../game/validation";
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
  Dialog,
} from "../components/storybook";
import RoleCard from "../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;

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
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, localize } = useI18n();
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
  const [pickerPlayerIndex, setPickerPlayerIndex] = useState(null);
  const { width: screenWidth } = useWindowDimensions();

  const isManualMode = setup.assignmentMode === ASSIGNMENT_MODES.MANUAL;
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - 12) / 2);

  const validation = useMemo(() => validateSetup(setup), [setup]);

  const activeManualRoleIds = useMemo(() => {
    return reconcileManualAssignments(setup.manualRoleIds, setup);
  }, [setup]);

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

  const handleAssignRoleToCurrentPlayer = useCallback(
    (roleId) => {
      if (pickerPlayerIndex === null) return;
      const targetIdx = pickerPlayerIndex;
      setManualRoleAt(targetIdx, roleId);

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

  const selectedPickerPlayerName =
    pickerPlayerIndex !== null ? getPlayerDisplayName(pickerPlayerIndex) : "";
  const selectedPickerPlayerRoleId =
    pickerPlayerIndex !== null ? activeManualRoleIds[pickerPlayerIndex] : null;

  const canConfirm = isManualMode
    ? allManualAssigned && validation.valid
    : validation.valid;

  const homeButton = (
    <SealButton
      label={t("home")}
      onPress={() => setLeaveVisible(true)}
      variant="ghost"
      size="compact"
    />
  );

  return (
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("editSetup")}
        onBack={() => navigation.goBack()}
        rightSlot={homeButton}
        scenery="forest"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Bookplate */}
        <View
          style={[
            styles.headerCard,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <CornerFlourish position="tl" color={colors.goldLeaf} size={18} />
          <CornerFlourish position="tr" color={colors.goldLeaf} size={18} />
          <CornerFlourish position="bl" color={colors.goldLeaf} size={18} />
          <CornerFlourish position="br" color={colors.goldLeaf} size={18} />

          <ChapterTitle
            kicker={t("distributionCovenantKicker")}
            title={isManualMode ? t("manualAssignmentTitle") : t("gameReady")}
            align="center"
            size="large"
          />

          <View style={styles.statusRow}>
            <StatusChip
              icon={isManualMode ? "crown" : "wolf"}
              tone="gold"
              label={
                isManualMode
                  ? `${setup.playerCount} ${t("players")} · ${assignedPlayersCount}/${setup.playerCount} ${t("assigned")}`
                  : `${setup.playerCount} ${t("players")} · ${t("readyToDealLabel")}`
              }
            />
          </View>
        </View>

        {/* Section 1: Configured Role Deck Pool */}
        <View
          style={[
            styles.sectionHeader,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <StorybookIcon name="scroll" size={18} color={colors.goldOnSurface} />
          <Text
            style={[
              type.kicker,
              { color: colors.goldOnSurface, textAlign },
            ]}
          >
            {t("configuredRolePool")}
          </Text>
          <View
            style={[styles.sectionLine, { backgroundColor: colors.borderStrong }]}
          />
        </View>

        <View style={[styles.cardGrid, { flexDirection: rowDirection }]}>
          {poolList.map(({ role, total }) => {
            const assigned = assignedCountsByRoleId[role.id] || 0;
            const remaining = Math.max(0, total - assigned);
            const badgeLabel = isManualMode
              ? `${remaining}/${total}`
              : `×${total}`;

            return (
              <View
                key={role.id}
                style={{ width: cardColumnWidth, alignItems: "center", gap: spacing.xs }}
              >
                <RoleCard
                  role={role}
                  width={cardColumnWidth}
                  selected={isManualMode ? remaining > 0 : true}
                  disabled={isManualMode && remaining === 0}
                  badge={badgeLabel}
                  flippable={true}
                />
                {isManualMode && (
                  <StatusChip
                    label={
                      remaining === 0
                        ? t("allCopiesAssigned", { total })
                        : t("availableCopies", { remaining, total })
                    }
                    tone={remaining === 0 ? "neutral" : "gold"}
                    compact
                  />
                )}
              </View>
            );
          })}
        </View>

        {/* Section 2: Manual Players Grid */}
        {isManualMode && (
          <View style={[styles.manualPlayersSection, { gap: spacing.sm }]}>
            <View
              style={[
                styles.sectionHeader,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <StorybookIcon name="users" size={18} color={colors.goldOnSurface} />
              <Text
                style={[
                  type.kicker,
                  { color: colors.goldOnSurface, textAlign },
                ]}
              >
                {t("playersAssignment")} ({assignedPlayersCount}/{setup.playerCount})
              </Text>
              <View
                style={[styles.sectionLine, { backgroundColor: colors.borderStrong }]}
              />
            </View>

            <View
              style={[
                styles.quickActionsRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <View style={styles.quickActionBtn}>
                <SealButton
                  label={t("fillRemainingVillagers")}
                  onPress={handleFillRemainingWithVillagers}
                  variant="secondary"
                  size="compact"
                  fullWidth
                  disabled={
                    unassignedPlayersCount === 0 ||
                    (assignedCountsByRoleId[FALLBACK_ROLE?.id || "villager"] || 0) >=
                      (poolList.find(
                        (e) => e.role.id === (FALLBACK_ROLE?.id || "villager"),
                      )?.total || 0)
                  }
                />
              </View>
              <View style={styles.quickActionBtn}>
                <SealButton
                  label={t("clearAllAssignments")}
                  onPress={clearManualRoles}
                  variant="secondary"
                  size="compact"
                  fullWidth
                  disabled={assignedPlayersCount === 0}
                />
              </View>
            </View>

            <View style={[styles.cardGrid, { flexDirection: rowDirection }]}>
              {Array.from({ length: setup.playerCount }, (_, index) => {
                const pName = getPlayerDisplayName(index);
                const roleId = activeManualRoleIds[index];
                const assignedRole = roleId ? getRoleById(roleId) : null;
                const isAssigned = Boolean(assignedRole);
                const isWolf =
                  assignedRole?.category === "werewolf" ||
                  assignedRole?.category === "werewolves";
                const faction = isWolf
                  ? colors.factions.werewolf
                  : colors.factions.village;

                return (
                  <View
                    key={index}
                    style={[
                      styles.playerSlotCard,
                      elevation.card,
                      {
                        width: cardColumnWidth,
                        backgroundColor: colors.surface,
                        borderColor: isAssigned
                          ? faction.border
                          : colors.borderStrong,
                        borderWidth: isAssigned ? borders.medium : borders.hairline,
                        borderRadius: radii.md,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.playerSlotHeader,
                        {
                          backgroundColor: isAssigned
                            ? faction.bg
                            : colors.surfaceSunken,
                          borderBottomColor: colors.border,
                          borderBottomWidth: borders.hairline,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.bodyStrong,
                          {
                            color: isAssigned ? faction.text : colors.inkPrimary,
                            textAlign: "center",
                          },
                        ]}
                        numberOfLines={1}
                      >
                        #{index + 1} · {pName}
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
                        { flexDirection: rowDirection, gap: spacing.xs },
                      ]}
                    >
                      <Pressable
                        onPress={() => setPickerPlayerIndex(index)}
                        accessibilityRole="button"
                        style={({ pressed }) => [
                          styles.assignBtn,
                          {
                            minHeight: spacing.touchMin,
                            backgroundColor: isAssigned
                              ? colors.surfaceSunken
                              : colors.waxSeal,
                            borderColor: isAssigned
                              ? colors.borderStrong
                              : colors.waxSealBorder,
                            borderWidth: borders.hairline,
                            borderRadius: radii.sm,
                            opacity: pressed ? 0.8 : 1,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.caption,
                            {
                              color: isAssigned
                                ? colors.inkPrimary
                                : colors.waxSealInk,
                              fontWeight: "700",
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
                          accessibilityRole="button"
                          accessibilityLabel={t("unassignPlayer")}
                          style={({ pressed }) => [
                            styles.unassignSmallBtn,
                            {
                              minWidth: spacing.touchMin,
                              minHeight: spacing.touchMin,
                              backgroundColor: colors.semantic.error.bg,
                              borderColor: colors.semantic.error.border,
                              borderWidth: borders.hairline,
                              borderRadius: radii.sm,
                              opacity: pressed ? 0.78 : 1,
                            },
                          ]}
                        >
                          <StorybookIcon
                            name="close"
                            size={16}
                            color={colors.semantic.error.icon}
                          />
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
          <View
            style={[
              styles.potionCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.md,
                gap: spacing.sm,
              },
            ]}
          >
            <View
              style={[
                styles.potionHeaderRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <StorybookIcon name="potion" size={20} color={colors.goldOnSurface} />
              <Text
                style={[
                  type.kicker,
                  { color: colors.goldOnSurface, textAlign },
                ]}
              >
                {t("witchConfiguration")}
              </Text>
            </View>

            <OrnamentDivider motif="hairline" />

            {[
              ["witchHealingPotions", t("healingPotions"), "heart"],
              ["witchPoisonPotions", t("poisonPotions"), "potion"],
            ].map(([key, label, iconName]) => (
              <View
                key={key}
                style={[
                  styles.potionRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <StorybookIcon
                  name={iconName}
                  size={18}
                  color={
                    key === "witchPoisonPotions"
                      ? colors.semantic.error.icon
                      : colors.semantic.success.icon
                  }
                />
                <Text
                  style={[
                    styles.potionLabel,
                    type.bodyStrong,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {label}
                </Text>
                <Pressable
                  onPress={() => setWitchPotionQuantity(key, setup[key] - 1)}
                  disabled={!setup[key]}
                  accessibilityRole="button"
                  style={[
                    styles.stepperBtn,
                    {
                      minWidth: spacing.touchMin,
                      minHeight: spacing.touchMin,
                      backgroundColor: colors.surfaceSunken,
                      borderColor: colors.borderStrong,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      opacity: setup[key] ? 1 : 0.4,
                    },
                  ]}
                >
                  <StorybookIcon name="minus" size={16} color={colors.inkPrimary} />
                </Pressable>
                <Text
                  style={[
                    styles.potionCount,
                    type.card,
                    { color: colors.goldOnSurface },
                  ]}
                >
                  {setup[key]}
                </Text>
                <Pressable
                  onPress={() => setWitchPotionQuantity(key, setup[key] + 1)}
                  accessibilityRole="button"
                  style={[
                    styles.stepperBtn,
                    {
                      minWidth: spacing.touchMin,
                      minHeight: spacing.touchMin,
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                    },
                  ]}
                >
                  <StorybookIcon name="plus" size={16} color={colors.goldOnSurface} />
                </Pressable>
              </View>
            ))}
          </View>
        )}

        {/* Validation Banners */}
        {isManualMode ? (
          allManualAssigned && validation.valid ? (
            <Banner
              variant="success"
              title={t("configReady")}
              message={t("allRolesAssignedDesc")}
            />
          ) : (
            <Banner
              variant="error"
              title={t("covenantErrors")}
              message={[
                !allManualAssigned
                  ? t("errorUnassignedPlayers", {
                      unassigned: unassignedPlayersCount,
                    })
                  : null,
                ...validation.errors.map((err) =>
                  t(errorKeyFor(err.code), err.params),
                ),
              ]
                .filter(Boolean)
                .join("\n• ")}
            />
          )
        ) : validation.valid ? (
          <Banner
            variant="success"
            title={t("everythingLooksGood")}
            message={t("configReady")}
          />
        ) : (
          <Banner
            variant="error"
            title={t("covenantErrors")}
            message={validation.errors
              .map((err) => t(errorKeyFor(err.code), err.params))
              .join("\n• ")}
          />
        )}
      </ScrollView>

      {/* Footer */}
      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.border,
            borderTopWidth: borders.hairline,
            paddingTop: spacing.sm,
            gap: spacing.xs,
          },
        ]}
      >
        <SealButton
          label={
            isManualMode
              ? t("confirmManualAssignments")
              : t("startDistribution")
          }
          icon={canConfirm ? "swords" : undefined}
          onPress={handleStartGame}
          disabled={!canConfirm}
          variant={canConfirm ? "wax" : "secondary"}
          fullWidth
        />
        <SealButton
          label={t("editSetup")}
          onPress={() => navigation.goBack()}
          variant="secondary"
          fullWidth
        />
      </View>

      {/* Role Picker Modal for Manual Assignment */}
      <Modal
        visible={pickerPlayerIndex !== null}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setPickerPlayerIndex(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View
            style={[
              styles.modalSheet,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.medium,
                borderTopLeftRadius: radii.xl,
                borderTopRightRadius: radii.xl,
                padding: spacing.md,
              },
            ]}
          >
            <View style={[styles.modalHeader, { gap: spacing.xxs }]}>
              <ChapterTitle
                kicker={t("manualAssignmentTitle")}
                title={t("chooseRoleForPlayer", {
                  name: selectedPickerPlayerName,
                })}
                align="center"
                size="section"
              />
            </View>

            {/* Horizontal Player Switcher Strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.playerStripScroll,
                { flexDirection: rowDirection, gap: spacing.xs },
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
                        minHeight: 38,
                        backgroundColor: isSelected
                          ? colors.waxSeal
                          : hasRole
                          ? colors.goldSurface
                          : colors.surfaceSunken,
                        borderColor: isSelected
                          ? colors.waxSealBorder
                          : hasRole
                          ? colors.goldLeaf
                          : colors.borderStrong,
                        borderWidth: borders.hairline,
                        borderRadius: radii.md,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.caption,
                        {
                          color: isSelected
                            ? colors.waxSealInk
                            : hasRole
                            ? colors.goldOnSurface
                            : colors.inkSecondary,
                          fontWeight: isSelected ? "700" : "600",
                        },
                      ]}
                    >
                      #{idx + 1} {getPlayerDisplayName(idx)}
                      {hasRole ? " ✓" : ""}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Configured Role Options */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: spacing.md }}
            >
              <View
                style={[
                  styles.pickerCardGrid,
                  { flexDirection: rowDirection },
                ]}
              >
                {poolList.map(({ role, total }) => {
                  const assigned = assignedCountsByRoleId[role.id] || 0;
                  const isCurrent = selectedPickerPlayerRoleId === role.id;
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
                          opacity: canAssign ? 1 : 0.42,
                          borderColor: isCurrent
                            ? colors.goldLeaf
                            : colors.borderStrong,
                          borderWidth: isCurrent ? borders.medium : borders.hairline,
                          borderRadius: radii.md,
                          backgroundColor: isCurrent
                            ? colors.goldSurface
                            : colors.surfaceSunken,
                        },
                      ]}
                    >
                      <RoleCard
                        role={role}
                        width={cardColumnWidth - 12}
                        selected={isCurrent}
                        disabled={!canAssign}
                        badge={
                          isCurrent
                            ? t("currentlyAssigned")
                            : `${remaining}/${total}`
                        }
                      />

                      <View style={styles.pickerOptionFooter}>
                        <Text
                          style={[
                            type.bodyStrong,
                            {
                              color: isCurrent
                                ? colors.goldOnSurface
                                : colors.inkPrimary,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {localize(role.names)}
                        </Text>
                        <Text
                          style={[
                            type.caption,
                            {
                              color: isCurrent
                                ? colors.goldOnSurface
                                : canAssign
                                ? colors.inkSecondary
                                : colors.semantic.error.text,
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {isCurrent
                            ? t("currentlyAssigned")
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
            <View style={[styles.modalFooter, { gap: spacing.xs }]}>
              {selectedPickerPlayerRoleId && (
                <SealButton
                  label={t("unassignPlayer")}
                  onPress={() => handleUnassignPlayer(pickerPlayerIndex)}
                  variant="secondary"
                  size="compact"
                  fullWidth
                />
              )}
              <SealButton
                label={t("done")}
                onPress={() => setPickerPlayerIndex(null)}
                variant="wax"
                fullWidth
              />
            </View>
          </View>
        </View>
      </Modal>

      <Dialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        message={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={() => {
          setLeaveVisible(false);
          resetSetup();
          navigation.reset({ index: 0, routes: [{ name: "Main" }] });
        }}
        onCancel={() => setLeaveVisible(false)}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  scroll: {
    width: "100%",
  },
  headerCard: {
    position: "relative",
    overflow: "hidden",
    alignItems: "center",
  },
  statusRow: {
    alignItems: "center",
  },
  sectionHeader: {
    alignItems: "center",
  },
  sectionLine: {
    flex: 1,
    height: 1,
    opacity: 0.55,
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "flex-start",
  },
  manualPlayersSection: {
    width: "100%",
  },
  quickActionsRow: {
    flexWrap: "wrap",
  },
  quickActionBtn: {
    flex: 1,
    minWidth: 140,
  },
  playerSlotCard: {
    overflow: "hidden",
    alignItems: "center",
    paddingBottom: 8,
  },
  playerSlotHeader: {
    width: "100%",
    paddingVertical: 6,
    paddingHorizontal: 8,
    alignItems: "center",
  },
  playerCardWrapper: {
    marginVertical: 8,
    alignItems: "center",
  },
  playerSlotActions: {
    width: "100%",
    paddingHorizontal: 8,
    alignItems: "center",
  },
  assignBtn: {
    flex: 1,
    paddingHorizontal: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  unassignSmallBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  potionCard: {
    width: "100%",
  },
  potionHeaderRow: {
    alignItems: "center",
  },
  potionRow: {
    alignItems: "center",
  },
  potionLabel: {
    flex: 1,
  },
  stepperBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  potionCount: {
    minWidth: 28,
    textAlign: "center",
  },
  footer: {
    width: "100%",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    borderBottomWidth: 0,
    maxHeight: "88%",
  },
  modalHeader: {
    alignItems: "center",
    marginBottom: 8,
  },
  playerStripScroll: {
    paddingVertical: 6,
    alignItems: "center",
  },
  playerStripPill: {
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  pickerCardGrid: {
    flexWrap: "wrap",
    gap: 12,
    justifyContent: "center",
  },
  pickerRoleOption: {
    padding: 6,
    alignItems: "center",
  },
  pickerOptionFooter: {
    marginTop: 4,
    alignItems: "center",
    width: "100%",
  },
  modalFooter: {
    marginTop: 8,
  },
});
