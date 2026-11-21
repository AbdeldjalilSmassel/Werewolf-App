import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  CONFIGURABLE_ROLES,
  FALLBACK_ROLE,
  getRoleById,
  CATEGORIES,
} from "../data/roles.js";
import {
  MIN_PLAYERS,
  MAX_PLAYERS,
  validateSetup,
} from "../game/validation.js";
import { countAssignedRoles } from "../game/distribution.js";
import { GAME_PRESETS } from "../game/presets.js";

export const CUSTOM_PRESETS_STORAGE_KEY = "@werewolf_app/custom_presets_v1";

export function generateCustomPresetId() {
  return `custom_preset_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
}

export function buildCustomPresetDescription(roleQuantities, playerCount) {
  const parts = [];
  CONFIGURABLE_ROLES.forEach((role) => {
    const q = Math.max(0, Math.floor(Number(roleQuantities?.[role.id]) || 0));
    if (q > 0) {
      parts.push({ role, count: q });
    }
  });

  const assigned = countAssignedRoles(roleQuantities);
  const remaining = Math.max(0, playerCount - assigned);
  if (remaining > 0 && FALLBACK_ROLE) {
    parts.push({ role: FALLBACK_ROLE, count: remaining });
  }

  const en = parts.map((p) => `${p.count} ${p.role.names.en}${p.count > 1 ? "s" : ""}`).join(", ");
  const fr = parts.map((p) => `${p.count} ${p.role.names.fr}`).join(", ");
  const ar = parts.map((p) => `${p.count} ${p.role.names.ar}`).join("، ");

  return { en, fr, ar };
}

export function validateCustomPresetName(name, existingPresets = [], currentId = null) {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) {
    return { valid: false, code: "NAME_REQUIRED" };
  }

  const lower = trimmed.toLowerCase();

  // Check collision with built-in presets
  const builtInConflict = GAME_PRESETS.some((p) => {
    return (
      (p.names?.en && p.names.en.toLowerCase() === lower) ||
      (p.names?.fr && p.names.fr.toLowerCase() === lower) ||
      (p.names?.ar && p.names.ar.toLowerCase() === lower)
    );
  });
  if (builtInConflict) {
    return { valid: false, code: "NAME_CONFLICTS_BUILTIN" };
  }

  // Check duplicate among custom presets (excluding currently edited preset)
  const customConflict = existingPresets.some((p) => {
    if (currentId && p.id === currentId) return false;
    const pName = (p.name || p.names?.en || "").trim().toLowerCase();
    return pName === lower;
  });
  if (customConflict) {
    return { valid: false, code: "NAME_DUPLICATE" };
  }

  return { valid: true, name: trimmed };
}

export function validateCustomPresetComposition({ roleQuantities = {}, playerCount }) {
  const assigned = countAssignedRoles(roleQuantities);
  const count = Number(playerCount) || assigned;

  const setupValidation = validateSetup({
    playerCount: count,
    roleQuantities,
  });

  return {
    valid: setupValidation.valid,
    errors: setupValidation.errors,
    playerCount: count,
    assigned,
  };
}

export class CustomPresetService {
  constructor(storageAdapter = null) {
    this.storage = storageAdapter || AsyncStorage;
    this._savePromise = Promise.resolve();
  }

  async getCustomPresets() {
    try {
      if (!this.storage || typeof this.storage.getItem !== "function") {
        return [];
      }
      const raw = await this.storage.getItem(CUSTOM_PRESETS_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];

      return parsed
        .filter((p) => p && typeof p === "object" && p.id && p.isCustom)
        .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    } catch {
      return [];
    }
  }

  async getCustomPresetById(id) {
    if (!id) return null;
    const list = await this.getCustomPresets();
    return list.find((p) => p.id === id) || null;
  }

  saveCustomPreset(presetData) {
    this._savePromise = (this._savePromise || Promise.resolve())
      .catch(() => {})
      .then(() => this._executeSaveCustomPreset(presetData));
    return this._savePromise;
  }

  async _executeSaveCustomPreset(presetData) {
    if (!presetData || typeof presetData !== "object") {
      throw new Error("Invalid preset data");
    }

    const existingList = await this.getCustomPresets();
    const isEdit = Boolean(presetData.id);
    const presetId = presetData.id || generateCustomPresetId();

    // Prevent modifying or hijacking built-in preset IDs
    if (GAME_PRESETS.some((bp) => bp.id === presetId)) {
      throw new Error("Cannot modify built-in preset");
    }

    // Validate name
    const nameValidation = validateCustomPresetName(
      presetData.name,
      existingList,
      presetId,
    );
    if (!nameValidation.valid) {
      throw new Error(`Name validation failed: ${nameValidation.code}`);
    }

    const trimmedName = nameValidation.name;

    // Clean role quantities (respect per-role caps such as Mayor max 1)
    const cleanedQuantities = {};
    CONFIGURABLE_ROLES.forEach((r) => {
      const rawVal = Math.max(0, Math.floor(Number(presetData.roleQuantities?.[r.id]) || 0));
      const val = typeof r.maxQuantity === "number" ? Math.min(rawVal, r.maxQuantity) : rawVal;
      if (val > 0) {
        cleanedQuantities[r.id] = val;
      }
    });

    const assignedCount = countAssignedRoles(cleanedQuantities);
    const playerCount =
      presetData.playerCount !== undefined && presetData.playerCount !== null
        ? Number(presetData.playerCount)
        : Math.max(MIN_PLAYERS, assignedCount);

    // Validate composition
    const compValidation = validateCustomPresetComposition({
      roleQuantities: cleanedQuantities,
      playerCount,
    });
    if (!compValidation.valid) {
      const errCode = compValidation.errors?.[0]?.code || "INVALID_COMPOSITION";
      throw new Error(`Composition validation failed: ${errCode}`);
    }

    const now = Date.now();
    let createdAt = now;
    if (isEdit) {
      const existing = existingList.find((p) => p.id === presetId);
      if (existing && existing.createdAt) {
        createdAt = existing.createdAt;
      }
    }

    const descriptions = buildCustomPresetDescription(cleanedQuantities, playerCount);

    const savedPreset = {
      id: presetId,
      name: trimmedName,
      names: {
        en: trimmedName,
        fr: trimmedName,
        ar: trimmedName,
      },
      playerCount,
      roleQuantities: cleanedQuantities,
      witchHealingPotions: Math.max(0, Math.floor(Number(presetData.witchHealingPotions) ?? 1)),
      witchPoisonPotions: Math.max(0, Math.floor(Number(presetData.witchPoisonPotions) ?? 1)),
      descriptions,
      isCustom: true,
      createdAt,
      updatedAt: now,
    };

    let updatedList;
    if (isEdit && existingList.some((p) => p.id === presetId)) {
      updatedList = existingList.map((p) => (p.id === presetId ? savedPreset : p));
    } else {
      updatedList = [savedPreset, ...existingList];
    }

    if (this.storage && typeof this.storage.setItem === "function") {
      await this.storage.setItem(
        CUSTOM_PRESETS_STORAGE_KEY,
        JSON.stringify(updatedList),
      );
    }

    return savedPreset;
  }

  deleteCustomPreset(id) {
    this._savePromise = (this._savePromise || Promise.resolve())
      .catch(() => {})
      .then(() => this._executeDeleteCustomPreset(id));
    return this._savePromise;
  }

  async _executeDeleteCustomPreset(id) {
    if (!id) return false;

    // Never delete built-in presets
    if (GAME_PRESETS.some((bp) => bp.id === id)) {
      throw new Error("Cannot delete built-in preset");
    }

    const existingList = await this.getCustomPresets();
    const filtered = existingList.filter((p) => p.id !== id);

    if (this.storage && typeof this.storage.setItem === "function") {
      await this.storage.setItem(
        CUSTOM_PRESETS_STORAGE_KEY,
        JSON.stringify(filtered),
      );
    }

    return true;
  }
}

export const customPresetService = new CustomPresetService();
export default customPresetService;
