import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import { GUIDE_HUBS, localizeGuide } from "../data/guides";

export default function GuideHubScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, language, isRTL } = useI18n();
  const type = getTypography(isRTL);

  return (
    <ScreenContainer phase="twilight">
      {/* Top Bar */}
      <View
        style={[
          styles.topBar,
          {
            flexDirection: isRTL ? "row-reverse" : "row",
            justifyContent: "space-between",
          },
        ]}
      >
        <GameButton
          label={`← ${t("back")}`}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="compact"
          style={styles.backButton}
        />
        <View style={styles.hubCountPill}>
          <GothicIcon name="scroll" size={16} color="#D4AF37" />
          <Text style={[styles.hubCountText, type.caption]}>
            {GUIDE_HUBS.length} {t("guides").toUpperCase()}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {/* Hero Header Card */}
        <GothicCard variant="gold" style={styles.heroCard}>
          <View
            style={[
              styles.heroHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GothicIcon name="scroll" size={44} medallion variant="gold" />
            <View style={styles.heroHeaderCopy}>
              <Text
                style={[
                  styles.heroKicker,
                  type.caption,
                  {
                    color: colors.primary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                TOWN ARCHIVES & RULES
              </Text>
              <Text
                style={[
                  styles.heroTitle,
                  type.displayMedium,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("guides")}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.heroDescription,
              type.body,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("guidesSubtitle")}
          </Text>
        </GothicCard>

        {/* 3 Guide Hub Cards */}
        <View style={styles.sectionsList}>
          {GUIDE_HUBS.map((hub) => {
            const title = localizeGuide(hub.title, language);
            const subtitle = localizeGuide(hub.subtitle, language);
            const kicker = localizeGuide(hub.kicker, language);

            return (
              <Pressable
                key={hub.id}
                onPress={() => navigation.navigate(hub.route)}
                accessibilityRole="button"
                accessibilityLabel={title}
                style={({ pressed }) => [
                  styles.hubCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    flexDirection: isRTL ? "row-reverse" : "row",
                  },
                  gothicElevation.ironDepth,
                  pressed && styles.hubCardPressed,
                ]}
              >
                <GothicIcon
                  name={hub.icon}
                  size={40}
                  medallion
                  variant={hub.id === "howToPlay" ? "gold" : hub.id === "gameSettings" ? "brass" : "crimson"}
                />

                <View style={styles.hubCopy}>
                  <Text
                    style={[
                      styles.hubKicker,
                      type.caption,
                      {
                        color: colors.primary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {kicker.toUpperCase()}
                  </Text>
                  <Text
                    style={[
                      styles.hubTitle,
                      type.headlineMedium,
                      {
                        color: colors.textPrimary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {title}
                  </Text>
                  <Text
                    style={[
                      styles.hubSubtitle,
                      type.bodySmall,
                      {
                        color: colors.textSecondary,
                        textAlign: isRTL ? "right" : "left",
                      },
                    ]}
                  >
                    {subtitle}
                  </Text>
                </View>

                <View style={styles.arrowContainer}>
                  <Text style={[styles.arrowText, { color: colors.primary }]}>
                    {isRTL ? "←" : "→"}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    alignItems: "center",
  },
  backButton: {
    minWidth: 90,
  },
  hubCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(21, 27, 44, 0.8)",
    borderWidth: 1,
    borderColor: "#D4AF37",
  },
  hubCountText: {
    color: "#D4AF37",
    fontWeight: "800",
    letterSpacing: 1,
    fontSize: 11,
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  heroCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  heroHeaderRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  heroHeaderCopy: {
    flex: 1,
    gap: 2,
  },
  heroKicker: {
    letterSpacing: 1.5,
    fontWeight: "800",
    fontSize: 10,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "900",
  },
  heroDescription: {
    fontSize: 13.5,
    lineHeight: 19,
    opacity: 0.9,
  },
  sectionsList: {
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  hubCard: {
    borderRadius: gothicBorders.radii.card,
    borderWidth: gothicBorders.beveled,
    padding: spacing.md,
    alignItems: "center",
    gap: spacing.md,
  },
  hubCardPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  hubCopy: {
    flex: 1,
    gap: 3,
  },
  hubKicker: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  hubTitle: {
    fontSize: 16.5,
    fontWeight: "800",
  },
  hubSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  arrowContainer: {
    paddingHorizontal: 4,
  },
  arrowText: {
    fontSize: 20,
    fontWeight: "900",
  },
});
