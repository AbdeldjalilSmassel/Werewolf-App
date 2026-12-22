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
import { HANDOFF_STAGES } from "../../game/engine/constants";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
  Banner,
} from "../../components/storybook";
import RoleCard from "../../components/RoleCard";

const { CornerFlourish } = ORNAMENTS;

export default function PassPlayDeathTriggerView({
  gameState,
  onSetStage,
  onSubmitDeathTrigger,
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

  const { passPlay, players, activeDeathTrigger } = gameState;
  const isMayorSuccession = activeDeathTrigger?.type === "mayor_succession";
  const actorId = isMayorSuccession
    ? activeDeathTrigger?.mayorId
    : activeDeathTrigger?.hunterId;
  const hunter = players.find((p) => p.id === actorId);
  const stage = passPlay?.handoffStage || HANDOFF_STAGES.HANDOFF;

  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  if (!hunter) return null;

  const livingPlayers = players.filter((p) => p.alive);

  // ---------------------------------------------------------------------------
  // Stage: Handoff
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.HANDOFF) {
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
              borderColor: colors.semantic.error.border,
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

          <RoleCard
            role={isMayorSuccession ? "mayor" : "hunter"}
            size="medium"
            selected
            showName={true}
            showFaction={false}
          />

          <ChapterTitle
            kicker={
              isMayorSuccession
                ? t("mayorSuccessionKicker")
                : t("hunterLastRitesKicker")
            }
            title={
              isMayorSuccession ? t("mayorSuccessionTitle") : t("hunterShoots")
            }
            subtitle={t("givePhoneTo", { name: hunter.name })}
            size="chapter"
            align="center"
          />

          <OrnamentDivider variant="paw" />

          <Text
            style={[
              type.body,
              styles.centeredText,
              { color: colors.inkSecondary },
            ]}
          >
            {t("ensurePrivate")}
          </Text>

          <SealButton
            label={t("imReady")}
            icon="check"
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.CONFIRM)}
            variant="danger"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Privacy Gate
  // ---------------------------------------------------------------------------
  if (stage === HANDOFF_STAGES.CONFIRM) {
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
              borderColor: colors.semantic.error.border,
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

          <RoleCard
            role="hunter"
            size="medium"
            selected
            showName={true}
            showFaction={false}
          />

          <ChapterTitle
            kicker={t("privateBallotKicker")}
            title={hunter.name}
            subtitle={t("ensurePrivate")}
            size="chapter"
            align="center"
          />

          <OrnamentDivider variant="paw" />

          <SealButton
            label={
              isMayorSuccession
                ? t("mayorSuccessionConfirm")
                : t("hunterShoots")
            }
            icon={isMayorSuccession ? "crown" : "swords"}
            showSeal
            onPress={() => onSetStage(HANDOFF_STAGES.ACTIVE)}
            variant="danger"
            size="large"
            style={styles.actionBtn}
          />
        </View>
      </ScrollView>
    );
  }

  // ---------------------------------------------------------------------------
  // Stage: Active Shot Selection
  // ---------------------------------------------------------------------------
  const handleFireShot = () => {
    if (!selectedTargetId) {
      setErrorMsg(t("hunterDyingShotPrompt"));
      return;
    }
    onSubmitDeathTrigger({ targetId: selectedTargetId });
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
            borderColor: colors.semantic.error.border,
            borderWidth: borders.medium,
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

        <View
          style={[
            styles.activeHeaderRow,
            { flexDirection: rowDirection, gap: spacing.md },
          ]}
        >
          <RoleCard
            role="hunter"
            size="compact"
            selected
            showName={false}
          />
          <View style={styles.activeHeaderCopy}>
            <ChapterTitle
              kicker={t("hunterLastRitesKicker")}
              title={hunter.name}
              subtitle={t("hunterDyingShotPrompt")}
              size="section"
            />
          </View>
        </View>
      </View>

      <View style={{ gap: spacing.sm }}>
        {livingPlayers.map((player) => {
          const isSelected = selectedTargetId === player.id;
          return (
            <Pressable
              key={player.id}
              onPress={() => {
                setErrorMsg(null);
                setSelectedTargetId(player.id);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              style={({ pressed }) => [
                styles.targetRow,
                {
                  flexDirection: rowDirection,
                  minHeight: spacing.touchMin + 8,
                  backgroundColor: isSelected
                    ? colors.semantic.error.bg
                    : pressed
                    ? colors.surfacePressed
                    : colors.surface,
                  borderColor: isSelected
                    ? colors.semantic.error.border
                    : colors.borderStrong,
                  borderWidth: isSelected ? borders.medium : borders.hairline,
                  borderRadius: radii.md,
                  paddingVertical: spacing.sm + 2,
                  paddingHorizontal: spacing.md,
                  gap: spacing.sm,
                },
              ]}
            >
              <StorybookIcon
                name="users"
                size={16}
                color={
                  isSelected
                    ? colors.semantic.error.icon
                    : colors.inkMuted
                }
              />
              <Text
                style={[
                  isSelected ? type.cardTitle : type.bodyStrong,
                  styles.targetName,
                  {
                    color: isSelected
                      ? colors.semantic.error.text
                      : colors.inkPrimary,
                    textAlign,
                  },
                ]}
              >
                {player.name}
              </Text>
              {isSelected && (
                <StatusChip
                  label={t("targetAcquired")}
                  tone="danger"
                  icon="swords"
                />
              )}
            </Pressable>
          );
        })}
      </View>

      {Boolean(errorMsg) && (
        <Banner variant="error" message={errorMsg} tornEdge={false} />
      )}

      <SealButton
        label={
          isMayorSuccession ? t("mayorSuccessionConfirm") : t("hunterShoots")
        }
        icon={isMayorSuccession ? "crown" : "swords"}
        showSeal
        onPress={handleFireShot}
        variant="danger"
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
  centeredText: {
    textAlign: "center",
  },
  actionBtn: {
    width: "100%",
  },
  activeHeaderRow: {
    alignItems: "center",
  },
  activeHeaderCopy: {
    flex: 1,
    minWidth: 0,
  },
  targetRow: {
    justifyContent: "space-between",
    alignItems: "center",
  },
  targetName: {
    flex: 1,
    minWidth: 0,
  },
});
