import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { useTheme, spacing, getTypography, gothicBorders } from "../theme";
import { useI18n } from "../i18n";
import { getRoleById } from "../data/roles";
import { isPlayerWolfTeam } from "../game/engine/roleRegistry";
import {
  PHASE_1_NIGHT_ONE_ORDER,
  PHASE_2_EVERY_NIGHT_ORDER,
} from "../game/engine/NightOrder";
import { GAME_PHASES, NIGHT_ACTION_STATUS } from "../game/engine/constants";
import RoleCard from "./RoleCard";
import GothicCard from "./GothicCard";
import GothicIcon from "./GothicIcon";

function TimelineRow({
  roleId,
  index,
  status = "pending", // "active" | "done" | "skipped" | "pending"
  isThreeFacedActive = false,
  threeFacedPersona = null,
  showLittleGirlNotice = false,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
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
  let bg = colors.surface;
  let opacity = 1;

  if (isActive) {
    borderColor = colors.primary;
    bg = colors.selectedSurface || "rgba(212, 175, 55, 0.12)";
  } else if (isDone) {
    borderColor = "rgba(74, 222, 128, 0.35)";
    opacity = 0.8;
  } else if (isSkipped) {
    borderColor = colors.border;
    opacity = 0.45;
  } else if (isWolf) {
    borderColor = "rgba(224, 79, 75, 0.38)";
  }

  return (
    <View style={styles.rowWrapper}>
      <View
        style={[
          styles.row,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            backgroundColor: bg,
            borderColor,
            opacity,
          },
        ]}
      >
        <RoleCard
          role={role}
          width={64}
          showName={false}
          badge={`${index + 1}`}
        />
        <View style={styles.roleCopy}>
          <View
            style={[
              styles.nameRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Text
              style={[
                styles.roleName,
                type.card,
                {
                  color: isWolf ? "#F08C89" : colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {localize(role.names).toUpperCase()}
            </Text>

            {isActive && (
              <View
                style={[
                  styles.badgePill,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Text style={styles.badgePillText}>
                  {t("active").toUpperCase()}
                </Text>
              </View>
            )}

            {isDone && (
              <View
                style={[
                  styles.badgePill,
                  { backgroundColor: "rgba(74, 222, 128, 0.25)" },
                ]}
              >
                <Text
                  style={[
                    styles.badgePillText,
                    { color: "#4ADE80" },
                  ]}
                >
                  ✓ {t("completed").toUpperCase()}
                </Text>
              </View>
            )}

            {isSkipped && (
              <View
                style={[
                  styles.badgePill,
                  { backgroundColor: "rgba(160, 160, 160, 0.2)" },
                ]}
              >
                <Text
                  style={[
                    styles.badgePillText,
                    { color: colors.textSecondary },
                  ]}
                >
                  {t("skipped").toUpperCase()}
                </Text>
              </View>
            )}
          </View>

          {role.descriptions && (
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
          )}

          {isThreeFacedActive && (
            <View
              style={[
                styles.noteRow,
                {
                  backgroundColor: "rgba(212, 175, 55, 0.1)",
                  borderColor: "rgba(212, 175, 55, 0.3)",
                },
              ]}
            >
              <Text style={[styles.inlineNoteText, { color: colors.primary }]}>
                🎭 {t("threeFacedCycleNote")} ({threeFacedPersona?.toUpperCase()})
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
              backgroundColor: "rgba(224, 79, 75, 0.08)",
              borderColor: "rgba(224, 79, 75, 0.3)",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <GothicIcon name="eye" size={14} color="#F08C89" />
          <Text
            style={[
              styles.noticeText,
              type.caption,
              { color: "#F08C89", textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("littleGirlNote")}
          </Text>
        </View>
      )}
    </View>
  );
}

function TimelineGroup({ title, roleIds, getStatusForRole, isRTL, colors, type, livingThreeFacedPersona, hasLittleGirl }) {
  if (!roleIds.length) return null;
  return (
    <View style={styles.group}>
      <Text
        style={[
          styles.groupTitle,
          type.caption,
          { color: colors.primary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {title.toUpperCase()}
      </Text>
      {roleIds.map((roleId, index) => {
        const status = getStatusForRole ? getStatusForRole(roleId) : "pending";
        const isThreeFacedActive =
          livingThreeFacedPersona &&
          ((roleId === "doctor" && livingThreeFacedPersona === "doctor") ||
            (roleId === "seer" && livingThreeFacedPersona === "seer") ||
            (roleId === "witch" && livingThreeFacedPersona === "witch"));
        const showLittleGirlNotice =
          roleId === "werewolf" && hasLittleGirl;

        return (
          <TimelineRow
            key={roleId}
            roleId={roleId}
            index={index}
            status={status}
            isThreeFacedActive={Boolean(isThreeFacedActive)}
            threeFacedPersona={livingThreeFacedPersona}
            showLittleGirlNotice={Boolean(showLittleGirlNotice)}
          />
        );
      })}
    </View>
  );
}

export default function NightOrderTimeline({
  assignments = [],
  gameState = null,
  nightNumber = null,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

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
    gameState?.nightResolved || gameState?.nightCompleted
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

  // Status lookup function
  const getStatusForRole = (roleId) => {
    if (!gameState || !isNightActive) return "pending";

    // Find matching night action(s) recorded for this night (including Three-Faced slot)
    const matchingEntries = currentNightActions
      .map((action, idx) => ({ action, idx }))
      .filter(
        ({ action }) =>
          action.roleId === roleId ||
          (action.roleId === "threeFaced" && action.persona === roleId)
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
        const hasTFLiving = livingThreeFacedPersona === "witch" && (tfH > 0 || tfP > 0);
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
        idx < currentNightActionIndex
    );
    if (areAllDone) return "done";

    return "pending";
  };

  return (
    <GothicCard variant="dark" elevated style={styles.card}>
      {/* Title & Night Header */}
      <View
        style={[
          styles.titleRow,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <GothicIcon name="moon" size={24} medallion variant="gold" />
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { color: colors.primary, textAlign: isRTL ? "right" : "left" }]}>
            {t("nightOrder").toUpperCase()}
          </Text>
          <Text
            style={[
              type.caption,
              { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("nightPhaseLabel", { number: currentNight })} •{" "}
            {isNightOne ? t("phaseOneFirstNight") : t("phaseTwoEveryNight")}
          </Text>
        </View>
      </View>

      {/* Progress Strip (when gameplay is active) */}
      {isNightActive && (
        <View
          style={[
            styles.progressStrip,
            {
              backgroundColor: isSequenceComplete
                ? "rgba(74, 222, 128, 0.12)"
                : colors.surfaceElevated || "rgba(255, 255, 255, 0.04)",
              borderColor: isSequenceComplete
                ? "rgba(74, 222, 128, 0.4)"
                : colors.borderStrong,
            },
          ]}
        >
          {isSequenceComplete ? (
            <View style={styles.completeBanner}>
              <GothicIcon name="checkmark" size={18} color="#4ADE80" />
              <Text style={[styles.completeText, { color: "#4ADE80" }]}>
                {t("nightSequenceComplete").toUpperCase()}
              </Text>
            </View>
          ) : (
            <View style={styles.progressContent}>
              <View
                style={[
                  styles.progressRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
                  {t("currentAction")}:
                </Text>
                <Text style={[styles.progressValue, { color: colors.primary }]}>
                  {activeAction
                    ? (getRoleById(activeAction.roleId)
                        ? localize(getRoleById(activeAction.roleId).names)
                        : activeAction.roleId
                      ).toUpperCase()
                    : "-"}
                </Text>
              </View>

              {nextAction && (
                <View
                  style={[
                    styles.progressRow,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
                    {t("nextAction")}:
                  </Text>
                  <Text style={[styles.progressSubValue, { color: colors.textPrimary }]}>
                    {(getRoleById(nextAction.roleId)
                      ? localize(getRoleById(nextAction.roleId).names)
                      : nextAction.roleId
                    ).toUpperCase()}
                  </Text>
                </View>
              )}

              <View
                style={[
                  styles.progressRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
                  {t("completedActions")}:
                </Text>
                <Text style={[styles.progressSubValue, { color: colors.textSecondary }]}>
                  {Math.min(currentNightActionIndex, currentNightActions.length)} / {currentNightActions.length}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}

      {/* Phase I: First Night Only (Night 1 ONLY) */}
      {isNightOne && nightOneEligible.length > 0 && (
        <TimelineGroup
          title={t("phaseOneFirstNight")}
          roleIds={nightOneEligible}
          getStatusForRole={getStatusForRole}
          isRTL={isRTL}
          colors={colors}
          type={type}
          livingThreeFacedPersona={livingThreeFacedPersona}
          hasLittleGirl={hasLittleGirl}
        />
      )}

      {/* Phase II: Every Night (Night 1 & Night 2+) */}
      {everyNightEligible.length > 0 && (
        <TimelineGroup
          title={t("phaseTwoEveryNight")}
          roleIds={everyNightEligible}
          getStatusForRole={getStatusForRole}
          isRTL={isRTL}
          colors={colors}
          type={type}
          livingThreeFacedPersona={livingThreeFacedPersona}
          hasLittleGirl={hasLittleGirl}
        />
      )}

      {/* Informational Roles (Hunter & Raven) */}
      {(hasHunter || hasRaven) && (
        <View style={styles.passiveNotesSection}>
          {hasHunter && (
            <View
              style={[
                styles.noticeBox,
                {
                  backgroundColor: "rgba(212, 175, 55, 0.08)",
                  borderColor: "rgba(212, 175, 55, 0.25)",
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <GothicIcon name="target" size={14} color={colors.primary} />
              <Text
                style={[
                  styles.noticeText,
                  type.caption,
                  { color: colors.primary, textAlign: isRTL ? "right" : "left" },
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
                  backgroundColor: "rgba(100, 116, 139, 0.12)",
                  borderColor: "rgba(100, 116, 139, 0.3)",
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <GothicIcon name="scroll" size={14} color="#94A3B8" />
              <Text
                style={[
                  styles.noticeText,
                  type.caption,
                  { color: "#CBD5E1", textAlign: isRTL ? "right" : "left" },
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
          styles.hint,
          type.caption,
          { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
        ]}
      >
        {t("nightOrderHint")}
      </Text>
    </GothicCard>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  titleRow: {
    alignItems: "center",
    gap: 10,
    marginBottom: spacing.xs,
  },
  title: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  progressStrip: {
    marginVertical: spacing.sm,
    padding: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  completeBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 4,
  },
  completeText: {
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 1.1,
  },
  progressContent: {
    gap: 4,
  },
  progressRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  progressLabel: {
    fontSize: 12,
    fontWeight: "600",
  },
  progressValue: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 0.8,
  },
  progressSubValue: {
    fontSize: 12,
    fontWeight: "700",
  },
  group: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  groupTitle: {
    letterSpacing: 1.2,
    fontWeight: "800",
    marginBottom: spacing.xs,
  },
  rowWrapper: {
    gap: 4,
  },
  row: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  roleCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  nameRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  roleName: {
    fontWeight: "800",
    letterSpacing: 0.8,
    flexShrink: 1,
  },
  badgePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  badgePillText: {
    fontSize: 10,
    fontWeight: "900",
    color: "#1A1412",
    letterSpacing: 0.6,
  },
  roleDesc: {
    fontSize: 12,
    lineHeight: 16,
  },
  noteRow: {
    marginTop: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  inlineNoteText: {
    fontSize: 11,
    fontWeight: "700",
  },
  noticeBox: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: 4,
    borderWidth: 1,
    marginLeft: 68,
  },
  noticeText: {
    fontSize: 11,
    fontWeight: "600",
    flex: 1,
  },
  passiveNotesSection: {
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  hint: {
    marginTop: spacing.sm,
    fontWeight: "600",
    paddingHorizontal: 4,
  },
});
