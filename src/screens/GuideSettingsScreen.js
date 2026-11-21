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
import { GAME_SETTINGS_GUIDES, localizeGuide } from "../data/guides";

export default function GuideSettingsScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, language, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [expandedSettings, setExpandedSettings] = useState({ mayorOption: true });
  const [searchQuery, setSearchQuery] = useState("");

  const toggleSetting = (id) => {
    setExpandedSettings((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleExpandAll = () => {
    const all = {};
    GAME_SETTINGS_GUIDES.forEach((s) => {
      all[s.id] = true;
    });
    setExpandedSettings(all);
  };

  const handleCollapseAll = () => {
    setExpandedSettings({});
  };

  const filteredSettings = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return GAME_SETTINGS_GUIDES;
    return GAME_SETTINGS_GUIDES.filter((item) => {
      const title = localizeGuide(item.title, language).toLowerCase();
      const whatItDoes = localizeGuide(item.whatItDoes, language).toLowerCase();
      const options = localizeGuide(item.options, language).toLowerCase();
      const whyItExists = localizeGuide(item.whyItExists, language).toLowerCase();
      const details = item.details ? localizeGuide(item.details, language).toLowerCase() : "";
      return (
        title.includes(query) ||
        whatItDoes.includes(query) ||
        options.includes(query) ||
        whyItExists.includes(query) ||
        details.includes(query)
      );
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
            <GothicIcon name="cog" size={38} medallion variant="gold" />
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
                14 CONFIGURABLE MECHANICS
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
                {t("settingsExplained")}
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
            {t("settingsSubtitle")}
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

        {/* Settings List */}
        {filteredSettings.length === 0 ? (
          <View style={styles.noResultsBox}>
            <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
              {t("noResults")}
            </Text>
          </View>
        ) : (
          filteredSettings.map((item) => {
            const isExpanded = !!expandedSettings[item.id];
            const title = localizeGuide(item.title, language);
            const whatItDoes = localizeGuide(item.whatItDoes, language);
            const options = localizeGuide(item.options, language);
            const defaultValue = localizeGuide(item.defaultValue, language);
            const whyItExists = localizeGuide(item.whyItExists, language);
            const details = item.details ? localizeGuide(item.details, language) : null;

            return (
              <GothicCard
                key={item.id}
                variant={isExpanded ? "dark" : "iron"}
                style={styles.settingCard}
              >
                <Pressable
                  onPress={() => toggleSetting(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  style={[
                    styles.settingHeader,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <GothicIcon
                    name={item.icon || "cog"}
                    size={28}
                    medallion
                    variant="brass"
                  />
                  <View style={styles.settingTitleCopy}>
                    <Text
                      style={[
                        styles.settingTitleText,
                        type.headlineSmall,
                        {
                          color: colors.textPrimary,
                          textAlign: isRTL ? "right" : "left",
                        },
                      ]}
                    >
                      {title}
                    </Text>
                    <View
                      style={[
                        styles.badgeRow,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <View style={styles.defaultBadge}>
                        <Text style={styles.defaultBadgeLabel}>
                          {t("defaultLabel")}:
                        </Text>
                        <Text style={styles.defaultBadgeValue}>
                          {defaultValue}
                        </Text>
                      </View>
                    </View>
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

                    {/* What it does */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          styles.blockLabel,
                          type.caption,
                          {
                            color: colors.primary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {t("whatItDoes").toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.blockText,
                          type.body,
                          {
                            color: colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {whatItDoes}
                      </Text>
                    </View>

                    {/* Options */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          styles.blockLabel,
                          type.caption,
                          {
                            color: colors.primary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {t("optionsLabel").toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.blockText,
                          type.bodySmall,
                          {
                            color: colors.textSecondary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {options}
                      </Text>
                    </View>

                    {/* Why it exists */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          styles.blockLabel,
                          type.caption,
                          {
                            color: colors.primary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {t("whyItExists").toUpperCase()}
                      </Text>
                      <Text
                        style={[
                          styles.blockText,
                          type.bodySmall,
                          {
                            color: colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {whyItExists}
                      </Text>
                    </View>

                    {/* Details and Edge Cases (if applicable) */}
                    {details && (
                      <View style={styles.infoBlock}>
                        <Text
                          style={[
                            styles.blockLabel,
                            type.caption,
                            {
                              color: "#FDE68A",
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {t("detailsAndEdgeCases").toUpperCase()}
                        </Text>
                        <Text
                          style={[
                            styles.blockText,
                            type.bodySmall,
                            {
                              color: colors.textSecondary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {details}
                        </Text>
                      </View>
                    )}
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
  settingCard: {
    padding: spacing.md,
  },
  settingHeader: {
    alignItems: "center",
    gap: spacing.md,
  },
  settingTitleCopy: {
    flex: 1,
    gap: 4,
  },
  settingTitleText: {
    fontSize: 16,
    fontWeight: "800",
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  defaultBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: "rgba(212, 175, 55, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(212, 175, 55, 0.35)",
  },
  defaultBadgeLabel: {
    fontSize: 10,
    color: "#D4AF37",
    fontWeight: "700",
  },
  defaultBadgeValue: {
    fontSize: 10,
    color: "#FDE68A",
    fontWeight: "800",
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
  infoBlock: {
    gap: 2,
  },
  blockLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.1,
  },
  blockText: {
    fontSize: 13,
    lineHeight: 19,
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
