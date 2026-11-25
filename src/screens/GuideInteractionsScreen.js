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
import {
  ROLE_INTERACTIONS,
  SITUATION_INTERACTIONS,
  localizeGuide,
} from "../data/guides";

const { CornerFlourish } = ORNAMENTS;

function mapRoleIcon(icon, isWolf) {
  switch (icon) {
    case "wolf":
      return "wolf";
    case "eye":
      return "eye";
    case "potion":
      return "potion";
    case "shield":
      return "shield";
    case "heart":
      return "heart";
    case "crown":
      return "crown";
    case "feather":
      return "feather";
    case "swords":
      return "swords";
    case "moon":
      return "moon";
    case "paw":
      return "paw";
    case "scales":
      return "scales";
    default:
      return isWolf ? "wolf" : "scroll";
  }
}

export default function GuideInteractionsScreen({ navigation }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t, language } = useI18n();

  const [activeTab, setActiveTab] = useState("role"); // "role" | "situation"
  const [expandedItems, setExpandedItems] = useState({});
  const [searchQuery, setSearchQuery] = useState("");

  const toggleItem = (id) => {
    setExpandedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleExpandAll = () => {
    const all = {};
    if (activeTab === "role") {
      ROLE_INTERACTIONS.forEach((r) => {
        all[r.roleId] = true;
      });
    } else {
      SITUATION_INTERACTIONS.forEach((s) => {
        all[s.id] = true;
      });
    }
    setExpandedItems(all);
  };

  const handleCollapseAll = () => {
    setExpandedItems({});
  };

  const filteredRoles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return ROLE_INTERACTIONS;
    return ROLE_INTERACTIONS.filter((item) => {
      const name = localizeGuide(item.roleName, language).toLowerCase();
      const summary = localizeGuide(item.summary, language).toLowerCase();
      const rulesText = item.rules
        .map(
          (r) =>
            localizeGuide(r.short, language) +
            " " +
            localizeGuide(r.detail, language),
        )
        .join(" ")
        .toLowerCase();
      return name.includes(query) || summary.includes(query) || rulesText.includes(query);
    });
  }, [searchQuery, language]);

  const filteredSituations = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return SITUATION_INTERACTIONS;
    return SITUATION_INTERACTIONS.filter((item) => {
      const question = localizeGuide(item.question, language).toLowerCase();
      const answer = localizeGuide(item.answer, language).toLowerCase();
      return question.includes(query) || answer.includes(query);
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
            kicker={t("guideInteractionsKicker")}
            title={t("roleInteractions")}
            subtitle={t("interactionsSubtitle")}
            align="center"
            size="large"
          />

          <OrnamentDivider motif="vines" />
        </View>

        {/* Tab Switcher: By Role vs By Situation */}
        <View
          style={[
            styles.tabBar,
            { flexDirection: rowDirection, gap: spacing.sm },
          ]}
        >
          {[
            {
              id: "role",
              label: `${t("byRole")} (${ROLE_INTERACTIONS.length})`,
              icon: "book",
            },
            {
              id: "situation",
              label: `${t("bySituation")} (${SITUATION_INTERACTIONS.length})`,
              icon: "scales",
            },
          ].map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <Pressable
                key={tab.id}
                onPress={() => {
                  setActiveTab(tab.id);
                  setExpandedItems({});
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                style={({ pressed }) => [
                  styles.tabButton,
                  {
                    flexDirection: rowDirection,
                    minHeight: spacing.touchMin,
                    backgroundColor: isActive
                      ? colors.goldSurface
                      : colors.surface,
                    borderColor: isActive
                      ? colors.goldLeaf
                      : colors.borderStrong,
                    borderWidth: isActive ? borders.medium : borders.hairline,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.sm,
                    gap: spacing.xs,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <StorybookIcon
                  name={tab.icon}
                  size={16}
                  color={isActive ? colors.goldOnSurface : colors.inkMuted}
                />
                <Text
                  style={[
                    type.bodySmall,
                    {
                      color: isActive ? colors.goldOnSurface : colors.inkSecondary,
                      fontWeight: isActive ? "700" : "600",
                    },
                  ]}
                  numberOfLines={1}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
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

        {/* Tab 1: By Role */}
        {activeTab === "role" &&
          (filteredRoles.length === 0 ? (
            <View style={[styles.noResultsBox, { paddingVertical: spacing.xl }]}>
              <Text style={[type.body, { color: colors.inkMuted, textAlign: "center" }]}>
                {t("noResults")}
              </Text>
            </View>
          ) : (
            filteredRoles.map((role) => {
              const isExpanded = !!expandedItems[role.roleId];
              const roleName = localizeGuide(role.roleName, language);
              const summary = localizeGuide(role.summary, language);
              const isWolf = role.roleId.toLowerCase().includes("wolf");
              const faction = isWolf
                ? colors.factions.werewolf
                : colors.factions.village;

              return (
                <View
                  key={role.roleId}
                  style={[
                    styles.card,
                    {
                      backgroundColor: isExpanded
                        ? colors.surface
                        : colors.surfaceSunken,
                      borderColor: isExpanded
                        ? faction.border
                        : colors.borderStrong,
                      borderWidth: isExpanded ? borders.medium : borders.hairline,
                      borderRadius: radii.lg,
                      padding: spacing.md,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => toggleItem(role.roleId)}
                    accessibilityRole="button"
                    accessibilityLabel={roleName}
                    accessibilityState={{ expanded: isExpanded }}
                    style={[
                      styles.cardHeader,
                      {
                        flexDirection: rowDirection,
                        gap: spacing.md,
                        minHeight: spacing.touchMin,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.cardIconBadge,
                        {
                          backgroundColor: faction.bg,
                          borderColor: faction.border,
                          borderWidth: borders.hairline,
                        },
                      ]}
                    >
                      <StorybookIcon
                        name={mapRoleIcon(role.icon, isWolf)}
                        size={18}
                        color={faction.text}
                      />
                    </View>
                    <View style={[styles.cardTitleCopy, { gap: 2 }]}>
                      <Text
                        style={[
                          type.card,
                          { color: colors.inkPrimary, textAlign },
                        ]}
                      >
                        {roleName}
                      </Text>
                      {summary ? (
                        <Text
                          style={[
                            type.caption,
                            { color: colors.inkSecondary, textAlign },
                          ]}
                          numberOfLines={isExpanded ? undefined : 2}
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
                    <View
                      style={[
                        styles.expandedContent,
                        { marginTop: spacing.md, gap: spacing.md },
                      ]}
                    >
                      <OrnamentDivider motif="hairline" />
                      {role.rules.map((rule, idx) => {
                        const short = localizeGuide(rule.short, language);
                        const detail = localizeGuide(rule.detail, language);

                        return (
                          <View key={idx} style={[styles.ruleItem, { gap: 4 }]}>
                            <View
                              style={[
                                styles.ruleShortRow,
                                { flexDirection: rowDirection, gap: spacing.xs },
                              ]}
                            >
                              <View
                                style={[
                                  styles.bulletDot,
                                  { backgroundColor: faction.border },
                                ]}
                              />
                              <Text
                                style={[
                                  type.bodyStrong,
                                  {
                                    color: colors.inkPrimary,
                                    textAlign,
                                    flex: 1,
                                  },
                                ]}
                              >
                                {short}
                              </Text>
                            </View>
                            {detail ? (
                              <Text
                                style={[
                                  type.bodySmall,
                                  {
                                    color: colors.inkSecondary,
                                    textAlign,
                                    paddingLeft: isRTL ? 0 : 14,
                                    paddingRight: isRTL ? 14 : 0,
                                  },
                                ]}
                              >
                                {detail}
                              </Text>
                            ) : null}
                          </View>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })
          ))}

        {/* Tab 2: By Situation */}
        {activeTab === "situation" &&
          (filteredSituations.length === 0 ? (
            <View style={[styles.noResultsBox, { paddingVertical: spacing.xl }]}>
              <Text style={[type.body, { color: colors.inkMuted, textAlign: "center" }]}>
                {t("noResults")}
              </Text>
            </View>
          ) : (
            filteredSituations.map((item) => {
              const isExpanded = !!expandedItems[item.id];
              const question = localizeGuide(item.question, language);
              const answer = localizeGuide(item.answer, language);

              return (
                <View
                  key={item.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: isExpanded
                        ? colors.surface
                        : colors.surfaceSunken,
                      borderColor: isExpanded
                        ? colors.goldLeaf
                        : colors.borderStrong,
                      borderWidth: isExpanded ? borders.medium : borders.hairline,
                      borderRadius: radii.lg,
                      padding: spacing.md,
                    },
                  ]}
                >
                  <Pressable
                    onPress={() => toggleItem(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={question}
                    accessibilityState={{ expanded: isExpanded }}
                    style={[
                      styles.cardHeader,
                      {
                        flexDirection: rowDirection,
                        gap: spacing.md,
                        minHeight: spacing.touchMin,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.cardIconBadge,
                        {
                          backgroundColor: colors.goldSurface,
                          borderColor: colors.goldLeaf,
                          borderWidth: borders.hairline,
                        },
                      ]}
                    >
                      <StorybookIcon
                        name="scales"
                        size={18}
                        color={colors.goldOnSurface}
                      />
                    </View>
                    <View style={[styles.cardTitleCopy, { gap: 2 }]}>
                      <Text
                        style={[
                          type.card,
                          { color: colors.inkPrimary, textAlign },
                        ]}
                      >
                        {question}
                      </Text>
                      {!isExpanded && answer ? (
                        <Text
                          style={[
                            type.caption,
                            { color: colors.inkSecondary, textAlign },
                          ]}
                          numberOfLines={1}
                        >
                          {answer}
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
                    <View
                      style={[
                        styles.expandedContent,
                        { marginTop: spacing.md, gap: spacing.sm },
                      ]}
                    >
                      <OrnamentDivider motif="hairline" />
                      <View
                        style={[
                          styles.situationRulingBlock,
                          {
                            backgroundColor: colors.goldSurface,
                            borderColor: colors.goldLeaf,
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
                            { color: colors.goldOnSurface, textAlign },
                          ]}
                        >
                          {t("rulingLabel")}
                        </Text>
                        <Text
                          style={[
                            type.body,
                            { color: colors.inkPrimary, textAlign },
                          ]}
                        >
                          {answer}
                        </Text>
                      </View>
                    </View>
                  )}
                </View>
              );
            })
          ))}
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
  tabBar: {
    width: "100%",
  },
  tabButton: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  searchBar: {
    alignItems: "center",
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
  },
  card: {
    width: "100%",
  },
  cardHeader: {
    alignItems: "center",
  },
  cardIconBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitleCopy: {
    flex: 1,
    minWidth: 0,
  },
  expandedContent: {
    width: "100%",
  },
  ruleItem: {
    width: "100%",
  },
  ruleShortRow: {
    alignItems: "flex-start",
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  situationRulingBlock: {
    width: "100%",
  },
  noResultsBox: {
    alignItems: "center",
  },
});
