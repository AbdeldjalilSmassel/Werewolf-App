import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import {
  useTheme,
  spacing,
  typography,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";

export default function SecretWordScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { secretWord, setSecretWord } = useGame();
  const [draft, setDraft] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(false);

  const save = () => {
    const value = draft.trim();
    if (!value) {
      setError(true);
      return;
    }
    setSecretWord(value);
    setDraft("");
    setVisible(false);
    setError(false);
  };

  return (
    <ScreenContainer phase="twilight">
      <View style={styles.header}>
        <GameButton
          label={`← ${t("back")}`}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="compact"
          style={[
            styles.back,
            { alignSelf: isRTL ? "flex-end" : "flex-start" },
          ]}
        />
        <View
          style={[
            styles.headingRow,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <GothicIcon name="lock" size={38} medallion variant="gold" />
          <View style={styles.headingCopy}>
            <Text
              style={[
                styles.kicker,
                type.caption,
                {
                  color: colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              SACRED PASS-PHRASE
            </Text>
            <Text
              style={[
                styles.title,
                type.screen,
                {
                  color: colors.textPrimary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {t("secretWord").toUpperCase()}
            </Text>
          </View>
        </View>
        <Text
          style={[
            styles.hint,
            type.body,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {t("secretWordHint")}
        </Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.content}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <TextInput
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              setError(false);
            }}
            placeholder={t("secretWordPlaceholder")}
            placeholderTextColor={colors.textTertiary}
            style={[
              styles.input,
              type.body,
              {
                color: colors.textPrimary,
                backgroundColor: colors.surface,
                borderColor: error ? colors.danger : colors.borderStrong,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
            autoCorrect={false}
          />
          {error && (
            <View
              style={[
                styles.errorRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon name="warning" size={16} color={colors.danger} />
              <Text style={[styles.error, type.helper, { color: "#F08C89" }]}>
                {t("secretWordRequired")}
              </Text>
            </View>
          )}
          <GameButton
            label={t("saveSecretWord")}
            icon="lock"
            onPress={save}
            variant="gold"
            size="large"
            hasOrnaments
            style={styles.action}
          />
          {visible && (
            <GothicCard variant="gold" elevated style={styles.wordPanel}>
              <View style={styles.lockCrest}>
                <GothicIcon name="lock" size={28} color="#D4AF37" />
              </View>
              <Text style={[styles.wordLabel, { color: colors.textSecondary }]}>
                {t("secretWord").toUpperCase()}
              </Text>
              <Text
                adjustsFontSizeToFit
                style={[styles.word, type.display, { color: "#FDE68A" }]}
              >
                {secretWord}
              </Text>
            </GothicCard>
          )}
          {!!secretWord && (
            <View style={styles.visibilityControl}>
              <GameButton
                label={visible ? t("hideSecretWord") : t("showSecretWord")}
                icon="eye"
                onPress={() => setVisible((current) => !current)}
                variant="iron"
                size="regular"
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.xs },
  back: { minWidth: 92 },
  headingRow: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  headingCopy: {
    flex: 1,
  },
  kicker: { letterSpacing: 2, fontWeight: "800", marginBottom: 2 },
  title: {
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  hint: { marginTop: spacing.sm, lineHeight: 22 },
  content: { flex: 1, paddingTop: spacing.md },
  contentInner: { paddingBottom: spacing.xl },
  input: {
    minHeight: 54,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  errorRow: {
    alignItems: "center",
    gap: 6,
    marginTop: spacing.sm,
  },
  error: { fontWeight: "700" },
  action: { marginTop: spacing.md },
  wordPanel: {
    minHeight: 180,
    marginTop: spacing.xl,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  lockCrest: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: "#D4AF37",
    backgroundColor: "#221D15",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
    ...gothicElevation.goldGlow,
  },
  visibilityControl: { marginTop: spacing.md },
  wordLabel: {
    letterSpacing: 2,
    fontWeight: "800",
    fontSize: 12,
  },
  word: {
    width: "100%",
    maxWidth: "100%",
    flexShrink: 1,
    marginTop: spacing.md,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "900",
    letterSpacing: 2,
    textAlign: "center",
  },
});
