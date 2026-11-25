import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { ORNAMENTS, SCENERY, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  Banner,
} from "../../components/storybook";

const { CornerFlourish } = ORNAMENTS;
const { CrescentMoonScene } = SCENERY;

export default function NightIntroView({ nightNumber, onProceed }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
  } = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const { t } = useI18n();

  return (
    <ScrollView
      contentContainerStyle={[
        styles.container,
        {
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.lg,
          gap: spacing.xl,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.card,
          elevation.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            paddingVertical: spacing.xl,
            paddingHorizontal: spacing.lg,
            gap: spacing.md,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
        </View>
        <View pointerEvents="none" style={styles.cornerBL}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="bl" />
        </View>
        <View pointerEvents="none" style={styles.cornerBR}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="br" />
        </View>

        <CrescentMoonScene
          moonColor={colors.sceneryMoon}
          accentColor={colors.goldLeaf}
          width={120}
          height={54}
        />

        <View
          style={[
            styles.moonMedallion,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon name="moon" size={26} color={colors.goldOnSurface} />
        </View>

        <ChapterTitle
          kicker={t("nightPhaseLabel", { number: nightNumber || 1 })}
          title={t("nightFalls")}
          size="hero"
          align="center"
          pageMode={STORYBOOK_MODES.NIGHT}
        />

        <OrnamentDivider variant="moon" pageMode={STORYBOOK_MODES.NIGHT} />

        <Text
          style={[
            type.body,
            styles.centered,
            { color: colors.inkSecondary, paddingHorizontal: spacing.xs },
          ]}
        >
          {t("nightIntroPrompt", { number: nightNumber || 1 })}
        </Text>

        <Banner
          variant="info"
          message={t("nightRitualHint")}
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      </View>

      <SealButton
        label={t("beginNightActions")}
        icon="swords"
        showSeal
        onPress={onProceed}
        variant="primary"
        size="large"
        pageMode={STORYBOOK_MODES.NIGHT}
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
  },
  card: {
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  cornerBL: {
    position: "absolute",
    bottom: 8,
    left: 8,
  },
  cornerBR: {
    position: "absolute",
    bottom: 8,
    right: 8,
  },
  moonMedallion: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centered: {
    textAlign: "center",
  },
  button: {
    width: "100%",
  },
});
