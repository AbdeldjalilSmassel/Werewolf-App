import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
} from "../components/storybook";
import { GUIDE_HUBS, localizeGuide } from "../data/guides";

const { CornerFlourish } = ORNAMENTS;

function mapHubIcon(hubId) {
  switch (hubId) {
    case "howToPlay":
      return "book";
    case "gameSettings":
      return "settings";
    case "roleInteractions":
      return "swords";
    default:
      return "scroll";
  }
}

export default function GuideHubScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, language } = useI18n();

  return (
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.goBack()}
        badgeText={`${GUIDE_HUBS.length} ${t("guides")}`}
        badgeIcon="compass"
        scenery="village"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.list,
          { gap: spacing.md, paddingBottom: spacing.xxl, paddingTop: spacing.sm },
        ]}
      >
        {/* Hero Header Plate */}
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
            kicker={t("guideArchivesKicker")}
            title={t("guides")}
            subtitle={t("guidesSubtitle")}
            align="center"
            size="chapter"
          />

          <OrnamentDivider variant="vines" />
        </View>

        {/* 3 Guide Hub Chapter Cards */}
        <View style={[styles.sectionsList, { gap: spacing.md }]}>
          {GUIDE_HUBS.map((hub) => {
            const title = localizeGuide(hub.title, language);
            const subtitle = localizeGuide(hub.subtitle, language);
            const kicker = localizeGuide(hub.kicker, language);
            const isDangerAccent = hub.id === "roleInteractions";
            const accentBg = isDangerAccent
              ? colors.factions.werewolf.bg
              : colors.goldSurface;
            const accentBorder = isDangerAccent
              ? colors.factions.werewolf.border
              : colors.goldLeaf;
            const accentInk = isDangerAccent
              ? colors.factions.werewolf.text
              : colors.goldOnSurface;

            return (
              <Pressable
                key={hub.id}
                onPress={() => navigation.navigate(hub.route)}
                accessibilityRole="button"
                accessibilityLabel={title}
                style={({ pressed }) => [
                  styles.hubCard,
                  elevation.card,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderStrong,
                    borderWidth: borders.hairline,
                    borderRadius: radii.lg,
                    padding: spacing.md,
                    gap: spacing.md,
                    flexDirection: rowDirection,
                    opacity: pressed ? 0.86 : 1,
                    transform: [{ scale: pressed ? 0.99 : 1 }],
                  },
                ]}
              >
                <View
                  style={[
                    styles.hubMedallion,
                    {
                      backgroundColor: accentBg,
                      borderColor: accentBorder,
                      borderWidth: borders.medium,
                      borderRadius: radii.pill,
                    },
                  ]}
                >
                  <StorybookIcon
                    name={mapHubIcon(hub.id)}
                    size={22}
                    color={accentInk}
                  />
                </View>

                <View style={[styles.hubCopy, { gap: spacing.xxs }]}>
                  <Text
                    style={[
                      type.kicker,
                      {
                        color: accentInk,
                        textAlign,
                      },
                    ]}
                  >
                    {kicker}
                  </Text>
                  <Text
                    style={[
                      type.section,
                      {
                        color: colors.inkPrimary,
                        textAlign,
                      },
                    ]}
                  >
                    {title}
                  </Text>
                  <Text
                    style={[
                      type.bodySmall,
                      {
                        color: colors.inkSecondary,
                        textAlign,
                      },
                    ]}
                  >
                    {subtitle}
                  </Text>
                </View>

                <View style={styles.arrowContainer}>
                  <StorybookIcon
                    name="chevron"
                    size={18}
                    color={colors.goldOnSurface}
                    isRTL={isRTL}
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: {
    width: "100%",
  },
  heroCard: {
    position: "relative",
    overflow: "hidden",
  },
  sectionsList: {
    width: "100%",
  },
  hubCard: {
    alignItems: "center",
    minHeight: 84,
  },
  hubMedallion: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  hubCopy: {
    flex: 1,
    minWidth: 0,
  },
  arrowContainer: {
    paddingHorizontal: 2,
  },
});
