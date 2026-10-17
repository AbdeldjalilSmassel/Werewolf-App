import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  useTheme,
  spacing,
  radii,
  getTypography,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import {
  CATEGORY_ORDER,
  CONFIGURABLE_ROLES,
  getRolesByCategory,
} from "../data/roles";
import { MAX_PLAYERS, MIN_PLAYERS, validateSetup } from "../game/validation";
import { getAllPresets, getPresetById } from "../game/presets";
import { GAME_MODES } from "../game/engine/constants";
import RoleIcon from "../components/RoleIcon";
import RoleInfoModal from "../components/RoleInfoModal";
import ConfirmDialog from "../components/ConfirmDialog";

function errorKeyFor(code) {
  switch (code) {
    case "MIN_PLAYERS":
      return "errorMinPlayers";
    case "MAX_PLAYERS":
      return "errorMaxPlayers";
    case "TOO_MANY_ROLES":
      return "errorTooManyRoles";
    case "NO_WEREWOLF":
      return "errorNoWerewolf";
    case "WOLVES_ALREADY_WIN":
      return "errorWolvesAlreadyWin";
    case "PLAYER_NAMES_REQUIRED":
      return "errorPlayerNamesRequired";
    case "PLAYER_NAMES_DUPLICATE":
      return "errorPlayerNamesDuplicate";
    default:
      return code;
  }
}

