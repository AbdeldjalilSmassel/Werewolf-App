// ---------------------------------------------------------------------------
// Predefined Game Presets configuration
// ---------------------------------------------------------------------------

export const GAME_PRESETS = [
  {
    id: "preset-8-players",
    names: {
      en: "8 Players",
      fr: "8 Joueurs",
      ar: "8 لاعبين",
    },
    playerCount: 8,
    roleQuantities: {
      fatherWolf: 1,
      witch: 1,
      doctor: 1,
      seer: 1,
      villager: 4,
    },
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    descriptions: {
      en: "1 Alpha Wolf, 1 Witch, 1 Doctor, 1 Seer, 4 Villagers",
      fr: "1 Loup Alpha, 1 Sorcière, 1 Docteur, 1 Voyante, 4 Villageois",
      ar: "1 ذئب ألفا، 1 الساحرة، 1 الطبيب، 1 العرافة، 4 قرويين",
    },
  },
  {
    id: "preset-10-players",
    names: {
      en: "10 Players",
      fr: "10 Joueurs",
      ar: "10 لاعبين",
    },
    playerCount: 10,
    roleQuantities: {
      blackWolf: 1,
      fatherWolf: 1,
      witch: 1,
      seer: 1,
      doctor: 1,
      bear: 1,
      villager: 4,
    },
    // Witch: 1 kill potion (poison) + 1 revive potion (healing)
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    descriptions: {
      en: "1 Black Wolf, 1 Alpha Wolf, 1 Witch (1 kill, 1 revive), 1 Seer, 1 Doctor, 1 Bear, 4 Villagers",
      fr: "1 Loup noir, 1 Loup Alpha, 1 Sorcière (1 poison, 1 soin), 1 Voyante, 1 Docteur, 1 Ours, 4 Villageois",
      ar: "1 المستذئب الأسود، 1 ذئب ألفا، 1 الساحرة (1 سم، 1 شفاء)، 1 العرافة، 1 الطبيب، 1 الدب، 4 قرويين",
    },
  },
  {
    id: "preset-15-players",
    names: {
      en: "15 Players",
      fr: "15 Joueurs",
      ar: "15 لاعبين",
    },
    playerCount: 15,
    roleQuantities: {
      werewolf: 1,
      blackWolf: 1,
      fatherWolf: 1,
      witch: 1,
      seer: 1,
      doctor: 1,
      bear: 1,
      raven: 1,
      hunter: 1,
      villager: 6,
    },
    // Witch: 1 kill potion (poison) + 1 revive potion (healing)
    witchHealingPotions: 1,
    witchPoisonPotions: 1,
    descriptions: {
      en: "1 Werewolf, 1 Black Wolf, 1 Alpha Wolf, 1 Witch (1 kill, 1 revive), 1 Seer, 1 Doctor, 1 Bear, 1 Raven, 1 Hunter, 6 Villagers",
      fr: "1 Loup-garou, 1 Loup noir, 1 Loup Alpha, 1 Sorcière (1 poison, 1 soin), 1 Voyante, 1 Docteur, 1 Ours, 1 Corbeau, 1 Chasseur, 6 Villageois",
      ar: "1 مستذئب، 1 المستذئب الأسود، 1 ذئب ألفا، 1 الساحرة (1 سم، 1 شفاء)، 1 العرافة، 1 الطبيب، 1 الدب، 1 الغراب، 1 الصياد، 6 قرويين",
    },
  },
];

export const builtInPresets = GAME_PRESETS;

export function getAllPresets(customPresets = []) {
  if (Array.isArray(customPresets) && customPresets.length > 0) {
    return [...GAME_PRESETS, ...customPresets];
  }
  return GAME_PRESETS;
}

export function getPresetById(id, customPresets = []) {
  if (Array.isArray(customPresets) && customPresets.length > 0) {
    const foundCustom = customPresets.find((preset) => preset.id === id);
    if (foundCustom) return foundCustom;
  }
  return GAME_PRESETS.find((preset) => preset.id === id) || null;
}

export function applyPresetToSetup(setup, presetId, customPresets = []) {
  const preset = getPresetById(presetId, customPresets);
  if (!preset) return setup;

  const nextQuantities = { ...preset.roleQuantities };
  if (setup?.mayorOption === "role") {
    const mayorCount = Math.max(0, Math.floor(Number(nextQuantities.mayor) || 0));
    if (mayorCount >= 1) {
      nextQuantities.mayor = 1;
    } else {
      const explicitVillagers = Math.max(0, Math.floor(Number(nextQuantities.villager) || 0));
      const assignedNonVillagerWithoutMayor = Object.entries(nextQuantities).reduce(
        (sum, [roleId, q]) =>
          roleId === "mayor" || roleId === "villager"
            ? sum
            : sum + Math.max(0, Math.floor(Number(q) || 0)),
        0,
      );
      const availableVillagers = Math.max(0, preset.playerCount - assignedNonVillagerWithoutMayor);
      if (availableVillagers >= 1) {
        if (explicitVillagers > 0) {
          const nextVillagers = explicitVillagers - 1;
          if (nextVillagers > 0) {
            nextQuantities.villager = nextVillagers;
          } else {
            delete nextQuantities.villager;
          }
        }
        nextQuantities.mayor = 1;
      }
    }
  } else {
    delete nextQuantities.mayor;
  }

  return {
    ...setup,
    selectedPresetId: preset.id,
    playerCount: preset.playerCount,
    roleQuantities: nextQuantities,
    witchHealingPotions: preset.witchHealingPotions ?? 1,
    witchPoisonPotions: preset.witchPoisonPotions ?? 1,
    playerNames: (setup.playerNames || []).slice(0, preset.playerCount),
  };
}
