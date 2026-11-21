// ---------------------------------------------------------------------------
// Standardized Role Card Assets & Resolution
//
// Every role in The Werewolf has a dedicated portrait card asset stored in
// assets/cards/, normalized with high-quality bicubic interpolation and
// tailored framing that preserves 100% of every character illustration.
// ---------------------------------------------------------------------------

export const CARD_ASPECT_RATIO = 2 / 3;
export const ARTWORK_ASPECT_RATIO = 720 / 1040;

export const ROLE_CARD_SOURCE_FILES = {
  werewolf: "design-assets/cards/wolf card.jpg",
  fatherWolf: "design-assets/cards/Father wolf.jpg",
  blackWolf: "design-assets/cards/Black Wolf.jpg",
  mysticWolf: "design-assets/cards/mystic wolf.jpg",
  seer: "design-assets/cards/Seer.jpg",
  doctor: "design-assets/cards/Protector.jpg",
  witch: "design-assets/cards/Witch.jpg",
  priest: "design-assets/cards/Priest.jpg",
  fox: "design-assets/cards/fox.jpg",
  lycan: "design-assets/cards/lycan.jpg",
  hunter: "design-assets/cards/Hunter.jpg",
  cupid: "design-assets/cards/Cupid.jpg",
  bear: "design-assets/cards/bear card.jpg",
  wildChild: "design-assets/cards/Wild Child.jpg",
  raven: "design-assets/cards/raven.jpg",
  threeFaced: "design-assets/cards/Three faced.jpg",
  littleGirl: "design-assets/cards/Little Girl.jpg",
  villager: "design-assets/cards/Villager.jpg",
  // TODO: replace with final Mayor artwork (AI-generated dark-gothic placeholder)
  mayor: "assets/cards/mayor.jpg",
};

// TODO: replace with final Mayor artwork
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
};

// Aliases for compatibility with legacy role ids or aliases
ROLE_CARD_ASSETS.protector = ROLE_CARD_ASSETS.doctor;

/**
 * Per-role presentation metadata to ensure each card's inner viewport
 * matches the artwork's edge palette and renders the full illustration cleanly.
 */
export const ROLE_CARD_META = {
  werewolf: { backgroundColor: "#1B1F30", resizeMode: "contain", imageScale: 1 },
  fatherWolf: { backgroundColor: "#0E111A", resizeMode: "contain", imageScale: 1 },
  blackWolf: { backgroundColor: "#0B0812", resizeMode: "contain", imageScale: 1 },
  mysticWolf: { backgroundColor: "#0B151E", resizeMode: "contain", imageScale: 1 },
  seer: { backgroundColor: "#222227", resizeMode: "contain", imageScale: 1 },
  doctor: { backgroundColor: "#DCE4E2", resizeMode: "contain", imageScale: 1 },
  witch: { backgroundColor: "#141D26", resizeMode: "contain", imageScale: 1 },
  priest: { backgroundColor: "#5C6828", resizeMode: "contain", imageScale: 1 },
  fox: { backgroundColor: "#28210D", resizeMode: "contain", imageScale: 1 },
  lycan: { backgroundColor: "#FFFFFF", resizeMode: "contain", imageScale: 1 },
  hunter: { backgroundColor: "#2C353C", resizeMode: "contain", imageScale: 1 },
  cupid: { backgroundColor: "#26181A", resizeMode: "contain", imageScale: 1 },
  bear: { backgroundColor: "#111A21", resizeMode: "contain", imageScale: 1 },
  wildChild: { backgroundColor: "#465828", resizeMode: "contain", imageScale: 1 },
  raven: { backgroundColor: "#121D27", resizeMode: "contain", imageScale: 1 },
  threeFaced: { backgroundColor: "#6E140E", resizeMode: "contain", imageScale: 1 },
  littleGirl: { backgroundColor: "#3D2B1F", resizeMode: "contain", imageScale: 1 },
  villager: { backgroundColor: "#3A506B", resizeMode: "contain", imageScale: 1 },
  mayor: { backgroundColor: "#0E1323", resizeMode: "contain", imageScale: 1 },
};

ROLE_CARD_META.protector = ROLE_CARD_META.doctor;

const DEFAULT_CARD_META = {
  backgroundColor: "#0E1323",
  resizeMode: "contain",
  imageScale: 1,
};

/**
 * Resolves the card image asset for a given role object or role ID string.
 * @param {string | object} roleOrId
 * @returns {any} require(...) asset source or null
 */
export function getRoleCardAsset(roleOrId) {
  if (!roleOrId) return null;
  const roleId = typeof roleOrId === "string" ? roleOrId : roleOrId.id;
  if (!roleId) return null;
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
