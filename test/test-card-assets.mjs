import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ROLES, getRoleById } from "../src/data/roles.js";
import { ROLE_CARD_ASSETS, ROLE_CARD_SOURCE_FILES, getRoleCardAsset } from "../src/data/roleCards.js";

test("CARD ASSETS: All 18 roles are defined and map exclusively to card assets (no emoji icons)", () => {
  assert.equal(ROLES.length, 18, "Expected exactly 18 roles defined in ROLES");

  const expectedRoleIds = [
    "werewolf",
    "fatherWolf",
    "blackWolf",
    "mysticWolf",
    "seer",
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
    "threeFaced",
    "littleGirl",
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
  }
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
  ];

  for (const filename of expectedFiles) {
    const filePath = path.join(cardsDir, filename);
    assert.ok(fs.existsSync(filePath), `Card file ${filename} must exist in assets/cards`);

    const stat = fs.statSync(filePath);
    assert.ok(stat.size > 10000, `Card file ${filename} should not be empty (size=${stat.size})`);

    // Verify JPEG SOI marker (0xFFD8)
    const buf = fs.readFileSync(filePath);
    assert.equal(buf[0], 0xff, `File ${filename} must start with 0xFF`);
    assert.equal(buf[1], 0xd8, `File ${filename} must start with 0xD8 (JPEG SOI)`);
  }
});
