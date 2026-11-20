import React, { memo, useCallback, useMemo, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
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
  CATEGORIES,
  FALLBACK_ROLE,
  MAYOR_ROLE,
  getRoleById,
} from "../data/roles";
import { countAssignedRoles } from "../game/distribution";
import { ASSIGNMENT_MODES } from "../game/validation";
import { GAME_MODES } from "../game/engine/constants";
import { checkInitialComposition } from "../game/engine/WinCondition";
import {
  WOLF_WIN_CONDITION_OPTIONS,
  normalizeWolfWinCondition,
} from "../game/engine/winConditionConfig";
import {
  MAYOR_OPTIONS,
  isSettingVisible,
  validateGameSettings,
  isSettingsDefault,
} from "../game/settings";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import ParchmentBanner from "../components/ParchmentBanner";
import IconButton from "../components/IconButton";
import ConfirmDialog from "../components/ConfirmDialog";
import SetupStepIndicator from "../components/SetupStepIndicator";

const SummaryLine = memo(function SummaryLine({ label, value, colors, isRTL, highlight }) {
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
});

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

export default function GameSetupSettingsScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    updateGameSettings,
    resetGameSettings,
    setWitchPotionQuantity,
    startDistribution,
    startManualDistribution,
  } = useGame();

  const [leaveVisible, setLeaveVisible] = useState(false);
  const [resetConfirmVisible, setResetConfirmVisible] = useState(false);
  const startLockRef = useRef(false);

  // Derive complete configured role pool from Screen 1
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

  // Validate pre-game settings & roster composition against chosen win condition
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

  const renderOptionChip = (label, active, onPress) => (
    <Pressable
      key={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chipBtn,
        {
          backgroundColor: active ? "#231C11" : colors.surface,
          borderColor: active ? colors.primary : colors.border,
        },
        active && gothicElevation.goldGlow,
        pressed && { opacity: 0.8 },
      ]}
    >
      <Text
        style={[
          styles.chipBtnText,
          type.caption,
          {
            color: active ? "#FDE68A" : colors.textSecondary,
            fontWeight: active ? "900" : "600",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );

  return (
    <ScreenContainer>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Bar with Back and Home buttons */}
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
        <SetupStepIndicator currentStep={3} totalSteps={3} />

        {/* Screen Title Header */}
        <View style={styles.headerBlock}>
          <Text
            style={[
              styles.kicker,
              type.gothicKicker,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("step3Title").toUpperCase()}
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
            {t("step3Title").toUpperCase()}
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
            {t("step3Subtitle")}
          </Text>
        </View>

        {/* 1. Complete Game Summary Card */}
        <StageDivider
          icon="scroll"
          title={t("gameSummary")}
          accent="gold"
          isRTL={isRTL}
        />
        <GothicCard variant="gold" hasCorners style={styles.summaryCard}>
          <SummaryLine
            label={t("numberOfPlayers")}
            value={String(setup.playerCount)}
            colors={colors}
            isRTL={isRTL}
            highlight
          />
          <SummaryLine
            label={t("gameMode")}
            value={
              setup.gameMode === GAME_MODES.PASS_AND_PLAY
                ? t("modePassAndPlay")
                : t("modeNarrator")
            }
            colors={colors}
            isRTL={isRTL}
          />
          <SummaryLine
            label={t("mayorOption")}
            value={
              setup.mayorOption === MAYOR_OPTIONS.ROLE
                ? t("mayorOptionRole")
                : t("mayorOptionElected")
            }
            colors={colors}
            isRTL={isRTL}
          />
          <SummaryLine
            label={t("roleAssignment")}
            value={
              setup.assignmentMode === ASSIGNMENT_MODES.MANUAL
                ? t("manualAssignment")
                : t("randomAssignment")
            }
            colors={colors}
            isRTL={isRTL}
          />
          <SummaryLine
            label={t("playerNamesMode")}
            value={
              setup.collectPlayerNames
                ? t("namesEnteredBefore")
                : t("namesEnteredPassing")
            }
            colors={colors}
            isRTL={isRTL}
          />

          <View style={styles.summaryDivider} />

          <Text
            style={[
              styles.rosterKicker,
              type.caption,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            ◈ {t("selectedRoles").toUpperCase()} ◈
          </Text>
          <View
            style={[
              styles.rolesChipsWrap,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            {poolRolesList.map(({ role, quantity }) => (
              <View
                key={role.id}
                style={[
                  styles.rolePill,
                  {
                    borderColor:
                      role.category === "werewolf"
                        ? "rgba(224, 79, 75, 0.5)"
                        : "rgba(212, 175, 55, 0.4)",
                    backgroundColor:
                      role.category === "werewolf" ? "#261216" : "#1B1710",
                  },
                ]}
              >
                <Text
                  style={[
                    styles.rolePillText,
                    type.caption,
                    {
                      color:
                        role.category === "werewolf" ? "#F08C89" : "#FDE68A",
                    },
                  ]}
                >
                  {localize(role.names)} ×{quantity}
                </Text>
              </View>
            ))}
          </View>
        </GothicCard>

        {/* 2. Pre-Game Settings Header */}
        <StageDivider
          icon="swords"
          title={t("preGameSettings")}
          accent="gold"
          isRTL={isRTL}
        />

        {/* Pre-Game Settings Actions */}
        <View
          style={[
            styles.settingsActionsRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GameButton
            label={t("resetSettingsToDefault")}
            onPress={() => setResetConfirmVisible(true)}
            disabled={isSettingsDefault(setup.settings, setup)}
            variant="iron"
            size="compact"
          />
        </View>

        {/* Setting: Werewolf Win Condition (3 Options, Option 1 Default) */}
        {isSettingVisible("wolfWinCondition", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <View
              style={[
                styles.settingHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text
                style={[
                  styles.settingTitle,
                  type.card,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("setting_werewolfWinCondition")}
              </Text>
            </View>
            <Text
              style={[
                styles.settingDesc,
                type.helper,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("setting_werewolfWinCondition_desc")}
            </Text>
            <View style={styles.winConditionList}>
              {WOLF_WIN_CONDITION_OPTIONS.map((opt) => {
                const active = selectedWolfWinCondition === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    testID={`wolf-win-option-${opt.id}`}
                    onPress={() => updateGameSettings({ wolfWinCondition: opt.id })}
                    style={({ pressed }) => [
                      styles.winConditionOption,
                      {
                        backgroundColor: active ? "#231C11" : colors.surface,
                        borderColor: active ? colors.primary : colors.border,
                      },
                      active && gothicElevation.goldGlow,
                      pressed && { opacity: 0.85 },
                    ]}
                  >
                    <View
                      style={[
                        styles.winConditionHeaderRow,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <Text
                        style={[
                          styles.winConditionTitle,
                          type.caption,
                          {
                            color: active ? "#FDE68A" : colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {t(opt.titleKey)}
                      </Text>
                      {opt.isDefault && (
                        <View style={styles.defaultBadge}>
                          <Text style={styles.defaultBadgeText}>
                            {t("defaultBadge")}
                          </Text>
                        </View>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.winConditionDesc,
                        type.helper,
                        {
                          color: colors.textSecondary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {t(opt.descKey)}
                    </Text>
                    <Text
                      style={[
                        styles.winConditionExample,
                        type.caption,
                        {
                          color: active ? "#E5C158" : colors.textMuted || colors.textSecondary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {t(opt.exampleKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </GothicCard>
        )}

        {/* Setting: Raven's Nap Timing (REQUIRED IF RAVEN PRESENT) */}
        {isSettingVisible("ravenNapTiming", setup.roleQuantities) && (
          <GothicCard
            variant={!setup.settings?.ravenNapTiming ? "crimson" : "iron"}
            style={styles.settingCard}
          >
            <View
              style={[
                styles.settingHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
                {t("setting_ravenNapTiming")}
              </Text>
              <View style={styles.requiredBadge}>
                <Text style={styles.requiredBadgeText}>
                  * {t("requiredSettingBadge")}
                </Text>
              </View>
            </View>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_ravenNapTiming_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_ravenNapTiming_before_votes"),
                setup.settings?.ravenNapTiming === "before_votes",
                () => updateGameSettings({ ravenNapTiming: "before_votes" }),
              )}
              {renderOptionChip(
                t("setting_ravenNapTiming_after_votes"),
                setup.settings?.ravenNapTiming === "after_votes",
                () => updateGameSettings({ ravenNapTiming: "after_votes" }),
              )}
            </View>
            {!setup.settings?.ravenNapTiming && (
              <Text style={styles.inlineSettingError}>
                • {t("errorRavenNapRequired")}
              </Text>
            )}
          </GothicCard>
        )}

        {/* Setting: Role Reveal on Death */}
        {isSettingVisible("deathRoleReveal", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_deathRoleReveal")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_deathRoleReveal_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_deathRoleReveal_none"),
                setup.settings?.deathRoleReveal === "none",
                () => updateGameSettings({ deathRoleReveal: "none" }),
              )}
              {renderOptionChip(
                t("setting_deathRoleReveal_role"),
                setup.settings?.deathRoleReveal === "role",
                () => updateGameSettings({ deathRoleReveal: "role" }),
              )}
              {renderOptionChip(
                t("setting_deathRoleReveal_allegiance"),
                setup.settings?.deathRoleReveal === "allegiance",
                () => updateGameSettings({ deathRoleReveal: "allegiance" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Vote Tie Policy */}
        {isSettingVisible("voteTiePolicy", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_voteTiePolicy")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_voteTiePolicy_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_voteTiePolicy_no_elimination"),
                setup.settings?.voteTiePolicy === "no_elimination",
                () => updateGameSettings({ voteTiePolicy: "no_elimination" }),
              )}
              {renderOptionChip(
                t("setting_voteTiePolicy_revote"),
                setup.settings?.voteTiePolicy === "revote",
                () => updateGameSettings({ voteTiePolicy: "revote" }),
              )}
              {renderOptionChip(
                t("setting_voteTiePolicy_random"),
                setup.settings?.voteTiePolicy === "random",
                () => updateGameSettings({ voteTiePolicy: "random" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Werewolves Can Target Own Team */}
        {isSettingVisible("wolvesCanTargetOwnTeam", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_wolvesCanTargetOwnTeam")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_wolvesCanTargetOwnTeam_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_wolvesCanTargetOwnTeam_yes"),
                setup.settings?.wolvesCanTargetOwnTeam === true,
                () => updateGameSettings({ wolvesCanTargetOwnTeam: true }),
              )}
              {renderOptionChip(
                t("setting_wolvesCanTargetOwnTeam_no"),
                setup.settings?.wolvesCanTargetOwnTeam === false,
                () => updateGameSettings({ wolvesCanTargetOwnTeam: false }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Witch Victim Info */}
        {isSettingVisible("witchVictimInfo", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_witchVictimInfo")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_witchVictimInfo_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_witchVictimInfo_full"),
                setup.settings?.witchVictimInfo === "full",
                () => updateGameSettings({ witchVictimInfo: "full" }),
              )}
              {renderOptionChip(
                t("setting_witchVictimInfo_partial"),
                setup.settings?.witchVictimInfo === "partial",
                () => updateGameSettings({ witchVictimInfo: "partial" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Witch Potions (Healing & Poison) */}
        {isSettingVisible("witchPotions", setup.roleQuantities) && (
          <GothicCard variant="gold" style={styles.settingCard}>
            <View
              style={[
                styles.potionHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="potion" size={26} medallion variant="emerald" />
              <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
                {t("witchConfiguration")}
              </Text>
            </View>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_witchPotions_desc")}
            </Text>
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
                <Text style={[styles.potionLabel, { color: colors.textPrimary }]}>
                  {label}
                </Text>
                <IconButton
                  label="–"
                  onPress={() => setWitchPotionQuantity(key, Math.max(0, setup[key] - 1))}
                  disabled={!setup[key]}
                />
                <Text style={[styles.potionCount, { color: "#FDE68A" }]}>
                  {setup[key]}
                </Text>
                <IconButton
                  label="+"
                  variant="gold"
                  onPress={() => setWitchPotionQuantity(key, Math.min(5, setup[key] + 1))}
                  disabled={setup[key] >= 5}
                />
              </View>
            ))}
          </GothicCard>
        )}

        {/* Setting: Three-Faced Potions */}
        {isSettingVisible("threeFacedPotions", setup.roleQuantities) && (
          <GothicCard variant="gold" style={styles.settingCard}>
            <View
              style={[
                styles.potionHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="potion" size={26} medallion variant="emerald" />
              <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
                {t("setting_threeFacedPotions")}
              </Text>
            </View>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_threeFacedPotions_desc")}
            </Text>
            {[
              ["threeFacedHealingPotions", t("healingPotions"), "potion"],
              ["threeFacedPoisonPotions", t("poisonPotions"), "skull"],
            ].map(([key, label, iconName]) => {
              const currentVal = setup.settings?.[key] ?? 1;
              return (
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
                  <Text style={[styles.potionLabel, { color: colors.textPrimary }]}>
                    {label}
                  </Text>
                  <IconButton
                    label="–"
                    onPress={() =>
                      updateGameSettings({
                        [key]: Math.max(0, currentVal - 1),
                      })
                    }
                    disabled={currentVal <= 0}
                  />
                  <Text style={[styles.potionCount, { color: "#FDE68A" }]}>
                    {currentVal}
                  </Text>
                  <IconButton
                    label="+"
                    variant="gold"
                    onPress={() =>
                      updateGameSettings({
                        [key]: Math.min(5, currentVal + 1),
                      })
                    }
                    disabled={currentVal >= 5}
                  />
                </View>
              );
            })}
          </GothicCard>
        )}

        {/* Setting: Seer Result Announcement */}
        {isSettingVisible("seerResultAnnouncement", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_seerResultAnnouncement")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_seerResultAnnouncement_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_seerResultAnnouncement_announced"),
                setup.settings?.seerResultAnnouncement === "announced",
                () => updateGameSettings({ seerResultAnnouncement: "announced" }),
              )}
              {renderOptionChip(
                t("setting_seerResultAnnouncement_only_seer"),
                setup.settings?.seerResultAnnouncement === "only_seer",
                () => updateGameSettings({ seerResultAnnouncement: "only_seer" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Fox Result Announcement */}
        {isSettingVisible("foxResultAnnouncement", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_foxResultAnnouncement")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_foxResultAnnouncement_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_foxResultAnnouncement_announced"),
                setup.settings?.foxResultAnnouncement === "announced",
                () => updateGameSettings({ foxResultAnnouncement: "announced" }),
              )}
              {renderOptionChip(
                t("setting_foxResultAnnouncement_only_fox"),
                setup.settings?.foxResultAnnouncement === "only_fox",
                () => updateGameSettings({ foxResultAnnouncement: "only_fox" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Bear Warning Announcement */}
        {isSettingVisible("bearWarningAnnouncement", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_bearWarningAnnouncement")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_bearWarningAnnouncement_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_bearWarningAnnouncement_announced"),
                setup.settings?.bearWarningAnnouncement === "announced",
                () => updateGameSettings({ bearWarningAnnouncement: "announced" }),
              )}
              {renderOptionChip(
                t("setting_bearWarningAnnouncement_only_bear"),
                setup.settings?.bearWarningAnnouncement === "only_bear",
                () => updateGameSettings({ bearWarningAnnouncement: "only_bear" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Mystic Wolf Reveal Announcement */}
        {isSettingVisible("mysticWolfRevealAnnouncement", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_mysticWolfRevealAnnouncement")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_mysticWolfRevealAnnouncement_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_mysticWolfRevealAnnouncement_announced"),
                setup.settings?.mysticWolfRevealAnnouncement === "announced",
                () =>
                  updateGameSettings({
                    mysticWolfRevealAnnouncement: "announced",
                  }),
              )}
              {renderOptionChip(
                t("setting_mysticWolfRevealAnnouncement_only_mystic_wolf"),
                setup.settings?.mysticWolfRevealAnnouncement === "only_mystic_wolf",
                () =>
                  updateGameSettings({
                    mysticWolfRevealAnnouncement: "only_mystic_wolf",
                  }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Priest + Alpha Wolf Interaction */}
        {isSettingVisible("priestAlphaInteraction", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_priestAlphaInteraction")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_priestAlphaInteraction_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_priestAlphaInteraction_target_dies"),
                setup.settings?.priestAlphaInteraction === "target_dies",
                () => updateGameSettings({ priestAlphaInteraction: "target_dies" }),
              )}
              {renderOptionChip(
                t("setting_priestAlphaInteraction_target_wolf"),
                setup.settings?.priestAlphaInteraction === "target_wolf",
                () => updateGameSettings({ priestAlphaInteraction: "target_wolf" }),
              )}
            </View>
          </GothicCard>
        )}

        {/* Setting: Discussion Timer */}
        {isSettingVisible("discussionTimer", setup.roleQuantities) && (
          <GothicCard variant="iron" style={styles.settingCard}>
            <Text style={[styles.settingTitle, type.card, { color: colors.textPrimary }]}>
              {t("setting_discussionTimer")}
            </Text>
            <Text style={[styles.settingDesc, type.helper, { color: colors.textSecondary }]}>
              {t("setting_discussionTimer_desc")}
            </Text>
            <View
              style={[
                styles.chipsContainer,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {renderOptionChip(
                t("setting_discussionTimer_none"),
                setup.settings?.discussionTimer === "none",
                () => updateGameSettings({ discussionTimer: "none" }),
              )}
              {renderOptionChip(
                t("setting_discussionTimer_60"),
                setup.settings?.discussionTimer === 60,
                () => updateGameSettings({ discussionTimer: 60 }),
              )}
              {renderOptionChip(
                t("setting_discussionTimer_120"),
                setup.settings?.discussionTimer === 120,
                () => updateGameSettings({ discussionTimer: 120 }),
              )}
              {renderOptionChip(
                t("setting_discussionTimer_180"),
                setup.settings?.discussionTimer === 180,
                () => updateGameSettings({ discussionTimer: 180 }),
              )}
              {renderOptionChip(
                t("setting_discussionTimer_300"),
                setup.settings?.discussionTimer === 300,
                () => updateGameSettings({ discussionTimer: 300 }),
              )}
            </View>
          </GothicCard>
        )}

        <View style={{ height: 20 }} />
      </ScrollView>

      {/* Sticky Footer with Start Game & Back Button */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: "rgba(150, 115, 65, 0.3)",
          },
        ]}
      >
        {(!settingsValidation.valid || !compositionCheck.valid) && (
          <View
            style={[
              styles.footerWarningBox,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GothicIcon name="warning" size={18} color="#F08C89" />
            <View style={{ flex: 1 }}>
              {!compositionCheck.valid && (
                <Text
                  style={[
                    styles.footerWarningText,
                    { textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  •{" "}
                  {compositionCheck.code === "NO_WEREWOLF"
                    ? t("errorNoWerewolf")
                    : t("errorWolvesAlreadyWin", {
                        werewolfCount: rosterTeamCounts.werewolfCount,
                        villagerCount: rosterTeamCounts.villagerCount,
                      })}
                </Text>
              )}
              {settingsValidation.errors.map((err) => (
                <Text
                  key={err.code}
                  style={[
                    styles.footerWarningText,
                    { textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  • {t("errorRavenNapRequired")}
                </Text>
              ))}
            </View>
          </View>
        )}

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
            label={`⚔️ ${t("startGame").toUpperCase()}`}
            icon={canStartGame ? "swords" : undefined}
            onPress={handleStartGame}
            disabled={!canStartGame}
            variant={canStartGame ? "crimson" : "iron"}
            size="large"
            hasOrnaments={true}
            style={{ flex: 2 }}
          />
        </View>
      </View>

      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          navigation.navigate("Main");
        }}
        onCancel={() => setLeaveVisible(false)}
      />

      <ConfirmDialog
        visible={resetConfirmVisible}
        title={t("resetSettingsConfirmTitle")}
        body={t("resetSettingsConfirmBody")}
        confirmLabel={t("reset")}
        cancelLabel={t("cancel")}
        destructive
        onConfirm={() => {
          resetGameSettings();
          setResetConfirmVisible(false);
        }}
        onCancel={() => setResetConfirmVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: 120,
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
  summaryCard: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  summaryLine: {
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
  },
  summaryDivider: {
    height: 1,
    backgroundColor: "rgba(212, 175, 55, 0.25)",
    marginVertical: spacing.sm,
  },
  rosterKicker: {
    fontWeight: "900",
    letterSpacing: 1,
    marginBottom: 6,
  },
  rolesChipsWrap: {
    flexWrap: "wrap",
    gap: 6,
  },
  rolePill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  settingsActionsRow: {
    justifyContent: "flex-end",
    marginBottom: spacing.sm,
  },
  settingCard: {
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  settingHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
    gap: 8,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: "800",
    flex: 1,
  },
  requiredBadge: {
    backgroundColor: "rgba(224, 79, 75, 0.25)",
    borderColor: "#E04F4B",
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  requiredBadgeText: {
    color: "#F08C89",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  settingDesc: {
    marginBottom: spacing.sm,
    fontSize: 12,
    lineHeight: 16,
  },
  chipsContainer: {
    flexWrap: "wrap",
    gap: 8,
  },
  chipBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.sm,
    borderWidth: 1.2,
  },
  chipBtnText: {
    fontSize: 12,
  },
  winConditionList: {
    gap: 8,
  },
  winConditionOption: {
    borderWidth: 1.2,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    gap: 3,
  },
  winConditionHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  winConditionTitle: {
    fontSize: 13,
    fontWeight: "900",
    flex: 1,
  },
  defaultBadge: {
    backgroundColor: "rgba(212, 175, 55, 0.18)",
    borderColor: "rgba(212, 175, 55, 0.55)",
    borderWidth: 1,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  defaultBadgeText: {
    color: "#FDE68A",
    fontSize: 10,
    fontWeight: "800",
  },
  winConditionDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  winConditionExample: {
    fontSize: 11,
    lineHeight: 15,
    fontStyle: "italic",
  },
  inlineSettingError: {
    color: "#F08C89",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 6,
  },
  potionHeaderRow: {
    alignItems: "center",
    gap: 8,
    marginBottom: 4,
  },
  potionRow: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 4,
  },
  potionLabel: {
    flex: 1,
    fontSize: 13,
    fontWeight: "700",
  },
  potionCount: {
    fontSize: 16,
    fontWeight: "900",
    width: 24,
    textAlign: "center",
  },
  footer: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: 8,
  },
  footerWarningBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(185, 43, 39, 0.2)",
    borderWidth: 1,
    borderColor: "#E04F4B",
    borderRadius: radii.sm,
    padding: spacing.xs,
    gap: 8,
  },
  footerWarningText: {
    color: "#F08C89",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 15,
  },
  footerButtonRow: {
    alignItems: "center",
    gap: 10,
  },
});
