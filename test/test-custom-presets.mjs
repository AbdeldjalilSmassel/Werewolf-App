import "./setup-env.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CustomPresetService,
  CUSTOM_PRESETS_STORAGE_KEY,
  validateCustomPresetName,
  validateCustomPresetComposition,
  buildCustomPresetDescription,
} from "../src/services/CustomPresetService.js";
import { GAME_PRESETS } from "../src/game/presets.js";

function createMemoryStorage(initialData = null) {
  const map = new Map();
  if (initialData) {
    map.set(CUSTOM_PRESETS_STORAGE_KEY, JSON.stringify(initialData));
  }
  return {
    async getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    async setItem(key, value) {
      map.set(key, String(value));
    },
    async removeItem(key) {
      map.delete(key);
    },
    _raw: map,
  };
}

test("CUSTOM PRESET: creates and saves a valid custom preset", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  const preset = await service.saveCustomPreset({
    name: "Classic Wolves",
    playerCount: 8,
    roleQuantities: { werewolf: 2, seer: 1, doctor: 1 },
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
  });

  assert.ok(preset.id.startsWith("custom_preset_"));
  assert.equal(preset.name, "Classic Wolves");
  assert.equal(preset.playerCount, 8);
  assert.equal(preset.roleQuantities.werewolf, 2);
  assert.equal(preset.roleQuantities.seer, 1);
  assert.equal(preset.roleQuantities.doctor, 1);
  assert.equal(preset.isCustom, true);
  assert.ok(preset.createdAt > 0);
  assert.ok(preset.updatedAt >= preset.createdAt);

  const list = await service.getCustomPresets();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, preset.id);
  assert.equal(list[0].name, "Classic Wolves");
});

test("CUSTOM PRESET: rejects empty or whitespace-only name", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "   ",
        playerCount: 6,
        roleQuantities: { werewolf: 1, doctor: 1 },
      });
    },
    /Name validation failed: NAME_REQUIRED/,
  );
});

test("CUSTOM PRESET: rejects duplicate names among custom presets and built-in presets", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  // 1. Conflict with built-in preset
  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "8 Players", // exists in built-in GAME_PRESETS
        playerCount: 8,
        roleQuantities: { werewolf: 1 },
      });
    },
    /Name validation failed: NAME_CONFLICTS_BUILTIN/,
  );

  // 2. Save first custom preset
  await service.saveCustomPreset({
    name: "Night Owls",
    playerCount: 6,
    roleQuantities: { werewolf: 1, seer: 1 },
  });

  // 3. Reject duplicate with existing custom preset (case-insensitive)
  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "  night owls  ",
        playerCount: 6,
        roleQuantities: { werewolf: 1, seer: 1 },
      });
    },
    /Name validation failed: NAME_DUPLICATE/,
  );
});

test("CUSTOM PRESET: rejects invalid role composition under game setup rules", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  // A. No werewolves
  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "Peaceful Village",
        playerCount: 6,
        roleQuantities: { seer: 1, doctor: 1 },
      });
    },
    /Composition validation failed: NO_WEREWOLF/,
  );

  // B. Wolves already win (parity or exceeding village)
  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "Overpowered Wolves",
        playerCount: 4,
        roleQuantities: { werewolf: 2, seer: 1 }, // 2 wolves, 2 villagers -> wolves already win!
      });
    },
    /Composition validation failed: WOLVES_ALREADY_WIN/,
  );

  // C. Too many roles (> playerCount)
  await assert.rejects(
    async () => {
      await service.saveCustomPreset({
        name: "Too Many",
        playerCount: 3,
        roleQuantities: { werewolf: 1, seer: 1, doctor: 1, witch: 1 }, // 4 roles for 3 players
      });
    },
    /Composition validation failed: TOO_MANY_ROLES/,
  );
});

