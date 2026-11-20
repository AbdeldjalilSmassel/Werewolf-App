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
  getRoleById,
  getRolesByCategory,
} from "../data/roles";
import { validateManualAssignments } from "../game/validation";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import IconButton from "../components/IconButton";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";
import ConfirmDialog from "../components/ConfirmDialog";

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
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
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
    [setup.playerCount, setup.playerNames, manualRoleIds, setup.mayorOption, setup.settings],
  );

  // Tally how many times each role is currently assigned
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

    // Automatically advance to the next unassigned player if one exists,
    // or close the modal so the narrator can review immediately.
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

  return (
    <ScreenContainer phase="twilight">
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={[
            styles.topBar,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GameButton
            label={`← ${t("editSetup")}`}
            onPress={() => navigation.goBack()}
            variant="iron"
            size="compact"
            style={styles.topButton}
          />
          <GameButton
            label={t("home")}
            onPress={() => setLeaveVisible(true)}
            variant="iron"
            size="compact"
            style={styles.topButton}
          />
        </View>

        <GothicCard variant="gold" elevated style={styles.headerCard}>
          <GothicIcon name="crown" size={38} medallion variant="gold" />
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.primary, marginTop: 4 },
            ]}
          >
            {t("manualAssignmentKicker")}
          </Text>
          <Text
            style={[styles.title, type.screen, { color: colors.textPrimary }]}
          >
            {t("manualAssignmentTitle").toUpperCase()}
          </Text>
          <Text
            style={[
              styles.subtitle,
              type.helper,
              { color: colors.textSecondary },
            ]}
          >
            {t("manualAssignmentSubtitle")}
          </Text>

          <View
            style={[
              styles.tallyRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.tallyPill,
                {
                  backgroundColor: colors.selectedSurface || colors.surface,
                  borderColor: colors.primary,
                },
              ]}
            >
              <Text style={[type.caption, { color: colors.primary }]}>
                {t("assignedPlayersCount", {
                  assigned: validation.assignedCount,
                  total: setup.playerCount,
                })}
              </Text>
            </View>
            <View
              style={[
                styles.tallyPill,
                {
                  backgroundColor:
                    colors.selectedCrimsonSurface || colors.surface,
                  borderColor: colors.danger,
                },
              ]}
            >
              <Text style={[type.caption, { color: "#FF858D" }]}>
                {t("teamWerewolf")}: {validation.werewolfCount}
              </Text>
            </View>
            <View
              style={[
                styles.tallyPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                },
              ]}
            >
              <Text style={[type.caption, { color: colors.textPrimary }]}>
                {t("teamVillage")}: {validation.villagerCount}
              </Text>
            </View>
          </View>
        </GothicCard>

        {/* Quick narrator helper actions */}
        <View
          style={[
            styles.helperActionsRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GameButton
            label={t("fillRemainingVillagers")}
            onPress={fillRemainingManualRolesWithVillager}
            disabled={validation.unassignedCount === 0}
            variant="iron"
            size="compact"
            style={styles.helperBtn}
          />
          <GameButton
            label={t("clearAllAssignments")}
            onPress={clearManualRoles}
            disabled={validation.assignedCount === 0}
            variant="iron"
            size="compact"
            style={styles.helperBtn}
          />
        </View>

        {/* Player list with assigned portrait role cards */}
        <View style={styles.playerList}>
          {Array.from({ length: setup.playerCount }, (_, index) => {
            const playerName = (
              setup.playerNames[index] ||
              t("playerNameNumber", { number: index + 1 })
            ).trim();
            const roleId = manualRoleIds[index];
            const role = roleId ? getRoleById(roleId) : null;
            const isWerewolf =
              role?.category === "werewolf" || role?.category === "werewolves";

            return (
              <Pressable
                key={`manual-player-${index}`}
                onPress={() => setSelectedPlayerIndex(index)}
                style={({ pressed }) => [
                  styles.playerRow,
                  {
                    flexDirection: isRTL ? "row-reverse" : "row",
                    backgroundColor: role
                      ? isWerewolf
                        ? colors.selectedCrimsonSurface || colors.surfaceElevated
                        : colors.selectedSurface || colors.surfaceElevated
                      : colors.surface,
                    borderColor: role
                      ? isWerewolf
                        ? colors.danger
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
                  onPress={() => setSelectedPlayerIndex(index)}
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
                      <Text style={[type.caption, { color: colors.primary }]}>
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
                      {playerName}
                    </Text>
                  </View>

                  {role ? (
                    <>
                      <Text
                        style={[
                          styles.assignedRoleTitle,
                          type.card,
                          {
                            color: isWerewolf ? colors.danger : colors.primary,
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

        {hasWitchAssigned && (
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

        {validation.errors.length > 0 && (
          <GothicCard variant="crimson" style={styles.validationCard}>
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: 8,
                marginBottom: 4,
              }}
            >
              <GothicIcon
                name="warning"
                size={22}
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
                    marginBottom: 0,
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
            subtitle={t("everythingLooksGood")}
          />
        )}
      </ScrollView>

      <View style={styles.footer}>
        <GameButton
          label={t("confirmManualAssignments")}
          onPress={handleConfirmAndReveal}
          disabled={!validation.valid}
          variant={validation.valid ? "gold" : "iron"}
          size="large"
          hasOrnaments
        />
      </View>

      {/* Full-Card Picker Modal for the selected player */}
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
                  {t("chooseRoleForPlayer", { name: activePlayerName })}
                </Text>
              </View>
              <GameButton
                label={t("close")}
                onPress={() => setSelectedPlayerIndex(null)}
                variant="iron"
                size="compact"
              />
            </View>

            {/* Player quick-switcher strip inside modal */}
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
                      #{idx + 1} {pName}
                      {assignedRole ? ` • ${localize(assignedRole.names)}` : " • ?"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalCardList}
            >
              {CATEGORY_ORDER.map((category) => {
                const rolesInCategory = getRolesByCategory(category);
                if (!rolesInCategory.length) return null;
                const isWolfCat = category === "werewolf";
                return (
                  <View key={category} style={styles.categorySection}>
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
  scroll: {
    paddingTop: spacing.xs,
    paddingBottom: spacing.xl,
  },
  topBar: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  topButton: {
    minWidth: 100,
  },
  headerCard: {
    padding: spacing.lg,
    alignItems: "center",
    marginBottom: spacing.md,
    gap: spacing.xs,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "800",
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  subtitle: {
    textAlign: "center",
    lineHeight: 20,
    marginTop: 2,
  },
  tallyRow: {
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.sm,
    justifyContent: "center",
  },
  tallyPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  helperActionsRow: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  helperBtn: {
    flex: 1,
  },
  playerList: {
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  playerRow: {
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    padding: spacing.sm,
    alignItems: "center",
    gap: spacing.md,
    ...gothicElevation.low,
  },
  pressed: {
    opacity: 0.9,
  },
  playerInfoColumn: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  playerHeaderLine: {
    alignItems: "center",
    gap: spacing.xs,
  },
  indexBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  playerName: {
    flex: 1,
    minWidth: 0,
    fontSize: 18,
    fontWeight: "800",
  },
  assignedRoleTitle: {
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  roleDesc: {
    lineHeight: 16,
    fontSize: 12,
  },
  unassignedLabel: {
    fontWeight: "700",
    marginVertical: 4,
  },
  rowActionLine: {
    alignItems: "center",
    gap: spacing.sm,
    marginTop: 4,
  },
  choosePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  infoBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  infoBtnText: {
    color: "#E6C770",
    fontSize: 13,
    fontWeight: "900",
    fontStyle: "italic",
  },
  potionCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    marginBottom: spacing.md,
    gap: spacing.md,
  },
  potionTitle: {
    fontWeight: "800",
  },
  potionRow: {
    alignItems: "center",
    gap: spacing.sm,
  },
  potionLabel: {
    flex: 1,
    fontWeight: "600",
  },
  potionCount: {
    minWidth: 28,
    textAlign: "center",
    fontWeight: "800",
  },
  validationCard: {
    marginTop: spacing.xs,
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
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.82)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    height: "88%",
    borderTopLeftRadius: gothicBorders.radii.crest,
    borderTopRightRadius: gothicBorders.radii.crest,
    borderTopWidth: 2,
    overflow: "hidden",
  },
  modalHeader: {
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    gap: spacing.sm,
  },
  modalKicker: {
    letterSpacing: 1.8,
    fontWeight: "800",
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "900",
  },
  playerTabsBar: {
    maxHeight: 48,
    borderBottomWidth: 1,
  },
  playerTabsScroll: {
    paddingHorizontal: spacing.md,
    alignItems: "center",
    gap: spacing.xs,
  },
  playerTabChip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  modalCardList: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  categorySection: {
    gap: spacing.sm,
  },
  categoryTitle: {
    letterSpacing: 1.2,
    fontWeight: "900",
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: COLUMN_GAP,
    justifyContent: "flex-start",
  },
  infoPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(197, 160, 89, 0.65)",
    backgroundColor: "rgba(10, 8, 14, 0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  infoPillText: {
    color: "#E6C770",
    fontSize: 12,
    fontWeight: "900",
    fontStyle: "italic",
  },
});
