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
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { FALLBACK_ROLE, getRoleById } from "../data/roles";
import { countAssignedRoles } from "../game/distribution";
import { ASSIGNMENT_MODES } from "../game/validation";
import { checkInitialComposition } from "../game/engine/WinCondition";
import { StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  OrnamentDivider,
  SealButton,
  Banner,
  StatusChip,
  Dialog,
} from "../components/storybook";
import SetupStepIndicator from "../components/SetupStepIndicator";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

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
              key={String(opt.value)}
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

const PlayerNameInputRow = memo(function PlayerNameInputRow({
  index,
  value,
  errorText,
  placeholder,
  onChangeName,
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

  const handleChangeText = useCallback(
    (nextValue) => {
      onChangeName(index, nextValue);
    },
    [index, onChangeName],
  );

  return (
    <View style={{ gap: spacing.xxs }}>
      <View
        style={[
          styles.nameInputRow,
          { flexDirection: rowDirection, gap: spacing.sm },
        ]}
      >
        <View
          style={[
            styles.seatBadge,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.sm,
              minHeight: spacing.touchMin,
            },
          ]}
        >
          <Text style={[type.caption, { color: colors.goldOnSurface }]}>
            {index + 1}
          </Text>
        </View>
        <TextInput
          value={value}
          onChangeText={handleChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.inkMuted}
          autoCorrect={false}
          multiline={false}
          numberOfLines={1}
          textAlignVertical="center"
          style={[
            type.body,
            styles.nameInput,
            {
              color: colors.inkPrimary,
              backgroundColor: colors.surfaceElevated,
              borderColor: errorText
                ? colors.semantic.error.border
                : colors.borderStrong,
              borderWidth: errorText ? borders.medium : borders.hairline,
              borderRadius: radii.sm,
              paddingHorizontal: spacing.md,
              minHeight: spacing.touchMin,
              textAlign,
            },
          ]}
        />
      </View>
      {Boolean(errorText) && (
        <Text
          style={[
            type.helper,
            {
              color: colors.semantic.error.text,
              textAlign,
              paddingHorizontal: spacing.xs,
            },
          ]}
        >
          • {errorText}
        </Text>
      )}
    </View>
  );
});

