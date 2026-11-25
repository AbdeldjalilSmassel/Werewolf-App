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
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  Banner,
} from "../components/storybook";

const { CornerFlourish } = ORNAMENTS;

export default function SecretWordScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();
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
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.goBack()}
        scenery="moon"
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={[
            styles.contentInner,
            { gap: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.xxl },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Folio Header Plate */}
          <View
            style={[
              styles.heroCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.sm,
              },
            ]}
          >
            <CornerFlourish position="tl" color={colors.goldLeaf} size={18} />
            <CornerFlourish position="tr" color={colors.goldLeaf} size={18} />
            <CornerFlourish position="bl" color={colors.goldLeaf} size={18} />
            <CornerFlourish position="br" color={colors.goldLeaf} size={18} />

            <ChapterTitle
              kicker={t("secretWordKicker")}
              title={t("secretWord")}
              subtitle={t("secretWordHint")}
              align="center"
              size="large"
            />

            <OrnamentDivider motif="moon" />
          </View>

          {/* Input & Save Control */}
          <TextInput
            value={draft}
            onChangeText={(value) => {
              setDraft(value);
              setError(false);
            }}
            placeholder={t("secretWordPlaceholder")}
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.input,
              type.body,
              {
                color: colors.inkPrimary,
                backgroundColor: colors.surface,
                borderColor: error ? colors.semantic.error.border : colors.borderStrong,
                borderWidth: error ? borders.medium : borders.hairline,
                borderRadius: radii.md,
                paddingHorizontal: spacing.md,
                paddingVertical: spacing.md,
                minHeight: 52,
                textAlign,
              },
            ]}
            autoCorrect={false}
          />

          {error && (
            <Banner
              variant="error"
              message={t("secretWordRequired")}
            />
          )}

          <SealButton
            label={t("saveSecretWord")}
            icon="lock"
            onPress={save}
            variant="wax"
            fullWidth
          />

          {visible && (
            <View
              style={[
                styles.wordPanel,
                elevation.card,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.goldLeaf,
                  borderWidth: borders.medium,
                  borderRadius: radii.lg,
                  padding: spacing.xl,
                  gap: spacing.sm,
                },
              ]}
            >
              <CornerFlourish position="tl" color={colors.goldLeaf} size={18} />
              <CornerFlourish position="tr" color={colors.goldLeaf} size={18} />
              <CornerFlourish position="bl" color={colors.goldLeaf} size={18} />
              <CornerFlourish position="br" color={colors.goldLeaf} size={18} />

              <View
                style={[
                  styles.lockCrest,
                  {
                    backgroundColor: colors.goldSurface,
                    borderColor: colors.goldLeaf,
                    borderWidth: borders.medium,
                  },
                ]}
              >
                <StorybookIcon
                  name="lock"
                  size={24}
                  color={colors.goldOnSurface}
                />
              </View>

              <Text
                style={[
                  type.kicker,
                  { color: colors.goldOnSurface, textAlign: "center" },
                ]}
              >
                {t("secretWord")}
              </Text>

              <OrnamentDivider motif="hairline" />

              <Text
                adjustsFontSizeToFit
                style={[
                  type.hero,
                  styles.word,
                  { color: colors.inkPrimary, textAlign: "center" },
                ]}
              >
                {secretWord}
              </Text>
            </View>
          )}

          {Boolean(secretWord) && (
            <SealButton
              label={visible ? t("hideSecretWord") : t("showSecretWord")}
              icon="eye"
              onPress={() => setVisible((current) => !current)}
              variant="secondary"
              fullWidth
            />
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Page>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  contentInner: {
    width: "100%",
  },
  heroCard: {
    position: "relative",
    overflow: "hidden",
  },
  input: {
    width: "100%",
  },
  wordPanel: {
    position: "relative",
    overflow: "hidden",
    minHeight: 176,
    alignItems: "center",
    justifyContent: "center",
  },
  lockCrest: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
  },
  word: {
    width: "100%",
    flexShrink: 1,
  },
});
