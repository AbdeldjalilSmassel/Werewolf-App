import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { GAME_MODES, TEAMS } from "../../game/engine/constants";
import PrimaryButton from "../../components/PrimaryButton";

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
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={{ fontSize: 54 }}>📱</Text>
          <Text
            style={[
              styles.title,
              type.screen,
              { color: colors.textPrimary, textAlign: "center" },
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
        </View>

        <View style={styles.presenterSection}>
          <Text
            style={[
              type.caption,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
                marginBottom: spacing.xs,
              },
            ]}
          >
            {t("players")}:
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
                        ? colors.primary + "22"
                        : colors.surface,
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      type.body,
                      {
                        color: isSelected ? colors.primary : colors.textPrimary,
                        fontWeight: isSelected ? "700" : "500",
                      },
                    ]}
                  >
                    👤 {player.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <PrimaryButton
          label={
            presenter
              ? `${presenter.name} — ${t("presentNightResults")}`
              : t("presentNightResults")
          }
          onPress={() => setIsPresented(true)}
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
      <View
        style={[
          styles.card,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <Text style={styles.sunIcon}>☀️</Text>
        <Text
          style={[
            styles.title,
            type.screen,
            { color: colors.textPrimary, textAlign: "center" },
          ]}
        >
          {t("morningComes")}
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
          <Text
            style={[
              type.caption,
              { color: colors.primary, fontWeight: "700", marginTop: spacing.xs },
            ]}
          >
            📢 {t("presenterLabel", { name: presenter.name })}
          </Text>
        )}
      </View>

      {/* Casualties announcement card */}
      <View
        style={[
          styles.casualtyCard,
          {
            backgroundColor: hasCasualties
              ? colors.danger + "18"
              : colors.success + "18",
            borderColor: hasCasualties ? colors.danger : colors.success,
          },
        ]}
      >
        <Text
          style={[
            styles.sectionTitle,
            {
              color: hasCasualties ? colors.danger : colors.success,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {hasCasualties ? t("nightCasualties") : t("noOneDiedNight")}
        </Text>

        {hasCasualties && (
          <View style={styles.deathList}>
            {deaths.map((death) => (
              <View
                key={death.playerId}
                style={[
                  styles.deathRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={{ fontSize: 24 }}>⚰️</Text>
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
                      { color: colors.danger, textAlign: isRTL ? "right" : "left" },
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
      </View>

      {/* Seer investigation announcement card */}
      {investigation?.resultTeam && (
        <View
          style={[
            styles.seerCard,
            {
              backgroundColor: colors.surface,
              borderColor:
                investigation.resultTeam === TEAMS.WEREWOLF
                  ? colors.danger
                  : colors.primary,
            },
          ]}
        >
          <View
            style={{
              flexDirection: isRTL ? "row-reverse" : "row",
              alignItems: "center",
              gap: spacing.sm,
            }}
          >
            <Text style={{ fontSize: 24 }}>🔮</Text>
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
              {t("seerVisionTitle")}
            </Text>
          </View>
          <Text
            style={[
              type.body,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
                marginTop: spacing.xs,
              },
            ]}
          >
            {investigation.resultTeam === TEAMS.WEREWOLF
              ? t("seerVisionWolf")
              : t("seerVisionInnocent")}
          </Text>
        </View>
      )}

      {/* Silenced player announcement card */}
      {gameState.silencedPlayerId && (() => {
        const silencedPlayer = gameState.players.find((p) => p.id === gameState.silencedPlayerId);
        return (
          <View
            style={[
              styles.seerCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.warning || "#f59e0b",
              },
            ]}
          >
            <View
              style={{
                flexDirection: isRTL ? "row-reverse" : "row",
                alignItems: "center",
                gap: spacing.sm,
              }}
            >
              <Text style={{ fontSize: 24 }}>🤐</Text>
              <Text
                style={[
                  styles.sectionTitle,
                  {
                    color: colors.warning || "#f59e0b",
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                Silenced by the Black Wolf
              </Text>
            </View>
            <Text
              style={[
                type.body,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                  marginTop: spacing.xs,
                },
              ]}
            >
              {silencedPlayer?.name || "A player"} was silenced and cannot speak during today's discussion!
            </Text>
          </View>
        );
      })()}

      <PrimaryButton
        label={t("beginDiscussion")}
        onPress={onProceedToDiscussion}
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    padding: spacing.lg,
    gap: spacing.lg,
    justifyContent: "center",
    paddingBottom: spacing.xxl,
  },
  card: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.md,
    ...elevation.low,
  },
  sunIcon: { fontSize: 54 },
  title: { fontWeight: "900" },
  subtitle: { lineHeight: 22, fontWeight: "600" },
  casualtyCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: "900" },
  deathList: { gap: spacing.sm },
  deathRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
  },
  deadPlayerName: { fontSize: 16, fontWeight: "800" },
  button: { width: "100%", marginTop: spacing.md },
  presenterSection: {
    gap: spacing.sm,
  },
  chipGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  playerChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.full,
    borderWidth: 1,
  },
  seerCard: {
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    ...elevation.low,
  },
});
