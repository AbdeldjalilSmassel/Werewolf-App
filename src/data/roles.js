// ---------------------------------------------------------------------------
// Centralized role data.
//
// IMPORTANT DESIGN NOTE (multiple instances of the same role):
// A role is defined here EXACTLY ONCE, no matter how many copies of it
// will exist in a given game. "How many Seers this game has" is a
// per-game *configuration* concern (see GameContext's roleQuantities
// map, shaped like { seer: 2, doctor: 1, ... }) and a *distribution*
// concern (see game/distribution.js, which expands quantities into a
// flat pool of role ids before shuffling). Nothing here ever needs — or
// should ever create — duplicate definitions like "seer_1"/"seer_2".
// A player who receives any Seer instance simply sees "Seer".
//
// Adding a brand-new role later means adding one object to the ROLES
// array below (see requirement 22/23 in the product spec). No other
// file needs to change: categories, quantity UI, info modal, and the
// distribution pool are all derived from this array.
// ---------------------------------------------------------------------------

import { ROLE_CARD_ASSETS } from "./roleCards.js";

export const CATEGORIES = {
  WEREWOLF: "werewolf",
  VILLAGE: "village",
  NEUTRAL: "neutral",
};

export const CATEGORY_ORDER = [
  CATEGORIES.WEREWOLF,
  CATEGORIES.VILLAGE,
  CATEGORIES.NEUTRAL,
];

export const ABILITIES = {
  WOLF_KILL: { id: "wolfKill", icon: "wolf", limited: false },
  FATHER_WOLF_INFECTION: {
    id: "fatherWolfInfection",
    icon: "blood",
    limited: true,
    maxUses: 2,
  },
  BLACK_WOLF_SILENCE: { id: "blackWolfSilence", icon: "mute", limited: false },
  MYSTIC_INVESTIGATION: {
    id: "mysticInvestigation",
    icon: "eye",
    limited: false,
  },
  SEER_INVESTIGATION: { id: "seerInvestigation", icon: "eye", limited: false },
  PROTECT: { id: "protect", icon: "shield", limited: false },
  WITCH_HEAL: {
    id: "witchHeal",
    icon: "potion",
    limited: true,
    setupKey: "witchHealingPotions",
  },
  WITCH_POISON: {
    id: "witchPoison",
    icon: "skull",
    limited: true,
    setupKey: "witchPoisonPotions",
  },
  HUNTER_SHOT: { id: "hunterShot", icon: "bow", limited: false },
  CUPID_LINK: { id: "cupidLink", icon: "heart", limited: false },
  BEAR_WARNING: { id: "bearWarning", icon: "warning", limited: true, maxUses: 1 },
  WILD_CHILD_FATHER: { id: "wildChildFather", icon: "user", limited: false },
  RAVEN_VOTE: { id: "ravenVote", icon: "scroll", limited: false },
  PRIEST_HOLY_WATER: {
    id: "priestHolyWater",
    icon: "potion",
    limited: true,
    maxUses: 1,
  },
  FOX_INVESTIGATION: {
    id: "foxInvestigation",
    icon: "eye",
    limited: true,
    maxUses: 2,
  },
};

export const ABILITY_DEFINITIONS = {
  wolfKill: {
    names: {
      en: "Werewolf attack",
      fr: "Attaque des loups",
      ar: "هجوم المستذئبين",
    },
  },
  fatherWolfInfection: {
    names: { en: "Infections", fr: "Infections", ar: "العدوى" },
  },
  blackWolfSilence: { names: { en: "Silence", fr: "Silence", ar: "الإسكات" } },
  mysticInvestigation: {
    names: {
      en: "Exact role investigation",
      fr: "Enquête sur le rôle exact",
      ar: "معرفة الدور الحقيقي",
    },
  },
  seerInvestigation: {
    names: {
      en: "Team investigation",
      fr: "Enquête d’équipe",
      ar: "معرفة الفريق",
    },
  },
  protect: { names: { en: "Protection", fr: "Protection", ar: "الحماية" } },
  witchHeal: {
    names: { en: "Healing Potions", fr: "Potions de soin", ar: "جرعات الشفاء" },
  },
  witchPoison: {
    names: { en: "Poison Potions", fr: "Potions de poison", ar: "جرعات السم" },
  },
  hunterShot: {
    names: { en: "Hunter shot", fr: "Tir du chasseur", ar: "طلقة الصياد" },
  },
  cupidLink: { names: { en: "Lovers", fr: "Amoureux", ar: "العاشقان" } },
  bearWarning: {
    names: { en: "Danger warning", fr: "Alerte de danger", ar: "تحذير الخطر" },
  },
  wildChildFather: {
    names: { en: "Choose a father", fr: "Choisir un père", ar: "اختيار أب" },
  },
  ravenVote: {
    names: {
      en: "Two extra votes",
      fr: "Deux votes supplémentaires",
      ar: "صوتان إضافيان",
    },
  },
  priestHolyWater: {
    names: { en: "Holy Water", fr: "Eau bénite", ar: "الماء المقدس" },
  },
  foxInvestigation: {
    names: {
      en: "Fox investigations",
      fr: "Enquêtes du Renard",
      ar: "تحقيقات الثعلب",
    },
  },
};

