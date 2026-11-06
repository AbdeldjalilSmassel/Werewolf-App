import { CONFIGURABLE_ROLES, FALLBACK_ROLE } from '../data/roles.js';

// Fisher-Yates shuffle. Returns a new array; never mutates the input,
// so callers can trust the original pool/order is untouched.
export function shuffle(array) {
  const result = array.slice();
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}

// Expands a { roleId: quantity } map into a flat array of role ids —
// `quantity` copies of each configured role — then fills every
// remaining slot (up to playerCount) with the fallback role
// (Villager). The same role id naturally appears multiple times when
// its quantity is greater than 1; no per-instance identifiers are
// ever created.
export function buildRolePool(roleQuantities, playerCount) {
  const pool = [];

  CONFIGURABLE_ROLES.forEach((role) => {
    const quantity = Math.max(0, Math.floor((roleQuantities && roleQuantities[role.id]) || 0));
    for (let i = 0; i < quantity; i += 1) {
      pool.push(role.id);
    }
  });

  if (roleQuantities && roleQuantities.mayor > 0) {
    const mayorQuantity = Math.max(0, Math.floor(roleQuantities.mayor || 0));
    for (let i = 0; i < mayorQuantity; i += 1) {
      pool.push("mayor");
    }
  }

  const remaining = playerCount - pool.length;
  if (remaining > 0 && FALLBACK_ROLE) {
    for (let i = 0; i < remaining; i += 1) {
      pool.push(FALLBACK_ROLE.id);
    }
  }

  return pool;
}

// Produces the final, randomized, per-player role assignment: an
// array of length `playerCount`, each entry a role id. Deliberately
// free of any React/React Native import so it can be unit-tested (and
// debugged) completely independently of the UI layer.
export function generateDistribution(roleQuantities, playerCount) {
  const pool = buildRolePool(roleQuantities, playerCount);
  return shuffle(pool);
}

// Total number of role instances the user has explicitly configured
// (i.e. excluding the auto-filled Villagers).
export function countAssignedRoles(roleQuantities) {
  let count = CONFIGURABLE_ROLES.reduce((sum, role) => {
    const quantity = Math.max(0, Math.floor((roleQuantities && roleQuantities[role.id]) || 0));
    return sum + quantity;
  }, 0);
  if (roleQuantities && roleQuantities.mayor) {
    count += Math.max(0, Math.floor(roleQuantities.mayor || 0));
  }
  return count;
}