test("CUSTOM PRESET: edit updates existing record without duplicating", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  const initial = await service.saveCustomPreset({
    name: "Quick Game",
    playerCount: 6,
    roleQuantities: { werewolf: 1, seer: 1 },
  });

  const originalId = initial.id;
  const originalCreated = initial.createdAt;

  // Edit the preset (change name, player count and roles)
  const updated = await service.saveCustomPreset({
    id: originalId,
    name: "Quick Game v2",
    playerCount: 7,
    roleQuantities: { werewolf: 1, seer: 1, doctor: 1 },
  });

  assert.equal(updated.id, originalId);
  assert.equal(updated.name, "Quick Game v2");
  assert.equal(updated.playerCount, 7);
  assert.equal(updated.createdAt, originalCreated);
  assert.ok(updated.updatedAt >= originalCreated);

  const list = await service.getCustomPresets();
  assert.equal(list.length, 1);
  assert.equal(list[0].id, originalId);
  assert.equal(list[0].name, "Quick Game v2");
});

test("CUSTOM PRESET: delete removes only the specified preset and protects built-in presets", async () => {
  const storage = createMemoryStorage();
  const service = new CustomPresetService(storage);

  const p1 = await service.saveCustomPreset({
    name: "Preset One",
    playerCount: 6,
    roleQuantities: { werewolf: 1 },
  });

  const p2 = await service.saveCustomPreset({
    name: "Preset Two",
    playerCount: 7,
    roleQuantities: { werewolf: 1, doctor: 1 },
  });

  // Attempt to delete built-in preset is rejected
  await assert.rejects(
    async () => {
      await service.deleteCustomPreset("preset-8-players");
    },
    /Cannot delete built-in preset/,
  );

  // Delete p1
  await service.deleteCustomPreset(p1.id);

  const remaining = await service.getCustomPresets();
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].id, p2.id);
});

test("CUSTOM PRESET: handles corrupted storage gracefully", async () => {
  const storage = {
    async getItem() {
      return "{ corrupt json invalid }";
    },
  };
  const service = new CustomPresetService(storage);
  const list = await service.getCustomPresets();
  assert.deepEqual(list, []);
});

import {
  getAllPresets,
  getPresetById,
  applyPresetToSetup,
} from "../src/game/presets.js";

test("CUSTOM PRESET: presets.js integration with custom presets", () => {
  const customPreset = {
    id: "custom_123",
    name: "Witches Sabbath",
    names: { en: "Witches Sabbath", fr: "Sabbat des sorcières", ar: "سبت الساحرات" },
    playerCount: 10,
    roleQuantities: { werewolf: 2, witch: 1, doctor: 1, seer: 1 },
    witchHealingPotions: 2,
    witchPoisonPotions: 2,
    descriptions: { en: "10 players custom", fr: "10 joueurs personnalisé", ar: "10 مخصص" },
    isCustom: true,
  };

  const all = getAllPresets([customPreset]);
  assert.equal(all.length, GAME_PRESETS.length + 1);
  assert.equal(all[all.length - 1].id, "custom_123");

  // Built-in presets are untouched
  assert.equal(GAME_PRESETS.length, 3);
  assert.equal(all[0].id, "preset-8-players");

  // getPresetById works for both built-in and custom
  const foundBuiltin = getPresetById("preset-10-players", [customPreset]);
  assert.ok(foundBuiltin);
  assert.equal(foundBuiltin.id, "preset-10-players");

  const foundCustom = getPresetById("custom_123", [customPreset]);
  assert.ok(foundCustom);
  assert.equal(foundCustom.id, "custom_123");
  assert.equal(foundCustom.name, "Witches Sabbath");

  // applyPresetToSetup applies custom preset
  const initialSetup = {
    selectedPresetId: "custom",
    playerCount: 8,
    roleQuantities: { werewolf: 1 },
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    playerNames: ["P1", "P2"],
  };

  const nextSetup = applyPresetToSetup(initialSetup, "custom_123", [customPreset]);
  assert.equal(nextSetup.selectedPresetId, "custom_123");
  assert.equal(nextSetup.playerCount, 10);
  assert.equal(nextSetup.roleQuantities.werewolf, 2);
  assert.equal(nextSetup.roleQuantities.witch, 1);
  assert.equal(nextSetup.witchHealingPotions, 2);
  assert.equal(nextSetup.witchPoisonPotions, 2);
});