const text = (en, fr, ar) => ({ en, fr, ar });
const role = (
  id,
  category,
  icon,
  names,
  short,
  detailed,
  abilities = [],
  options = {},
) => {
  // Keep the registry tolerant of the original five-data-argument calls:
  // role(..., short, abilities[, options]). Without this normalization,
  // abilities are interpreted as detailed text and disappear from state.
  const missingDetailedDescription = Array.isArray(detailed);
  const resolvedOptions =
    missingDetailedDescription && !Array.isArray(abilities)
      ? abilities
      : options;
  const resolvedAbilities = missingDetailedDescription
    ? Array.isArray(detailed)
      ? detailed
      : []
    : abilities;
  const resolvedDetailed = missingDetailedDescription ? short : detailed;

  return {
    id,
    category,
    icon: ROLE_CARD_ASSETS[id] || icon,
    card: ROLE_CARD_ASSETS[id] || null,
    names,
    classification: resolvedOptions.classification || null,
    descriptions: short,
    detailedDescriptions: resolvedDetailed,
    abilities: resolvedAbilities,
    isFallback: !!resolvedOptions.isFallback,
    meta: resolvedOptions,
  };
};

export const WEREWOLF_ICON = ROLE_CARD_ASSETS.werewolf;
export const SEER_ICON = ROLE_CARD_ASSETS.seer;
export const PROTECTOR_ICON = ROLE_CARD_ASSETS.doctor;
export const WITCH_ICON = ROLE_CARD_ASSETS.witch;
export const HUNTER_ICON = ROLE_CARD_ASSETS.hunter;
export const CUPID_ICON = ROLE_CARD_ASSETS.cupid;

