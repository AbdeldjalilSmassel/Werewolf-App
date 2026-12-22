// ---------------------------------------------------------------------------
// Standardized Role Card Assets & Resolution
//
// Every role in The Werewolf has a dedicated portrait card asset stored in
// assets/cards/, normalized with high-quality bicubic interpolation and
// tailored framing that preserves 100% of every character illustration.
// ---------------------------------------------------------------------------

export const CARD_ASPECT_RATIO = 2 / 3;
export const ARTWORK_ASPECT_RATIO = 2 / 3;

export const ROLE_CARD_SOURCE_FILES = {
  werewolf: "design-assets/cards-new/werewolf.jpg_9051ab45.png",
  fatherWolf: "design-assets/cards-new/alpha_wolf.jpg_42d92ebb.png",
  blackWolf: "design-assets/cards-new/black_wolf.jpg_a4f129e0.png",
  mysticWolf: "design-assets/cards-new/mystic_wolf.jpg_e31b3cd1.png",
  seer: "design-assets/cards-new/seer.jpg_13c9dafb.png",
  doctor: "design-assets/cards-new/doctor.jpg_ec22b6a3.png",
  witch: "design-assets/cards-new/witch.jpg_12799417.png",
  priest: "design-assets/cards-new/priest.jpg_a4b0c693.png",
  fox: "design-assets/cards-new/fox.jpg_1e001f40.png",
  lycan: "design-assets/cards-new/lycan.jpg_28dba1aa.png",
  hunter: "design-assets/cards-new/hunter.jpg_e1afa820.png",
  cupid: "design-assets/cards-new/cupid.jpg_a267ff89.png",
  bear: "design-assets/cards-new/bear.jpg_f45f3b4c.png",
  wildChild: "design-assets/cards-new/wild-child.jpg_23513cd8.png",
  raven: "design-assets/cards-new/raven.jpg_7a368b95.png",
  threeFaced: "design-assets/cards-new/three-faced.jpg_0b1f91fd.png",
  littleGirl: "design-assets/cards-new/little-girl.jpg_bb9c5b9a.png",
  villager: "design-assets/cards-new/villager.jpg_b2c54164.png",
  mayor: "design-assets/cards-new/mayor.jpg_b8c63b91.png",
  detective: "assets/cards/detective.jpg",
  thief: "assets/cards/thief.jpg",
  fool: "assets/cards/fool.jpg",
  jester: "assets/cards/jester.jpg",
  guardianAngel: "assets/cards/guardian-angel.jpg",
  fallenAngel: "assets/cards/fallen-angel.jpg",
  whiteWolf: "assets/cards/white-wolf.jpg",
  hangman: "assets/cards/hangman.jpg",
  noble: "assets/cards/noble.jpg",
};

export const MAYOR_CARD_ASSET = require("../../assets/cards/mayor.jpg");

export const ROLE_CARD_ASSETS = {
  werewolf: require("../../assets/cards/werewolf.jpg"),
  fatherWolf: require("../../assets/cards/father-wolf.jpg"),
  blackWolf: require("../../assets/cards/black-wolf.jpg"),
  mysticWolf: require("../../assets/cards/mystic-wolf.jpg"),
  seer: require("../../assets/cards/seer.jpg"),
  doctor: require("../../assets/cards/doctor.jpg"),
  witch: require("../../assets/cards/witch.jpg"),
  priest: require("../../assets/cards/priest.jpg"),
  fox: require("../../assets/cards/fox.jpg"),
  lycan: require("../../assets/cards/lycan.jpg"),
  hunter: require("../../assets/cards/hunter.jpg"),
  cupid: require("../../assets/cards/cupid.jpg"),
  bear: require("../../assets/cards/bear.jpg"),
  wildChild: require("../../assets/cards/wild-child.jpg"),
  raven: require("../../assets/cards/raven.jpg"),
  threeFaced: require("../../assets/cards/three-faced.jpg"),
  littleGirl: require("../../assets/cards/little-girl.jpg"),
  villager: require("../../assets/cards/villager.jpg"),
  mayor: MAYOR_CARD_ASSET,
  detective: require("../../assets/cards/detective.jpg"),
  thief: require("../../assets/cards/thief.jpg"),
  fool: require("../../assets/cards/fool.jpg"),
  jester: require("../../assets/cards/jester.jpg"),
  guardianAngel: require("../../assets/cards/guardian-angel.jpg"),
  fallenAngel: require("../../assets/cards/fallen-angel.jpg"),
  whiteWolf: require("../../assets/cards/white-wolf.jpg"),
  hangman: require("../../assets/cards/hangman.jpg"),
  noble: require("../../assets/cards/noble.jpg"),
};

