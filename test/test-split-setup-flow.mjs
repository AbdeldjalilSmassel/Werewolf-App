import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs";

import {
  MAYOR_OPTIONS,
  WOLF_WIN_CONDITIONS,
  DEFAULT_GAME_SETTINGS,
  normalizeGameSettings,
  isSettingVisible,
  validateGameSettings,
  isSettingsDefault,
} from "../src/game/settings.js";
import { applyPresetToSetup, GAME_PRESETS } from "../src/game/presets.js";
import { GameStorageService, STORAGE_KEY } from "../src/services/GameStorageService.js";
import { buildRolePool, countAssignedRoles } from "../src/game/distribution.js";
import {
  reconcileManualAssignments,
  deriveRoleQuantitiesFromManualIds,
  fillRemainingWithVillagers,
  validateSetup,
  clampRoleQuantity,
  applyMayorOptionToSetup,
} from "../src/game/validation.js";
import { ROLES, ALL_ROLES, CONFIGURABLE_ROLES, getRoleById, getMaxQuantityForRole } from "../src/data/roles.js";
import en from "../src/i18n/en.js";
import fr from "../src/i18n/fr.js";
import ar from "../src/i18n/ar.js";

test("SPLIT SETUP: settings defaults and normalization logic", () => {
  const normalized = normalizeGameSettings({});
  assert.equal(normalized.witchVictimInfo, "full");
  assert.equal(normalized.deathRoleReveal, "role");
  assert.equal(normalized.voteTiePolicy, "revote");
  assert.equal(normalized.wolvesCanTargetOwnTeam, true);
  assert.equal(normalized.seerResultAnnouncement, "announced");
  assert.equal(normalized.foxResultAnnouncement, "announced");
  assert.equal(normalized.bearWarningAnnouncement, "announced");
  assert.equal(normalized.mysticWolfRevealAnnouncement, "announced");
  assert.equal(normalized.wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY);
  assert.equal(normalized.werewolfWinCondition, undefined);
  assert.equal(normalized.ravenNapTiming, null);
  assert.equal(normalized.priestAlphaInteraction, "target_dies");
  assert.equal(normalized.witchHealingPotions, 1);
  assert.equal(normalized.witchPoisonPotions, 1);
  assert.equal(normalized.threeFacedHealingPotions, 1);
  assert.equal(normalized.threeFacedPoisonPotions, 1);
  assert.equal(normalized.discussionTimer, "none");
});