export const ROLES = [
  role(
    "werewolf",
    CATEGORIES.WEREWOLF,
    WEREWOLF_ICON,
    text("Werewolf", "Loup-garou", "مستذئب"),
    text(
      "The Werewolves collectively choose one player to kill each night.",
      "Chaque nuit, les loups-garous choisissent ensemble un joueur à tuer.",
      "كل ليلة، يختار المستذئبون لاعبًا واحدًا لقتله.",
    ),
    [ABILITIES.WOLF_KILL],
  ),
  role(
    "fatherWolf",
    CATEGORIES.WEREWOLF,
    "🐺🧬",
    text("Father Wolf", "Père des loups", "أبو المستذئبين"),
    text(
      "During Night 1 and Night 2, infect one Village or Neutral player per night. The infected player joins the Werewolf team but appears as Village to the Seer and Fox.",
      "Pendant les nuits 1 et 2, infectez un joueur Village ou Neutre par nuit. Le joueur infecté rejoint les loups mais apparaît Village au Voyant et au Renard.",
      "في الليلة الأولى والثانية، أصب لاعبًا من القرية أو المحايدين كل ليلة. ينضم المصاب إلى فريق المستذئبين لكنه يظهر كقروي للعرافة والثعلب.",
    ),
    [ABILITIES.FATHER_WOLF_INFECTION],
  ),
  role(
    "blackWolf",
    CATEGORIES.WEREWOLF,
    "🐺🖤",
    text("Black Wolf", "Loup noir", "المستذئب الأسود"),
    text(
      "Each night, optionally silence one player for the following day.",
      "Chaque nuit, réduisez éventuellement un joueur au silence pour le jour suivant.",
      "كل ليلة، يمكنك إسكات لاعب واحد لليوم التالي.",
    ),
    [ABILITIES.BLACK_WOLF_SILENCE],
  ),
  role(
    "mysticWolf",
    CATEGORIES.WEREWOLF,
    "🐺🔮",
    text("Mystic Wolf", "Loup mystique", "المستذئب الغامض"),
    text(
      "Each night, investigate one player and learn their exact role.",
      "Chaque nuit, découvrez le rôle exact d’un joueur.",
      "كل ليلة، اكتشف الدور الحقيقي للاعب واحد.",
    ),
    [ABILITIES.MYSTIC_INVESTIGATION],
  ),
  role(
    "seer",
    CATEGORIES.VILLAGE,
    SEER_ICON,
    text("Seer", "Voyant", "العرافة"),
    text(
      "Each night, learn whether one player is Village or Werewolf. Infected Wolves appear as Village; Lycans appear as Werewolf.",
      "Chaque nuit, découvrez si un joueur est Village ou Loup-garou. Un Loup infecté apparaît Village ; le Lycan apparaît Loup-garou.",
      "كل ليلة، اعرف هل اللاعب من القرية أو المستذئبين. يظهر المستذئب المصاب كقروي، ويظهر الليكان كمستذئب.",
    ),
    [ABILITIES.SEER_INVESTIGATION],
  ),
  role(
    "doctor",
    CATEGORIES.VILLAGE,
    PROTECTOR_ICON,
    text("Protector", "Protecteur", "الحامي"),
    text(
      "Protect one living player from Werewolf attacks each night. You may protect yourself, but not the same player on consecutive nights.",
      "Protégez un joueur vivant des attaques des loups chaque nuit. Vous pouvez vous protéger, mais pas le même joueur deux nuits de suite.",
      "احمِ لاعبًا حيًا من هجمات المستذئبين كل ليلة. يمكنك حماية نفسك، لكن لا تحمِ اللاعب نفسه ليلتين متتاليتين.",
    ),
    [ABILITIES.PROTECT],
    { aliases: ["Doctor", "Salvator"] },
  ),
  role(
    "witch",
    CATEGORIES.VILLAGE,
    WITCH_ICON,
    text("Witch", "Sorcière", "الساحرة"),
    text(
      "Use healing and poison potions independently. Healing saves the Werewolves’ victim; poison kills one player. Both may be used in one night, but only one poison per night.",
      "Utilisez séparément les potions de soin et de poison. Le soin sauve la victime des loups ; le poison tue un joueur. Les deux peuvent être utilisés la même nuit, mais un seul poison par nuit.",
      "استخدمي جرعات الشفاء والسم بشكل مستقل. الشفاء ينقذ ضحية المستذئبين والسم يقتل لاعبًا. يمكن استخدامهما في الليلة نفسها، لكن سم واحد فقط كل ليلة.",
    ),
    [ABILITIES.WITCH_HEAL, ABILITIES.WITCH_POISON],
  ),
  role(
    "priest",
    CATEGORIES.VILLAGE,
    "✝️",
    text("Priest", "Prêtre", "الكاهن"),
    text(
      "Once per game, throw Holy Water at one player. Werewolves die; a Village target kills the Priest instead. Neutral interaction is undefined.",
      "Une fois par partie, lancez de l’eau bénite sur un joueur. Un Loup-garou meurt ; contre un Village, le Prêtre meurt. L’interaction Neutre reste indéfinie.",
      "مرة واحدة في اللعبة، ارْمِ الماء المقدس على لاعب. يموت المستذئب، أما إذا كان من القرية فيموت الكاهن. تفاعل المحايدين غير محدد.",
    ),
    [ABILITIES.PRIEST_HOLY_WATER],
  ),
  role(
    "fox",
    CATEGORIES.VILLAGE,
    "🦊",
    text("Fox", "Renard", "الثعلب"),
    text(
      "On up to two nights, inspect three consecutive players. Learn whether at least one is a Werewolf; detecting one ends the ability. Infected Wolves appear Village.",
      "Pendant deux nuits maximum, inspectez trois joueurs consécutifs. Découvrez si l’un est Loup-garou ; en trouver un met fin au pouvoir. Un Loup infecté apparaît Village.",
      "في ليلتين كحد أقصى، افحص ثلاثة لاعبين متجاورين. اعرف هل بينهم مستذئب؛ اكتشافه ينهي القدرة. يظهر المستذئب المصاب كقروي.",
    ),
    [ABILITIES.FOX_INVESTIGATION],
  ),
  role(
    "lycan",
    CATEGORIES.VILLAGE,
    "🐺🧬",
    text("Lycan", "Lycan", "الليكان"),
    text(
      "A Village role with no active ability. Investigative abilities see the Lycan as Werewolf.",
      "Un rôle Village sans pouvoir actif. Les pouvoirs d’enquête voient le Lycan comme Loup-garou.",
      "دور قروي بلا قدرة نشطة. تراه قدرات الاستطلاع كمستذئب.",
    ),
    [],
  ),
  role(
    "hunter",
    CATEGORIES.VILLAGE,
    HUNTER_ICON,
    text("Hunter", "Chasseur", "الصياد"),
    text(
      "Whenever eliminated, immediately choose another living player to kill.",
      "Lorsqu’il est éliminé, choisissez immédiatement un autre joueur vivant à tuer.",
      "عند إقصائه، يختار فورًا لاعبًا حيًا آخر لقتله.",
    ),
    [ABILITIES.HUNTER_SHOT],
  ),
  role(
    "cupid",
    CATEGORIES.VILLAGE,
    CUPID_ICON,
    text("Cupid", "Cupidon", "كيوبيد"),
    text(
      "On Night 1, link two players as Lovers. They know they are connected but not each other’s identities; if one dies, the other dies.",
      "La première nuit, liez deux joueurs comme Amoureux. Ils savent être liés sans connaître l’identité de l’autre ; si l’un meurt, l’autre meurt.",
      "في الليلة الأولى، اربط لاعبين كعاشقين. يعرفان أنهما مرتبطان دون معرفة هوية الآخر؛ إذا مات أحدهما مات الآخر.",
    ),
    [ABILITIES.CUPID_LINK],
  ),
  role(
    "bear",
    CATEGORIES.VILLAGE,
    "🐻",
    text("Bear", "Ours", "الدب"),
    text(
      "On Night 1, privately learn whether a neighboring player is a Werewolf.",
      "La première nuit, découvrez en privé si un voisin est Loup-garou.",
      "في الليلة الأولى، اعرف سرًا هل أحد جيرانك مستذئب.",
    ),
    [ABILITIES.BEAR_WARNING],
  ),
  role(
    "wildChild",
    CATEGORIES.VILLAGE,
    "🧒",
    text("Wild Child", "Enfant sauvage", "الطفل المتوحش"),
    text(
      "On Night 1, choose a Village father. If that father dies or is voted out, become Werewolf.",
      "La première nuit, choisissez un père Village. S’il meurt ou est éliminé par vote, devenez Loup-garou.",
      "في الليلة الأولى، اختر أبًا من القرية. إذا مات أو أُقصي بالتصويت، تصبح مستذئبًا.",
    ),
    [ABILITIES.WILD_CHILD_FATHER],
  ),
  role(
    "raven",
    CATEGORIES.VILLAGE,
    "🐦",
    text("Raven", "Corbeau", "الغراب"),
    text(
      "At the end of each day, choose a player who receives two additional votes in the next village vote.",
      "À la fin de chaque jour, choisissez un joueur qui recevra deux voix supplémentaires au vote suivant.",
      "في نهاية كل يوم، اختر لاعبًا يحصل على صوتين إضافيين في تصويت القرية التالي.",
    ),
    [ABILITIES.RAVEN_VOTE],
  ),
  role(
    "threeFaced",
    CATEGORIES.VILLAGE,
    "🎭",
    text("Three-Faced", "Trois visages", "ثلاثي الوجوه"),
    text(
      "Repeating cycle: Doctor, Seer, Witch, then repeat. Each ability follows its normal rules.",
      "Cycle répété : Protecteur, Voyant, Sorcière, puis recommencez. Chaque pouvoir suit ses règles normales.",
      "دورة متكررة: الحامي، العرافة، الساحرة، ثم تعاد. كل قدرة تتبع قواعدها المعتادة.",
    ),
    [ABILITIES.PROTECT, ABILITIES.SEER_INVESTIGATION, ABILITIES.WITCH_HEAL],
  ),
  role(
    "littleGirl",
    CATEGORIES.VILLAGE,
    "👧",
    text("Little Girl", "Petite fille", "الفتاة الصغيرة"),
    text(
      "A physical-only role: during the Werewolves’ night, she may secretly open her eyes. If caught, she dies; this does not replace the Werewolves’ kill.",
      "Rôle physique uniquement : pendant la nuit des loups, elle peut ouvrir discrètement les yeux. Si elle est repérée, elle meurt sans remplacer le meurtre des loups.",
      "دور جسدي فقط: أثناء ليلة المستذئبين، يمكنها فتح عينيها سرًا. إذا اكتُشفت تموت، ولا يستبدل موتها قتل المستذئبين.",
    ),
    [],
  ),
  role(
    "villager",
    CATEGORIES.VILLAGE,
    "👨‍🌾",
    text("Villager", "Villageois", "قروي"),
    text(
      "A simple Villager with no special ability.",
      "Un Villageois simple sans pouvoir spécial.",
      "قروي بسيط بلا قدرة خاصة.",
    ),
    [],
    { isFallback: true },
  ),
];

