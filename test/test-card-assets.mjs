import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ROLES, getRoleById } from "../src/data/roles.js";
import {
  ROLE_CARD_ASSETS,
  ROLE_CARD_SOURCE_FILES,
  ARTWORK_ASPECT_RATIO,
  getRoleCardAsset,
  getRoleCardMeta,
} from "../src/data/roleCards.js";

function getJpegDimensions(buf) {
  let offset = 2;
  while (offset < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1];
    const len = buf.readUInt16BE(offset + 2);
    if (marker === 0xc0 || marker === 0xc2) {
      const height = buf.readUInt16BE(offset + 5);
      const width = buf.readUInt16BE(offset + 7);
      return { width, height };
    }
    offset += 2 + len;
  }
  return null;
}

test("CARD ASSETS: All 28 roles are defined and map exclusively to card assets (no emoji icons)", () => {
  assert.equal(ROLES.length, 28, "Expected exactly 28 roles defined in ROLES (including Mayor and Wave 1)");

  const expectedRoleIds = [
    "werewolf",
    "fatherWolf",
    "blackWolf",
    "mysticWolf",
    "fallenAngel",
    "whiteWolf",
    "seer",
    "detective",
    "guardianAngel",
    "doctor",
    "witch",
    "priest",
    "fox",
    "lycan",
    "hunter",
    "cupid",
    "bear",
    "wildChild",
    "raven",
    "fool",
    "hangman",
    "noble",
    "jester",
    "thief",
    "threeFaced",
    "littleGirl",
    "mayor",
    "villager",
  ];

  for (const roleId of expectedRoleIds) {
    const role = getRoleById(roleId);
    assert.ok(role, `Role ${roleId} should exist in ROLES registry`);

    const cardAsset = getRoleCardAsset(roleId);
    assert.ok(cardAsset, `Role ${roleId} should have a mapped card asset`);
    assert.ok(role.card, `Role ${roleId} object should have a .card property attached`);
    assert.equal(role.icon, role.card, `Role ${roleId}.icon should resolve to its card asset`);
    assert.ok(ROLE_CARD_SOURCE_FILES[roleId], `Role ${roleId} should document its source card file`);

    const meta = getRoleCardMeta(roleId);
    assert.ok(meta && meta.backgroundColor, `Role ${roleId} should have presentation metadata with backgroundColor`);
    assert.equal(meta.resizeMode, "cover", `Role ${roleId} metadata should specify cover resizeMode for edge-to-edge full-bleed fit`);
  }

  // Verify Mayor role also maps exclusively to its normalized card asset
  const mayorRole = getRoleById("mayor");
  assert.ok(mayorRole, "Mayor role should exist in role registry");
  assert.ok(mayorRole.card, "Mayor role should have a mapped card asset");
  assert.equal(mayorRole.icon, mayorRole.card, "Mayor role.icon should resolve to its card asset");
  assert.ok(ROLE_CARD_SOURCE_FILES["mayor"], "Mayor should document its source card file");
  const mayorMeta = getRoleCardMeta("mayor");
  assert.ok(mayorMeta && mayorMeta.backgroundColor, "Mayor should have presentation metadata");
});

