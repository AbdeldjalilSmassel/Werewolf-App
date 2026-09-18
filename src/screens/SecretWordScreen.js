import React, { useState } from "react";
import { View, Text, StyleSheet, TextInput, ScrollView } from "react-native";
import {
  useTheme,
  spacing,
  radii,
  typography,
  getTypography,
  elevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import ScreenContainer from "../components/ScreenContainer";
import PrimaryButton from "../components/PrimaryButton";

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
    <ScreenContainer>
      <View style={styles.header}>
        <PrimaryButton
          label={t("back")}
          onPress={() => navigation.goBack()}
          variant="outline"
          style={[
            styles.back,
            { alignSelf: isRTL ? "flex-end" : "flex-start" },
          ]}
        />
        <Text
          style={[
            styles.title,
            type.title,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {t("secretWord")}
        </Text>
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
            type.body,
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
          <Text style={[styles.error, type.helper, { color: colors.danger }]}>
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
              style={[styles.word, type.display, { color: colors.primary }]}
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
  back: { minWidth: 84 },
  title: {
    ...typography.title,
    marginTop: spacing.xl,
  },
  hint: { ...typography.body, marginTop: spacing.xs },
  content: { flex: 1, paddingTop: spacing.xl },
  contentInner: { paddingBottom: spacing.xl },
  input: {
    minHeight: 54,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    ...typography.body,
  },
  error: { marginTop: spacing.sm, ...typography.helper },
  action: { marginTop: spacing.lg },
  wordPanel: {
    minHeight: 220,
    marginTop: spacing.xl,
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
    ...elevation.low,
  },
  visibilityControl: { marginTop: spacing.lg },
  wordLabel: {
    ...typography.caption,
    letterSpacing: 2,
    textTransform: "uppercase",
  },
  word: {
    width: "100%",
    maxWidth: "100%",
    flexShrink: 1,
    marginTop: spacing.lg,
    ...typography.display,
    textAlign: "center",
  },
});
