// ---------------------------------------------------------------------------
// Role card assets mapping.
// Provides deterministic mapping between role IDs and their card assets.
// ---------------------------------------------------------------------------

export const ROLE_CARD_ASSETS = {
  werewolf: require("../../design-assets/role-cards/werewolf-placeholder.png"),
  fatherWolf: require("../../design-assets/role-cards/father-wolf-placeholder.png"),
  blackWolf: require("../../design-assets/role-cards/black-wolf-placeholder.png"),
  mysticWolf: require("../../design-assets/role-cards/mystic-wolf-placeholder.png"),
  seer: require("../../design-assets/role-cards/seer-placeholder.png"),
  doctor: require("../../design-assets/role-cards/doctor-placeholder.png"),
  protector: require("../../design-assets/role-cards/doctor-placeholder.png"),
  witch: require("../../design-assets/role-cards/witch-placeholder.png"),
  priest: require("../../design-assets/role-cards/priest-placeholder.png"),
  fox: require("../../design-assets/role-cards/fox-placeholder.png"),
  lycan: require("../../design-assets/role-cards/lycan-placeholder.png"),
  hunter: require("../../design-assets/role-cards/hunter-placeholder.png"),
  cupid: require("../../design-assets/role-cards/cupid-placeholder.png"),
  bear: require("../../design-assets/role-cards/bear-placeholder.png"),
  wildChild: require("../../design-assets/role-cards/wild-child-placeholder.png"),
  raven: require("../../design-assets/role-cards/raven-placeholder.png"),
  threeFaced: require("../../design-assets/role-cards/three-faced-placeholder.png"),
  littleGirl: require("../../design-assets/role-cards/little-girl-placeholder.png"),
  villager: require("../../design-assets/role-cards/villager-placeholder.png"),
};

/**
 * Resolves the card image asset for a given role or roleId.
 * Supports string role IDs, role objects with .id, and aliases (doctor/protector).
 */
export function getRoleCardAsset(roleOrId) {
  const roleId = typeof roleOrId === "string" ? roleOrId : roleOrId?.id;
  if (!roleId) return ROLE_CARD_ASSETS.villager || null;
  return ROLE_CARD_ASSETS[roleId] || ROLE_CARD_ASSETS.villager || null;
}
