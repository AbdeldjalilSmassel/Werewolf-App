import React, { useMemo, useRef, useState } from "react";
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
import {
  CATEGORY_ORDER,
  getRoleById,
  getRolesByCategory,
} from "../data/roles";
import { validateManualAssignments } from "../game/validation";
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
import RoleInfoModal from "../components/RoleInfoModal";

const { CornerFlourish } = ORNAMENTS;
const COLUMN_GAP = 12;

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
    case "UNASSIGNED_PLAYERS":
      return "errorUnassignedPlayers";
    default:
      return code;
  }
}

export default function ManualRoleAssignmentScreen({ navigation }) {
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
    setManualRoleAt,
    clearManualRoles,
    fillRemainingManualRolesWithVillager,
    setWitchPotionQuantity,
    startManualDistribution,
    resetSetup,
  } = useGame();

  const [selectedPlayerIndex, setSelectedPlayerIndex] = useState(null);
  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const confirmLockRef = useRef(false);

  const { width: screenWidth } = useWindowDimensions();
  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const modalCardWidth = Math.floor((availableWidth - spacing.md * 2 - COLUMN_GAP) / 2);

  const manualRoleIds = useMemo(
    () =>
      Array.from(
        { length: setup.playerCount },
        (_, idx) => setup.manualRoleIds?.[idx] || null,
      ),
    [setup.playerCount, setup.manualRoleIds],
  );

  const validation = useMemo(
    () =>
      validateManualAssignments({
        playerCount: setup.playerCount,
        playerNames: setup.playerNames,
        manualRoleIds,
        mayorOption: setup.mayorOption,
        settings: setup.settings,
      }),
    [
      setup.playerCount,
      setup.playerNames,
      manualRoleIds,
      setup.mayorOption,
      setup.settings,
    ],
  );

  const assignedRoleCounts = useMemo(() => {
    const counts = {};
    manualRoleIds.forEach((roleId) => {
      if (roleId) {
        counts[roleId] = (counts[roleId] || 0) + 1;
      }
    });
    return counts;
  }, [manualRoleIds]);

  const hasWitchAssigned = (assignedRoleCounts.witch || 0) > 0;

  const handleSelectRoleForPlayer = (roleId) => {
    if (selectedPlayerIndex === null) return;
    setManualRoleAt(selectedPlayerIndex, roleId);

    const nextUnassigned = manualRoleIds.findIndex(
      (existingRole, idx) => idx !== selectedPlayerIndex && !existingRole,
    );
    if (nextUnassigned !== -1) {
      setSelectedPlayerIndex(nextUnassigned);
    } else {
      setSelectedPlayerIndex(null);
    }
  };

  const handleConfirmAndReveal = () => {
    if (!validation.valid || confirmLockRef.current) return;
    confirmLockRef.current = true;
    startManualDistribution(manualRoleIds);
    navigation.replace("RoleReveal");
  };

  const activePlayerName =
    selectedPlayerIndex !== null
      ? (
          setup.playerNames[selectedPlayerIndex] ||
          t("playerNameNumber", { number: selectedPlayerIndex + 1 })
        ).trim()
      : "";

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
        keyboardShouldPersistTaps="handled"
      >
        {/* Header Plate */}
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
            kicker={t("manualAssignmentKicker")}
            title={t("manualAssignmentTitle")}
            subtitle={t("manualAssignmentSubtitle")}
            align="center"
            size="large"
          />

          <View
            style={[
              styles.tallyRow,
              { flexDirection: rowDirection, gap: spacing.xs },
            ]}
          >
            <StatusChip
              tone="gold"
              compact
              label={t("assignedPlayersCount", {
                assigned: validation.assignedCount,
                total: setup.playerCount,
              })}
            />
            <StatusChip
              tone="werewolf"
              icon="wolf"
              compact
              label={`${t("teamWerewolf")}: ${validation.werewolfCount}`}
            />
            <StatusChip
              tone="village"
              icon="shield"
              compact
              label={`${t("teamVillage")}: ${validation.villagerCount}`}
            />
          </View>
        </View>

        {/* Quick narrator helper actions */}
        <View
          style={[
            styles.helperActionsRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <View style={styles.helperBtn}>
            <SealButton
              label={t("fillRemainingVillagers")}
              onPress={fillRemainingManualRolesWithVillager}
              disabled={validation.unassignedCount === 0}
              variant="secondary"
              size="compact"
              fullWidth
            />
          </View>
          <View style={styles.helperBtn}>
            <SealButton
              label={t("clearAllAssignments")}
              onPress={clearManualRoles}
              disabled={validation.assignedCount === 0}
              variant="secondary"
              size="compact"
              fullWidth
            />
          </View>
        </View>

        {/* Player list with assigned portrait role cards */}
        <View style={[styles.playerList, { gap: spacing.sm }]}>
          {Array.from({ length: setup.playerCount }, (_, index) => {
            const playerName = (
              setup.playerNames[index] ||
              t("playerNameNumber", { number: index + 1 })
            ).trim();
            const roleId = manualRoleIds[index];
            const role = roleId ? getRoleById(roleId) : null;
            const isWerewolf =
              role?.category === "werewolf" || role?.category === "werewolves";
            const faction = isWerewolf
              ? colors.factions.werewolf
              : colors.factions.village;

            return (
              <Pressable
                key={`manual-player-${index}`}
                onPress={() => setSelectedPlayerIndex(index)}
                style={({ pressed }) => [
                  styles.playerRow,
                  elevation.card,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: role ? faction.bg : colors.surface,
                    borderColor: role ? faction.border : colors.borderStrong,
                    borderWidth: role ? borders.medium : borders.hairline,
                    borderStyle: role ? "solid" : "dashed",
                    borderRadius: radii.lg,
                    padding: spacing.sm,
                    gap: spacing.md,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <RoleCard
                  role={role}
                  faceDown={!role}
                  size="roster"
                  selected={Boolean(role)}
                  showName={Boolean(role)}
                  showFaction={false}
                  onPress={() => setSelectedPlayerIndex(index)}
                />

                <View style={[styles.playerInfoColumn, { gap: 4 }]}>
                  <View
                    style={[
                      styles.playerHeaderLine,
                      { flexDirection: rowDirection, gap: spacing.xs },
                    ]}
                  >
                    <View
                      style={[
                        styles.indexBadge,
                        {
                          backgroundColor: colors.surfaceSunken,
                          borderColor: colors.borderStrong,
                          borderWidth: borders.hairline,
                          borderRadius: radii.sm,
                        },
                      ]}
                    >
                      <Text style={[type.caption, { color: colors.goldOnSurface }]}>
                        #{index + 1}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.playerName,
                        type.card,
                        { color: colors.inkPrimary, textAlign },
                      ]}
                      numberOfLines={1}
                    >
                      {playerName}
                    </Text>
                  </View>

                  {role ? (
                    <>
                      <Text
                        style={[
                          type.bodyStrong,
                          { color: faction.text, textAlign },
                        ]}
                      >
                        {localize(role.names)}
                      </Text>
                      <Text
                        style={[
                          type.caption,
                          { color: colors.inkSecondary, textAlign },
                        ]}
                        numberOfLines={2}
                      >
                        {localize(role.descriptions)}
                      </Text>
                    </>
                  ) : (
                    <Text
                      style={[
                        type.bodySmall,
                        { color: colors.semantic.warning.text, textAlign },
                      ]}
                    >
                      {t("unassignedRole")} — {t("tapToChooseRole")}
                    </Text>
                  )}

                  <View
                    style={[
                      styles.rowActionLine,
                      { flexDirection: rowDirection, gap: spacing.sm },
                    ]}
                  >
                    <View
                      style={[
                        styles.choosePill,
                        {
                          backgroundColor: role
                            ? colors.surface
                            : colors.waxSeal,
                          borderColor: role
                            ? colors.goldLeaf
                            : colors.waxSealBorder,
                          borderWidth: borders.hairline,
                          borderRadius: radii.sm,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          type.caption,
                          {
                            color: role
                              ? colors.goldOnSurface
                              : colors.waxSealInk,
                            fontWeight: "700",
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
                        accessibilityRole="button"
                        accessibilityLabel={t("roleInformation")}
                        style={[
                          styles.infoBtn,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.borderStrong,
                            borderWidth: borders.hairline,
                          },
                        ]}
                      >
                        <StorybookIcon
                          name="info"
                          size={15}
                          color={colors.goldOnSurface}
                        />
                      </Pressable>
                    )}
                  </View>
                </View>
              </Pressable>
            );
          })}
        </View>

        {hasWitchAssigned && (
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
            <Text
              style={[
                type.kicker,
                { color: colors.goldOnSurface, textAlign },
              ]}
            >
              {t("witchConfiguration")}
            </Text>
            <OrnamentDivider motif="hairline" />
            {[
              ["witchHealingPotions", t("healingPotions")],
              ["witchPoisonPotions", t("poisonPotions")],
            ].map(([key, label]) => (
              <View
                key={key}
                style={[
                  styles.potionRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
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

        {validation.errors.length > 0 && (
          <Banner
            variant="error"
            title={t("covenantErrors")}
            message={validation.errors
              .map((err) => t(errorKeyFor(err.code), err.params))
              .join("\n• ")}
          />
        )}

        {validation.valid && (
          <Banner
            variant="success"
            title={t("configReady")}
            message={t("everythingLooksGood")}
          />
        )}
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            borderTopColor: colors.border,
            borderTopWidth: borders.hairline,
            paddingTop: spacing.sm,
          },
        ]}
      >
        <SealButton
          label={t("confirmManualAssignments")}
          icon={validation.valid ? "swords" : undefined}
          onPress={handleConfirmAndReveal}
          disabled={!validation.valid}
          variant={validation.valid ? "wax" : "secondary"}
          fullWidth
        />
      </View>

      {/* Full-Card Picker Modal for the selected player */}
      <Modal
        visible={selectedPlayerIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlayerIndex(null)}
      >
        <View style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}>
          <View
            style={[
              styles.modalSheet,
              elevation.floating,
              {
                backgroundColor: colors.pageBg,
                borderColor: colors.goldLeaf,
                borderTopWidth: borders.medium,
                borderTopLeftRadius: radii.xl,
                borderTopRightRadius: radii.xl,
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: borders.hairline,
                  flexDirection: rowDirection,
                  paddingHorizontal: spacing.lg,
                  paddingVertical: spacing.md,
                  gap: spacing.sm,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    type.kicker,
                    { color: colors.goldOnSurface, textAlign },
                  ]}
                >
                  {t("manualAssignmentKicker")}
                </Text>
                <Text
                  style={[
                    type.card,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                  numberOfLines={1}
                >
                  {t("chooseRoleForPlayer", { name: activePlayerName })}
                </Text>
              </View>
              <SealButton
                label={t("close")}
                onPress={() => setSelectedPlayerIndex(null)}
                variant="secondary"
                size="compact"
              />
            </View>

            {/* Player quick-switcher strip inside modal */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.playerTabsScroll,
                { flexDirection: rowDirection, gap: spacing.xs, paddingHorizontal: spacing.md },
              ]}
              style={[
                styles.playerTabsBar,
                { borderBottomColor: colors.border, borderBottomWidth: borders.hairline },
              ]}
            >
              {Array.from({ length: setup.playerCount }, (_, idx) => {
                const pName = (
                  setup.playerNames[idx] ||
                  t("playerNameNumber", { number: idx + 1 })
                ).trim();
                const assignedRole = manualRoleIds[idx]
                  ? getRoleById(manualRoleIds[idx])
                  : null;
                const isCurrent = idx === selectedPlayerIndex;
                return (
                  <Pressable
                    key={`tab-${idx}`}
                    onPress={() => setSelectedPlayerIndex(idx)}
                    style={[
                      styles.playerTabChip,
                      {
                        backgroundColor: isCurrent
                          ? colors.goldSurface
                          : colors.surface,
                        borderColor: isCurrent
                          ? colors.goldLeaf
                          : assignedRole
                          ? colors.borderStrong
                          : colors.border,
                        borderWidth: borders.hairline,
                        borderRadius: radii.sm,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        type.caption,
                        {
                          color: isCurrent
                            ? colors.goldOnSurface
                            : assignedRole
                            ? colors.inkPrimary
                            : colors.inkSecondary,
                          fontWeight: isCurrent ? "700" : "600",
                        },
                      ]}
                    >
                      #{idx + 1} {pName}
                      {assignedRole ? ` · ${localize(assignedRole.names)}` : " · ?"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[
                styles.modalCardList,
                {
                  paddingHorizontal: spacing.lg,
                  paddingTop: spacing.md,
                  paddingBottom: spacing.xxl,
                  gap: spacing.lg,
                },
              ]}
            >
              {CATEGORY_ORDER.map((category) => {
                const rolesInCategory = getRolesByCategory(category);
                if (!rolesInCategory.length) return null;
                const isWolfCat = category === "werewolf";
                const faction = isWolfCat
                  ? colors.factions.werewolf
                  : colors.factions.village;
                return (
                  <View key={category} style={[styles.categorySection, { gap: spacing.sm }]}>
                    <Text
                      style={[
                        type.kicker,
                        { color: faction.text, textAlign },
                      ]}
                    >
                      {t(`category_${category}`)}
                    </Text>
                    <View
                      style={[
                        styles.cardGrid,
                        { flexDirection: rowDirection },
                      ]}
                    >
                      {rolesInCategory.map((role) => {
                        const isCurrentlyAssignedToPlayer =
                          selectedPlayerIndex !== null &&
                          manualRoleIds[selectedPlayerIndex] === role.id;
                        const totalAssignedForRole =
                          assignedRoleCounts[role.id] || 0;

                        const infoPill = (
                          <Pressable
                            onPress={() => setInfoRole(role)}
                            hitSlop={6}
                            accessibilityRole="button"
                            accessibilityLabel={t("roleInformation")}
                            style={[
                              styles.infoPill,
                              {
                                backgroundColor: colors.surface,
                                borderColor: colors.goldLeaf,
                                borderWidth: borders.hairline,
                              },
                            ]}
                          >
                            <StorybookIcon
                              name="info"
                              size={14}
                              color={colors.goldOnSurface}
                            />
                          </Pressable>
                        );

                        return (
                          <View
                            key={role.id}
                            style={{
                              width: modalCardWidth,
                              alignItems: "center",
                            }}
                          >
                            <RoleCard
                              role={role}
                              width={modalCardWidth}
                              selected={
                                isCurrentlyAssignedToPlayer ||
                                totalAssignedForRole > 0
                              }
                              badge={
                                isCurrentlyAssignedToPlayer
                                  ? "✓"
                                  : totalAssignedForRole > 0
                                  ? `×${totalAssignedForRole}`
                                  : null
                              }
                              statusBadge={infoPill}
                              onPress={() => handleSelectRoleForPlayer(role.id)}
                            />
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      <RoleInfoModal
        role={infoRole}
        visible={Boolean(infoRole)}
        onClose={() => setInfoRole(null)}
      />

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
  tallyRow: {
    flexWrap: "wrap",
    justifyContent: "center",
  },
  helperActionsRow: {
    width: "100%",
  },
  helperBtn: {
    flex: 1,
  },
  playerList: {
    width: "100%",
  },
  playerRow: {
    alignItems: "center",
  },
  playerInfoColumn: {
    flex: 1,
    minWidth: 0,
  },
  playerHeaderLine: {
    alignItems: "center",
  },
  indexBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  playerName: {
    flex: 1,
    minWidth: 0,
  },
  rowActionLine: {
    alignItems: "center",
    marginTop: 4,
  },
  choosePill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  infoBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  potionCard: {
    width: "100%",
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
    height: "88%",
    overflow: "hidden",
  },
  modalHeader: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  playerTabsBar: {
    maxHeight: 50,
  },
  playerTabsScroll: {
    alignItems: "center",
  },
  playerTabChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  modalCardList: {
    width: "100%",
  },
  categorySection: {
    width: "100%",
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: COLUMN_GAP,
    justifyContent: "flex-start",
  },
  infoPill: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
});
