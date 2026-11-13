import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { GAME_MODES, TEAMS } from "../../game/engine/constants";
import { PLAYER_STATUS, hasStatus } from "../../game/engine/PlayerStatusSystem";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleCard from "../../components/RoleCard";
import GothicIcon from "../../components/GothicIcon";

export default function DaybreakView({ gameState, onProceedToDiscussion }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const isPassPlay = gameState.gameMode === GAME_MODES.PASS_AND_PLAY;
  const [selectedPresenterId, setSelectedPresenterId] = useState(null);
  const [isPresented, setIsPresented] = useState(!isPassPlay);

  const deaths = gameState.nightResults?.deaths || [];
  const hasCasualties = deaths.length > 0;
  const investigation = gameState.nightResults?.investigation;
  const livingPlayers = gameState.players.filter((p) => p.alive);
  const presenter = livingPlayers.find((p) => p.id === selectedPresenterId);

  if (isPassPlay && !isPresented) {
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <GothicCard variant="dark" elevated style={styles.card}>
          <View style={styles.sunCrest}>
            <GothicIcon name="sun" size={34} color={colors.primary} />
          </View>
          <Text
            style={[
              styles.kicker,
              type.caption,
              { color: colors.textSecondary },
            ]}
          >
            ◈ MORNING TOWN CRIER ◈
          </Text>
          <Text
            style={[
              styles.title,
              type.screen,
              { color: colors.primary, textAlign: "center" },
            ]}
          >
            {t("handPhoneToAnyPlayer")}
          </Text>
          <Text
            style={[
              styles.subtitle,
              type.body,
              { color: colors.textSecondary, textAlign: "center" },
            ]}
          >
            {t("handPhoneToAnyPlayerDesc")}
          </Text>
        </GothicCard>

        <View style={styles.presenterSection}>
          <Text
            style={[
              type.caption,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
                marginBottom: spacing.xs,
                letterSpacing: 1,
                fontWeight: "700",
              },
            ]}
          >
            ◈ {t("players").toUpperCase()} (CHOOSE TOWN CRIER):
          </Text>
          <View style={styles.chipGrid}>
            {livingPlayers.map((player) => {
              const isSelected = selectedPresenterId === player.id;
              return (
                <Pressable
                  key={player.id}
                  onPress={() =>
                    setSelectedPresenterId(isSelected ? null : player.id)
                  }
                  style={[
                    styles.playerChip,
                    {
                      backgroundColor: isSelected
                        ? colors.selectedSurface || colors.surfaceElevated
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <GothicIcon
                    name="user"
                    size={14}
                    color={isSelected ? colors.primary : colors.textSecondary}
                  />
                  <Text
                    style={[
                      type.body,
                      {
                        color: isSelected ? colors.primary : colors.textPrimary,
                        fontWeight: isSelected ? "800" : "600",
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

        <GameButton
          label={
            presenter
              ? `${presenter.name} — ${t("presentNightResults")}`
              : t("presentNightResults")
          }
          onPress={() => setIsPresented(true)}
          variant="gold"
          size="large"
          hasOrnaments
          style={styles.button}
        />
      </ScrollView>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <GothicCard variant="gold" elevated style={styles.card}>
        <View style={styles.sunCrest}>
          <GothicIcon name="sun" size={34} color={colors.primary} />
        </View>
        <Text
          style={[
            styles.kicker,
            type.caption,
            { color: colors.textSecondary },
          ]}
        >
          ◈ THE DAWN BREAKS OVER THE VILLAGE ◈
        </Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("morningComes").toUpperCase()}
        </Text>
        <Text
          style={[
            styles.subtitle,
            type.body,
            { color: colors.textSecondary, textAlign: "center" },
          ]}
        >
          {t("everyoneWakeUp")}
        </Text>
        {presenter && (
          <View style={styles.presenterBadge}>
            <GothicIcon name="bell" size={14} color={colors.primary} />
            <Text
              style={[
                type.caption,
                { color: colors.primary, fontWeight: "800", letterSpacing: 0.8 },
              ]}
            >
              {t("presenterLabel", { name: presenter.name }).toUpperCase()}
            </Text>
          </View>
        )}
      </GothicCard>

      {/* Casualties announcement card */}
      <GothicCard
        variant={hasCasualties ? "crimson" : "gold"}
        elevated
        style={styles.casualtyCard}
      >
        <View
          style={{
            flexDirection: isRTL ? "row-reverse" : "row",
            alignItems: "center",
            gap: spacing.sm,
            marginBottom: spacing.xs,
          }}
        >
          <GothicIcon
            name={hasCasualties ? "skull" : "village"}
            size={20}
            color={hasCasualties ? colors.danger : colors.primary}
            medallion
            variant={hasCasualties ? "crimson" : "gold"}
          />
          <Text
            style={[
              styles.sectionTitle,
              {
                color: hasCasualties ? colors.danger : colors.primary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {hasCasualties
              ? t("nightCasualties").toUpperCase()
              : t("noOneDiedNight").toUpperCase()}
          </Text>
        </View>

        {hasCasualties && (
          <View style={styles.deathList}>
            {deaths.map((death) => (
              <View
                key={death.playerId}
                style={[
                  styles.deathRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View style={styles.tombstoneIconBox}>
                  <GothicIcon name="skull" size={18} color={colors.danger} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.deadPlayerName,
                      { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {death.playerName || death.playerId}
                  </Text>
                  <Text
                    style={[
                      type.caption,
                      { color: colors.danger, textAlign: isRTL ? "right" : "left", fontWeight: "700" },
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
                      : "Eliminated during the night."}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </GothicCard>

      {/* Seer investigation announcement card */}
      {investigation?.resultTeam && gameState?.settings?.seerResultAnnouncement !== "only_seer" && (
        <GothicCard
          variant={investigation.resultTeam === TEAMS.WEREWOLF ? "crimson" : "gold"}
          elevated
          style={styles.seerCard}
        >
          <View
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: spacing.sm,
            }}
          >
            <RoleCard role="seer" width={54} selected showName={false} />
            <Text
              style={[
                styles.sectionTitle,
                {
                  color:
                    investigation.resultTeam === TEAMS.WEREWOLF
                      ? colors.danger
                      : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("seerVisionTitle").toUpperCase()}
            </Text>
          </View>
          <Text
            style={[
              type.body,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
                marginTop: spacing.xs,
                lineHeight: 22,
                fontWeight: "600",
              },
            ]}
          >
            {investigation.resultTeam === TEAMS.WEREWOLF
              ? t("seerVisionWolf")
              : t("seerVisionInnocent")}
          </Text>
        </GothicCard>
      )}

      {/* Silenced player announcement card */}
      {(() => {
        const silencedPlayer = gameState.players.find(
          (p) =>
            hasStatus(p, PLAYER_STATUS.SILENCED, gameState) ||
            p.id === gameState.silencedPlayerId,
        );
        if (!silencedPlayer && !gameState.silencedPlayerId) return null;
        return (
          <GothicCard
            variant="crimson"
            elevated
            style={styles.seerCard}
          >
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: spacing.sm,
              }}
            >
              <RoleCard role="blackWolf" width={54} selected showName={false} />
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: colors.danger,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                SILENCED BY THE BLACK WOLF
              </Text>
            </View>
            <Text
              style={[
                type.body,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                  marginTop: spacing.xs,
                  lineHeight: 22,
                  fontWeight: "600",
                },
              ]}
            >
              {silencedPlayer?.name || "A player"} was silenced and cannot speak during today&apos;s discussion!
            </Text>
          </GothicCard>
        );
      })()}

      <GameButton
        label={t("beginDiscussion")}
        icon="speech"
        onPress={onProceedToDiscussion}
        variant="gold"
        size="large"
        hasOrnaments
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: spacing.md,
    gap: spacing.md,
    justifyContent: "center",
    paddingBottom: spacing.xxl,
  },
  card: {
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.xs,
  },
  sunCrest: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#221D15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  kicker: {
    letterSpacing: 2,
    fontWeight: "700",
  },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  subtitle: {
    lineHeight: 22,
    fontWeight: "600",
  },
  presenterBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: "#1E1912",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.3)",
  },
  casualtyCard: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  deathList: { gap: spacing.sm },
  deathRow: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  tombstoneIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#E63946",
    backgroundColor: "#281519",
    alignItems: "center",
    justifyContent: "center",
  },
  deadPlayerName: { fontSize: 17, fontWeight: "900", letterSpacing: 0.5 },
  button: { width: "100%", marginTop: spacing.xs },
  presenterSection: {
    gap: spacing.sm,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  playerChip: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.beveled,
  },
  seerCard: {
    padding: spacing.lg,
    gap: spacing.xs,
  },
});
