// ---------------------------------------------------------------------------
// Central Illuminated Storybook Assets Index
//
// Single registry for all textures, vector ornaments, scenery illustrations,
// storybook icons, crest, and role card artwork.
// Swap any asset file here without changing downstream screens or components.
// ---------------------------------------------------------------------------

import { ROLE_CARD_ASSETS, ROLE_CARD_META } from "../data/roleCards";
import StorybookIcon from "./vectors/StorybookIcons";
import {
  DividerVines,
  DividerMoon,
  DividerPaw,
  CornerFlourish,
  WaxSealMedallion,
  BookmarkRibbonTail,
  TornNoteEdge,
  DropCapFrame,
} from "./vectors/StorybookOrnaments";
import {
  ForestEdge,
  VillageSkyline,
  CrescentMoonScene,
  EmptyVillageVignette,
} from "./vectors/StorybookScenery";

// TODO: replace with final artwork — procedurally generated via scripts/generate-textures.mjs
export const PAPER_TEXTURES = Object.freeze({
  day: require("../../assets/textures/parchment-day.png"),
  night: require("../../assets/textures/indigo-night.png"),
});

// TODO: replace with final artwork — existing crest medallion
export const CREST_ASSET = require("../../assets/werewolf-crest.png");

// TODO: replace with final artwork — untouched 19 role card illustrations (720x1040)
export const ROLE_CARDS = ROLE_CARD_ASSETS;
export const ROLE_CARDS_META = ROLE_CARD_META;

// TODO: replace with final artwork — hand-authored SVG ornaments
export const ORNAMENTS = Object.freeze({
  DividerVines,
  DividerMoon,
  DividerPaw,
  CornerFlourish,
  WaxSealMedallion,
  BookmarkRibbonTail,
  TornNoteEdge,
  DropCapFrame,
});

// TODO: replace with final artwork — hand-authored SVG scenery
export const SCENERY = Object.freeze({
  ForestEdge,
  VillageSkyline,
  CrescentMoonScene,
  EmptyVillageVignette,
});

// TODO: replace with final artwork — hand-authored woodcut SVG icon component
export { StorybookIcon };
