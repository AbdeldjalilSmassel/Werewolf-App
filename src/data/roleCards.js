// ---------------------------------------------------------------------------
// Standardized Role Card Assets & Resolution
//
// Every role in The Werewolf has a standardized 2:3 portrait card asset
// stored in assets/cards/, normalized to 720x1080 with high-quality bicubic
// interpolation and contain-style framing preserving 100% of the artwork.
// ---------------------------------------------------------------------------

export const CARD_ASPECT_RATIO = 2 / 3;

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
  raven: "design-assets/cards/Raven.jpg",
  threeFaced: "design-assets/cards/Three faced.jpg",
  littleGirl: "design-assets/cards/Little Girl.jpg",
  villager: "design-assets/cards/Villager.jpg",
};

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
};

// Aliases for compatibility with legacy role ids or aliases
ROLE_CARD_ASSETS.protector = ROLE_CARD_ASSETS.doctor;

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