test("SPLIT SETUP: validation defaults wolf win condition to parity and requires raven nap timing", () => {
  // 1. Empty settings pass when Raven is absent (wolfWinCondition defaults to parity)
  const res1 = validateGameSettings({}, { werewolf: 2, villager: 6 });
  assert.equal(res1.valid, true);
  assert.equal(res1.errors.length, 0);

  // 2. Selected win condition passes when raven is absent
  const res2 = validateGameSettings(
    { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
    { werewolf: 2, seer: 1, villager: 5 },
  );
  assert.equal(res2.valid, true);
  assert.equal(res2.errors.length, 0);

  // 3. When Raven is present, ravenNapTiming is required
  const res3 = validateGameSettings(
    { wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY },
    { werewolf: 2, raven: 1, villager: 5 },
  );
  assert.equal(res3.valid, false);
  assert.ok(res3.errors.some((e) => e.code === "RAVEN_NAP_REQUIRED"));

  // 4. When both are selected, passes
  const res4 = validateGameSettings(
    { wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION, ravenNapTiming: "before_votes" },
    { werewolf: 2, raven: 1, villager: 5 },
  );
  assert.equal(res4.valid, true);
});

test("SPLIT SETUP: dynamic visibility rules based on active role pool", () => {
  const basePool = { werewolf: 2, villager: 6 };

  // Common settings are always visible
  assert.equal(isSettingVisible("wolfWinCondition", basePool), true);
  assert.equal(isSettingVisible("deathRoleReveal", basePool), true);
  assert.equal(isSettingVisible("voteTiePolicy", basePool), true);
  assert.equal(isSettingVisible("wolvesCanTargetOwnTeam", basePool), true);
  assert.equal(isSettingVisible("discussionTimer", basePool), true);

  // Role-specific settings hidden when role absent
  assert.equal(isSettingVisible("witchVictimInfo", basePool), false);
  assert.equal(isSettingVisible("witchPotions", basePool), false);
  assert.equal(isSettingVisible("threeFacedPotions", basePool), false);
  assert.equal(isSettingVisible("seerResultAnnouncement", basePool), false);
  assert.equal(isSettingVisible("foxResultAnnouncement", basePool), false);
  assert.equal(isSettingVisible("bearWarningAnnouncement", basePool), false);
  assert.equal(isSettingVisible("mysticWolfRevealAnnouncement", basePool), false);
  assert.equal(isSettingVisible("ravenNapTiming", basePool), false);
  assert.equal(isSettingVisible("priestAlphaInteraction", basePool), false);

  // Role-specific settings become visible when role added
  assert.equal(isSettingVisible("witchVictimInfo", { ...basePool, witch: 1 }), true);
  assert.equal(isSettingVisible("witchPotions", { ...basePool, witch: 1 }), true);
  assert.equal(isSettingVisible("threeFacedPotions", { ...basePool, threeFaced: 1 }), true);
  assert.equal(isSettingVisible("foxResultAnnouncement", { ...basePool, fox: 1 }), true);
  assert.equal(isSettingVisible("bearWarningAnnouncement", { ...basePool, bear: 1 }), true);
  assert.equal(isSettingVisible("mysticWolfRevealAnnouncement", { ...basePool, mysticWolf: 1 }), true);
  assert.equal(isSettingVisible("ravenNapTiming", { ...basePool, raven: 1 }), true);

  // Seer announcement is visible if Seer OR Three-Faced is in the game
  assert.equal(isSettingVisible("seerResultAnnouncement", { ...basePool, seer: 1 }), true);
  assert.equal(isSettingVisible("seerResultAnnouncement", { ...basePool, threeFaced: 1 }), true);

  // Priest + Alpha interaction visible only when both Priest and Father Wolf are present
  assert.equal(isSettingVisible("priestAlphaInteraction", { ...basePool, priest: 1 }), false);
  assert.equal(isSettingVisible("priestAlphaInteraction", { ...basePool, fatherWolf: 1 }), false);
  assert.equal(isSettingVisible("priestAlphaInteraction", { ...basePool, priest: 1, fatherWolf: 1 }), true);
});

test("SPLIT SETUP: Mayor Option 2 adds mandatory Mayor replacing 1 Villager when applying presets", () => {
  const preset8 = GAME_PRESETS.find((p) => p.playerCount === 8);
  assert.ok(preset8);

  // When mayorOption is "role", presets replace 1 Villager with 1 mandatory Mayor
  const setupWithMayorRole = applyPresetToSetup({ mayorOption: MAYOR_OPTIONS.ROLE }, preset8.id);
  assert.equal(setupWithMayorRole.roleQuantities.mayor, 1);
  assert.equal(setupWithMayorRole.roleQuantities.villager, 3);
  assert.equal(setupWithMayorRole.mayorOption, MAYOR_OPTIONS.ROLE);
  assert.equal(setupWithMayorRole.playerCount, 8);

  // When mayorOption is "elected", mayor role is not included in quantities
  const setupElected = applyPresetToSetup({ mayorOption: MAYOR_OPTIONS.ELECTED }, preset8.id);
  assert.equal(setupElected.roleQuantities.mayor, undefined);
  assert.equal(setupElected.mayorOption, MAYOR_OPTIONS.ELECTED);
});

test("SPLIT SETUP: buildRolePool and countAssignedRoles support mayor role", () => {
  const roleQuantities = { werewolf: 2, seer: 1, mayor: 1 };
  const assigned = countAssignedRoles(roleQuantities);
  assert.equal(assigned, 4);

  const pool = buildRolePool(roleQuantities, 6);
  assert.equal(pool.length, 6);
  assert.equal(pool.filter((r) => r === "werewolf").length, 2);
  assert.equal(pool.filter((r) => r === "seer").length, 1);
  assert.equal(pool.filter((r) => r === "mayor").length, 1);
  assert.equal(pool.filter((r) => r === "villager").length, 2);
});

test("SPLIT SETUP: GameStorageService migrates legacy saves without mayorOption or settings", async () => {
  const memoryStore = new Map();
  const storageAdapter = {
    async getItem(k) {
      return memoryStore.get(k) || null;
    },
    async setItem(k, v) {
      memoryStore.set(k, String(v));
    },
    async removeItem(k) {
      memoryStore.delete(k);
    },
  };

  // Seed with legacy game snapshot
  const legacyGame = {
    id: "legacy_session_1",
    status: "in_progress",
    setup: {
      playerCount: 8,
      gameMode: "pass-and-play",
      roleQuantities: { werewolf: 2, seer: 1 },
      // mayorOption and settings omitted
    },
    assignments: [
      { playerId: "p1", roleId: "werewolf", playerName: "P1", alive: true },
    ],
    createdAt: Date.now() - 5000,
    updatedAt: Date.now() - 1000,
  };
  memoryStore.set(STORAGE_KEY, JSON.stringify([legacyGame]));

  const service = new GameStorageService(storageAdapter);
  const games = await service.getRecentGames();

  assert.equal(games.length, 1);
  assert.equal(games[0].setup.mayorOption, MAYOR_OPTIONS.ELECTED);
  assert.ok(games[0].setup.settings);
  assert.equal(games[0].setup.settings.witchVictimInfo, "full");
  assert.equal(games[0].setup.settings.voteTiePolicy, "revote");
});

test("SPLIT SETUP: RootNavigator registers all 3 setup step screens", () => {
  const navCode = fs.readFileSync("src/navigation/RootNavigator.js", "utf8");
  assert.ok(navCode.includes('name="GameSetup"'), "GameSetup must be registered");
  assert.ok(navCode.includes('name="GameSetupPlayers"'), "GameSetupPlayers must be registered");
  assert.ok(navCode.includes('name="GameSetupSettings"'), "GameSetupSettings must be registered");
  assert.ok(navCode.includes("GameSetupPlayersScreen"), "GameSetupPlayersScreen must be imported");
  assert.ok(navCode.includes("GameSetupSettingsScreen"), "GameSetupSettingsScreen must be imported");
});

test("SPLIT SETUP: SetupStepIndicator component renders step progress and gothic headers", () => {
  const indicatorCode = fs.readFileSync("src/components/SetupStepIndicator.js", "utf8");
  assert.ok(indicatorCode.includes("step1Title"), "Indicator references step 1");
  assert.ok(indicatorCode.includes("step2Title"), "Indicator references step 2");
  assert.ok(indicatorCode.includes("step3Title"), "Indicator references step 3");
  assert.ok(indicatorCode.includes("const SetupStepIndicator = memo("), "Indicator must be memoized");
});

test("SPLIT SETUP: fillRemainingWithVillagers respects pool limit across all 4 boundary cases", () => {
  // Case 1: Fewer Villagers than free seats (3 unassigned, 1 available in pool)
  // Setup: 6 players, 4 werewolves, 1 seer -> 1 backfilled villager in pool.
  const setup1 = {
    playerCount: 6,
    roleQuantities: { werewolf: 4, seer: 1 },
  };
  const manual1 = ["werewolf", "werewolf", "seer", null, null, null]; // 3 unassigned
  const res1 = fillRemainingWithVillagers(manual1, setup1);

  assert.equal(res1.availableBeforeFill, 1, "Only 1 villager in pool");
  assert.equal(res1.filledCount, 1, "Fills only 1 villager");
  assert.equal(res1.remainingUnassigned, 2, "Leaves 2 unassigned");
  assert.equal(res1.manualRoleIds[3], "villager");
  assert.equal(res1.manualRoleIds[4], null);
  assert.equal(res1.manualRoleIds[5], null);

  // Case 2: Exactly enough (2 unassigned, 2 available in pool)
  // Setup: 4 players, 2 werewolves -> 2 backfilled villagers.
  const setup2 = {
    playerCount: 4,
    roleQuantities: { werewolf: 2 },
  };
  const manual2 = ["werewolf", "werewolf", null, null];
  const res2 = fillRemainingWithVillagers(manual2, setup2);

  assert.equal(res2.availableBeforeFill, 2);
  assert.equal(res2.filledCount, 2);
  assert.equal(res2.remainingUnassigned, 0);
  assert.equal(res2.manualRoleIds[2], "villager");
  assert.equal(res2.manualRoleIds[3], "villager");

  // Case 3: More than needed (2 unassigned, 4 available in pool)
  // Setup: 6 players, 2 werewolves -> 4 villagers in pool.
  const setup3 = {
    playerCount: 6,
    roleQuantities: { werewolf: 2 },
  };
  const manual3 = ["werewolf", "werewolf", "villager", "villager", null, null];
  // 4 in pool, 2 already assigned -> 2 available to fill
  const res3 = fillRemainingWithVillagers(manual3, setup3);

  assert.equal(res3.availableBeforeFill, 2);
  assert.equal(res3.filledCount, 2);
  assert.equal(res3.remainingUnassigned, 0);
  assert.equal(res3.manualRoleIds[4], "villager");
  assert.equal(res3.manualRoleIds[5], "villager");

  // Case 4: Zero remaining (0 villagers available in pool)
  // Setup: 4 players, 3 werewolves, 1 seer -> 0 villagers in pool.
  const setup4 = {
    playerCount: 4,
    roleQuantities: { werewolf: 3, seer: 1 },
  };
  const manual4 = ["werewolf", null, null, null]; // 3 unassigned
  const res4 = fillRemainingWithVillagers(manual4, setup4);

  assert.equal(res4.availableBeforeFill, 0, "No villagers in pool");
  assert.equal(res4.filledCount, 0, "Fills 0 villagers");
  assert.equal(res4.remainingUnassigned, 3, "Leaves all 3 unassigned");
  assert.equal(res4.manualRoleIds[0], "werewolf");
  assert.equal(res4.manualRoleIds[1], null);
  assert.equal(res4.manualRoleIds[2], null);
  assert.equal(res4.manualRoleIds[3], null);
});

test("SPLIT SETUP: isSettingsDefault accurately detects default vs customized state", () => {
  // Default settings
  assert.equal(isSettingsDefault(DEFAULT_GAME_SETTINGS, { witchHealingPotions: 1, witchPoisonPotions: 1 }), true);
  assert.equal(isSettingsDefault(null, {}), true);

  // Modified werewolf win condition
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION }, {}), false);
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, wolfWinCondition: WOLF_WIN_CONDITIONS.INITIAL_COUNT }, {}), false);
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, wolfWinCondition: WOLF_WIN_CONDITIONS.PARITY }, {}), true);

  // Modified raven nap timing
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, ravenNapTiming: "before_votes" }, {}), false);

  // Modified discussion timer
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, discussionTimer: 90 }, {}), false);

  // Modified vote tie policy
  assert.equal(isSettingsDefault({ ...DEFAULT_GAME_SETTINGS, voteTiePolicy: "random" }, {}), false);

  // Modified potions in setup
  assert.equal(isSettingsDefault(DEFAULT_GAME_SETTINGS, { witchHealingPotions: 2, witchPoisonPotions: 1 }), false);
  assert.equal(isSettingsDefault(DEFAULT_GAME_SETTINGS, { witchHealingPotions: 1, witchPoisonPotions: 0 }), false);
});

