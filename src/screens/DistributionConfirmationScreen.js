import React, { useMemo, useState } from "react";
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
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
  gothicTokens,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CONFIGURABLE_ROLES, FALLBACK_ROLE, WEREWOLF_ICON } from "../data/roles";
import { validateSetup } from "../game/validation";
import { GAME_MODES } from "../game/engine/constants";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import ConfirmDialog from "../components/ConfirmDialog";
import RoleIcon from "../components/RoleIcon";

const ROLE_EPITHETS = {
  werewolf: { en: "Apex Predators", fr: "Prédateurs Suprêmes", ar: "المفترسون الأوائل" },
  seer: { en: "Seer of Truth", fr: "Visionnaire de Vérité", ar: "كاشفة الحقيقة" },
  witch: { en: "Dual Potions", fr: "Potions Doubles", ar: "الجرعات المزدوجة" },
  doctor: { en: "Night Remedy", fr: "Remède Nocturne", ar: "ترياق الليل" },
  villager: { en: "Mortal Innocents", fr: "Innocents Mortels", ar: "الأبرياء العاديون" },
  bodyguard: { en: "Iron Sentinel", fr: "Sentinelle de Fer", ar: "الحارس الفولاذي" },
  hunter: { en: "Final Retribution", fr: "Châtiment Ultime", ar: "الانتقام الأخير" },
  cupid: { en: "Star-Crossed Bond", fr: "Lien Destiné", ar: "رابط الأقدار" },
  littleGirl: { en: "Midnight Peek", fr: "Regard Furtif", ar: "نظرة منتصف الليل" },
  wildChild: { en: "Feral Legacy", fr: "Héritage Sauvage", ar: "النسل البري" },
  fatherWolf: { en: "Dark Infection", fr: "Infection Sombre", ar: "العدوى المظلمة" },
  blackWolf: { en: "Curse of Silence", fr: "Malédiction du Silence", ar: "لعنة الصمت" },
  fox: { en: "Pack Scent Tracking", fr: "Pistage de Meute", ar: "تعقب الأثر" },
  mysticWolf: { en: "Secret Divination", fr: "Divination Secrète", ar: "العراف السري" },
  raven: { en: "Omen of Doom", fr: "Augure de Fatalité", ar: "نذير الشؤم" },
  threeFaced: { en: "Shifting Arcana", fr: "Arcane Changeant", ar: "الأقنعة المتغيرة" },
  lycan: { en: "Cursed Bloodline", fr: "Lignée Maudite", ar: "الدماء الملعونة" },
};

function errorKeyFor(code) {
  switch (code) {
    case "MIN_PLAYERS":
      return "errorMinPlayers";
    case "MAX_PLAYERS":
      return "errorMaxPlayers";
    case "TOO_MANY_ROLES":
      return "errorTooManyRoles";
    case "NO_WEREWOLF":
      return "errorNoWerewolf";
    case "WOLVES_ALREADY_WIN":
      return "errorWolvesAlreadyWin";
    case "PLAYER_NAMES_REQUIRED":
      return "errorPlayerNamesRequired";
    case "PLAYER_NAMES_DUPLICATE":
      return "errorPlayerNamesDuplicate";
    default:
      return code;
  }
}

