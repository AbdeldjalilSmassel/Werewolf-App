import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import { Image } from "react-native";
import { WEREWOLF_ICON } from "../components/RoleIcon";
import {
  useTheme,
  elevation,
  radii,
  spacing,
  themeMetadata,
  themePalettes,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";
import GameButton from "../components/GameButton";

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
    <ScreenContainer style={styles.container}>
      <View style={styles.hero}>
        <View style={styles.sigilContainer}>
          <View
            style={[
              styles.sigilGlow,
              { backgroundColor: "rgba(212, 175, 55, 0.16)" },
            ]}
          />
          <View
            style={[
              styles.sigilRing,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.primary,
              },
              gothicElevation.goldGlow,
            ]}
          >
            <Image
              source={WEREWOLF_ICON}
              style={styles.sigilImage}
              resizeMode="contain"
            />
          </View>
        </View>

        <Text
          style={[
            styles.kicker,
            type.gothicKicker,
            { color: colors.primary, textAlign: "center" },
          ]}
        >
          ◈ NIGHTFALL OVER MILLERS HOLLOW ◈
        </Text>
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
          <Text style={[styles.dividerDiamond, { color: colors.primary }]}>
            ◈
          </Text>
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

      <View style={styles.actions}>
        <GameButton
          label={`⚔️  ${t("newGame").toUpperCase()}`}
          onPress={handleNewGame}
          variant="crimson"
          size="large"
          hasOrnaments={true}
          style={styles.heroAction}
        />
        <GameButton
          label={`📜  ${t("roleInformation").toUpperCase()}`}
          onPress={() => navigation.navigate("RoleInformation")}
          variant="iron"
          size="regular"
          style={styles.heroAction}
        />
      </View>

      {/* Gothic Navigation Dock */}
      <View
        style={[
          styles.bottomDock,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
          gothicElevation.ironDepth,
        ]}
      >
        <Pressable
          style={[styles.dockTab, styles.dockTabActive, { borderColor: colors.primary }]}
          onPress={() => {}}
        >
          <Text style={[styles.dockIcon, { color: colors.primary }]}>◈</Text>
          <Text style={[styles.dockLabel, type.helper, { color: colors.primary, fontWeight: "800" }]}>
            {t("appName")}
          </Text>
        </Pressable>

        <Pressable
          style={styles.dockTab}
          onPress={() => navigation.navigate("RoleInformation")}
        >
          <Text style={[styles.dockIcon, { color: colors.textSecondary }]}>📜</Text>
          <Text style={[styles.dockLabel, type.helper, { color: colors.textSecondary }]}>
            {t("roleInformation")}
          </Text>
        </Pressable>

        <Pressable
          style={styles.dockTab}
          onPress={() => setSettingsVisible(true)}
        >
          <Text style={[styles.dockIcon, { color: colors.textSecondary }]}>⚙</Text>
          <Text style={[styles.dockLabel, type.helper, { color: colors.textSecondary }]}>
            {t("language")} & {t("theme")}
          </Text>
        </Pressable>
      </View>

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
            style={[styles.sheet, { backgroundColor: colors.surface }]}
            onPress={() => {}}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <View style={styles.sheetHeaderRow}>
                <Text style={[styles.modalTitle, type.section, { color: colors.primary }]}>
                  ◈ {t("language")} & {t("theme")} ◈
                </Text>
              </View>

              <Text
                style={[styles.sectionTitle, type.caption, { color: colors.textSecondary }]}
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
                          theme === value ? colors.surfaceElevated : colors.surface,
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
                            theme === value ? colors.primary : colors.textPrimary,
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
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: "space-between", paddingVertical: spacing.xxl },
  hero: {
    alignItems: "center",
    marginTop: spacing.xxl,
    paddingBottom: spacing.sm,
  },
  sigilContainer: {
    width: 120,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
  },
  sigilGlow: {
    position: "absolute",
    width: 140,
    height: 140,
    borderRadius: 70,
  },
  sigilRing: {
    width: 108,
    height: 108,
    borderRadius: 54,
    borderWidth: gothicBorders.ornate,
    alignItems: "center",
    justifyContent: "center",
  },
  sigilImage: {
    width: 82,
    height: 82,
  },
  kicker: {
    marginBottom: spacing.xs,
  },
  title: {
    marginBottom: spacing.xs,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: spacing.md,
    width: "70%",
    justifyContent: "center",
  },
  dividerLine: {
    flex: 1,
    height: 1,
    opacity: 0.6,
  },
  dividerDiamond: {
    fontSize: 12,
    marginHorizontal: spacing.sm,
  },
  tagline: {
    maxWidth: 290,
    lineHeight: 22,
  },
  actions: {
    gap: spacing.md,
    width: "100%",
  },
  heroAction: {
    width: "100%",
  },
  secondaryRow: {
    flexDirection: "row",
    gap: spacing.sm,
    width: "100%",
  },
  secondaryButton: {
    flex: 1,
  },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "90%",
    borderTopLeftRadius: gothicBorders.radii.crest,
    borderTopRightRadius: gothicBorders.radii.crest,
    borderTopWidth: gothicBorders.beveled,
    borderLeftWidth: gothicBorders.beveled,
    borderRightWidth: gothicBorders.beveled,
    borderColor: "#3A4D66",
    padding: spacing.xl,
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
  bottomDock: {
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginTop: spacing.md,
    justifyContent: "space-around",
    alignItems: "center",
  },
  dockTab: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: gothicBorders.radii.sharp,
  },
  dockTabActive: {
    borderBottomWidth: 2,
  },
  dockIcon: {
    fontSize: 16,
    marginBottom: 2,
  },
  dockLabel: {
    fontSize: 11,
    letterSpacing: 0.5,
  },
});