export const FALLBACK_ROLE = ROLES.find((role) => role.isFallback) || null;

export const MAYOR_ROLE = role(
  "mayor",
  CATEGORIES.VILLAGE,
  "👑",
  text("Mayor", "Maire", "العمدة"),
  text(
    "A leader in hiding, with pure blood in their veins. When the Mayor shows their face, the Village's voice grows stronger.",
    "Un dirigeant caché, au sang pur dans les veines. Lorsque le Maire révèle son visage, la voix du Village devient plus forte.",
    "قائد متخفٍ يحمل دمًا نقيًا في عروقه. عندما يكشف العمدة عن وجهه، يصبح صوت القرية أقوى.",
  ),
  text(
    "You are a member of the Village.\n- Before revealing: You are a regular Villager and can be killed like one.\n- Reveal: You may show your card to everyone. You are the only role allowed to do this.\n- After revealing: You have three votes.\n- Infection: You are immune to the Alpha Wolf's infection.\n- Succession: If you die, there is no successor.\n- If infected: You cannot be infected.",
    "Vous êtes un membre du Village.\n- Avant la révélation : Vous êtes un Villageois ordinaire et pouvez être tué comme tel.\n- Révélation : Vous pouvez montrer votre carte à tous. Vous êtes le seul rôle autorisé à le faire.\n- Après révélation : Vous disposez de trois voix.\n- Infection : Vous êtes immunisé contre l'infection du Loup Alpha.\n- Succession : Si vous mourez, il n'y a pas de successeur.\n- Si infecté : Vous ne pouvez pas être infecté.",
    "أنت فرد من القرية.\n- قبل الكشف: أنت قروي عادي ويمكن قتلك كأي قروي.\n- الكشف: يمكنك إظهار بطاقتك للجميع. أنت الدور الوحيد المسموح له بذلك.\n- بعد الكشف: تمتلك ثلاثة أصوات.\n- العدوى: أنت محصن ضد عدوى ذئب ألفا.\n- الخلافة: إذا مت، لا يوجد خليفة لك.\n- إذا أصبت: لا يمكن أن تصاب بالعدوى.",
  ),
  [],
  {
    classification: text(
      "The Pure Blood",
      "Le Sang Pur",
      "الدم النقي",
    ),
    aliases: ["mayor", "Mayor"],
  },
);

