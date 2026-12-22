import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import {
  getPublicStatusesForPlayer,
  PLAYER_STATUS,
} from "../../game/engine/PlayerStatusSystem";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  Dialog,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
} from "../../components/storybook";
import NarratorTimer from "../../components/NarratorTimer";

const { CornerFlourish } = ORNAMENTS;

export default function DiscussionView({
  gameState,
  onProceedToVoting,
  onSkipDay1Vote = null,
  onRevealMayor = null,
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
  const { t } = useI18n();

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const dayNumber = gameState.dayNumber || gameState.nightNumber || 1;
  const [skipConfirmVisible, setSkipConfirmVisible] = useState(false);
  const canSkipDay1 =
    dayNumber === 1 &&
    Boolean(onSkipDay1Vote) &&
    ((gameState?.mayorOption || "elected") === "role" ||
      Boolean(gameState?.mayorPlayerId));
  const canRevealOption2Mayor = Boolean(
    onRevealMayor &&
      (gameState?.mayorOption || "elected") === "role" &&
      !gameState?.revealedMayorId &&
      livingPlayers.some((p) => p.roleId === "mayor"),
  );
  const revealedMayorPlayer =
    (gameState?.mayorOption || "elected") === "role" &&
    gameState?.revealedMayorId
      ? gameState.players.find((p) => p.id === gameState.revealedMayorId)
      : null;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Village Assembly Header Plate */}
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
            styles.bellCrest,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon
            name="sun"
            size={26}
            color={colors.goldOnSurface}
          />
        </View>

        <ChapterTitle
          kicker={t("discussionAssemblyKicker")}
          title={t("discussionTitle")}
          subtitle={t("discussionDaySubtitle", { number: dayNumber })}
          size="chapter"
          align="center"
        />

        <OrnamentDivider variant="vines" />

        <Text
          style={[
            type.body,
            styles.centered,
            { color: colors.inkSecondary, paddingHorizontal: spacing.xs },
          ]}
        >
          {t("discussionHint")}
        </Text>
      </View>

      {/* Discussion Radial Timer (wired to pre-game discussionTimer setting) */}
      <View style={styles.timerWrapper}>
        <NarratorTimer
          variant="radial"
          initialTotalSeconds={
            typeof gameState.settings?.discussionTimer === "number"
              ? gameState.settings.discussionTimer
              : null
          }
        />
      </View>

      {/* Living Participants Roster */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
          {t("alivePlayers")} ({livingPlayers.length})
        </Text>

        <View
          style={[
            styles.rosterGrid,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          {livingPlayers.map((player) => {
            const publicStatuses = getPublicStatusesForPlayer(player, gameState);
            const isRevealedMayor = publicStatuses.includes(
              PLAYER_STATUS.REVEALED_MAYOR,
            );
            const isElectedMayor = publicStatuses.includes(
              PLAYER_STATUS.ELECTED_MAYOR,
            );
            const isMayor = isRevealedMayor || isElectedMayor;
            const isSilenced = publicStatuses.includes(PLAYER_STATUS.SILENCED);
            const isMarked = publicStatuses.includes(PLAYER_STATUS.MARKED);

            const mayorLabel = isRevealedMayor
              ? t("statusRevealedMayor") || "Revealed Mayor (3x)"
              : isElectedMayor
              ? t("statusElectedMayor") || "Elected Mayor (2x)"
              : "";

            return (
              <View
                key={player.id}
                style={[
                  styles.playerChip,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: isMayor
                      ? colors.goldSurface
                      : isSilenced
                      ? colors.semantic.error.bg
                      : colors.surface,
                    borderColor: isMayor
                      ? colors.goldLeaf
                      : isSilenced || isMarked
                      ? colors.semantic.error.border
                      : colors.borderStrong,
                    borderWidth: borders.hairline,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm,
                    gap: spacing.xs + 2,
                  },
                ]}
              >
                <StorybookIcon
                  name={isMayor ? "crown" : isSilenced ? "lock" : "users"}
                  size={15}
                  color={
                    isMayor
                      ? colors.goldOnSurface
                      : isSilenced || isMarked
                      ? colors.semantic.error.icon
                      : colors.inkMuted
                  }
                />
                <View style={styles.playerChipTextWrap}>
                  <Text
                    style={[
                      type.bodyStrong,
                      {
                        color: isMayor
                          ? colors.goldOnSurface
                          : isSilenced
                          ? colors.semantic.error.text
                          : colors.inkPrimary,
                        textAlign,
                      },
                    ]}
                  >
                    {player.name}
                  </Text>
                  {(Boolean(mayorLabel) || isSilenced || isMarked) && (
                    <View
                      style={[
                        styles.chipBadgesRow,
                        { flexDirection: rowDirection, gap: spacing.xxs },
                      ]}
                    >
                      {Boolean(mayorLabel) && (
                        <StatusChip
                          label={mayorLabel}
                          tone="village"
                          icon="crown"
                        />
                      )}
                      {isSilenced && (
                        <StatusChip
                          label={t("silence") || "Silenced"}
                          tone="muted"
                          icon="lock"
                        />
                      )}
                      {isMarked && (
                        <StatusChip
                          label={t("statusMarked") || "Marked (+2)"}
                          tone="warning"
                          icon="feather"
                        />
                      )}
                    </View>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {revealedMayorPlayer && (
        <Banner
          variant="info"
          message={
            t("mayorRevealedNotice", { name: revealedMayorPlayer.name }) ||
            `${revealedMayorPlayer.name} revealed as Mayor (3 votes)!`
          }
          tornEdge={false}
        />
      )}

      {canRevealOption2Mayor && (
        <SealButton
          label={t("revealMayorAction") || "Reveal Mayor (3 Votes)"}
          icon="crown"
          onPress={() => onRevealMayor()}
          variant="secondary"
          size="regular"
          style={styles.fullWidth}
        />
      )}

      {canSkipDay1 && (
        <View style={{ gap: spacing.xs }}>
          <Banner
            variant="info"
            message={t("skipDay1VoteNote")}
            tornEdge={false}
          />
          <SealButton
            label={t("skipDay1VoteButton")}
            icon="moon"
            onPress={() => setSkipConfirmVisible(true)}
            variant="secondary"
            size="regular"
            style={styles.fullWidth}
          />
        </View>
      )}

      <SealButton
        label={t("proceedToVoting")}
        icon="scales"
        showSeal
        onPress={onProceedToVoting}
        variant="primary"
        size="large"
        style={styles.fullWidth}
      />

      <Dialog
        visible={skipConfirmVisible}
        title={t("skipDay1ConfirmTitle")}
        body={t("skipDay1ConfirmBody")}
        confirmLabel={t("skipDay1VoteButton")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setSkipConfirmVisible(false);
          onSkipDay1Vote();
        }}
        onCancel={() => setSkipConfirmVisible(false)}
      />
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
  bellCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centered: {
    textAlign: "center",
  },
  timerWrapper: {
    width: "100%",
  },
  rosterGrid: {
    flexWrap: "wrap",
  },
  playerChip: {
    alignItems: "center",
  },
  playerChipTextWrap: {
    gap: 2,
  },
  chipBadgesRow: {
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 2,
  },
  fullWidth: {
    width: "100%",
  },
});
