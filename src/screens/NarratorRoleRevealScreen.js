import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { getRoleById } from "../data/roles";
import { ORNAMENTS } from "../assets";
import {
  Page,
  ScreenHeader,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "../components/storybook";
import RoleCard from "../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;

export default function NarratorRoleRevealScreen({ navigation, route }) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const { t, localize } = useI18n();
  const { width: screenWidth } = useWindowDimensions();
  const heroCardWidth = Math.min(276, Math.max(220, Math.round(screenWidth * 0.7)));

  const { assignments, narratorHandoffConfirmed } = useGame();
  const playerId = route.params?.playerId;
  const assignment = assignments?.find((item) => item.playerId === playerId);
  const role = assignment ? getRoleById(assignment.roleId) : null;
  const [isCardFlipped, setIsCardFlipped] = useState(false);

  if (!assignment || !role || !narratorHandoffConfirmed) {
    return (
      <Page pageMode={STORYBOOK_MODES.NIGHT}>
        <View style={[styles.fallbackWrap, { paddingVertical: spacing.xl }]}>
          <SealButton
            label={t("back")}
            icon="arrowBack"
            onPress={() => navigation.goBack()}
            variant="secondary"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        </View>
      </Page>
    );
  }

  const isWerewolf =
    role.category === "werewolf" || role.category === "werewolves";
  const accentTone = isWerewolf
    ? colors.factions.werewolfDanger
    : colors.factions.village;

  return (
    <Page pageMode={STORYBOOK_MODES.NIGHT} padded={false}>
      <ScreenHeader
        backLabel={t("back")}
        onBack={() => navigation.goBack()}
        badgeText={t("rosterTitle")}
        badgeIcon={isWerewolf ? "wolf" : "scroll"}
        scenery="moon"
        pageMode={STORYBOOK_MODES.NIGHT}
        style={{ paddingHorizontal: spacing.lg }}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.xs,
            paddingBottom: spacing.xl,
            gap: spacing.sm,
          },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isCardFlipped}
        nestedScrollEnabled={true}
      >
        <ChapterTitle
          title={assignment.playerName}
          size="hero"
          align="center"
          pageMode={STORYBOOK_MODES.NIGHT}
        />

        <View style={[styles.cardWrapper, { marginVertical: spacing.xs }]}>
          <RoleCard
            role={role}
            playerId={assignment.playerId}
            width={heroCardWidth}
            pageMode={STORYBOOK_MODES.NIGHT}
            flippable={true}
            flipped={isCardFlipped}
            onFlipChange={(f) => setIsCardFlipped(f)}
            showName={true}
            showShortDescription={true}
            showFaction={true}
            selected
          />
        </View>

        <StatusChip
          label={localize(role.names)}
          icon={isWerewolf ? "wolf" : "shield"}
          tone={isWerewolf ? "danger" : "village"}
          pageMode={STORYBOOK_MODES.NIGHT}
          style={styles.centerChip}
        />

        <OrnamentDivider
          variant={isWerewolf ? "paw" : "vines"}
          pageMode={STORYBOOK_MODES.NIGHT}
        />

        <View
          style={[
            styles.descriptionCard,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: accentTone.border,
              borderWidth: borders.hairline,
              borderRadius: radii.lg,
              padding: spacing.lg,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={14} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={14} position="tr" />
          </View>

          <Text
            style={[
              type.body,
              {
                color: colors.inkPrimary,
                textAlign,
              },
            ]}
          >
            {localize(role.detailedDescriptions)}
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.footer,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.sm,
            paddingBottom: spacing.lg,
            borderTopWidth: borders.hairline,
            borderTopColor: colors.divider,
            backgroundColor: colors.surface,
          },
        ]}
      >
        <SealButton
          label={t("done")}
          icon="check"
          showSeal
          onPress={() => navigation.goBack()}
          variant="primary"
          size="large"
          pageMode={STORYBOOK_MODES.NIGHT}
          style={styles.fullWidth}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({
  fallbackWrap: {
    flex: 1,
    justifyContent: "center",
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cardWrapper: {
    alignItems: "center",
  },
  centerChip: {
    alignSelf: "center",
  },
  descriptionCard: {
    width: "100%",
    maxWidth: 520,
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 6,
    left: 6,
  },
  cornerTR: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  footer: {
    width: "100%",
  },
  fullWidth: {
    width: "100%",
  },
});
