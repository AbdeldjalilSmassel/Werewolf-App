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
import { getRoleById } from "../../data/roles";
import GameButton from "../../components/GameButton";

export default function NightIntroView({ nightNumber, gameState, onProceed }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [isPlayingAmbience, setIsPlayingAmbience] = useState(true);

  const players = gameState?.players && gameState.players.length > 0 ? gameState.players : [
    { id: "p1", name: "Tariq", alive: true, roleId: "werewolf" },
    { id: "p2", name: "Sarah", alive: true, roleId: "villager" },
    { id: "p3", name: "Khalid", alive: true, roleId: "werewolf" },
    { id: "p4", name: "Maya", alive: true, roleId: "seer" },
    { id: "p5", name: "Liam", alive: true, roleId: "doctor" },
    { id: "p6", name: "Elena", alive: true, roleId: "witch" },
    { id: "p7", name: "Omar", alive: true, roleId: "villager" },
    { id: "p8", name: "Nora", alive: true, roleId: "hunter" },
    { id: "p9", name: "David", alive: true, roleId: "villager" },
    { id: "p10", name: "Anya", alive: true, roleId: "villager" },
  ];
  const alivePlayers = players.filter((p) => p.alive);
  const fallenCount = players.length - alivePlayers.length;

  const currentActions = gameState?.currentNightActions || [
    { roleId: "werewolf", type: "kill" },
    { roleId: "seer", type: "investigate" },
    { roleId: "witch", type: "potion" },
  ];
  const firstAction = currentActions[0];
  const firstRole = firstAction ? getRoleById(firstAction.roleId) : null;
  const firstRoleName = firstRole ? localize(firstRole.names) : "THE SEER";

  // Build the 5-step sequence matching Stitch Screen 05
  const sequenceSteps = [
    { key: "dusk", label: "Dusk", active: true },
    { key: "wolves", label: "Wolves", active: true },
    { key: "seer", label: "Seer", active: false },
    { key: "witch", label: "Witch", active: false },
    { key: "dawn", label: "Dawn", active: false },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Hero Wolf Artwork Banner with Integrated Badges */}
      <View style={[styles.heroCard, { borderColor: colors.border }]}>
        <Image
          source={require("../../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
          style={StyleSheet.absoluteFillObject}
          resizeMode="cover"
        />
        <View style={styles.heroVignette} />

        {/* Top Badges inside Hero Card */}
        <View
          style={[
            styles.heroTopRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <View style={[styles.phasePill, { backgroundColor: "rgba(14, 20, 29, 0.85)", borderColor: colors.primary }]}>
            <Text style={styles.phaseMoonGlyph}>🌙</Text>
            <Text style={[styles.phasePillText, type.caption, { color: colors.primary }]}>
              {`NIGHT ${nightNumber || 1} PHASE`}
            </Text>
          </View>

          <View style={[styles.timerPill, { backgroundColor: "rgba(14, 20, 29, 0.85)", borderColor: "rgba(255, 255, 255, 0.15)" }]}>
            <Text style={styles.timerHourglass}>⏳</Text>
            <Text style={[styles.timerText, type.caption, { color: colors.textPrimary }]}>
              01:39
            </Text>
          </View>
        </View>

        {/* Bottom Title inside Hero Card */}
        <View style={[styles.heroBottomContent, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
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
          <Text style={[styles.stepperTitle, type.caption, { color: colors.textSecondary }]}>
            {t("invocationSequence").toUpperCase()}
          </Text>
          <Text style={[styles.stepperCount, type.caption, { color: colors.primary, fontWeight: "800" }]}>
            Step 2 of 5
          </Text>
        </View>

        <View
          style={[
            styles.stepperRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {sequenceSteps.map((step) => (
            <View key={step.key} style={styles.stepNode}>
              <View
                style={[
                  styles.stepIndicatorBar,
                  {
                    backgroundColor: step.active
                      ? colors.primary
                      : "rgba(255, 255, 255, 0.12)",
                  },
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
          ))}
        </View>
      </View>

      {/* Narrator Incantation Parchment Card */}
      <View style={[styles.incantationCard, { backgroundColor: "#F8E7A2", borderColor: "#DFCA76" }]}>
        <View
          style={[
            styles.incantationHeaderRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <View style={[styles.incantationTitleGroup, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <Text style={styles.bookGlyph}>📖</Text>
            <Text style={[styles.incantationKicker, type.caption, { color: "#2D1B06" }]}>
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
            { color: "#1D1305", textAlign: isRTL ? "right" : "left" },
          ]}
        >
          “The village of Ravenwood sleeps into frozen silence... Close your eyes, all souls. Werewolves of the mist, awaken and open your eyes. Behold your pack in stillness.”
        </Text>

        <View
          style={[
            styles.guidanceBox,
            {
              backgroundColor: "rgba(45, 27, 6, 0.08)",
              borderColor: "rgba(45, 27, 6, 0.16)",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <Text style={styles.eyeGlyph}>👁</Text>
          <Text
            style={[
              styles.guidanceText,
              type.caption,
              { color: "#2D1B06", textAlign: isRTL ? "right" : "left" },
            ]}
          >
            CONFIRM MUTUAL EYE CONTACT BEFORE TALLYING TARGET
          </Text>
        </View>
      </View>

      {/* Village Manifest Section */}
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

            <View style={[styles.manifestStatusBadge, { backgroundColor: "rgba(14, 20, 29, 0.85)", borderColor: colors.border }]}>
              <View style={styles.greenDot} />
              <Text style={[styles.manifestStatusText, type.caption, { color: colors.textPrimary }]}>
                {`${alivePlayers.length} ALIVE • ${fallenCount} FALLEN`}
              </Text>
            </View>
          </View>

          {/* 2-Column Quick Matrix */}
          <View style={styles.manifestGrid}>
            {players.map((player) => (
              <View
                key={player.id}
                style={[
                  styles.manifestCell,
                  {
                    backgroundColor: colors.surface,
                    borderColor: player.alive ? colors.border : "rgba(255, 255, 255, 0.08)",
                    opacity: player.alive ? 1 : 0.45,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View
                  style={[
                    styles.manifestAvatar,
                    {
                      backgroundColor: player.alive ? "rgba(255, 255, 255, 0.06)" : "rgba(158, 42, 43, 0.2)",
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
                  <Text style={[styles.manifestCellSeat, type.caption, { color: player.alive ? "#34D399" : colors.danger }]}>
                    {player.alive ? "ALIVE" : "FALLEN"}
                  </Text>
                </View>

                <View style={[styles.radioCircle, { borderColor: player.alive ? "rgba(255, 255, 255, 0.25)" : colors.danger }]} />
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
            {isPlayingAmbience ? `${t("nightWindCrickets")} (Playing)` : "Ambience Muted"}
          </Text>
        </View>
        <Text style={styles.ambienceVolumeGlyph}>
          {isPlayingAmbience ? "🔊" : "🔇"}
        </Text>
      </Pressable>

      {/* Action Buttons */}
      <View style={styles.footerDock}>
        <GameButton
          label={`🧭  CALL NEXT ROLE: ${firstRoleName.toUpperCase()}  →`}
          onPress={onProceed}
          variant="gold"
          size="large"
          hasOrnaments
          style={styles.primaryBtn}
        />

        <View
          style={[
            styles.secondaryActionRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GameButton
            label="⏭  SKIP TURN"
            onPress={onProceed}
            variant="iron"
            size="medium"
            style={styles.secondaryBtn}
          />
          <GameButton
            label="☷  FULL MANIFEST"
            onPress={() => {}}
            variant="iron"
            size="medium"
            style={styles.secondaryBtn}
          />
        </View>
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
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  heroCard: {
    width: "100%",
    height: 185,
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
    justifyContent: "space-between",
    padding: spacing.md,
  },
  heroVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.45)",
  },
  heroTopRow: {
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 2,
  },
  heroBottomContent: {
    zIndex: 2,
    gap: 2,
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
    paddingVertical: 4,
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
  covenantKicker: {
    letterSpacing: 2,
    fontWeight: "800",
    fontSize: 10,
  },
  covenantTitle: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "900",
    letterSpacing: 0.8,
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
    gap: 6,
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
  incantationCard: {
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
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
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(45, 27, 6, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  speakerIcon: {
    fontSize: 14,
  },
  incantationScript: {
    fontStyle: "italic",
    lineHeight: 22,
    fontSize: 14.5,
  },
  guidanceBox: {
    borderRadius: radii.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    alignItems: "center",
    gap: 6,
    marginTop: spacing.xs,
  },
  eyeGlyph: {
    fontSize: 13,
  },
  guidanceText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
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
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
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
    gap: spacing.xs,
  },
  primaryBtn: {
    width: "100%",
  },
  secondaryActionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  secondaryBtn: {
    flex: 1,
  },
});
