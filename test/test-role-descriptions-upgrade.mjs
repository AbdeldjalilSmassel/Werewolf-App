import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ROLES,
  ALL_ROLES,
  MAYOR_ROLE,
  getRoleById,
} from "../src/data/roles.js";
import en from "../src/i18n/en.js";
import fr from "../src/i18n/fr.js";
import ar from "../src/i18n/ar.js";
import { getAllPresets } from "../src/game/presets.js";
import { getRoleDefinition } from "../src/game/engine/roleRegistry.js";

const EXPECTED_SHORT_DESCRIPTIONS_EN = {
  werewolf:
    "When night falls, the pack gathers to hunt. Together, the Werewolves choose one player to kill.",
  fatherWolf:
    "The pack's leader holds one dark gift. Within the first two nights, the Alpha Wolf can bring a stranger into the pack.",
  alphaWolf:
    "The pack's leader holds one dark gift. Within the first two nights, the Alpha Wolf can bring a stranger into the pack.",
  blackWolf:
    "Some voices are deadlier than claws. Each night, the Black Wolf steals one player's voice until the next nightfall.",
  mysticWolf:
    "Nothing stays hidden from the Mystic Wolf. Each night, one player's true role is exposed for the whole Village to see.",
  villager:
    "No gift, no secret, only a voice and a vote. The Villager's greatest weapon is a sharp eye for lies.",
  seer:
    "The Seer sees what others only suspect. Each night, one soul is weighed, and the verdict is spoken aloud at dawn.",
  doctor:
    "Each night, the Doctor keeps watch over a single soul, shielding them from attacks aimed at the Doctor's own team.",
  protector:
    "Each night, the Doctor keeps watch over a single soul, shielding them from attacks aimed at the Doctor's own team.",
  witch:
    "Two vials, two fates. The Witch can call back the fallen, or send the living to their grave.",
  bear:
    "The Bear's instincts never lie. On the first night, it senses whether a wolf sleeps beside it, and the whole Village hears the warning.",
  fox:
    "Twice per game, the Fox sniffs out the pack among three neighbors, and the Village learns whether a wolf is near.",
  cupid:
    "Before the first dawn, Cupid binds two hearts as one. When one Lover falls, the other follows.",
  priest:
    "One vial of Holy Water, one judgment. It burns the wolf, but if the Priest is wrong, the Priest falls instead.",
  lycan:
    "Loyal to the Village, yet cursed to look like a wolf. The Seer, the Fox and the Bear all mistake the Lycan for the enemy.",
  hunter:
    "Even in death, the Hunter's aim stays true. With their final breath, they take one player down with them.",
  wildChild:
    "Raised among the Village, but drawn to another's path. If their role model falls, the Wild Child follows the howl of the pack.",
  raven:
    "The Raven brands one soul for the gallows. Each day, a single player is marked, and two extra votes fall upon them.",
  threeFaced:
    "Three masks, one soul. Each night the Three-Faced wears a different face (Doctor, Seer, then Witch) before the cycle begins anew.",
  littleGirl:
    "Curious and reckless, the Little Girl dares to peek while the wolves hunt. She may glimpse the pack, but if they notice her, it is her last mistake.",
  mayor:
    "A leader in hiding, with pure blood in their veins. When the Mayor shows their face, the Village's voice grows stronger.",
};

