import React, { memo, useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import RoleCard from "../components/RoleCard";
import {
  useTheme,
  spacing,
  themeMetadata,
  themePalettes,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicIcon from "../components/GothicIcon";

const WOLF_CLIFF_HERO = require("../../assets/cards/werewolf.jpg");
const WEREWOLF_CREST = require("../../assets/werewolf-crest.png");

const OptionChip = memo(function OptionChip({ label, active, onPress }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? "#292011" : colors.surfaceElevated,
          borderColor: active ? colors.primary : colors.border,
        },
        active && gothicElevation.goldGlow,
      ]}
    >
      <View style={styles.chipInner}>
        {active && <View style={styles.chipDot} />}
        <Text
          style={{
            color: active ? "#FDE68A" : colors.textPrimary,
            fontWeight: "800",
            letterSpacing: 0.8,
            flexShrink: 1,
            textAlign: "center",
            ...type.button,
          }}
        >
          {label}
        </Text>
      </View>
    </Pressable>
  );
});

export default function MainScreen({ navigation }) {
  const { colors, theme, setTheme } = useTheme();
  const { t, language, setLanguage, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { resetSetup } = useGame();
  const [settingsVisible, setSettingsVisible] = useState(false);

  const handleNewGame = useCallback(() => {
    resetSetup();
    navigation.navigate("GameSetup");
  }, [resetSetup, navigation]);

  return (
    <ScreenContainer style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Dramatic Wolf-on-Cliff & Full Moon Hero Composition */}
        <View style={styles.hero}>
          <View style={styles.heroShowcase}>
            {/* Ambient lunar halo */}
            <View pointerEvents="none" style={styles.lunarHalo} />

            {/* Left & Right Fanned Collectible Role Cards */}
            <View style={styles.fanCardLeft}>
              <RoleCard
                role="seer"
                width={92}
                showName={false}
                showFaction={false}
              />
            </View>
            <View style={styles.fanCardRight}>
              <RoleCard
                role="witch"
                width={92}
                showName={false}
                showFaction={false}
              />
            </View>

            {/* Centerpiece Wolf-on-Cliff Moonlit Portal */}
            <View style={[styles.wolfPortalOuter, gothicElevation.crimsonGlow]}>
              <View style={styles.wolfPortalInner}>
                <Image
                  source={WOLF_CLIFF_HERO}
                  style={styles.wolfHeroImage}
                  resizeMode="cover"
                />
                <View pointerEvents="none" style={styles.portalVignetteTop} />
                <View pointerEvents="none" style={styles.portalVignetteBottom} />
                <View pointerEvents="none" style={styles.portalCornerTL} />
                <View pointerEvents="none" style={styles.portalCornerTR} />
                <View pointerEvents="none" style={styles.portalCornerBL} />
                <View pointerEvents="none" style={styles.portalCornerBR} />
              </View>

              {/* Overlapping Heraldic Wolf & Moon Crest Medallion */}
              <View style={[styles.crestMedallion, gothicElevation.goldGlow]}>
                <Image
                  source={WEREWOLF_CREST}
                  style={styles.crestImage}
                  resizeMode="contain"
                />
              </View>
            </View>
          </View>

          {/* Integrated Game Title & Lore Block */}
          <View style={styles.titleBlock}>
            <View style={styles.kickerRow}>
              <View style={styles.kickerDiamond} />
              <Text
                style={[
                  styles.kicker,
                  type.gothicKicker,
                  { color: colors.primary, textAlign: "center" },
                ]}
              >
                NIGHTFALL OVER MILLERS HOLLOW
              </Text>
              <View style={styles.kickerDiamond} />
            </View>

            <Text
              style={[
                styles.title,
                type.gothicDisplay,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {t("appName").toUpperCase()}
            </Text>

            <View style={styles.dividerRow}>
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: colors.borderStrong },
                ]}
              />
              <View style={styles.dividerCenterGem} />
              <View
                style={[
                  styles.dividerLine,
                  { backgroundColor: colors.borderStrong },
                ]}
              />
            </View>

            <Text
              style={[
                styles.tagline,
                type.vellumBody,
                { color: colors.textSecondary, textAlign: "center" },
              ]}
            >
              {t("appTagline")}
            </Text>
          </View>
        </View>

        {/* Tactile Game Menu Options */}
        <View style={styles.actions}>
          <GameButton
            label={t("newGame").toUpperCase()}
            icon="swords"
            onPress={handleNewGame}
            variant="crimson"
            size="large"
            hasOrnaments={true}
            style={styles.heroAction}
          />

          <GameButton
            label={(t("previousGames") || "Previous Games").toUpperCase()}
            icon="scroll"
            onPress={() => navigation.navigate("PreviousGames")}
            variant="gold"
            size="medium"
            hasOrnaments={false}
            style={styles.previousGamesAction}
            testID="main-previous-games-button"
          />

          <View
            style={[
              styles.secondaryRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Pressable
              onPress={() => navigation.navigate("RoleInformation")}
              accessibilityRole="button"
              accessibilityLabel={t("roleInformation")}
              style={({ pressed }) => [
                styles.menuPlaque,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
                gothicElevation.ironDepth,
                pressed && styles.menuPlaquePressed,
              ]}
            >
              <GothicIcon
                name="scroll"
                size={36}
                medallion
                variant="gold"
              />
              <View style={styles.menuPlaqueCopy}>
                <Text
                  style={[
                    styles.menuPlaqueKicker,
                    type.caption,
                    {
                      color: colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  numberOfLines={1}
                >
                  GRIMOIRE
                </Text>
                <Text
                  style={[
                    styles.menuPlaqueTitle,
                    type.button,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t("roleInformation")}
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => navigation.navigate("GuideHub")}
              accessibilityRole="button"
              accessibilityLabel={t("guides")}
              testID="main-guides-button"
              style={({ pressed }) => [
                styles.menuPlaque,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.borderStrong,
                  flexDirection: isRTL ? "row-reverse" : "row",
                },
                gothicElevation.ironDepth,
                pressed && styles.menuPlaquePressed,
              ]}
            >
              <GothicIcon
                name="codex"
                size={36}
                medallion
                variant="brass"
              />
              <View style={styles.menuPlaqueCopy}>
                <Text
                  style={[
                    styles.menuPlaqueKicker,
                    type.caption,
                    {
                      color: colors.primary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  numberOfLines={1}
                >
                  ARCHIVES
                </Text>
                <Text
                  style={[
                    styles.menuPlaqueTitle,
                    type.button,
                    {
                      color: colors.textPrimary,
                      textAlign: isRTL ? "right" : "left",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {t("guides")}
                </Text>
              </View>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setSettingsVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={`${t("language")} & ${t("theme")}`}
            style={({ pressed }) => [
              styles.settingsPlaque,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
              gothicElevation.ironDepth,
              pressed && styles.menuPlaquePressed,
            ]}
          >
            <GothicIcon
              name="cog"
              size={32}
              medallion
              variant="dark"
            />
            <View style={styles.menuPlaqueCopy}>
              <Text
                style={[
                  styles.menuPlaqueKicker,
                  type.caption,
                  {
                    color: colors.textSecondary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
                numberOfLines={1}
              >
                SETTINGS
              </Text>
              <Text
                style={[
                  styles.menuPlaqueTitle,
                  type.button,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
                numberOfLines={1}
              >
                {t("language")} & {t("theme")}
              </Text>
            </View>
          </Pressable>

          {__DEV__ && (
            <Pressable
              onPress={() => navigation.navigate("StyleGuide")}
              accessibilityRole="button"
              accessibilityLabel="Open Storybook Style Guide"
              testID="dev-style-guide-button"
              style={({ pressed }) => [
                styles.settingsPlaque,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.primary,
                  borderStyle: "dashed",
                  justifyContent: "center",
                },
                pressed && styles.menuPlaquePressed,
              ]}
            >
              <Text
                style={[
                  type.caption,
                  { color: colors.primary, textAlign: "center" },
                ]}
              >
                DEV · STORYBOOK STYLE GUIDE
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Settings Modal Sheet */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={() => setSettingsVisible(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
            onPress={() => {}}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <View style={styles.sheetHeaderRow}>
                <GothicIcon name="cog" size={32} medallion variant="gold" />
                <Text
                  style={[
                    styles.modalTitle,
                    type.section,
                    { color: colors.primary },
                  ]}
                >
                  {t("language").toUpperCase()} & {t("theme").toUpperCase()}
                </Text>
              </View>

              <Text
                style={[
                  styles.sectionTitle,
                  type.caption,
                  { color: colors.textSecondary },
                ]}
              >
                {t("language").toUpperCase()}
              </Text>
              <View
                style={[
                  styles.optionsRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <OptionChip
                  label={t("english")}
                  active={language === "en"}
                  onPress={() => setLanguage("en")}
                />
                <OptionChip
                  label={t("french")}
                  active={language === "fr"}
                  onPress={() => setLanguage("fr")}
                />
                <OptionChip
                  label={t("arabic")}
                  active={language === "ar"}
                  onPress={() => setLanguage("ar")}
                />
              </View>

              <Text
                style={[
                  styles.sectionTitle,
                  type.caption,
                  { color: colors.textSecondary, marginTop: spacing.lg },
                ]}
              >
                {t("theme").toUpperCase()}
              </Text>
              <View
                style={[styles.themeGrid, { direction: isRTL ? "rtl" : "ltr" }]}
              >
                {Object.entries(themeMetadata).map(([value, metadata]) => (
                  <Pressable
                    key={value}
                    onPress={() => setTheme(value)}
                    style={[
                      styles.themeOption,
                      {
                        backgroundColor:
                          theme === value ? "#241D11" : colors.surfaceElevated,
                        borderColor:
                          theme === value ? colors.primary : colors.border,
                      },
                      theme === value && gothicElevation.goldGlow,
                    ]}
                  >
                    <View
                      style={[
                        styles.preview,
                        {
                          backgroundColor: themePalettes[value].background,
                          borderColor: themePalettes[value].primary,
                        },
                      ]}
                    />
                    <Text
                      style={[
                        styles.themeLabel,
                        getTypography(isRTL).helper,
                        {
                          color:
                            theme === value ? "#FDE68A" : colors.textPrimary,
                          fontWeight: theme === value ? "800" : "600",
                        },
                      ]}
                    >
                      {t(metadata.labelKey)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <GameButton
                label={t("close")}
                onPress={() => setSettingsVisible(false)}
                variant="iron"
                hasOrnaments
                style={styles.closeButton}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
  },
  hero: {
    alignItems: "center",
    width: "100%",
    maxWidth: 420,
  },
  heroShowcase: {
    width: 290,
    height: 248,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.md,
    position: "relative",
  },
  lunarHalo: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(212, 175, 55, 0.10)",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.18)",
  },
  fanCardLeft: {
    position: "absolute",
    left: 10,
    top: 44,
    transform: [{ rotate: "-14deg" }],
    opacity: 0.92,
  },
  fanCardRight: {
    position: "absolute",
    right: 10,
    top: 44,
    transform: [{ rotate: "14deg" }],
    opacity: 0.92,
  },
  wolfPortalOuter: {
    width: 158,
    height: 218,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#0B0F1C",
    padding: 3,
    zIndex: 5,
    alignItems: "center",
  },
  wolfPortalInner: {
    flex: 1,
    width: "100%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(224, 79, 75, 0.55)",
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#141A2C",
  },
  wolfHeroImage: {
    width: "100%",
    height: "100%",
  },
  portalVignetteTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 24,
    backgroundColor: "rgba(8, 11, 20, 0.25)",
  },
  portalVignetteBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: "rgba(8, 11, 20, 0.55)",
  },
  portalCornerTL: {
    position: "absolute",
    top: 4,
    left: 4,
    width: 8,
    height: 8,
    borderTopWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: "#FDE68A",
  },
  portalCornerTR: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderTopWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "#FDE68A",
  },
  portalCornerBL: {
    position: "absolute",
    bottom: 4,
    left: 4,
    width: 8,
    height: 8,
    borderBottomWidth: 1.5,
    borderLeftWidth: 1.5,
    borderColor: "#FDE68A",
  },
  portalCornerBR: {
    position: "absolute",
    bottom: 4,
    right: 4,
    width: 8,
    height: 8,
    borderBottomWidth: 1.5,
    borderRightWidth: 1.5,
    borderColor: "#FDE68A",
  },
  crestMedallion: {
    position: "absolute",
    bottom: -18,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#0E1323",
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
    zIndex: 10,
  },
  crestImage: {
    width: "90%",
    height: "90%",
  },
  titleBlock: {
    alignItems: "center",
    marginTop: spacing.md,
    width: "100%",
  },
  kickerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginBottom: 4,
  },
  kickerDiamond: {
    width: 5,
    height: 5,
    backgroundColor: "#D4AF37",
    transform: [{ rotate: "45deg" }],
  },
  kicker: {
    letterSpacing: 2.2,
  },
  title: {
    marginBottom: 4,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing.sm,
    width: "68%",
    justifyContent: "center",
  },
  dividerLine: {
    flex: 1,
    height: 1.5,
    opacity: 0.7,
  },
  dividerCenterGem: {
    width: 7,
    height: 7,
    backgroundColor: "#D4AF37",
    transform: [{ rotate: "45deg" }],
    marginHorizontal: spacing.sm,
  },
  tagline: {
    maxWidth: 310,
    lineHeight: 22,
  },
  actions: {
    gap: spacing.md,
    width: "100%",
    maxWidth: 420,
    marginTop: spacing.lg,
  },
  heroAction: {
    width: "100%",
  },
  previousGamesAction: {
    width: "100%",
  },
  secondaryRow: {
    flexDirection: "row",
    gap: spacing.sm,
    width: "100%",
  },
  menuPlaque: {
    flex: 1,
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    paddingVertical: 11,
    paddingHorizontal: 12,
    alignItems: "center",
    gap: 10,
  },
  menuPlaquePressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  settingsPlaque: {
    width: "100%",
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    paddingVertical: 10,
    paddingHorizontal: 14,
    alignItems: "center",
    gap: 12,
  },
  menuPlaqueCopy: {
    flex: 1,
  },
  menuPlaqueKicker: {
    fontSize: 9.5,
    letterSpacing: 1.4,
    fontWeight: "800",
    marginBottom: 1,
  },
  menuPlaqueTitle: {
    fontSize: 13.5,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "90%",
    borderTopLeftRadius: gothicBorders.radii.crest,
    borderTopRightRadius: gothicBorders.radii.crest,
    borderTopWidth: 2,
    borderLeftWidth: 1.5,
    borderRightWidth: 1.5,
    padding: spacing.xl,
  },
  sheetHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: spacing.lg,
  },
  modalTitle: {
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  sheetContent: { paddingBottom: spacing.sm },
  sectionTitle: {
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
    fontWeight: "800",
  },
  optionsRow: { gap: spacing.sm },
  chip: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: gothicBorders.beveled,
    flex: 1,
  },
  chipInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  chipDot: {
    width: 6,
    height: 6,
    backgroundColor: "#D4AF37",
    transform: [{ rotate: "45deg" }],
  },
  themeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.sm,
  },
  themeOption: {
    width: "31%",
    minHeight: 74,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.sm,
    alignItems: "center",
  },
  preview: {
    width: "100%",
    height: 24,
    borderRadius: gothicBorders.radii.sharp,
    marginBottom: spacing.xs,
    borderWidth: 1.5,
  },
  themeLabel: {
    fontSize: 11,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "center",
  },
  closeButton: {
    marginTop: spacing.xl,
    width: "100%",
  },
});
