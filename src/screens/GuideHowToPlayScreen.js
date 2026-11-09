import React, { useState, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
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
import { HOW_TO_PLAY_SECTIONS, localizeGuide } from "../data/guides";

export default function GuideHowToPlayScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, language, isRTL } = useI18n();
  const type = getTypography(isRTL);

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
        <View style={styles.topActionsRow}>
          <Pressable
            onPress={handleExpandAll}
            style={({ pressed }) => [
              styles.actionPill,
              { borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.actionPillText, { color: colors.primary }]}>
              {t("expandAll")}
            </Text>
          </Pressable>
          <Pressable
            onPress={handleCollapseAll}
            style={({ pressed }) => [
              styles.actionPill,
              { borderColor: colors.border },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.actionPillText, { color: colors.textSecondary }]}>
              {t("collapseAll")}
            </Text>
          </Pressable>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {/* Header Hero Card */}
        <GothicCard variant="gold" style={styles.heroCard}>
          <View
            style={[
              styles.heroRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GothicIcon name="scroll" size={38} medallion variant="gold" />
            <View style={styles.heroCopy}>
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
                RULEBOOK
              </Text>
              <Text
                style={[
                  styles.heroTitle,
                  type.headlineLarge,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("howToPlay")}
              </Text>
            </View>
          </View>
          <Text
            style={[
              styles.heroSubtitle,
              type.body,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("howToPlaySubtitle")}
          </Text>
        </GothicCard>

        {/* Search Bar */}
        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <GothicIcon name="eye" size={18} color={colors.textSecondary} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t("searchPlaceholder")}
            placeholderTextColor={colors.textSecondary}
            style={[
              styles.searchInput,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery("")} hitSlop={8}>
              <Text style={{ color: colors.textSecondary, fontSize: 16 }}>✕</Text>
            </Pressable>
          )}
        </View>

        {/* Topic Sections */}
        {filteredSections.length === 0 ? (
          <View style={styles.noResultsBox}>
            <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
              {t("noResults")}
            </Text>
          </View>
        ) : (
          filteredSections.map((section) => {
            const isExpanded = !!expandedSections[section.id];
            const title = localizeGuide(section.title, language);
            const summary = localizeGuide(section.summary, language);

            return (
              <GothicCard
                key={section.id}
                variant={isExpanded ? "dark" : "iron"}
                style={styles.sectionCard}
              >
                <Pressable
                  onPress={() => toggleSection(section.id)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  style={[
                    styles.sectionHeader,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <GothicIcon
                    name={section.icon || "scroll"}
                    size={28}
                    medallion
                    variant="brass"
                  />
                  <View style={styles.sectionTitleCopy}>
                    <Text
                      style={[
                        styles.sectionTitleText,
                        type.headlineSmall,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {title}
                    </Text>
                    {summary ? (
                      <Text
                        style={[
                          styles.sectionSummaryText,
                          type.caption,
                          {
                            color: colors.textSecondary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                        numberOfLines={isExpanded ? undefined : 1}
                      >
                        {summary}
                      </Text>
                    ) : null}
                  </View>
                  <View style={styles.chevronBox}>
                    <Text style={[styles.chevronText, { color: colors.primary }]}>
                      {isExpanded ? "▲" : "▼"}
                    </Text>
                  </View>
                </Pressable>

                {isExpanded && (
                  <View style={styles.expandedContent}>
                    <View
                      style={[
                        styles.dividerLine,
                        { backgroundColor: colors.border },
                      ]}
                    />
                    {section.paragraphs.map((p, idx) => {
                      const text = localizeGuide(p, language);
                      return (
                        <Text
                          key={idx}
                          style={[
                            styles.paragraphText,
                            type.body,
                            {
                              color: colors.textPrimary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {text}
                        </Text>
                      );
                    })}
                  </View>
                )}
              </GothicCard>
            );
          })
        )}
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
  topActionsRow: {
    flexDirection: "row",
    gap: 8,
  },
  actionPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    backgroundColor: "rgba(21, 27, 44, 0.6)",
  },
  actionPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  list: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  heroCard: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  heroRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  heroCopy: {
    flex: 1,
    gap: 2,
  },
  heroKicker: {
    letterSpacing: 1.5,
    fontWeight: "800",
    fontSize: 10,
  },
  heroTitle: {
    fontSize: 20,
    fontWeight: "900",
  },
  heroSubtitle: {
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.9,
  },
  searchBar: {
    borderRadius: gothicBorders.radii.card,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    alignItems: "center",
    gap: spacing.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  sectionCard: {
    padding: spacing.md,
  },
  sectionHeader: {
    alignItems: "center",
    gap: spacing.md,
  },
  sectionTitleCopy: {
    flex: 1,
    gap: 2,
  },
  sectionTitleText: {
    fontSize: 16,
    fontWeight: "800",
  },
  sectionSummaryText: {
    fontSize: 12,
    lineHeight: 16,
  },
  chevronBox: {
    paddingHorizontal: 4,
  },
  chevronText: {
    fontSize: 12,
    fontWeight: "900",
  },
  expandedContent: {
    marginTop: spacing.md,
    gap: spacing.sm,
  },
  dividerLine: {
    height: 1,
    marginBottom: spacing.xs,
    opacity: 0.6,
  },
  paragraphText: {
    fontSize: 13.5,
    lineHeight: 20,
  },
  noResultsBox: {
    paddingVertical: spacing.xl,
    alignItems: "center",
  },
  noResultsText: {
    fontSize: 14,
    fontStyle: "italic",
  },
});