export const ALL_ROLES = [...ROLES, MAYOR_ROLE];

// Roles the user can explicitly set a quantity for in Game Setup.
export const CONFIGURABLE_ROLES = ROLES.filter((role) => !role.isFallback);

export function getRoleById(id) {
  const direct = ROLES.find((role) => role.id === id);
  if (direct) return direct;
  if (id === "mayor" || id === "Mayor") return MAYOR_ROLE;
  const normalized = String(id).toLowerCase();
  return (
    ROLES.find(
      (role) =>
        role.id.toLowerCase() === normalized ||
        role.meta?.aliases?.some((a) => a.toLowerCase() === normalized),
    ) || (MAYOR_ROLE.id.toLowerCase() === normalized ? MAYOR_ROLE : null)
  );
}

export function getRolesByCategory(category) {
  return ROLES.filter((role) => role.category === category);
}

// Investigative visibility is deliberately different from the target's
// actual role/team. This keeps Lycan and Infected Wolf behavior distinct.
export function getSeerOrFoxTeam(roleId, { infected = false } = {}) {
  if (infected) return CATEGORIES.VILLAGE;
  if (roleId === "lycan") return CATEGORIES.WEREWOLF;
  return getRoleById(roleId)?.category || CATEGORIES.VILLAGE;
}

export function canFatherWolfInfect(roleId) {
  return getRoleById(roleId)?.category !== CATEGORIES.WEREWOLF;
}

export function getMysticWolfRole(roleId) {
  return getRoleById(roleId);
}

export function getPriestOutcome(roleId) {
  const target = getRoleById(roleId);
  if (!target || target.category === CATEGORIES.NEUTRAL) return "undefined";
  return target.category === CATEGORIES.WEREWOLF ? "targetDies" : "priestDies";
}
