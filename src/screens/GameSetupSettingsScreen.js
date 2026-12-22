import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import {
  CATEGORIES,
  FALLBACK_ROLE,
  getRoleById,
} from "../data/roles";
import { countAssignedRoles } from "../game/distribution";
import { ASSIGNMENT_MODES } from "../game/validation";
import { GAME_MODES } from "../game/engine/constants";
import { checkInitialComposition } from "../game/engine/WinCondition";
import {
  WOLF_WIN_CONDITIONS,
  WOLF_WIN_CONDITION_OPTIONS,
  normalizeWolfWinCondition,
} from "../game/engine/winConditionConfig";
import {
  MAYOR_OPTIONS,
  isSettingVisible,
  validateGameSettings,
  isSettingsDefault,
} from "../game/settings";
import { StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  OrnamentDivider,
  SealButton,
  Banner,
  StatusChip,
  SettingRow,
  Dialog,
} from "../components/storybook";
import SetupStepIndicator from "../components/SetupStepIndicator";

const OptionChipGroup = memo(function OptionChipGroup({ options }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);

  return (
    <View
      style={[
        styles.chipsWrap,
        { flexDirection: rowDirection, gap: spacing.xs },
      ]}
    >
      {options.map((opt) => (
        <Pressable
          key={opt.key || opt.label}
          onPress={opt.onPress}
          accessibilityRole="radio"
          accessibilityState={{ selected: Boolean(opt.active) }}
          style={({ pressed }) => [
            styles.chipBtn,
            {
              minHeight: spacing.touchMin,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.xs,
              borderRadius: radii.sm,
              backgroundColor: opt.active
                ? colors.goldSurface
                : colors.surfaceElevated,
              borderColor: opt.active ? colors.goldLeaf : colors.borderStrong,
              borderWidth: opt.active ? borders.medium : borders.hairline,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <Text
            style={[
              type.caption,
              {
                color: opt.active ? colors.goldOnSurface : colors.inkSecondary,
                textAlign: "center",
              },
            ]}
          >
            {opt.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
});

const SubSettingBlock = memo(function SubSettingBlock({
  title,
  description,
  children,
  withTopDivider = false,
}) {
  const { colors, spacing, borders, type, textAlign } = useStorybookTheme(
    STORYBOOK_MODES.DAY,
  );
  return (
    <View
      style={{
        paddingTop: withTopDivider ? spacing.md : 0,
        borderTopWidth: withTopDivider ? borders.hairline : 0,
        borderTopColor: colors.divider,
        gap: spacing.xs,
      }}
    >
      <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
        {title}
      </Text>
      {Boolean(description) && (
        <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
          {description}
        </Text>
      )}
      <View style={{ marginTop: spacing.xs }}>{children}</View>
    </View>
  );
});

const PotionStepperRow = memo(function PotionStepperRow({
  label,
  iconName,
  value,
  onDecrement,
  onIncrement,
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
    <View
      style={[
        styles.potionRow,
        {
          flexDirection: rowDirection,
          gap: spacing.sm,
          paddingVertical: spacing.xs,
        },
      ]}
    >
      <StorybookIcon
        name={iconName}
        size={17}
        color={
          iconName === "warning"
            ? colors.semantic.error.icon
            : colors.semantic.success.icon
        }
      />
      <Text
        style={[
          type.body,
          styles.flex,
          { color: colors.inkPrimary, textAlign },
        ]}
      >
        {label}
      </Text>
      <Pressable
        onPress={onDecrement}
        disabled={value <= 0}
        accessibilityRole="button"
        style={[
          styles.miniStepBtn,
          {
            minWidth: spacing.touchMin,
            minHeight: spacing.touchMin,
            borderRadius: radii.sm,
            backgroundColor: colors.surfaceSunken,
            borderColor: colors.borderStrong,
            borderWidth: borders.hairline,
            opacity: value <= 0 ? 0.35 : 1,
          },
        ]}
      >
        <StorybookIcon name="minus" size={16} color={colors.inkPrimary} />
      </Pressable>
      <Text
        style={[
          type.cardTitle,
          styles.potionCount,
          { color: colors.goldInk },
        ]}
      >
        {value}
      </Text>
      <Pressable
        onPress={onIncrement}
        disabled={value >= 5}
        accessibilityRole="button"
        style={[
          styles.miniStepBtn,
          {
            minWidth: spacing.touchMin,
            minHeight: spacing.touchMin,
            borderRadius: radii.sm,
            backgroundColor: colors.goldSurface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.hairline,
            opacity: value >= 5 ? 0.35 : 1,
          },
        ]}
      >
        <StorybookIcon name="plus" size={16} color={colors.goldOnSurface} />
      </Pressable>
    </View>
  );
});

export default function GameSetupSettingsScreen({ navigation }) {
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
    updateGameSettings,
    resetGameSettings,
    setWitchPotionQuantity,
    startDistribution,
    startManualDistribution,
  } = useGame();

  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [openGroups, setOpenGroups] = useState({
    werewolves: true,
    voting: false,
    roles: false,
    timers: false,
  });
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const startLockRef = useRef(false);

  const toggleGroup = useCallback((key) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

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

  const poolRolesList = useMemo(() => {
    const list = [];
    for (const [roleId, count] of Object.entries(configuredPool)) {
      if (count > 0) {
        const r = getRoleById(roleId);
        if (r) list.push({ role: r, quantity: count });
      }
    }
    return list;
  }, [configuredPool]);

  const selectedWolfWinCondition = normalizeWolfWinCondition(setup.settings);

  const rosterTeamCounts = useMemo(() => {
    let werewolfCount = 0;
    poolRolesList.forEach(({ role, quantity }) => {
      if (role?.category === CATEGORIES.WEREWOLF) {
        werewolfCount += quantity;
      }
    });
    const villagerCount = Math.max(0, (setup.playerCount || 0) - werewolfCount);
    return { werewolfCount, villagerCount };
  }, [poolRolesList, setup.playerCount]);

  const settingsValidation = useMemo(
    () => validateGameSettings(setup.settings, setup.roleQuantities),
    [setup.settings, setup.roleQuantities],
  );

  const compositionCheck = useMemo(
    () =>
      checkInitialComposition({
        werewolfCount: rosterTeamCounts.werewolfCount,
        villagerCount: rosterTeamCounts.villagerCount,
        wolfWinCondition: selectedWolfWinCondition,
      }),
    [rosterTeamCounts, selectedWolfWinCondition],
  );

  const canStartGame = settingsValidation.valid && compositionCheck.valid;

  const handleStartGame = useCallback(() => {
    if (!canStartGame || startLockRef.current) return;
    startLockRef.current = true;

    if (setup.assignmentMode === ASSIGNMENT_MODES.MANUAL) {
      startManualDistribution(setup.manualRoleIds);
    } else {
      startDistribution();
    }
    navigation.replace("RoleReveal");
  }, [
    canStartGame,
    setup.assignmentMode,
    setup.manualRoleIds,
    startManualDistribution,
    startDistribution,
    navigation,
  ]);

  const hasRoleSpecificSettings = useMemo(() => {
    const keys = [
      "witchVictimInfo",
      "witchPotions",
      "threeFacedPotions",
      "seerResultAnnouncement",
      "foxResultAnnouncement",
      "bearWarningAnnouncement",
      "mysticWolfRevealAnnouncement",
      "detectiveResultAnnouncement",
      "detectiveNeutralTeamRule",
      "foolCanDieToOtherKills",
      "priestAlphaInteraction",
    ];
    return keys.some((k) => isSettingVisible(k, setup.roleQuantities));
  }, [setup.roleQuantities]);

  // Inline active previews for collapsed topic groups
  const wolfWinTitle = useMemo(() => {
    const match = WOLF_WIN_CONDITION_OPTIONS.find(
      (opt) => opt.id === selectedWolfWinCondition,
    );
    return match ? t(match.titleKey) : "";
  }, [selectedWolfWinCondition, t]);

  const votingPreview = useMemo(() => {
    const tieKey =
      setup.settings?.voteTiePolicy === "no_elimination"
        ? "setting_voteTiePolicy_no_elimination"
        : setup.settings?.voteTiePolicy === "random"
        ? "setting_voteTiePolicy_random"
        : "setting_voteTiePolicy_revote";
    const full = t(tieKey);
    const shortIdx = full.search(/[:：]/);
    return shortIdx > 0 ? full.slice(0, shortIdx).trim() : full;
  }, [setup.settings?.voteTiePolicy, t]);

  const timerPreview = useMemo(() => {
    const val = setup.settings?.discussionTimer ?? "none";
    const full = t(`setting_discussionTimer_${val}`);
    const shortIdx = full.search(/[:：]/);
    return shortIdx > 0 ? full.slice(0, shortIdx).trim() : full;
  }, [setup.settings?.discussionTimer, t]);

  const footerErrors = useMemo(() => {
    const lines = [];
    if (!compositionCheck.valid) {
      lines.push(
        compositionCheck.code === "NO_WEREWOLF"
          ? `• ${t("errorNoWerewolf")}`
          : `• ${t("errorWolvesAlreadyWin", {
              werewolfCount: rosterTeamCounts.werewolfCount,
              villagerCount: rosterTeamCounts.villagerCount,
            })}`,
      );
    }
    settingsValidation.errors.forEach(() => {
      lines.push(`• ${t("errorRavenNapRequired")}`);
    });
    return lines.join("\n");
  }, [compositionCheck, rosterTeamCounts, settingsValidation.errors, t]);

  const ravenVisible = isSettingVisible("ravenNapTiming", setup.roleQuantities);
  const ravenMissing = ravenVisible && !setup.settings?.ravenNapTiming;

  return (
    <Page pageMode={STORYBOOK_MODES.DAY} padded={false}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.xs,
          paddingBottom: spacing.xl,
          gap: spacing.md,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <ScreenHeader
          backLabel={t("back")}
          onBack={() => navigation.goBack()}
          badgeText={`${setup.playerCount} ${t("players")}`}
          badgeIcon="users"
          scenery="village"
          pageMode={STORYBOOK_MODES.DAY}
        />

        <SetupStepIndicator currentStep={3} totalSteps={3} />

        {/* Collapsible Story Summary */}
        <SettingRow
          title={t("gameSummary")}
          description={`${
            setup.gameMode === GAME_MODES.PASS_AND_PLAY
              ? t("modePassAndPlay")
              : t("modeNarrator")
          } · ${
            setup.mayorOption === MAYOR_OPTIONS.ROLE
              ? t("mayorOptionRole")
              : t("mayorOptionElected")
          }`}
          valuePreview={
            summaryExpanded
              ? t("summaryTapToCollapse")
              : t("summaryTapToExpand")
          }
          icon="scroll"
          collapsible
          expanded={summaryExpanded}
          onToggleExpand={() => setSummaryExpanded((v) => !v)}
          pageMode={STORYBOOK_MODES.DAY}
        >
          <View style={{ gap: spacing.sm }}>
            <View
              style={[
                styles.summaryMetaRow,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              <StatusChip
                label={`${t("category_werewolf")}: ${rosterTeamCounts.werewolfCount}`}
                tone="werewolf"
                icon="paw"
                pageMode={STORYBOOK_MODES.DAY}
              />
              <StatusChip
                label={`${t("category_village")}: ${rosterTeamCounts.villagerCount}`}
                tone="village"
                icon="shield"
                pageMode={STORYBOOK_MODES.DAY}
              />
              <StatusChip
                label={
                  setup.assignmentMode === ASSIGNMENT_MODES.MANUAL
                    ? t("manualAssignment")
                    : t("randomAssignment")
                }
                tone="muted"
                pageMode={STORYBOOK_MODES.DAY}
              />
            </View>

            <View
              style={[
                styles.chipsWrap,
                { flexDirection: rowDirection, gap: spacing.xs },
              ]}
            >
              {poolRolesList.map(({ role, quantity }) => (
                <StatusChip
                  key={role.id}
                  label={`${localize(role.names)} ×${quantity}`}
                  tone={role.category === "werewolf" ? "werewolf" : "village"}
                  pageMode={STORYBOOK_MODES.DAY}
                />
              ))}
            </View>
          </View>
        </SettingRow>

        {/* Required Setting Spotlight (Auto-Expanded & Wax-Red when Missing) */}
        {ravenVisible && (
          <SettingRow
            title={t("setting_ravenNapTiming")}
            description={t("setting_ravenNapTiming_desc")}
            icon="feather"
            requiredLabel={t("requiredSettingBadge")}
            missingRequired={ravenMissing}
            pageMode={STORYBOOK_MODES.DAY}
          >
            <View style={{ gap: spacing.sm }}>
              <OptionChipGroup
                options={[
                  {
                    key: "before_votes",
                    label:
                      setup.gameMode === GAME_MODES.PASS_AND_PLAY
                        ? t("setting_ravenNapTiming_passplay_before")
                        : t("setting_ravenNapTiming_before_votes"),
                    active: setup.settings?.ravenNapTiming === "before_votes",
                    onPress: () =>
                      updateGameSettings({ ravenNapTiming: "before_votes" }),
                  },
                  {
                    key: "after_votes",
                    label:
                      setup.gameMode === GAME_MODES.PASS_AND_PLAY
                        ? t("setting_ravenNapTiming_passplay_after")
                        : t("setting_ravenNapTiming_after_votes"),
                    active: setup.settings?.ravenNapTiming === "after_votes",
                    onPress: () =>
                      updateGameSettings({ ravenNapTiming: "after_votes" }),
                  },
                ]}
              />
              {setup.gameMode === GAME_MODES.PASS_AND_PLAY &&
                setup.settings?.ravenNapTiming === "after_votes" && (
                  <Banner
                    variant="warning"
                    message={t("ravenVotesMustBePrivateWarning")}
                    tornEdge={false}
                    pageMode={STORYBOOK_MODES.DAY}
                  />
                )}
              {ravenMissing && (
                <Text
                  style={[
                    type.helper,
                    { color: colors.semantic.error.text, textAlign },
                  ]}
                >
                  • {t("errorRavenNapRequired")}
                </Text>
              )}
            </View>
          </SettingRow>
        )}

        {/* Section Header + Reset to Defaults */}
        <View
          style={[
            styles.rulesHeaderRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <View style={styles.flex}>
            <OrnamentDivider
              label={t("preGameSettings")}
              icon="book"
              pageMode={STORYBOOK_MODES.DAY}
              style={{ marginVertical: 0 }}
            />
          </View>
          <SealButton
            label={t("resetSettingsToDefault")}
            onPress={() => setResetConfirmVisible(true)}
            disabled={isSettingsDefault(setup.settings, setup)}
            variant="ghost"
            size="compact"
            pageMode={STORYBOOK_MODES.DAY}
          />
        </View>

        {/* Topic 1: Werewolves */}
        <SettingRow
          title={t("settingsGroupWerewolves")}
          description={t("settingsGroupWerewolvesDesc")}
          valuePreview={wolfWinTitle}
          icon="wolf"
          collapsible
          expanded={openGroups.werewolves}
          onToggleExpand={() => toggleGroup("werewolves")}
          pageMode={STORYBOOK_MODES.DAY}
        >
          <View style={{ gap: spacing.md }}>
            {isSettingVisible("wolfWinCondition", setup.roleQuantities) && (
              <SubSettingBlock
                title={t("setting_werewolfWinCondition")}
                description={t("setting_werewolfWinCondition_desc")}
              >
                <View style={{ gap: spacing.sm }}>
                  {WOLF_WIN_CONDITION_OPTIONS.map((opt) => {
                    const active = selectedWolfWinCondition === opt.id;
                    return (
                      <Pressable
                        key={opt.id}
                        testID={`wolf-win-option-${opt.id}`}
                        onPress={() =>
                          updateGameSettings({ wolfWinCondition: opt.id })
                        }
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        style={({ pressed }) => [
                          styles.winOptionCard,
                          {
                            backgroundColor: active
                              ? colors.goldSurface
                              : colors.surfaceElevated,
                            borderColor: active
                              ? colors.goldLeaf
                              : colors.border,
                            borderWidth: active
                              ? borders.medium
                              : borders.hairline,
                            borderRadius: radii.sm,
                            padding: spacing.md,
                            gap: spacing.xxs,
                            opacity: pressed ? 0.85 : 1,
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.winOptionHeader,
                            { flexDirection: rowDirection, gap: spacing.xs },
                          ]}
                        >
                          <Text
                            style={[
                              type.bodyStrong,
                              styles.flex,
                              {
                                color: active
                                  ? colors.goldOnSurface
                                  : colors.inkPrimary,
                                textAlign,
                              },
                            ]}
                          >
                            {t(opt.titleKey)}
                          </Text>
                          {opt.isDefault && (
                            <StatusChip
                              label={t("defaultBadge")}
                              tone="village"
                              pageMode={STORYBOOK_MODES.DAY}
                            />
                          )}
                        </View>
                        <Text
                          style={[
                            type.helper,
                            { color: colors.inkSecondary, textAlign },
                          ]}
                        >
                          {t(opt.descKey)}
                        </Text>
                        <Text
                          style={[
                            type.caption,
                            {
                              color: active
                                ? colors.goldOnSurface
                                : colors.inkMuted,
                              textAlign,
                              marginTop: spacing.xxs,
                            },
                          ]}
                        >
                          {t(opt.exampleKey)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {selectedWolfWinCondition === WOLF_WIN_CONDITIONS.PARITY && (
                  <View
                    style={{
                      marginTop: spacing.sm,
                      paddingTop: spacing.sm,
                      borderTopWidth: borders.hairline,
                      borderTopColor: colors.divider,
                      gap: spacing.xs,
                    }}
                  >
                    <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
                      {t("setting_parityAllow1v2Win")}
                    </Text>
                    <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
                      {t("setting_parityAllow1v2Win_desc")}
                    </Text>
                    <OptionChipGroup
                      options={[
                        {
                          key: "allow",
                          label: t("setting_parityAllow1v2Win_on"),
                          active: setup.settings?.parityAllow1v2Win !== false,
                          onPress: () =>
                            updateGameSettings({ parityAllow1v2Win: true }),
                        },
                        {
                          key: "strict",
                          label: t("setting_parityAllow1v2Win_off"),
                          active: setup.settings?.parityAllow1v2Win === false,
                          onPress: () =>
                            updateGameSettings({ parityAllow1v2Win: false }),
                        },
                      ]}
                    />
                  </View>
                )}
              </SubSettingBlock>
            )}

            {isSettingVisible("wolvesCanTargetOwnTeam", setup.roleQuantities) && (
              <SubSettingBlock
                title={t("setting_wolvesCanTargetOwnTeam")}
                description={t("setting_wolvesCanTargetOwnTeam_desc")}
                withTopDivider
              >
                <OptionChipGroup
                  options={[
                    {
                      key: "yes",
                      label: t("setting_wolvesCanTargetOwnTeam_yes"),
                      active: setup.settings?.wolvesCanTargetOwnTeam === true,
                      onPress: () =>
                        updateGameSettings({ wolvesCanTargetOwnTeam: true }),
                    },
                    {
                      key: "no",
                      label: t("setting_wolvesCanTargetOwnTeam_no"),
                      active: setup.settings?.wolvesCanTargetOwnTeam === false,
                      onPress: () =>
                        updateGameSettings({ wolvesCanTargetOwnTeam: false }),
                    },
                  ]}
                />
              </SubSettingBlock>
            )}
          </View>
        </SettingRow>

        {/* Topic 2: Voting & Day */}
        <SettingRow
          title={t("settingsGroupVoting")}
          description={t("settingsGroupVotingDesc")}
          valuePreview={votingPreview}
          icon="scales"
          collapsible
          expanded={openGroups.voting}
          onToggleExpand={() => toggleGroup("voting")}
          pageMode={STORYBOOK_MODES.DAY}
        >
          <View style={{ gap: spacing.md }}>
            {isSettingVisible("voteTiePolicy", setup.roleQuantities) && (
              <SubSettingBlock
                title={t("setting_voteTiePolicy")}
                description={t("setting_voteTiePolicy_desc")}
              >
                <OptionChipGroup
                  options={[
                    {
                      key: "no_elimination",
                      label: t("setting_voteTiePolicy_no_elimination"),
                      active: setup.settings?.voteTiePolicy === "no_elimination",
                      onPress: () =>
                        updateGameSettings({ voteTiePolicy: "no_elimination" }),
                    },
                    {
                      key: "revote",
                      label: t("setting_voteTiePolicy_revote"),
                      active: setup.settings?.voteTiePolicy === "revote",
                      onPress: () =>
                        updateGameSettings({ voteTiePolicy: "revote" }),
                    },
                    {
                      key: "random",
                      label: t("setting_voteTiePolicy_random"),
                      active: setup.settings?.voteTiePolicy === "random",
                      onPress: () =>
                        updateGameSettings({ voteTiePolicy: "random" }),
                    },
                  ]}
                />
              </SubSettingBlock>
            )}

            {isSettingVisible("deathRoleReveal", setup.roleQuantities) && (
              <SubSettingBlock
                title={t("setting_deathRoleReveal")}
                description={t("setting_deathRoleReveal_desc")}
                withTopDivider
              >
                <OptionChipGroup
                  options={[
                    {
                      key: "none",
                      label: t("setting_deathRoleReveal_none"),
                      active: setup.settings?.deathRoleReveal === "none",
                      onPress: () =>
                        updateGameSettings({ deathRoleReveal: "none" }),
                    },
                    {
                      key: "role",
                      label: t("setting_deathRoleReveal_role"),
                      active: setup.settings?.deathRoleReveal === "role",
                      onPress: () =>
                        updateGameSettings({ deathRoleReveal: "role" }),
                    },
                    {
                      key: "allegiance",
                      label: t("setting_deathRoleReveal_allegiance"),
                      active: setup.settings?.deathRoleReveal === "allegiance",
                      onPress: () =>
                        updateGameSettings({ deathRoleReveal: "allegiance" }),
                    },
                  ]}
                />
              </SubSettingBlock>
            )}
          </View>
        </SettingRow>

        {/* Topic 3: Role Abilities (only shown when active special roles exist) */}
        {hasRoleSpecificSettings && (
          <SettingRow
            title={t("settingsGroupRoles")}
            description={t("settingsGroupRolesDesc")}
            icon="potion"
            collapsible
            expanded={openGroups.roles}
            onToggleExpand={() => toggleGroup("roles")}
            pageMode={STORYBOOK_MODES.DAY}
          >
            <View style={{ gap: spacing.md }}>
              {isSettingVisible("witchVictimInfo", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_witchVictimInfo")}
                  description={t("setting_witchVictimInfo_desc")}
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "full",
                        label:
                          setup.gameMode === GAME_MODES.PASS_AND_PLAY
                            ? `${t("setting_witchVictimInfo_full")} (${t("witchFullInfoPassPlayBadge")})`
                            : t("setting_witchVictimInfo_full"),
                        active: setup.settings?.witchVictimInfo === "full",
                        onPress: () =>
                          updateGameSettings({ witchVictimInfo: "full" }),
                      },
                      {
                        key: "partial",
                        label: t("setting_witchVictimInfo_partial"),
                        active: setup.settings?.witchVictimInfo === "partial",
                        onPress: () =>
                          updateGameSettings({ witchVictimInfo: "partial" }),
                      },
                    ]}
                  />
                  {setup.gameMode === GAME_MODES.PASS_AND_PLAY &&
                    setup.settings?.witchVictimInfo === "full" && (
                      <Banner
                        variant="warning"
                        title={t("witchFullInfoPassPlayWarningTitle")}
                        message={t("witchFullInfoPassPlayWarningBody")}
                        tornEdge={false}
                        pageMode={STORYBOOK_MODES.DAY}
                        style={{ marginTop: spacing.sm + 2 }}
                      />
                    )}
                </SubSettingBlock>
              )}

              {isSettingVisible("witchPotions", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("witchConfiguration")}
                  description={t("setting_witchPotions_desc")}
                  withTopDivider={isSettingVisible(
                    "witchVictimInfo",
                    setup.roleQuantities,
                  )}
                >
                  <PotionStepperRow
                    label={t("healingPotions")}
                    iconName="potion"
                    value={setup.witchHealingPotions ?? 1}
                    onDecrement={() =>
                      setWitchPotionQuantity(
                        "witchHealingPotions",
                        Math.max(0, (setup.witchHealingPotions ?? 1) - 1),
                      )
                    }
                    onIncrement={() =>
                      setWitchPotionQuantity(
                        "witchHealingPotions",
                        Math.min(5, (setup.witchHealingPotions ?? 1) + 1),
                      )
                    }
                  />
                  <PotionStepperRow
                    label={t("poisonPotions")}
                    iconName="warning"
                    value={setup.witchPoisonPotions ?? 1}
                    onDecrement={() =>
                      setWitchPotionQuantity(
                        "witchPoisonPotions",
                        Math.max(0, (setup.witchPoisonPotions ?? 1) - 1),
                      )
                    }
                    onIncrement={() =>
                      setWitchPotionQuantity(
                        "witchPoisonPotions",
                        Math.min(5, (setup.witchPoisonPotions ?? 1) + 1),
                      )
                    }
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible("threeFacedPotions", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_threeFacedPotions")}
                  description={t("setting_threeFacedPotions_desc")}
                  withTopDivider
                >
                  <PotionStepperRow
                    label={t("healingPotions")}
                    iconName="potion"
                    value={setup.settings?.threeFacedHealingPotions ?? 1}
                    onDecrement={() =>
                      updateGameSettings({
                        threeFacedHealingPotions: Math.max(
                          0,
                          (setup.settings?.threeFacedHealingPotions ?? 1) - 1,
                        ),
                      })
                    }
                    onIncrement={() =>
                      updateGameSettings({
                        threeFacedHealingPotions: Math.min(
                          5,
                          (setup.settings?.threeFacedHealingPotions ?? 1) + 1,
                        ),
                      })
                    }
                  />
                  <PotionStepperRow
                    label={t("poisonPotions")}
                    iconName="warning"
                    value={setup.settings?.threeFacedPoisonPotions ?? 1}
                    onDecrement={() =>
                      updateGameSettings({
                        threeFacedPoisonPotions: Math.max(
                          0,
                          (setup.settings?.threeFacedPoisonPotions ?? 1) - 1,
                        ),
                      })
                    }
                    onIncrement={() =>
                      updateGameSettings({
                        threeFacedPoisonPotions: Math.min(
                          5,
                          (setup.settings?.threeFacedPoisonPotions ?? 1) + 1,
                        ),
                      })
                    }
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible("seerResultAnnouncement", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_seerResultAnnouncement")}
                  description={t("setting_seerResultAnnouncement_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "announced",
                        label: t("setting_seerResultAnnouncement_announced"),
                        active:
                          setup.settings?.seerResultAnnouncement === "announced",
                        onPress: () =>
                          updateGameSettings({
                            seerResultAnnouncement: "announced",
                          }),
                      },
                      {
                        key: "only_seer",
                        label: t("setting_seerResultAnnouncement_only_seer"),
                        active:
                          setup.settings?.seerResultAnnouncement === "only_seer",
                        onPress: () =>
                          updateGameSettings({
                            seerResultAnnouncement: "only_seer",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible("foxResultAnnouncement", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_foxResultAnnouncement")}
                  description={t("setting_foxResultAnnouncement_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "announced",
                        label: t("setting_foxResultAnnouncement_announced"),
                        active:
                          setup.settings?.foxResultAnnouncement === "announced",
                        onPress: () =>
                          updateGameSettings({
                            foxResultAnnouncement: "announced",
                          }),
                      },
                      {
                        key: "only_fox",
                        label: t("setting_foxResultAnnouncement_only_fox"),
                        active:
                          setup.settings?.foxResultAnnouncement === "only_fox",
                        onPress: () =>
                          updateGameSettings({
                            foxResultAnnouncement: "only_fox",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible("bearWarningAnnouncement", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_bearWarningAnnouncement")}
                  description={t("setting_bearWarningAnnouncement_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "announced",
                        label: t("setting_bearWarningAnnouncement_announced"),
                        active:
                          setup.settings?.bearWarningAnnouncement === "announced",
                        onPress: () =>
                          updateGameSettings({
                            bearWarningAnnouncement: "announced",
                          }),
                      },
                      {
                        key: "only_bear",
                        label: t("setting_bearWarningAnnouncement_only_bear"),
                        active:
                          setup.settings?.bearWarningAnnouncement === "only_bear",
                        onPress: () =>
                          updateGameSettings({
                            bearWarningAnnouncement: "only_bear",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible(
                "mysticWolfRevealAnnouncement",
                setup.roleQuantities,
              ) && (
                <SubSettingBlock
                  title={t("setting_mysticWolfRevealAnnouncement")}
                  description={t("setting_mysticWolfRevealAnnouncement_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "announced",
                        label: t(
                          "setting_mysticWolfRevealAnnouncement_announced",
                        ),
                        active:
                          setup.settings?.mysticWolfRevealAnnouncement ===
                          "announced",
                        onPress: () =>
                          updateGameSettings({
                            mysticWolfRevealAnnouncement: "announced",
                          }),
                      },
                      {
                        key: "only_mystic_wolf",
                        label: t(
                          "setting_mysticWolfRevealAnnouncement_only_mystic_wolf",
                        ),
                        active:
                          setup.settings?.mysticWolfRevealAnnouncement ===
                          "only_mystic_wolf",
                        onPress: () =>
                          updateGameSettings({
                            mysticWolfRevealAnnouncement: "only_mystic_wolf",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible("priestAlphaInteraction", setup.roleQuantities) && (
                <SubSettingBlock
                  title={t("setting_priestAlphaInteraction")}
                  description={t("setting_priestAlphaInteraction_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "target_dies",
                        label: t("setting_priestAlphaInteraction_target_dies"),
                        active:
                          setup.settings?.priestAlphaInteraction ===
                          "target_dies",
                        onPress: () =>
                          updateGameSettings({
                            priestAlphaInteraction: "target_dies",
                          }),
                      },
                      {
                        key: "target_wolf",
                        label: t("setting_priestAlphaInteraction_target_wolf"),
                        active:
                          setup.settings?.priestAlphaInteraction ===
                          "target_wolf",
                        onPress: () =>
                          updateGameSettings({
                            priestAlphaInteraction: "target_wolf",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible(
                "detectiveResultAnnouncement",
                setup.roleQuantities,
              ) && (
                <SubSettingBlock
                  title={t("setting_detectiveResultAnnouncement")}
                  description={t("setting_detectiveResultAnnouncement_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "announced",
                        label: t(
                          "setting_detectiveResultAnnouncement_announced",
                        ),
                        active:
                          (setup.settings?.detectiveResultAnnouncement ||
                            "announced") === "announced",
                        onPress: () =>
                          updateGameSettings({
                            detectiveResultAnnouncement: "announced",
                          }),
                      },
                      {
                        key: "only_detective",
                        label: t(
                          "setting_detectiveResultAnnouncement_only_detective",
                        ),
                        active:
                          setup.settings?.detectiveResultAnnouncement ===
                          "only_detective",
                        onPress: () =>
                          updateGameSettings({
                            detectiveResultAnnouncement: "only_detective",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible(
                "detectiveNeutralTeamRule",
                setup.roleQuantities,
              ) && (
                <SubSettingBlock
                  title={t("setting_detectiveNeutralTeamRule")}
                  description={t("setting_detectiveNeutralTeamRule_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "with_village",
                        label: t(
                          "setting_detectiveNeutralTeamRule_with_village",
                        ),
                        active:
                          (setup.settings?.detectiveNeutralTeamRule ||
                            "with_village") === "with_village",
                        onPress: () =>
                          updateGameSettings({
                            detectiveNeutralTeamRule: "with_village",
                          }),
                      },
                      {
                        key: "shared_neutral",
                        label: t(
                          "setting_detectiveNeutralTeamRule_shared_neutral",
                        ),
                        active:
                          setup.settings?.detectiveNeutralTeamRule ===
                          "shared_neutral",
                        onPress: () =>
                          updateGameSettings({
                            detectiveNeutralTeamRule: "shared_neutral",
                          }),
                      },
                      {
                        key: "solo_neutral",
                        label: t(
                          "setting_detectiveNeutralTeamRule_solo_neutral",
                        ),
                        active:
                          setup.settings?.detectiveNeutralTeamRule ===
                          "solo_neutral",
                        onPress: () =>
                          updateGameSettings({
                            detectiveNeutralTeamRule: "solo_neutral",
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}

              {isSettingVisible(
                "foolCanDieToOtherKills",
                setup.roleQuantities,
              ) && (
                <SubSettingBlock
                  title={t("setting_foolCanDieToOtherKills")}
                  description={t("setting_foolCanDieToOtherKills_desc")}
                  withTopDivider
                >
                  <OptionChipGroup
                    options={[
                      {
                        key: "true",
                        label: t("setting_foolCanDieToOtherKills_true"),
                        active:
                          setup.settings?.foolCanDieToOtherKills !== false,
                        onPress: () =>
                          updateGameSettings({
                            foolCanDieToOtherKills: true,
                          }),
                      },
                      {
                        key: "false",
                        label: t("setting_foolCanDieToOtherKills_false"),
                        active:
                          setup.settings?.foolCanDieToOtherKills === false,
                        onPress: () =>
                          updateGameSettings({
                            foolCanDieToOtherKills: false,
                          }),
                      },
                    ]}
                  />
                </SubSettingBlock>
              )}
            </View>
          </SettingRow>
        )}

        {/* Topic 4: Timers */}
        {isSettingVisible("discussionTimer", setup.roleQuantities) && (
          <SettingRow
            title={t("settingsGroupTimers")}
            description={t("settingsGroupTimersDesc")}
            valuePreview={timerPreview}
            icon="timer"
            collapsible
            expanded={openGroups.timers}
            onToggleExpand={() => toggleGroup("timers")}
            pageMode={STORYBOOK_MODES.DAY}
          >
            <SubSettingBlock
              title={t("setting_discussionTimer")}
              description={t("setting_discussionTimer_desc")}
            >
              <OptionChipGroup
                options={[
                  {
                    key: "none",
                    label: t("setting_discussionTimer_none"),
                    active: setup.settings?.discussionTimer === "none",
                    onPress: () =>
                      updateGameSettings({ discussionTimer: "none" }),
                  },
                  {
                    key: "60",
                    label: t("setting_discussionTimer_60"),
                    active: setup.settings?.discussionTimer === 60,
                    onPress: () => updateGameSettings({ discussionTimer: 60 }),
                  },
                  {
                    key: "120",
                    label: t("setting_discussionTimer_120"),
                    active: setup.settings?.discussionTimer === 120,
                    onPress: () => updateGameSettings({ discussionTimer: 120 }),
                  },
                  {
                    key: "180",
                    label: t("setting_discussionTimer_180"),
                    active: setup.settings?.discussionTimer === 180,
                    onPress: () => updateGameSettings({ discussionTimer: 180 }),
                  },
                  {
                    key: "300",
                    label: t("setting_discussionTimer_300"),
                    active: setup.settings?.discussionTimer === 300,
                    onPress: () => updateGameSettings({ discussionTimer: 300 }),
                  },
                ]}
              />
            </SubSettingBlock>
          </SettingRow>
        )}
      </ScrollView>

      {/* Sticky Footer: Errors right next to ONE clear Start Game Wax-Seal button */}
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
        {Boolean(footerErrors) && (
          <Banner
            variant="error"
            tornEdge={false}
            title={t("fixBeforeStarting")}
            message={footerErrors}
            pageMode={STORYBOOK_MODES.DAY}
          />
        )}

        <SealButton
          label={t("startGame")}
          icon="swords"
          showSeal={canStartGame}
          onPress={handleStartGame}
          disabled={!canStartGame}
          variant="primary"
          size="large"
          pageMode={STORYBOOK_MODES.DAY}
        />
      </View>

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

      <Dialog
        visible={resetConfirmVisible}
        destructive
        title={t("resetSettingsConfirmTitle")}
        body={t("resetSettingsConfirmBody")}
        confirmLabel={t("reset")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          resetGameSettings();
          setResetConfirmVisible(false);
        }}
        onCancel={() => setResetConfirmVisible(false)}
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
  summaryMetaRow: {
    flexWrap: "wrap",
    alignItems: "center",
  },
  rulesHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  chipsWrap: {
    flexWrap: "wrap",
    alignItems: "center",
  },
  chipBtn: {
    alignItems: "center",
    justifyContent: "center",
    maxWidth: "100%",
    flexShrink: 1,
  },
  winOptionCard: {
    width: "100%",
  },
  winOptionHeader: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  potionRow: {
    alignItems: "center",
  },
  miniStepBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  potionCount: {
    minWidth: 28,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  footer: {
    width: "100%",
  },
});