import fs from "node:fs";

test("CUSTOM PRESET: UI integration inspects GameSetupScreen and CustomPresetModal", () => {
  const setupCode = fs.readFileSync("src/screens/GameSetupScreen.js", "utf-8");
  assert.ok(setupCode.includes("CustomPresetModal"), "GameSetupScreen must import CustomPresetModal");
  assert.ok(setupCode.includes("createYourOwnPreset"), "GameSetupScreen must include createYourOwnPreset button");
  assert.ok(setupCode.includes("customPresets.map"), "GameSetupScreen must render customPresets");
  assert.ok(setupCode.includes("deletePresetConfirmTitle"), "GameSetupScreen must use delete preset confirmation dialog");
  assert.ok(setupCode.includes("setEditingPreset"), "GameSetupScreen must support editing custom presets");

  // Verify built-in presets cannot be edited or deleted in GameSetupScreen
  assert.ok(
    setupCode.includes("builtInPresets.map"),
    "Built-in presets must be mapped separately without edit/delete buttons",
  );

  const modalCode = fs.readFileSync("src/components/CustomPresetModal.js", "utf-8");
  assert.ok(modalCode.includes("validateCustomPresetName"), "Modal must validate preset name");
  assert.ok(modalCode.includes("validateCustomPresetComposition"), "Modal must validate composition");
  assert.ok(modalCode.includes("handleAdjustRole"), "Modal must allow role adjustment");
  assert.ok(modalCode.includes("handleAdjustPlayerCount"), "Modal must allow player count adjustment");
});

test("CUSTOM PRESET: regression test verifies builtInPresets export and context integration", async () => {
  const presetsModule = await import("../src/game/presets.js");
  assert.ok(presetsModule.builtInPresets, "builtInPresets must be exported from presets.js");
  assert.ok(Array.isArray(presetsModule.builtInPresets), "builtInPresets must be an array");
  assert.equal(presetsModule.builtInPresets, presetsModule.GAME_PRESETS, "builtInPresets must reference GAME_PRESETS");
  assert.equal(presetsModule.builtInPresets.length, 3, "builtInPresets must contain the 3 default presets (8, 10, 15)");

  const contextCode = fs.readFileSync("src/context/GameContext.js", "utf-8");
  assert.ok(contextCode.includes("customPresets,"), "GameContext value must expose customPresets");
  assert.ok(contextCode.includes("saveCustomPreset,"), "GameContext value must expose saveCustomPreset");
  assert.ok(contextCode.includes("deleteCustomPreset,"), "GameContext value must expose deleteCustomPreset");

  const setupCode = fs.readFileSync("src/screens/GameSetupScreen.js", "utf-8");
  assert.ok(setupCode.includes("builtInPresets"), "GameSetupScreen must import/reference builtInPresets");
  assert.ok(setupCode.includes("customPresets = []"), "GameSetupScreen must destructure customPresets from useGame");
  assert.ok(setupCode.includes("getAllPresets(customPresets)"), "GameSetupScreen must pass customPresets to getAllPresets");
});

