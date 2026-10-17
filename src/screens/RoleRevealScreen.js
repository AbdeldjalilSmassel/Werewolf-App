import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  BackHandler,
  ScrollView,
  Pressable,
  Image,
} from "react-native";
import {
  useTheme,
  radii,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
  gothicTokens,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById, WEREWOLF_ICON } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleEmblem from "../components/RoleEmblem";

const PHASE = {
  NAME_ENTRY: "name-entry",
  READY_TO_REVEAL: "ready-to-reveal",
  REVEALED: "revealed",
};

const FACTION_SEALS = {
  werewolves: {
    seal: "SHADOW COVEN",
    alignment: "Coven of Shadows • Werewolf Alignment",
    latin: "† ARCANA CARNIS †",
    epithet: "Bloodline of the Lycan",
  },
  village: {
    seal: "VILLAGE ALLIANCE",
    alignment: "Village Alliance • Innocent Alignment",
    latin: "† ARCANA VIRTUTIS †",
    epithet: "Keepers of the Hearth",
  },
  neutral: {
    seal: "SOLITARY COVEN",
    alignment: "Solitary Path • Neutral Alignment",
    latin: "† ARCANA FATI †",
    epithet: "Bound by Secret Destinies",
  },
};

export default function RoleRevealScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    assignments,
    currentAssignment,
    currentPlayerIndex,
    totalPlayers,
    isComplete,
    recordCurrentPlayerName,
    markCurrentPlayerRevealed,
    advanceToNextPlayer,
    resetGame,
    resetSetup,
    isPlayerNameTaken,
  } = useGame();

  const [name, setName] = useState("");
  const [phase, setPhase] = useState(PHASE.NAME_ENTRY);
  const [nameError, setNameError] = useState(null);
  const [restartVisible, setRestartVisible] = useState(false);
  const [leaveVisible, setLeaveVisible] = useState(false);
  const [isShrouded, setIsShrouded] = useState(false);

  useEffect(() => {
    if (isComplete) {
      navigation.replace("Completion");
    }
  }, [isComplete, navigation]);

  useEffect(() => {
    if (!currentAssignment) return;
    setName(currentAssignment.playerName || "");
    setNameError(null);
    setIsShrouded(false);
    setPhase(
      currentAssignment.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
    );
  }, [currentAssignment?.playerId]);

  // Intercept the hardware back button on Android so mid-reveal
  // navigation always goes through the confirmation dialog
  useEffect(() => {
    const onBackPress = () => {
      setLeaveVisible(true);
      return true;
    };
    const subscription = BackHandler.addEventListener(
      "hardwareBackPress",
      onBackPress,
    );
    return () => subscription.remove();
  }, []);

  const activeAssignment = currentAssignment || {
    playerId: 0,
    playerName: "Tariq",
    roleId: "werewolf",
  };

  const role = getRoleById(activeAssignment.roleId);
  const factionKey = role?.faction || "werewolves";
  const factionMeta = FACTION_SEALS[factionKey] || FACTION_SEALS.werewolves;
  const isWerewolfFaction = factionKey === "werewolves";

  // Look for allied werewolves in the coven
  const wolfAllies = useMemo(() => {
    if (!isWerewolfFaction) return [];
    if (!assignments || assignments.length === 0) return ["Khalid"];
    const allies = assignments
      .filter(
        (a) =>
          a.playerId !== activeAssignment.playerId &&
          getRoleById(a.roleId)?.faction === "werewolves",
      )
      .map((a) => a.playerName || `${t("players").replace(/s$/, "")} ${a.playerId + 1}`);
    return allies.length > 0 ? allies : ["Khalid"];
  }, [isWerewolfFaction, assignments, activeAssignment.playerId, t]);

  const nextAssignment = assignments?.[currentPlayerIndex + 1];
  const nextPlayerName = nextAssignment?.playerName || (nextAssignment ? `${t("players").replace(/s$/, "")} ${currentPlayerIndex + 2}` : "Sarah");

  const handleReveal = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError("required");
      return;
    }
    if (isPlayerNameTaken(trimmed)) {
      setNameError("duplicate");
      return;
    }
    setNameError(null);
    recordCurrentPlayerName(trimmed);
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
  };

  const handleHide = () => {
    setIsShrouded(false);
    const nextIndex = currentPlayerIndex + 1;
    if (assignments && nextIndex < assignments.length) {
      const nextOne = assignments[nextIndex];
      setName(nextOne.playerName || "");
      setNameError(null);
      setPhase(
        nextOne.playerName ? PHASE.READY_TO_REVEAL : PHASE.NAME_ENTRY,
      );
    } else {
      setPhase(PHASE.NAME_ENTRY);
    }
    advanceToNextPlayer();
  };

  const handleReadyReveal = () => {
    markCurrentPlayerRevealed();
    setPhase(PHASE.REVEALED);
  };

  const handleRestart = () => {
    setRestartVisible(false);
    resetGame();
    navigation.replace("DistributionConfirmation");
  };

  const handleLeave = () => {
    setLeaveVisible(false);
    resetSetup();
    navigation.reset({ index: 0, routes: [{ name: "Main" }] });
  };

  const effectivePhase = !currentAssignment ? PHASE.REVEALED : phase;
  const backdropPhase =
    effectivePhase === PHASE.REVEALED
      ? isWerewolfFaction
        ? "werewolfWin"
        : "twilight"
      : "night";

  const currentPlayerLabel = activeAssignment.playerName || `${t("players").replace(/s$/, "")} ${currentPlayerIndex + 1}`;

  return (
    <ScreenContainer phase={backdropPhase} style={styles.screenContainer}>
      {/* Top Bar with Navigation Controls & Player Counter */}
      <View
        style={[
          styles.topBar,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <GameButton
          label={`↶ ${t("restart")}`}
          onPress={() => setRestartVisible(true)}
          variant="iron"
          size="compact"
          style={styles.topBtn}
        />

        <View style={[styles.playerCountPill, { borderColor: colors.primary }]}>
          <Text style={[styles.playerCountText, type.caption, { color: colors.primary }]}>
            {currentPlayerIndex + 1} / {totalPlayers}
          </Text>
        </View>

        <GameButton
          label={`✕ ${t("close")}`}
          onPress={() => setLeaveVisible(true)}
          variant="iron"
          size="compact"
          style={styles.topBtn}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Sacred Seal Privacy Pill Header */}
        <View style={styles.sealHeaderBlock}>
          <View
            style={[
              styles.sealPill,
              {
                backgroundColor: isWerewolfFaction
                  ? "rgba(158, 42, 43, 0.25)"
                  : "rgba(212, 175, 55, 0.16)",
                borderColor: isWerewolfFaction ? colors.danger : colors.primary,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <Text style={styles.sealPadlockGlyph}>🔒</Text>
            <Text
              style={[
                styles.sealPillText,
                type.caption,
                { color: isWerewolfFaction ? colors.danger : colors.primary },
              ]}
            >
              {t("sacredSealPrivate", { name: currentPlayerLabel }).toUpperCase()}
            </Text>
          </View>

          <Text style={[styles.sealSubtitle, type.caption, { color: colors.textSecondary }]}>
            {t("sacredSealWarning")}
          </Text>
        </View>

        {/* ================================================================= */}
        {/* PHASE 1: NAME ENTRY (When player names were not entered in setup) */}
        {/* ================================================================= */}
        {effectivePhase === PHASE.NAME_ENTRY && (
          <View style={styles.cardContainer}>
            <GothicCard variant="gold" elevated style={styles.entryCard}>
              <View style={[styles.sealCircle, { borderColor: colors.primary }]}>
                <Text style={styles.sealGlyph}>⚔️</Text>
              </View>

              <Text style={[styles.entryCardTitle, type.card, { color: colors.primary }]}>
                {t("secretRole")}
              </Text>

              <Text style={[styles.entryCardHint, type.body, { color: colors.textSecondary }]}>
                {t("secretRoleHint")}
              </Text>

              <View style={styles.inputWrapper}>
                <Text
                  style={[
                    styles.inputLabel,
                    type.caption,
                    { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {t("enterYourName").toUpperCase()}
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    {
                      color: colors.textPrimary,
                      borderColor: nameError ? colors.danger : colors.borderStrong,
                      backgroundColor: colors.surface,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  placeholder={t("namePlaceholder")}
                  placeholderTextColor={colors.textSecondary}
                  value={name}
                  onChangeText={(val) => {
                    setName(val);
                    if (nameError) setNameError(null);
                  }}
                  autoCorrect={false}
                  returnKeyType="done"
                  onSubmitEditing={handleReveal}
                />
                {nameError && (
                  <Text
                    style={[
                      styles.errorText,
                      { color: colors.danger, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {t(
                      nameError === "duplicate"
                        ? "nameAlreadyUsed"
                        : "nameRequired",
                    )}
                  </Text>
                )}
              </View>

              <GameButton
                label={`✨  ${t("revealMyRole").toUpperCase()}`}
                onPress={handleReveal}
                variant="gold"
                size="large"
                hasOrnaments
                style={styles.revealBtn}
              />
            </GothicCard>
          </View>
        )}

        {/* ================================================================= */}
        {/* PHASE 2: READY TO REVEAL (Pre-registered player waiting to reveal) */}
        {/* ================================================================= */}
        {effectivePhase === PHASE.READY_TO_REVEAL && (
          <View style={styles.cardContainer}>
            <GothicCard variant="gold" elevated style={styles.entryCard}>
              <View style={[styles.sealCircle, { borderColor: colors.primary }]}>
                <Text style={styles.sealGlyph}>✦</Text>
              </View>

              <Text style={[styles.entryCardTitle, type.display, { color: colors.primary }]}>
                {currentAssignment.playerName}
              </Text>

              <Text style={[styles.entryCardHint, type.body, { color: colors.textSecondary }]}>
                {t("secretRoleHint")}
              </Text>

              <GameButton
                label={`✨  ${t("revealMyRole").toUpperCase()}`}
                onPress={handleReadyReveal}
                variant="gold"
                size="large"
                hasOrnaments
                style={styles.revealBtn}
              />
            </GothicCard>
          </View>
        )}

        {/* ================================================================= */}
        {/* PHASE 3: REVEALED (Full Screen 04 Arcana Card Presentation)        */}
        {/* ================================================================= */}
        {effectivePhase === PHASE.REVEALED && (
          <View style={styles.cardContainer}>
            {/* The Main Arcana Card */}
            <View
              style={[
                styles.arcanaCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: isWerewolfFaction
                    ? "rgba(214, 40, 40, 0.45)"
                    : "rgba(212, 175, 55, 0.35)",
                },
                isWerewolfFaction
                  ? gothicElevation.crimsonGlow
                  : gothicElevation.goldGlow,
              ]}
            >
              {/* Card Grimoire Roman Header */}
              <View
                style={[
                  styles.arcanaHeaderBar,
                  {
                    borderBottomColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View style={[styles.grimoireNumRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                  <Text style={styles.grimoireGlyph}>⬡</Text>
                  <Text style={[styles.grimoireText, type.caption, { color: colors.primary }]}>
                    GRIMOIRE {['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI'][currentPlayerIndex] || (currentPlayerIndex + 1)}
                  </Text>
                </View>

                <View style={[styles.latinHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                  <Text style={[styles.latinText, type.caption, { color: colors.textSecondary }]}>
                    {factionMeta.latin}
                  </Text>
                  <Text style={styles.quillGlyph}>✒️</Text>
                </View>
              </View>

              {/* Artwork Banner with Wax Seal Overlay */}
              <View style={styles.artworkBanner}>
                {isWerewolfFaction ? (
                  <Image
                    source={require("../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
                    style={StyleSheet.absoluteFillObject}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.artworkAuraBackdrop}>
                    <View
                      style={[
                        styles.artworkMoonGlow,
                        {
                          backgroundColor: "rgba(212, 175, 55, 0.15)",
                        },
                      ]}
                    />
                    <RoleEmblem role={role} icon={role?.icon} size={130} />
                  </View>
                )}
                {/* Vignette overlays for contrast */}
                <View style={styles.bannerVignette} />

                {/* Faction Wax Seal Overlay Badge (Top Right) */}
                <View
                  style={[
                    styles.factionWaxSeal,
                    {
                      backgroundColor: isWerewolfFaction ? colors.danger : colors.primary,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <Text style={styles.factionSealGlyph}>
                    {isWerewolfFaction ? "🌙" : "🛡️"}
                  </Text>
                  <Text style={[styles.factionSealText, type.caption, { color: "#FFFFFF" }]}>
                    {factionMeta.seal}
                  </Text>
                </View>

                {/* True Arcana Revealed Pill (Bottom Center) */}
                <View style={styles.arcanaPillBottom}>
                  <View
                    style={[
                      styles.trueArcanaPill,
                      {
                        backgroundColor: "rgba(9, 12, 16, 0.88)",
                        borderColor: "rgba(255, 255, 255, 0.12)",
                      },
                    ]}
                  >
                    <Text style={[styles.trueArcanaText, type.caption, { color: colors.primary }]}>
                      {t("trueArcanaRevealed").toUpperCase()}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Role Title & Alignment Section */}
              <View style={styles.roleIdentitySection}>
                <Text style={[styles.roleEpithet, type.caption, { color: colors.primary }]}>
                  {factionMeta.epithet.toUpperCase()}
                </Text>

                <Text
                  style={[
                    styles.roleMainName,
                    type.display,
                    {
                      color: isWerewolfFaction
                        ? colors.danger
                        : colors.textPrimary,
                    },
                  ]}
                >
                  {localize(role.names).toUpperCase()}
                </Text>

                <View
                  style={[
                    styles.alignmentChip,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.border,
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.alignmentDot,
                      { backgroundColor: isWerewolfFaction ? colors.danger : colors.primary },
                    ]}
                  />
                  <Text style={[styles.alignmentText, type.caption, { color: colors.textSecondary }]}>
                    {isWerewolfFaction
                      ? t("covenShadows")
                      : factionKey === "neutral"
                      ? t("solitaryCoven")
                      : t("villageAlliance")}
                  </Text>
                </View>
              </View>

              {/* Nightly Mandate Flavour & Duty Box */}
              <View
                style={[
                  styles.mandateBox,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <View style={styles.mandateIconContainer}>
                  <Text style={styles.mandateIconGlyph}>
                    {isWerewolfFaction ? "🩸" : "📜"}
                  </Text>
                </View>

                <View style={[styles.mandateTexts, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                  <Text style={[styles.mandateHeader, type.caption, { color: colors.primary }]}>
                    {t("nightlyMandate").toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.mandateBody,
                      type.body,
                      { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
                    ]}
                  >
                    {localize(role.descriptions)}
                  </Text>
                </View>
              </View>

              {/* Allied Pack Intel Box (For Werewolves) */}
              {isWerewolfFaction && wolfAllies.length > 0 && (
                <View
                  style={[
                    styles.intelBox,
                    {
                      backgroundColor: "rgba(158, 42, 43, 0.15)",
                      borderColor: "rgba(214, 40, 40, 0.35)",
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                  ]}
                >
                  <View style={[styles.intelLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                    <View style={styles.intelAvatarCircle}>
                      <Text style={styles.intelAvatarGlyph}>🐺</Text>
                    </View>
                    <View style={{ alignItems: isRTL ? "flex-end" : "flex-start" }}>
                      <Text style={[styles.intelKicker, type.caption, { color: colors.primary }]}>
                        {t("packBrotherRevealed").toUpperCase()}
                      </Text>
                      <Text style={[styles.intelName, type.card, { color: colors.textPrimary }]}>
                        {wolfAllies.join(", ")}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.alliedBadge, { borderColor: colors.danger }]}>
                    <Text style={styles.alliedEyeGlyph}>👁</Text>
                    <Text style={[styles.alliedText, type.caption, { color: colors.danger }]}>
                      {t("allied").toUpperCase()}
                    </Text>
                  </View>
                </View>
              )}

              {/* Interactive Privacy Peek Shroud Trigger */}
              <Pressable
                onPressIn={() => setIsShrouded(true)}
                onPressOut={() => setIsShrouded(false)}
                style={[
                  styles.shroudTriggerBtn,
                  {
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.border,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                <Text style={styles.shroudTriggerGlyph}>👁‍🗨</Text>
                <Text style={[styles.shroudTriggerText, type.caption, { color: colors.primary }]}>
                  {t("holdToShroud").toUpperCase()}
                </Text>
              </Pressable>

              {/* Shroud Cover Overlay (Rendered when shrouded) */}
              {isShrouded && (
                <View style={styles.shroudOverlay}>
                  <View style={[styles.shroudShieldWrap, { borderColor: colors.primary }]}>
                    <Text style={styles.shroudShieldGlyph}>🛡️</Text>
                  </View>
                  <Text style={[styles.shroudOverlayTitle, type.card, { color: colors.textPrimary }]}>
                    {t("parchmentShrouded")}
                  </Text>
                  <Text style={[styles.shroudOverlayDesc, type.body, { color: colors.textSecondary }]}>
                    {t("shroudReleaseHint")}
                  </Text>
                </View>
              )}
            </View>

            {/* Table Turn & Pass Controls Dock */}
            <View style={styles.turnControlsDock}>
              <GameButton
                label={`🛡️  ${t("understandRole").toUpperCase()}`}
                onPress={handleHide}
                variant="crimson"
                size="large"
                hasOrnaments
                style={styles.confirmRoleBtn}
              />

              {nextPlayerName ? (
                <View style={styles.passNextRow}>
                  <View style={[styles.passNextHeader, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                    <Text style={styles.passNextGlyph}>📱</Text>
                    <Text style={[styles.passNextText, type.card, { color: colors.primary }]}>
                      {t("passNext", { name: nextPlayerName }).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={[styles.passNextHint, type.caption, { color: colors.textSecondary }]}>
                    {t("passFlatHint")}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>
        )}
      </ScrollView>

      {/* Confirmation Dialogs */}
      <ConfirmDialog
        visible={restartVisible}
        title={t("restartConfirmTitle")}
        body={t("restartConfirmBody")}
        confirmLabel={t("restart")}
        cancelLabel={t("cancel")}
        onConfirm={handleRestart}
        onCancel={() => setRestartVisible(false)}
      />

      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={handleLeave}
        onCancel={() => setLeaveVisible(false)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    maxWidth: 390,
    width: "100%",
    alignSelf: "center",
  },
  topBar: {
    height: 52,
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  topBtn: {
    flex: 1,
    minWidth: 0,
  },
  playerCountPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    backgroundColor: "rgba(14, 20, 29, 0.9)",
  },
  playerCountText: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 12,
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xxl + 20,
    alignItems: "center",
  },
  sealHeaderBlock: {
    alignItems: "center",
    marginBottom: spacing.md,
    width: "100%",
  },
  sealPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: 4,
  },
  sealPadlockGlyph: {
    fontSize: 12,
  },
  sealPillText: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  sealSubtitle: {
    fontSize: 11,
    textAlign: "center",
  },
  cardContainer: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
  },
  entryCard: {
    width: "100%",
    alignItems: "center",
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  sealCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  sealGlyph: {
    fontSize: 26,
  },
  entryCardTitle: {
    fontWeight: "900",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  entryCardHint: {
    textAlign: "center",
    paddingHorizontal: spacing.sm,
    fontSize: 13,
    lineHeight: 18,
  },
  inputWrapper: {
    width: "100%",
    marginTop: spacing.md,
    gap: 4,
  },
  inputLabel: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 11,
  },
  input: {
    width: "100%",
    borderWidth: gothicBorders.beveled,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 16,
    minHeight: 48,
  },
  errorText: {
    fontSize: 12,
    fontWeight: "700",
    marginTop: 2,
  },
  revealBtn: {
    width: "100%",
    marginTop: spacing.lg,
  },
  arcanaCard: {
    width: "100%",
    borderRadius: radii.md,
    borderWidth: 1,
    overflow: "hidden",
    position: "relative",
  },
  arcanaHeaderBar: {
    height: 40,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    backgroundColor: "rgba(14, 20, 29, 0.95)",
  },
  grimoireNumRow: {
    alignItems: "center",
    gap: 4,
  },
  grimoireGlyph: {
    fontSize: 12,
    color: "#D4AF37",
  },
  grimoireText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 11,
  },
  latinHeaderRow: {
    alignItems: "center",
    gap: 4,
  },
  latinText: {
    fontStyle: "italic",
    letterSpacing: 0.8,
    fontSize: 10,
  },
  quillGlyph: {
    fontSize: 11,
  },
  artworkBanner: {
    height: 195,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    backgroundColor: "rgba(9, 12, 16, 0.9)",
    overflow: "hidden",
  },
  bannerVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(10, 14, 20, 0.2)",
  },
  artworkAuraBackdrop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  artworkMoonGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  factionWaxSeal: {
    position: "absolute",
    top: 10,
    right: 10,
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  factionSealGlyph: {
    fontSize: 10,
  },
  factionSealText: {
    fontWeight: "900",
    letterSpacing: 1,
    fontSize: 9,
  },
  arcanaPillBottom: {
    position: "absolute",
    bottom: 8,
    alignItems: "center",
  },
  trueArcanaPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  trueArcanaText: {
    fontWeight: "800",
    letterSpacing: 1.5,
    fontSize: 10,
  },
  roleIdentitySection: {
    alignItems: "center",
    paddingTop: spacing.md,
    paddingHorizontal: spacing.md,
    gap: 4,
  },
  roleEpithet: {
    letterSpacing: 2,
    fontWeight: "800",
    fontSize: 11,
  },
  roleMainName: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "900",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  alignmentChip: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginTop: 2,
  },
  alignmentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  alignmentText: {
    fontWeight: "700",
    letterSpacing: 0.8,
    fontSize: 11,
  },
  mandateBox: {
    marginHorizontal: spacing.md,
    marginTop: spacing.md,
    padding: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    gap: spacing.sm,
    alignItems: "flex-start",
  },
  mandateIconContainer: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1,
  },
  mandateIconGlyph: {
    fontSize: 18,
  },
  mandateTexts: {
    flex: 1,
    gap: 2,
  },
  mandateHeader: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  mandateBody: {
    fontSize: 12,
    lineHeight: 18,
  },
  intelBox: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "space-between",
  },
  intelLeft: {
    alignItems: "center",
    gap: spacing.sm,
    flex: 1,
  },
  intelAvatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(158, 42, 43, 0.4)",
    alignItems: "center",
    justifyContent: "center",
  },
  intelAvatarGlyph: {
    fontSize: 16,
  },
  intelKicker: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  intelName: {
    fontWeight: "800",
    fontSize: 13,
  },
  alliedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  alliedEyeGlyph: {
    fontSize: 12,
  },
  alliedText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 10,
  },
  shroudTriggerBtn: {
    margin: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  shroudTriggerGlyph: {
    fontSize: 16,
  },
  shroudTriggerText: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  shroudOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(9, 12, 16, 0.97)",
    borderRadius: radii.md,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.sm,
    zIndex: 50,
  },
  shroudShieldWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    marginBottom: spacing.xs,
  },
  shroudShieldGlyph: {
    fontSize: 28,
  },
  shroudOverlayTitle: {
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  shroudOverlayDesc: {
    textAlign: "center",
    fontSize: 13,
    lineHeight: 18,
  },
  turnControlsDock: {
    width: "100%",
    marginTop: spacing.md,
    gap: spacing.sm,
    alignItems: "center",
  },
  confirmRoleBtn: {
    width: "100%",
  },
  passNextRow: {
    alignItems: "center",
    gap: 2,
    marginTop: spacing.xs,
  },
  passNextHeader: {
    alignItems: "center",
    gap: 6,
  },
  passNextGlyph: {
    fontSize: 14,
  },
  passNextText: {
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 12,
  },
  passNextHint: {
    fontSize: 11,
  },
});