test("CARD ASSETS: Every normalized card file exists in assets/cards with valid JPEG header", () => {
  const cardsDir = path.resolve("assets/cards");
  assert.ok(fs.existsSync(cardsDir), "assets/cards directory must exist");

  const expectedFiles = [
    "werewolf.jpg",
    "father-wolf.jpg",
    "black-wolf.jpg",
    "mystic-wolf.jpg",
    "seer.jpg",
    "doctor.jpg",
    "witch.jpg",
    "priest.jpg",
    "fox.jpg",
    "lycan.jpg",
    "hunter.jpg",
    "cupid.jpg",
    "bear.jpg",
    "wild-child.jpg",
    "raven.jpg",
    "three-faced.jpg",
    "little-girl.jpg",
    "villager.jpg",
    "mayor.jpg",
    "detective.jpg",
    "thief.jpg",
    "fool.jpg",
    "jester.jpg",
    "guardian-angel.jpg",
    "fallen-angel.jpg",
    "white-wolf.jpg",
    "hangman.jpg",
    "noble.jpg",
  ];

  for (const filename of expectedFiles) {
    const filePath = path.join(cardsDir, filename);
    assert.ok(fs.existsSync(filePath), `Card file ${filename} must exist in assets/cards`);

    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 10000, `Card file ${filename} should not be empty (size=${stat.size})`);

    // Verify JPEG SOI marker (0xFFD8) and normalized 720x1080 (2:3) dimensions
    const buf = fs.readFileSync(filePath);
    assert.equal(buf[0], 0xff, `File ${filename} must start with 0xFF`);
    assert.equal(buf[1], 0xd8, `File ${filename} must start with 0xD8 (JPEG SOI)`);

    const dims = getJpegDimensions(buf);
    assert.ok(dims, `File ${filename} must have readable JPEG SOF dimensions`);
    assert.equal(dims.width, 720, `File ${filename} width must be normalized to 720px`);
    assert.equal(dims.height, 1080, `File ${filename} height must be normalized to 1080px`);
    assert.ok(
      Math.abs(dims.width / dims.height - ARTWORK_ASPECT_RATIO) < 0.001,
      `File ${filename} aspect ratio must match ARTWORK_ASPECT_RATIO`
    );
  }
});

