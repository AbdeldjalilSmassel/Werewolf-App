// ---------------------------------------------------------------------------
// Main Guide Registry & Helpers
// Aggregates How to Play, Game Settings Explained, and Role Interactions.
// ---------------------------------------------------------------------------

import { HOW_TO_PLAY_SECTIONS } from "./howToPlay.js";
import { GAME_SETTINGS_GUIDES } from "./gameSettings.js";
import { ROLE_INTERACTIONS, SITUATION_INTERACTIONS } from "./roleInteractions.js";

export {
  HOW_TO_PLAY_SECTIONS,
  GAME_SETTINGS_GUIDES,
  ROLE_INTERACTIONS,
  SITUATION_INTERACTIONS,
};

export const GUIDE_HUBS = [
  {
    id: "howToPlay",
    route: "GuideHowToPlay",
    icon: "scroll",
    kicker: {
      en: "CORE RULES",
      ar: "القواعد الأساسية",
    },
    title: {
      en: "How to Play",
      ar: "كيفية اللعب",
    },
    subtitle: {
      en: "General rules, round progression, voting, Mayor rules, and victory conditions.",
      ar: "القواعد العامة، تسلسل الجولات، التصويت، قواعد العمدة، وشروط النصر.",
    },
  },
  {
    id: "gameSettings",
    route: "GuideSettings",
    icon: "swords",
    kicker: {
      en: "CUSTOMIZATION",
      ar: "التخصيص والإعدادات",
    },
    title: {
      en: "Game Settings Explained",
      ar: "شرح إعدادات اللعبة",
    },
    subtitle: {
      en: "Detailed explanations of all 14 configurable settings, defaults, and reasons.",
      ar: "شرح تفصيلي لجميع الإعدادات الـ 14 القابلة للتخصيص وقيمها الافتراضية والغرض منها.",
    },
  },
  {
    id: "roleInteractions",
    route: "GuideInteractions",
    icon: "masks",
    kicker: {
      en: "SPECIAL CASES",
      ar: "حالات خاصة",
    },
    title: {
      en: "Role Interactions",
      ar: "تفاعلات الأدوار",
    },
    subtitle: {
      en: "Niche mechanics, edge cases, cross-ability interactions, and common questions.",
      ar: "آليات دقيقة، حالات استثنائية، تفاعلات القدرات المشتركة، وإجابات الأسئلة الشائعة.",
    },
  },
];

export function localizeGuide(field, language = "en") {
  if (!field) return "";
  if (typeof field === "string") return field;
  if (language === "ar" && field.ar) return field.ar;
  if (language === "fr" && field.fr) return field.fr;
  return field.en || field.ar || "";
}

