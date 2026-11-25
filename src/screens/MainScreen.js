import React, { memo, useCallback, useState } from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Modal,
  Pressable,
  ScrollView,
} from "react-native";
import RoleCard from "../components/RoleCard";
import {
  useTheme,
  useStorybookTheme,
  THEME_PREFERENCES,
  STORYBOOK_DAY_COLORS,
  STORYBOOK_NIGHT_COLORS,
} from "../theme";
import { useI18n } from "../i18n";
import { useGame } from "../context/GameContext";
import { CREST_ASSET, ORNAMENTS, SCENERY, StorybookIcon } from "../assets";
import {
  Page,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  StatusChip,
} from "../components/storybook";

const { CornerFlourish } = ORNAMENTS;
const { VillageSkyline } = SCENERY;

const LANGUAGE_OPTIONS = [
  { code: "en", labelKey: "english" },
  { code: "fr", labelKey: "french" },
  { code: "ar", labelKey: "arabic" },
];

const APPEARANCE_OPTIONS = [
  {
    value: THEME_PREFERENCES.AUTO,
    labelKey: "themeModeAuto",
    descKey: "themeModeAutoDesc",
    icon: "sparkles",
    swatchMode: "split",
  },
  {
    value: THEME_PREFERENCES.DAY,
    labelKey: "themeModeDay",
    descKey: null,
    icon: "sun",
    swatchMode: "day",
  },
  {
    value: THEME_PREFERENCES.NIGHT,
    labelKey: "themeModeNight",
    descKey: null,
    icon: "moon",
    swatchMode: "night",
  },
];

const LanguageChip = memo(function LanguageChip({ label, active, onPress }) {
  const { colors, spacing, radii, borders, type } = useStorybookTheme();

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.langChip,
        {
          minHeight: spacing.touchMin,
          borderRadius: radii.md,
          borderWidth: active ? borders.medium : borders.hairline,
          borderColor: active ? colors.waxBorder : colors.border,
          backgroundColor: active
            ? colors.waxPrimary
            : pressed
              ? colors.surfacePressed
              : colors.surfaceElevated,
          paddingHorizontal: spacing.sm,
          paddingVertical: spacing.sm,
        },
      ]}
    >
      <Text
        style={[
          type.button,
          styles.langChipLabel,
          { color: active ? colors.onWax : colors.inkPrimary },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </Pressable>
  );
});

const AppearanceRow = memo(function AppearanceRow({
  option,
  label,
  description,
  active,
  onPress,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
    textAlign,
  } = useStorybookTheme();

  const renderSwatch = () => {
    if (option.swatchMode === "split") {
      return (
        <View
          style={[
            styles.swatch,
            {
              borderColor: active ? colors.goldLeaf : colors.borderStrong,
              borderWidth: borders.hairline,
              borderRadius: radii.sm,
              flexDirection: rowDirection,
            },
          ]}
        >
          <View
            style={[
              styles.swatchHalf,
              { backgroundColor: STORYBOOK_DAY_COLORS.canvas },
            ]}
          />
          <View
            style={[
              styles.swatchHalf,
              { backgroundColor: STORYBOOK_NIGHT_COLORS.canvas },
            ]}
          />
        </View>
      );
    }

    const fill =
      option.swatchMode === "night"
        ? STORYBOOK_NIGHT_COLORS.canvas
        : STORYBOOK_DAY_COLORS.canvas;
    const accent =
      option.swatchMode === "night"
        ? STORYBOOK_NIGHT_COLORS.goldLeaf
        : STORYBOOK_DAY_COLORS.goldLeaf;

    return (
      <View
        style={[
          styles.swatch,
          {
            backgroundColor: fill,
            borderColor: active ? colors.goldLeaf : colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.sm,
            alignItems: "center",
            justifyContent: "center",
          },
        ]}
      >
        <StorybookIcon name={option.icon} size={14} color={accent} />
      </View>
    );
  };

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.appearanceRow,
        {
          flexDirection: rowDirection,
          minHeight: spacing.touchMin + 8,
          borderRadius: radii.md,
          borderWidth: active ? borders.medium : borders.hairline,
          borderColor: active ? colors.goldLeaf : colors.border,
          backgroundColor: active
            ? colors.goldSurface
            : pressed
              ? colors.surfacePressed
              : colors.surfaceElevated,
          paddingVertical: spacing.sm + 2,
          paddingHorizontal: spacing.md,
          gap: spacing.md,
        },
      ]}
    >
      {renderSwatch()}
      <View style={styles.appearanceCopy}>
        <Text
          style={[
            type.cardTitle,
            {
              color: active ? colors.goldOnSurface : colors.inkPrimary,
              textAlign,
            },
          ]}
          numberOfLines={2}
        >
          {label}
        </Text>
        {Boolean(description) && (
          <Text
            style={[
              type.helper,
              {
                color: active ? colors.goldOnSurface : colors.inkSecondary,
                textAlign,
                marginTop: 2,
              },
            ]}
            numberOfLines={2}
          >
            {description}
          </Text>
        )}
      </View>
      <View
        style={[
          styles.checkCircle,
          {
            borderColor: active ? colors.waxPrimary : colors.border,
            borderWidth: borders.hairline,
            backgroundColor: active ? colors.waxPrimary : colors.surface,
          },
        ]}
      >
        {active && (
          <StorybookIcon name="check" size={13} color={colors.onWax} />
        )}
      </View>
    </Pressable>
  );
});