test("ROLE CARD: Flip animation and artwork sizing verify JS driver, outer press target, and web containment", () => {
  const roleCardSource = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Verify native animation driver is used for locked 60fps UI-thread scaleX flip (avoids Fabric 3D rotateY blanking)
  assert.match(
    roleCardSource,
    /useNativeDriver:\s*true/,
    "RoleCard flip animation must use useNativeDriver: true for smooth 60fps UI-thread scaleX flips"
  );
  assert.doesNotMatch(
    roleCardSource,
    /useNativeDriver:\s*false/,
    "RoleCard must not drop flip animation back to JS thread (useNativeDriver: false)"
  );

  // 2. Verify artwork image sizing avoids absoluteFillObject so PC/Web Image does not crop/zoom
  assert.match(
    roleCardSource,
    /artworkImage:\s*\{\s*width:\s*"100%",\s*height:\s*"100%",\s*\}/,
    "artworkImage must specify explicit width and height 100% without absoluteFillObject"
  );

  // 3. Verify outer container handles press on flippable cards for 100% reliable 2D hit testing
  assert.match(
    roleCardSource,
    /<Pressable[\s\S]*?onPress=\{handleToggleFlip\}[\s\S]*?styles\.pressable/,
    "Outer container on flippable cards must be a Pressable wired to handleToggleFlip"
  );

  // 4. Verify mount animation guard
  assert.match(
    roleCardSource,
    /currentFlippedTargetRef/,
    "RoleCard must guard against redundant on-mount animations using target ref"
  );

  // 5. Verify explicit faceDimensions are passed to card face containers
  assert.match(
    roleCardSource,
    /styles\.flipFaceContainer,\s*faceDimensions/,
    "Front and back face containers must receive explicit faceDimensions to prevent Android Yoga child collapse"
  );

  // 6. Verify backface culling is enabled and back face flips via native scaleX from 0 to 1
  assert.match(
    roleCardSource,
    /backScaleX[\s\S]*?outputRange:\s*\[0,\s*0,\s*1\]/,
    "backScaleX outputRange must start at 0 and scale to 1"
  );
  assert.match(
    roleCardSource,
    /flipFaceContainer:\s*\{[\s\S]*?backfaceVisibility:\s*"hidden"/,
    "flipFaceContainer must have backfaceVisibility: 'hidden' for GPU culling"
  );
  assert.doesNotMatch(
    roleCardSource,
    /flipFaceContainer:\s*\{[^}]*?overflow:\s*"hidden"/,
    "flipFaceContainer must not have overflow: 'hidden' to prevent Android 3D outline clipping"
  );

  // 7. Verify loreBackOuter has 100% dimensions
  assert.match(
    roleCardSource,
    /loreBackOuter:\s*\{[\s\S]*?width:\s*"100%",\s*height:\s*"100%"/,
    "loreBackOuter must specify width: '100%' and height: '100%'"
  );
});

test("ROLE CARD: obsolete 'i' flip-hint icon removed while flippable detail cards and picker info buttons remain intact", () => {
  const roleCardSource = fs.readFileSync(path.resolve("src/components/RoleCard.js"), "utf8");
  const setupSource = fs.readFileSync(path.resolve("src/screens/GameSetupScreen.js"), "utf8");
  const confirmSource = fs.readFileSync(path.resolve("src/screens/DistributionConfirmationScreen.js"), "utf8");
  const rowSource = fs.readFileSync(path.resolve("src/components/RoleQuantityRow.js"), "utf8");
  const setupPlayersSource = fs.readFileSync(path.resolve("src/screens/GameSetupPlayersScreen.js"), "utf8");
  const manualSource = fs.readFileSync(path.resolve("src/screens/ManualRoleAssignmentScreen.js"), "utf8");

  // 1. Flippable RoleCard no longer renders the redundant "i" badge
  assert.doesNotMatch(roleCardSource, /flipHintPill/);
  assert.doesNotMatch(roleCardSource, /showFlipBadge/);
  assert.ok(roleCardSource.includes("handleToggleFlip"), "RoleCard still provides flip toggle handler");
  assert.ok(roleCardSource.includes("statusBadge"), "RoleCard keeps statusBadge slot for non-flipping picker modals");

  // 2. Dead RoleInfoModal wiring removed from screens where tapping flips cards
  assert.doesNotMatch(setupSource, /RoleInfoModal/);
  assert.doesNotMatch(setupSource, /onInfoPress/);
  assert.doesNotMatch(confirmSource, /RoleInfoModal/);

  // 3. Two-column grid & Option 1 lock warning remain intact in RoleQuantityRow
  assert.match(rowSource, /lockedWarning/);
  assert.match(rowSource, /onLockedPress/);
  assert.ok(rowSource.includes("flippable={true}"), "RoleQuantityRow keeps flippable cards");
  assert.ok(rowSource.includes("COLUMN_GAP"), "RoleQuantityRow preserves two-column grid gap");

  // 4. Picker / row info buttons stay intact where tapping does not flip for details
  assert.match(setupPlayersSource, /RoleInfoModal/);
  assert.match(manualSource, /RoleInfoModal/);
});

test("CARD ASSETS: Mayor image exists, is registered, and is not byte-identical to any other card", () => {
  const cardsDir = path.resolve("assets/cards");
  const mayorPath = path.join(cardsDir, "mayor.jpg");
  assert.ok(fs.existsSync(mayorPath), "assets/cards/mayor.jpg must exist");
  assert.ok(ROLE_CARD_ASSETS.mayor, "ROLE_CARD_ASSETS.mayor must be registered");
  assert.equal(getRoleCardMeta("mayor").backgroundColor, "#0E1323", "Mayor card metadata should match its dark gothic palette");

  const hashFile = (filePath) =>
    crypto.createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

  const mayorHash = hashFile(mayorPath);
  const allFiles = fs.readdirSync(cardsDir).filter((f) => !f.startsWith("."));
  assert.ok(allFiles.length >= 28, "Expected all 28 role card files in assets/cards");

  const seenHashes = new Map();
  for (const file of allFiles) {
    const fileHash = hashFile(path.join(cardsDir, file));
    if (file !== "mayor.jpg") {
      assert.notEqual(
        fileHash,
        mayorHash,
        `mayor.jpg must not be byte-identical to ${file}`
      );
    }
    assert.ok(
      !seenHashes.has(fileHash),
      `Duplicate card image detected: ${file} matches ${seenHashes.get(fileHash)}`
    );
    seenHashes.set(fileHash, file);
  }
});
