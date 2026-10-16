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
          label={t("newGame").toUpperCase()}
          onPress={handleNewGame}
          variant="gold"
          size="large"
          hasOrnaments={true}
          style={styles.heroAction}
        />
        <View
          style={[
            styles.secondaryRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GameButton
            label={t("roleInformation")}
            onPress={() => navigation.navigate("RoleInformation")}
            variant="iron"
            size="compact"
            style={styles.secondaryButton}
          />
          <GameButton
            label={`${t("language")} / ${t("theme")}`}
            onPress={() => setSettingsVisible(true)}
            variant="iron"
            size="compact"
            style={styles.secondaryButton}
          />
        </View>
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