export const ROLE_CARD_THUMBS = {
  werewolf: require("../../assets/cards-thumbs/werewolf.jpg"),
  fatherWolf: require("../../assets/cards-thumbs/father-wolf.jpg"),
  blackWolf: require("../../assets/cards-thumbs/black-wolf.jpg"),
  mysticWolf: require("../../assets/cards-thumbs/mystic-wolf.jpg"),
  seer: require("../../assets/cards-thumbs/seer.jpg"),
  doctor: require("../../assets/cards-thumbs/doctor.jpg"),
  witch: require("../../assets/cards-thumbs/witch.jpg"),
  priest: require("../../assets/cards-thumbs/priest.jpg"),
  fox: require("../../assets/cards-thumbs/fox.jpg"),
  lycan: require("../../assets/cards-thumbs/lycan.jpg"),
  hunter: require("../../assets/cards-thumbs/hunter.jpg"),
  cupid: require("../../assets/cards-thumbs/cupid.jpg"),
  bear: require("../../assets/cards-thumbs/bear.jpg"),
  wildChild: require("../../assets/cards-thumbs/wild-child.jpg"),
  raven: require("../../assets/cards-thumbs/raven.jpg"),
  threeFaced: require("../../assets/cards-thumbs/three-faced.jpg"),
  littleGirl: require("../../assets/cards-thumbs/little-girl.jpg"),
  villager: require("../../assets/cards-thumbs/villager.jpg"),
  mayor: require("../../assets/cards-thumbs/mayor.jpg"),
  detective: require("../../assets/cards-thumbs/detective.jpg"),
  thief: require("../../assets/cards-thumbs/thief.jpg"),
  fool: require("../../assets/cards-thumbs/fool.jpg"),
  jester: require("../../assets/cards-thumbs/jester.jpg"),
  guardianAngel: require("../../assets/cards-thumbs/guardian-angel.jpg"),
  fallenAngel: require("../../assets/cards-thumbs/fallen-angel.jpg"),
  whiteWolf: require("../../assets/cards-thumbs/white-wolf.jpg"),
  hangman: require("../../assets/cards-thumbs/hangman.jpg"),
  noble: require("../../assets/cards-thumbs/noble.jpg"),
};

// Aliases for compatibility with legacy role ids or aliases
ROLE_CARD_ASSETS.protector = ROLE_CARD_ASSETS.doctor;
ROLE_CARD_THUMBS.protector = ROLE_CARD_THUMBS.doctor;

/**
 * Per-role presentation metadata to ensure each card's inner viewport
 * matches the artwork's edge palette and renders the full illustration cleanly.
 */
export const ROLE_CARD_META = {
  werewolf: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  fatherWolf: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  blackWolf: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  mysticWolf: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  seer: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  doctor: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  witch: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  priest: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  fox: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  lycan: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  hunter: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  cupid: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  bear: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  wildChild: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  raven: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  threeFaced: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  littleGirl: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  villager: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  mayor: { backgroundColor: "#0E1323", resizeMode: "cover", imageScale: 1 },
  detective: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  thief: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  fool: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  jester: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  guardianAngel: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  fallenAngel: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  whiteWolf: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  hangman: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
  noble: { backgroundColor: "#141B30", resizeMode: "cover", imageScale: 1 },
};

ROLE_CARD_META.protector = ROLE_CARD_META.doctor;

const DEFAULT_CARD_META = {
  backgroundColor: "#141B30",
  resizeMode: "cover",
  imageScale: 1,
};

/**
 * Resolves the card image asset for a given role object or role ID string.
 * Pass `{ thumbnail: true }` for compact/grid cards (360x540) to cut decoded
 * bitmap memory by ~75% while keeping full 720x1080 art for hero views.
 * @param {string | object} roleOrId
 * @param {{ thumbnail?: boolean }} [options]
 * @returns {any} require(...) asset source or null
 */
export function getRoleCardAsset(roleOrId, options) {
  if (!roleOrId) return null;
  const roleId = typeof roleOrId === "string" ? roleOrId : roleOrId.id;
  if (!roleId) return null;
  if (options?.thumbnail && ROLE_CARD_THUMBS[roleId]) {
    return ROLE_CARD_THUMBS[roleId];
  }
  return ROLE_CARD_ASSETS[roleId] || null;
}

/**
 * Resolves the display metadata for a given role object or role ID string.
 * @param {string | object} roleOrId
 * @returns {{ backgroundColor: string, resizeMode: string, imageScale: number }}
 */
export function getRoleCardMeta(roleOrId) {
  if (!roleOrId) return DEFAULT_CARD_META;
  const roleId = typeof roleOrId === "string" ? roleOrId : roleOrId.id;
  if (!roleId) return DEFAULT_CARD_META;
  return ROLE_CARD_META[roleId] || DEFAULT_CARD_META;
}
