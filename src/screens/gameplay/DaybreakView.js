import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { GAME_MODES, TEAMS } from "../../game/engine/constants";
import { PLAYER_STATUS, hasStatus } from "../../game/engine/PlayerStatusSystem";
import { getVisibleDaybreakAnnouncements } from "../../game/engine/PlayerViewFilter";
import { getActualTeam } from "../../game/engine/roleRegistry";
import { getRoleById } from "../../data/roles";
import { ORNAMENTS, SCENERY, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "../../components/storybook";
import RoleCard from "../../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;
const { VillageSkyline } = SCENERY;

export default function DaybreakView({ gameState, onProceedToDiscussion }) {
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

  const isPassPlay = gameState.gameMode === GAME_MODES.PASS_AND_PLAY;
  const [selectedPresenterId, setSelectedPresenterId] = useState(null);
  const [isPresented, setIsPresented] = useState(!isPassPlay);

  const deaths = gameState.nightResults?.deaths || [];
  const hasCasualties = deaths.length > 0;
  const announcements = getVisibleDaybreakAnnouncements(gameState);
  const livingPlayers = gameState.players.filter((p) => p.alive);
  const presenter = livingPlayers.find((p) => p.id === selectedPresenterId);

  if (isPassPlay && !isPresented) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.xxl,
            gap: spacing.md,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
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
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <View
            style={[
              styles.sunCrest,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon name="sun" size={26} color={colors.goldOnSurface} />
          </View>

          <ChapterTitle
            kicker={t("morningTownCrierKicker")}
            title={t("handPhoneToAnyPlayer")}
            subtitle={t("handPhoneToAnyPlayerDesc")}
            size="chapter"
            align="center"
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
            {t("players")} · {t("chooseTownCrier")}
          </Text>
          <View
            style={[
              styles.chipGrid,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            {livingPlayers.map((player) => {
              const isSelected = selectedPresenterId === player.id;
              return (
                <Pressable
                  key={player.id}
                  onPress={() =>
                    setSelectedPresenterId(isSelected ? null : player.id)
                  }
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => [
                    styles.playerChip,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      backgroundColor: isSelected
                        ? colors.goldSurface
                        : pressed
                        ? colors.surfacePressed
                        : colors.surface,
                      borderColor: isSelected ? colors.goldLeaf : colors.border,
                      borderWidth: isSelected ? borders.medium : borders.hairline,
                      borderRadius: radii.md,
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      gap: spacing.xs + 2,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="users"
                    size={15}
                    color={isSelected ? colors.goldOnSurface : colors.inkMuted}
                  />
                  <Text
                    style={[
                      isSelected ? type.bodyStrong : type.body,
                      {
                        color: isSelected
                          ? colors.goldOnSurface
                          : colors.inkPrimary,
                      },
                    ]}
                  >
                    {player.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <SealButton
          label={
            presenter
              ? `${presenter.name} — ${t("presentNightResults")}`
              : t("presentNightResults")
          }
          icon="sun"
          showSeal
          onPress={() => setIsPresented(true)}
          variant="primary"
          size="large"
          style={styles.button}
        />
      </ScrollView>
    );
  }

  const silencedPlayer = gameState.players.find(
    (p) =>
      p.alive &&
      (hasStatus(p, PLAYER_STATUS.SILENCED, gameState) ||
        p.id === gameState.silencedPlayerId),
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[
        styles.content,
        {
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.xxl,
          gap: spacing.md,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Dawn Hero Bookplate */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            paddingTop: spacing.lg,
            paddingHorizontal: spacing.lg,
            paddingBottom: spacing.md,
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
            styles.sunCrest,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon name="sun" size={26} color={colors.goldOnSurface} />
        </View>

        <ChapterTitle
          kicker={t("dawnBreaksKicker")}
          title={t("morningComes")}
          subtitle={t("everyoneWakeUp")}
          size="hero"
          align="center"
        />

        {presenter && (
          <StatusChip
            label={t("presenterLabel", { name: presenter.name })}
            tone="village"
            icon="scroll"
            style={styles.centerChip}
          />
        )}

        <View style={styles.skylineWrap}>
          <VillageSkyline
            primaryColor={colors.sceneryPrimary}
            secondaryColor={colors.scenerySecondary}
            windowColor={colors.sceneryWindow}
            moonColor={colors.sceneryMoon}
            showMoon={false}
            height={54}
          />
        </View>
      </View>

      {/* Casualties Announcement Card */}
      <View
        style={[
          styles.sectionCard,
          {
            backgroundColor: hasCasualties
              ? colors.semantic.error.bg
              : colors.goldSurface,
            borderColor: hasCasualties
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
            styles.cardHeaderRow,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          <View
            style={[
              styles.smallMedallion,
              {
                backgroundColor: colors.surface,
                borderColor: hasCasualties
                  ? colors.semantic.error.border
                  : colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name={hasCasualties ? "warning" : "shield"}
              size={18}
              color={
                hasCasualties ? colors.semantic.error.icon : colors.goldInk
              }
            />
          </View>
          <Text
            style={[
              type.section,
              {
                color: hasCasualties
                  ? colors.semantic.error.text
                  : colors.goldOnSurface,
                textAlign,
                flex: 1,
              },
            ]}
          >
            {hasCasualties ? t("nightCasualties") : t("noOneDiedNight")}
          </Text>
        </View>

        {hasCasualties && (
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
                      name="paw"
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
                      {death.playerName || death.playerId}
                    </Text>
                    <Text
                      style={[
                        type.helper,
                        { color: colors.semantic.error.text, textAlign },
                      ]}
                    >
                      {death.reason === "werewolf"
                        ? t("diedOfWerewolf", { name: death.playerName })
                        : death.reason === "witch_poison"
                        ? t("diedOfPoison", { name: death.playerName })
                        : death.reason === "heartbreak"
                        ? t("diedOfHeartbreak", { name: death.playerName })
                        : death.reason === "hunter_shot"
                        ? t("diedOfHunter", { name: death.playerName })
                        : t("eliminatedDuringNight")}
                    </Text>
                    {announcements.deathRoleReveal === "role" && roleLabel ? (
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
                    ) : announcements.deathRoleReveal === "allegiance" ? (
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

      {/* Infection Occurred Announcement Card (never reveals infected identity) */}
      {announcements.showInfectionOccurred && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.semantic.error.bg,
              borderColor: colors.semantic.error.border,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="fatherWolf" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.semantic.error.text, textAlign, flex: 1 },
              ]}
            >
              {t("infectionOccurredTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="paw" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("infectionOccurredBody")}
          </Text>
        </View>
      )}

      {/* Seer Investigation Announcement Card */}
      {announcements.showSeerResult && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor:
                announcements.seerResult.resultTeam === TEAMS.WEREWOLF
                  ? colors.semantic.error.border
                  : colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="seer" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                {
                  color:
                    announcements.seerResult.resultTeam === TEAMS.WEREWOLF
                      ? colors.semantic.error.text
                      : colors.goldInk,
                  textAlign,
                  flex: 1,
                },
              ]}
            >
              {t("seerVisionTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {announcements.seerResult.resultTeam === TEAMS.WEREWOLF
              ? t("seerVisionWolf")
              : t("seerVisionInnocent")}
          </Text>
        </View>
      )}

      {/* Fox Sniff Announcement Card */}
      {announcements.showFoxResult && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor:
                announcements.foxResult.result === "wolf_detected"
                  ? colors.semantic.error.border
                  : colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="fox" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                {
                  color:
                    announcements.foxResult.result === "wolf_detected"
                      ? colors.semantic.error.text
                      : colors.goldInk,
                  textAlign,
                  flex: 1,
                },
              ]}
            >
              {t("foxResultTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {announcements.foxResult.result === "wolf_detected"
              ? t("foxResultWolfDetected")
              : t("foxResultAllInnocent")}
          </Text>
        </View>
      )}

      {/* Bear Warning Announcement Card */}
      {announcements.showBearWarning && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor:
                announcements.bearResult === "danger"
                  ? colors.semantic.error.border
                  : colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="bear" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                {
                  color:
                    announcements.bearResult === "danger"
                      ? colors.semantic.error.text
                      : colors.goldInk,
                  textAlign,
                  flex: 1,
                },
              ]}
            >
              {t("bearWarningTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {announcements.bearResult === "danger"
              ? t("bearWarningDanger")
              : t("bearWarningSafe")}
          </Text>
        </View>
      )}

      {/* Mystic Wolf Reveal Announcement Card */}
      {announcements.showMysticReveal && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.semantic.error.border,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="mysticWolf" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.semantic.error.text, textAlign, flex: 1 },
              ]}
            >
              {t("mysticRevealTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("mysticRevealBody", {
              role: (() => {
                const def = getRoleById(
                  announcements.mysticInvestigation.resultRole,
                );
                return def
                  ? localize(def.names)
                  : announcements.mysticInvestigation.resultRole;
              })(),
            })}
          </Text>
        </View>
      )}

      {/* Raven Marked Announcement Card ("During the night" / before_votes) */}
      {announcements.showRavenMark && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="raven" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.goldInk, textAlign, flex: 1 },
              ]}
            >
              {t("ravenCurseTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("ravenCurseDaybreakBody", {
              name: announcements.ravenMarkedPlayer.name,
            })}
          </Text>
        </View>
      )}

      {/* Silenced Player Announcement Card (living players only) */}
      {Boolean(silencedPlayer) && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.semantic.error.border,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="blackWolf" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.semantic.error.text, textAlign, flex: 1 },
              ]}
            >
              {t("silencedByBlackWolfTitle")}
            </Text>
          </View>
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("silencedByBlackWolfBody", {
              name: silencedPlayer?.name || t("player"),
            })}
          </Text>
        </View>
      )}

      {/* Detective Comparison Announcement Card */}
      {announcements.showDetectiveResult && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="detective" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.goldInk, textAlign, flex: 1 },
              ]}
            >
              {t("detectiveAnnouncementTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {announcements.detectiveResult.sameTeam
              ? t("detectiveResultSameTeam", {
                  a: announcements.detectiveResult.targetAName,
                  b: announcements.detectiveResult.targetBName,
                })
              : t("detectiveResultDifferentTeam", {
                  a: announcements.detectiveResult.targetAName,
                  b: announcements.detectiveResult.targetBName,
                })}
          </Text>
        </View>
      )}

      {/* Narrator-only Thief Victim Reminder */}
      {!isPassPlay && Boolean(gameState.nightResults?.thiefNotification) && (
        <View
          style={[
            styles.sectionCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="thief" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.goldInk, textAlign, flex: 1 },
              ]}
            >
              {t("thiefNarratorReminderTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("thiefNarratorReminderBody", {
              name: gameState.nightResults.thiefNotification.victimName,
            })}
          </Text>
        </View>
      )}

      {/* Noble Day-Skip Mourning Card */}
      {announcements.showNobleSkipDay && (
        <View
          style={[
            styles.sectionCard,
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
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: rowDirection, gap: spacing.md },
            ]}
          >
            <RoleCard role="noble" width={54} selected showName={false} />
            <Text
              style={[
                type.section,
                { color: colors.goldInk, textAlign, flex: 1 },
              ]}
            >
              {t("nobleSkipDayTitle")}
            </Text>
          </View>
          <OrnamentDivider variant="moon" />
          <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign }]}>
            {t("nobleSkipDayBody")}
          </Text>
        </View>
      )}

      <SealButton
        label={
          announcements.showNobleSkipDay
            ? t("nobleSkipToNextNight", {
                number: (gameState.nightNumber || 1) + 1,
              })
            : t("beginDiscussion")
        }
        icon={announcements.showNobleSkipDay ? "moon" : "sun"}
        showSeal
        onPress={onProceedToDiscussion}
        variant="primary"
        size="large"
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flexGrow: 1,
    justifyContent: "center",
  },
  card: {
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
  sunCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centerChip: {
    alignSelf: "center",
    marginTop: 4,
  },
  skylineWrap: {
    width: "100%",
    marginTop: 4,
    opacity: 0.78,
  },
  sectionCard: {
    width: "100%",
  },
  cardHeaderRow: {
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
  button: {
    width: "100%",
  },
  chipGrid: {
    flexWrap: "wrap",
  },
  playerChip: {
    alignItems: "center",
  },
});
