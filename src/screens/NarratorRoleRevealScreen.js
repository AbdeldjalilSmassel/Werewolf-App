import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useTheme, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import ScreenContainer from "../components/ScreenContainer";
import GameButton from "../components/GameButton";
import GothicCard from "../components/GothicCard";
import GothicIcon from "../components/GothicIcon";
import RoleCard from "../components/RoleCard";

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const { width: screenWidth } = useWindowDimensions();
  const heroCardWidth = Math.min(276, Math.max(220, Math.round(screenWidth * 0.7)));

  const { assignments, narratorHandoffConfirmed } = useGame();
  const playerId = route.params?.playerId;
  const assignment = assignments?.find((item) => item.playerId === playerId);
  const role = assignment ? getRoleById(assignment.roleId) : null;
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  if (!assignment || !role || !narratorHandoffConfirmed) {
    return (
      <ScreenContainer phase="night">
        <GameButton
          label={t("back")}
          onPress={() => navigation.goBack()}
          variant="iron"
        />
      </ScreenContainer>
    );
  }

  const isWerewolf =
    role.category === "werewolf" || role.category === "werewolves";

  return (
    <ScreenContainer phase={isWerewolf ? "night" : "twilight"}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isCardFlipped}
        nestedScrollEnabled={true}
      >
        <View style={styles.headerBadge}>
          <GothicIcon
            name={isWerewolf ? "wolf" : "scroll"}
            size={28}
            medallion
            variant={isWerewolf ? "crimson" : "gold"}
          />
          <Text
            style={[styles.eyebrow, type.caption, { color: colors.primary }]}
          >
            {t("rosterTitle").toUpperCase()}
          </Text>
        </View>
        <Text
          style={[styles.playerName, type.display, { color: colors.textPrimary }]}
        >
          {assignment.playerName}
        </Text>

        <View style={styles.cardWrapper}>
          <RoleCard
            role={role}
            playerId={assignment.playerId}
            width={heroCardWidth}
            flippable={true}
            flipped={isCardFlipped}
            onFlipChange={(f) => setIsCardFlipped(f)}
            showName={true}
            showShortDescription={true}
            showFaction={true}
            selected
          />
        </View>

        <Text
          style={[
            styles.roleName,
            type.display,
            { color: isWerewolf ? "#F08C89" : "#FDE68A" },
          ]}
        >
          {localize(role.names).toUpperCase()}
        </Text>
        <GothicCard
          variant={isWerewolf ? "crimson" : "gold"}
          elevated
          style={styles.descriptionCard}
        >
          <Text
            style={[
              styles.description,
              type.body,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {localize(role.detailedDescriptions)}
          </Text>
        </GothicCard>
      </ScrollView>
      <View style={styles.footer}>
        <GameButton
          label={t("done")}
          onPress={() => navigation.goBack()}
          variant="gold"
          size="large"
          hasOrnaments
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.md,
    gap: spacing.sm,
  },
  headerBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  cardWrapper: {
    marginVertical: spacing.xs,
    alignItems: "center",
  },
  eyebrow: { letterSpacing: 2, fontWeight: "800" },
  playerName: { textAlign: "center", fontWeight: "900", letterSpacing: 1 },
  roleName: {
    fontSize: 26,
    lineHeight: 32,
    textAlign: "center",
    fontWeight: "900",
    letterSpacing: 1.2,
  },
  descriptionCard: {
    width: "100%",
    maxWidth: 520,
    marginTop: spacing.xs,
    padding: spacing.lg,
  },
  description: {
    lineHeight: 22,
  },
  footer: { paddingBottom: spacing.lg },
});
