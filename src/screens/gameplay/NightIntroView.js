import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
} from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
  gothicTokens,
} from "../../theme";
import { useI18n } from "../../i18n";
import { getRoleById, WEREWOLF_ICON } from "../../data/roles";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";

export default function NightIntroView({ nightNumber, gameState, onProceed }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [isPlayingAmbience, setIsPlayingAmbience] = useState(true);

  const players = gameState?.players || [];
  const alivePlayers = players.filter((p) => p.alive);
  const fallenCount = players.length - alivePlayers.length;

  const currentActions = gameState?.currentNightActions || [];
  const firstAction = currentActions[0];
  const firstRole = firstAction ? getRoleById(firstAction.roleId) : null;
  const firstRoleName = firstRole ? localize(firstRole.names) : "WEREWOLVES";

  // Build the sequence stepper items (Dusk -> Role 1 -> Role 2 ... -> Dawn)
  const sequenceSteps = [
    { key: "dusk", label: "Dusk", active: true, done: false },
    ...currentActions.slice(0, 3).map((act, i) => {
      const r = getRoleById(act.roleId);
      return {
        key: act.roleId || `role_${i}`,
        label: r ? localize(r.names) : act.roleId,
        active: false,
        done: false,
      };
    }),
    { key: "dawn", label: "Dawn", active: false, done: false },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Sub-Header Badges Bar */}
      <View
        style={[
          styles.subHeaderBar,
          {
            backgroundColor: "rgba(14, 20, 29, 0.9)",
            borderColor: colors.border,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <View style={[styles.phasePill, { backgroundColor: "rgba(212, 175, 55, 0.15)", borderColor: colors.primary }]}>
          <Text style={styles.phaseMoonGlyph}>🌙</Text>
          <Text style={[styles.phasePillText, type.caption, { color: colors.primary }]}>
            {`NIGHT ${nightNumber || 1} PHASE`}
          </Text>
        </View>

        <View style={[styles.timerPill, { borderColor: colors.border }]}>
          <Text style={styles.timerHourglass}>⏳</Text>
          <Text style={[styles.timerText, type.caption, { color: colors.textSecondary }]}>
            02:00
          </Text>
        </View>
      </View>

      {/* Hero Wolf Silhouette Card */}
      <View style={[styles.heroCard, { borderColor: colors.border }]}>
        <View style={styles.heroAuraBackdrop}>
          <View style={[styles.heroMoonGlow, { backgroundColor: "rgba(212, 175, 55, 0.14)" }]} />
          <Image
            source={WEREWOLF_ICON}
            style={styles.heroWolfArtwork}
            resizeMode="contain"
          />
        </View>

        <View style={styles.heroContent}>
          <Text style={[styles.covenantKicker, type.caption, { color: colors.primary }]}>
            {t("currentCovenant").toUpperCase()}
          </Text>
          <Text style={[styles.covenantTitle, type.screen, { color: colors.textPrimary }]}>
            {t("silentCommunion")}
          </Text>
        </View>
      </View>

      {/* Invocation Sequence Stepper */}
      <View style={[styles.stepperContainer, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <View
          style={[
            styles.stepperHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Text style={[styles.stepperTitle, type.caption, { color: colors.primary }]}>
            {t("invocationSequence").toUpperCase()}
          </Text>
          <Text style={[styles.stepperCount, type.caption, { color: colors.textSecondary }]}>
            Step 1 of {sequenceSteps.length}
          </Text>
        </View>

        <View
          style={[
            styles.stepperRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {sequenceSteps.map((step, idx) => (
            <React.Fragment key={step.key}>
              <View style={styles.stepNode}>
                <View
                  style={[
                    styles.stepIndicatorBar,
                    {
                      backgroundColor: step.active
                        ? colors.primary
                        : colors.borderStrong,
                    },
                    step.active && gothicElevation.goldGlow,
                  ]}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.stepLabel,
                    type.caption,
                    {
                      color: step.active ? colors.primary : colors.textSecondary,
                      fontWeight: step.active ? "900" : "600",
                    },
                  ]}
                >
                  {step.label}
                </Text>
              </View>

              {idx < sequenceSteps.length - 1 && (
                <Text style={[styles.stepDivider, { color: colors.borderStrong }]}>
                  {isRTL ? "‹" : "›"}
                </Text>
              )}
            </React.Fragment>
          ))}
        </View>
      </View>

      {/* Narrator Incantation Parchment Card */}
      <GothicCard variant="gold" elevated style={styles.incantationCard}>
        <View
          style={[
            styles.incantationHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <View style={[styles.incantationTitleGroup, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Text style={styles.bookGlyph}>📖</Text>
            <Text style={[styles.incantationKicker, type.caption, { color: colors.primary }]}>
              {t("narratorIncantation").toUpperCase()}
            </Text>
          </View>

          <Pressable
            onPress={() => setIsPlayingAmbience(!isPlayingAmbience)}
            style={styles.speakerBtn}
          >
            <Text style={styles.speakerIcon}>{isPlayingAmbience ? "🔊" : "🔇"}</Text>
          </Pressable>
        </View>

        <Text
          style={[
            styles.incantationScript,
            type.body,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          “The village of Ravenwood sleeps into frozen silence... Close your eyes, all souls. Werewolves of the mist, prepare to awaken and behold your pack in stillness.”
        </Text>

        <View
          style={[
            styles.guidanceBox,
            {
              backgroundColor: "rgba(14, 20, 29, 0.75)",
              borderColor: "rgba(212, 175, 55, 0.2)",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <Text style={styles.eyeGlyph}>👁</Text>
          <Text
            style={[
              styles.guidanceText,
              type.caption,
              { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            CONFIRM ALL EYES CLOSED BEFORE CALLING THE FIRST SHADOW
          </Text>
        </View>
      </GothicCard>

      {/* Village Manifest Quick-Matrix */}
      {players.length > 0 && (
        <View style={styles.manifestSection}>
          <View
            style={[
              styles.manifestHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View style={[styles.manifestHeaderLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={styles.manifestUsersIcon}>👥</Text>
              <Text style={[styles.manifestSectionTitle, type.card, { color: colors.textPrimary }]}>
                {t("villageManifest")}
              </Text>
            </View>

            <View style={[styles.manifestStatusBadge, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
              <View style={styles.greenDot} />
              <Text style={[styles.manifestStatusText, type.caption, { color: colors.primary }]}>
                {`${alivePlayers.length} ALIVE • ${fallenCount} FALLEN`}
              </Text>
            </View>
          </View>

          {/* 2-Column Quick Matrix */}
          <View style={styles.manifestGrid}>
            {players.map((player, idx) => (
              <View
                key={player.id}
                style={[
                  styles.manifestCell,
                  {
                    backgroundColor: colors.surface,
                    borderColor: player.alive ? colors.border : "rgba(255, 255, 255, 0.1)",
                    opacity: player.alive ? 1 : 0.5,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View
                  style={[
                    styles.manifestAvatar,
                    {
                      backgroundColor: player.alive ? colors.surfaceElevated : "rgba(158, 42, 43, 0.2)",
                      borderColor: player.alive ? colors.borderStrong : colors.danger,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.avatarLetter,
                      { color: player.alive ? colors.textPrimary : colors.danger },
                    ]}
                  >
                    {player.name ? player.name.charAt(0).toUpperCase() : "?"}
                  </Text>
                </View>

                <View style={[styles.manifestCellTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.manifestCellName,
                      type.body,
                      { color: player.alive ? colors.textPrimary : colors.textSecondary },
                    ]}
                  >
                    {player.name}
                  </Text>
                  <Text style={[styles.manifestCellSeat, type.caption, { color: colors.textSecondary }]}>
                    {t("seatNumber", { seat: idx + 1 < 10 ? `0${idx + 1}` : idx + 1 })}
                  </Text>
                </View>

                <View style={styles.statusCircle}>
                  <Text style={{ fontSize: 11 }}>
                    {player.alive ? "🟢" : "💀"}
                  </Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Table Ambience Status Bar */}
      <Pressable
        onPress={() => setIsPlayingAmbience(!isPlayingAmbience)}
        style={[
          styles.ambienceBar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <Text style={styles.ambienceWaveGlyph}>ılı.</Text>
        <View style={[styles.ambienceTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
          <Text style={[styles.ambienceKicker, type.caption, { color: colors.primary }]}>
            {t("tableAmbience").toUpperCase()}
          </Text>
          <Text style={[styles.ambienceTrack, type.caption, { color: colors.textSecondary }]}>
            {isPlayingAmbience ? t("nightWindCrickets") : "Ambience Muted"}
          </Text>
        </View>
        <Text style={styles.ambienceVolumeGlyph}>
          {isPlayingAmbience ? "🔊" : "🔇"}
        </Text>
      </Pressable>

      {/* Action Buttons */}
      <View style={styles.footerDock}>
        <GameButton
          label={`🧭  ${t("callNextRole", { role: firstRoleName }).toUpperCase()}  →`}
          onPress={onProceed}
          variant="gold"
          size="large"
          hasOrnaments
          style={styles.primaryBtn}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl + 40,
    gap: spacing.md,
  },
  subHeaderBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  phasePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  phaseMoonGlyph: {
    fontSize: 12,
  },
  phasePillText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  timerPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  timerHourglass: {
    fontSize: 11,
  },
  timerText: {
    fontWeight: "700",
    fontSize: 11,
  },
  heroCard: {
    width: "100%",
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    backgroundColor: "rgba(14, 20, 29, 0.95)",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  heroAuraBackdrop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.35,
  },
  heroMoonGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  heroWolfArtwork: {
    width: 120,
    height: 120,
    opacity: 0.45,
  },
  heroContent: {
    alignItems: "center",
    textAlign: "center",
    gap: 4,
    zIndex: 2,
  },
  covenantKicker: {
    letterSpacing: 2.2,
    fontWeight: "800",
    fontSize: 11,
  },
  covenantTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  stepperContainer: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  stepperHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  stepperTitle: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  stepperCount: {
    fontSize: 11,
  },
  stepperRow: {
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    paddingVertical: 2,
  },
  stepNode: {
    alignItems: "center",
    gap: 4,
    flex: 1,
  },
  stepIndicatorBar: {
    width: "100%",
    height: 3,
    borderRadius: 2,
  },
  stepLabel: {
    fontSize: 10,
    textAlign: "center",
  },
  stepDivider: {
    fontSize: 14,
    fontWeight: "800",
  },
  incantationCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  incantationHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  incantationTitleGroup: {
    alignItems: "center",
    gap: 6,
  },
  bookGlyph: {
    fontSize: 16,
  },
  incantationKicker: {
    fontWeight: "900",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  speakerBtn: {
    padding: 4,
  },
  speakerIcon: {
    fontSize: 16,
  },
  incantationScript: {
    fontStyle: "italic",
    lineHeight: 22,
    fontSize: 14,
  },
  guidanceBox: {
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    alignItems: "center",
    gap: 6,
    marginTop: spacing.xs,
  },
  eyeGlyph: {
    fontSize: 13,
  },
  guidanceText: {
    fontSize: 10,
    fontWeight: "700",
    flex: 1,
  },
  manifestSection: {
    gap: spacing.xs,
  },
  manifestHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  manifestHeaderLeft: {
    alignItems: "center",
    gap: 6,
  },
  manifestUsersIcon: {
    fontSize: 16,
  },
  manifestSectionTitle: {
    fontWeight: "900",
    letterSpacing: 0.8,
    fontSize: 14,
  },
  manifestStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#34D399",
  },
  manifestStatusText: {
    fontSize: 10,
    fontWeight: "800",
  },
  manifestGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  manifestCell: {
    width: "48.5%",
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: "center",
    gap: 6,
    minHeight: 46,
  },
  manifestAvatar: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarLetter: {
    fontSize: 11,
    fontWeight: "900",
  },
  manifestCellTexts: {
    flex: 1,
    minWidth: 0,
  },
  manifestCellName: {
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 15,
  },
  manifestCellSeat: {
    fontSize: 9,
  },
  statusCircle: {
    alignItems: "center",
    justifyContent: "center",
  },
  ambienceBar: {
    borderRadius: radii.md,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  ambienceWaveGlyph: {
    fontSize: 16,
    fontWeight: "900",
    color: "#D4AF37",
  },
  ambienceTexts: {
    flex: 1,
    gap: 1,
  },
  ambienceKicker: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  ambienceTrack: {
    fontSize: 11,
  },
  ambienceVolumeGlyph: {
    fontSize: 14,
  },
  footerDock: {
    marginTop: spacing.xs,
  },
  primaryBtn: {
    width: "100%",
  },
});