const CoverPlaque = memo(function CoverPlaque({
  kicker,
  title,
  icon,
  tone = "gold",
  onPress,
  testID,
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
  } = useStorybookTheme();

  const medallionBg =
    tone === "werewolf" ? colors.factions.werewolf.bg : colors.goldSurface;
  const medallionBorder =
    tone === "werewolf" ? colors.factions.werewolf.border : colors.goldLeaf;
  const medallionIcon =
    tone === "werewolf" ? colors.factions.werewolf.text : colors.goldOnSurface;

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.menuPlaque,
        elevation.card,
        {
          flexDirection: rowDirection,
          backgroundColor: pressed ? colors.surfacePressed : colors.surface,
          borderColor: colors.borderStrong,
          borderWidth: borders.hairline,
          borderRadius: radii.md,
          minHeight: spacing.touchMin + 20,
          paddingVertical: spacing.md,
          paddingHorizontal: spacing.md,
          gap: spacing.sm + 2,
        },
        pressed && styles.pressedScale,
      ]}
    >
      <View
        style={[
          styles.plaqueMedallion,
          {
            backgroundColor: medallionBg,
            borderColor: medallionBorder,
            borderWidth: borders.hairline,
          },
        ]}
      >
        <StorybookIcon name={icon} size={18} color={medallionIcon} />
      </View>
      <View style={styles.menuPlaqueCopy}>
        <Text
          style={[
            type.kicker,
            {
              color: colors.goldInk,
              textAlign,
              marginBottom: 2,
            },
          ]}
          numberOfLines={1}
        >
          {kicker}
        </Text>
        <Text
          style={[
            type.cardTitle,
            {
              color: colors.inkPrimary,
              textAlign,
            },
          ]}
          numberOfLines={2}
        >
          {title}
        </Text>
      </View>
    </Pressable>
  );
});

