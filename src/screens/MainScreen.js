import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
  Image,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
  themeMetadata,
  themePalettes,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import GameButton from "../components/GameButton";

const HOME_WOLF_ARTWORK = require("../../design-assets/backgrounds/home-cliff-werewolf.jpg");

function OptionChip({ label, active, onPress }) {
  const { colors } = useTheme();
  const { isRTL } = useI18n();
  const type = getTypography(isRTL);
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primaryContainer : colors.surfaceElevated,
          borderColor: active ? colors.primary : colors.border,
        },
        active && gothicElevation.goldGlow,
      ]}
    >
      <Text
        style={{
          color: active ? colors.onPrimaryContainer : colors.textPrimary,
          fontWeight: "800",
          letterSpacing: 0.8,
          flexShrink: 1,
          width: "100%",
          textAlign: "center",
          ...type.button,
        }}
      >
        {active ? `◈ ${label}` : label}
      </Text>
    </Pressable>
  );
}

export default function MainScreen({ navigation }) {
  const { colors, theme, setTheme } = useTheme();
  const { t, language, setLanguage, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { resetSetup } = useGame();
  const [settingsVisible, setSettingsVisible] = useState(false);

  const handleNewGame = () => {
    resetSetup();
    navigation.navigate("GameSetup");
  };

  return (
    <View style={styles.container}>
      {/* Background Layer: Authentic Stitch Moonlit Wolf on Cliff */}
      <View style={styles.backdropContainer} pointerEvents="none">
        <Image
          source={HOME_WOLF_ARTWORK}
          style={styles.backdropImage}
          resizeMode="cover"
        />
        {/* Layered Nocturnal Vignette: Deep indigo-black shading towards bottom */}
        <View style={styles.vignetteOverlay} />
        <View style={styles.vignetteBottomFade} />
      </View>

      <SafeAreaView style={styles.safeArea}>
        {/* Top Utility Bar */}
        <View
          style={[
            styles.topBar,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Pressable
            onPress={() => setSettingsVisible(true)}
            style={({ pressed }) => [
              styles.settingsButton,
              pressed && styles.buttonPressed,
            ]}
            hitSlop={10}
            accessibilityLabel={t("settings") || "Settings"}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Middle Spacer to preserve artwork visibility in the upper half */}
          <View style={styles.artworkShowcaseSpace} />

          {/* Title & Branding Hero Section */}
          <View style={styles.brandingHero}>
            <Text
              style={[
                styles.title,
                type.gothicDisplay,
                { color: "#F5C869" },
              ]}
            >
              {t("appName") || "WEREWOLF"}
            </Text>

            {/* Ornate Flourish Filigree Divider */}
            <View style={styles.filigreeRow}>
              <View style={styles.filigreeLine} />
              <Text style={styles.filigreeDiamond}>❖</Text>
              <View style={styles.filigreeLine} />
            </View>

            {/* Subtitle */}
            <Text
              style={[
                styles.subtitle,
                type.caption,
                { color: "rgba(246, 213, 133, 0.85)" },
              ]}
            >
              {t("appTagline")?.toUpperCase() || "THE HIDDEN ROLES GAME"}
            </Text>
          </View>

          {/* Primary Action Hub (Stitch Screen 01 vertical stack) */}
          <View style={styles.actionHub}>
            {/* Primary: New Game (Crimson Velvet CTA with Gilded Rim) */}
            <Pressable
              onPress={handleNewGame}
              style={({ pressed }) => [
                styles.crimsonCta,
                gothicElevation.crimsonGlow,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
            >
              <View
                style={[
                  styles.ctaInner,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.ctaIcon}>⚔️</Text>
                <Text style={styles.crimsonCtaText}>
                  {t("newGame").toUpperCase()}
                </Text>
                <Text style={styles.chevronIcon}>
                  {isRTL ? "‹" : "›"}
                </Text>
              </View>
            </Pressable>

            {/* Secondary: Role Info (Weathered Iron CTA) */}
            <Pressable
              onPress={() => navigation.navigate("RoleInformation")}
              style={({ pressed }) => [
                styles.ironCta,
                gothicElevation.ironDepth,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
            >
              <View
                style={[
                  styles.ctaInner,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.ctaIcon}>📜</Text>
                <Text style={styles.ironCtaText}>
                  {t("roleInformation").toUpperCase()}
                </Text>
              </View>
            </Pressable>

            {/* Tertiary: Language & Theme (Midnight Frame) */}
            <Pressable
              onPress={() => setSettingsVisible(true)}
              style={({ pressed }) => [
                styles.midnightCta,
                pressed && styles.buttonPressed,
              ]}
              accessibilityRole="button"
            >
              <View
                style={[
                  styles.ctaInner,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.ctaIcon}>🌐</Text>
                <Text style={styles.midnightCtaText}>
                  {`${t("language")} & ${t("theme")}`.toUpperCase()}
                </Text>
              </View>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      {/* Settings Modal (Language & Theme) */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSettingsVisible(false)}
      >
        <Pressable
          style={[styles.modalOverlay, { backgroundColor: colors.overlay }]}
          onPress={() => setSettingsVisible(false)}
        >
          <Pressable
            style={[styles.modalSheet, { backgroundColor: colors.surface }]}
            onPress={() => {}}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <View style={styles.sheetHeaderRow}>
                <Text
                  style={[
                    styles.modalTitle,
                    type.section,
                    { color: colors.primary },
                  ]}
                >
                  ◈ {t("language")} & {t("theme")} ◈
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
                style={[
                  styles.themeGrid,
                  { direction: isRTL ? "rtl" : "ltr" },
                ]}
              >
                {Object.entries(themeMetadata).map(([value, metadata]) => (
                  <Pressable
                    key={value}
                    onPress={() => setTheme(value)}
                    style={[
                      styles.themeOption,
                      {
                        backgroundColor:
                          theme === value
                            ? colors.surfaceElevated
                            : colors.surface,
                        borderColor:
                          theme === value ? colors.primary : colors.border,
                      },
                      theme === value && gothicElevation.goldGlow,
                    ]}
                  >
                    <View
                      style={[
                        styles.themePreview,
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
                            theme === value
                              ? colors.primary
                              : colors.textPrimary,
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
                style={styles.closeButton}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#07090E",
  },
  backdropContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  backdropImage: {
    width: "100%",
    height: "65%",
    position: "absolute",
    top: 0,
    opacity: 0.92,
  },
  vignetteOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(7, 9, 14, 0.35)",
  },
  vignetteBottomFade: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "60%",
    backgroundColor: "#07090E",
    opacity: 0.95,
  },
  safeArea: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
    paddingBottom: spacing.xs,
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 10,
  },
  settingsButton: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    backgroundColor: "rgba(12, 16, 23, 0.85)",
    borderWidth: 1,
    borderColor: "rgba(229, 169, 60, 0.35)",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.6,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  settingsIcon: {
    fontSize: 20,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xl,
  },
  artworkShowcaseSpace: {
    minHeight: 180,
    flex: 1,
  },
  brandingHero: {
    alignItems: "center",
    marginBottom: spacing.xl,
  },
  title: {
    fontSize: 38,
    lineHeight: 46,
    fontWeight: "900",
    letterSpacing: 3,
    textAlign: "center",
    textShadowColor: "rgba(229, 169, 60, 0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 14,
  },
  filigreeRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    marginTop: 4,
    marginBottom: 6,
    opacity: 0.85,
    width: "70%",
  },
  filigreeLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(229, 169, 60, 0.5)",
  },
  filigreeDiamond: {
    color: "#E5A93C",
    fontSize: 12,
  },
  subtitle: {
    fontSize: 10,
    letterSpacing: 2.8,
    fontWeight: "800",
    textAlign: "center",
  },
  actionHub: {
    gap: spacing.md,
    width: "100%",
    maxWidth: 400,
    alignSelf: "center",
  },
  crimsonCta: {
    height: 56,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: "#E5A93C",
    backgroundColor: "#7A1919",
    overflow: "hidden",
    justifyContent: "center",
  },
  ironCta: {
    height: 54,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "rgba(229, 169, 60, 0.4)",
    backgroundColor: "#161B24",
    overflow: "hidden",
    justifyContent: "center",
  },
  midnightCta: {
    height: 50,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: "rgba(100, 116, 139, 0.45)",
    backgroundColor: "rgba(12, 16, 23, 0.75)",
    overflow: "hidden",
    justifyContent: "center",
  },
  ctaInner: {
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    width: "100%",
  },
  ctaIcon: {
    fontSize: 18,
  },
  crimsonCtaText: {
    color: "#FFF4D6",
    fontSize: 15,
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
    flex: 1,
    textShadowColor: "rgba(0, 0, 0, 0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  chevronIcon: {
    color: "#F6D585",
    fontSize: 22,
    fontWeight: "700",
    opacity: 0.85,
  },
  ironCtaText: {
    color: "#F6D585",
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 1.2,
    textAlign: "center",
    flex: 1,
  },
  midnightCtaText: {
    color: "#CBD5E1",
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textAlign: "center",
    flex: 1,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalSheet: {
    maxHeight: "88%",
    borderTopLeftRadius: gothicBorders.radii.crest,
    borderTopRightRadius: gothicBorders.radii.crest,
    borderTopWidth: 2,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#D4AF37",
    padding: spacing.xl,
  },
  sheetContent: {
    paddingBottom: spacing.lg,
  },
  sheetHeaderRow: {
    alignItems: "center",
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontWeight: "900",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  sectionTitle: {
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
    fontWeight: "800",
  },
  optionsRow: {
    gap: spacing.sm,
  },
  chip: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1,
    flex: 1,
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
    borderWidth: 1,
    borderRadius: radii.sm,
    padding: spacing.sm,
    alignItems: "center",
  },
  themePreview: {
    width: "100%",
    height: 24,
    borderRadius: 3,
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
