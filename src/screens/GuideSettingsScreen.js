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
  StatusChip,
} from "../components/storybook";
import { GAME_SETTINGS_GUIDES, localizeGuide } from "../data/guides";

const { CornerFlourish } = ORNAMENTS;

function mapSettingIcon(icon) {
  switch (icon) {
    case "crown":
      return "crown";
    case "potion":
      return "potion";
    case "wolf":
      return "wolf";
    case "eye":
      return "eye";
    case "scales":
    case "gavel":
      return "scales";
    case "timer":
    case "clock":
      return "timer";
    case "moon":
      return "moon";
    case "feather":
      return "feather";
    case "shield":
      return "shield";
    case "skull":
      return "warning";
    default:
      return "settings";
  }
}

export default function GuideSettingsScreen({ navigation }) {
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
            kicker={t("guideSettingsKicker", { count: GAME_SETTINGS_GUIDES.length })}
            title={t("settingsExplained")}
            subtitle={t("settingsSubtitle")}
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

        {/* Settings List */}
        {filteredSettings.length === 0 ? (
          <View style={[styles.noResultsBox, { paddingVertical: spacing.xl }]}>
            <Text style={[type.body, { color: colors.inkMuted, textAlign: "center" }]}>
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
              <View
                key={item.id}
                style={[
                  styles.settingCard,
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
                  onPress={() => toggleSetting(item.id)}
                  accessibilityRole="button"
                  accessibilityLabel={title}
                  accessibilityState={{ expanded: isExpanded }}
                  style={[
                    styles.settingHeader,
                    { flexDirection: rowDirection, gap: spacing.md, minHeight: spacing.touchMin },
                  ]}
                >
                  <View
                    style={[
                      styles.settingIconBadge,
                      {
                        backgroundColor: colors.goldSurface,
                        borderColor: colors.goldLeaf,
                        borderWidth: borders.hairline,
                      },
                    ]}
                  >
                    <StorybookIcon
                      name={mapSettingIcon(item.icon)}
                      size={18}
                      color={colors.goldOnSurface}
                    />
                  </View>
                  <View style={[styles.settingTitleCopy, { gap: spacing.xs }]}>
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
                    <View style={[styles.badgeRow, { flexDirection: rowDirection }]}>
                      <StatusChip
                        label={`${t("defaultLabel")}: ${defaultValue}`}
                        tone="village"
                        compact
                      />
                    </View>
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

                    {/* What it does */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          type.kicker,
                          { color: colors.goldOnSurface, textAlign },
                        ]}
                      >
                        {t("whatItDoes")}
                      </Text>
                      <Text
                        style={[
                          type.body,
                          { color: colors.inkPrimary, textAlign },
                        ]}
                      >
                        {whatItDoes}
                      </Text>
                    </View>

                    {/* Options */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          type.kicker,
                          { color: colors.goldOnSurface, textAlign },
                        ]}
                      >
                        {t("optionsLabel")}
                      </Text>
                      <Text
                        style={[
                          type.bodySmall,
                          { color: colors.inkSecondary, textAlign },
                        ]}
                      >
                        {options}
                      </Text>
                    </View>

                    {/* Why it exists */}
                    <View style={styles.infoBlock}>
                      <Text
                        style={[
                          type.kicker,
                          { color: colors.goldOnSurface, textAlign },
                        ]}
                      >
                        {t("whyItExists")}
                      </Text>
                      <Text
                        style={[
                          type.bodySmall,
                          { color: colors.inkPrimary, textAlign },
                        ]}
                      >
                        {whyItExists}
                      </Text>
                    </View>

                    {/* Details and Edge Cases */}
                    {details && (
                      <View
                        style={[
                          styles.detailsCallout,
                          {
                            backgroundColor: colors.semantic.warning.bg,
                            borderColor: colors.semantic.warning.border,
                            borderWidth: borders.hairline,
                            borderRadius: radii.md,
                            padding: spacing.sm,
                            gap: spacing.xxs,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            type.kicker,
                            { color: colors.semantic.warning.text, textAlign },
                          ]}
                        >
                          {t("detailsAndEdgeCases")}
                        </Text>
                        <Text
                          style={[
                            type.bodySmall,
                            { color: colors.semantic.warning.text, textAlign },
                          ]}
                        >
                          {details}
                        </Text>
                      </View>
                    )}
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
  settingCard: {
    width: "100%",
  },
  settingHeader: {
    alignItems: "center",
  },
  settingIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  settingTitleCopy: {
    flex: 1,
    minWidth: 0,
  },
  badgeRow: {
    flexWrap: "wrap",
  },
  expandedContent: {
    width: "100%",
  },
  infoBlock: {
    gap: 3,
  },
  detailsCallout: {
    width: "100%",
  },
  noResultsBox: {
    alignItems: "center",
  },
});
