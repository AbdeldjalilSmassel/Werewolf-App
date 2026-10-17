import React from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../../theme";
import { useI18n } from "../../i18n";
import { WINNERS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import GameButton from "../../components/GameButton";
import RoleIcon from "../../components/RoleIcon";

export default function GameOverView({
  gameState,
  onPlayAgain,
  onViewRoster,
  onReturnHome,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { winner, winReason, players = [] } = gameState || {};

  const isWolfWin = winner === WINNERS.WEREWOLF;
  const isLoversWin = winner === WINNERS.LOVERS;
  const isDraw = winner === WINNERS.DRAW;
  const isVillageWin = winner === WINNERS.VILLAGE || (!isWolfWin && !isLoversWin && !isDraw);

  // Victory Titles & Ribbons
  let ribbonText = "VILLAGE WINS!";
  let defaultReason = "The werewolves have been eliminated.";
  let crestThemeColor = "#D4AF37"; // Gold

  if (isVillageWin) {
    ribbonText = "VILLAGE WINS!";
    defaultReason = "The werewolves have been eliminated.";
    crestThemeColor = "#D4AF37";
  } else if (isWolfWin) {
    ribbonText = "WEREWOLVES WIN!";
    defaultReason = "The werewolves have devoured the village.";
    crestThemeColor = "#E63946";
  } else if (isLoversWin) {
    ribbonText = "LOVERS WIN!";
    defaultReason = "Love has triumphed over the darkness.";
    crestThemeColor = "#D4AF37";
  } else if (isDraw) {
    ribbonText = "GAME DRAW!";
    defaultReason = "No souls remain standing in the village.";
    crestThemeColor = "#8E9AA8";
  }

  const finalWinReason = winReason || defaultReason;
  const livingPlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);

  // Sunburst ray angles (16 radial rays)
  const sunburstAngles = [0, 22.5, 45, 67.5, 90, 112.5, 135, 157.5, 180, 202.5, 225, 247.5, 270, 292.5, 315, 337.5];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* ============================================================== */}
      {/* HERO SECTION: SUNBURST, LAUREL WREATH, CASTLE MEDALLION & RIBBON */}
      {/* ============================================================== */}
      <View style={styles.heroSection}>
        {/* Radial Sunburst Rays behind the crest */}
        <View style={styles.sunburstContainer} pointerEvents="none">
          {sunburstAngles.map((angle) => (
            <View
              key={angle}
              style={[
                styles.sunburstRay,
                {
                  transform: [{ rotate: `${angle}deg` }],
                  backgroundColor: isWolfWin
                    ? "rgba(230, 57, 70, 0.12)"
                    : "rgba(212, 175, 55, 0.12)",
                },
              ]}
            />
          ))}
        </View>

        {/* Central Circular Medallion Frame */}
        <View
          style={[
            styles.medallionOuter,
            {
              borderColor: crestThemeColor,
              shadowColor: crestThemeColor,
            },
          ]}
        >
          {/* Outer Laurel Wreath Leaves hugging the medallion */}
          <View style={styles.laurelRing} pointerEvents="none">
            {/* Left Branch Leaves */}
            <View style={[styles.laurelLeafNode, { top: 20, left: -14, transform: [{ rotate: "-45deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 50, left: -22, transform: [{ rotate: "-20deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 85, left: -22, transform: [{ rotate: "15deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 120, left: -14, transform: [{ rotate: "45deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>

            {/* Right Branch Leaves */}
            <View style={[styles.laurelLeafNode, { top: 20, right: -14, transform: [{ rotate: "45deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 50, right: -22, transform: [{ rotate: "20deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 85, right: -22, transform: [{ rotate: "-15deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
            <View style={[styles.laurelLeafNode, { top: 120, right: -14, transform: [{ rotate: "-45deg" }] }]}>
              <View style={[styles.laurelLeafFill, { backgroundColor: crestThemeColor }]} />
            </View>
          </View>

          {/* Inner Golden Rim */}
          <View
            style={[
              styles.medallionInner,
              {
                borderColor: isWolfWin
                  ? "rgba(230, 57, 70, 0.45)"
                  : "rgba(212, 175, 55, 0.5)",
                backgroundColor: isWolfWin ? "#24090C" : "#1D150E",
              },
            ]}
          >
            {/* Medallion Sky Glow */}
            <View
              style={[
                styles.medallionSkyGlow,
                {
                  backgroundColor: isWolfWin
                    ? "rgba(230, 57, 70, 0.32)"
                    : "rgba(229, 184, 105, 0.28)",
                },
              ]}
            />

            {/* Medallion Skyline / Artwork Silhouette */}
            {isWolfWin ? (
              // Werewolf Victory: Blood Moon & Howling Lycan Silhouette
              <View style={styles.wolfSkyline}>
                <View style={styles.bloodMoon} />
                <Text style={styles.wolfSilhouetteGlyph}>🐺</Text>
                <View style={styles.jaggedCliff} />
              </View>
            ) : isLoversWin ? (
              // Lovers Victory: Moon & Heart Silhouettes
              <View style={styles.loversSkyline}>
                <View style={[styles.bloodMoon, { backgroundColor: "#FFD166" }]} />
                <Text style={styles.loversSilhouetteGlyph}>💘</Text>
              </View>
            ) : (
              // Village Victory: Gothic Castle / Manor with glowing windows
              <View style={styles.castleSkyline}>
                {/* Distant spires */}
                <View style={[styles.castleSpire, { left: 24, height: 42 }]} />
                <View style={[styles.castleSpire, { right: 24, height: 42 }]} />

                {/* Central Grand Manor Spire */}
                <View style={styles.centralTower}>
                  <View style={styles.spireRoof} />
                  <View style={styles.spireBody}>
                    <View style={styles.glowingWindowLarge} />
                  </View>
                </View>

                {/* Left Gabled Wing */}
                <View style={styles.castleWingLeft}>
                  <View style={styles.wingRoof} />
                  <View style={styles.wingBody}>
                    <View style={styles.glowingWindowSmall} />
                  </View>
                </View>

                {/* Right Gabled Wing */}
                <View style={styles.castleWingRight}>
                  <View style={styles.wingRoof} />
                  <View style={styles.wingBody}>
                    <View style={styles.glowingWindowSmall} />
                  </View>
                </View>

                {/* Manor Foundation */}
                <View style={styles.castleBase} />
              </View>
            )}
          </View>
        </View>

        {/* Heraldic Ribbon Banner Across Medallion */}
        <View style={styles.ribbonWrapper}>
          {/* Left Ribbon Notch / Swallowtail Tail Fold */}
          <View
            style={[
              styles.ribbonTailLeft,
              {
                backgroundColor: isWolfWin ? "#590D13" : "#5A1015",
                borderColor: isWolfWin ? "#8C1820" : "#7A141A",
              },
            ]}
          >
            <View style={styles.ribbonNotchLeft} />
          </View>

          {/* Main Crimson Banner Body */}
          <View
            style={[
              styles.ribbonBody,
              {
                backgroundColor: isWolfWin ? "#8C1820" : "#941B23",
                borderColor: isWolfWin ? "#E63946" : "#E5B869",
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                type.display,
                styles.ribbonText,
                { color: "#FAF2E1" },
              ]}
            >
              {ribbonText}
            </Text>
          </View>

          {/* Right Ribbon Notch / Swallowtail Tail Fold */}
          <View
            style={[
              styles.ribbonTailRight,
              {
                backgroundColor: isWolfWin ? "#590D13" : "#5A1015",
                borderColor: isWolfWin ? "#8C1820" : "#7A141A",
              },
            ]}
          >
            <View style={styles.ribbonNotchRight} />
          </View>
        </View>

        {/* Ornamental Divider: Filigree */}
        <View style={styles.filigreeContainer}>
          <Text style={[styles.filigreeText, { color: crestThemeColor }]}>
            ◈ ───────── ❖ ───────── ◈
          </Text>
        </View>

        {/* Victory Explanation Subtitle */}
        <Text style={[styles.winReasonText, type.body]}>
          {finalWinReason}
        </Text>

        {/* Small Bottom Gold Diamond */}
        <Text style={[styles.diamondGlyph, { color: crestThemeColor }]}>◇</Text>

        {/* Silhouetted Cheering Villagers Foreground Scene */}
        <View style={styles.crowdContainer} pointerEvents="none">
          {/* Cheering Villagers Silhouette Layer */}
          <View style={styles.crowdRow}>
            {/* Person 1 (cheering left with raised arm) */}
            <View style={styles.villagerFig}>
              <View style={styles.villagerArmLeft} />
              <View style={styles.villagerHead} />
              <View style={styles.villagerShoulders} />
            </View>
            {/* Person 2 (torchbearer) */}
            <View style={styles.villagerFig}>
              <View style={styles.torchFlame} />
              <View style={styles.torchStick} />
              <View style={styles.villagerHead} />
              <View style={styles.villagerShoulders} />
            </View>
            {/* Person 3 (celebrating center) */}
            <View style={styles.villagerFig}>
              <View style={styles.villagerArmBoth} />
              <View style={styles.villagerHeadCenter} />
              <View style={styles.villagerShouldersCenter} />
            </View>
            {/* Person 4 (cheering right) */}
            <View style={styles.villagerFig}>
              <View style={styles.villagerHead} />
              <View style={styles.villagerArmRight} />
              <View style={styles.villagerShoulders} />
            </View>
            {/* Person 5 (cheering far right) */}
            <View style={styles.villagerFig}>
              <View style={styles.torchFlame} />
              <View style={styles.torchStickRight} />
              <View style={styles.villagerHead} />
              <View style={styles.villagerShoulders} />
            </View>
          </View>
          {/* Base shadow for the crowd */}
          <View style={styles.crowdGround} />
        </View>
      </View>

      {/* ============================================================== */}
      {/* ROSTER BREAKDOWN: SURVIVING HEROES & FALLEN MARTYRS            */}
      {/* ============================================================== */}
      <View style={styles.rosterSection}>
        {/* Surviving Section Header */}
        <View style={styles.rosterHeaderRow}>
          <Text style={[styles.rosterSectionTitle, type.card, { color: colors.primary }]}>
            ◈ {isWolfWin ? "SURVIVING WEREWOLVES" : "SURVIVING HEROES"} ({livingPlayers.length}) ◈
          </Text>
        </View>

        {/* Living Players 2-Column Grid */}
        <View style={styles.playerGrid}>
          {livingPlayers.map((player) => {
            const role = getRoleById(player.roleId);
            const isPlayerWolf = role?.faction === "werewolves";

            return (
              <View
                key={player.id}
                style={[
                  styles.playerCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: isPlayerWolf
                      ? "rgba(230, 57, 70, 0.45)"
                      : colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                ]}
              >
                {/* Avatar Badge with Living Status */}
                <View
                  style={[
                    styles.avatarBadge,
                    {
                      borderColor: isPlayerWolf ? colors.danger : colors.primary,
                      backgroundColor: isPlayerWolf
                        ? "rgba(230, 57, 70, 0.15)"
                        : "rgba(212, 175, 55, 0.15)",
                    },
                  ]}
                >
                  <Text style={styles.avatarIcon}>👤</Text>
                  <View style={styles.aliveIndicatorDot} />
                </View>

                {/* Info Column */}
                <View style={styles.playerInfoCol}>
                  <View style={[styles.nameRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.playerName,
                        type.body,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {player.name}
                    </Text>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: isPlayerWolf ? colors.danger : colors.success },
                      ]}
                    />
                  </View>
                  <View style={[styles.roleRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                    <RoleIcon role={role} size={15} />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.roleBadgeText,
                        type.caption,
                        {
                          color: isPlayerWolf ? colors.danger : colors.primary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {role ? localize(role.names) : player.roleId}
                    </Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Fallen Players Section (if any) */}
        {deadPlayers.length > 0 && (
          <>
            <View style={[styles.rosterHeaderRow, { marginTop: spacing.sm }]}>
              <Text
                style={[
                  styles.rosterSectionTitle,
                  type.card,
                  { color: colors.textSecondary },
                ]}
              >
                ◈ THE FALLEN MARTYRS ({deadPlayers.length}) ◈
              </Text>
            </View>

            <View style={styles.playerGrid}>
              {deadPlayers.map((player) => {
                const role = getRoleById(player.roleId);
                const isPlayerWolf = role?.faction === "werewolves";

                return (
                  <View
                    key={player.id}
                    style={[
                      styles.playerCard,
                      styles.deadPlayerCard,
                      {
                        backgroundColor: colors.surfaceVariant,
                        borderColor: colors.border,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    {/* Tombstone Avatar */}
                    <View style={styles.tombstoneBadge}>
                      <Text style={styles.tombstoneIcon}>⚰️</Text>
                    </View>

                    {/* Info Column */}
                    <View style={styles.playerInfoCol}>
                      <View style={[styles.nameRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.playerName,
                            type.body,
                            {
                              color: colors.textSecondary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {player.name}
                        </Text>
                        <View style={[styles.statusDot, { backgroundColor: colors.textTertiary }]} />
                      </View>
                      <View style={[styles.roleRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                        <RoleIcon role={role} size={15} />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.roleBadgeText,
                            type.caption,
                            {
                              color: isPlayerWolf ? colors.danger : colors.textTertiary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {role ? localize(role.names) : player.roleId}
                        </Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          </>
        )}
      </View>

      {/* ============================================================== */}
      {/* BOTTOM ACTION BUTTONS: MATCHING STITCH SCREEN 10               */}
      {/* ============================================================== */}
      <View style={styles.actionContainer}>
        {/* Play Again (Primary CTA) */}
        <GameButton
          label={`⚔️  ${t("playAgain").toUpperCase()}`}
          onPress={onPlayAgain}
          variant="crimson"
          size="large"
          hasOrnaments
        />

        {/* View Narrator Roster (Secondary CTA) */}
        <GameButton
          label={`📜  ${t("exitToRoster").toUpperCase()}`}
          variant="iron"
          size="regular"
          onPress={onViewRoster}
        />

        {/* Return to Lobby / Main Menu (Matching Stitch's bottom card button) */}
        <Pressable
          onPress={onReturnHome}
          style={({ pressed }) => [
            styles.lobbyButton,
            {
              backgroundColor: colors.surface,
              borderColor: crestThemeColor,
            },
            pressed && styles.lobbyButtonPressed,
          ]}
        >
          <Text style={styles.lobbyButtonIcon}>🏠</Text>
          <Text
            style={[
              styles.lobbyButtonText,
              type.card,
              { color: crestThemeColor },
            ]}
          >
            {t("returnToMainMenu").toUpperCase()}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl + 20,
    gap: spacing.md,
  },

  /* ------------------------------------------------------------- */
  /* HERO SECTION & MEDALLION STYLING                              */
  /* ------------------------------------------------------------- */
  heroSection: {
    alignItems: "center",
    paddingTop: spacing.xs,
    position: "relative",
  },
  sunburstContainer: {
    position: "absolute",
    top: -10,
    width: 300,
    height: 300,
    alignItems: "center",
    justifyContent: "center",
  },
  sunburstRay: {
    position: "absolute",
    width: 3.5,
    height: 290,
    borderRadius: 2,
  },

  /* Medallion */
  medallionOuter: {
    width: 164,
    height: 164,
    borderRadius: 82,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
    position: "relative",
  },
  laurelRing: {
    ...StyleSheet.absoluteFillObject,
  },
  laurelLeafNode: {
    position: "absolute",
    width: 16,
    height: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  laurelLeafFill: {
    width: 12,
    height: 18,
    borderRadius: 6,
    borderTopLeftRadius: 12,
    borderBottomRightRadius: 12,
    opacity: 0.85,
    shadowColor: "#D4AF37",
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  medallionInner: {
    width: 152,
    height: 152,
    borderRadius: 76,
    borderWidth: 1.5,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "flex-end",
    position: "relative",
  },
  medallionSkyGlow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 90,
  },

  /* Gothic Castle inside medallion */
  castleSkyline: {
    width: "100%",
    height: 110,
    alignItems: "center",
    justifyContent: "flex-end",
    position: "relative",
  },
  centralTower: {
    width: 32,
    height: 64,
    alignItems: "center",
    zIndex: 3,
  },
  spireRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 32,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#0A0D14",
  },
  spireBody: {
    width: 26,
    height: 32,
    backgroundColor: "#0A0D14",
    alignItems: "center",
    paddingTop: 4,
  },
  glowingWindowLarge: {
    width: 7,
    height: 12,
    borderRadius: 3.5,
    backgroundColor: "#FFD166",
    shadowColor: "#FFD166",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  castleWingLeft: {
    position: "absolute",
    left: 20,
    bottom: 0,
    width: 36,
    height: 44,
    alignItems: "center",
    zIndex: 2,
  },
  castleWingRight: {
    position: "absolute",
    right: 20,
    bottom: 0,
    width: 36,
    height: 44,
    alignItems: "center",
    zIndex: 2,
  },
  wingRoof: {
    width: 0,
    height: 0,
    borderLeftWidth: 18,
    borderRightWidth: 18,
    borderBottomWidth: 20,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    borderBottomColor: "#0A0D14",
  },
  wingBody: {
    width: 32,
    height: 24,
    backgroundColor: "#0A0D14",
    alignItems: "center",
    paddingTop: 4,
  },
  glowingWindowSmall: {
    width: 5,
    height: 7,
    borderRadius: 1,
    backgroundColor: "#FFD166",
    shadowColor: "#FFD166",
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  castleSpire: {
    position: "absolute",
    bottom: 0,
    width: 6,
    backgroundColor: "#070A0F",
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    zIndex: 1,
  },
  castleBase: {
    width: "100%",
    height: 10,
    backgroundColor: "#0A0D14",
    zIndex: 4,
  },

  /* Werewolf Skyline inside medallion */
  wolfSkyline: {
    width: "100%",
    height: 120,
    alignItems: "center",
    justifyContent: "flex-end",
    position: "relative",
  },
  bloodMoon: {
    position: "absolute",
    top: 10,
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "#E63946",
    opacity: 0.85,
    shadowColor: "#E63946",
    shadowOpacity: 0.8,
    shadowRadius: 10,
  },
  wolfSilhouetteGlyph: {
    fontSize: 44,
    marginBottom: 4,
    zIndex: 3,
  },
  jaggedCliff: {
    width: "100%",
    height: 24,
    backgroundColor: "#0B0405",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 8,
  },

  /* Lovers Skyline inside medallion */
  loversSkyline: {
    width: "100%",
    height: 120,
    alignItems: "center",
    justifyContent: "center",
  },
  loversSilhouetteGlyph: {
    fontSize: 52,
    zIndex: 3,
  },

  /* ------------------------------------------------------------- */
  /* HERALDIC RIBBON BANNER                                        */
  /* ------------------------------------------------------------- */
  ribbonWrapper: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: -26, // Overlaps bottom of medallion
    zIndex: 10,
    position: "relative",
  },
  ribbonTailLeft: {
    position: "absolute",
    left: -24,
    width: 36,
    height: 38,
    justifyContent: "center",
    alignItems: "flex-start",
    borderTopLeftRadius: 3,
    borderBottomLeftRadius: 3,
    borderWidth: 1,
    zIndex: 8,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  ribbonNotchLeft: {
    width: 0,
    height: 0,
    borderTopWidth: 19,
    borderBottomWidth: 19,
    borderRightWidth: 14,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderRightColor: "#0A0F16",
  },
  ribbonBody: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 10,
    borderRadius: 4,
    borderWidth: 2,
    width: 270,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.8,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  ribbonText: {
    fontSize: 18,
    lineHeight: 22,
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.7)",
    textShadowOffset: { width: 0, height: 1.5 },
    textShadowRadius: 3,
  },
  ribbonTailRight: {
    position: "absolute",
    right: -24,
    width: 36,
    height: 38,
    justifyContent: "center",
    alignItems: "flex-end",
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    borderWidth: 1,
    zIndex: 8,
    shadowColor: "#000",
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },
  ribbonNotchRight: {
    width: 0,
    height: 0,
    borderTopWidth: 19,
    borderBottomWidth: 19,
    borderLeftWidth: 14,
    borderTopColor: "transparent",
    borderBottomColor: "transparent",
    borderLeftColor: "#0A0F16",
  },

  /* ------------------------------------------------------------- */
  /* FILIGREE & OUTCOME DESCRIPTION                                */
  /* ------------------------------------------------------------- */
  filigreeContainer: {
    marginTop: spacing.sm,
    marginBottom: 4,
  },
  filigreeText: {
    fontSize: 12,
    letterSpacing: 2,
    opacity: 0.75,
  },
  winReasonText: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
    color: "#E8DFC8",
    textAlign: "center",
    paddingHorizontal: spacing.md,
    letterSpacing: 0.4,
  },
  diamondGlyph: {
    fontSize: 14,
    marginTop: 4,
    opacity: 0.8,
  },

  /* ------------------------------------------------------------- */
  /* CHEERING CROWD SILHOUETTES                                    */
  /* ------------------------------------------------------------- */
  crowdContainer: {
    width: "100%",
    height: 52,
    marginTop: spacing.xs,
    alignItems: "center",
    justifyContent: "flex-end",
    overflow: "hidden",
  },
  crowdRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    width: "100%",
    paddingHorizontal: spacing.sm,
  },
  villagerFig: {
    alignItems: "center",
    position: "relative",
  },
  villagerHead: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#090D14",
    marginBottom: 2,
  },
  villagerHeadCenter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#090D14",
    marginBottom: 2,
  },
  villagerShoulders: {
    width: 28,
    height: 18,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    backgroundColor: "#090D14",
  },
  villagerShouldersCenter: {
    width: 34,
    height: 22,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
    backgroundColor: "#090D14",
  },
  villagerArmLeft: {
    position: "absolute",
    top: -8,
    left: -4,
    width: 5,
    height: 16,
    borderRadius: 2.5,
    backgroundColor: "#090D14",
    transform: [{ rotate: "-35deg" }],
  },
  villagerArmRight: {
    position: "absolute",
    top: -8,
    right: -4,
    width: 5,
    height: 16,
    borderRadius: 2.5,
    backgroundColor: "#090D14",
    transform: [{ rotate: "35deg" }],
  },
  villagerArmBoth: {
    position: "absolute",
    top: -12,
    width: 24,
    height: 14,
    borderTopWidth: 5,
    borderLeftWidth: 5,
    borderRightWidth: 5,
    borderColor: "#090D14",
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  torchFlame: {
    position: "absolute",
    top: -16,
    left: 2,
    width: 8,
    height: 10,
    borderRadius: 4,
    backgroundColor: "#FF9F1C",
    shadowColor: "#FF9F1C",
    shadowOpacity: 0.9,
    shadowRadius: 5,
  },
  torchStick: {
    position: "absolute",
    top: -6,
    left: 5,
    width: 2.5,
    height: 16,
    backgroundColor: "#090D14",
    transform: [{ rotate: "-15deg" }],
  },
  torchStickRight: {
    position: "absolute",
    top: -6,
    right: 5,
    width: 2.5,
    height: 16,
    backgroundColor: "#090D14",
    transform: [{ rotate: "15deg" }],
  },
  crowdGround: {
    width: "100%",
    height: 6,
    backgroundColor: "#090D14",
  },

  /* ------------------------------------------------------------- */
  /* ROSTER SECTION                                                */
  /* ------------------------------------------------------------- */
  rosterSection: {
    gap: spacing.xs,
  },
  rosterHeaderRow: {
    paddingHorizontal: 2,
    marginBottom: 4,
  },
  rosterSectionTitle: {
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  playerGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  playerCard: {
    width: "48.5%",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.beveled,
    alignItems: "center",
    gap: 6,
    minHeight: 52,
    ...gothicElevation.low,
  },
  deadPlayerCard: {
    opacity: 0.72,
  },
  avatarBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  avatarIcon: {
    fontSize: 15,
  },
  aliveIndicatorDot: {
    position: "absolute",
    bottom: -1,
    right: -1,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#2A9D8F",
    borderWidth: 1,
    borderColor: "#0A0D14",
  },
  tombstoneBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "rgba(160, 160, 160, 0.3)",
    backgroundColor: "rgba(20, 24, 30, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  tombstoneIcon: {
    fontSize: 15,
  },
  playerInfoCol: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    gap: 1,
  },
  playerName: {
    fontSize: 13,
    fontWeight: "700",
  },
  roleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  roleBadgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.2,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  /* ------------------------------------------------------------- */
  /* BOTTOM ACTIONS: LOBBY BUTTON                                   */
  /* ------------------------------------------------------------- */
  actionContainer: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  lobbyButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.md,
    borderWidth: 1.5,
    shadowColor: "#000000",
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  lobbyButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  lobbyButtonIcon: {
    fontSize: 20,
  },
  lobbyButtonText: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
});