export default function GameSetupScreen({ navigation }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const {
    setup,
    applyPreset,
    setGameMode,
    setPlayerCount,
    setRoleQuantity,
    setWitchPotionQuantity,
    setCollectPlayerNames,
    setPlayerNameAt,
    resetSetup,
  } = useGame();

  const [infoRole, setInfoRole] = useState(null);
  const [leaveVisible, setLeaveVisible] = useState(false);

  const allPresets = useMemo(() => getAllPresets(), []);
  const activePreset = useMemo(
    () => getPresetById(setup.selectedPresetId),
    [setup.selectedPresetId],
  );

  const validation = useMemo(() => validateSetup(setup), [setup]);

  const adjustPlayerCount = (delta) => {
    const next = Math.min(
      MAX_PLAYERS,
      Math.max(MIN_PLAYERS, setup.playerCount + delta),
    );
    setPlayerCount(next);
  };

  const handleContinue = () => {
    if (validation.valid) {
      navigation.navigate("DistributionConfirmation");
    }
  };

  // Cycle through presets when clicking top pill
  const handleCyclePreset = () => {
    const presetIds = ["custom", ...allPresets.map((p) => p.id)];
    const currentIndex = presetIds.indexOf(setup.selectedPresetId || "custom");
    const nextIndex = (currentIndex + 1) % presetIds.length;
    applyPreset(presetIds[nextIndex]);
  };

  // Equilibrium counts for setup subtitle
  const wolfCount = useMemo(() => {
    const wolfRoles = getRolesByCategory("werewolf");
    return wolfRoles.reduce(
      (sum, r) => sum + (setup.roleQuantities[r.id] || 0),
      0,
    );
  }, [setup.roleQuantities]);

  const villageCount = useMemo(() => {
    return Math.max(0, setup.playerCount - wolfCount);
  }, [setup.playerCount, wolfCount]);

  const isPassPlay = setup.gameMode === GAME_MODES.PASS_AND_PLAY;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        {/* Top Header Navigation Bar (Stitch Screen 02) */}
        <View
          style={[
            styles.headerBar,
            { flexDirection: isRTL ? "row-reverse" : "row" },
          ]}
        >
          {/* Forged-iron Back Button */}
          <Pressable
            onPress={() => setLeaveVisible(true)}
            style={({ pressed }) => [
              styles.backButton,
              pressed && styles.buttonPressed,
            ]}
            hitSlop={10}
            accessibilityLabel={t("back") || "Back"}
          >
            <Text style={styles.backButtonIcon}>{isRTL ? "→" : "←"}</Text>
          </Pressable>

          {/* Screen Title */}
          <View style={styles.headerTitleGroup}>
            <Text style={[styles.headerTitle, type.gothicTitle]}>
              {t("gameSetup").toUpperCase()}
            </Text>
            <Text style={[styles.headerSubtitle, type.caption]}>
              {t("configurationSubtitle").toUpperCase()}
            </Text>
          </View>

          {/* Quick Preset Mode Pill */}
          <Pressable
            onPress={handleCyclePreset}
            style={({ pressed }) => [
              styles.presetPill,
              { flexDirection: isRTL ? "row-reverse" : "row" },
              pressed && styles.buttonPressed,
            ]}
          >
            <View style={styles.pulsingGreenDot} />
            <Text style={styles.presetPillText}>
              {setup.selectedPresetId === "custom" || !setup.selectedPresetId
                ? `${setup.playerCount}P`
                : activePreset?.playerCount
                ? `${activePreset.playerCount}P`
                : `${setup.playerCount}P`}
            </Text>
            <Text style={styles.presetPillChevron}>▼</Text>
          </Pressable>
        </View>

        {/* Scrollable Middle Content Area */}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Game Mode Selector Cards (2-column grid directly under header) */}
          <View
            style={[
              styles.modeGrid,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            {/* Pass & Play Card */}
            <Pressable
              onPress={() => setGameMode(GAME_MODES.PASS_AND_PLAY)}
              style={[
                styles.modeCard,
                isPassPlay && styles.modeCardActive,
                isPassPlay && gothicElevation.goldGlow,
              ]}
            >
              <View
                style={[
                  styles.modeCardHeader,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <View
                  style={[
                    styles.modeIconCircle,
                    isPassPlay && styles.modeIconCircleActive,
                  ]}
                >
                  <Text style={styles.modeIconGlyph}>📱</Text>
                </View>
                <View
                  style={[
                    styles.modeBadge,
                    isPassPlay ? styles.modeBadgeActive : styles.modeBadgeInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBadgeText,
                      { color: isPassPlay ? "#FDE68A" : "#6B7280" },
                    ]}
                  >
                    {isPassPlay ? "ACTIVE" : "OFFLINE"}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color: isPassPlay ? "#FDE68A" : "#D6D3D1",
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("modePassAndPlay")}
              </Text>
              <Text
                style={[
                  styles.modeDesc,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
                numberOfLines={2}
              >
                {t("modePassAndPlayDesc")}
              </Text>
            </Pressable>

            {/* Narrator Mode Card */}
            <Pressable
              onPress={() => setGameMode(GAME_MODES.NARRATOR)}
              style={[
                styles.modeCard,
                !isPassPlay && styles.modeCardActive,
                !isPassPlay && gothicElevation.goldGlow,
              ]}
            >
              <View
                style={[
                  styles.modeCardHeader,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <View
                  style={[
                    styles.modeIconCircle,
                    !isPassPlay && styles.modeIconCircleActive,
                  ]}
                >
                  <Text style={styles.modeIconGlyph}>📜</Text>
                </View>
                <View
                  style={[
                    styles.modeBadge,
                    !isPassPlay ? styles.modeBadgeActive : styles.modeBadgeInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBadgeText,
                      { color: !isPassPlay ? "#FDE68A" : "#6B7280" },
                    ]}
                  >
                    {!isPassPlay ? "ACTIVE" : "NARRATOR"}
                  </Text>
                </View>
              </View>
              <Text
                style={[
                  styles.modeTitle,
                  {
                    color: !isPassPlay ? "#FDE68A" : "#D6D3D1",
                    textAlign: isRTL ? "right" : "left",
                  },
                ]}
              >
                {t("modeNarrator")}
              </Text>
              <Text
                style={[
                  styles.modeDesc,
                  { textAlign: isRTL ? "right" : "left" },
                ]}
                numberOfLines={2}
              >
                {t("modeNarratorDesc")}
              </Text>
            </Pressable>
          </View>

          {/* Inscribed Parchment Central Board (Stitch Screen 02) */}
          <View style={styles.parchmentBoard}>
            {/* Iron Rivet Accents on the 4 corners */}
            <View style={[styles.ironRivet, styles.rivetTL]} />
            <View style={[styles.ironRivet, styles.rivetTR]} />
            <View style={[styles.ironRivet, styles.rivetBL]} />
            <View style={[styles.ironRivet, styles.rivetBR]} />

            {/* Section 1: Guild Roster Dial (Player Count Stepper) */}
            <View style={styles.parchmentSection}>
              <View
                style={[
                  styles.sectionHeaderRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.parchmentSectionTitle}>
                  ⚙️ {t("guildRosterDial").toUpperCase()}
                </Text>
                <Text style={styles.parchmentSectionSubtitle}>
                  {t("supportsMinMaxPlayers")}
                </Text>
              </View>

              {/* Dark Inset Stepper Box */}
              <View
                style={[
                  styles.dialBox,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Pressable
                  onPress={() => adjustPlayerCount(-1)}
                  disabled={setup.playerCount <= MIN_PLAYERS}
                  style={({ pressed }) => [
                    styles.dialStepperBtn,
                    setup.playerCount <= MIN_PLAYERS && styles.stepperDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                  hitSlop={10}
                >
                  <Text style={styles.dialStepperText}>◀</Text>
                </Pressable>

                <View style={styles.dialCenter}>
                  <Text style={styles.dialNumberText}>
                    « {setup.playerCount} »
                  </Text>
                  <Text style={styles.dialLabelText}>
                    {t("circleOfSouls").toUpperCase()} ({setup.playerCount}P)
                  </Text>
                </View>

                <Pressable
                  onPress={() => adjustPlayerCount(1)}
                  disabled={setup.playerCount >= MAX_PLAYERS}
                  style={({ pressed }) => [
                    styles.dialStepperBtn,
                    setup.playerCount >= MAX_PLAYERS && styles.stepperDisabled,
                    pressed && styles.buttonPressed,
                  ]}
                  hitSlop={10}
                >
                  <Text style={styles.dialStepperText}>▶</Text>
                </Pressable>
              </View>
            </View>

            {/* Section 2: Enter Player Names Now */}
            <View style={styles.parchmentSection}>
              <View style={styles.nameOptionCard}>
                <View
                  style={[
                    styles.nameOptionHeader,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View
                    style={[
                      styles.nameOptionTitleGroup,
                      { flexDirection: isRTL ? "row-reverse" : "row" },
                    ]}
                  >
                    <Text style={styles.nameOptionIcon}>🏷️</Text>
                    <Text style={styles.nameOptionTitle}>
                      {t("enterNamesBefore").toUpperCase()}
                    </Text>
                  </View>

                  <Pressable
                    accessibilityRole="switch"
                    accessibilityState={{ checked: setup.collectPlayerNames }}
                    onPress={() =>
                      setCollectPlayerNames(!setup.collectPlayerNames)
                    }
                    style={[
                      styles.switchTrack,
                      {
                        backgroundColor: setup.collectPlayerNames
                          ? "#D97706"
                          : "#443B33",
                        borderColor: setup.collectPlayerNames
                          ? "#B45309"
                          : "#292524",
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.switchThumb,
                        {
                          backgroundColor: setup.collectPlayerNames
                            ? "#FEF3C7"
                            : "#A8A29E",
                          alignSelf: setup.collectPlayerNames
                            ? "flex-end"
                            : "flex-start",
                        },
                      ]}
                    />
                  </Pressable>
                </View>

                <Text
                  style={[
                    styles.nameOptionHint,
                    { textAlign: isRTL ? "right" : "left" },
                  ]}
                >
                  {t("assignCustomNames")}
                </Text>

                {setup.collectPlayerNames && (
                  <View style={styles.nameInputsWrapper}>
                    {Array.from({ length: setup.playerCount }, (_, index) => (
                      <View
                        key={index}
                        style={[
                          styles.nameInputRow,
                          { flexDirection: isRTL ? "row-reverse" : "row" },
                        ]}
                      >
                        <Text style={styles.nameInputSeatBadge}>
                          {index + 1}.
                        </Text>
                        <TextInput
                          value={setup.playerNames[index] || ""}
                          onChangeText={(value) => setPlayerNameAt(index, value)}
                          placeholder={t("playerNameNumber", { number: index + 1 })}
                          placeholderTextColor="#78716C"
                          autoCorrect={false}
                          style={[
                            styles.nameInputField,
                            { textAlign: isRTL ? "right" : "left" },
                          ]}
                        />
                      </View>
                    ))}
                  </View>
                )}

                {/* Equilibrium Pill */}
                <View style={styles.equilibriumRow}>
                  <Text style={styles.equilibriumText}>
                    {t("equilibrium", {
                      wolves: wolfCount,
                      villagers: villageCount,
                    })}
                  </Text>
                </View>
              </View>
            </View>

            {/* Section 3: Ancient Grimoire Presets */}
            <View style={styles.parchmentSection}>
              <View
                style={[
                  styles.sectionHeaderRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.parchmentSectionTitle}>
                  ❖ {t("ancientGrimoirePresets").toUpperCase()}
                </Text>
                <Text style={styles.parchmentSectionSubtitle}>
                  {t("presetOrTailored").toUpperCase()}
                </Text>
              </View>

              {/* 4 Preset Buttons */}
              <View
                style={[
                  styles.presetsRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                {/* Classic / 10P */}
                <Pressable
                  onPress={() => applyPreset("preset-10-players")}
                  style={[
                    styles.presetBtn,
                    styles.presetClassic,
                    setup.selectedPresetId === "preset-10-players" &&
                      styles.presetBtnSelected,
                  ]}
                >
                  <Text style={styles.presetBtnKicker}>SEAL I</Text>
                  <Text style={styles.presetBtnName}>CLASSIC</Text>
                </Pressable>

                {/* Chaos / 8P */}
                <Pressable
                  onPress={() => applyPreset("preset-8-players")}
                  style={[
                    styles.presetBtn,
                    styles.presetChaos,
                    setup.selectedPresetId === "preset-8-players" &&
                      styles.presetBtnSelected,
                  ]}
                >
                  <Text style={styles.presetBtnKicker}>🔮 RUNE</Text>
                  <Text style={styles.presetBtnName}>CHAOS</Text>
                </Pressable>

                {/* Blood / 15P */}
                <Pressable
                  onPress={() => applyPreset("preset-15-players")}
                  style={[
                    styles.presetBtn,
                    styles.presetBlood,
                    setup.selectedPresetId === "preset-15-players" &&
                      styles.presetBtnSelected,
                  ]}
                >
                  <Text style={styles.presetBtnKicker}>🩸 GORE</Text>
                  <Text style={styles.presetBtnName}>BLOOD</Text>
                </Pressable>

                {/* Custom */}
                <Pressable
                  onPress={() => applyPreset("custom")}
                  style={[
                    styles.presetBtn,
                    styles.presetCustom,
                    (setup.selectedPresetId === "custom" ||
                      !setup.selectedPresetId) &&
                      styles.presetBtnSelected,
                  ]}
                >
                  <Text style={styles.presetBtnKicker}>⚒️ FORGE</Text>
                  <Text style={styles.presetBtnName}>CUSTOM</Text>
                </Pressable>
              </View>

              {/* Preset Info Note */}
              <View style={styles.presetNoteBox}>
                <Text style={styles.presetNoteText}>
                  {activePreset && setup.selectedPresetId !== "custom"
                    ? localize(activePreset.descriptions)
                    : t("customModeUnlocked").toUpperCase()}
                </Text>
              </View>
            </View>

            {/* Section 4: Soul Roster • Tarot (Role Quantities) */}
            <View style={styles.parchmentSection}>
              <View
                style={[
                  styles.sectionHeaderRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <Text style={styles.parchmentSectionTitle}>
                  {t("soulRosterTarot").toUpperCase()}
                </Text>

                <View
                  style={[
                    styles.rosterStatusBadge,
                    validation.assigned === setup.playerCount
                      ? styles.badgeValid
                      : styles.badgeWarning,
                    { flexDirection: isRTL ? "row-reverse" : "row" },
                  ]}
                >
                  <View
                    style={[
                      styles.statusDot,
                      {
                        backgroundColor:
                          validation.assigned === setup.playerCount
                            ? "#10B981"
                            : "#F59E0B",
                      },
                    ]}
                  />
                  <Text style={styles.rosterStatusText}>
                    {validation.assigned} / {setup.playerCount}{" "}
                    {t("soulsAssigned").toUpperCase()}
                  </Text>
                </View>
              </View>

              {/* Role Cards List */}
              <View style={styles.rolesList}>
                {CATEGORY_ORDER.map((category) => {
                  const rolesInCategory = getRolesByCategory(category).filter(
                    (role) => CONFIGURABLE_ROLES.includes(role),
                  );
                  if (rolesInCategory.length === 0) return null;

                  return (
                    <View key={category} style={styles.categoryBlock}>
                      <Text
                        style={[
                          styles.categoryHeaderTitle,
                          { textAlign: isRTL ? "right" : "left" },
                        ]}
                      >
                        ◈ {t(`category_${category}`).toUpperCase()}
                      </Text>

                      {rolesInCategory.map((role) => {
                        const quantity = setup.roleQuantities[role.id] || 0;
                        const isWerewolf = role.faction === "werewolves";
                        const isMystic =
                          role.category === "village" && role.id !== "villager";

                        return (
                          <View
                            key={role.id}
                            style={[
                              styles.roleCard,
                              isWerewolf && styles.roleCardWolf,
                              isMystic && styles.roleCardMystic,
                            ]}
                          >
                            <View
                              style={[
                                styles.roleCardRow,
                                {
                                  flexDirection: isRTL
                                    ? "row-reverse"
                                    : "row",
                                },
                              ]}
                            >
                              {/* Role Sigil Icon */}
                              <Pressable
                                onPress={() => setInfoRole(role)}
                                hitSlop={6}
                              >
                                <RoleIcon role={role} size={36} />
                              </Pressable>

                              {/* Role Info Texts */}
                              <View style={styles.roleCardTexts}>
                                <View
                                  style={[
                                    styles.roleTitleBadgeRow,
                                    {
                                      flexDirection: isRTL
                                        ? "row-reverse"
                                        : "row",
                                    },
                                  ]}
                                >
                                  <Text
                                    style={[
                                      styles.roleCardName,
                                      {
                                        textAlign: isRTL ? "right" : "left",
                                      },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {localize(role.names)}
                                  </Text>

                                  {isWerewolf && (
                                    <View style={styles.mandatoryBadge}>
                                      <Text style={styles.mandatoryBadgeText}>
                                        COVEN
                                      </Text>
                                    </View>
                                  )}
                                  {isMystic && (
                                    <View style={styles.mysticBadge}>
                                      <Text style={styles.mysticBadgeText}>
                                        MYSTIC
                                      </Text>
                                    </View>
                                  )}
                                </View>

                                <Text
                                  style={[
                                    styles.roleCardDesc,
                                    {
                                      textAlign: isRTL ? "right" : "left",
                                    },
                                  ]}
                                  numberOfLines={2}
                                >
                                  {localize(role.descriptions)}
                                </Text>
                              </View>

                              {/* Stepper Controls */}
                              <View
                                style={[
                                  styles.roleStepper,
                                  {
                                    flexDirection: isRTL
                                      ? "row-reverse"
                                      : "row",
                                  },
                                ]}
                              >
                                <Pressable
                                  onPress={() =>
                                    setRoleQuantity(
                                      role.id,
                                      Math.max(0, quantity - 1),
                                    )
                                  }
                                  disabled={quantity <= 0}
                                  style={({ pressed }) => [
                                    styles.roleStepBtn,
                                    quantity <= 0 && styles.stepperDisabled,
                                    pressed && styles.buttonPressed,
                                  ]}
                                  hitSlop={6}
                                >
                                  <Text style={styles.roleStepBtnText}>–</Text>
                                </Pressable>

                                <Text style={styles.roleQuantityText}>
                                  {quantity}
                                </Text>

                                <Pressable
                                  onPress={() =>
                                    setRoleQuantity(role.id, quantity + 1)
                                  }
                                  disabled={
                                    validation.assigned >= setup.playerCount
                                  }
                                  style={({ pressed }) => [
                                    styles.roleStepBtn,
                                    validation.assigned >= setup.playerCount &&
                                      styles.stepperDisabled,
                                    pressed && styles.buttonPressed,
                                  ]}
                                  hitSlop={6}
                                >
                                  <Text style={styles.roleStepBtnText}>+</Text>
                                </Pressable>
                              </View>
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  );
                })}
              </View>

              {/* Witch Potions Box (if Witch assigned) */}
              {(setup.roleQuantities.witch || 0) > 0 && (
                <View style={styles.witchPotionBox}>
                  <Text style={styles.witchPotionTitle}>
                    🧪 {t("witchConfiguration").toUpperCase()}
                  </Text>
                  {[
                    ["witchHealingPotions", t("healingPotions")],
                    ["witchPoisonPotions", t("poisonPotions")],
                  ].map(([key, label]) => (
                    <View
                      key={key}
                      style={[
                        styles.witchPotionRow,
                        { flexDirection: isRTL ? "row-reverse" : "row" },
                      ]}
                    >
                      <Text style={styles.witchPotionLabel}>{label}</Text>
                      <Pressable
                        onPress={() =>
                          setWitchPotionQuantity(key, setup[key] - 1)
                        }
                        disabled={!setup[key]}
                        style={styles.witchStepBtn}
                      >
                        <Text style={styles.roleStepBtnText}>–</Text>
                      </Pressable>
                      <Text style={styles.witchPotionValue}>{setup[key]}</Text>
                      <Pressable
                        onPress={() =>
                          setWitchPotionQuantity(key, setup[key] + 1)
                        }
                        style={styles.witchStepBtn}
                      >
                        <Text style={styles.roleStepBtnText}>+</Text>
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}

              {/* Validation / Census Status Banner */}
              {validation.errors.length > 0 ? (
                <View style={styles.errorBannerCard}>
                  <Text style={styles.errorBannerTitle}>
                    ⚠️ {t("covenantErrors") || "COVENANT IMPERFECTIONS"}
                  </Text>
                  {validation.errors.map((err) => (
                    <Text key={err.code} style={styles.errorBannerText}>
                      ◈ {t(errorKeyFor(err.code), err.params)}
                    </Text>
                  ))}
                </View>
              ) : (
                <View style={styles.readyBannerCard}>
                  <Text style={styles.readyBannerTitle}>
                    ✨ {t("configReady").toUpperCase()}
                  </Text>
                  <Text style={styles.readyBannerText}>
                    The village census is verified. The fateful night may begin.
                  </Text>
                </View>
              )}
            </View>
          </View>
        </ScrollView>

        {/* Sticky Bottom Footer Dock with Blood Crimson Button */}
        <View style={styles.footerDock}>
          <Pressable
            onPress={handleContinue}
            disabled={!validation.valid}
            style={({ pressed }) => [
              styles.bloodCta,
              validation.valid
                ? gothicElevation.crimsonGlow
                : styles.bloodCtaDisabled,
              pressed && validation.valid && styles.buttonPressed,
            ]}
          >
            <View
              style={[
                styles.bloodCtaInner,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <Text style={styles.bloodCtaIcon}>🎴</Text>
              <Text style={styles.bloodCtaText}>
                {t("distributeRolesStart").toUpperCase()}
              </Text>
            </View>
          </Pressable>
        </View>
      </SafeAreaView>

      {/* Role Info Modal */}
      <RoleInfoModal
        role={infoRole}
        visible={!!infoRole}
        onClose={() => setInfoRole(null)}
      />

      {/* Confirm Leave Dialog */}
      <ConfirmDialog
        visible={leaveVisible}
        title={t("leaveConfirmTitle")}
        body={t("leaveConfirmBody")}
        confirmLabel={t("leaveGame")}
        cancelLabel={t("cancel")}
        onConfirm={() => {
          setLeaveVisible(false);
          resetSetup();
          navigation.reset({ index: 0, routes: [{ name: "Main" }] });
        }}
        onCancel={() => setLeaveVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0C0A09",
  },
  safeArea: {
    flex: 1,
  },
  headerBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(120, 53, 15, 0.3)",
    backgroundColor: "#100F10",
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#1C1917",
    borderWidth: 1,
    borderColor: "#443B33",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  backButtonIcon: {
    color: "#FDE68A",
    fontSize: 18,
    fontWeight: "900",
  },
  headerTitleGroup: {
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: "#FDE68A",
    letterSpacing: 1.5,
    textAlign: "center",
  },
  headerSubtitle: {
    fontSize: 9,
    color: "#A8A29E",
    letterSpacing: 2,
    marginTop: 1,
    textAlign: "center",
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.pill,
    backgroundColor: "rgba(28, 25, 23, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(180, 83, 9, 0.5)",
    alignItems: "center",
    gap: 5,
  },
  pulsingGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: "#10B981",
  },
  presetPillText: {
    color: "#FDE68A",
    fontSize: 11,
    fontWeight: "800",
  },
  presetPillChevron: {
    color: "#A8A29E",
    fontSize: 9,
  },
  scrollContent: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl + 40,
    gap: spacing.sm,
  },
  modeGrid: {
    justifyContent: "space-between",
    gap: spacing.xs,
  },
  modeCard: {
    flex: 1,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: "rgba(68, 59, 51, 0.7)",
    backgroundColor: "#191819",
    padding: spacing.sm,
    gap: 4,
  },
  modeCardActive: {
    borderColor: "#D97706",
    backgroundColor: "#1F1A14",
  },
  modeCardHeader: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  modeIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#292524",
    borderWidth: 1,
    borderColor: "#443B33",
    alignItems: "center",
    justifyContent: "center",
  },
  modeIconCircleActive: {
    borderColor: "#D97706",
    backgroundColor: "rgba(180, 83, 9, 0.3)",
  },
  modeIconGlyph: {
    fontSize: 14,
  },
  modeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
  },
  modeBadgeActive: {
    backgroundColor: "rgba(217, 119, 6, 0.2)",
    borderColor: "rgba(217, 119, 6, 0.5)",
  },
  modeBadgeInactive: {
    backgroundColor: "#292524",
    borderColor: "#443B33",
  },
  modeBadgeText: {
    fontSize: 8,
    fontWeight: "900",
    letterSpacing: 1,
  },
  modeTitle: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  modeDesc: {
    fontSize: 9,
    color: "#A8A29E",
    lineHeight: 12,
  },
  parchmentBoard: {
    borderRadius: radii.md,
    backgroundColor: "#EEDBBA",
    borderWidth: 2,
    borderColor: "#8C6D46",
    padding: spacing.md,
    position: "relative",
    gap: spacing.md,
    shadowColor: "#000",
    shadowOpacity: 0.45,
    shadowRadius: 12,
    elevation: 6,
  },
  ironRivet: {
    position: "absolute",
    width: 8,
    height: 8,
    borderRadius: 2,
    backgroundColor: "#292524",
    borderWidth: 1,
    borderColor: "#57534E",
    zIndex: 5,
  },
  rivetTL: { top: 5, left: 5 },
  rivetTR: { top: 5, right: 5 },
  rivetBL: { bottom: 5, left: 5 },
  rivetBR: { bottom: 5, right: 5 },
  parchmentSection: {
    gap: 6,
  },
  sectionHeaderRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  parchmentSectionTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: "#291807",
    letterSpacing: 1,
  },
  parchmentSectionSubtitle: {
    fontSize: 9,
    fontStyle: "italic",
    color: "#785324",
    fontWeight: "700",
  },
  dialBox: {
    borderRadius: radii.sm,
    backgroundColor: "#1C1712",
    borderWidth: 1.5,
    borderColor: "#785324",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: "center",
    justifyContent: "space-between",
  },
  dialStepperBtn: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: "#2E241B",
    borderWidth: 1,
    borderColor: "#A16207",
    alignItems: "center",
    justifyContent: "center",
  },
  dialStepperText: {
    color: "#FDE68A",
    fontSize: 18,
    fontWeight: "900",
  },
  dialCenter: {
    alignItems: "center",
    gap: 2,
  },
  dialNumberText: {
    color: "#FDE68A",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: 2,
  },
  dialLabelText: {
    color: "#D97706",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },
  nameOptionCard: {
    borderRadius: radii.sm,
    backgroundColor: "#E2CCA3",
    borderWidth: 1,
    borderColor: "#B59970",
    padding: spacing.sm,
    gap: 6,
  },
  nameOptionHeader: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  nameOptionTitleGroup: {
    alignItems: "center",
    gap: 6,
  },
  nameOptionIcon: {
    fontSize: 14,
  },
  nameOptionTitle: {
    fontSize: 11,
    fontWeight: "900",
    color: "#291807",
    letterSpacing: 0.8,
  },
  switchTrack: {
    width: 42,
    height: 24,
    borderRadius: 12,
    padding: 2,
    borderWidth: 1,
    justifyContent: "center",
  },
  switchThumb: {
    width: 18,
    height: 18,
    borderRadius: 9,
  },
  nameOptionHint: {
    fontSize: 10,
    color: "#574127",
    lineHeight: 14,
  },
  nameInputsWrapper: {
    gap: 4,
    marginTop: 4,
  },
  nameInputRow: {
    alignItems: "center",
    gap: 6,
  },
  nameInputSeatBadge: {
    fontSize: 11,
    fontWeight: "800",
    color: "#785324",
    width: 22,
  },
  nameInputField: {
    flex: 1,
    height: 36,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#B59970",
    backgroundColor: "#FAF5E8",
    paddingHorizontal: spacing.sm,
    fontSize: 12,
    color: "#1C1917",
    fontWeight: "700",
  },
  equilibriumRow: {
    marginTop: 4,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: "rgba(181, 153, 112, 0.4)",
  },
  equilibriumText: {
    fontSize: 9,
    fontStyle: "italic",
    fontWeight: "700",
    color: "#785324",
    textAlign: "center",
  },
  presetsRow: {
    justifyContent: "space-between",
    gap: 4,
  },
  presetBtn: {
    flex: 1,
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    minHeight: 46,
  },
  presetClassic: {
    backgroundColor: "#1C1712",
    borderColor: "#785324",
  },
  presetChaos: {
    backgroundColor: "#2E1065",
    borderColor: "#7C3AED",
  },
  presetBlood: {
    backgroundColor: "#450A0A",
    borderColor: "#DC2626",
  },
  presetCustom: {
    backgroundColor: "#27272A",
    borderColor: "#71717A",
  },
  presetBtnSelected: {
    borderColor: "#FDE68A",
    borderWidth: 2,
    shadowColor: "#FDE68A",
    shadowOpacity: 0.5,
    shadowRadius: 6,
    elevation: 4,
  },
  presetBtnKicker: {
    fontSize: 8,
    fontWeight: "800",
    color: "#D6D3D1",
    letterSpacing: 0.8,
  },
  presetBtnName: {
    fontSize: 10,
    fontWeight: "900",
    color: "#FEF3C7",
    letterSpacing: 0.8,
  },
  presetNoteBox: {
    borderRadius: 4,
    backgroundColor: "#DEC79E",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: "#B59970",
  },
  presetNoteText: {
    fontSize: 9,
    fontWeight: "700",
    color: "#574127",
    textAlign: "center",
  },
  rosterStatusBadge: {
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  badgeValid: {
    backgroundColor: "rgba(16, 185, 129, 0.15)",
    borderColor: "#10B981",
  },
  badgeWarning: {
    backgroundColor: "rgba(245, 158, 11, 0.15)",
    borderColor: "#F59E0B",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  rosterStatusText: {
    fontSize: 9,
    fontWeight: "900",
    color: "#291807",
  },
  rolesList: {
    gap: spacing.sm,
  },
  categoryBlock: {
    gap: 4,
  },
  categoryHeaderTitle: {
    fontSize: 10,
    fontWeight: "900",
    color: "#574127",
    letterSpacing: 1,
    marginTop: 2,
  },
  roleCard: {
    borderRadius: radii.sm,
    backgroundColor: "#F2E8D5",
    borderWidth: 1,
    borderColor: "#C4AC82",
    padding: spacing.xs,
  },
  roleCardWolf: {
    backgroundColor: "#FCE7E7",
    borderColor: "#E11D48",
  },
  roleCardMystic: {
    backgroundColor: "#EDE9FE",
    borderColor: "#8B5CF6",
  },
  roleCardRow: {
    alignItems: "center",
    gap: spacing.xs,
  },
  roleCardTexts: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  roleTitleBadgeRow: {
    alignItems: "center",
    gap: 4,
  },
  roleCardName: {
    fontSize: 12,
    fontWeight: "900",
    color: "#1C1917",
    flexShrink: 1,
  },
  mandatoryBadge: {
    backgroundColor: "#991B1B",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  mandatoryBadgeText: {
    color: "#FFF",
    fontSize: 8,
    fontWeight: "900",
  },
  mysticBadge: {
    backgroundColor: "#6D28D9",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 3,
  },
  mysticBadgeText: {
    color: "#FFF",
    fontSize: 8,
    fontWeight: "900",
  },
  roleCardDesc: {
    fontSize: 9,
    color: "#57534E",
    lineHeight: 12,
  },
  roleStepper: {
    alignItems: "center",
    gap: 4,
  },
  roleStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: "#292524",
    borderWidth: 1,
    borderColor: "#57534E",
    alignItems: "center",
    justifyContent: "center",
  },
  roleStepBtnText: {
    color: "#FDE68A",
    fontSize: 14,
    fontWeight: "900",
  },
  roleQuantityText: {
    fontSize: 14,
    fontWeight: "900",
    color: "#1C1917",
    minWidth: 18,
    textAlign: "center",
  },
  witchPotionBox: {
    borderRadius: radii.sm,
    backgroundColor: "#2E1065",
    borderWidth: 1,
    borderColor: "#8B5CF6",
    padding: spacing.sm,
    gap: 6,
    marginTop: spacing.xs,
  },
  witchPotionTitle: {
    fontSize: 10,
    fontWeight: "900",
    color: "#E9D5FF",
    letterSpacing: 1,
  },
  witchPotionRow: {
    alignItems: "center",
    justifyContent: "space-between",
  },
  witchPotionLabel: {
    color: "#FAF5FF",
    fontSize: 11,
    fontWeight: "700",
    flex: 1,
  },
  witchStepBtn: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: "#4C1D95",
    borderWidth: 1,
    borderColor: "#A78BFA",
    alignItems: "center",
    justifyContent: "center",
  },
  witchPotionValue: {
    color: "#FDE68A",
    fontSize: 14,
    fontWeight: "900",
    minWidth: 28,
    textAlign: "center",
  },
  errorBannerCard: {
    borderRadius: radii.sm,
    backgroundColor: "#7F1D1D",
    borderWidth: 1,
    borderColor: "#DC2626",
    padding: spacing.sm,
    gap: 3,
    marginTop: spacing.xs,
  },
  errorBannerTitle: {
    color: "#FCA5A5",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  errorBannerText: {
    color: "#FEE2E2",
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
  },
  readyBannerCard: {
    borderRadius: radii.sm,
    backgroundColor: "rgba(16, 185, 129, 0.2)",
    borderWidth: 1,
    borderColor: "#10B981",
    padding: spacing.sm,
    gap: 2,
    marginTop: spacing.xs,
  },
  readyBannerTitle: {
    color: "#065F46",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 1,
  },
  readyBannerText: {
    color: "#1F2937",
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
  },
  footerDock: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: "rgba(16, 15, 16, 0.95)",
    borderTopWidth: 1,
    borderTopColor: "rgba(120, 53, 15, 0.4)",
  },
  bloodCta: {
    height: 52,
    borderRadius: radii.md,
    borderWidth: 1.5,
    borderColor: "#D97706",
    backgroundColor: "#7F1D1D",
    overflow: "hidden",
    justifyContent: "center",
  },
  bloodCtaDisabled: {
    backgroundColor: "#292524",
    borderColor: "#443B33",
    opacity: 0.6,
  },
  bloodCtaInner: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  bloodCtaIcon: {
    fontSize: 16,
  },
  bloodCtaText: {
    color: "#FEF3C7",
    fontSize: 14,
    fontWeight: "900",
    letterSpacing: 1.5,
  },
  buttonPressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  stepperDisabled: {
    opacity: 0.35,
  },
});
