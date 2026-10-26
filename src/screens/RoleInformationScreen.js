import React, { useState } from "react";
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
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { CATEGORY_ORDER, getRolesByCategory } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import RoleCard from "../components/RoleCard";
import RoleInfoModal from "../components/RoleInfoModal";

const COLUMN_GAP = 12;

export default function RoleInformationScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [inspectedRole, setInspectedRole] = useState(null);
  const { width: screenWidth } = useWindowDimensions();

  const availableWidth = Math.max(280, screenWidth - spacing.lg * 2);
  const cardColumnWidth = Math.floor((availableWidth - COLUMN_GAP) / 2);

  return (
    <ScreenContainer phase="twilight">
      <View style={styles.header}>
        <GameButton
          label={`← ${t("back")}`}
          onPress={() => navigation.goBack()}
          variant="iron"
          size="compact"
          style={styles.back}
        />
        <View style={styles.heading}>
          <Text
            style={[
              styles.kicker,
              type.caption,
              {
                color: colors.textSecondary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            ◈ ANCIENT CODEX OF MILLERS HOLLOW ◈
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
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.list}
      >
        {CATEGORY_ORDER.map((category) => {
          const rolesInCategory = getRolesByCategory(category);
          if (!rolesInCategory.length) return null;
          const isWolfCat = category === "werewolf";

          return (
            <View key={category} style={styles.categorySection}>
              <Text
                style={[
                  styles.categoryTitle,
                  type.caption,
                  {
                    color: isWolfCat ? colors.danger : colors.primary,
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                ◈ {t(`category_${category}`).toUpperCase()} ◈
              </Text>

              <View
                style={[
                  styles.cardGrid,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                {rolesInCategory.map((role) => {
                  const isWerewolf =
                    role.category === "werewolf" ||
                    role.category === "werewolves";

                  return (
                    <Pressable
                      key={role.id}
                      onPress={() => setInspectedRole(role)}
                      style={({ pressed }) => [
                        styles.gridItem,
                        { width: cardColumnWidth },
                        pressed && styles.pressed,
                      ]}
                    >
                      <RoleCard
                        role={role}
                        width={cardColumnWidth}
                        selected={true}
                        onPress={() => setInspectedRole(role)}
                      />
                      <View
                        style={[
                          styles.codexCaptionBox,
                          {
                            backgroundColor: colors.surface,
                            borderColor: isWerewolf
                              ? "rgba(230, 57, 70, 0.4)"
                              : colors.border,
                          },
                          gothicElevation.subtle,
                        ]}
                      >
                        <Text
                          style={[
                            styles.shortDesc,
                            type.caption,
                            {
                              color: colors.textSecondary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                          numberOfLines={3}
                        >
                          {localize(role.descriptions)}
                        </Text>
                        <Text
                          style={[
                            styles.inspectHint,
                            type.caption,
                            {
                              color: isWerewolf ? colors.danger : colors.primary,
                              textAlign: isRTL ? "right" : "left",
                            },
                          ]}
                        >
                          ◈ {t("detailedInformation")} →
                        </Text>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>

      <RoleInfoModal
        role={inspectedRole}
        visible={!!inspectedRole}
        onClose={() => setInspectedRole(null)}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: spacing.xs, paddingBottom: spacing.sm },
  back: { alignSelf: "flex-start", minWidth: 90 },
  heading: { marginTop: spacing.md },
  kicker: { letterSpacing: 2, fontWeight: "700", marginBottom: 2 },
  title: { fontWeight: "900", letterSpacing: 1.5 },
  subtitle: { marginTop: spacing.xs, lineHeight: 20 },
  list: { gap: spacing.lg, paddingBottom: spacing.xxl },
  categorySection: {
    gap: spacing.sm,
  },
  categoryTitle: {
    letterSpacing: 1.4,
    fontWeight: "900",
    marginBottom: 4,
  },
  cardGrid: {
    flexWrap: "wrap",
    gap: COLUMN_GAP,
    justifyContent: "flex-start",
  },
  gridItem: {
    alignItems: "center",
    marginBottom: spacing.xs,
  },
  pressed: {
    opacity: 0.92,
  },
  codexCaptionBox: {
    width: "100%",
    marginTop: 6,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    padding: 8,
    gap: 4,
    minHeight: 74,
    justifyContent: "space-between",
  },
  shortDesc: {
    lineHeight: 16,
    fontSize: 11.5,
  },
  inspectHint: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
});
