import "./setup-env.js";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "fs";

import {
  HOW_TO_PLAY_SECTIONS,
  GAME_SETTINGS_GUIDES,
  ROLE_INTERACTIONS,
  SITUATION_INTERACTIONS,
  GUIDE_HUBS,
} from "../src/data/guides/index.js";
import { ALL_ROLES } from "../src/data/roles.js";

function assertBilingualText(obj, fieldName, context = "") {
  assert.ok(obj, `Object must exist in ${context}`);
  assert.ok(
    typeof obj.en === "string" && obj.en.trim().length > 0,
    `English string missing or empty for ${fieldName} in ${context}`
  );
  assert.ok(
    typeof obj.ar === "string" && obj.ar.trim().length > 0,
    `Arabic string missing or empty for ${fieldName} in ${context}`
  );
}

test("GUIDES: Guide Hub entries are complete and bilingual", () => {
  assert.equal(GUIDE_HUBS.length, 3, "Expected 3 guide hub sections");
  for (const hub of GUIDE_HUBS) {
    assert.ok(hub.id, "Hub id required");
    assert.ok(hub.route, "Hub route required");
    assertBilingualText(hub.title, "title", `Hub ${hub.id}`);
    assertBilingualText(hub.subtitle, "subtitle", `Hub ${hub.id}`);
    assertBilingualText(hub.kicker, "kicker", `Hub ${hub.id}`);
  }
});

test("GUIDES: How to Play covers all 8 core game topics bilingually", () => {
  const expectedTopics = [
    "theGame",
    "teams",
    "aRound",
    "voting",
    "theMayor",
    "death",
    "werewolves",
    "infection",
  ];

  assert.equal(HOW_TO_PLAY_SECTIONS.length, 8, "Expected 8 How to Play sections");

  for (const topicId of expectedTopics) {
    const section = HOW_TO_PLAY_SECTIONS.find((s) => s.id === topicId);
    assert.ok(section, `Missing How to Play topic: ${topicId}`);
    assertBilingualText(section.title, "title", `Section ${topicId}`);
    assertBilingualText(section.summary, "summary", `Section ${topicId}`);
    assert.ok(Array.isArray(section.paragraphs) && section.paragraphs.length > 0);
    for (let i = 0; i < section.paragraphs.length; i++) {
      assertBilingualText(section.paragraphs[i], `paragraph[${i}]`, `Section ${topicId}`);
    }
  }
});

test("GUIDES: Game Settings Explained covers all 14 settings bilingually", () => {
  const expectedSettings = [
    "mayorOption",
    "witchVictimInfo",
    "deathRoleReveal",
    "voteTiePolicy",
    "wolvesCanTargetOwnTeam",
    "seerResultAnnouncement",
    "foxResultAnnouncement",
    "bearWarningAnnouncement",
    "mysticWolfRevealAnnouncement",
    "werewolfWinCondition",
    "ravenNapTiming",
    "infectedPriestImportantRoles",
    "potionCounts",
    "discussionTimer",
  ];

  assert.equal(GAME_SETTINGS_GUIDES.length, 14, "Expected 14 settings guides");

  for (const settingId of expectedSettings) {
    const guide = GAME_SETTINGS_GUIDES.find((g) => g.id === settingId);
    assert.ok(guide, `Missing settings guide for ${settingId}`);
    assertBilingualText(guide.title, "title", `Setting ${settingId}`);
    assertBilingualText(guide.whatItDoes, "whatItDoes", `Setting ${settingId}`);
    assertBilingualText(guide.options, "options", `Setting ${settingId}`);
    assertBilingualText(guide.defaultValue, "defaultValue", `Setting ${settingId}`);
    assertBilingualText(guide.whyItExists, "whyItExists", `Setting ${settingId}`);
    if (guide.details) {
      assertBilingualText(guide.details, "details", `Setting ${settingId}`);
    }
  }
});

test("GUIDES: Role Interactions covers every role in roles.js (including Mayor) bilingually", () => {
  // Ensure every role in ALL_ROLES has an entry in ROLE_INTERACTIONS
  for (const role of ALL_ROLES) {
    const entry = ROLE_INTERACTIONS.find((item) => item.roleId === role.id);
    assert.ok(
      entry,
      `Role ${role.id} (${role.names.en}) must have an interactions entry in ROLE_INTERACTIONS`
    );
    assertBilingualText(entry.roleName, "roleName", `Role ${role.id}`);
    assertBilingualText(entry.summary, "summary", `Role ${role.id}`);
    assert.ok(Array.isArray(entry.rules) && entry.rules.length > 0, `Role ${role.id} must have rules`);
    for (let i = 0; i < entry.rules.length; i++) {
      assertBilingualText(entry.rules[i].short, `rules[${i}].short`, `Role ${role.id}`);
      assertBilingualText(entry.rules[i].detail, `rules[${i}].detail`, `Role ${role.id}`);
    }
  }
});

test("GUIDES: Situational Q&A interactions cover common gameplay questions bilingually", () => {
  assert.ok(SITUATION_INTERACTIONS.length >= 7, "Expected at least 7 situation Q&A entries");
  for (const item of SITUATION_INTERACTIONS) {
    assert.ok(item.id, "Situation Q&A must have an id");
    assertBilingualText(item.question, "question", `Situation ${item.id}`);
    assertBilingualText(item.answer, "answer", `Situation ${item.id}`);
  }
});

test("GUIDES: Navigation and MainScreen integration", () => {
  const navCode = fs.readFileSync("src/navigation/RootNavigator.js", "utf8");
  assert.ok(navCode.includes('name="GuideHub"'), "RootNavigator registers GuideHub");
  assert.ok(navCode.includes('name="GuideHowToPlay"'), "RootNavigator registers GuideHowToPlay");
  assert.ok(navCode.includes('name="GuideSettings"'), "RootNavigator registers GuideSettings");
  assert.ok(navCode.includes('name="GuideInteractions"'), "RootNavigator registers GuideInteractions");

  const mainCode = fs.readFileSync("src/screens/MainScreen.js", "utf8");
  assert.ok(mainCode.includes('navigation.navigate("GuideHub")'), "MainScreen navigates to GuideHub");
  assert.ok(mainCode.includes('t("guides")'), "MainScreen uses localized guides title");
});