const ManualPlayerAssignmentRow = memo(function ManualPlayerAssignmentRow({
  index,
  label,
  roleId,
  localize,
  unassignedLabelText,
  tapToChooseText,
  changeRoleText,
  onSelectPlayer,
  onOpenInfo,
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

  const role = roleId ? getRoleById(roleId) : null;
  const isWerewolf =
    role?.category === "werewolf" || role?.category === "werewolves";
  const factionPal = isWerewolf
    ? colors.factions.werewolf
    : colors.factions.village;

  const handlePress = useCallback(() => {
    onSelectPlayer(index);
  }, [index, onSelectPlayer]);

  const handleInfoPress = useCallback(() => {
    if (role) onOpenInfo(role);
  }, [role, onOpenInfo]);

  return (
    <Pressable
      onPress={handlePress}
      delayPressIn={50}
      accessibilityRole="button"
      accessibilityLabel={`${label} ${role ? localize(role.names) : unassignedLabelText}`}
      style={({ pressed }) => [
        styles.manualRow,
        {
          flexDirection: rowDirection,
          backgroundColor: role ? factionPal.bg : colors.surface,
          borderColor: role ? factionPal.border : colors.borderStrong,
          borderWidth: borders.hairline,
          borderStyle: role ? "solid" : "dashed",
          borderRadius: radii.md,
          padding: spacing.sm,
          gap: spacing.md,
          opacity: pressed ? 0.86 : 1,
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
      />

      <View style={[styles.flex, { gap: spacing.xs }]}>
        <View
          style={[
            styles.manualHeader,
            { flexDirection: rowDirection, gap: spacing.xs },
          ]}
        >
          <StatusChip
            label={`#${index + 1}`}
            tone="muted"
            pageMode={STORYBOOK_MODES.DAY}
          />
          <Text
            style={[
              type.cardTitle,
              styles.flex,
              { color: colors.inkPrimary, textAlign },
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
                type.bodyStrong,
                { color: factionPal.text, textAlign },
              ]}
            >
              {localize(role.names)}
            </Text>
            <Text
              style={[
                type.helper,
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
              type.helper,
              { color: colors.semantic.warning.text, textAlign },
            ]}
          >
            {unassignedLabelText} — {tapToChooseText}
          </Text>
        )}

        <View
          style={[
            styles.manualActions,
            { flexDirection: rowDirection, gap: spacing.sm, marginTop: spacing.xs },
          ]}
        >
          <View
            style={[
              styles.choosePill,
              {
                backgroundColor: role ? colors.surfaceElevated : colors.waxPrimary,
                borderColor: role ? factionPal.border : colors.waxBorder,
                borderWidth: borders.hairline,
                borderRadius: radii.sm,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs + 2,
              },
            ]}
          >
            <Text
              style={[
                type.caption,
                { color: role ? factionPal.text : colors.onWax },
              ]}
            >
              {role ? changeRoleText : tapToChooseText}
            </Text>
          </View>

          {role && (
            <Pressable
              onPress={handleInfoPress}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={localize(role.names)}
              style={({ pressed }) => [
                styles.infoBtn,
                {
                  minWidth: 38,
                  minHeight: 38,
                  borderRadius: radii.pill,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                  borderWidth: borders.hairline,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}
            >
              <StorybookIcon name="info" size={16} color={colors.inkPrimary} />
            </Pressable>
          )}
        </View>
      </View>
    </Pressable>
  );
});

export default function GameSetupPlayersScreen({ navigation }) {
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

  const manualRoleIds = useMemo(
    () =>
      Array.from(
        { length: setup.playerCount },
        (_, idx) => setup.manualRoleIds?.[idx] || null,
      ),
    [setup.playerCount, setup.manualRoleIds],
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

  const availableVillagersToFill = useMemo(() => {
    const fallbackId = FALLBACK_ROLE?.id || "villager";
    const totalInPool = configuredPool[fallbackId] || 0;
    const alreadyAssigned = assignedRoleCounts[fallbackId] || 0;
    return Math.max(0, totalInPool - alreadyAssigned);
  }, [configuredPool, assignedRoleCounts]);

  const validation = useMemo(() => {
    const errors = [];
    const fieldErrors = {};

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
          wolfWinCondition:
            setup.settings?.wolfWinCondition ?? setup.settings?.werewolfWinCondition,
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

  const handleSelectPlayerIndex = useCallback((index) => {
    setSelectedPlayerIndex(index);
  }, []);

  const handleOpenRoleInfo = useCallback((role) => {
    setInfoRole(role);
  }, []);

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

  const assignmentOptions = useMemo(
    () => [
      { value: ASSIGNMENT_MODES.RANDOM, label: t("randomAssignment"), icon: "sparkles" },
      { value: ASSIGNMENT_MODES.MANUAL, label: t("manualAssignment"), icon: "crown" },
    ],
    [t],
  );

  const nameCollectionOptions = useMemo(
    () => [
      { value: true, label: t("namesEnteredBefore"), icon: "feather" },
      { value: false, label: t("namesEnteredPassing"), icon: "moon" },
    ],
    [t],
  );

  const footerErrorText =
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
        keyboardVerticalOffset={Platform.OS === "ios" ? 64 : 0}
      >
        {/* ScrollView keeps scrolling-over-inputs working cleanly */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xs,
            paddingBottom: spacing.xl,
            gap: spacing.md,
          }}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          nestedScrollEnabled={true}
        >
          <ScreenHeader
            backLabel={t("back")}
            onBack={() => navigation.goBack()}
            badgeText={`${setup.playerCount} ${t("players")}`}
            badgeIcon="users"
            pageMode={STORYBOOK_MODES.DAY}
          />

          <SetupStepIndicator currentStep={2} totalSteps={3} />

          {/* Mode Choices Card */}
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
            <SegmentedChoice
              label={t("roleAssignment")}
              options={assignmentOptions}
              activeValue={setup.assignmentMode}
              activeDescription={
                isManualMode
                  ? t("manualAssignmentDesc")
                  : t("randomAssignmentDesc")
              }
              onSelect={setAssignmentMode}
            />

            <View
              style={{
                height: borders.hairline,
                backgroundColor: colors.divider,
              }}
            />

            <SegmentedChoice
              label={t("playerNamesMode")}
              options={nameCollectionOptions}
              activeValue={Boolean(setup.collectPlayerNames)}
              activeDescription={
                setup.collectPlayerNames
                  ? t("namesEnteredBeforeDesc")
                  : t("namesEnteredPassingDesc")
              }
              onSelect={setCollectPlayerNames}
            />
          </View>

          {/* Player Name Inputs */}
          {setup.collectPlayerNames && (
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
                  gap: spacing.sm,
                },
              ]}
            >
              <OrnamentDivider
                label={t("playerNames")}
                icon="feather"
                pageMode={STORYBOOK_MODES.DAY}
                style={{ marginVertical: 0 }}
              />
              {Array.from({ length: setup.playerCount }, (_, index) => {
                const errorKey = validation.fieldErrors[index];
                return (
                  <PlayerNameInputRow
                    key={`name-input-${index}`}
                    index={index}
                    value={setup.playerNames[index] || ""}
                    errorText={errorKey ? t(errorKey) : null}
                    placeholder={t("playerNameNumber", { number: index + 1 })}
                    onChangeName={setPlayerNameAt}
                  />
                );
              })}
            </View>
          )}

          {/* Manual Role Assignment */}
          {isManualMode && (
            <View style={{ gap: spacing.sm }}>
              <OrnamentDivider
                label={t("manualAssignmentTitle")}
                icon="crown"
                pageMode={STORYBOOK_MODES.DAY}
                style={{ marginVertical: spacing.xs }}
              />

              <Banner
                variant="info"
                tornEdge={false}
                message={
                  setup.collectPlayerNames
                    ? t("manualAssignmentSubtitle")
                    : `${t("manualAssignmentSubtitle")} (${t("playerSeatNumber", {
                        number: 1,
                      })} – ${t("playerSeatNumber", { number: setup.playerCount })})`
                }
                pageMode={STORYBOOK_MODES.DAY}
              />

              <View
                style={[
                  styles.helperActionsRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <SealButton
                  label={t("fillRemainingVillagers")}
                  onPress={handleFillRemainingVillagers}
                  disabled={
                    validation.unassignedCount === 0 ||
                    availableVillagersToFill === 0
                  }
                  variant="secondary"
                  size="compact"
                  pageMode={STORYBOOK_MODES.DAY}
                  style={styles.flex}
                />
                <SealButton
                  label={t("clearAllAssignments")}
                  onPress={handleClearManualRoles}
                  disabled={validation.assignedCount === 0}
                  variant="ghost"
                  size="compact"
                  pageMode={STORYBOOK_MODES.DAY}
                  style={styles.flex}
                />
              </View>

              {availableVillagersToFill === 0 && validation.unassignedCount > 0 && (
                <Banner
                  variant="warning"
                  tornEdge={false}
                  message={t("noVillagersInPoolNote")}
                  pageMode={STORYBOOK_MODES.DAY}
                />
              )}

              {fillFeedback && (
                <Banner
                  variant={
                    fillFeedback.remainingUnassigned > 0 ? "warning" : "success"
                  }
                  title={
                    fillFeedback.remainingUnassigned > 0
                      ? t("filledVillagersPartialTitle", {
                          filled: fillFeedback.filledCount,
                        })
                      : t("filledVillagersAllTitle", {
                          filled: fillFeedback.filledCount,
                        })
                  }
                  message={
                    fillFeedback.remainingUnassigned > 0
                      ? t("filledVillagersPartialDesc", {
                          remaining: fillFeedback.remainingUnassigned,
                        })
                      : t("filledVillagersAllDesc")
                  }
                  onDismiss={() => setFillFeedback(null)}
                  dismissLabel={t("close")}
                  pageMode={STORYBOOK_MODES.DAY}
                />
              )}

              <View style={{ gap: spacing.sm }}>
                {Array.from({ length: setup.playerCount }, (_, index) => {
                  const label =
                    setup.collectPlayerNames && setup.playerNames[index]
                      ? setup.playerNames[index].trim()
                      : t("playerSeatNumber", { number: index + 1 });
                  const roleId = manualRoleIds[index];
                  return (
                    <ManualPlayerAssignmentRow
                      key={`manual-player-${index}`}
                      index={index}
                      label={label}
                      roleId={roleId}
                      localize={localize}
                      unassignedLabelText={t("unassignedRole")}
                      tapToChooseText={t("tapToChooseRole")}
                      changeRoleText={t("changeRoleCard")}
                      onSelectPlayer={handleSelectPlayerIndex}
                      onOpenInfo={handleOpenRoleInfo}
                    />
                  );
                })}
              </View>
            </View>
          )}

          {validation.valid && (
            <Banner
              variant="success"
              tornEdge={false}
              title={t("configReady")}
              message={t("step2Subtitle")}
              pageMode={STORYBOOK_MODES.DAY}
            />
          )}
        </ScrollView>

        {/* Docked Parchment Footer */}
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
          {Boolean(footerErrorText) && (
            <Banner
              variant="error"
              tornEdge={false}
              message={footerErrorText}
              pageMode={STORYBOOK_MODES.DAY}
            />
          )}

          <SealButton
            label={t("nextToRules")}
            icon="arrowForward"
            onPress={handleNext}
            disabled={!validation.valid}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.DAY}
          />
        </View>
      </KeyboardAvoidingView>

      {/* Role Picker Modal for Selected Seat (lazy-mounted when open) */}
      {selectedPlayerIndex !== null && (
      <Modal
        visible={selectedPlayerIndex !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedPlayerIndex(null)}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim },
          ]}
        >
          <View
            style={[
              styles.modalSheet,
              elevation.floating,
              {
                backgroundColor: colors.canvas,
                borderTopColor: colors.borderStrong,
                borderTopWidth: borders.medium,
                borderTopLeftRadius: radii.lg,
                borderTopRightRadius: radii.lg,
                direction: isRTL ? "rtl" : "ltr",
              },
            ]}
          >
            <View
              style={[
                styles.modalHeader,
                {
                  borderBottomColor: colors.divider,
                  borderBottomWidth: borders.hairline,
                  padding: spacing.md,
                  flexDirection: rowDirection,
                  gap: spacing.sm,
                },
              ]}
            >
              <View style={styles.flex}>
                <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
                  {t("manualAssignmentKicker")}
                </Text>
                <Text
                  style={[type.section, { color: colors.inkPrimary, textAlign }]}
                  numberOfLines={1}
                >
                  {t("chooseRoleForPlayer", { name: activePlayerLabel })}
                </Text>
              </View>
              <SealButton
                label={t("close")}
                onPress={() => setSelectedPlayerIndex(null)}
                variant="secondary"
                size="compact"
                pageMode={STORYBOOK_MODES.DAY}
              />
            </View>

            {/* Quick seat switcher strip */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                flexDirection: rowDirection,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.sm,
                gap: spacing.xs,
              }}
              style={{
                maxHeight: 58,
                borderBottomColor: colors.divider,
                borderBottomWidth: borders.hairline,
              }}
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
                      styles.seatTabChip,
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
                        borderRadius: radii.pill,
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.xs + 2,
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
                            : colors.inkMuted,
                        },
                      ]}
                    >
                      #{idx + 1} {label}
                      {assignedRole ? ` · ${localize(assignedRole.names)}` : " · ?"}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {/* Pool roles grid */}
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{
                padding: spacing.md,
                paddingBottom: spacing.xl,
              }}
            >
              <View
                style={[
                  styles.cardGrid,
                  { flexDirection: rowDirection, gap: COLUMN_GAP },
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
                      style={[
                        styles.infoPill,
                        {
                          backgroundColor: colors.surfaceElevated,
                          borderColor: colors.goldLeaf,
                          borderWidth: borders.hairline,
                          borderRadius: radii.pill,
                        },
                      ]}
                    >
                      <StorybookIcon name="info" size={14} color={colors.goldOnSurface} />
                    </Pressable>
                  );

                  return (
                    <View
                      key={role.id}
                      style={{
                        width: modalCardWidth,
                        alignItems: "center",
                        opacity: isExhausted ? 0.42 : 1,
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
                            { color: colors.inkMuted, marginTop: spacing.xxs },
                          ]}
                        >
                          {t("poolExhausted")}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>

              {selectedPlayerIndex !== null &&
                manualRoleIds[selectedPlayerIndex] && (
                  <View style={{ marginTop: spacing.md, alignItems: "center" }}>
                    <SealButton
                      label={t("unassignedRole")}
                      onPress={() => handleSelectRoleForPlayer(null)}
                      variant="secondary"
                      size="compact"
                      pageMode={STORYBOOK_MODES.DAY}
                    />
                  </View>
                )}
            </ScrollView>
          </View>
        </View>
      </Modal>
      )}

      <RoleInfoModal
        role={infoRole}
        visible={Boolean(infoRole)}
        onClose={() => setInfoRole(null)}
      />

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
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    minWidth: 0,
  },
  surfaceCard: {
    width: "100%",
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
  nameInputRow: {
    alignItems: "center",
  },
  seatBadge: {
    width: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  nameInput: {
    flex: 1,
  },
  helperActionsRow: {
    width: "100%",
    alignItems: "center",
  },
  manualRow: {
    alignItems: "center",
  },
  manualHeader: {
    alignItems: "center",
  },
  manualActions: {
    alignItems: "center",
  },
  choosePill: {
    alignItems: "center",
    justifyContent: "center",
  },
  infoBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    width: "100%",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "88%",
    minHeight: "62%",
    overflow: "hidden",
  },
  modalHeader: {
    alignItems: "center",
  },
  seatTabChip: {
    alignItems: "center",
    justifyContent: "center",
  },
  cardGrid: {
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 14,
  },
  infoPill: {
    width: 26,
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },
});