export default function DistributionConfirmationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, language, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { setup, startDistribution, resetSetup } = useGame();
  const [leaveVisible, setLeaveVisible] = useState(false);

  const validation = useMemo(() => validateSetup(setup), [setup]);
  const isPassPlay = setup.gameMode === GAME_MODES.PASS_AND_PLAY;

  // Build the list of active roles for the 2-column secret roster grid
  const rows = useMemo(() => {
    const list = CONFIGURABLE_ROLES.map((role) => ({
      role,
      quantity: setup.roleQuantities[role.id] || 0,
    })).filter((entry) => entry.quantity > 0);

    if (validation.remainingVillagers > 0 && FALLBACK_ROLE) {
      list.push({
        role: FALLBACK_ROLE,
        quantity: validation.remainingVillagers,
      });
    }
    return list;
  }, [setup, validation]);

  // Generate passing sequence manifest for player handoff
  const passingPlayers = useMemo(() => {
    const count = setup.playerCount || 0;
    const list = [];
    for (let i = 0; i < count; i++) {
      const customName = setup.playerNames?.[i]?.trim();
      const displayName = setup.collectPlayerNames && customName ? customName : `${t("players").replace(/s$/, "")} ${i + 1}`;
      list.push({
        seat: i + 1,
        name: displayName,
      });
    }
    return list;
  }, [setup, t]);

  const firstPlayerName = passingPlayers[0]?.name || "Player 1";

  const handleStart = () => {
    startDistribution();
    navigation.replace("RoleReveal");
  };

  const getEpithet = (roleId) => {
    return (
      ROLE_EPITHETS[roleId]?.[language] ||
      ROLE_EPITHETS[roleId]?.en ||
      ""
    );
  };

  return (
    <ScreenContainer phase="twilight" style={styles.screenContainer}>
      {/* Fixed-Height Gothic Header Bar */}
      <View
        style={[
          styles.headerBar,
          {
            backgroundColor: "rgba(9, 12, 16, 0.92)",
            borderBottomColor: colors.border,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <Pressable
          onPress={() => setLeaveVisible(true)}
          style={styles.backIconButton}
          hitSlop={10}
          accessibilityLabel={t("returnToGuildSetup")}
        >
          <Text style={[styles.backIconText, { color: colors.primary }]}>
            {isRTL ? "→" : "←"}
          </Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={[styles.headerKicker, type.caption, { color: colors.primary }]}>
            {t("grimoireRecord").toUpperCase()}
          </Text>
          <View style={styles.headerTitleRow}>
            <Text style={styles.sparkleGlyph}>✨</Text>
            <Text style={[styles.headerTitle, type.card, { color: colors.textPrimary }]}>
              {t("covenRosterSetup")}
            </Text>
            <Text style={styles.sparkleGlyph}>✨</Text>
          </View>
        </View>

        <View style={[styles.avatarPill, { backgroundColor: colors.surfaceElevated, borderColor: colors.primary }]}>
          <Text style={styles.avatarGlyph}>👤</Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section with Atmospheric Moonlit Wolf Silhouette */}
        <View style={[styles.heroCard, { borderColor: colors.border }]}>
          <Image
            source={require("../../design-assets/backgrounds/home-cliff-werewolf.jpg")}
            style={styles.heroArtworkBg}
            resizeMode="cover"
          />
          <View style={styles.heroArtworkVignette} />

          {/* Badges Bar over Hero */}
          <View
            style={[
              styles.heroBadgesRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View style={[styles.badgeChip, { backgroundColor: "rgba(14, 20, 29, 0.85)" }]}>
              <View style={styles.emeraldPulse} />
              <Text style={[styles.badgeChipText, type.caption, { color: colors.textPrimary }]}>
                {isPassPlay ? "PASS & PLAY" : "NARRATOR"} • {setup.playerCount} {t("players").toUpperCase()}
              </Text>
            </View>

            <View style={[styles.badgeChip, { backgroundColor: "rgba(14, 20, 29, 0.85)" }]}>
              <Text style={styles.moonIconGlyph}>🌙</Text>
              <Text style={[styles.badgeChipText, type.caption, { color: colors.primary }]}>
                {t("phaseDusk").toUpperCase()}
              </Text>
            </View>
          </View>

          {/* Hero Narrative Content */}
          <View style={styles.heroContent}>
            <View style={[styles.covenBadge, { borderColor: colors.primary }]}>
              <Text style={styles.covenIconGlyph}>🛡️</Text>
              <Text style={[styles.covenBadgeText, type.caption, { color: colors.primary }]}>
                {t("covenAssembled").toUpperCase()}
              </Text>
            </View>

            <Text style={[styles.heroTitle, type.screen, { color: colors.textPrimary }]}>
              {t("preNightEquilibrium")}
            </Text>

            <Text style={[styles.heroSubtitle, type.body, { color: colors.textSecondary }]}>
              {t("villagePreparesSlumber")}
            </Text>
          </View>
        </View>

        {/* Card: Secret Grim Roster */}
        <GothicCard variant="dark" elevated style={styles.rosterCard}>
          <View
            style={[
              styles.cardHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <View style={[styles.cardHeaderLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <View style={[styles.headerIconWrap, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={styles.headerIconGlyph}>👥</Text>
              </View>
              <View>
                <Text style={[styles.cardTitle, type.card, { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" }]}>
                  {t("secretGrimRoster")}
                </Text>
                <Text style={[styles.cardSubtitle, type.caption, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
                  {t("soulsSealedParchment", { count: setup.playerCount })}
                </Text>
              </View>
            </View>

            <View style={[styles.countBadge, { borderColor: colors.primary, backgroundColor: "rgba(212, 175, 55, 0.12)" }]}>
              <Text style={[styles.countBadgeText, { color: colors.primary }]}>
                {setup.playerCount} / {setup.playerCount}
              </Text>
            </View>
          </View>

          {/* 2-Column Role Grid */}
          <View style={styles.roleGrid}>
            {rows.map(({ role, quantity }) => {
              const isWolf = role.category === "werewolves";
              const epithet = getEpithet(role.id);

              return (
                <View
                  key={role.id}
                  style={[
                    styles.roleGridCell,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isWolf
                        ? "rgba(214, 40, 40, 0.45)"
                        : "rgba(212, 175, 55, 0.25)",
                      flexDirection: isRTL ? "row-reverse" : "row",
                    },
                    isWolf ? gothicElevation.crimsonGlow : gothicElevation.goldGlow,
                  ]}
                >
                  <View
                    style={[
                      styles.roleIconContainer,
                      {
                        backgroundColor: isWolf
                          ? "rgba(158, 42, 43, 0.2)"
                          : "rgba(212, 175, 55, 0.12)",
                        borderColor: isWolf ? colors.danger : colors.primary,
                      },
                    ]}
                  >
                    <RoleIcon role={role} size={26} />
                  </View>

                  <View style={[styles.roleCellInfo, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.roleCellTitle,
                        type.body,
                        {
                          color: isWolf ? colors.danger : colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {quantity} {localize(role.names)}
                    </Text>
                    {epithet ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.roleCellSubtitle,
                          type.caption,
                          {
                            color: isWolf ? "rgba(214, 40, 40, 0.85)" : colors.textSecondary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {epithet}
                      </Text>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </View>

          {/* Witch Apothecary Summary if Witch is configured */}
          {(setup.roleQuantities.witch || 0) > 0 && (
            <View
              style={[
                styles.potionSummaryBox,
                {
                  backgroundColor: "rgba(212, 175, 55, 0.08)",
                  borderColor: "rgba(212, 175, 55, 0.25)",
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
              ]}
            >
              <Text style={styles.potionSummaryIcon}>🧪</Text>
              <View style={styles.potionSummaryTexts}>
                <Text style={[styles.potionSummaryTitle, type.caption, { color: colors.primary, textAlign: isRTL ? "right" : "left" }]}>
                  {t("witchConfiguration").toUpperCase()}
                </Text>
                <Text style={[styles.potionSummaryItems, type.caption, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
                  {t("healingPotions")}: {setup.witchHealingPotions} • {t("poisonPotions")}: {setup.witchPoisonPotions}
                </Text>
              </View>
            </View>
          )}
        </GothicCard>

        {/* Section: Passing Order Manifest */}
        {isPassPlay && passingPlayers.length > 0 && (
          <View style={[styles.manifestBox, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View
              style={[
                styles.manifestHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <View style={[styles.manifestHeaderLeft, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                <Text style={styles.syncGlyph}>⇄</Text>
                <Text style={[styles.manifestHeaderTitle, type.caption, { color: colors.primary }]}>
                  {t("passingOrderManifest").toUpperCase()}
                </Text>
              </View>
              <Text style={[styles.manifestHeaderRight, type.caption, { color: colors.textSecondary }]}>
                {t("passClockwise")}
              </Text>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.manifestScrollRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {passingPlayers.map((player, idx) => (
                <React.Fragment key={player.seat}>
                  <View
                    style={[
                      styles.manifestPill,
                      {
                        backgroundColor: idx === 0 ? "rgba(212, 175, 55, 0.2)" : colors.surfaceElevated,
                        borderColor: idx === 0 ? colors.primary : colors.border,
                        flexDirection: isRTL ? "row-reverse" : "row",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.manifestPillNum,
                        {
                          backgroundColor: idx === 0 ? colors.primary : colors.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.manifestPillNumText,
                          { color: idx === 0 ? gothicTokens.void : colors.textPrimary },
                        ]}
                      >
                        {player.seat}
                      </Text>
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.manifestPillName,
                        type.caption,
                        { color: colors.textPrimary },
                      ]}
                    >
                      {player.name}
                    </Text>
                  </View>

                  {idx < passingPlayers.length - 1 && (
                    <Text style={[styles.manifestChevron, { color: colors.textSecondary }]}>
                      {isRTL ? "‹" : "›"}
                    </Text>
                  )}
                </React.Fragment>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Box: Oath of Sacred Secrecy */}
        <View
          style={[
            styles.oathCard,
            {
              backgroundColor: colors.surface,
              borderColor: "rgba(214, 40, 40, 0.4)",
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <View style={styles.oathLockContainer}>
            <Text style={styles.oathLockGlyph}>🔒</Text>
          </View>

          <View style={[styles.oathContent, { alignItems: isRTL ? "flex-end" : "flex-start" }]}>
            <View style={[styles.oathTitleRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <Text style={[styles.oathTitle, type.card, { color: colors.textPrimary }]}>
                {t("oathSacredSecrecy")}
              </Text>
              <Text style={styles.oathShieldGlyph}>🛡️</Text>
            </View>

            <Text
              style={[
                styles.oathDescription,
                type.body,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {isPassPlay
                ? t("oathSecrecyDesc", { name: firstPlayerName })
                : t("oathSecrecyNarratorDesc")}
            </Text>
          </View>
        </View>

        {/* Validation / Error Banner */}
        {validation.valid ? (
          <View style={[styles.validBanner, { borderColor: colors.success }]}>
            <Text style={[styles.validText, type.caption, { color: colors.success }]}>
              ✓ {t("everythingLooksGood").toUpperCase()}
            </Text>
          </View>
        ) : (
          validation.errors.map((err) => (
            <View key={err.code} style={[styles.errorBanner, { borderColor: colors.danger }]}>
              <Text
                style={[
                  styles.errorText,
                  type.body,
                  { color: colors.danger, textAlign: isRTL ? "right" : "left" },
                ]}
              >
                ⚠ {t(errorKeyFor(err.code), err.params)}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      {/* Sticky Bottom Actions Dock */}
      <View
        style={[
          styles.footerDock,
          {
            backgroundColor: "rgba(9, 12, 16, 0.94)",
            borderTopColor: colors.border,
          },
        ]}
      >
        <GameButton
          label={`🌙  ${t("commenceFirstNightfall").toUpperCase()}  →`}
          onPress={handleStart}
          disabled={!validation.valid}
          variant="crimson"
          size="large"
          hasOrnaments
          style={styles.primaryCta}
        />

        <GameButton
          label={`↶  ${t("returnToGuildSetup").toUpperCase()}`}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="regular"
          style={styles.secondaryBtn}
        />
      </View>

      {/* Leave Confirmation Dialog */}
      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          resetSetup();
          navigation.reset({ index: 0, routes: [{ name: "Main" }] });
        }}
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
    paddingHorizontal: 0,
  },
  heroArtworkBg: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.35,
  },
  heroArtworkVignette: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(9, 12, 16, 0.65)",
  },
  headerBar: {
    height: 56,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    zIndex: 10,
  },
  backIconButton: {
    width: 38,
    height: 38,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  backIconText: {
    fontSize: 22,
    fontWeight: "800",
  },
  headerCenter: {
    alignItems: "center",
    justifyContent: "center",
  },
  headerKicker: {
    letterSpacing: 2.2,
    fontWeight: "700",
    fontSize: 10,
    marginBottom: 2,
  },
  headerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  headerTitle: {
    fontWeight: "900",
    letterSpacing: 0.8,
    fontSize: 15,
  },
  sparkleGlyph: {
    fontSize: 12,
  },
  avatarPill: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarGlyph: {
    fontSize: 16,
  },
  scroll: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl + 40,
    gap: spacing.md,
  },
  heroCard: {
    width: "100%",
    borderRadius: radii.md,
    overflow: "hidden",
    borderWidth: 1,
    backgroundColor: "rgba(14, 20, 29, 0.95)",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    position: "relative",
  },
  heroAuraBackdrop: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.35,
  },
  heroMoonGlow: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  heroWolfArtwork: {
    width: 140,
    height: 140,
    opacity: 0.45,
  },
  heroBadgesRow: {
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: spacing.md,
  },
  badgeChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
  },
  emeraldPulse: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#34D399",
  },
  badgeChipText: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  moonIconGlyph: {
    fontSize: 12,
  },
  heroContent: {
    alignItems: "center",
    textAlign: "center",
    marginTop: spacing.xs,
  },
  covenBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    marginBottom: spacing.xs,
  },
  covenIconGlyph: {
    fontSize: 12,
  },
  covenBadgeText: {
    fontWeight: "800",
    letterSpacing: 1.5,
    fontSize: 10,
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 28,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
    marginBottom: 4,
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    textAlign: "center",
  },
  rosterCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  cardHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.xs,
  },
  cardHeaderLeft: {
    alignItems: "center",
    gap: spacing.sm,
  },
  headerIconWrap: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  headerIconGlyph: {
    fontSize: 16,
  },
  cardTitle: {
    fontWeight: "900",
    letterSpacing: 0.8,
    fontSize: 16,
  },
  cardSubtitle: {
    fontSize: 11,
  },
  countBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  countBadgeText: {
    fontWeight: "900",
    fontSize: 13,
    letterSpacing: 0.5,
  },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  roleGridCell: {
    width: "48.5%",
    borderRadius: radii.sm,
    borderWidth: 1,
    padding: spacing.sm,
    alignItems: "center",
    gap: spacing.xs,
    minHeight: 58,
  },
  roleIconContainer: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  roleCellInfo: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
  },
  roleCellTitle: {
    fontSize: 13,
    lineHeight: 17,
    fontWeight: "800",
  },
  roleCellSubtitle: {
    fontSize: 10,
    lineHeight: 13,
    marginTop: 1,
  },
  potionSummaryBox: {
    marginTop: spacing.xs,
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    gap: spacing.sm,
  },
  potionSummaryIcon: {
    fontSize: 18,
  },
  potionSummaryTexts: {
    flex: 1,
  },
  potionSummaryTitle: {
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  potionSummaryItems: {
    fontSize: 11,
    marginTop: 1,
  },
  manifestBox: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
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
  syncGlyph: {
    fontSize: 14,
    color: "#D4AF37",
  },
  manifestHeaderTitle: {
    fontWeight: "800",
    letterSpacing: 1.2,
    fontSize: 11,
  },
  manifestHeaderRight: {
    fontSize: 11,
  },
  manifestScrollRow: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 2,
  },
  manifestPill: {
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    borderRadius: radii.sm,
    borderWidth: 1,
  },
  manifestPillNum: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  manifestPillNumText: {
    fontSize: 10,
    fontWeight: "900",
  },
  manifestPillName: {
    fontWeight: "700",
    fontSize: 12,
  },
  manifestChevron: {
    fontSize: 16,
    fontWeight: "800",
    paddingHorizontal: 2,
  },
  oathCard: {
    borderRadius: radii.md,
    borderWidth: 1,
    padding: spacing.md,
    gap: spacing.sm,
    alignItems: "flex-start",
  },
  oathLockContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(158, 42, 43, 0.3)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  oathLockGlyph: {
    fontSize: 18,
  },
  oathContent: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  oathTitleRow: {
    alignItems: "center",
    gap: 6,
  },
  oathTitle: {
    fontWeight: "900",
    letterSpacing: 0.8,
    fontSize: 15,
  },
  oathShieldGlyph: {
    fontSize: 14,
  },
  oathDescription: {
    fontSize: 12,
    lineHeight: 18,
  },
  validBanner: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    backgroundColor: "rgba(46, 125, 50, 0.12)",
    alignItems: "center",
  },
  validText: {
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
  },
  errorBanner: {
    padding: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    backgroundColor: "rgba(158, 42, 43, 0.15)",
  },
  errorText: {
    fontWeight: "700",
    fontSize: 13,
  },
  footerDock: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.xs,
    borderTopWidth: 1,
  },
  primaryCta: {
    width: "100%",
  },
  secondaryBtn: {
    width: "100%",
  },
});
