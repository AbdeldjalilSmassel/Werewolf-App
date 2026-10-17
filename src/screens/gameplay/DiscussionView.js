import React from "react";
import { View, Text, StyleSheet, ScrollView, Image } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import GameButton from "../../components/GameButton";
import NarratorTimer from "../../components/NarratorTimer";

export default function DiscussionView({ gameState, onProceedToVoting }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const players = gameState?.players || [];
  const livingPlayers = players.filter((p) => p.alive);
  const fallenCount = players.length - livingPlayers.length;
  const dayNumber = gameState.dayNumber || gameState.nightNumber || 1;

  const deaths = gameState.nightResults?.deaths || [];
  const hasCasualties = deaths.length > 0;
  const deadNames = deaths
    .map((d) => d.playerName || d.name)
    .filter(Boolean)
    .join(", ");

  return (
    <View style={styles.mainContainer}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Atmospheric Day Header Vignette */}
        <View style={[styles.heroCard, { borderColor: colors.border }]}>
          <Image
            source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
          <View style={styles.heroOverlay} />

          {/* Overlaid Badges inside Banner */}
          <View
            style={[
              styles.heroBottomRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.phasePill,
                {
                  backgroundColor: "rgba(14, 20, 29, 0.9)",
                  borderColor: colors.primary,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={styles.sunGlyph}>☀️</Text>
              <Text
                style={[
                  styles.phasePillText,
                  type.caption,
                  { color: colors.primary },
                ]}
              >
                {`${t("day") || "DAY"} ${dayNumber} ${t("phase") || "PHASE"}`.toUpperCase()}
              </Text>
            </View>

            <View
              style={[
                styles.censusPill,
                {
                  backgroundColor: "rgba(14, 20, 29, 0.9)",
                  borderColor: colors.border,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <View style={[styles.greenDot, { backgroundColor: colors.success }]} />
              <Text
                style={[
                  styles.censusPillText,
                  type.caption,
                  { color: colors.textSecondary },
                ]}
              >
                {`${livingPlayers.length} ${t("alive") || "ALIVE"} • ${fallenCount} ${t("fallen") || "FALLEN"}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Phase Header Title */}
        <View style={styles.titleSection}>
          <Text
            style={[
              styles.kicker,
              type.screen,
              { color: colors.primary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("discussionTitle").toUpperCase()}
          </Text>
          <Text
            style={[
              styles.subtitle,
              type.body,
              { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            Discuss. Accuse. Vote.
          </Text>
        </View>

        {/* Morning Announcement / Casualty Box */}
        <View
          style={[
            styles.announcementCard,
            {
              backgroundColor: hasCasualties
                ? "rgba(158, 42, 43, 0.15)"
                : colors.surfaceElevated,
              borderColor: hasCasualties ? colors.danger : colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <View
            style={[
              styles.announcementIconBox,
              {
                backgroundColor: hasCasualties
                  ? "rgba(158, 42, 43, 0.3)"
                  : colors.surface,
              },
            ]}
          >
            <Text style={styles.announcementIcon}>
              {hasCasualties ? "☠️" : "📢"}
            </Text>
          </View>
          <View
            style={[
              styles.announcementTexts,
              { alignItems: isRTL ? "flex-end" : "flex-start" },
            ]}
          >
            <Text
              style={[
                styles.announcementTitle,
                type.caption,
                { color: hasCasualties ? colors.danger : colors.primary },
              ]}
            >
              {hasCasualties ? "NIGHT CASUALTY" : "VILLAGE BRIEFING"}
            </Text>
            <Text
              style={[
                styles.announcementBody,
                type.body,
                {
                  color: colors.textSecondary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {hasCasualties
                ? `${deadNames} fell during the nocturnal attack. Uncover the wolves among you.`
                : (t("discussionHint") ||
                  "Discuss accusations and defenses before calling the council to vote.")}
            </Text>
          </View>
        </View>

        {/* Central Radial Discussion Timer */}
        <View style={styles.timerSection}>
          <NarratorTimer variant="radial" />
        </View>

        {/* Inhabitants Manifest Grid */}
        <View style={styles.manifestSection}>
          <View
            style={[
              styles.manifestHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View
              style={[
                styles.manifestHeaderLeft,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text style={styles.manifestIcon}>👥</Text>
              <Text
                style={[
                  styles.manifestTitle,
                  type.card,
                  { color: colors.textPrimary },
                ]}
              >
                Sanctuary Inhabitants
              </Text>
            </View>
            <View
              style={[
                styles.manifestBadge,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.manifestBadgeText,
                  type.caption,
                  { color: colors.textSecondary },
                ]}
              >
                {`${livingPlayers.length} Active Souls`}
              </Text>
            </View>
          </View>

          <View style={styles.rosterGrid}>
            {livingPlayers.map((player, idx) => {
              const isMayor =
                player.id === (gameState.mayorPlayerId || gameState.mayorId);
              const isSilenced = player.id === gameState.silencedPlayerId;
              const initial = (player.name || "P")[0].toUpperCase();

              return (
                <View
                  key={player.id}
                  style={[
                    styles.playerCard,
                    {
                      backgroundColor: isMayor
                        ? "rgba(212, 175, 55, 0.12)"
                        : isSilenced
                        ? "rgba(158, 42, 43, 0.15)"
                        : colors.surfaceElevated,
                      borderColor: isMayor
                        ? colors.primary
                        : isSilenced
                        ? colors.danger
                        : colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                    isMayor && gothicElevation.goldGlow,
                  ]}
                >
                  <View
                    style={[
                      styles.playerAvatar,
                      {
                        backgroundColor: isMayor
                          ? colors.primary
                          : isSilenced
                          ? "rgba(158, 42, 43, 0.4)"
                          : colors.surface,
                        borderColor: isMayor ? colors.primary : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.avatarInitial,
                        {
                          color: isMayor ? colors.surface : colors.textPrimary,
                        },
                      ]}
                    >
                      {isMayor ? "🎖️" : isSilenced ? "🤐" : initial}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.playerCol,
                      { alignItems: isRTL ? "flex-end" : "flex-start" },
                    ]}
                  >
                    <Text
                      style={[
                        styles.playerName,
                        type.card,
                        {
                          color: isMayor
                            ? colors.primary
                            : isSilenced
                            ? colors.danger
                            : colors.textPrimary,
                        },
                      ]}
                      numberOfLines={1}
                    >
                      {player.name}
                    </Text>
                    <Text
                      style={[
                        styles.playerSeat,
                        type.caption,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {isMayor
                        ? t("mayorBadge") || "Mayor"
                        : isSilenced
                        ? "Silenced"
                        : `Seat #${idx + 1 < 10 ? `0${idx + 1}` : idx + 1}`}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor: isSilenced
                          ? colors.danger
                          : colors.success,
                      },
                    ]}
                  />
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Docked Bottom Proceed Button */}
      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: "rgba(9, 12, 16, 0.95)",
            borderTopColor: colors.border,
          },
        ]}
      >
        <GameButton
          label={`⚔️  ${t("proceedToVoting").toUpperCase()} →`}
          onPress={onProceedToVoting}
          variant="crimson"
          size="large"
          hasOrnaments
          style={styles.proceedButton}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  mainContainer: {
    flex: 1,
    width: "100%",
  },
  scrollView: {
    flex: 1,
    width: "100%",
  },
  scrollContent: {
    padding: spacing.md,
    gap: spacing.md,
    paddingBottom: spacing.lg,
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  heroCard: {
    width: "100%",
    height: 155,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
    justifyContent: "flex-end",
    padding: spacing.md,
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.45)",
  },
  heroBottomRow: {
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  sunGlyph: {
    fontSize: 12,
  },
  phasePillText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
  },
  censusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  censusPillText: {
    fontSize: 10,
    fontWeight: "700",
  },
  titleSection: {
    gap: 2,
  },
  kicker: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 12,
  },
  announcementCard: {
    width: "100%",
    padding: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  announcementIconBox: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  announcementIcon: {
    fontSize: 16,
  },
  announcementTexts: {
    flex: 1,
    gap: 1,
  },
  announcementTitle: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  announcementBody: {
    fontSize: 11.5,
    lineHeight: 16,
  },
  timerSection: {
    width: "100%",
    alignItems: "center",
  },
  manifestSection: {
    gap: spacing.sm,
  },
  manifestHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  manifestHeaderLeft: {
    alignItems: "center",
    gap: 6,
  },
  manifestIcon: {
    fontSize: 14,
  },
  manifestTitle: {
    fontSize: 13,
    fontWeight: "800",
  },
  manifestBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  manifestBadgeText: {
    fontSize: 10,
    fontWeight: "700",
  },
  rosterGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  playerCard: {
    width: "48.5%",
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 8,
    alignItems: "center",
    gap: 8,
    minHeight: 48,
  },
  playerAvatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarInitial: {
    fontSize: 12,
    fontWeight: "900",
  },
  playerCol: {
    flex: 1,
    minWidth: 0,
  },
  playerName: {
    fontSize: 12.5,
    fontWeight: "800",
  },
  playerSeat: {
    fontSize: 9.5,
    marginTop: 1,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  bottomDock: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
    width: "100%",
    maxWidth: 390,
    alignSelf: "center",
  },
  proceedButton: {
    width: "100%",
  },
});