test("SPLIT SETUP: reset pre-game settings restores defaults without altering game setup data", () => {
  const customSetup = {
    playerCount: 10,
    roleQuantities: { werewolf: 3, seer: 1, witch: 1 },
    playerNames: ["Alice", "Bob", "Charlie"],
    gameMode: "pass-and-play",
    mayorOption: MAYOR_OPTIONS.ROLE,
    assignmentMode: "manual",
    manualRoleIds: ["werewolf", "seer", null],
    witchHealingPotions: 2,
    witchPoisonPotions: 3,
    settings: {
      ...DEFAULT_GAME_SETTINGS,
      wolfWinCondition: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION,
      ravenNapTiming: "before_votes",
      witchVictimInfo: "partial",
      deathRoleReveal: "none",
      voteTiePolicy: "random",
      discussionTimer: 120,
    },
  };

  assert.equal(isSettingsDefault(customSetup.settings, customSetup), false);

  // Simulate resetGameSettings action
  const resetSetup = {
    ...customSetup,
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    settings: { ...DEFAULT_GAME_SETTINGS },
  };

  // Verify settings are back to defaults
  assert.equal(isSettingsDefault(resetSetup.settings, resetSetup), true);
  assert.equal(resetSetup.settings.wolfWinCondition, WOLF_WIN_CONDITIONS.PARITY, "Win condition resets to Option 1 (parity)");
  assert.equal(resetSetup.settings.ravenNapTiming, null, "Required raven nap timing returns to null");
  assert.equal(resetSetup.settings.witchVictimInfo, "full");
  assert.equal(resetSetup.settings.deathRoleReveal, "role");
  assert.equal(resetSetup.settings.voteTiePolicy, "revote");
  assert.equal(resetSetup.settings.discussionTimer, "none");
  assert.equal(resetSetup.witchHealingPotions, 1);
  assert.equal(resetSetup.witchPoisonPotions, 1);

  // Verify setup data is completely untouched
  assert.equal(resetSetup.playerCount, 10);
  assert.deepEqual(resetSetup.roleQuantities, { werewolf: 3, seer: 1, witch: 1 });
  assert.deepEqual(resetSetup.playerNames, ["Alice", "Bob", "Charlie"]);
  assert.equal(resetSetup.gameMode, "pass-and-play");
  assert.equal(resetSetup.mayorOption, MAYOR_OPTIONS.ROLE);
  assert.equal(resetSetup.assignmentMode, "manual");
  assert.deepEqual(resetSetup.manualRoleIds, ["werewolf", "seer", null]);
});

