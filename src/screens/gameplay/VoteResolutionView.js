import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import { Banner, ChapterTitle, SealButton, StatusChip } from "../../components/storybook";
import { getVisibleDaybreakAnnouncements } from "../../game/engine/PlayerViewFilter";
import { getActualTeam } from "../../game/engine/roleRegistry";
import { TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";

const { CornerFlourish } = ORNAMENTS;

export default function VoteResolutionView({
  gameState,
  onProceedToNextNight,
  onProceedToHangmanBonusVote,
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
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, localize } = useI18n();

  const { dayResults, nightNumber } = gameState;
  const eliminatedPlayer = gameState.players.find(
    (p) => p.id === dayResults?.eliminatedPlayerId,
  );
  const deaths = dayResults?.deaths || [];
  const { deathRoleReveal } = getVisibleDaybreakAnnouncements(gameState);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.lg,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Tribunal Verdict Header Plate */}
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
            gap: spacing.xs + 2,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
        </View>

        <View
          style={[
            styles.verdictCrest,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon
            name="scales"
            size={26}
            color={colors.goldOnSurface}
          />
        </View>

        <ChapterTitle
          kicker={t("tribunalVerdictKicker")}
          title={t("voteResolutionTitle") || "Vote Resolution"}
          size="chapter"
          align="center"
        />
      </View>

      {/* Verdict Outcome Card */}
      <View
        style={[
          styles.resultCard,
          elevation.card,
          {
            backgroundColor: eliminatedPlayer
              ? colors.semantic.error.bg
              : colors.goldSurface,
            borderColor: eliminatedPlayer
              ? colors.semantic.error.border
              : colors.goldLeaf,
            borderWidth: borders.hairline,
            borderRadius: radii.lg,
            padding: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View
          style={[
            styles.resultHeaderRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <View
            style={[
              styles.smallMedallion,
              {
                backgroundColor: colors.surface,
                borderColor: eliminatedPlayer
                  ? colors.semantic.error.border
                  : colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name={eliminatedPlayer ? "warning" : "shield"}
              size={18}
              color={
                eliminatedPlayer ? colors.semantic.error.icon : colors.goldInk
              }
            />
          </View>
          <Text
            style={[
              type.section,
              {
                color: eliminatedPlayer
                  ? colors.semantic.error.text
                  : colors.goldOnSurface,
                textAlign,
                flex: 1,
              },
            ]}
          >
            {eliminatedPlayer
              ? t("eliminatedByVillage", { name: eliminatedPlayer.name })
              : dayResults?.message || t("voteEndedInTie")}
          </Text>
        </View>

        {deaths.length > 0 && (
          <View style={{ gap: spacing.sm }}>
            {deaths.map((death) => {
              const fallenPlayer = gameState.players.find(
                (p) => p.id === death.playerId,
              );
              const roleDef = getRoleById(death.roleId || fallenPlayer?.roleId);
              const roleLabel = roleDef
                ? localize(roleDef.names)
                : death.roleId || "";
              const actualTeam = fallenPlayer
                ? getActualTeam(fallenPlayer)
                : roleDef?.team === TEAMS.WEREWOLF
                ? TEAMS.WEREWOLF
                : TEAMS.VILLAGE;
              const teamLabel =
                actualTeam === TEAMS.WEREWOLF
                  ? t("teamWerewolf")
                  : t("teamVillage");

              return (
                <View
                  key={death.playerId}
                  style={[
                    styles.deathRow,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: colors.surface,
                      borderColor: colors.semantic.error.border,
                      borderWidth: borders.hairline,
                      borderRadius: radii.md,
                      padding: spacing.md,
                      gap: spacing.sm + 2,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.smallMedallion,
                      {
                        backgroundColor: colors.semantic.error.bg,
                        borderColor: colors.semantic.error.border,
                        borderWidth: borders.hairline,
                      },
                    ]}
                  >
                    <StorybookIcon
                      name="swords"
                      size={16}
                      color={colors.semantic.error.icon}
                    />
                  </View>
                  <View style={styles.flexCopy}>
                    <Text
                      style={[
                        type.cardTitle,
                        { color: colors.inkPrimary, textAlign },
                      ]}
                    >
                      {death.playerName}
                    </Text>
                    <Text
                      style={[
                        type.helper,
                        { color: colors.semantic.error.text, textAlign },
                      ]}
                    >
                      {death.reason === "heartbreak"
                        ? t("diedOfHeartbreak", { name: death.playerName })
                        : death.reason === "hunter_shot"
                        ? t("diedOfHunter", { name: death.playerName })
                        : t("eliminatedByVillage", { name: death.playerName })}
                    </Text>
                    {deathRoleReveal === "role" && roleLabel ? (
                      <View style={{ marginTop: 4, alignSelf: "flex-start" }}>
                        <StatusChip
                          label={t("revealedRoleLabel", { role: roleLabel })}
                          tone={
                            actualTeam === TEAMS.WEREWOLF ? "danger" : "village"
                          }
                          icon={
                            actualTeam === TEAMS.WEREWOLF ? "wolf" : "shield"
                          }
                        />
                      </View>
                    ) : deathRoleReveal === "allegiance" ? (
                      <View style={{ marginTop: 4, alignSelf: "flex-start" }}>
                        <StatusChip
                          label={t("revealedAllegianceLabel", {
                            team: teamLabel,
                          })}
                          tone={
                            actualTeam === TEAMS.WEREWOLF ? "danger" : "village"
                          }
                          icon={
                            actualTeam === TEAMS.WEREWOLF ? "wolf" : "shield"
                          }
                        />
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </View>

      {Boolean(dayResults?.lynchPreventedBy === "guardianAngel") && (
        <Banner
          variant="info"
          message={t("guardianAngelLynchSaved")}
          tornEdge={false}
        />
      )}

      {Boolean(dayResults?.foolRevealed) && (
        <Banner
          variant="warning"
          message={t("foolRevealedBanner", {
            name:
              gameState.players.find((p) => p.id === dayResults.foolPlayerId)
                ?.name || t("player"),
          })}
          tornEdge={false}
        />
      )}

      {Boolean(dayResults?.hangmanExtraVoteTriggered) && (
        <Banner
          variant="info"
          message={t("hangmanBonusVoteBanner")}
          tornEdge={false}
        />
      )}

      {Boolean(dayResults?.ravenBonusTargetName) && (
        <Banner
          variant="info"
          message={t("ravenVoteBonusLabel", {
            name: dayResults.ravenBonusTargetName,
          })}
          tornEdge={false}
        />
      )}

      {/* Vote Breakdown */}
      {gameState.votes && Object.keys(gameState.votes).length > 0 && (
        <View
          style={[
            styles.resultCard,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.md,
              gap: spacing.xs + 2,
            },
          ]}
        >
          <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
            {t("voteBreakdownTitle")}
          </Text>
          {Object.entries(gameState.votes).map(([voterId, targetId]) => {
            const voter = gameState.players.find((p) => p.id === voterId);
            const target = gameState.players.find((p) => p.id === targetId);
            return (
              <Text
                key={voterId}
                style={[type.helper, { color: colors.inkSecondary, textAlign }]}
              >
                {voter?.name || voterId} →{" "}
                {targetId === "abstain"
                  ? t("abstain")
                  : target?.name || targetId}
              </Text>
            );
          })}
        </View>
      )}

      {Boolean(gameState.hangmanExtraVotePending && onProceedToHangmanBonusVote) ? (
        <SealButton
          label={t("hangmanStartBonusVote")}
          icon="scales"
          showSeal
          onPress={onProceedToHangmanBonusVote}
          variant="primary"
          size="large"
          style={styles.proceedButton}
        />
      ) : (
        <SealButton
          label={t("proceedToNextNight", { number: (nightNumber || 1) + 1 })}
          icon="moon"
          showSeal
          onPress={onProceedToNextNight}
          variant="primary"
          size="large"
          style={styles.proceedButton}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerCard: {
    width: "100%",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  verdictCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  resultCard: {
    width: "100%",
  },
  resultHeaderRow: {
    alignItems: "center",
  },
  smallMedallion: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  deathRow: {
    alignItems: "center",
  },
  flexCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  proceedButton: {
    width: "100%",
  },
});
