import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import {
  useTheme,
  elevation,
  radii,
  spacing,
  themeMetadata,
  themePalettes,
  typography,
  getTypography,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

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
          backgroundColor: active ? colors.primary : colors.surfaceVariant,
          borderColor: active ? colors.primary : colors.border,
        },
      ]}
    >
      <Text
        style={{
          color: active ? colors.onPrimary : colors.textPrimary,
          fontWeight: "700",
          flexShrink: 1,
          width: "100%",
          textAlign: "center",
          ...type.button,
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
        <View
          style={[
            styles.moonHalo,
            { backgroundColor: colors.primaryContainer, borderColor: colors.border },
          ]}
        >
          <View style={[styles.moonDisc, { backgroundColor: colors.moon }]}>
            <Text style={[styles.moon, { color: colors.background }]}>☾</Text>
          </View>
        </View>
        <Text style={[styles.kicker, type.caption, { color: colors.accent }]}>
          NIGHTFALL / SOCIAL DEDUCTION
        </Text>
        <Text
          style={[styles.title, type.display, { color: colors.textPrimary }]}
        >
          {t("appName")}
        </Text>
        <Text
          style={[styles.tagline, type.body, { color: colors.textSecondary }]}
        >
          {t("appTagline")}
        </Text>
        <Text style={[styles.forestLine, { color: colors.textSecondary }]}>⌁  ▲  ▲   ♜   ▲  ▲  ⌁</Text>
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
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.sheetContent}
            >
              <Text
                style={[styles.sectionTitle, { color: colors.textPrimary }]}
              >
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
                  { color: colors.textPrimary, marginTop: spacing.lg },
                ]}
              >
                {t("theme")}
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
                        borderColor:
                          theme === value ? colors.primary : colors.border,
                      },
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
                        { color: colors.textPrimary },
                      ]}
                    >
                      {t(metadata.labelKey)}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <PrimaryButton
                label={t("close")}
                onPress={() => setSettingsVisible(false)}
                variant="outline"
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
  moonHalo: {
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xxl,
    ...elevation.low,
  },
  moonDisc: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  moon: { fontSize: 57, lineHeight: 64, fontWeight: "300", marginLeft: 3 },
  kicker: {
    ...typography.caption,
    letterSpacing: 1.5,
    marginBottom: spacing.sm,
  },
  title: { ...typography.display, letterSpacing: 1, textAlign: "center" },
  tagline: { ...typography.body, marginTop: spacing.sm, textAlign: "center" },
  forestLine: {
    marginTop: spacing.xl,
    fontSize: 17,
    letterSpacing: 3,
    opacity: 0.48,
  },
  actions: { gap: spacing.md },
  overlay: { flex: 1, justifyContent: "flex-end" },
  sheet: {
    maxHeight: "90%",
    borderTopLeftRadius: radii.lg,
    borderTopRightRadius: radii.lg,
    padding: spacing.xl,
  },
  sheetContent: { paddingBottom: spacing.sm },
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
    width: "31%",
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
    borderWidth: 2,
  },
  themeLabel: {
    fontSize: 11,
    fontWeight: "700",
    flexShrink: 1,
    textAlign: "center",
  },
});