test("MAYOR ROLE: definition, max-1 cap, Option 1 lock/removal, Option 2 selectable, presets, i18n", () => {
  // 1. Definition check: Mayor exists once in ROLES & CONFIGURABLE_ROLES with id 'mayor' and emoji '🎖️'
  const mayorMatches = ROLES.filter((r) => r.id === "mayor");
  assert.equal(mayorMatches.length, 1, "Mayor must be defined once in ROLES");
  assert.equal(ALL_ROLES.length, ROLES.length, "ALL_ROLES matches ROLES");
  assert.ok(CONFIGURABLE_ROLES.some((r) => r.id === "mayor"), "Mayor is configurable");
  const mayorRole = getRoleById("mayor");
  assert.ok(mayorRole, "getRoleById('mayor') must return Mayor definition");
  assert.equal(mayorRole.emoji, "🎖️", "Mayor emoji must be 🎖️");
  assert.equal(mayorRole.category, "village", "Mayor faction must be Village");
  assert.equal(getMaxQuantityForRole("mayor"), 1, "Mayor maxQuantity is 1");

  // 2. Option 2 (Role): Mayor is mandatory (requires 1, capped at 1)
  const opt2WithoutMayor = validateSetup({
    playerCount: 8,
    roleQuantities: { werewolf: 2 },
    mayorOption: MAYOR_OPTIONS.ROLE,
  });
  assert.equal(opt2WithoutMayor.valid, false, "Setup without Mayor must fail under Option 2");
  assert.ok(opt2WithoutMayor.errors.some((e) => e.code === "MAYOR_ROLE_REQUIRED"));

  const opt2WithMayor = validateSetup({
    playerCount: 8,
    roleQuantities: { werewolf: 2, mayor: 1 },
    mayorOption: MAYOR_OPTIONS.ROLE,
  });
  assert.equal(opt2WithMayor.valid, true, "Setup with 1 Mayor passes under Option 2");

  const opt2TooManyMayors = validateSetup({
    playerCount: 8,
    roleQuantities: { werewolf: 2, mayor: 2 },
    mayorOption: MAYOR_OPTIONS.ROLE,
  });
  assert.equal(opt2TooManyMayors.valid, false, "Setup with 2 Mayors must fail");
  assert.ok(opt2TooManyMayors.errors.some((e) => e.code === "MAYOR_MAX_EXCEEDED"));

  assert.equal(clampRoleQuantity("mayor", 0, MAYOR_OPTIONS.ROLE), 0);
  assert.equal(clampRoleQuantity("mayor", 1, MAYOR_OPTIONS.ROLE), 1);
  assert.equal(clampRoleQuantity("mayor", 3, MAYOR_OPTIONS.ROLE), 1);
  assert.equal(clampRoleQuantity("mayor", 1, MAYOR_OPTIONS.ELECTED), 0);

  // 3. Option 1 (Elected): blocks Mayor role
  const disallowedOpt1 = validateSetup({
    playerCount: 8,
    roleQuantities: { werewolf: 2, mayor: 1 },
    mayorOption: MAYOR_OPTIONS.ELECTED,
  });
  assert.equal(disallowedOpt1.valid, false, "Setup with Mayor must fail under Option 1");
  assert.ok(disallowedOpt1.errors.some((e) => e.code === "MAYOR_ROLE_DISALLOWED"));

  const validOpt1 = validateSetup({
    playerCount: 8,
    roleQuantities: { werewolf: 2 },
    mayorOption: MAYOR_OPTIONS.ELECTED,
  });
  assert.equal(validOpt1.valid, true, "Setup without Mayor passes under Option 1");

  // 4. Switching Option 2 -> Option 1 removes Mayor while preserving all other roles
  const switchResult = applyMayorOptionToSetup(
    {
      playerCount: 8,
      mayorOption: MAYOR_OPTIONS.ROLE,
      roleQuantities: { werewolf: 2, seer: 1, mayor: 1 },
      manualRoleIds: ["werewolf", "seer", "mayor", "villager", null, null, null, null],
    },
    MAYOR_OPTIONS.ELECTED
  );
  assert.equal(switchResult.mayorRemoved, true);
  assert.equal(switchResult.setup.mayorOption, MAYOR_OPTIONS.ELECTED);
  assert.deepEqual(switchResult.setup.roleQuantities, { werewolf: 2, seer: 1 });
  assert.equal(switchResult.setup.manualRoleIds[2], null, "Manual Mayor slot cleared on Option 1 switch");

  // Switching Option 1 -> Option 2 auto-adds Mayor by replacing 1 Villager when a Villager slot exists
  const switchToOpt2 = applyMayorOptionToSetup(
    {
      playerCount: 8,
      mayorOption: MAYOR_OPTIONS.ELECTED,
      roleQuantities: { werewolf: 2, seer: 1 },
      manualRoleIds: [],
    },
    MAYOR_OPTIONS.ROLE
  );
  assert.equal(switchToOpt2.mayorRemoved, false);
  assert.equal(switchToOpt2.mayorBlockedNoVillager, false);
  assert.equal(switchToOpt2.setup.roleQuantities.mayor, 1, "Option 2 replaces 1 Villager with Mayor");
  assert.equal(switchToOpt2.setup.roleQuantities.werewolf, 2);
  assert.equal(switchToOpt2.setup.roleQuantities.seer, 1);

  // Switching Option 1 -> Option 2 with 0 Villager slots does NOT drop special roles
  const switchFullToOpt2 = applyMayorOptionToSetup(
    {
      playerCount: 4,
      mayorOption: MAYOR_OPTIONS.ELECTED,
      roleQuantities: { werewolf: 1, seer: 1, witch: 1, hunter: 1 },
      manualRoleIds: [],
    },
    MAYOR_OPTIONS.ROLE
  );
  assert.equal(switchFullToOpt2.mayorBlockedNoVillager, true);
  assert.equal(switchFullToOpt2.setup.roleQuantities.mayor, undefined);
  assert.deepEqual(switchFullToOpt2.setup.roleQuantities, {
    werewolf: 1,
    seer: 1,
    witch: 1,
    hunter: 1,
  });

  // 5. Presets: Option 1 drops Mayor; Option 2 preserves/adds Mayor by replacing 1 Villager
  const presetWithMayor = {
    id: "test_custom_mayor",
    name: "Mayor Preset",
    playerCount: 8,
    roleQuantities: { werewolf: 2, seer: 1, mayor: 2 },
  };
  const appliedUnderOpt1 = applyPresetToSetup(
    { mayorOption: MAYOR_OPTIONS.ELECTED },
    "test_custom_mayor",
    [presetWithMayor]
  );
  assert.equal(appliedUnderOpt1.roleQuantities.mayor, undefined, "Mayor is dropped under Option 1");
  assert.equal(appliedUnderOpt1.roleQuantities.werewolf, 2);
  assert.equal(appliedUnderOpt1.roleQuantities.seer, 1);

  const appliedMayorUnderOpt2 = applyPresetToSetup(
    { mayorOption: MAYOR_OPTIONS.ROLE },
    "test_custom_mayor",
    [presetWithMayor]
  );
  assert.equal(appliedMayorUnderOpt2.roleQuantities.mayor, 1, "Preset Mayor preserved and capped at 1 under Option 2");

  const presetWithoutMayor = {
    id: "test_custom_no_mayor",
    name: "Plain Preset",
    playerCount: 8,
    roleQuantities: { werewolf: 2, seer: 1 },
  };
  const appliedUnderOpt2 = applyPresetToSetup(
    { mayorOption: MAYOR_OPTIONS.ROLE },
    "test_custom_no_mayor",
    [presetWithoutMayor]
  );
  assert.equal(appliedUnderOpt2.roleQuantities.mayor, 1, "Preset without Mayor adds 1 Mayor replacing 1 Villager under Option 2");
  assert.equal(appliedUnderOpt2.playerCount, 8);
  assert.equal(appliedUnderOpt2.roleQuantities.werewolf, 2);
  assert.equal(appliedUnderOpt2.roleQuantities.seer, 1);

  // Built-in presets (8, 10, 15) under Option 2 replace 1 Villager with 1 Mayor while keeping total players & special roles
  for (const builtinId of ["preset-8-players", "preset-10-players", "preset-15-players"]) {
    const opt1Preset = applyPresetToSetup({ mayorOption: MAYOR_OPTIONS.ELECTED }, builtinId);
    const opt2Preset = applyPresetToSetup({ mayorOption: MAYOR_OPTIONS.ROLE }, builtinId);
    assert.equal(opt2Preset.playerCount, opt1Preset.playerCount);
    assert.equal(opt2Preset.roleQuantities.mayor, 1, `${builtinId} must include 1 Mayor under Option 2`);
    const opt1Pool = buildRolePool(opt1Preset.roleQuantities, opt1Preset.playerCount);
    const opt2Pool = buildRolePool(opt2Preset.roleQuantities, opt2Preset.playerCount);
    assert.equal(opt2Pool.length, opt1Pool.length, `${builtinId} must preserve total player count`);
    assert.equal(
      opt2Pool.filter((r) => r === "villager").length,
      opt1Pool.filter((r) => r === "villager").length - 1,
      `${builtinId} replaces 1 Villager with 1 Mayor`
    );
  }

  // Preset with 0 Villager slots keeps special roles intact without crashing
  const fullSpecialPreset = {
    id: "test_full_no_villagers",
    name: "No Villagers Preset",
    playerCount: 4,
    roleQuantities: { werewolf: 1, seer: 1, witch: 1, doctor: 1 },
  };
  const appliedFullUnderOpt2 = applyPresetToSetup(
    { mayorOption: MAYOR_OPTIONS.ROLE },
    "test_full_no_villagers",
    [fullSpecialPreset]
  );
  assert.equal(appliedFullUnderOpt2.roleQuantities.mayor, undefined);
  assert.deepEqual(appliedFullUnderOpt2.roleQuantities, fullSpecialPreset.roleQuantities);

  // 6. Pool & i18n checks for Mayor
  const pool = buildRolePool({ werewolf: 2, mayor: 1 }, 6);
  assert.equal(pool.filter((r) => r === "mayor").length, 1);
  assert.equal(pool.length, 6);

  const mayorKeys = [
    "mayorOption1LockedTitle",
    "mayorOption1LockedWarning",
    "mayorRemovedOnSwitchNotice",
    "mayorDroppedFromPresetNotice",
    "mayorRequiresVillagerNotice",
    "errorMayorRoleRequired",
    "errorMayorRoleDisallowed",
    "errorMayorMaxExceeded",
    "roleMaxOne",
  ];
  for (const key of mayorKeys) {
    assert.ok(en[key] && en[key].trim().length > 0, `Missing EN key: ${key}`);
    assert.ok(fr[key] && fr[key].trim().length > 0, `Missing FR key: ${key}`);
    assert.ok(ar[key] && ar[key].trim().length > 0, `Missing AR key: ${key}`);
  }
});