test("ROLE REGISTRY: All 28 roles are correctly defined with teams and classifications", () => {
  assert.strictEqual(ROLES.length, 28, "ROLES contains all 28 roles including Mayor and Wave 1");
  assert.strictEqual(ALL_ROLES.length, 28, "ALL_ROLES contains all 28 roles including Mayor and Wave 1");

  for (const role of ALL_ROLES) {
    assert.ok(role.id, "Role must have an id");
    assert.ok(role.names?.en, `Role ${role.id} must have English name`);
    assert.ok(role.names?.fr, `Role ${role.id} must have French name`);
    assert.ok(role.names?.ar, `Role ${role.id} must have Arabic name`);

    assert.ok(role.descriptions?.en, `Role ${role.id} must have English short description`);
    assert.ok(role.descriptions?.fr, `Role ${role.id} must have French short description`);
    assert.ok(role.descriptions?.ar, `Role ${role.id} must have Arabic short description`);

    assert.ok(role.detailedDescriptions?.en, `Role ${role.id} must have English detailed description`);
    assert.ok(role.detailedDescriptions?.fr, `Role ${role.id} must have French detailed description`);
    assert.ok(role.detailedDescriptions?.ar, `Role ${role.id} must have Arabic detailed description`);

    assert.ok(role.category, `Role ${role.id} must have a category`);
    assert.ok(role.team, `Role ${role.id} must have a team`);
    assert.ok(role.roleClassification, `Role ${role.id} must have a roleClassification`);
  }
});

test("ROLE REGISTRY: Exact short descriptions match Section 13 source of truth in English", () => {
  for (const [roleId, expectedDesc] of Object.entries(EXPECTED_SHORT_DESCRIPTIONS_EN)) {
    const role = getRoleById(roleId);
    assert.ok(role, `Role ${roleId} must be resolvable via getRoleById`);
    assert.strictEqual(
      role.descriptions.en,
      expectedDesc,
      `Short description for role ${roleId} must match source of truth exactly`
    );
  }
});

test("ROLE RENAMES: Display names are Alpha Wolf and Doctor, while internal IDs are preserved", () => {
  // 1. Alpha Wolf
  const alphaWolf = getRoleById("alphaWolf");
  assert.ok(alphaWolf, "getRoleById('alphaWolf') resolves");
  assert.strictEqual(alphaWolf.names.en, "Alpha Wolf");
  assert.strictEqual(alphaWolf.names.fr, "Loup Alpha");
  assert.ok(
    alphaWolf.names.ar === "الذئب الألفا" || alphaWolf.names.ar === "ذئب ألفا",
    `Arabic name for Alpha Wolf: ${alphaWolf.names.ar}`
  );

  // Backward compatibility alias: getRoleById("fatherWolf")
  const fatherWolfAlias = getRoleById("fatherWolf");
  assert.strictEqual(fatherWolfAlias.id, "fatherWolf");
  assert.strictEqual(fatherWolfAlias.names.en, "Alpha Wolf");
  assert.strictEqual(fatherWolfAlias.names.fr, "Loup Alpha");
  assert.ok(
    fatherWolfAlias.names.ar === "الذئب الألفا" || fatherWolfAlias.names.ar === "ذئب ألفا",
    `Arabic alias for Alpha Wolf: ${fatherWolfAlias.names.ar}`
  );

  // 2. Doctor
  const doctor = getRoleById("doctor");
  assert.ok(doctor, "getRoleById('doctor') resolves");
  assert.strictEqual(doctor.names.en, "Doctor");
  assert.ok(
    doctor.names.fr === "Docteur" || doctor.names.fr === "Médecin",
    `French name for Doctor: ${doctor.names.fr}`
  );
  assert.strictEqual(doctor.names.ar, "الطبيب");

  // Backward compatibility alias: getRoleById("protector")
  const protectorAlias = getRoleById("protector");
  assert.strictEqual(protectorAlias.id, "doctor");
  assert.strictEqual(protectorAlias.names.en, "Doctor");
  assert.ok(
    protectorAlias.names.fr === "Docteur" || protectorAlias.names.fr === "Médecin",
    `French alias for Doctor: ${protectorAlias.names.fr}`
  );
  assert.strictEqual(protectorAlias.names.ar, "الطبيب");

  // 3. Mayor
  const mayor = getRoleById("mayor");
  assert.ok(mayor, "getRoleById('mayor') resolves");
  assert.strictEqual(mayor.names.en, "Mayor");
  assert.strictEqual(mayor.names.fr, "Maire");
  assert.strictEqual(mayor.names.ar, "العمدة");
});

