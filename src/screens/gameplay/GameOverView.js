import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { WINNERS, TEAMS } from "../../game/engine/constants";
import { getActualTeam } from "../../game/engine/roleRegistry";
import { getRoleById } from "../../data/roles";
import { ORNAMENTS, SCENERY } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "../../components/storybook";
import RoleCard from "../../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;
const { VillageSkyline, CrescentMoonScene } = SCENERY;

export default function GameOverView({
  gameState,
  onPlayAgain,
  onPlayAgainRandomize,
  onPlayAgainManual,
  onViewRoster,
  onReturnHome,
}) {
  const { winner, winReason, players } = gameState;
  const isWolfWin = winner === WINNERS.WEREWOLF;
  const pageMode = isWolfWin ? STORYBOOK_MODES.NIGHT : STORYBOOK_MODES.DAY;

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
  const { t, localize } = useI18n();

  let victoryTitle = t("gameOverTitle");
  let victoryRole = "werewolf";
  let victoryKicker = t("victoryCurtainKicker");

  if (winner === WINNERS.VILLAGE) {
    victoryTitle = t("villageWins");
    victoryRole = "villager";
    victoryKicker = t("victoryVillageKicker");
  } else if (winner === WINNERS.WEREWOLF) {
    victoryTitle = t("werewolvesWin");
    victoryRole = "werewolf";
    victoryKicker = t("victoryWerewolfKicker");
  } else if (winner === WINNERS.LOVERS) {
    victoryTitle = t("loversWins");
    victoryRole = "cupid";
    victoryKicker = t("victoryLoversKicker");
  } else if (winner === WINNERS.JESTER) {
    victoryTitle = t("jesterWins");
    victoryRole = "jester";
    victoryKicker = t("victoryJesterKicker");
  } else if (winner === WINNERS.WHITE_WOLF) {
    victoryTitle = t("whiteWolfWins");
    victoryRole = "whiteWolf";
    victoryKicker = t("victoryWhiteWolfKicker");
  } else if (winner === WINNERS.DRAW) {
    victoryTitle = t("drawGame");
    victoryRole = "threeFaced";
    victoryKicker = t("victoryDrawKicker");
  }

  const livingPlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

  const renderPlayerCard = (player, isAlive) => {
    const role = getRoleById(player.roleId);
    const actualTeam = getActualTeam(player);
    const isWerewolf =
      actualTeam === TEAMS.WEREWOLF ||
      Boolean(player.infected) ||
      Boolean(player.transformed) ||
      role?.category === "werewolf" ||
      role?.category === "werewolves";

    return (
      <View
        key={player.id}
        style={[
          styles.playerRow,
          elevation.card,
          {
            flexDirection: rowDirection,
            backgroundColor: isAlive ? colors.surface : colors.surfaceSunken,
            borderColor: isAlive
              ? isWerewolf
                ? colors.factions.werewolf.border
                : colors.borderStrong
              : colors.border,
            borderWidth: borders.hairline,
            borderRadius: radii.md,
            padding: spacing.sm + 2,
            gap: spacing.md,
            opacity: isAlive ? 1 : 0.82,
          },
        ]}
      >
        <RoleCard
          role={role}
          width={76}
          selected={isAlive}
          disabled={!isAlive}
          showName={false}
          pageMode={pageMode}
        />
        <View style={styles.playerInfo}>
          <Text
            style={[
              type.section,
              {
                color: isAlive ? colors.inkPrimary : colors.inkSecondary,
                textAlign,
              },
            ]}
          >
            {player.name}
          </Text>
          <Text
            style={[
              type.cardTitle,
              {
                color: isWerewolf
                  ? colors.factions.werewolfDanger.text
                  : colors.goldInk,
                textAlign,
              },
            ]}
          >
            {role ? localize(role.names) : player.roleId}
          </Text>
          <View
            style={[
              styles.chipRow,
              { flexDirection: rowDirection, gap: spacing.xs },
            ]}
          >
            <StatusChip
              label={isAlive ? t("statusAlive") : t("statusDead")}
              tone={isAlive ? "success" : "danger"}
              icon={isAlive ? "check" : "warning"}
              pageMode={pageMode}
            />
            <StatusChip
              label={
                isWerewolf
                  ? t("factionWerewolf")
                  : actualTeam === TEAMS.NEUTRAL
                  ? t("factionNeutral")
                  : t("factionVillage")
              }
              tone={
                isWerewolf
                  ? "werewolf"
                  : actualTeam === TEAMS.NEUTRAL
                  ? "gold"
                  : "village"
              }
              icon={
                isWerewolf
                  ? "wolf"
                  : actualTeam === TEAMS.NEUTRAL
                  ? "crown"
                  : "shield"
              }
              pageMode={pageMode}
            />
            {Boolean(player.infected) && (
              <StatusChip
                label={t("statusInfected") || "Infected"}
                tone="danger"
                icon="paw"
                pageMode={pageMode}
              />
            )}
            {Boolean(player.transformed) && (
              <StatusChip
                label={t("statusTransformed") || "Transformed"}
                tone="danger"
                icon="wolf"
                pageMode={pageMode}
              />
            )}
          </View>
        </View>
      </View>
    );
  };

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
      {/* Victory Hero Bookplate */}
      <View
        style={[
          styles.victoryCard,
          elevation.card,
          {
            backgroundColor: colors.surface,
            borderColor: isWolfWin
              ? colors.factions.werewolfDanger.border
              : colors.goldLeaf,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            paddingTop: spacing.lg,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.md,
            gap: spacing.sm,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={18} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={18} position="tr" />
        </View>
        <View pointerEvents="none" style={styles.cornerBL}>
          <CornerFlourish color={colors.goldLeaf} size={18} position="bl" />
        </View>
        <View pointerEvents="none" style={styles.cornerBR}>
          <CornerFlourish color={colors.goldLeaf} size={18} position="br" />
        </View>

        {isWolfWin && (
          <CrescentMoonScene
            moonColor={colors.sceneryMoon}
            accentColor={colors.goldLeaf}
            width={110}
            height={48}
          />
        )}

        <RoleCard
          role={victoryRole}
          size="medium"
          selected
          showName={false}
          pageMode={pageMode}
        />

        <ChapterTitle
          kicker={victoryKicker}
          title={victoryTitle}
          size="hero"
          align="center"
          pageMode={pageMode}
        />

        <OrnamentDivider
          variant={isWolfWin ? "paw" : "vines"}
          pageMode={pageMode}
        />

        {Boolean(winReason) && (
          <Text
            style={[
              type.bodyStrong,
              styles.centeredText,
              { color: colors.inkPrimary, paddingHorizontal: spacing.xs },
            ]}
          >
            {winReason}
          </Text>
        )}

        {!isWolfWin && (
          <View style={styles.skylineWrap}>
            <VillageSkyline
              primaryColor={colors.sceneryPrimary}
              secondaryColor={colors.scenerySecondary}
              windowColor={colors.sceneryWindow}
              moonColor={colors.sceneryMoon}
              showMoon={false}
              height={52}
            />
          </View>
        )}
      </View>

      {/* Surviving Players */}
      <View style={{ gap: spacing.sm }}>
        <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
          {t("survivingHeroesTitle", { count: livingPlayers.length })}
        </Text>
        <View style={{ gap: spacing.sm }}>
          {livingPlayers.map((player) => renderPlayerCard(player, true))}
        </View>
      </View>

      {/* Fallen Players */}
      {deadPlayers.length > 0 && (
        <View style={{ gap: spacing.sm }}>
          <Text style={[type.kicker, { color: colors.inkSecondary, textAlign }]}>
            {t("fallenPlayersTitle", { count: deadPlayers.length })}
          </Text>
          <View style={{ gap: spacing.sm }}>
            {deadPlayers.map((player) => renderPlayerCard(player, false))}
          </View>
        </View>
      )}

      {/* Action Buttons */}
      <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
        <SealButton
          label={t("playAgainRandomize") || t("playAgain")}
          icon="swords"
          showSeal
          onPress={onPlayAgainRandomize || onPlayAgain}
          variant="primary"
          size="large"
          pageMode={pageMode}
          style={styles.fullWidth}
        />
        {onPlayAgainManual && (
          <SealButton
            label={
              t("playAgainManual") || "Play Again (Assign Roles Manually)"
            }
            icon="scroll"
            onPress={onPlayAgainManual}
            variant="secondary"
            size="large"
            pageMode={pageMode}
            style={styles.fullWidth}
          />
        )}
        <View
          style={[
            styles.secondaryRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          {typeof onViewRoster === "function" && (
            <SealButton
              label={t("exitToRoster")}
              icon="book"
              variant="secondary"
              size="compact"
              pageMode={pageMode}
              onPress={onViewRoster}
              style={styles.halfBtn}
            />
          )}
          <SealButton
            label={t("returnToMainMenu")}
            icon="arrowBack"
            variant="secondary"
            size="compact"
            pageMode={pageMode}
            onPress={onReturnHome}
            style={typeof onViewRoster === "function" ? styles.halfBtn : styles.fullWidth}
          />
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  victoryCard: {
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
  cornerBL: {
    position: "absolute",
    bottom: 8,
    left: 8,
  },
  cornerBR: {
    position: "absolute",
    bottom: 8,
    right: 8,
  },
  centeredText: {
    textAlign: "center",
  },
  skylineWrap: {
    width: "100%",
    marginTop: 4,
    opacity: 0.78,
  },
  playerRow: {
    alignItems: "center",
  },
  playerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  chipRow: {
    flexWrap: "wrap",
    alignItems: "center",
    marginTop: 2,
  },
  fullWidth: {
    width: "100%",
  },
  secondaryRow: {
    width: "100%",
  },
  halfBtn: {
    flex: 1,
    minWidth: 0,
  },
});
