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
import {
  ROLE_INTERACTIONS,
  SITUATION_INTERACTIONS,
  localizeGuide,
} from "../data/guides";

export default function GuideInteractionsScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, language, isRTL } = useI18n();
  const type = getTypography(isRTL);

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
            localizeGuide(r.detail, language)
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
            <GothicIcon name="swords" size={38} medallion variant="crimson" />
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
                ROLE CODEX & SCENARIOS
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
                {t("roleInteractions")}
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
            {t("interactionsSubtitle")}
          </Text>
        </GothicCard>

        {/* Tab Switcher: By Role vs By Situation */}
        <View
          style={[
            styles.tabBar,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          <Pressable
            onPress={() => {
              setActiveTab("role");
              setExpandedItems({});
            }}
            style={[
              styles.tabButton,
              activeTab === "role"
                ? [styles.tabButtonActive, { borderColor: colors.primary, backgroundColor: "#292011" }]
                : { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
            ]}
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "role" ? "#FDE68A" : colors.textSecondary },
              ]}
            >
              {t("byRole")} ({ROLE_INTERACTIONS.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setActiveTab("situation");
              setExpandedItems({});
            }}
            style={[
              styles.tabButton,
              activeTab === "situation"
                ? [styles.tabButtonActive, { borderColor: colors.primary, backgroundColor: "#292011" }]
                : { borderColor: colors.border, backgroundColor: colors.surfaceElevated },
            ]}
          >
            <Text
              style={[
                styles.tabButtonText,
                { color: activeTab === "situation" ? "#FDE68A" : colors.textSecondary },
              ]}
            >
              {t("bySituation")} ({SITUATION_INTERACTIONS.length})
            </Text>
          </Pressable>
        </View>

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

        {/* Tab 1: By Role */}
        {activeTab === "role" && (
          filteredRoles.length === 0 ? (
            <View style={styles.noResultsBox}>
              <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
                {t("noResults")}
              </Text>
            </View>
          ) : (
            filteredRoles.map((role) => {
              const isExpanded = !!expandedItems[role.roleId];
              const roleName = localizeGuide(role.roleName, language);
              const summary = localizeGuide(role.summary, language);

              return (
                <GothicCard
                  key={role.roleId}
                  variant={isExpanded ? "dark" : "iron"}
                  style={styles.card}
                >
                  <Pressable
                    onPress={() => toggleItem(role.roleId)}
                    accessibilityRole="button"
                    accessibilityLabel={roleName}
                    style={[
                      styles.cardHeader,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <GothicIcon
                      name={role.icon || "scroll"}
                      size={28}
                      medallion
                      variant={role.roleId.toLowerCase().includes("wolf") ? "crimson" : "brass"}
                    />
                    <View style={styles.cardTitleCopy}>
                      <Text
                        style={[
                          styles.cardTitleText,
                          type.headlineSmall,
                          {
                            color: colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {roleName}
                      </Text>
                      {summary ? (
                        <Text
                          style={[
                            styles.cardSummaryText,
                            type.caption,
                            {
                              color: colors.textSecondary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                          numberOfLines={isExpanded ? undefined : 2}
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
                      {role.rules.map((rule, idx) => {
                        const short = localizeGuide(rule.short, language);
                        const detail = localizeGuide(rule.detail, language);

                        return (
                          <View key={idx} style={styles.ruleItem}>
                            <View
                              style={[
                                styles.ruleShortRow,
                                { flexDirection: isRTL ? "row-reverse" : "row" },
                              ]}
                            >
                              <Text style={[styles.bulletPoint, { color: colors.primary }]}>
                                ◆
                              </Text>
                              <Text
                                style={[
                                  styles.ruleShortText,
                                  type.headlineSmall,
                                  {
                                    color: "#FDE68A",
                                    textAlign: isRTL ? "right" : "left",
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
                                  styles.ruleDetailText,
                                  type.bodySmall,
                                  {
                                    color: colors.textSecondary,
                                    textAlign: isRTL ? "right" : "left",
                                    paddingLeft: isRTL ? 0 : 16,
                                    paddingRight: isRTL ? 16 : 0,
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
                </GothicCard>
              );
            })
          )
        )}

        {/* Tab 2: By Situation */}
        {activeTab === "situation" && (
          filteredSituations.length === 0 ? (
            <View style={styles.noResultsBox}>
              <Text style={[styles.noResultsText, { color: colors.textSecondary }]}>
                {t("noResults")}
              </Text>
            </View>
          ) : (
            filteredSituations.map((item) => {
              const isExpanded = !!expandedItems[item.id];
              const question = localizeGuide(item.question, language);
              const answer = localizeGuide(item.answer, language);

              return (
                <GothicCard
                  key={item.id}
                  variant={isExpanded ? "dark" : "iron"}
                  style={styles.card}
                >
                  <Pressable
                    onPress={() => toggleItem(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel={question}
                    style={[
                      styles.cardHeader,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <GothicIcon
                      name="scales"
                      size={28}
                      medallion
                      variant="gold"
                    />
                    <View style={styles.cardTitleCopy}>
                      <Text
                        style={[
                          styles.cardTitleText,
                          type.headlineSmall,
                          {
                            color: colors.textPrimary,
                            textAlign: isRTL ? "right" : "left",
                          },
                        ]}
                      >
                        {question}
                      </Text>
                      {!isExpanded && answer ? (
                        <Text
                          style={[
                            styles.cardSummaryText,
                            type.caption,
                            {
                              color: colors.textSecondary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                          numberOfLines={1}
                        >
                          {answer}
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
                      <View style={styles.situationRulingBlock}>
                        <Text
                          style={[
                            styles.situationRulingLabel,
                            type.caption,
                            {
                              color: colors.primary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {t("rulingLabel").toUpperCase()}
                        </Text>
                        <Text
                          style={[
                            styles.situationRulingText,
                            type.body,
                            {
                              color: colors.textPrimary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          {answer}
                        </Text>
                      </View>
                    </View>
                  )}
                </GothicCard>
              );
            })
          )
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
  tabBar: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: gothicBorders.radii.card,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  tabButtonActive: {
    ...gothicElevation.low,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: "800",
    letterSpacing: 0.5,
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
  card: {
    padding: spacing.md,
  },
  cardHeader: {
    alignItems: "center",
    gap: spacing.md,
  },
  cardTitleCopy: {
    flex: 1,
    gap: 2,
  },
  cardTitleText: {
    fontSize: 16,
    fontWeight: "800",
  },
  cardSummaryText: {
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
    gap: spacing.md,
  },
  dividerLine: {
    height: 1,
    marginBottom: spacing.xs,
    opacity: 0.6,
  },
  ruleItem: {
    gap: 4,
  },
  ruleShortRow: {
    alignItems: "flex-start",
    gap: 8,
  },
  bulletPoint: {
    fontSize: 10,
    marginTop: 4,
  },
  ruleShortText: {
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 18,
  },
  ruleDetailText: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  situationRulingBlock: {
    gap: 4,
  },
  situationRulingLabel: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.2,
  },
  situationRulingText: {
    fontSize: 14,
    lineHeight: 21,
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