test("ROLE RENAMES: Presets display Alpha Wolf and Doctor", () => {
  const presets = getAllPresets();
  for (const preset of presets) {
    if (preset.roleQuantities?.fatherWolf) {
      assert.ok(
        !preset.descriptions.en.includes("Father Wolf"),
        `Preset ${preset.id} must not refer to Father Wolf in prose`
      );
      assert.ok(
        preset.descriptions.en.includes("Alpha Wolf"),
        `Preset ${preset.id} must refer to Alpha Wolf in prose`
      );
    }
    if (preset.roleQuantities?.doctor) {
      assert.ok(
        !preset.descriptions.en.includes("Protector"),
        `Preset ${preset.id} must not refer to Protector in prose`
      );
      assert.ok(
        preset.descriptions.en.includes("Doctor"),
        `Preset ${preset.id} must refer to Doctor in prose`
      );
    }
  }
});

test("SAVED GAMES COMPATIBILITY: Legacy sessions containing fatherWolf and protector restore cleanly", () => {
  const legacySavedSession = {
    id: "game_legacy_123",
    version: 1,
    assignments: [
      { playerId: "p1", playerName: "Player One", roleId: "fatherWolf", alive: true },
      { playerId: "p2", playerName: "Player Two", roleId: "protector", alive: true },
      { playerId: "p3", playerName: "Player Three", roleId: "seer", alive: true },
      { playerId: "p4", playerName: "Player Four", roleId: "villager", alive: true },
    ],
  };

  for (const assignment of legacySavedSession.assignments) {
    const role = getRoleById(assignment.roleId);
    assert.ok(role, `Role for legacy ID ${assignment.roleId} must resolve`);
    if (assignment.roleId === "fatherWolf") {
      assert.strictEqual(role.names.en, "Alpha Wolf");
    } else if (assignment.roleId === "protector") {
      assert.strictEqual(role.names.en, "Doctor");
    }
  }
});

test("ROLE CARD: Source verification for short description on front and formatted mechanics on back", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. resolveRoleShortDescription and resolveRoleDescription
  assert.ok(
    code.includes("export function resolveRoleShortDescription("),
    "RoleCard exports resolveRoleShortDescription"
  );
  assert.ok(
    code.includes("export function resolveRoleDescription("),
    "RoleCard exports resolveRoleDescription"
  );

  // 2. renderFormattedRoleMechanics with bullet gems and bold headings
  assert.ok(
    code.includes("export function renderFormattedRoleMechanics("),
    "RoleCard exports renderFormattedRoleMechanics"
  );
  assert.ok(
    code.includes("◈"),
    "renderFormattedRoleMechanics includes gothic bullet gem ◈"
  );

  // 3. showShortDescription prop and plaque integration
  assert.ok(
    code.includes("showShortDescription = false"),
    "RoleCard accepts showShortDescription prop"
  );
  assert.ok(
    code.includes("hasShortDescription"),
    "RoleCard calculates hasShortDescription"
  );
  assert.ok(
    code.includes("shortDescContainer"),
    "RoleCard front plaque renders shortDescContainer"
  );

  // 4. Backside calls renderFormattedRoleMechanics inside loreBodyPressable
  assert.ok(
    code.includes("renderFormattedRoleMechanics("),
    "RoleCard back face renders structured mechanics"
  );
});

