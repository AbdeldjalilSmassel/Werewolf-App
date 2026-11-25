import React, { memo, useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import { isPlayerWolfTeam } from "../game/engine/roleRegistry";
import {
  PHASE_1_NIGHT_ONE_ORDER,
  PHASE_2_EVERY_NIGHT_ORDER,
} from "../game/engine/NightOrder";
import { GAME_PHASES, NIGHT_ACTION_STATUS } from "../game/engine/constants";
import { StorybookIcon } from "../assets";
import { StatusChip } from "./storybook";
import RoleCard from "./RoleCard";

const TimelineRow = memo(function TimelineRow({
  roleId,
  index,
  status = "pending", // "active" | "done" | "skipped" | "pending"
  isThreeFacedActive = false,
  threeFacedPersona = null,
  showLittleGirlNotice = false,
  pageMode = STORYBOOK_MODES.DAY,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode);
  const { t, localize } = useI18n();
  const role = getRoleById(roleId);
  if (!role) return null;

  const isWolf =
    role.category === "werewolf" ||
    role.category === "werewolves" ||
    role.faction === "werewolves" ||
    roleId === "werewolf";

  const isActive = status === "active";
  const isDone = status === "done";
  const isSkipped = status === "skipped";

  let borderColor = colors.border;
  let bg = colors.surfaceElevated;
  let opacity = 1;

  if (isActive) {
    borderColor = colors.goldLeaf;
    bg = colors.goldSurface;
  } else if (isDone) {
    borderColor = colors.semantic.success.border;
    opacity = 0.85;
  } else if (isSkipped) {
    borderColor = colors.border;
    opacity = 0.5;
  } else if (isWolf) {
    borderColor = colors.factions.werewolf.border;
  }

  return (
    <View style={[styles.rowWrapper, { gap: spacing.xs }]}>
      <View
        style={[
          styles.row,
          {
            flexDirection: rowDirection,
            backgroundColor: bg,
            borderColor,
            borderWidth: isActive ? borders.medium : borders.hairline,
            borderRadius: radii.md,
            paddingHorizontal: spacing.sm,
            paddingVertical: spacing.xs + 2,
            gap: spacing.sm + 2,
            opacity,
          },
        ]}
      >
        <RoleCard
          role={role}
          width={62}
          showName={false}
          badge={`${index + 1}`}
          pageMode={pageMode}
        />
        <View style={styles.roleCopy}>
          <View
            style={[
              styles.nameRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <Text
              style={[
                type.cardTitle,
                styles.roleName,
                {
                  color: isActive
                    ? colors.goldOnSurface
                    : isWolf
                    ? colors.factions.werewolfDanger.text
                    : colors.inkPrimary,
                  textAlign,
                },
              ]}
            >
              {localize(role.names)}
            </Text>

            {isActive && (
              <StatusChip
                label={t("active")}
                tone="village"
                icon="sparkles"
                pageMode={pageMode}
              />
            )}

            {isDone && (
              <StatusChip
                label={t("completed")}
                tone="success"
                icon="check"
                pageMode={pageMode}
              />
            )}

            {isSkipped && (
              <StatusChip
                label={t("skipped")}
                tone="muted"
                pageMode={pageMode}
              />
            )}
          </View>

          {role.descriptions && (
            <Text
              style={[
                type.helper,
                {
                  color: isActive ? colors.goldOnSurface : colors.inkSecondary,
                  textAlign,
                },
              ]}
              numberOfLines={2}
            >
              {localize(role.descriptions)}
            </Text>
          )}

          {isThreeFacedActive && (
            <View
              style={[
                styles.noteRow,
                {
                  flexDirection: rowDirection,
                  backgroundColor: colors.goldSurface,
                  borderColor: colors.goldLeaf,
                  borderWidth: borders.hairline,
                  borderRadius: radii.sm,
                  paddingHorizontal: spacing.xs + 2,
                  paddingVertical: 3,
                  marginTop: spacing.xs,
                  gap: spacing.xs,
                },
              ]}
            >
              <StorybookIcon
                name="sparkles"
                size={12}
                color={colors.goldOnSurface}
              />
              <Text
                style={[
                  type.caption,
                  { color: colors.goldOnSurface, textAlign, flex: 1 },
                ]}
              >
                {t("threeFacedCycleNote")} ({threeFacedPersona})
              </Text>
            </View>
          )}
        </View>
      </View>

      {showLittleGirlNotice && (
        <View
          style={[
            styles.noticeBox,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.factions.werewolfDanger.bg,
              borderColor: colors.factions.werewolfDanger.border,
              borderWidth: borders.hairline,
              borderRadius: radii.sm,
              paddingHorizontal: spacing.sm,
              paddingVertical: spacing.xs + 2,
              gap: spacing.xs + 2,
              marginLeft: isRTL ? 0 : spacing.md,
              marginRight: isRTL ? spacing.md : 0,
            },
          ]}
        >
          <StorybookIcon
            name="eye"
            size={14}
            color={colors.factions.werewolfDanger.text}
          />
          <Text
            style={[
              type.caption,
              styles.noticeText,
              { color: colors.factions.werewolfDanger.text, textAlign },
            ]}
          >
            {t("littleGirlNote")}
          </Text>
        </View>
      )}
    </View>
  );
});

function TimelineGroup({
  title,
  roleIds,
  getStatusForRole,
  colors,
  spacing,
  type,
  textAlign,
  livingThreeFacedPersona,
  hasLittleGirl,
  pageMode,
}) {
  if (!roleIds.length) return null;
  return (
    <View style={[styles.group, { gap: spacing.xs + 2, marginTop: spacing.sm }]}>
      <Text
        style={[
          type.kicker,
          { color: colors.goldInk, textAlign, marginBottom: spacing.xxs },
        ]}
      >
        {title}
      </Text>
      {roleIds.map((roleId, index) => {
        const status = getStatusForRole ? getStatusForRole(roleId) : "pending";
        const isThreeFacedActive =
          livingThreeFacedPersona &&
          ((roleId === "doctor" && livingThreeFacedPersona === "doctor") ||
            (roleId === "seer" && livingThreeFacedPersona === "seer") ||
            (roleId === "witch" && livingThreeFacedPersona === "witch"));
        const showLittleGirlNotice = roleId === "werewolf" && hasLittleGirl;

        return (
          <TimelineRow
            key={roleId}
            roleId={roleId}
            index={index}
            status={status}
            isThreeFacedActive={Boolean(isThreeFacedActive)}
            threeFacedPersona={livingThreeFacedPersona}
            showLittleGirlNotice={Boolean(showLittleGirlNotice)}
            pageMode={pageMode}
          />
        );
      })}
    </View>
  );
}

function NightOrderTimeline({
  assignments = [],
  gameState = null,
  nightNumber = null,
  pageMode = STORYBOOK_MODES.DAY,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(pageMode);
  const { t, localize, isRTL } = useI18n();
  const [expanded, setExpanded] = useState(true);

  // 1. Determine current night number
  const currentNight =
    typeof nightNumber === "number"
      ? nightNumber
      : gameState?.nightNumber ?? 1;

  const isNightOne = currentNight === 1;

  // 2. Aggregate active and living roles from players
  const playerList = gameState?.players || assignments || [];
  const activeRoleIds = new Set();
  const livingRoleIds = new Set();
  let hasWolfTeam = false;
  let hasLittleGirl = false;
  let hasHunter = false;
  let hasRaven = false;
  let hasThreeFaced = false;
  let isThreeFacedAlive = false;

  for (const p of playerList) {
    if (!p) continue;
    const roleId = p.roleId;
    if (roleId) {
      activeRoleIds.add(roleId);
      const isAlive = p.alive !== false;
      if (isAlive) {
        livingRoleIds.add(roleId);
      }
      if (p.secondaryRoleId) {
        activeRoleIds.add(p.secondaryRoleId);
        if (isAlive) livingRoleIds.add(p.secondaryRoleId);
      }
      if (Array.isArray(p.roles)) {
        p.roles.forEach((r) => {
          activeRoleIds.add(r);
          if (isAlive) livingRoleIds.add(r);
        });
      }
      if (roleId === "werewolf" || isPlayerWolfTeam(p)) {
        hasWolfTeam = true;
      }
      if (roleId === "littleGirl") hasLittleGirl = true;
      if (roleId === "hunter") hasHunter = true;
      if (roleId === "raven") hasRaven = true;
      if (roleId === "threeFaced") {
        hasThreeFaced = true;
        if (isAlive) isThreeFacedAlive = true;
      }
    }
  }

  // Three-Faced rotation persona: N1 Doctor, N2 Seer, N3 Witch
  const cycleIndex = Math.max(0, (currentNight || 1) - 1) % 3;
  const livingThreeFacedPersona = isThreeFacedAlive
    ? cycleIndex === 0
      ? "doctor"
      : cycleIndex === 1
      ? "seer"
      : "witch"
    : null;
  const activeThreeFacedSlot = hasThreeFaced
    ? cycleIndex === 0
      ? "doctor"
      : cycleIndex === 1
      ? "seer"
      : "witch"
    : null;

  // 3. Filter roles included in this game
  const nightOneEligible = isNightOne
    ? PHASE_1_NIGHT_ONE_ORDER.filter((id) => activeRoleIds.has(id))
    : [];

  const everyNightEligible = PHASE_2_EVERY_NIGHT_ORDER.filter((id) => {
    if (id === "werewolf") return hasWolfTeam;
    if (activeRoleIds.has(id)) return true;
    return Boolean(activeThreeFacedSlot && activeThreeFacedSlot === id);
  });

  if (!nightOneEligible.length && !everyNightEligible.length) {
    return null;
  }

  // 4. Progress and active state calculation
  const currentNightActions = gameState?.currentNightActions || [];
  const currentNightActionIndex = gameState?.currentNightActionIndex ?? 0;
  const isNightActive = Boolean(gameState && currentNightActions.length > 0);
  const isNightResolvedFlag = Boolean(
    gameState?.nightResolved || gameState?.nightCompleted,
  );
  const isNightActionPhase = gameState?.phase === GAME_PHASES.NIGHT_ACTION;
  const isSequenceComplete =
    isNightResolvedFlag ||
    (isNightActive && currentNightActionIndex >= currentNightActions.length);

  const activeAction =
    isNightActive && isNightActionPhase && !isSequenceComplete
      ? currentNightActions[currentNightActionIndex]
      : null;

  const nextAction =
    isNightActive &&
    isNightActionPhase &&
    !isSequenceComplete &&
    currentNightActionIndex + 1 < currentNightActions.length
      ? currentNightActions[currentNightActionIndex + 1]
      : null;

  const getStatusForRole = (roleId) => {
    if (!gameState || !isNightActive) return "pending";

    const matchingEntries = currentNightActions
      .map((action, idx) => ({ action, idx }))
      .filter(
        ({ action }) =>
          action.roleId === roleId ||
          (action.roleId === "threeFaced" && action.persona === roleId),
      );

    const isRoleAlive =
      roleId === "werewolf"
        ? playerList.some((p) => p.alive !== false && isPlayerWolfTeam(p))
        : livingRoleIds.has(roleId) ||
          Boolean(livingThreeFacedPersona && livingThreeFacedPersona === roleId);

    if (matchingEntries.length === 0) {
      if (!isRoleAlive) return "skipped";
      if (roleId === "witch") {
        const witchState = gameState.roleState?.witch;
        const h = witchState?.healingPotions ?? 1;
        const p = witchState?.poisonPotions ?? 1;
        const tfState = gameState.roleState?.threeFaced;
        const tfH = tfState?.healingPotions ?? 1;
        const tfP = tfState?.poisonPotions ?? 1;
        const hasWitchLiving = livingRoleIds.has("witch") && (h > 0 || p > 0);
        const hasTFLiving =
          livingThreeFacedPersona === "witch" && (tfH > 0 || tfP > 0);
        if (!hasWitchLiving && !hasTFLiving) return "skipped";
      }
      if (roleId === "fox") {
        const foxState = gameState.roleState?.fox;
        if ((foxState?.usesRemaining ?? 2) <= 0 || foxState?.powerLost) {
          return "skipped";
        }
      }
      if (roleId === "priest") {
        if (gameState.roleState?.priest?.holyWaterUsed) return "skipped";
      }
      return "skipped";
    }

    if (isSequenceComplete) {
      return "done";
    }

    if (!isNightActionPhase) {
      return "pending";
    }

    const isAnyActive = matchingEntries.some(({ action, idx }) => {
      const done =
        action.status === NIGHT_ACTION_STATUS.COMPLETED ||
        action.status === NIGHT_ACTION_STATUS.SKIPPED;
      return !done && idx === currentNightActionIndex;
    });
    if (isAnyActive) return "active";

    const areAllDone = matchingEntries.every(
      ({ action, idx }) =>
        action.status === NIGHT_ACTION_STATUS.COMPLETED ||
        action.status === NIGHT_ACTION_STATUS.SKIPPED ||
        idx < currentNightActionIndex,
    );
    if (areAllDone) return "done";

    return "pending";
  };

  return (
    <View
      style={[
        styles.card,
        elevation.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderStrong,
          borderWidth: borders.hairline,
          borderRadius: radii.lg,
          padding: spacing.md,
          marginBottom: spacing.xs,
        },
      ]}
    >
      {/* Collapsible Header */}
      <Pressable
        onPress={() => setExpanded((prev) => !prev)}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={t("nightOrder")}
        style={({ pressed }) => [
          styles.titleRow,
          {
            flexDirection: rowDirection,
            minHeight: spacing.touchMin,
            gap: spacing.sm + 2,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.iconMedallion,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon name="moon" size={18} color={colors.goldOnSurface} />
        </View>
        <View style={styles.titleCopy}>
          <Text style={[type.section, { color: colors.inkPrimary, textAlign }]}>
            {t("nightOrder")}
          </Text>
          <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
            {t("nightPhaseLabel", { number: currentNight })} ·{" "}
            {isNightOne ? t("phaseOneFirstNight") : t("phaseTwoEveryNight")}
          </Text>
        </View>
        <StorybookIcon
          name={expanded ? "chevronUp" : "chevronDown"}
          size={18}
          color={colors.goldInk}
        />
      </Pressable>

      {/* Progress Strip (when gameplay is active) */}
      {isNightActive && (
        <View
          style={[
            styles.progressStrip,
            {
              backgroundColor: isSequenceComplete
                ? colors.semantic.success.bg
                : colors.surfaceElevated,
              borderColor: isSequenceComplete
                ? colors.semantic.success.border
                : colors.border,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              marginTop: spacing.sm,
              padding: spacing.sm + 2,
            },
          ]}
        >
          {isSequenceComplete ? (
            <View
              style={[
                styles.completeBanner,
                { flexDirection: rowDirection, gap: spacing.xs + 2 },
              ]}
            >
              <StorybookIcon
                name="check"
                size={16}
                color={colors.semantic.success.icon}
              />
              <Text
                style={[
                  type.bodyStrong,
                  { color: colors.semantic.success.text },
                ]}
              >
                {t("nightSequenceComplete")}
              </Text>
            </View>
          ) : (
            <View style={{ gap: spacing.xs }}>
              <View
                style={[
                  styles.progressRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <Text style={[type.helper, { color: colors.inkSecondary }]}>
                  {t("currentAction")}:
                </Text>
                <Text style={[type.bodyStrong, { color: colors.goldInk }]}>
                  {activeAction
                    ? getRoleById(activeAction.roleId)
                      ? localize(getRoleById(activeAction.roleId).names)
                      : activeAction.roleId
                    : "—"}
                </Text>
              </View>

              {nextAction && (
                <View
                  style={[
                    styles.progressRow,
                    { flexDirection: rowDirection, gap: spacing.sm },
                  ]}
                >
                  <Text style={[type.helper, { color: colors.inkSecondary }]}>
                    {t("nextAction")}:
                  </Text>
                  <Text style={[type.bodyStrong, { color: colors.inkPrimary }]}>
                    {getRoleById(nextAction.roleId)
                      ? localize(getRoleById(nextAction.roleId).names)
                      : nextAction.roleId}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.progressRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <Text style={[type.helper, { color: colors.inkSecondary }]}>
                  {t("completedActions")}:
                </Text>
                <Text style={[type.helper, { color: colors.inkSecondary }]}>
                  {Math.min(currentNightActionIndex, currentNightActions.length)} /{" "}
                  {currentNightActions.length}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {expanded && (
        <>
          {/* Phase I: First Night Only (Night 1 ONLY) */}
          {isNightOne && nightOneEligible.length > 0 && (
            <TimelineGroup
              title={t("phaseOneFirstNight")}
              roleIds={nightOneEligible}
              getStatusForRole={getStatusForRole}
              colors={colors}
              spacing={spacing}
              type={type}
              textAlign={textAlign}
              livingThreeFacedPersona={livingThreeFacedPersona}
              hasLittleGirl={hasLittleGirl}
              pageMode={pageMode}
            />
          )}

          {/* Phase II: Every Night (Night 1 & Night 2+) */}
          {everyNightEligible.length > 0 && (
            <TimelineGroup
              title={t("phaseTwoEveryNight")}
              roleIds={everyNightEligible}
              getStatusForRole={getStatusForRole}
              colors={colors}
              spacing={spacing}
              type={type}
              textAlign={textAlign}
              livingThreeFacedPersona={livingThreeFacedPersona}
              hasLittleGirl={hasLittleGirl}
              pageMode={pageMode}
            />
          )}

          {/* Informational Roles (Hunter & Raven) */}
          {(hasHunter || hasRaven) && (
            <View style={{ marginTop: spacing.sm, gap: spacing.xs }}>
              {hasHunter && (
                <View
                  style={[
                    styles.noticeBox,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs + 2,
                      gap: spacing.xs + 2,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="swords"
                    size={14}
                    color={colors.goldOnSurface}
                  />
                  <Text
                    style={[
                      type.caption,
                      styles.noticeText,
                      { color: colors.goldOnSurface, textAlign },
                    ]}
                  >
                    {t("hunterNote")}
                  </Text>
                </View>
              )}

              {hasRaven && (
                <View
                  style={[
                    styles.noticeBox,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: colors.semantic.info.bg,
                      borderColor: colors.semantic.info.border,
                      borderWidth: borders.hairline,
                      borderRadius: radii.sm,
                      paddingHorizontal: spacing.sm,
                      paddingVertical: spacing.xs + 2,
                      gap: spacing.xs + 2,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="feather"
                    size={14}
                    color={colors.semantic.info.icon}
                  />
                  <Text
                    style={[
                      type.caption,
                      styles.noticeText,
                      { color: colors.semantic.info.text, textAlign },
                    ]}
                  >
                    {t("ravenNote")}
                  </Text>
                </View>
              )}
            </View>
          )}

          <Text
            style={[
              type.caption,
              {
                color: colors.inkMuted,
                textAlign,
                marginTop: spacing.sm,
              },
            ]}
          >
            {t("nightOrderHint")}
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: "100%",
  },
  titleRow: {
    alignItems: "center",
  },
  iconMedallion: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  titleCopy: {
    flex: 1,
    minWidth: 0,
  },
  progressStrip: {
    width: "100%",
  },
  completeBanner: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
  },
  progressRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  group: {
    width: "100%",
  },
  rowWrapper: {
    width: "100%",
  },
  row: {
    alignItems: "center",
  },
  roleCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameRow: {
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
  },
  roleName: {
    flexShrink: 1,
  },
  noteRow: {
    alignItems: "center",
  },
  noticeBox: {
    alignItems: "center",
  },
  noticeText: {
    flex: 1,
  },
});

export default memo(NightOrderTimeline);
