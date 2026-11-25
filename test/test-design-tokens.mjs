import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  STORYBOOK_MODES,
  STORYBOOK_DAY_COLORS,
  STORYBOOK_NIGHT_COLORS,
  STORYBOOK_SPACING,
  STORYBOOK_RADII,
  STORYBOOK_BORDERS,
  STORYBOOK_ELEVATION,
  STORYBOOK_MOTION,
  STORYBOOK_TOKENS,
  getStorybookTokens,
  getStorybookTypography,
  computeContrastRatio,
} from "../src/theme/tokens.js";

function collectShapeKeys(obj, prefix = "") {
  const keys = [];
  for (const key of Object.keys(obj).sort()) {
    const path = prefix ? `${prefix}.${key}` : key;
    const val = obj[key];
    if (val && typeof val === "object" && !Array.isArray(val)) {
      keys.push(...collectShapeKeys(val, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

test("DESIGN TOKENS: Day and Night palettes have identical token structure", () => {
  const dayKeys = collectShapeKeys(STORYBOOK_DAY_COLORS);
  const nightKeys = collectShapeKeys(STORYBOOK_NIGHT_COLORS);
  assert.deepStrictEqual(
    nightKeys,
    dayKeys,
    "Day and Night color palettes must define the exact same set of token keys",
  );
  assert.strictEqual(getStorybookTokens(STORYBOOK_MODES.DAY), STORYBOOK_TOKENS.day);
  assert.strictEqual(getStorybookTokens(STORYBOOK_MODES.NIGHT), STORYBOOK_TOKENS.night);
  assert.deepStrictEqual(
    Object.keys(STORYBOOK_ELEVATION.day).sort(),
    Object.keys(STORYBOOK_ELEVATION.night).sort(),
  );
});

test("DESIGN TOKENS: Spacing, radii, borders, and motion scales are complete and accessible", () => {
  assert.ok(STORYBOOK_SPACING.touchMin >= 44, "Minimum touch target must be at least 44pt");
  assert.ok(
    STORYBOOK_SPACING.xxs < STORYBOOK_SPACING.xs &&
      STORYBOOK_SPACING.xs < STORYBOOK_SPACING.sm &&
      STORYBOOK_SPACING.sm < STORYBOOK_SPACING.md &&
      STORYBOOK_SPACING.md < STORYBOOK_SPACING.lg &&
      STORYBOOK_SPACING.lg < STORYBOOK_SPACING.xl &&
      STORYBOOK_SPACING.xl < STORYBOOK_SPACING.xxl &&
      STORYBOOK_SPACING.xxl < STORYBOOK_SPACING.xxxl,
    "Spacing scale must be strictly increasing",
  );
  assert.ok(
    STORYBOOK_RADII.xs < STORYBOOK_RADII.sm &&
      STORYBOOK_RADII.sm < STORYBOOK_RADII.md &&
      STORYBOOK_RADII.md < STORYBOOK_RADII.lg &&
      STORYBOOK_RADII.lg < STORYBOOK_RADII.pill,
    "Radii scale must be strictly increasing",
  );
  assert.ok(STORYBOOK_BORDERS.hairline > 0 && STORYBOOK_BORDERS.strong > STORYBOOK_BORDERS.hairline);
  for (const [key, ms] of Object.entries(STORYBOOK_MOTION.durations)) {
    assert.ok(typeof ms === "number" && ms > 0, `Motion duration ${key} must be positive`);
  }
});

test("DESIGN TOKENS: Typography scale is stable, RTL-safe, and dim-room legible (>= 12pt)", () => {
  const ltrFallback = getStorybookTypography(false, false);
  const rtlFallback = getStorybookTypography(true, false);
  const ltrLoaded = getStorybookTypography(false, true);
  const rtlLoaded = getStorybookTypography(true, true);

  // Referential stability for React.memo consumers
  assert.strictEqual(getStorybookTypography(false, false), ltrFallback);
  assert.strictEqual(getStorybookTypography(true, true), rtlLoaded);

  const keys = Object.keys(ltrLoaded).sort();
  assert.deepStrictEqual(Object.keys(rtlLoaded).sort(), keys);
  assert.deepStrictEqual(Object.keys(ltrFallback).sort(), keys);
  assert.deepStrictEqual(Object.keys(rtlFallback).sort(), keys);

  for (const key of keys) {
    assert.ok(ltrLoaded[key].fontSize >= 12, `LTR typography.${key} fontSize must be >= 12`);
    assert.ok(rtlLoaded[key].fontSize >= 12, `RTL typography.${key} fontSize must be >= 12`);
    assert.strictEqual(
      rtlLoaded[key].letterSpacing,
      0,
      `Arabic typography.${key} must use letterSpacing 0 to avoid breaking cursive ligatures`,
    );
    assert.strictEqual(
      rtlLoaded[key].includeFontPadding,
      true,
      `Arabic typography.${key} must enable includeFontPadding`,
    );
    assert.ok(
      rtlLoaded[key].lineHeight >= ltrLoaded[key].lineHeight,
      `Arabic typography.${key} lineHeight should be >= LTR lineHeight`,
    );
  }
});

test("DESIGN TOKENS: All Day and Night foreground/background color pairs pass WCAG AA (>= 4.5:1)", () => {
  const d = STORYBOOK_DAY_COLORS;
  const n = STORYBOOK_NIGHT_COLORS;

  const pairs = [
    // Day mode core ink & surfaces
    ["DAY inkPrimary on canvas", d.inkPrimary, d.canvas],
    ["DAY inkPrimary on surface", d.inkPrimary, d.surface],
    ["DAY inkPrimary on surfaceElevated", d.inkPrimary, d.surfaceElevated],
    ["DAY inkSecondary on canvas", d.inkSecondary, d.canvas],
    ["DAY inkSecondary on surface", d.inkSecondary, d.surface],
    ["DAY inkMuted on canvas", d.inkMuted, d.canvas],
    ["DAY inkMuted on surface", d.inkMuted, d.surface],
    ["DAY goldInk on canvas", d.goldInk, d.canvas],
    ["DAY goldInk on surface", d.goldInk, d.surface],
    ["DAY goldOnSurface on goldSurface", d.goldOnSurface, d.goldSurface],
    ["DAY onWax on waxPrimary", d.onWax, d.waxPrimary],
    ["DAY onSecondaryCta on secondaryCta", d.onSecondaryCta, d.secondaryCta],
    ["DAY ribbonActiveText on ribbonActiveBg", d.ribbonActiveText, d.ribbonActiveBg],
    ["DAY ribbonCompletedText on ribbonCompletedBg", d.ribbonCompletedText, d.ribbonCompletedBg],
    // Day factions
    ["DAY village text on bg", d.factions.village.text, d.factions.village.bg],
    ["DAY werewolf moss text on bg", d.factions.werewolf.text, d.factions.werewolf.bg],
    ["DAY werewolfDanger text on bg", d.factions.werewolfDanger.text, d.factions.werewolfDanger.bg],
    ["DAY neutral plum text on bg", d.factions.neutral.text, d.factions.neutral.bg],
    // Day semantic
    ["DAY error text on bg", d.semantic.error.text, d.semantic.error.bg],
    ["DAY warning text on bg", d.semantic.warning.text, d.semantic.warning.bg],
    ["DAY info text on bg", d.semantic.info.text, d.semantic.info.bg],
    ["DAY success text on bg", d.semantic.success.text, d.semantic.success.bg],

    // Night mode core ink & surfaces
    ["NIGHT inkPrimary on canvas", n.inkPrimary, n.canvas],
    ["NIGHT inkPrimary on surface", n.inkPrimary, n.surface],
    ["NIGHT inkPrimary on surfaceElevated", n.inkPrimary, n.surfaceElevated],
    ["NIGHT inkSecondary on canvas", n.inkSecondary, n.canvas],
    ["NIGHT inkSecondary on surface", n.inkSecondary, n.surface],
    ["NIGHT inkMuted on canvas", n.inkMuted, n.canvas],
    ["NIGHT inkMuted on surface", n.inkMuted, n.surface],
    ["NIGHT goldInk on canvas", n.goldInk, n.canvas],
    ["NIGHT goldInk on surface", n.goldInk, n.surface],
    ["NIGHT goldOnSurface on goldSurface", n.goldOnSurface, n.goldSurface],
    ["NIGHT onWax on waxPrimary", n.onWax, n.waxPrimary],
    ["NIGHT onSecondaryCta on secondaryCta", n.onSecondaryCta, n.secondaryCta],
    ["NIGHT ribbonActiveText on ribbonActiveBg", n.ribbonActiveText, n.ribbonActiveBg],
    ["NIGHT ribbonCompletedText on ribbonCompletedBg", n.ribbonCompletedText, n.ribbonCompletedBg],
    // Night factions
    ["NIGHT village text on bg", n.factions.village.text, n.factions.village.bg],
    ["NIGHT werewolf moss text on bg", n.factions.werewolf.text, n.factions.werewolf.bg],
    ["NIGHT werewolfDanger text on bg", n.factions.werewolfDanger.text, n.factions.werewolfDanger.bg],
    ["NIGHT neutral plum text on bg", n.factions.neutral.text, n.factions.neutral.bg],
    // Night semantic
    ["NIGHT error text on bg", n.semantic.error.text, n.semantic.error.bg],
    ["NIGHT warning text on bg", n.semantic.warning.text, n.semantic.warning.bg],
    ["NIGHT info text on bg", n.semantic.info.text, n.semantic.info.bg],
    ["NIGHT success text on bg", n.semantic.success.text, n.semantic.success.bg],
  ];

  const failures = [];
  for (const [label, fg, bg] of pairs) {
    const ratio = computeContrastRatio(fg, bg);
    if (ratio < 4.5) {
      failures.push(`${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}:1`);
    }
  }
  assert.deepStrictEqual(
    failures,
    [],
    `WCAG AA contrast failures (< 4.5:1):\n${failures.join("\n")}`,
  );
});

test("DESIGN SYSTEM: All 13 storybook base components are memoized and contain zero hard-coded hex colors", () => {
  const expectedComponents = [
    "Page.js",
    "ChapterTitle.js",
    "OrnamentDivider.js",
    "SealButton.js",
    "RibbonStepper.js",
    "Banner.js",
    "StatusChip.js",
    "SettingRow.js",
    "RoleCardFrame.js",
    "RoleTile.js",
    "Dialog.js",
    "Toast.js",
    "ScreenHeader.js",
  ];

  const dir = path.resolve("src/components/storybook");
  for (const filename of expectedComponents) {
    const fullPath = path.join(dir, filename);
    assert.ok(fs.existsSync(fullPath), `Missing storybook base component: ${filename}`);
    const src = fs.readFileSync(fullPath, "utf8");
    assert.ok(
      /export default memo\(/.test(src) || /React\.memo\(/.test(src),
      `${filename} must be wrapped in React.memo`,
    );
    const hexMatches = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    assert.deepStrictEqual(
      hexMatches,
      [],
      `${filename} must not hard-code hex colors (found: ${hexMatches.join(", ")})`,
    );
  }
});

test("GROUP 1 SETUP FLOW: Migrated setup screens and components contain zero hard-coded hex or rgba colors", () => {
  const setupFiles = [
    "src/components/SetupStepIndicator.js",
    "src/components/RoleQuantityRow.js",
    "src/components/CustomPresetModal.js",
    "src/screens/GameSetupScreen.js",
    "src/screens/GameSetupPlayersScreen.js",
    "src/screens/GameSetupSettingsScreen.js",
  ];

  for (const relPath of setupFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${relPath} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${relPath} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }
});

test("GROUP 1 SETUP FLOW: Storybook structure, Mayor warning, scrolling-over-inputs, and Step 3-only Start button", () => {
  const step1 = fs.readFileSync(path.resolve("src/screens/GameSetupScreen.js"), "utf8");
  const step2 = fs.readFileSync(path.resolve("src/screens/GameSetupPlayersScreen.js"), "utf8");
  const step3 = fs.readFileSync(path.resolve("src/screens/GameSetupSettingsScreen.js"), "utf8");

  // One clear Start button on Step 3 only
  assert.equal(step1.includes('t("startGame")'), false, "Step 1 must not render Start Game button");
  assert.equal(step2.includes('t("startGame")'), false, "Step 2 must not render Start Game button");
  assert.equal(step3.includes('t("startGame")'), true, "Step 3 must render Start Game button");
  assert.equal(step3.includes("⚔️"), false, "Step 3 Start Game button must not duplicate swords emoji");

  // Visible inline Mayor lock warning Banner on Step 1
  assert.ok(step1.includes("<Banner"), "Step 1 uses storybook Banner");
  assert.ok(step1.includes("mayorSwitchToRoleAction"), "Step 1 locked Mayor banner provides quick switch action");

  // Scrolling-over-inputs behavior preserved on Step 2
  assert.ok(step2.includes("KeyboardAvoidingView"), "Step 2 preserves KeyboardAvoidingView");
  assert.ok(step2.includes('keyboardShouldPersistTaps="handled"'), "Step 2 preserves keyboardShouldPersistTaps");
  assert.ok(step2.includes('keyboardDismissMode="on-drag"'), "Step 2 preserves keyboardDismissMode");

  // Step 3 topic grouping with SettingRow
  assert.ok(step3.includes("settingsGroupWerewolves"), "Step 3 groups Werewolves settings");
  assert.ok(step3.includes("settingsGroupVoting"), "Step 3 groups Voting settings");
  assert.ok(step3.includes("settingsGroupRoles"), "Step 3 groups Roles settings");
  assert.ok(step3.includes("settingsGroupTimers"), "Step 3 groups Timers settings");
  assert.ok(step3.includes("<SettingRow"), "Step 3 renders SettingRow components");
});

test("GROUP 2 MAIN SCREEN & ROLE CARDS: MainScreen zero hard-coded colors, storybook cover, localized kickers, and appearance switcher", () => {
  const mainSrc = fs.readFileSync(path.resolve("src/screens/MainScreen.js"), "utf8");
  const hexes = mainSrc.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
  const rgbas = mainSrc.match(/rgba?\([^)]+\)/g) || [];
  assert.deepStrictEqual(hexes, [], `MainScreen.js must not hard-code hex colors (found: ${hexes.join(", ")})`);
  assert.deepStrictEqual(rgbas, [], `MainScreen.js must not hard-code rgba colors (found: ${rgbas.join(", ")})`);

  // Storybook cover structure & scenery
  assert.ok(mainSrc.includes("<Page"), "MainScreen wraps in storybook Page");
  assert.ok(mainSrc.includes("<VillageSkyline"), "MainScreen renders VillageSkyline scenery");
  assert.ok(mainSrc.includes("<CornerFlourish"), "MainScreen renders cover CornerFlourish ornaments");
  assert.ok(mainSrc.includes("<ChapterTitle"), "MainScreen renders ChapterTitle");
  assert.ok(mainSrc.includes("<SealButton"), "MainScreen renders SealButton CTAs");
  assert.ok(mainSrc.includes("setThemePreference"), "MainScreen Settings modal switches consolidated storybook themePreference");

  // Hard-coded English audit strings eliminated
  assert.equal(mainSrc.includes("NIGHTFALL OVER MILLERS HOLLOW"), false, "MainScreen must localize cover kicker");
  assert.equal(mainSrc.includes(">GRIMOIRE<"), false, "MainScreen must localize Grimoire kicker");
  assert.equal(mainSrc.includes(">ARCHIVES<"), false, "MainScreen must localize Archives kicker");
  assert.equal(mainSrc.includes(">SETTINGS<"), false, "MainScreen must localize Settings kicker");
});

test("GROUP 2 MAIN SCREEN & ROLE CARDS: RoleCard uses storybook tokens and preserves untouched artwork & ivory lore ink", () => {
  const cardSrc = fs.readFileSync(path.resolve("src/components/RoleCard.js"), "utf8");
  assert.ok(cardSrc.includes("useStorybookTheme"), "RoleCard consumes useStorybookTheme");
  assert.ok(cardSrc.includes("STORYBOOK_NIGHT_COLORS"), "RoleCard uses STORYBOOK_NIGHT_COLORS for book-lining lore back");
  assert.ok(cardSrc.includes("<CornerFlourish"), "RoleCard renders hand-drawn CornerFlourish ornaments");

  // Only the test-locked #F2E8D5 lore ink literal (required by test-previous-games-flow.mjs) may appear
  const hexes = (cardSrc.match(/#[0-9a-fA-F]{3,8}\b/g) || []).filter(
    (h) => h.toUpperCase() !== "#F2E8D5",
  );
  const rgbas = cardSrc.match(/rgba?\([^)]+\)/g) || [];
  assert.deepStrictEqual(hexes, [], `RoleCard.js must not hard-code extra hex colors (found: ${hexes.join(", ")})`);
  assert.deepStrictEqual(rgbas, [], `RoleCard.js must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
});

test("GROUP 3 ROLE REVEAL & HANDOFF: Zero hard-coded colors, Night Indigo pages, and privacy boundaries preserved", () => {
  const revealFiles = [
    "src/components/ProgressBadge.js",
    "src/screens/RoleRevealScreen.js",
    "src/screens/NarratorHandoffScreen.js",
    "src/screens/NarratorRoleRevealScreen.js",
  ];

  for (const relPath of revealFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${relPath} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${relPath} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }

  const revealSrc = fs.readFileSync(path.resolve("src/screens/RoleRevealScreen.js"), "utf8");
  const handoffSrc = fs.readFileSync(path.resolve("src/screens/NarratorHandoffScreen.js"), "utf8");
  const narratorRoleSrc = fs.readFileSync(path.resolve("src/screens/NarratorRoleRevealScreen.js"), "utf8");

  assert.ok(revealSrc.includes("STORYBOOK_MODES.NIGHT"), "RoleRevealScreen uses Night Indigo storybook mode");
  assert.ok(revealSrc.includes("BackHandler.addEventListener"), "RoleRevealScreen preserves hardware back privacy interceptor");
  assert.ok(revealSrc.includes("<Dialog"), "RoleRevealScreen uses storybook Dialog for confirmations");

  assert.ok(handoffSrc.includes("STORYBOOK_MODES.NIGHT"), "NarratorHandoffScreen uses Night Indigo storybook mode");
  assert.ok(handoffSrc.includes("getSanitizedHandoffSummary"), "NarratorHandoffScreen preserves sanitized summary without leaking roles");
  assert.ok(handoffSrc.includes("BackHandler.addEventListener"), "NarratorHandoffScreen preserves hardware back privacy interceptor");

  assert.ok(narratorRoleSrc.includes("STORYBOOK_MODES.NIGHT"), "NarratorRoleRevealScreen uses Night Indigo storybook mode");
  assert.ok(narratorRoleSrc.includes("narratorHandoffConfirmed"), "NarratorRoleRevealScreen preserves narrator handoff privacy guard");
});

test("GROUP 4 NARRATOR HALL: Zero hard-coded colors, localized timer/hall labels, and storybook StatusChips", () => {
  const hallFiles = [
    "src/components/AbilityCounter.js",
    "src/components/WheelPicker.js",
    "src/components/NarratorTimer.js",
    "src/components/NightMemoryCard.js",
    "src/components/NightOrderTimeline.js",
    "src/screens/CompletionScreen.js",
  ];

  for (const relPath of hallFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${relPath} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${relPath} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }

  const completionSrc = fs.readFileSync(path.resolve("src/screens/CompletionScreen.js"), "utf8");
  const timerSrc = fs.readFileSync(path.resolve("src/components/NarratorTimer.js"), "utf8");

  assert.equal(completionSrc.includes("VILLAGE ARCHIVES & GRIMOIRE"), false, "CompletionScreen localizes Narrator Hall kicker");
  assert.ok(completionSrc.includes("<StatusChip"), "CompletionScreen replaces neon pills with storybook StatusChip");
  assert.ok(completionSrc.includes("<Dialog"), "CompletionScreen uses storybook Dialog for confirmations");
  assert.ok(completionSrc.includes("CollapsibleSectionHeader"), "CompletionScreen provides collapsible Alive/Fallen/Archives sections");

  assert.equal(timerSrc.includes('"DELIBERATING"'), false, "NarratorTimer localizes DELIBERATING label");
  assert.equal(timerSrc.includes('"TAP TO ADJUST"'), false, "NarratorTimer localizes TAP TO ADJUST label");
  assert.ok(timerSrc.includes('t("timerDeliberating")'), "NarratorTimer uses timerDeliberating i18n key");
  assert.ok(timerSrc.includes('t("timerStop")'), "NarratorTimer uses timerStop i18n key");
});

test("GROUP 5 GAMEPLAY PHASES: Zero hard-coded colors, Day/Night transitions, localized titles, and legacy bug fixes", () => {
  const gameplayFiles = [
    "src/components/SeerResultCard.js",
    "src/screens/gameplay/GameplayScreen.js",
    "src/screens/gameplay/NightIntroView.js",
    "src/screens/gameplay/NightActionView.js",
    "src/screens/gameplay/PassPlayNightView.js",
    "src/screens/gameplay/DaybreakView.js",
    "src/screens/gameplay/MayorElectionView.js",
    "src/screens/gameplay/PassPlayMayorElectionView.js",
    "src/screens/gameplay/DiscussionView.js",
    "src/screens/gameplay/VotingView.js",
    "src/screens/gameplay/PassPlayVotingView.js",
    "src/screens/gameplay/VoteResolutionView.js",
    "src/screens/gameplay/DeathTriggerView.js",
    "src/screens/gameplay/PassPlayDeathTriggerView.js",
    "src/screens/gameplay/GameOverView.js",
  ];

  for (const relPath of gameplayFiles) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${relPath} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${relPath} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }

  const gameplaySrc = fs.readFileSync(path.resolve("src/screens/gameplay/GameplayScreen.js"), "utf8");
  const nightIntroSrc = fs.readFileSync(path.resolve("src/screens/gameplay/NightIntroView.js"), "utf8");
  const passPlayNightSrc = fs.readFileSync(path.resolve("src/screens/gameplay/PassPlayNightView.js"), "utf8");

  assert.ok(gameplaySrc.includes("STORYBOOK_MODES.NIGHT"), "GameplayScreen switches to Night Indigo for night phases");
  assert.ok(gameplaySrc.includes("STORYBOOK_MODES.DAY"), "GameplayScreen switches to Day Parchment for day phases");
  assert.ok(gameplaySrc.includes("useNativeDriver: true"), "GameplayScreen uses native-driver animation for Day/Night transition");
  assert.equal(gameplaySrc.includes('"NIGHT "'), false, "GameplayScreen localizes Night phase title");
  assert.equal(gameplaySrc.includes('"MORNING "'), false, "GameplayScreen localizes Daybreak phase title");
  assert.equal(gameplaySrc.includes('"MAYOR ELECTION"'), false, "GameplayScreen localizes Mayor Election phase title");
  assert.equal(gameplaySrc.includes('"LIVING SURVIVORS"'), false, "GameplayScreen localizes Discussion phase title");
  assert.equal(gameplaySrc.includes('"Loading Game..."'), false, "GameplayScreen localizes loading fallback");

  assert.equal(nightIntroSrc.includes("colors.gothicGold"), false, "NightIntroView no longer references undefined colors.gothicGold");
  assert.ok(nightIntroSrc.includes("STORYBOOK_MODES.NIGHT"), "NightIntroView uses Night Indigo mode");
  assert.ok(passPlayNightSrc.includes("STORYBOOK_MODES.NIGHT"), "PassPlayNightView uses Night Indigo mode");
  assert.ok(passPlayNightSrc.includes("getScopedPlayerView"), "PassPlayNightView preserves zero-leak scoped night view");
});

test("GROUP 6 GUIDES, GRIMOIRE, CHRONICLES & DIALOGS: Zero hard-coded colors, localized kickers, vignette & toast", () => {
  const group6Files = [
    "src/screens/RoleInformationScreen.js",
    "src/screens/GuideHubScreen.js",
    "src/screens/GuideHowToPlayScreen.js",
    "src/screens/GuideSettingsScreen.js",
    "src/screens/GuideInteractionsScreen.js",
    "src/screens/PreviousGamesScreen.js",
    "src/screens/SecretWordScreen.js",
    "src/screens/DistributionConfirmationScreen.js",
    "src/screens/ManualRoleAssignmentScreen.js",
    "src/components/ConfirmDialog.js",
    "src/components/RoleInfoModal.js",
  ];

  for (const relPath of group6Files) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${relPath} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${relPath} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }

  const grimoireSrc = fs.readFileSync(path.resolve("src/screens/RoleInformationScreen.js"), "utf8");
  const guideHubSrc = fs.readFileSync(path.resolve("src/screens/GuideHubScreen.js"), "utf8");
  const prevGamesSrc = fs.readFileSync(path.resolve("src/screens/PreviousGamesScreen.js"), "utf8");
  const secretWordSrc = fs.readFileSync(path.resolve("src/screens/SecretWordScreen.js"), "utf8");
  const confirmDialogSrc = fs.readFileSync(path.resolve("src/components/ConfirmDialog.js"), "utf8");

  assert.equal(grimoireSrc.includes("ANCIENT CODEX OF MILLERS HOLLOW"), false, "RoleInformationScreen localizes codex kicker");
  assert.ok(grimoireSrc.includes('name="flip"'), "RoleInformationScreen uses StorybookIcon flip glyph");

  assert.equal(guideHubSrc.includes("type.displayMedium"), false, "GuideHubScreen fixes undefined type.displayMedium");
  assert.equal(guideHubSrc.includes("TOWN ARCHIVES & RULES"), false, "GuideHubScreen localizes archives kicker");

  assert.ok(prevGamesSrc.includes("EmptyVillageVignette"), "PreviousGamesScreen uses EmptyVillageVignette empty state");
  assert.ok(prevGamesSrc.includes("<Dialog"), "PreviousGamesScreen uses storybook Dialog for delete confirmation");
  assert.ok(prevGamesSrc.includes("<Toast"), "PreviousGamesScreen shows Toast feedback on deletion");

  assert.equal(secretWordSrc.includes("SACRED PASS-PHRASE"), false, "SecretWordScreen localizes pass-phrase kicker");

  assert.equal(confirmDialogSrc.includes("DECREE CONFIRMATION"), false, "ConfirmDialog localizes confirmation kicker");
  assert.ok(confirmDialogSrc.includes("memo(ConfirmDialog)"), "ConfirmDialog stays memoized");
});

test("PHASE 5 FULL-APP CONSISTENCY: Zero hard-coded colors in screens, valid storybook tokens, and canonical component props", () => {
  function walkJs(dir) {
    let out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out = out.concat(walkJs(full));
      else if (entry.name.endsWith(".js")) out.push(full);
    }
    return out;
  }

  const validColors = new Set(Object.keys(STORYBOOK_DAY_COLORS));
  const validRadii = new Set(Object.keys(STORYBOOK_RADII));
  const validBorders = new Set(Object.keys(STORYBOOK_BORDERS));
  const validSpacing = new Set(Object.keys(STORYBOOK_SPACING));
  const validElevation = new Set(Object.keys(STORYBOOK_ELEVATION.day));

  const screenFiles = walkJs(path.resolve("src/screens"));
  const componentFiles = walkJs(path.resolve("src/components"));

  for (const fullPath of screenFiles) {
    const rel = path.relative(process.cwd(), fullPath);
    const src = fs.readFileSync(fullPath, "utf8");
    const hexes = src.match(/#[0-9a-fA-F]{3,8}\b/g) || [];
    const rgbas = src.match(/rgba?\([^)]+\)/g) || [];
    assert.deepStrictEqual(hexes, [], `${rel} must not hard-code hex colors (found: ${hexes.join(", ")})`);
    assert.deepStrictEqual(rgbas, [], `${rel} must not hard-code rgba colors (found: ${rgbas.join(", ")})`);
  }

  for (const fullPath of [...screenFiles, ...componentFiles]) {
    const rel = path.relative(process.cwd(), fullPath);
    const src = fs.readFileSync(fullPath, "utf8");
    if (!src.includes("useStorybookTheme")) continue;

    for (const m of src.matchAll(/\bcolors\.(\w+)/g)) {
      assert.ok(validColors.has(m[1]), `${rel} references unknown colors.${m[1]}`);
    }
    for (const m of src.matchAll(/\bradii\.(\w+)/g)) {
      assert.ok(validRadii.has(m[1]), `${rel} references unknown radii.${m[1]}`);
    }
    for (const m of src.matchAll(/\bborders\.(\w+)/g)) {
      assert.ok(validBorders.has(m[1]), `${rel} references unknown borders.${m[1]}`);
    }
    for (const m of src.matchAll(/\bspacing\.(\w+)/g)) {
      assert.ok(validSpacing.has(m[1]), `${rel} references unknown spacing.${m[1]}`);
    }
    for (const m of src.matchAll(/\belevation\.(\w+)/g)) {
      assert.ok(validElevation.has(m[1]), `${rel} references unknown elevation.${m[1]}`);
    }

    assert.equal(/<OrnamentDivider\b[^>]*\bmotif=/.test(src), false, `${rel} uses non-canonical OrnamentDivider motif= prop`);
    assert.equal(/<SealButton\b[^>]*\bvariant="wax"/.test(src), false, `${rel} uses non-canonical SealButton variant="wax" prop`);
    assert.equal(/<Dialog\b[^>]*\bmessage=/.test(src), false, `${rel} uses non-canonical Dialog message= prop instead of body=`);
    assert.equal(/<ChapterTitle\b[^>]*\bsize="large"/.test(src), false, `${rel} uses non-canonical ChapterTitle size="large" prop`);
    assert.equal(/<StatusChip\b[^>]*\btone="gold"/.test(src), false, `${rel} uses non-canonical StatusChip tone="gold" prop`);
  }
});
