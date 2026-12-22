import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
} from "../../components/storybook";

const { CornerFlourish } = ORNAMENTS;

export default function MayorElectionView({
  gameState,
  onSetCandidates = null,
  onSubmitVote,
  onResolveElection,
  onProceedToDiscussion,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme(STORYBOOK_MODES.DAY);
  const { t } = useI18n();

  const { players, mayorElection, mayorPlayerId } = gameState;
  const livingPlayers = players.filter((p) => p.alive);
  const candidates =
    mayorElection?.candidates || livingPlayers.map((p) => p.id);
  const eligibleCandidates = livingPlayers.filter((p) =>
    candidates.includes(p.id),
  );

  const [selectedMayorId, setSelectedMayorId] = useState(
    mayorPlayerId || null,
  );
  const [nominatedIds, setNominatedIds] = useState([]);

  const needsNominations = Boolean(
    onSetCandidates &&
      mayorElection &&
      mayorElection.nominationsConfirmed === false &&
      !mayorElection.resolved &&
      !mayorPlayerId,
  );

  // Step 0: Candidate nomination (only self-nominated players can receive votes)
  if (needsNominations) {
    const toggleCandidate = (pid) => {
      setNominatedIds((prev) =>
        prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid],
      );
    };
    return (
      <ScrollView
        style={styles.container}
        contentContainerStyle={{
          paddingHorizontal: spacing.lg,
          paddingTop: spacing.sm,
          paddingBottom: spacing.xxl,
          gap: spacing.md,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.headerCard,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.xs + 2,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>
          <ChapterTitle
            kicker={t("villageCouncilKicker")}
            title={t("mayorNominationsTitle") || "Mayor Nominations"}
            subtitle={
              t("mayorNominationsSubtitle") ||
              "Select every player running for Mayor. Only nominees can receive votes."
            }
            size="chapter"
            align="center"
          />
        </View>

        <View style={{ gap: spacing.sm }}>
          {livingPlayers.map((player) => {
            const isSelected = nominatedIds.includes(player.id);
            return (
              <Pressable
                key={player.id}
                onPress={() => toggleCandidate(player.id)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.candidateRow,
                  {
                    flexDirection: rowDirection,
                    minHeight: spacing.touchMin + 6,
                    backgroundColor: isSelected
                      ? colors.goldSurface
                      : pressed
                      ? colors.surfacePressed
                      : colors.surface,
                    borderColor: isSelected
                      ? colors.goldLeaf
                      : colors.borderStrong,
                    borderWidth: isSelected ? borders.medium : borders.hairline,
                    borderRadius: radii.md,
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 2,
                    gap: spacing.sm,
                  },
                ]}
              >
                <Text
                  style={[
                    isSelected ? type.cardTitle : type.bodyStrong,
                    styles.candidateName,
                    {
                      color: isSelected
                        ? colors.goldOnSurface
                        : colors.inkPrimary,
                      textAlign,
                    },
                  ]}
                >
                  {player.name}
                </Text>
                <View
                  style={[
                    styles.checkCircle,
                    {
                      backgroundColor: isSelected
                        ? colors.waxPrimary
                        : colors.surfaceElevated,
                      borderColor: isSelected
                        ? colors.waxBorder
                        : colors.border,
                      borderWidth: borders.hairline,
                    },
                  ]}
                >
                  {isSelected && (
                    <StorybookIcon
                      name="crown"
                      size={13}
                      color={colors.onWax}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>

        <SealButton
          label={t("confirmCandidatesButton") || "Confirm Candidates"}
          icon="crown"
          showSeal
          disabled={nominatedIds.length === 0}
          onPress={() => onSetCandidates(nominatedIds)}
          variant="primary"
          size="large"
          style={styles.actionBtn}
        />
      </ScrollView>
    );
  }

  // If already resolved or elected
  if (mayorElection?.resolved || mayorPlayerId) {
    const electedPlayer = players.find(
      (p) => p.id === (mayorElection?.electedMayorId || mayorPlayerId),
    );
    return (
      <ScrollView
        contentContainerStyle={[
          styles.centeredContainer,
          { paddingHorizontal: spacing.lg, paddingVertical: spacing.lg },
        ]}
        showsVerticalScrollIndicator={false}
        style={styles.container}
      >
        <View
          style={[
            styles.card,
            elevation.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.medium,
              borderRadius: radii.lg,
              padding: spacing.lg,
              gap: spacing.md,
            },
          ]}
        >
          <View pointerEvents="none" style={styles.cornerTL}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
          </View>
          <View pointerEvents="none" style={styles.cornerTR}>
            <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
          </View>

          <View
            style={[
              styles.mayorCrest,
              {
                backgroundColor: colors.goldSurface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <StorybookIcon
              name="crown"
              size={26}
              color={colors.goldOnSurface}
            />
          </View>

          <ChapterTitle
            kicker={t("mayorLeadershipKicker")}
            title={t("mayorElectedTitle")}
            size="chapter"
            align="center"
          />

          <OrnamentDivider variant="vines" />

          <Text
            style={[
              type.section,
              styles.centeredText,
              { color: colors.inkPrimary },
            ]}
          >
            {t("mayorElectedNotice", { name: electedPlayer?.name || "" })}
          </Text>

          <SealButton
            label={t("continue")}
            icon="sun"
            showSeal
            onPress={onProceedToDiscussion}
            variant="primary"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  const handleElectDirectly = (candidateId) => {
    setSelectedMayorId(candidateId);
  };

  const handleConfirmElection = () => {
    if (!selectedMayorId) return;
    for (const p of livingPlayers) {
      onSubmitVote(p.id, selectedMayorId);
    }
    onResolveElection();
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={[
          styles.headerCard,
          elevation.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            padding: spacing.lg,
            gap: spacing.xs + 2,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
        </View>

        <View
          style={[
            styles.mayorCrest,
            {
              backgroundColor: colors.goldSurface,
              borderColor: colors.goldLeaf,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon
            name="crown"
            size={26}
            color={colors.goldOnSurface}
          />
        </View>

        <ChapterTitle
          kicker={t("villageCouncilKicker")}
          title={t("mayorElectionTitle")}
          subtitle={t("mayorElectionDesc")}
          size="chapter"
          align="center"
        />
      </View>

      <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
        {t("chooseMayorPrompt")}
      </Text>

      <View style={{ gap: spacing.sm }}>
        {eligibleCandidates.map((player) => {
          const isSelected = selectedMayorId === player.id;
          return (
            <Pressable
              key={player.id}
              onPress={() => handleElectDirectly(player.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.candidateRow,
                {
                  flexDirection: rowDirection,
                  minHeight: spacing.touchMin + 6,
                  backgroundColor: isSelected
                    ? colors.goldSurface
                    : pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.goldLeaf
                    : colors.borderStrong,
                  borderWidth: isSelected ? borders.medium : borders.hairline,
                  borderRadius: radii.md,
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm + 2,
                  gap: spacing.sm,
                },
              ]}
            >
              <Text
                style={[
                  isSelected ? type.cardTitle : type.bodyStrong,
                  styles.candidateName,
                  {
                    color: isSelected
                      ? colors.goldOnSurface
                      : colors.inkPrimary,
                    textAlign,
                  },
                ]}
              >
                {player.name}
              </Text>
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: isSelected
                      ? colors.waxPrimary
                      : colors.surfaceElevated,
                    borderColor: isSelected ? colors.waxBorder : colors.border,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                {isSelected && (
                  <StorybookIcon
                    name="crown"
                    size={13}
                    color={colors.onWax}
                  />
                )}
              </View>
            </Pressable>
          );
        })}
      </View>

      <SealButton
        label={t("confirmMayorVote")}
        icon="crown"
        showSeal
        onPress={handleConfirmElection}
        disabled={!selectedMayorId}
        variant="primary"
        size="large"
        style={styles.actionBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  centeredContainer: {
    flexGrow: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  card: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  headerCard: {
    width: "100%",
    alignItems: "center",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  mayorCrest: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  centeredText: {
    textAlign: "center",
  },
  actionBtn: {
    width: "100%",
  },
  candidateRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  candidateName: {
    flex: 1,
    minWidth: 0,
  },
  checkCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