export default function MainScreen({ navigation }) {
  const { themePreference, setThemePreference } = useTheme();
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme();
  const { t, language, setLanguage } = useI18n();
  const { resetSetup } = useGame();
  const [settingsVisible, setSettingsVisible] = useState(false);

  const handleNewGame = useCallback(() => {
    resetSetup();
    navigation.navigate("GameSetup");
  }, [resetSetup, navigation]);

  const handleOpenPreviousGames = useCallback(() => {
    navigation.navigate("PreviousGames");
  }, [navigation]);

  const handleOpenRoleInfo = useCallback(() => {
    navigation.navigate("RoleInformation");
  }, [navigation]);

  const handleOpenGuides = useCallback(() => {
    navigation.navigate("GuideHub");
  }, [navigation]);

  const handleOpenStyleGuide = useCallback(() => {
    navigation.navigate("StyleGuide");
  }, [navigation]);

  const handleOpenSettings = useCallback(() => {
    setSettingsVisible(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsVisible(false);
  }, []);

  return (
    <Page padded={false}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: spacing.lg,
            paddingTop: spacing.md,
            paddingBottom: spacing.xl,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Illuminated Book Cover Hero Plate */}
        <View style={styles.heroColumn}>
          <View
            style={[
              styles.coverPlate,
              elevation.card,
              {
                backgroundColor: colors.surfaceSunken,
                borderColor: colors.borderStrong,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
              },
            ]}
          >
            {/* Subtle corner filigree on cover bookplate */}
            <View pointerEvents="none" style={styles.plateCornerTL}>
              <CornerFlourish color={colors.goldLeaf} size={18} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.plateCornerTR}>
              <CornerFlourish color={colors.goldLeaf} size={18} position="tr" />
            </View>
            <View pointerEvents="none" style={styles.plateCornerBL}>
              <CornerFlourish color={colors.goldLeaf} size={18} position="bl" />
            </View>
            <View pointerEvents="none" style={styles.plateCornerBR}>
              <CornerFlourish color={colors.goldLeaf} size={18} position="br" />
            </View>

            {/* Scenery backdrop anchored to bottom of cover plate */}
            <View pointerEvents="none" style={styles.sceneryLayer}>
              <VillageSkyline
                primaryColor={colors.sceneryPrimary}
                secondaryColor={colors.scenerySecondary}
                windowColor={colors.sceneryWindow}
                moonColor={colors.sceneryMoon}
                showMoon
                height={76}
              />
            </View>

            {/* Fanned Tipped-In Role Cards + Center Crest */}
            <View style={styles.cardFanStage}>
              <View style={styles.fanCardLeft}>
                <RoleCard
                  role="seer"
                  width={84}
                  showName={false}
                  showFaction={false}
                  flippable={false}
                />
              </View>

              <View style={styles.fanCardRight}>
                <RoleCard
                  role="witch"
                  width={84}
                  showName={false}
                  showFaction={false}
                  flippable={false}
                />
              </View>

              <View style={styles.fanCardCenter}>
                <RoleCard
                  role="werewolf"
                  width={122}
                  showName={false}
                  showFaction={false}
                  flippable={false}
                />
                <View
                  style={[
                    styles.crestMedallion,
                    elevation.card,
                    {
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.medium,
                    },
                  ]}
                >
                  <Image
                    source={CREST_ASSET}
                    style={styles.crestImage}
                    resizeMode="contain"
                  />
                </View>
              </View>
            </View>
          </View>

          {/* Storybook Cover Title & Lore */}
          <View style={[styles.titleBlock, { marginTop: spacing.lg }]}>
            <ChapterTitle
              kicker={t("mainCoverKicker")}
              title={t("appName")}
              subtitle={t("appTagline")}
              size="hero"
              align="center"
            />
            <OrnamentDivider
              variant="vines"
              style={{ marginTop: spacing.sm, marginBottom: spacing.sm }}
            />
            <View
              style={[
                styles.metaChipsRow,
                { flexDirection: rowDirection, gap: spacing.sm },
              ]}
            >
              <StatusChip
                label={t("playersRangeChip")}
                icon="users"
                tone="village"
              />
              <StatusChip
                label={t("rolesCountChip")}
                icon="book"
                tone="werewolf"
              />
            </View>
          </View>
        </View>

        {/* Storybook Navigation Actions */}
        <View
          style={[
            styles.actionsColumn,
            { gap: spacing.md, marginTop: spacing.xl },
          ]}
        >
          <SealButton
            label={t("newGame")}
            icon="swords"
            showSeal
            variant="primary"
            size="large"
            onPress={handleNewGame}
            style={styles.fullWidth}
          />

          <SealButton
            label={t("previousGames")}
            icon="scroll"
            variant="secondary"
            size="regular"
            onPress={handleOpenPreviousGames}
            testID="main-previous-games-button"
            style={styles.fullWidth}
          />

          <View
            style={[
              styles.secondaryRow,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            <CoverPlaque
              kicker={t("grimoireKicker")}
              title={t("roleInformation")}
              icon="book"
              tone="gold"
              onPress={handleOpenRoleInfo}
            />
            <CoverPlaque
              kicker={t("archivesKicker")}
              title={t("guides")}
              icon="compass"
              tone="werewolf"
              onPress={handleOpenGuides}
              testID="main-guides-button"
            />
          </View>

          <Pressable
            onPress={handleOpenSettings}
            accessibilityRole="button"
            accessibilityLabel={`${t("language")} & ${t("theme")}`}
            style={({ pressed }) => [
              styles.settingsPlaque,
              elevation.card,
              {
                flexDirection: rowDirection,
                backgroundColor: pressed
                  ? colors.surfacePressed
                  : colors.surface,
                borderColor: colors.borderStrong,
                borderWidth: borders.hairline,
                borderRadius: radii.md,
                minHeight: spacing.touchMin + 12,
                paddingVertical: spacing.sm + 2,
                paddingHorizontal: spacing.md,
                gap: spacing.md,
              },
              pressed && styles.pressedScale,
            ]}
          >
            <View
              style={[
                styles.plaqueMedallion,
                {
                  backgroundColor: colors.surfaceSunken,
                  borderColor: colors.borderStrong,
                  borderWidth: borders.hairline,
                },
              ]}
            >
              <StorybookIcon
                name="settings"
                size={18}
                color={colors.inkSecondary}
              />
            </View>
            <View style={styles.menuPlaqueCopy}>
              <Text
                style={[
                  type.kicker,
                  { color: colors.inkMuted, textAlign, marginBottom: 2 },
                ]}
                numberOfLines={1}
              >
                {t("settingsKicker")}
              </Text>
              <Text
                style={[
                  type.cardTitle,
                  { color: colors.inkPrimary, textAlign },
                ]}
                numberOfLines={1}
              >
                {`${t("language")} · ${t("theme")}`}
              </Text>
            </View>
            <StorybookIcon
              name="chevron"
              size={18}
              color={colors.inkMuted}
              isRTL={isRTL}
            />
          </Pressable>

          {__DEV__ && (
            <Pressable
              onPress={handleOpenStyleGuide}
              accessibilityRole="button"
              accessibilityLabel="Open Storybook Style Guide"
              testID="dev-style-guide-button"
              style={({ pressed }) => [
                styles.devPlaque,
                {
                  backgroundColor: pressed
                    ? colors.surfacePressed
                    : colors.surfaceElevated,
                  borderColor: colors.goldLeaf,
                  borderWidth: borders.hairline,
                  borderRadius: radii.md,
                  minHeight: spacing.touchMin,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <Text
                style={[
                  type.caption,
                  { color: colors.goldInk, textAlign: "center" },
                ]}
              >
                DEV · STORYBOOK STYLE GUIDE
              </Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      {/* Storybook Settings Sheet Modal */}
      <Modal
        visible={settingsVisible}
        transparent
        animationType="slide"
        onRequestClose={handleCloseSettings}
      >
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.scrim }]}
          onPress={handleCloseSettings}
        >
          <Pressable
            style={[
              styles.sheet,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderTopLeftRadius: radii.lg,
                borderTopRightRadius: radii.lg,
                borderTopWidth: borders.medium,
                borderLeftWidth: borders.hairline,
                borderRightWidth: borders.hairline,
                paddingHorizontal: spacing.lg,
                paddingTop: spacing.lg,
                paddingBottom: spacing.xl,
              },
            ]}
            onPress={() => {}}
          >
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.lg }}
            >
              <View style={styles.sheetHeader}>
                <View
                  style={[
                    styles.sheetBadge,
                    {
                      backgroundColor: colors.goldSurface,
                      borderColor: colors.goldLeaf,
                      borderWidth: borders.hairline,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="settings"
                    size={20}
                    color={colors.goldOnSurface}
                  />
                </View>
                <ChapterTitle
                  title={t("settingsKicker")}
                  subtitle={`${t("language")} · ${t("theme")}`}
                  size="section"
                  align="center"
                />
                <OrnamentDivider variant="moon" style={styles.sheetDivider} />
              </View>

              {/* Language Selection */}
              <View style={{ gap: spacing.sm }}>
                <Text
                  style={[
                    type.kicker,
                    { color: colors.inkSecondary, textAlign },
                  ]}
                >
                  {t("language")}
                </Text>
                <View
                  style={[
                    styles.optionsRow,
                    { flexDirection: rowDirection, gap: spacing.sm },
                  ]}
                >
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <LanguageChip
                      key={opt.code}
                      label={t(opt.labelKey)}
                      active={language === opt.code}
                      onPress={() => setLanguage(opt.code)}
                    />
                  ))}
                </View>
              </View>

              {/* Book Appearance (Auto / Day Parchment / Night Indigo) */}
              <View style={{ gap: spacing.sm }}>
                <Text
                  style={[
                    type.kicker,
                    { color: colors.inkSecondary, textAlign },
                  ]}
                >
                  {t("theme")}
                </Text>
                <View style={{ gap: spacing.sm }}>
                  {APPEARANCE_OPTIONS.map((opt) => (
                    <AppearanceRow
                      key={opt.value}
                      option={opt}
                      label={t(opt.labelKey)}
                      description={opt.descKey ? t(opt.descKey) : null}
                      active={themePreference === opt.value}
                      onPress={() => setThemePreference(opt.value)}
                    />
                  ))}
                </View>
              </View>

              <SealButton
                label={t("close")}
                variant="secondary"
                onPress={handleCloseSettings}
                style={styles.fullWidth}
              />
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    alignItems: "center",
  },
  heroColumn: {
    width: "100%",
    maxWidth: 420,
    alignItems: "center",
  },
  coverPlate: {
    width: "100%",
    height: 236,
    overflow: "hidden",
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  plateCornerTL: {
    position: "absolute",
    top: 6,
    left: 6,
    zIndex: 6,
  },
  plateCornerTR: {
    position: "absolute",
    top: 6,
    right: 6,
    zIndex: 6,
  },
  plateCornerBL: {
    position: "absolute",
    bottom: 6,
    left: 6,
    zIndex: 6,
  },
  plateCornerBR: {
    position: "absolute",
    bottom: 6,
    right: 6,
    zIndex: 6,
  },
  sceneryLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
    opacity: 0.72,
  },
  cardFanStage: {
    width: 280,
    height: 210,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
    position: "relative",
  },
  fanCardLeft: {
    position: "absolute",
    left: 16,
    top: 32,
    transform: [{ rotate: "-11deg" }],
    opacity: 0.94,
  },
  fanCardRight: {
    position: "absolute",
    right: 16,
    top: 32,
    transform: [{ rotate: "11deg" }],
    opacity: 0.94,
  },
  fanCardCenter: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
    marginBottom: 8,
  },
  crestMedallion: {
    position: "absolute",
    bottom: -14,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    padding: 3,
    zIndex: 8,
  },
  crestImage: {
    width: "88%",
    height: "88%",
  },
  titleBlock: {
    width: "100%",
    alignItems: "center",
  },
  metaChipsRow: {
    flexWrap: "wrap",
    justifyContent: "center",
    alignItems: "center",
  },
  actionsColumn: {
    width: "100%",
    maxWidth: 420,
  },
  fullWidth: {
    width: "100%",
  },
  secondaryRow: {
    width: "100%",
  },
  menuPlaque: {
    flex: 1,
    alignItems: "center",
  },
  settingsPlaque: {
    width: "100%",
    alignItems: "center",
  },
  devPlaque: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    borderStyle: "dashed",
  },
  plaqueMedallion: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  menuPlaqueCopy: {
    flex: 1,
    minWidth: 0,
  },
  pressedScale: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }],
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  sheet: {
    maxHeight: "88%",
  },
  sheetHeader: {
    alignItems: "center",
    gap: 8,
  },
  sheetBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetDivider: {
    width: "80%",
  },
  optionsRow: {
    width: "100%",
  },
  langChip: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  langChipLabel: {
    textAlign: "center",
  },
  appearanceRow: {
    width: "100%",
    alignItems: "center",
  },
  swatch: {
    width: 34,
    height: 34,
    overflow: "hidden",
    flexShrink: 0,
  },
  swatchHalf: {
    flex: 1,
    height: "100%",
  },
  appearanceCopy: {
    flex: 1,
    minWidth: 0,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
});