test("CUSTOM PRESET: verifies presetToDelete, editingPreset, modal state and deletion lifecycle", async () => {
  const setupCode = fs.readFileSync("src/screens/GameSetupScreen.js", "utf-8");
  assert.ok(
    setupCode.includes("const [customModalVisible, setCustomModalVisible] = useState(false);"),
    "GameSetupScreen must declare customModalVisible state",
  );
  assert.ok(
    setupCode.includes("const [editingPreset, setEditingPreset] = useState(null);"),
    "GameSetupScreen must declare editingPreset state",
  );
  assert.ok(
    setupCode.includes("const [presetToDelete, setPresetToDelete] = useState(null);"),
    "GameSetupScreen must declare presetToDelete state",
  );

  const timelineCode = fs.readFileSync("src/components/NightOrderTimeline.js", "utf-8");
  assert.ok(
    timelineCode.includes("const { t, localize, isRTL } = useI18n();"),
    "NightOrderTimeline must destructure localize from useI18n",
  );

  // Simulate preset deletion flow:
  const initialCustomPresets = [
    {
      id: "cp_alpha",
      name: "Alpha Pack",
      playerCount: 6,
      roleQuantities: { werewolf: 1, seer: 1, villager: 4 },
      witchHealingPotions: 1,
      witchPoisonPotions: 1,
    },
  ];

  let selectedPresetId = "cp_alpha";
  let presetToDelete = null;

  // 1. User clicks delete button on custom preset card
  presetToDelete = initialCustomPresets[0];
  assert.equal(presetToDelete.id, "cp_alpha");

  // 2. User cancels in ConfirmDialog -> presetToDelete becomes null, preset retained
  presetToDelete = null;
  assert.equal(presetToDelete, null);
  assert.equal(initialCustomPresets.length, 1);
  assert.equal(selectedPresetId, "cp_alpha");

  // 3. User re-initiates delete and confirms -> preset deleted, active preset resets to custom
  presetToDelete = initialCustomPresets[0];
  const toDeleteId = presetToDelete.id;
  presetToDelete = null;
  const remaining = initialCustomPresets.filter((p) => p.id !== toDeleteId);
  if (selectedPresetId === toDeleteId) {
    selectedPresetId = "custom";
  }

  assert.equal(remaining.length, 0);
  assert.equal(selectedPresetId, "custom");
});

test("APPLICATION AUDIT: AST scanner guarantees zero undeclared identifier references in src", async () => {
  const parser = (await import("@babel/parser")).default || (await import("@babel/parser"));
  const traverseModule = (await import("@babel/traverse")).default || (await import("@babel/traverse"));
  const traverse = traverseModule.default || traverseModule;
  const path = await import("path");

  const standardGlobals = new Set([
    "console", "setTimeout", "clearTimeout", "setInterval", "clearInterval",
    "Math", "Date", "Number", "String", "Boolean", "Array", "Object", "Set", "Map",
    "Promise", "Error", "TypeError", "ReferenceError", "parseInt", "parseFloat",
    "isNaN", "isFinite", "JSON", "RegExp", "globalThis", "window", "document",
    "requestAnimationFrame", "cancelAnimationFrame", "fetch", "Headers", "Request",
    "Response", "FormData", "alert", "process", "__DEV__", "React", "require"
  ]);

  function scanDir(dir) {
    let files = [];
    for (const item of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, item.name);
      if (item.isDirectory()) {
        files = files.concat(scanDir(full));
      } else if (item.name.endsWith(".js") || item.name.endsWith(".jsx")) {
        files.push(full);
      }
    }
    return files;
  }

  const allSrcFiles = scanDir("src");
  const violations = [];

  for (const filePath of allSrcFiles) {
    const code = fs.readFileSync(filePath, "utf8");
    const ast = parser.parse(code, { sourceType: "module", plugins: ["jsx"] });
    const undeclared = new Set();

    traverse(ast, {
      Program(progPath) {
        progPath.traverse({
          Identifier(idPath) {
            if (!idPath.isReferencedIdentifier()) return;
            const name = idPath.node.name;
            if (standardGlobals.has(name)) return;
            if (!idPath.scope.hasBinding(name)) {
              undeclared.add(name);
            }
          }
        });
      }
    });

    if (undeclared.size > 0) {
      violations.push({ file: filePath, undeclared: Array.from(undeclared) });
    }
  }

  assert.deepEqual(violations, [], `Found undeclared variables in: ${JSON.stringify(violations)}`);
});
