import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, ScrollView } from "react-native";
import { useTheme, spacing, radii } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

export default function SecretWordScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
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
    <ScreenContainer>
      <View style={styles.header}>
        <PrimaryButton
          label={t("back")}
          onPress={() => navigation.goBack()}
          variant="outline"
          style={styles.back}
        />
        <Text
          style={[
            styles.title,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("secretWord")}
        </Text>
        <Text
          style={[
            styles.hint,
            {
              color: colors.textSecondary,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
        >
          {t("secretWordHint")}
        </Text>
      </View>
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
          placeholderTextColor={colors.textSecondary}
          style={[
            styles.input,
            {
              color: colors.textPrimary,
              backgroundColor: colors.surface,
              borderColor: error ? colors.danger : colors.border,
              textAlign: isRTL ? "right" : "left",
            },
          ]}
          autoCorrect={false}
        />
        {error && (
          <Text style={[styles.error, { color: colors.danger }]}>
            {t("secretWordRequired")}
          </Text>
        )}
        <PrimaryButton
          label={t("saveSecretWord")}
          onPress={save}
          style={styles.action}
        />
        {visible && (
          <View
            style={[
              styles.wordPanel,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={styles.wordLabel}>{t("secretWord")}</Text>
            <Text
              adjustsFontSizeToFit
              style={[styles.word, { color: colors.primary }]}
            >
              {secretWord}
            </Text>
          </View>
        )}
        {!!secretWord && (
          <View style={styles.visibilityControl}>
            <PrimaryButton
              label={visible ? t("hideSecretWord") : t("showSecretWord")}
              onPress={() => setVisible((current) => !current)}
              variant="outline"
            />
          </View>
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.sm },
  back: { alignSelf: "flex-start", minWidth: 84 },
  title: {
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "800",
    marginTop: spacing.xl,
  },
  hint: { fontSize: 15, lineHeight: 21, marginTop: spacing.xs },
  content: { flex: 1, paddingTop: spacing.xl },
  contentInner: { paddingBottom: spacing.xl },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: 17,
  },
  error: { marginTop: spacing.sm, fontSize: 13, lineHeight: 19 },
  action: { marginTop: spacing.lg },
  wordPanel: {
    minHeight: 220,
    marginTop: spacing.xl,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  visibilityControl: { marginTop: spacing.lg },
  wordLabel: {
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  word: {
    width: "100%",
    maxWidth: "100%",
    flexShrink: 1,
    marginTop: spacing.lg,
    fontSize: 56,
    lineHeight: 66,
    fontWeight: "900",
    textAlign: "center",
  },
});
