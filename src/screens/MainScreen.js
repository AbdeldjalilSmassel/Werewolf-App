import React, { useState } from "react";
import { View, Text, StyleSheet, Modal, Pressable } from "react-native";
import { useTheme, elevation, radii, spacing, typography } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

function OptionChip({ label, active, onPress }) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? colors.primary : colors.surfaceAlt,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={{
          color: active ? "#FFFFFF" : colors.textPrimary,
          fontWeight: "700",
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export default function MainScreen({ navigation }) {
  const { colors, theme, setTheme } = useTheme();
  const { t, language, setLanguage, isRTL } = useI18n();
  const { resetSetup } = useGame();
  const [settingsVisible, setSettingsVisible] = useState(false);

  const handleNewGame = () => {
    resetSetup();
    navigation.navigate("GameSetup");
  };

  return (
    <ScreenContainer style={styles.container}>
      <View style={styles.hero}>
        <View style={[styles.moonHalo, { borderColor: colors.border }]}>
          <Text style={[styles.moon, { color: colors.moon }]}>◐</Text>
        </View>
        <Text style={[styles.kicker, { color: colors.accent }]}>
          NIGHTFALL / SOCIAL DEDUCTION
        </Text>
        <Text style={[styles.title, { color: colors.textPrimary }]}>
          {t("appName")}
        </Text>
        <Text style={[styles.tagline, { color: colors.textSecondary }]}>
          {t("appTagline")}
        </Text>
      </View>

      <View style={styles.actions}>
        <PrimaryButton label={t("newGame")} onPress={handleNewGame} />
        <PrimaryButton
          label={t("roleInformation")}
          onPress={() => navigation.navigate("RoleInformation")}
          variant="outline"
        />
        <PrimaryButton
          label={`${t("language")} / ${t("theme")}`}
          onPress={() => setSettingsVisible(true)}
          variant="outline"
        />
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
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              {t("language")}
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
                { color: colors.textPrimary, marginTop: 18 },
              ]}
            >
              {t("theme")}
            </Text>
            <View
              style={[styles.themeGrid, { direction: isRTL ? "rtl" : "ltr" }]}
            >
              {[
                ["light", t("light"), "#F4F6F8"],
                ["darkBlue", t("dark"), "#0F1B24"],
                ["dark", t("completelyDark"), "#07090B"],
                ["beige", t("beige"), "#F5EFE5"],
                ["gray", t("gray"), "#ECEDEF"],
                ["darkGreen", t("darkGreen"), "#0E1C18"],
              ].map(([value, label, preview]) => (
                <Pressable
                  key={value}
                  onPress={() => setTheme(value)}
                  style={[
                    styles.themeOption,
                    {
                      borderColor:
                        theme === value ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <View
                    style={[styles.preview, { backgroundColor: preview }]}
                  />
                  <Text
                    style={[styles.themeLabel, { color: colors.textPrimary }]}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <PrimaryButton
              label={t("close")}
              onPress={() => setSettingsVisible(false)}
              variant="outline"
              style={{ marginTop: 22 }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: { justifyContent: "space-between", paddingVertical: spacing.xxl },
  hero: { alignItems: "center", marginTop: spacing.xxl },
  moonHalo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xl,
    ...elevation.low,
  },
  moon: { fontSize: 68, fontWeight: "300" },
  kicker: {
    ...typography.caption,
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  title: { ...typography.display, letterSpacing: 1, textAlign: "center" },
  tagline: { ...typography.body, marginTop: spacing.sm, textAlign: "center" },
  actions: { gap: spacing.md },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.xl,
  },
  sectionTitle: { ...typography.section, marginBottom: spacing.md },
  optionsRow: { gap: spacing.sm },
  chip: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: radii.pill,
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
    width: "30%",
    minHeight: 74,
    borderWidth: 2,
    borderRadius: radii.md,
    padding: spacing.sm,
    alignItems: "center",
  },
  preview: {
    width: "100%",
    height: 24,
    borderRadius: radii.sm,
    marginBottom: spacing.xs,
  },
  themeLabel: { fontSize: 11, fontWeight: "700", textAlign: "center" },
});
