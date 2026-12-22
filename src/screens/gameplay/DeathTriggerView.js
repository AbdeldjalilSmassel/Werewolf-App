import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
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

export default function DeathTriggerView({
  gameState,
  activeTrigger,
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

  const [selectedTargetId, setSelectedTargetId] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const excludedId = activeTrigger?.hunterId || activeTrigger?.mayorId || null;
  const livingPlayers = gameState.players.filter(
    (p) => p.alive && p.id !== excludedId,
  );
  const isMayorSuccession = activeTrigger?.type === "mayor_succession";
  const hunterName = activeTrigger?.hunterName || t("player");
  const mayorName = activeTrigger?.mayorName || t("player");

  const handleShoot = () => {
    if (!selectedTargetId) {
      setErrorMsg(t("pleaseSelectTarget"));
      return;
    }
    const res = onSubmitDeathTrigger({ targetId: selectedTargetId });
    if (res && !res.success) setErrorMsg(res.error);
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
      {/* Fallen Hunter Header Plate */}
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

        <RoleCard
          role={isMayorSuccession ? "mayor" : "hunter"}
          size="medium"
          selected
          showName={true}
          showFaction={false}
          style={{ marginBottom: spacing.xs }}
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
          subtitle={
            isMayorSuccession
              ? t("mayorSuccessionPrompt", { name: mayorName })
              : t("hunterHasFallen", { name: hunterName })
          }
          size="chapter"
          align="center"
        />

        <OrnamentDivider variant={isMayorSuccession ? "vines" : "paw"} />

        <Text
          style={[
            type.body,
            styles.centered,
            { color: colors.inkSecondary, paddingHorizontal: spacing.xs },
          ]}
        >
          {isMayorSuccession
            ? t("mayorSuccessionPrompt", { name: mayorName })
            : t("hunterDeathPrompt")}
        </Text>
      </View>

      {Boolean(errorMsg) && (
        <Banner variant="error" message={errorMsg} tornEdge={false} />
      )}

      <View style={{ gap: spacing.sm }}>
        <View
          style={[
            styles.sectionHeaderRow,
            { flexDirection: rowDirection, gap: spacing.xs + 2 },
          ]}
        >
          <StorybookIcon
            name="swords"
            size={16}
            color={colors.semantic.error.icon}
          />
          <Text
            style={[
              type.kicker,
              { color: colors.semantic.error.text, textAlign },
            ]}
          >
            {t("selectTargetToEliminate")}
          </Text>
        </View>

        <View style={{ gap: spacing.sm }}>
          {livingPlayers.map((player) => {
            const isSelected = selectedTargetId === player.id;
            return (
              <Pressable
                key={player.id}
                onPress={() => {
                  setSelectedTargetId(player.id);
                  setErrorMsg(null);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.playerCard,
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
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.sm + 2,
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
                    styles.playerName,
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
      </View>

      <SealButton
        label={
          isMayorSuccession ? t("mayorSuccessionConfirm") : t("hunterShoots")
        }
        icon={isMayorSuccession ? "crown" : "swords"}
        showSeal
        variant={isMayorSuccession ? "primary" : "danger"}
        size="large"
        onPress={handleShoot}
        style={styles.button}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  centered: {
    textAlign: "center",
  },
  sectionHeaderRow: {
    alignItems: "center",
  },
  playerCard: {
    alignItems: "center",
  },
  playerName: {
    flex: 1,
    minWidth: 0,
  },
  button: {
    width: "100%",
  },
});
