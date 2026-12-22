import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { CATEGORY_ORDER, getRolesByCategory, ALL_ROLES } from "../data/roles";
import { ORNAMENTS, StorybookIcon } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
} from "../components/storybook";
import LazyRoleCard from "../components/LazyRoleCard";

const { CornerFlourish } = ORNAMENTS;
const COLUMN_GAP = 12;

export default function RoleInformationScreen({ navigation }) {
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
  const { t } = useI18n();
  const [activeFilter, setActiveFilter] = useState("all");
  const [screenScrollEnabled, setScreenScrollEnabled] = useState(true);
  const [visibleRoleCount, setVisibleRoleCount] = useState(6);
  const { width: screenWidth } = useWindowDimensions();

  useEffect(() => {
    if (visibleRoleCount >= ALL_ROLES.length) return undefined;
    const rafId = requestAnimationFrame(() => {
      setVisibleRoleCount((prev) => (prev < 16 ? 16 : ALL_ROLES.length));
    });
    return () => cancelAnimationFrame(rafId);
  }, [visibleRoleCount]);

  const handleCardScrollBeginDrag = useCallback(() => {
    setScreenScrollEnabled(false);
  }, []);

  const handleCardScrollEndDrag = useCallback(() => {
    setScreenScrollEnabled(true);
  }, []);

  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - COLUMN_GAP) / 2);

  const visibleCategories = useMemo(
    () =>
      activeFilter === "all"
        ? CATEGORY_ORDER
        : CATEGORY_ORDER.filter((cat) => cat === activeFilter),
    [activeFilter],
  );

  const renderedCategorySections = useMemo(
    () => {
      let renderedSoFar = 0;
      return visibleCategories.map((category) => {
        const allRolesInCategory = getRolesByCategory(category);
        if (!allRolesInCategory.length) return null;
        const remainingBudget = visibleRoleCount - renderedSoFar;
        if (remainingBudget <= 0) return null;
        const rolesInCategory =
          remainingBudget >= allRolesInCategory.length
            ? allRolesInCategory
            : allRolesInCategory.slice(0, remainingBudget);
        renderedSoFar += rolesInCategory.length;
        const isWolfCat = category === "werewolf";
        const faction = isWolfCat
          ? colors.factions.werewolf
          : colors.factions.village;

        return (
          <View key={category} style={[styles.categorySection, { gap: spacing.sm }]}>
            <View
              style={[
                styles.categoryHeaderRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <View
                style={[
                  styles.categoryIconBadge,
                  {
                    backgroundColor: faction.bg,
                    borderColor: faction.border,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                <StorybookIcon
                  name={isWolfCat ? "wolf" : "shield"}
                  size={16}
                  color={faction.text}
                />
              </View>
              <Text
                style={[
                  type.kicker,
                  {
                    color: faction.text,
                    textAlign,
                  },
                ]}
              >
                {t(`category_${category}`).toUpperCase()} ({allRolesInCategory.length})
              </Text>
              <View
                style={[
                  styles.categoryLine,
                  { backgroundColor: faction.border },
                ]}
              />
            </View>

            <View
              style={[
                styles.cardGrid,
                { flexDirection: rowDirection },
              ]}
            >
              {rolesInCategory.map((role) => (
                <View
                  key={role.id}
                  style={[styles.gridItem, { width: cardColumnWidth }]}
                >
                  <LazyRoleCard
                    role={role}
                    width={cardColumnWidth}
                    flippable={true}
                    selected={true}
                    onScrollBeginDrag={handleCardScrollBeginDrag}
                    onScrollEndDrag={handleCardScrollEndDrag}
                  />
                </View>
              ))}
            </View>
          </View>
        );
      });
    },
    [
      visibleCategories,
      visibleRoleCount,
      colors.factions.werewolf,
      colors.factions.village,
      spacing.sm,
      rowDirection,
      borders.hairline,
      type.kicker,
      textAlign,
      t,
      cardColumnWidth,
      handleCardScrollBeginDrag,
      handleCardScrollEndDrag,
    ],
  );

  const filterTabs = useMemo(
    () => [
      { id: "all", label: t("filterAll"), icon: "book" },
      { id: "werewolf", label: t("category_werewolf"), icon: "wolf" },
      { id: "village", label: t("category_village"), icon: "shield" },
    ],
    [t],
  );

  return (
    <Page pageMode={STORYBOOK_MODES.DAY}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.goBack()}
        badgeText={t("rolesCountBadge", { count: ALL_ROLES.length })}
        badgeIcon="book"
        scenery="forest"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.list,
          { gap: spacing.lg, paddingBottom: spacing.xxl, paddingTop: spacing.sm },
        ]}
        scrollEnabled={screenScrollEnabled}
        nestedScrollEnabled={true}
      >
        {/* Grimoire Header Plate */}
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
            kicker={t("grimoireCodexKicker")}
            title={t("roleInformation")}
            subtitle={t("roleInformationSubtitle")}
            align="center"
            size="chapter"
          />

          <OrnamentDivider variant="vines" />

          {/* Faction Filter Tabs */}
          <View
            style={[
              styles.filterBar,
              { flexDirection: rowDirection, gap: spacing.xs },
            ]}
          >
            {filterTabs.map((tab) => {
              const isActive = activeFilter === tab.id;
              const isWolfTab = tab.id === "werewolf";
              const isVillageTab = tab.id === "village";
              const activeBg = isWolfTab
                ? colors.factions.werewolf.bg
                : isVillageTab
                ? colors.factions.village.bg
                : colors.goldSurface;
              const activeBorder = isWolfTab
                ? colors.factions.werewolf.border
                : isVillageTab
                ? colors.factions.village.border
                : colors.goldLeaf;
              const activeText = isWolfTab
                ? colors.factions.werewolf.text
                : isVillageTab
                ? colors.factions.village.text
                : colors.goldOnSurface;

              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveFilter(tab.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isActive }}
                  style={({ pressed }) => [
                    styles.filterTab,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      backgroundColor: isActive ? activeBg : colors.surfaceSunken,
                      borderColor: isActive ? activeBorder : colors.border,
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
                    size={15}
                    color={isActive ? activeText : colors.inkMuted}
                    isRTL={isRTL}
                  />
                  <Text
                    style={[
                      type.caption,
                      {
                        color: isActive ? activeText : colors.inkSecondary,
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
        </View>

        {/* Flip Hint Callout */}
        <View
          style={[
            styles.flipHintBanner,
            {
              backgroundColor: colors.surfaceSunken,
              borderColor: colors.borderStrong,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              paddingHorizontal: spacing.md,
              paddingVertical: spacing.sm,
              flexDirection: rowDirection,
              gap: spacing.sm,
            },
          ]}
        >
          <StorybookIcon name="flip" size={16} color={colors.goldOnSurface} />
          <Text
            style={[
              styles.flipHintText,
              type.caption,
              { color: colors.inkSecondary, textAlign },
            ]}
          >
            {t("flipCardHint")}
          </Text>
        </View>

        {renderedCategorySections}
      </ScrollView>
    </Page>
  );
}

const styles = StyleSheet.create({
  heroCard: {
    position: "relative",
    overflow: "hidden",
  },
  filterBar: {
    width: "100%",
  },
  filterTab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    width: "100%",
  },
  categorySection: {
    width: "100%",
  },
  categoryHeaderRow: {
    alignItems: "center",
  },
  categoryIconBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  categoryLine: {
    flex: 1,
    height: 1,
    opacity: 0.55,
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: COLUMN_GAP,
    justifyContent: "flex-start",
  },
  flipHintBanner: {
    alignItems: "center",
  },
  flipHintText: {
    flex: 1,
    lineHeight: 18,
  },
  gridItem: {
    alignItems: "center",
    marginBottom: 4,
  },
});