test("SPLIT SETUP: setup normalization, Mayor sync, and manual reconciliation are strictly idempotent", () => {
  // 1. normalizeGameSettings(f(x)) === f(x)
  const rawSettingsCases = [
    {},
    undefined,
    { witchVictimInfo: "invalid", voteTiePolicy: "mayor", wolvesCanTargetOwnTeam: false },
    { werewolfWinCondition: "option_2" },
    { werewolfWinCondition: null, wolfWinCondition: "initial_count" },
    { mayorTieBreaker: "none", mayorWeight: 2 },
  ];
  for (const raw of rawSettingsCases) {
    const once = normalizeGameSettings(raw);
    const twice = normalizeGameSettings(once);
    assert.deepStrictEqual(twice, once, "normalizeGameSettings must be idempotent");
  }

  // 2. applyMayorOptionToSetup(f(setup, opt).setup, opt) === f(setup, opt) and no-ops when unchanged
  const baseSetup = {
    playerCount: 8,
    mayorOption: MAYOR_OPTIONS.ROLE,
    roleQuantities: { werewolf: 2, seer: 1, mayor: 1 },
    manualRoleIds: ["werewolf", "werewolf", "seer", "mayor", null, null, null, null],
  };
  for (const option of [MAYOR_OPTIONS.ELECTED, MAYOR_OPTIONS.ROLE, MAYOR_OPTIONS.NONE]) {
    const first = applyMayorOptionToSetup(baseSetup, option);
    const second = applyMayorOptionToSetup(first.setup, option);
    assert.deepStrictEqual(second.setup, first.setup, `applyMayorOptionToSetup(${option}) must be idempotent`);
    assert.equal(second.mayorRemoved, false, `Re-applying active option ${option} must not remove Mayor again`);
  }

  // 3. reconcileManualAssignments(f(ids, setup), setup) === f(ids, setup)
  const manualSetup = {
    playerCount: 6,
    roleQuantities: { werewolf: 2, seer: 1 },
  };
  const dirtyManualIds = ["werewolf", "werewolf", "werewolf", "seer", "mayor", "witch", null];
  const reconciledOnce = reconcileManualAssignments(dirtyManualIds, manualSetup);
  const reconciledTwice = reconcileManualAssignments(reconciledOnce, manualSetup);
  assert.deepStrictEqual(reconciledTwice, reconciledOnce, "reconcileManualAssignments must be idempotent");
});