test("ROLE REVEAL SCREEN: Source verification for flip instruction banner and front short description", () => {
  const code = fs.readFileSync("src/screens/RoleRevealScreen.js", "utf8");

  // 1. RoleCard receives showShortDescription={true} and flippable={true}
  assert.ok(
    code.includes("showShortDescription={true}"),
    "RoleRevealScreen passes showShortDescription={true} to RoleCard"
  );
  assert.ok(
    code.includes("flippable={true}"),
    "RoleRevealScreen passes flippable={true} to RoleCard"
  );

  // 2. Flip instruction banner
  assert.ok(
    code.includes("flipInstructionBanner"),
    "RoleRevealScreen includes flipInstructionBanner"
  );
  assert.ok(
    code.includes("tapCardToReadDetails"),
    "RoleRevealScreen references tapCardToReadDetails key"
  );
  assert.ok(
    code.includes("tapCardToReturnFront"),
    "RoleRevealScreen references tapCardToReturnFront key"
  );

  // 3. Flip state reset on player advance
  assert.ok(
    code.includes("setIsCardFlipped(false)"),
    "RoleRevealScreen resets card flip state on hide / player advance"
  );

  // 4. Localization keys in all 3 languages
  assert.strictEqual(en.tapCardToReadDetails, "Tap the card to read the detailed description.");
  assert.strictEqual(en.tapCardToReturnFront, "Tap the card to return to the front.");

  assert.strictEqual(fr.tapCardToReadDetails, "Touchez la carte pour lire la description détaillée.");
  assert.strictEqual(fr.tapCardToReturnFront, "Touchez la carte pour revenir au recto.");

  assert.strictEqual(ar.tapCardToReadDetails, "المس البطاقة لقراءة الوصف المفصل.");
  assert.strictEqual(ar.tapCardToReturnFront, "المس البطاقة للعودة إلى واجهة البطاقة.");
});

test("LOCALIZATION INTEGRITY: All static t() keys used across src exist in en, fr, and ar", () => {
  const enKeys = new Set(Object.keys(en));
  const frKeys = new Set(Object.keys(fr));
  const arKeys = new Set(Object.keys(ar));

  function scanDir(dir) {
    let files = [];
    for (const item of fs.readdirSync(dir)) {
      const full = dir + "/" + item;
      if (fs.statSync(full).isDirectory()) {
        files = files.concat(scanDir(full));
      } else if (full.endsWith(".js")) {
        files.push(full);
      }
    }
    return files;
  }

  const allFiles = scanDir("src");
  const missingEn = [];
  const missingFr = [];
  const missingAr = [];

  for (const f of allFiles) {
    if (f.includes("/i18n/")) continue;
    const content = fs.readFileSync(f, "utf8");
    const regex = /\bt\(\s*["']([a-zA-Z0-9_-]+)["']/g;
    let m;
    while ((m = regex.exec(content)) !== null) {
      const key = m[1];
      if (!enKeys.has(key) && !missingEn.includes(key)) missingEn.push(key);
      if (!frKeys.has(key) && !missingFr.includes(key)) missingFr.push(key);
      if (!arKeys.has(key) && !missingAr.includes(key)) missingAr.push(key);
    }
  }

  assert.deepStrictEqual(missingEn, [], "Missing keys in EN: " + missingEn.join(", "));
  assert.deepStrictEqual(missingFr, [], "Missing keys in FR: " + missingFr.join(", "));
  assert.deepStrictEqual(missingAr, [], "Missing keys in AR: " + missingAr.join(", "));
});

test("ENGINE ROLE REGISTRY: Alias resolution ensures alphaWolf and protector map correctly", () => {
  const alphaDef = getRoleDefinition("alphaWolf");
  const fatherDef = getRoleDefinition("fatherWolf");
  assert.strictEqual(alphaDef.id, "fatherWolf");
  assert.strictEqual(alphaDef.team, "werewolf");
  assert.strictEqual(alphaDef.voteWeight, 2);
  assert.strictEqual(alphaDef, fatherDef);

  const protectorDef = getRoleDefinition("protector");
  const doctorDef = getRoleDefinition("doctor");
  assert.strictEqual(protectorDef.id, "doctor");
  assert.strictEqual(protectorDef.team, "village");
  assert.strictEqual(protectorDef.nightAction?.actionType, "doctor_protect");
  assert.strictEqual(protectorDef, doctorDef);
});
