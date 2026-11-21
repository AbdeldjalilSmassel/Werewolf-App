import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  useWindowDimensions,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
} from "../theme";
import { useI18n } from "../i18n";
import { CATEGORY_ORDER, getRolesByCategory, ALL_ROLES } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import RoleCard from "../components/RoleCard";

const COLUMN_GAP = 12;

export default function RoleInformationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [activeFilter, setActiveFilter] = useState("all");
  const [screenScrollEnabled, setScreenScrollEnabled] = useState(true);
  const { width: screenWidth } = useWindowDimensions();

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
    () =>
      visibleCategories.map((category) => {
        const rolesInCategory = getRolesByCategory(category);
        if (!rolesInCategory.length) return null;
        const isWolfCat = category === "werewolf";

        return (
          <View key={category} style={styles.categorySection}>
            <View
              style={[
                styles.categoryHeaderRow,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <GothicIcon
                name={isWolfCat ? "wolf" : "shield"}
                size={24}
                medallion
                variant={isWolfCat ? "crimson" : "gold"}
              />
              <Text
                style={[
                  styles.categoryTitle,
                  type.caption,
                  {
                    color: isWolfCat ? "#F08C89" : colors.primary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t(`category_${category}`).toUpperCase()} (
                {rolesInCategory.length})
              </Text>
              <View
                style={[
                  styles.categoryLine,
                  {
                    backgroundColor: isWolfCat
                      ? "rgba(224, 79, 75, 0.35)"
                      : "rgba(212, 175, 55, 0.35)",
                  },
                ]}
              />
            </View>

            <View
              style={[
                styles.cardGrid,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              {rolesInCategory.map((role) => (
                <View
                  key={role.id}
                  style={[styles.gridItem, { width: cardColumnWidth }]}
                >
                  <RoleCard
                    role={role}
                    width={cardColumnWidth}
                    flippable={true}
                    selected={true}
                    onScrollBeginDrag={() => setScreenScrollEnabled(false)}
                    onScrollEndDrag={() => setScreenScrollEnabled(true)}
                  />
                </View>
              ))}
            </View>
          </View>
        );
      }),
    [visibleCategories, isRTL, type, colors.primary, t, cardColumnWidth],
  );

  return (
    <ScreenContainer phase="twilight">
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
          style={styles.back}
        />
        <View style={styles.codexCountPill}>
          <GothicIcon name="scroll" size={16} color="#D4AF37" />
          <Text style={[styles.codexCountText, type.caption]}>
            {ALL_ROLES.length} ROLES
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
        scrollEnabled={screenScrollEnabled}
        nestedScrollEnabled={true}
      >
        {/* Grimoire Header Card */}
        <GothicCard variant="gold" style={styles.heroCard}>
          <View
            style={[
              styles.heroHeaderRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <GothicIcon name="scroll" size={42} medallion variant="gold" />
            <View style={styles.heroCopy}>
              <Text
                style={[
                  styles.kicker,
                  type.caption,
                  {
                    color: colors.primary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                ANCIENT CODEX OF MILLERS HOLLOW
              </Text>
              <Text
                style={[
                  styles.title,
                  type.screen,
                  {
                    color: colors.textPrimary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("roleInformation").toUpperCase()}
              </Text>
            </View>
          </View>
          <Text
            style={[
              styles.subtitle,
              type.helper,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {t("roleInformationSubtitle")}
          </Text>

          {/* Faction Filter Tabs */}
          <View
            style={[
              styles.filterBar,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            {[
              { id: "all", label: "ALL", icon: "scroll" },
              {
                id: "werewolf",
                label: t("category_werewolf"),
                icon: "wolf",
              },
              {
                id: "village",
                label: t("category_village"),
                icon: "shield",
              },
            ].map((tab) => {
              const isActive = activeFilter === tab.id;
              const isWolfTab = tab.id === "werewolf";
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setActiveFilter(tab.id)}
                  style={[
                    styles.filterTab,
                    {
                      backgroundColor: isActive
                        ? isWolfTab
                          ? "#281317"
                          : "#241D11"
                        : colors.surface,
                      borderColor: isActive
                        ? isWolfTab
                          ? "#E04F4B"
                          : "#D4AF37"
                        : colors.border,
                    },
                  ]}
                >
                  <GothicIcon
                    name={tab.icon}
                    size={15}
                    color={
                      isActive
                        ? isWolfTab
                          ? "#F08C89"
                          : "#FDE68A"
                        : colors.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.filterTabText,
                      type.caption,
                      {
                        color: isActive
                          ? isWolfTab
                            ? "#F08C89"
                            : "#FDE68A"
                          : colors.textSecondary,
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {tab.label.toUpperCase()}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </GothicCard>

        <View
          style={[
            styles.flipHintBanner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
        >
          <GothicIcon name="reset" size={15} color={colors.primary} />
          <Text
            style={[
              styles.flipHintText,
              type.caption,
              { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
            ]}
          >
            {t("flipCardHint")}
          </Text>
        </View>

        {renderedCategorySections}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    alignItems: "center",
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
  },
  back: { minWidth: 92 },
  codexCountPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#141A2C",
    borderWidth: 1,
    borderColor: "#967341",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  codexCountText: {
    color: "#FDE68A",
    fontWeight: "900",
    letterSpacing: 1,
  },
  heroCard: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  heroHeaderRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  heroCopy: {
    flex: 1,
  },
  kicker: { letterSpacing: 1.8, fontWeight: "800", marginBottom: 2 },
  title: { fontWeight: "900", letterSpacing: 1.2 },
  subtitle: { lineHeight: 20 },
  filterBar: {
    gap: 8,
    marginTop: 4,
  },
  filterTab: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
  },
  filterTabText: {
    fontWeight: "900",
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  list: { gap: spacing.lg, paddingBottom: spacing.xxl },
  categorySection: {
    gap: spacing.sm,
  },
  categoryHeaderRow: {
    alignItems: "center",
    gap: 10,
    marginBottom: 4,
  },
  categoryTitle: {
    letterSpacing: 1.4,
    fontWeight: "900",
  },
  categoryLine: {
    flex: 1,
    height: 1.5,
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: COLUMN_GAP,
    justifyContent: "flex-start",
  },
  flipHintBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  flipHintText: {
    flex: 1,
    lineHeight: 18,
    fontWeight: "700",
  },
  gridItem: {
    alignItems: "center",
    marginBottom: spacing.xs,
  },
});
