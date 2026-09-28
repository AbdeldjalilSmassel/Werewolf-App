import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  elevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import PrimaryButton from "../../components/PrimaryButton";

export default function DaybreakView({ gameState, onProceedToDiscussion }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const deaths = gameState.nightResults?.deaths || [];
  const hasCasualties = deaths.length > 0;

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
});
