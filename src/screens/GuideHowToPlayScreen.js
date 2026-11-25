import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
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
import { HOW_TO_PLAY_SECTIONS, localizeGuide } from "../data/guides";

const { CornerFlourish } = ORNAMENTS;

function mapSectionIcon(icon) {
  switch (icon) {
    case "wolf":
      return "wolf";
    case "crown":
      return "crown";
    case "scales":
    case "gavel":
      return "scales";
    case "moon":
      return "moon";
    case "sun":
      return "sun";
    case "shield":
      return "shield";
    case "swords":
      return "swords";
    case "skull":
      return "warning";
    case "users":
    case "user":
      return "users";
    case "potion":
      return "potion";
    default:
      return "book";
  }
}

export default function GuideHowToPlayScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, language } = useI18n();

  const [expandedSections, setExpandedSections] = useState({ theGame: true });
  const [searchQuery, setSearchQuery] = useState("");

  const toggleSection = (id) => {
    setExpandedSections((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleExpandAll = () => {
    const all = {};
    HOW_TO_PLAY_SECTIONS.forEach((s) => {
      all[s.id] = true;
    });
    setExpandedSections(all);
  };

  const handleCollapseAll = () => {
    setExpandedSections({});
  };

  const filteredSections = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return HOW_TO_PLAY_SECTIONS;
    return HOW_TO_PLAY_SECTIONS.filter((section) => {
      const title = localizeGuide(section.title, language).toLowerCase();
      const summary = localizeGuide(section.summary, language).toLowerCase();
      const body = section.paragraphs
        .map((p) => localizeGuide(p, language).toLowerCase())
        .join(" ");
      return title.includes(query) || summary.includes(query) || body.includes(query);
    });
  }, [searchQuery, language]);

  const headerActions = (
    <View style={[styles.topActionsRow, { flexDirection: rowDirection, gap: spacing.xs }]}>
      <Pressable
        onPress={handleExpandAll}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.actionPill,
          {
            backgroundColor: colors.goldSurface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.hairline,
            borderRadius: radii.pill,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <Text style={[type.caption, { color: colors.goldOnSurface, fontWeight: "700" }]}>
          {t("expandAll")}
        </Text>
      </Pressable>
      <Pressable
        onPress={handleCollapseAll}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.actionPill,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.pill,
            opacity: pressed ? 0.78 : 1,
          },
        ]}
      >
        <Text style={[type.caption, { color: colors.inkSecondary }]}>
          {t("collapseAll")}
        </Text>
      </Pressable>
    </View>
  );

  return (
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.goBack()}
        rightSlot={headerActions}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.list,
          { gap: spacing.md, paddingBottom: spacing.xxl, paddingTop: spacing.sm },
        ]}
      >
        {/* Header Hero Plate */}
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
            kicker={t("guideRulebookKicker")}
            title={t("howToPlay")}
            subtitle={t("howToPlaySubtitle")}
            align="center"
            size="chapter"
          />

          <OrnamentDivider variant="vines" />
        </View>

        {/* Search Bar */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              minHeight: spacing.touchMin,
              flexDirection: rowDirection,
              gap: spacing.sm,
            },
          ]}
        >
          <StorybookIcon name="eye" size={18} color={colors.inkMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t("searchPlaceholder")}
            placeholderTextColor={colors.inkMuted}
            style={[
              styles.searchInput,
              type.body,
              {
                color: colors.inkPrimary,
                textAlign,
              },
            ]}
          />
          {searchQuery.length > 0 && (
            <Pressable
              onPress={() => setSearchQuery("")}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t("close")}
            >
              <StorybookIcon name="close" size={16} color={colors.inkSecondary} />
            </Pressable>
          )}
        </View>

        {/* Topic Sections */}
        {filteredSections.length === 0 ? (
          <View style={[styles.noResultsBox, { paddingVertical: spacing.xl }]}>
            <Text style={[type.body, { color: colors.inkMuted, textAlign: "center" }]}>
              {t("noResults")}
            </Text>
          </View>
        ) : (
          filteredSections.map((section) => {
            const isExpanded = !!expandedSections[section.id];
            const title = localizeGuide(section.title, language);
            const summary = localizeGuide(section.summary, language);

            return (
              <View
                key={section.id}
                style={[
                  styles.sectionCard,
                  {
                    backgroundColor: isExpanded ? colors.surface : colors.surfaceSunken,
                    borderColor: isExpanded ? colors.goldLeaf : colors.borderStrong,
                    borderWidth: isExpanded ? borders.medium : borders.hairline,
                    borderRadius: radii.lg,
                    padding: spacing.md,
                  },
                ]}
              >
                <Pressable
                  onPress={() => toggleSection(section.id)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  accessibilityState={{ expanded: isExpanded }}
                  style={[
                    styles.sectionHeader,
                    { flexDirection: rowDirection, gap: spacing.md, minHeight: spacing.touchMin },
                  ]}
                >
                  <View
                    style={[
                      styles.sectionIconBadge,
                      {
                        backgroundColor: colors.goldSurface,
                        borderColor: colors.goldLeaf,
                        borderWidth: borders.hairline,
                      },
                    ]}
                  >
                    <StorybookIcon
                      name={mapSectionIcon(section.icon)}
                      size={18}
                      color={colors.goldOnSurface}
                    />
                  </View>
                  <View style={[styles.sectionTitleCopy, { gap: 2 }]}>
                    <Text
                      style={[
                        type.card,
                        {
                          color: colors.inkPrimary,
                          textAlign,
                        },
                      ]}
                    >
                      {title}
                    </Text>
                    {summary ? (
                      <Text
                        style={[
                          type.caption,
                          {
                            color: colors.inkSecondary,
                            textAlign,
                          },
                        ]}
                        numberOfLines={isExpanded ? undefined : 1}
                      >
                        {summary}
                      </Text>
                    ) : null}
                  </View>
                  <StorybookIcon
                    name={isExpanded ? "chevronUp" : "chevronDown"}
                    size={18}
                    color={colors.goldOnSurface}
                  />
                </Pressable>

                {isExpanded && (
                  <View style={[styles.expandedContent, { marginTop: spacing.md, gap: spacing.sm }]}>
                    <OrnamentDivider variant="rule" />
                    {section.paragraphs.map((p, idx) => {
                      const text = localizeGuide(p, language);
                      return (
                        <Text
                          key={idx}
                          style={[
                            type.body,
                            {
                              color: colors.inkPrimary,
                              textAlign,
                            },
                          ]}
                        >
                          {text}
                        </Text>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  topActionsRow: {
    alignItems: "center",
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 34,
    justifyContent: "center",
  },
  list: {
    width: "100%",
  },
  heroCard: {
    position: "relative",
    overflow: "hidden",
  },
  searchBar: {
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  sectionCard: {
    width: "100%",
  },
  sectionHeader: {
    alignItems: "center",
  },
  sectionIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  sectionTitleCopy: {
    flex: 1,
    minWidth: 0,
  },
  expandedContent: {
    width: "100%",
  },
  noResultsBox: {
    alignItems: "center",
  },
});
