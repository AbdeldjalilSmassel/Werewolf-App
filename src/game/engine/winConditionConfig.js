/**
 * Shared Werewolf Win Condition constants, defaults, option definitions, and normalizer.
 * Pure JavaScript (zero React / React Native imports) so engine, settings, UI, guides,
 * and tests all reference the exact same definitions without duplicating string literals.
 */

export const WOLF_WIN_CONDITIONS = Object.freeze({
  PARITY: "parity",
  TOTAL_ELIMINATION: "total_elimination",
  INITIAL_COUNT: "initial_count",
});

export const DEFAULT_WOLF_WIN_CONDITION = WOLF_WIN_CONDITIONS.PARITY;

export const WOLF_WIN_CONDITION_OPTIONS = Object.freeze([
  Object.freeze({
    id: WOLF_WIN_CONDITIONS.PARITY,
    optionNumber: 1,
    isDefault: true,
    titleKey: "setting_wolfWinCondition_parity_title",
    descKey: "setting_wolfWinCondition_parity_desc",
    exampleKey: "setting_wolfWinCondition_parity_example",
  }),
  Object.freeze({
    id: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION,
    optionNumber: 2,
    isDefault: false,
    titleKey: "setting_wolfWinCondition_total_elimination_title",
    descKey: "setting_wolfWinCondition_total_elimination_desc",
    exampleKey: "setting_wolfWinCondition_total_elimination_example",
  }),
  Object.freeze({
    id: WOLF_WIN_CONDITIONS.INITIAL_COUNT,
    optionNumber: 3,
    isDefault: false,
    titleKey: "setting_wolfWinCondition_initial_count_title",
    descKey: "setting_wolfWinCondition_initial_count_desc",
    exampleKey: "setting_wolfWinCondition_initial_count_example",
  }),
]);

const LEGACY_WIN_CONDITION_MAP = Object.freeze({
  option_1: WOLF_WIN_CONDITIONS.PARITY,
  option_2: WOLF_WIN_CONDITIONS.TOTAL_ELIMINATION,
});

const VALID_WIN_CONDITIONS = new Set(Object.values(WOLF_WIN_CONDITIONS));

/**
 * Normalizes either a raw string value (`parity` / `total_elimination` / `initial_count`,
 * legacy `option_1` / `option_2`, null/unknown) or a settings/gameState object into one
 * of the 3 canonical `WOLF_WIN_CONDITIONS` values, defaulting to `parity`.
 */
export function normalizeWolfWinCondition(rawInput) {
  let candidate = rawInput;
  if (rawInput && typeof rawInput === "object") {
    candidate =
      rawInput.wolfWinCondition ??
      rawInput.settings?.wolfWinCondition ??
      rawInput.werewolfWinCondition ??
      rawInput.settings?.werewolfWinCondition;
  }

  if (typeof candidate !== "string") {
    return DEFAULT_WOLF_WIN_CONDITION;
  }

  const trimmed = candidate.trim();
  if (VALID_WIN_CONDITIONS.has(trimmed)) {
    return trimmed;
  }
  if (LEGACY_WIN_CONDITION_MAP[trimmed]) {
    return LEGACY_WIN_CONDITION_MAP[trimmed];
  }
  return DEFAULT_WOLF_WIN_CONDITION;
}

export function getWolfWinConditionOption(conditionId) {
  const normalized = normalizeWolfWinCondition(conditionId);
  return (
    WOLF_WIN_CONDITION_OPTIONS.find((opt) => opt.id === normalized) ||
    WOLF_WIN_CONDITION_OPTIONS[0]
  );
}
