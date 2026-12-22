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
    maxUses: 1,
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
  THREE_FACED_HEAL: {
    id: "threeFacedHeal",
    icon: "potion",
    limited: true,
    setupKey: "threeFacedHealingPotions",
  },
  THREE_FACED_POISON: {
    id: "threeFacedPoison",
    icon: "skull",
    limited: true,
    setupKey: "threeFacedPoisonPotions",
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
  DETECTIVE_COMPARE: {
    id: "detectiveCompare",
    icon: "eye",
    limited: false,
  },
  THIEF_STEAL: {
    id: "thiefSteal",
    icon: "mask",
    limited: true,
    maxUses: 1,
  },
  GUARDIAN_ANGEL_SHIELD: {
    id: "guardianAngelShield",
    icon: "shield",
    limited: false,
  },
  FALLEN_ANGEL_CURSE: {
    id: "fallenAngelCurse",
    icon: "curse",
    limited: false,
  },
  WHITE_WOLF_KILL: {
    id: "whiteWolfKill",
    icon: "skull",
    limited: true,
    maxUses: 1,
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
  threeFacedHeal: {
    names: {
      en: "Healing Potions (Three-Faced)",
      fr: "Potions de soin (Trois-Visages)",
      ar: "جرعات الشفاء (ثلاثي الوجوه)",
    },
  },
  threeFacedPoison: {
    names: {
      en: "Poison Potions (Three-Faced)",
      fr: "Potions de poison (Trois-Visages)",
      ar: "جرعات السم (ثلاثي الوجوه)",
    },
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
  detectiveCompare: {
    names: {
      en: "Team comparison",
      fr: "Comparaison d'équipes",
      ar: "مقارنة الفريقين",
    },
  },
  thiefSteal: {
    names: {
      en: "Role theft",
      fr: "Vol de rôle",
      ar: "سرقة الدور",
    },
  },
  guardianAngelShield: {
    names: {
      en: "Angelic shield",
      fr: "Bouclier angélique",
      ar: "الدرع الملائكي",
    },
  },
  fallenAngelCurse: {
    names: {
      en: "Fallen curse",
      fr: "Malédiction déchue",
      ar: "اللعنة الساقطة",
    },
  },
  whiteWolfKill: {
    names: {
      en: "Lone wolf strike",
      fr: "Frappe solitaire",
      ar: "ضربة الذئب المنفرد",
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

  const resolvedClassification = resolvedOptions.classification || null;
  const resolvedTeam =
    resolvedOptions.team ||
    (category === CATEGORIES.WEREWOLF
      ? "werewolf"
      : category === CATEGORIES.NEUTRAL
      ? "neutral"
      : "village");

  return {
    id,
    category,
    team: resolvedTeam,
    roleClassification: resolvedClassification,
    emoji: typeof icon === "string" ? icon : resolvedOptions.emoji || null,
    icon: ROLE_CARD_ASSETS[id] || icon,
    card: ROLE_CARD_ASSETS[id] || null,
    names,
    classification: resolvedClassification,
    descriptions: short,
    detailedDescriptions: resolvedDetailed,
    abilities: resolvedAbilities,
    isFallback: !!resolvedOptions.isFallback,
    maxQuantity:
      typeof resolvedOptions.maxQuantity === "number"
        ? resolvedOptions.maxQuantity
        : null,
    physicalOnly: Boolean(resolvedOptions.physicalOnly),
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
      "When night falls, the pack gathers to hunt. Together, the Werewolves choose one player to kill.",
      "À la nuit tombée, la meute se rassemble pour chasser. Ensemble, les loups-garous choisissent un joueur à dévorer.",
      "عندما يحل الليل، يجتمع القطيع للصيد. معًا، يختار المستذئبون لاعبًا واحدًا لقتله."
    ),
    text(
      "You are on the Werewolf team.\n- Each night: The Werewolves secretly choose one player to kill.\n- Goal: Eliminate the Village and any opposing roles before they eliminate your team.",
      "Vous faites partie du camp des Loups-garous.\n- Chaque nuit : Les loups-garous choisissent secrètement un joueur à tuer.\n- Objectif : Éliminer le Village et les rôles adverses avant qu'ils n'éliminent votre équipe.",
      "أنت في فريق المستذئبين.\n- كل ليلة: يختار المستذئبون سرًا لاعبًا واحدًا لقتله.\n- الهدف: القضاء على القرية وأي أدوار معارضة قبل أن يقضوا على فريقك."
    ),
    [ABILITIES.WOLF_KILL],
    {
      classification: text("The Hunting Pack", "La Meute de Chasse", "قطيع الصيد"),
      aliases: ["Werewolf", "werewolf"],
    }
  ),
  role(
    "fatherWolf",
    CATEGORIES.WEREWOLF,
    "🐺🧬",
    text("Alpha Wolf", "Loup Alpha", "ذئب ألفا"),
    text(
      "The pack's leader holds one dark gift. Within the first two nights, the Alpha Wolf can bring a stranger into the pack.",
      "Le chef de la meute possède un sombre don. Au cours des deux premières nuits, le Loup Alpha peut rallier un étranger à la meute.",
      "يحمل قائد القطيع هبة مظلمة واحدة. خلال أول ليلتين، يستطيع ذئب ألفا ضم غريب إلى القطيع."
    ),
    text(
      "You lead the Werewolf team.\n- Infection: Once, on Night 1 or Night 2, infect one Village or Neutral player. Infecting replaces the Werewolves' kill that night.\n- Infected player: Keeps their role and abilities, but joins the Werewolf team. They learn the Werewolves, wake with them, and take part in their decisions. They count as a Werewolf for victory. They cannot be infected again.\n- Protection: If the Doctor protects the target, the infection fails and the ability is still used.\n- Your death: The infection remains active even if you die.\n- Detection: The Seer and Fox see infected players as Werewolves. The Mystic Wolf still discovers their original role.\n- Announcement: When an infection succeeds, the Village is told right away that someone was infected, but not who.",
      "Vous dirigez l'équipe des Loups-garous.\n- Infection : Une fois, la Nuit 1 ou 2, infectez un joueur du Village ou Neutre. L'infection remplace l'attaque des loups cette nuit-là.\n- Joueur infecté : Conserve son rôle et ses pouvoirs, mais rejoint les Loups-garous. Il découvre les loups, s'éveille avec eux et participe à leurs décisions. Il compte comme loup pour la victoire. Il ne peut être infecté à nouveau.\n- Protection : Si le Docteur protège la cible, l'infection échoue et le pouvoir est quand même consommé.\n- Votre mort : L'infection reste active même si vous mourez.\n- Détection : La Voyante et le Renard voient les joueurs infectés comme des Loups-garous. Le Loup Mystique découvre toujours leur rôle d'origine.\n- Annonce : Lorsqu'une infection réussit, le Village apprend immédiatement qu'une personne a été infectée, sans révéler son identité.",
      "أنت تقود فريق المستذئبين.\n- العدوى: مرة واحدة، في الليلة الأولى أو الثانية، تصيب لاعبًا من القرية أو المحايدين. تحل العدوى محل قتل المستذئبين في تلك الليلة.\n- اللاعب المصاب: يحتفظ بدوره وقدراته، لكنه ينضم إلى فريق المستذئبين. يتعرف على المستذئبين، ويستيقظ معهم، ويشارك في قراراتهم. ويُحسب كمستذئب لتحقيق النصر. لا يمكن أن يصاب مرة أخرى.\n- الحماية: إذا حمى الطبيب الهدف، تفشل العدوى وتُستهلك القدرة رغم ذلك.\n- موتك: تبقى العدوى نشطة حتى لو مت.\n- الكشف: ترى العرافة والثعلب اللاعبين المصابين كمستذئبين. بينما يكتشف المستذئب الغامض دورهم الأصلي.\n- الإعلان: عند نجاح العدوى، يُخطر أهل القرية على الفور بإصابة أحد اللاعبين، دون الكشف عن هويته."
    ),
    [ABILITIES.FATHER_WOLF_INFECTION],
    {
      classification: text("Leader of the Pack", "Chef de Meute", "قائد القطيع"),
      aliases: ["Alpha Wolf", "alphaWolf", "Father Wolf", "fatherWolf"],
    }
  ),
  role(
    "blackWolf",
    CATEGORIES.WEREWOLF,
    "🐺🖤",
    text("Black Wolf", "Loup noir", "المستذئب الأسود"),
    text(
      "Some voices are deadlier than claws. Each night, the Black Wolf steals one player's voice until the next nightfall.",
      "Certaines voix sont plus redoutables que des griffes. Chaque nuit, le Loup Noir vole la voix d'un joueur jusqu'au crépuscule suivant.",
      "بعض الأصوات أشد فتكًا من المخالب. كل ليلة، يسلب المستذئب الأسود صوت لاعب واحد حتى حلول الليل التالي."
    ),
    text(
      "You are on the Werewolf team.\n- Each night: Choose one living player to silence. You can target yourself, other Werewolves and infected players, but not the same player two nights in a row.\n- Effect: The narrator announces the silenced player when the Village wakes. For that day, they cannot speak, defend themselves, gesture or give hints. They can still vote and use their abilities. They speak normally again when the next night begins.\n- Protection: The Doctor and the Witch cannot prevent the silence.\n- Death: If the target dies during the night, the silence is irrelevant. If you die, your silence still takes effect, and an existing silence lasts even after your death.",
      "Vous faites partie de l'équipe des Loups-garous.\n- Chaque nuit : Choisissez un joueur vivant à réduire au silence. Vous pouvez vous cibler vous-même, d'autres loups et les infectés, mais pas le même joueur deux nuits d'affilée.\n- Effet : Le narrateur annonce le joueur réduit au silence au réveil du Village. Pour cette journée, il ne peut ni parler, ni se défendre, ni faire de gestes ou d'indices. Il peut toujours voter et utiliser ses pouvoirs. Il reparle normalement à la nuit suivante.\n- Protection : Le Docteur et la Sorcière ne peuvent empêcher le silence.\n- Mort : Si la cible meurt pendant la nuit, le silence devient sans objet. Si vous mourez, votre silence prend effet quand même, et un silence existant perdure après votre mort.",
      "أنت في فريق المستذئبين.\n- كل ليلة: اختر لاعبًا حيًا لإسكاته. يمكنك استهداف نفسك والمستذئبين الآخرين والمصابين، ولكن ليس نفس اللاعب ليلتين متتاليتين.\n- التأثير: يعلن الراوي عن اللاعب المسكَت عند استيقاظ القرية. وطوال ذلك اليوم، لا يمكنه التحدث أو الدفاع عن نفسه أو الإشارة أو التلميح. لا يزال بإمكانه التصويت واستخدام قدراته. يتحدث بشكل طبيعي مرة أخرى عند بدء الليلة التالية.\n- الحماية: لا يستطيع الطبيب والساحرة منع الإسكات.\n- الموت: إذا مات الهدف خلال الليل، يصبح الإسكات غير ذي صلة. إذا مت أنت، يظل إسكاتك نافذ المفعول، ويستمر الإسكات الحالي حتى بعد موتك."
    ),
    [ABILITIES.BLACK_WOLF_SILENCE],
    {
      classification: text("The Silencer", "Le Silencieux", "المُسكت"),
      aliases: ["Black Wolf", "blackWolf"],
    }
  ),
  role(
    "mysticWolf",
    CATEGORIES.WEREWOLF,
    "🐺🔮",
    text("Mystic Wolf", "Loup mystique", "المستذئب الغامض"),
    text(
      "Nothing stays hidden from the Mystic Wolf. Each night, one player's true role is exposed for the whole Village to see.",
      "Rien ne reste caché au Loup Mystique. Chaque nuit, le véritable rôle d'un joueur est révélé aux yeux de tout le Village.",
      "لا شيء يبقى خفيًا عن المستذئب الغامض. كل ليلة، يُكشف الدور الحقيقي لأحد اللاعبين ليراه أهل القرية جميعًا."
    ),
    text(
      "You are on the Werewolf team.\n- Each night: Investigate one living player to discover their exact role. You can investigate yourself, other Werewolves, or the same player on consecutive nights. There is no limit on uses.\n- Result: The role is revealed to the Village the following day, or only to you, depending on the setting.\n- Protection: The Doctor and the Witch cannot prevent the investigation.\n- Death: The investigation succeeds even if the target dies that night.\n- Infected players: You discover their original role, not their allegiance.",
      "Vous faites partie de l'équipe des Loups-garous.\n- Chaque nuit : Enquêtez sur un joueur vivant pour découvrir son rôle exact. Vous pouvez enquêter sur vous-même, d'autres loups ou le même joueur lors de nuits consécutives. Aucune limite d'utilisation.\n- Résultat : Le rôle est révélé au Village le lendemain, ou à vous seul, selon la règle choisie.\n- Protection : Le Docteur et la Sorcière ne peuvent empêcher l'enquête.\n- Mort : L'enquête réussit même si la cible meurt cette nuit-là.\n- Joueurs infectés : Vous découvrez leur rôle d'origine, pas leur allégeance.",
      "أنت في فريق المستذئبين.\n- كل ليلة: استطلع لاعبًا حيًا لاكتشاف دوره الدقيق. يمكنك استطلاع نفسك أو المستذئبين الآخرين أو نفس اللاعب في ليالٍ متتالية. لا يوجد حد للاستخدامات.\n- النتيجة: يُكشف الدور للقرية في اليوم التالي، أو لك وحدك، حسب الإعدادات.\n- الحماية: لا يستطيع الطبيب والساحرة منع الاستطلاع.\n- الموت: ينجح الاستطلاع حتى لو مات الهدف في تلك الليلة.\n- اللاعبون المصابون: تكتشف دورهم الأصلي، وليس ولاءهم."
    ),
    [ABILITIES.MYSTIC_INVESTIGATION],
    {
      classification: text("The Revealer", "Le Révélateur", "الكاشف"),
      aliases: ["Mystic Wolf", "mysticWolf"],
    }
  ),
  role(
    "fallenAngel",
    CATEGORIES.WEREWOLF,
    "🖤",
    text("Fallen Angel", "Ange déchu", "الملاك الساقط"),
    text(
      "Once sworn to protect, now hunting with the pack. Each night, the Fallen Angel curses one soul so no shield or potion can save them.",
      "Autrefois voué à protéger, il chasse désormais avec la meute. Chaque nuit, l'Ange déchu maudit une âme pour qu'aucun bouclier ni potion ne puisse la sauver.",
      "كان يومًا يحمي الأرواح، والآن يصطاد مع القطيع. كل ليلة، يلعن الملاك الساقط روحًا فلا ينقذها درع ولا جرعة."
    ),
    text(
      "You are on the Werewolf team.\n- Each night: Optionally curse one living player (not the same player two nights in a row).\n- Effect: A cursed player cannot be protected or revived by the Doctor, the Witch, or the Guardian Angel's shield that night.\n- Pack: You vote with the Werewolves. Your tiebreak priority sits right after the Mystic Wolf.\n- Origin: You can be added directly in setup, or created when a Guardian Angel shields a real Werewolf.",
      "Vous faites partie du camp des Loups-garous.\n- Chaque nuit : Maudissez éventuellement un joueur vivant (pas le même deux nuits d'affilée).\n- Effet : Un joueur maudit ne peut être protégé ni réanimé par le Docteur, la Sorcière ou le bouclier de l'Ange gardien cette nuit-là.\n- Meute : Vous votez avec les Loups-garous. Votre priorité d'égalité se situe juste après le Loup mystique.\n- Origine : Vous pouvez être ajouté dès la configuration, ou apparaître si un Ange gardien protège un vrai Loup-garou.",
      "أنت في فريق المستذئبين.\n- كل ليلة: يمكنك لعن لاعب حي واحد (وليس نفس اللاعب ليلتين متتاليتين).\n- التأثير: لا يمكن حماية اللاعب الملعون أو إحياؤه بواسطة الطبيب أو الساحرة أو درع الملاك الحارس في تلك الليلة.\n- القطيع: تصوت مع المستذئبين. وتأتي أولويتك في كسر التعادل مباشرة بعد المستذئب الغامض.\n- الأصل: يمكن إضافتك مباشرة في الإعدادات، أو أن تتحول عند حماية الملاك الحارس لمستذئب حقيقي."
    ),
    [ABILITIES.FALLEN_ANGEL_CURSE],
    {
      classification: text("The Cursed Wing", "L'Aile Maudite", "الجناح الملعون"),
      aliases: ["Fallen Angel", "fallenAngel"],
    }
  ),
  role(
    "whiteWolf",
    CATEGORIES.WEREWOLF,
    "🐺",
    text("White Wolf", "Loup blanc", "الذئب الأبيض"),
    text(
      "A lone predator beneath a wolf's coat. It hunts beside the pack, holding one silent strike to stand as the last wolf alive.",
      "Un prédateur solitaire sous le pelage d'un loup. Il chasse avec la meute, gardant une frappe silencieuse pour rester le dernier loup vivant.",
      "مفترس وحيد تحت فرو الذئب. يصطاد مع القطيع، ويدّخر ضربة صامتة واحدة ليبقى الذئب الأخير على قيد الحياة."
    ),
    text(
      "You hunt with the Werewolves, but win only alone.\n- Pack: You vote with the Werewolves and appear as a Werewolf to the Seer, Detective, Fox, and Bear. Your tiebreak priority is lowest among natural wolves (above Infected).\n- Solo strike: Once per game, on any night, you may eliminate one living player (including another Werewolf).\n- Victory: You win alone only if you are the last living Werewolf when the Werewolves win.",
      "Vous chassez avec les Loups-garous, mais gagnez seul.\n- Meute : Vous votez avec les loups et apparaissez comme Loup-garou à la Voyante, au Détective, au Renard et à l'Ours. Votre priorité d'égalité est la plus basse parmi les loups naturels (au-dessus des Infectés).\n- Frappe solitaire : Une fois par partie, n'importe quelle nuit, vous pouvez éliminer un joueur vivant (y compris un autre loup).\n- Victoire : Vous gagnez seul uniquement si vous êtes le dernier Loup-garou vivant lorsque les loups gagnent.",
      "تصطاد مع المستذئبين، لكنك تفوز وحدك فقط.\n- القطيع: تصوت مع المستذئبين وتظهر كمستذئب للعرافة والمحقق والثعلب والدب. أولويتك في كسر التعادل هي الأدنى بين الذئاب الطبيعية (فوق المصابين).\n- الضربة المنفردة: مرة واحدة في اللعبة، في أي ليلة، يمكنك القضاء على لاعب حي واحد (بما في ذلك مستذئب آخر).\n- النصر: تفوز وحدك فقط إذا كنت آخر مستذئب حي عند فوز المستذئبين."
    ),
    [ABILITIES.WHITE_WOLF_KILL],
    {
      classification: text("The Lone Predator", "Le Prédateur Solitaire", "المفترس الوحيد"),
      aliases: ["White Wolf", "whiteWolf"],
    }
  ),
  role(
    "seer",
    CATEGORIES.VILLAGE,
    SEER_ICON,
    text("Seer", "Voyante", "العرافة"),
    text(
      "The Seer sees what others only suspect. Each night, one soul is weighed, and the verdict is spoken aloud at dawn.",
      "La Voyante voit ce que les autres ne font que soupçonner. Chaque nuit, une âme est pesée, et le verdict retentit à l'aube.",
      "ترى العرافة ما لا يشك فيه الآخرون إلا ظنًا. كل ليلة، يُوزن مصير روح واحدة، ويُصدع بالحكم مع بزوغ الفجر."
    ),
    text(
      "You are a member of the Village.\n- Each night: Investigate one living player to learn whether they belong to the Village or the Werewolves. You can investigate yourself, or the same player on consecutive nights. There is no limit on uses.\n- Result: Announced to the Village the following day, or known only to you, depending on the setting.\n- Appearances: Werewolves, infected players and the Lycan appear as Werewolf. Neutral players appear as Village.\n- Protection: The Doctor and the Witch cannot prevent the investigation.\n- Death: The investigation succeeds even if the target dies that night. If you die that night, your result is not announced.\n- If infected: You keep your ability and serve the Werewolf team.",
      "Vous êtes un membre du Village.\n- Chaque nuit : Sondez un joueur vivant pour savoir s'il appartient au Village ou aux Loups-garous. Vous pouvez vous sonder vous-même, ou la même personne plusieurs nuits de suite. Aucune limite d'utilisation.\n- Résultat : Annoncé au Village le lendemain, ou connu de vous seul, selon le paramètre choisi.\n- Apparences : Les Loups-garous, les joueurs infectés et le Lycan apparaissent comme Loups-garous. Les Neutres apparaissent comme Village.\n- Protection : Le Docteur et la Sorcière ne peuvent empêcher l'enquête.\n- Mort : L'enquête réussit même si la cible meurt cette nuit-là. Si vous mourez cette nuit-là, votre résultat n'est pas annoncé.\n- Si infectée : Vous conservez votre pouvoir au service des Loups-garous.",
      "أنت فرد من القرية.\n- كل ليلة: استطلع لاعبًا حيًا لتعلم ما إذا كان ينتمي إلى القرية أم إلى المستذئبين. يمكنك استطلاع نفسك، أو نفس اللاعب في ليالٍ متتالية. لا يوجد حد للاستخدامات.\n- النتيجة: يُعلن للقرية في اليوم التالي، أو يُعرف لك وحدك، حسب الإعدادات.\n- المظاهر: يظهر المستذئبون والمصابون والليكان كمستذئبين. بينما يظهر اللاعبون المحايدون كقرويين.\n- الحماية: لا يستطيع الطبيب والساحرة منع الاستطلاع.\n- الموت: ينجح الاستطلاع حتى لو مات الهدف في تلك الليلة. إذا مت أنت في تلك الليلة، فلن تُعلن نتيجتك.\n- إذا أصبت: تحتفظ بقدرتك وتخدم فريق المستذئبين."
    ),
    [ABILITIES.SEER_INVESTIGATION],
    {
      classification: text("The Watcher", "L'Observatrice", "المراقب"),
      aliases: ["Seer", "seer"],
    }
  ),
  role(
    "detective",
    CATEGORIES.VILLAGE,
    "🕵️",
    text("Detective", "Détective", "المحقق"),
    text(
      "Two suspects, one verdict. Each night, the Detective checks whether two players stand on the same team.",
      "Deux suspects, un seul verdict. Chaque nuit, le Détective vérifie si deux joueurs appartiennent au même camp.",
      "مشتبهان وحكم واحد. كل ليلة، يتحقق المحقق مما إذا كان لاعبان في نفس الفريق."
    ),
    text(
      "You are a member of the Village.\n- Each night: Choose two other living players (you cannot choose yourself). You learn Yes or No: are they on the same team?\n- Appearances: The Lycan and infected players count as Werewolf team. Neutrals follow the pre-game rule.\n- Result: Announced at dawn or shown only to you, depending on the pre-game setting.\n- If infected: You keep your ability and serve the Werewolf team.",
      "Vous êtes un membre du Village.\n- Chaque nuit : Choisissez deux autres joueurs vivants (jamais vous-même). Vous apprenez Oui ou Non : sont-ils dans la même équipe ?\n- Apparences : Le Lycan et les infectés comptent comme Loups-garous. Les Neutres suivent la règle choisie avant la partie.\n- Résultat : Annoncé à l'aube ou connu de vous seul, selon l'option choisie.\n- Si infecté : Vous conservez votre pouvoir au service des Loups-garous.",
      "أنت فرد من القرية.\n- كل ليلة: اختر لاعبين آخرين أحياء (لا يمكنك اختيار نفسك). تعرف نعم أو لا: هل هما في نفس الفريق؟\n- المظاهر: يُحسب الليكان والمصابون ضمن فريق المستذئبين. يتبع المحايدون القاعدة المحددة قبل اللعبة.\n- النتيجة: تُعلن عند الفجر أو تظهر لك وحدك، حسب الإعدادات.\n- إذا أصبت: تحتفظ بقدرتك وتخدم فريق المستذئبين."
    ),
    [ABILITIES.DETECTIVE_COMPARE],
    {
      classification: text("The Investigator", "L'Enquêteur", "المستقصي"),
      aliases: ["Detective", "detective"],
    }
  ),
  role(
    "guardianAngel",
    CATEGORIES.VILLAGE,
    "👼",
    text("Guardian Angel", "Ange gardien", "الملاك الحارس"),
    text(
      "A celestial shield guards one soul from wolf claws, infection, and the gallows. Yet shielding a true wolf causes the angel to fall.",
      "Un bouclier céleste protège une âme des griffes, de l'infection et de la potence. Mais protéger un vrai loup fait chuter l'ange.",
      "درع سماوي يحمي روحًا واحدة من مخالب الذئاب والعدوى والمشنقة. لكن حماية ذئب حقيقي تسقط الملاك."
    ),
    text(
      "You are a member of the Village.\n- Each night: Optionally shield one living player (you may shield yourself, but not the same player two nights in a row).\n- Blocks: Werewolf kills, Alpha Wolf infections, and day lynching the following day.\n- Does not block: Witch poison, Priest Holy Water, or Hunter shot.\n- Fall: If you shield a real Werewolf (NOT the Lycan), you transform into a Fallen Angel at dawn and join the pack.",
      "Vous êtes un membre du Village.\n- Chaque nuit : Protégez éventuellement un joueur vivant (vous-même inclus, mais pas le même deux nuits d'affilée).\n- Bloque : Les attaques des loups, l'infection du Loup Alpha et le vote du lendemain.\n- Ne bloque pas : Le poison de la Sorcière, l'Eau bénite du Prêtre ou le tir du Chasseur.\n- Chute : Si vous protégez un vrai Loup-garou (PAS le Lycan), vous devenez un Ange déchu à l'aube et rejoignez la meute.",
      "أنت فرد من القرية.\n- كل ليلة: يمكنك حماية لاعب حي واحد بدرع (يمكنك حماية نفسك، لكن ليس نفس اللاعب ليلتين متتاليتين).\n- يمنع: قتل المستذئبين، وعدوى ذئب ألفا، والإعدام بالتصويت في اليوم التالي.\n- لا يمنع: سم الساحرة، أو الماء المقدس للكاهن، أو طلقة الصياد.\n- السقوط: إذا حميت مستذئبًا حقيقيًا (وليس الليكان)، تتحول إلى ملاك ساقط عند الفجر وتنضم إلى القطيع."
    ),
    [ABILITIES.GUARDIAN_ANGEL_SHIELD],
    {
      classification: text("The Shield of Dawn", "Le Bouclier de l'Aube", "درع الفجر"),
      aliases: ["Guardian Angel", "guardianAngel"],
    }
  ),
  role(
    "doctor",
    CATEGORIES.VILLAGE,
    PROTECTOR_ICON,
    text("Doctor", "Docteur", "الطبيب"),
    text(
      "Each night, the Doctor keeps watch over a single soul, shielding them from attacks aimed at the Doctor's own team.",
      "Chaque nuit, le Docteur veille sur une âme unique, la protégeant des assauts dirigés contre sa propre équipe.",
      "كل ليلة، يسهر الطبيب على حراسة روح واحدة، ليحميها من الهجمات الموجهة إلى فريقه."
    ),
    text(
      "You are a member of the Village.\n- Each night: Protect one living player. You can protect yourself, Werewolves and infected players. You cannot protect the same player on two consecutive nights.\n- Protects against: Werewolf kills and Alpha Wolf infections.\n- Does not protect against: The Witch's poison, the Priest's Holy Water, or the Black Wolf's silence.\n- Duration: Your protection lasts one night. You receive no notification that it worked. A night without deaths may mean a successful protection or a Witch's revival.\n- Death: If you die during the night, your protection still takes effect.\n- If infected: You keep your ability, but it works for the Werewolf team. It protects against attacks aimed at the Werewolf team, including the Witch and the Priest. It can even protect Werewolves from attacks coming from their own team.",
      "Vous êtes un membre du Village.\n- Chaque nuit : Protégez un joueur vivant. Vous pouvez vous protéger vous-même, des loups et des joueurs infectés. Vous ne pouvez pas protéger la même personne deux nuits consécutives.\n- Protège contre : Les attaques des loups et les infections du Loup Alpha.\n- Ne protège pas contre : Le poison de la Sorcière, l'Eau bénite du Prêtre ou le silence du Loup Noir.\n- Durée : Votre protection dure une nuit. Vous ne recevez aucune notification de succès. Une nuit sans mort peut être due à une protection réussie ou à la potion de guérison de la Sorcière.\n- Mort : Si vous mourez durant la nuit, votre protection prend effet malgré tout.\n- Si infecté : Vous conservez votre pouvoir, mais il sert l'équipe des Loups-garous. Il protège contre les attaques visant les loups, y compris la Sorcière et le Prêtre. Il peut même protéger un loup contre une attaque issue de sa propre équipe.",
      "أنت فرد من القرية.\n- كل ليلة: احمِ لاعبًا حيًا واحدًا. يمكنك حماية نفسك والمستذئبين والمصابين. لا يمكنك حماية نفس اللاعب ليلتين متتاليتين.\n- يحمي ضد: قتل المستذئبين وعدوى ذئب ألفا.\n- لا يحمي ضد: سم الساحرة، أو الماء المقدس للكاهن، أو إسكات المستذئب الأسود.\n- المدة: تدوم حمايتك ليلة واحدة. ولا تتلقى أي إشعار بنجاحها. قد تعني الليلة الخالية من الوفيات حماية ناجحة أو إحياءً من الساحرة.\n- الموت: إذا مت خلال الليل، تظل حمايتك نافذة المفعول.\n- إذا أصبت: تحتفظ بقدرتك، لكنها تعمل لصالح فريق المستذئبين. تحمي من الهجمات الموجهة ضد فريق المستذئبين، بما في ذلك الساحرة والكاهن. ويمكنها حتى حماية المستذئبين من هجمات فصيلهم."
    ),
    [ABILITIES.PROTECT],
    {
      classification: text("The Guardian", "Le Gardien", "الحارس"),
      aliases: ["Doctor", "doctor", "Protector", "protector", "Salvator"],
    }
  ),
  role(
    "witch",
    CATEGORIES.VILLAGE,
    WITCH_ICON,
    text("Witch", "Sorcière", "الساحرة"),
    text(
      "Two vials, two fates. The Witch can call back the fallen, or send the living to their grave.",
      "Deux fioles, deux destins. La Sorcière peut rappeler les défunts ou précipiter les vivants vers leur tombe.",
      "قارورتان ومصيران. تستطيع الساحرة إعادة الراحلين، أو إرسال الأحياء إلى قبورهم."
    ),
    text(
      "You are a member of the Village with two potions. You wake last each night.\n- Healing potion: Revive a player killed by the Werewolves. You can use it on yourself. If the Doctor already prevented the kill, there is nothing to revive. It cannot revive someone killed by Holy Water or by your own poison.\n- Poison potion: Kill any living player, including yourself, Werewolves and infected players. You learn nothing about your target beforehand.\n- Information: What you learn about the Werewolves' victim depends on the rules selected before the game.\n- Limits: You cannot use both potions on the same night, and you may use neither. The number of uses for each potion is set before the game.\n- Death: If you die after choosing a potion, it still takes effect.\n- If infected: You keep both potions and their effects, but serve the Werewolf team.",
      "Vous êtes un membre du Village doté de deux potions. Vous vous réveillez en dernier chaque nuit.\n- Potion de guérison : Réanimez un joueur tué par les Loups-garous. Vous pouvez l'utiliser sur vous-même. Si le Docteur a déjà empêché la mort, il n'y a rien à soigner. Elle ne peut pas ranimer une victime de l'Eau bénite ou de votre propre poison.\n- Potion d'empoisonnement : Tuez n'importe quel joueur vivant, y compris vous-même, des loups et des infectés. Vous ne découvrez rien sur votre cible au préalable.\n- Information : Ce que vous apprenez sur la victime des loups dépend des règles choisies avant la partie.\n- Limites : Vous ne pouvez pas utiliser les deux potions la même nuit, et vous pouvez n'en utiliser aucune. Le nombre d'utilisations de chaque potion est défini avant la partie.\n- Mort : Si vous mourez après avoir choisi une potion, elle prend quand même effet.\n- Si infectée : Vous conservez les deux potions et leurs effets, mais au service des Loups-garous.",
      "أنتِ فرد من القرية تملكين جرعتين. تستيقظين في آخر كل ليلة.\n- جرعة الشفاء: إحياء لاعب قتله المستذئبون. يمكنك استخدامها على نفسك. إذا كان الطبيب قد منع القتل بالفعل، فلا يوجد أحد لإحيائه. ولا يمكنها إحياء من قُتل بالماء المقدس أو بسمك الخاص.\n- جرعة السم: قتل أي لاعب حي، بما في ذلك نفسك والمستذئبين والمصابين. لا تعرفين أي شيء عن هدفك مسبقًا.\n- المعلومات: يعتمد ما تعرفينه عن ضحية المستذئبين على القواعد المختارة قبل اللعبة.\n- الحدود: لا يمكنك استخدام كلتا الجرعتين في نفس الليلة، ويمكنك عدم استخدام أي منهما. يُحدد عدد مرات استخدام كل جرعة قبل اللعبة.\n- الموت: إذا مت بعد اختيار الجرعة، تظل نافذة المفعول.\n- إذا أصبت: تحتفظين بكلتا الجرعتين وتأثيراتهما، لكنك تخدمين فريق المستذئبين."
    ),
    [ABILITIES.WITCH_HEAL, ABILITIES.WITCH_POISON],
    {
      classification: text("Keeper of Two Vials", "Gardienne des Deux Fioles", "حارسة القارورتين"),
      aliases: ["Witch", "witch"],
    }
  ),
  role(
    "priest",
    CATEGORIES.VILLAGE,
    "✝️",
    text("Priest", "Prêtre", "الكاهن"),
    text(
      "One vial of Holy Water, one judgment. It burns the wolf, but if the Priest is wrong, the Priest falls instead.",
      "Une fiole d'Eau bénite, un seul jugement. Elle consume le loup, mais si le Prêtre se trompe, c'est lui qui s'effondre.",
      "قارورة واحدة من الماء المقدس، وحكم واحد. تحرق الذئب، ولكن إذا أخطأ الكاهن، يسقط هو صريعًا بدلًا منه."
    ),
    text(
      "You are a member of the Village with a single vial of Holy Water.\n- Use: Once per game, on any night (including the first), throw Holy Water on one living player. You may save it for later nights.\n- Werewolf team member (including infected players): they die.\n- Villager, Neutral, Lycan, or yourself: you die instead. The Lycan is a Village member.\n- Protection: The Doctor cannot prevent the Holy Water or your backfire death. The Witch cannot revive anyone killed by it.\n- Timing: If you are killed the same night, the Holy Water still takes effect.\n- Information: The Village only sees deaths at dawn. It is never announced that Holy Water was used or whether it worked. Whether dead players' roles are revealed depends on the rules selected before the game.\n- Alpha Wolf interaction: If the Alpha Wolf's target is hit before the narrator informs them of their infection, the target survives, you die, and the infection completes. If the target was already informed, they die normally.\n- If infected: Your Holy Water, if unused, flips. It now kills \"important roles\" (by default the Doctor, Witch and Seer, adjustable before the game). If you target anyone else, you die. This includes Werewolves, regular Villagers, the Lycan, yourself, and important roles who were infected. If you are infected the same night you throw, the water resolves under the rules that applied when you threw it. If you already used it, there is nothing to flip.",
      "Vous êtes un membre du Village muni d'une unique fiole d'Eau bénite.\n- Utilisation : Une fois par partie, n'importe quelle nuit (y compris la première), lancez l'Eau bénite sur un joueur vivant. Vous pouvez la conserver pour plus tard.\n- Membre des Loups-garous (y compris les infectés) : il meurt.\n- Villageois, Neutre, Lycan ou vous-même : vous mourez à sa place. Le Lycan est membre du Village.\n- Protection : Le Docteur ne peut empêcher l'Eau bénite ni votre mort en retour. La Sorcière ne peut ranimer personne tué par ce biais.\n- Déroulement : Si vous êtes tué la même nuit, l'Eau bénite prend effet malgré tout.\n- Information : Le Village ne constate les morts qu'à l'aube. Il n'est jamais annoncé que l'Eau bénite a été utilisée ni si elle a fonctionné. La révélation du rôle des défunts dépend des règles choisies.\n- Interaction Loup Alpha : Si la cible du Loup Alpha est touchée avant que le narrateur ne l'informe de son infection, elle survit, vous mourez et l'infection s'accomplit. Si elle avait déjà été informée, elle meurt normalement.\n- Si infecté : Votre Eau bénite, si inutilisée, s'inverse. Elle tue désormais les « rôles importants » (par défaut le Docteur, la Sorcière et la Voyante). Si vous ciblez quelqu'un d'autre, vous mourez. Cela inclut les loups, les simples villageois, le Lycan, vous-même et les rôles importants infectés. Si vous êtes infecté la nuit même où vous lancez l'eau, elle se résout selon les règles au moment du lancer.",
      "أنت فرد من القرية تملك قارورة واحدة من الماء المقدس.\n- الاستخدام: مرة واحدة في اللعبة، في أي ليلة (بما في ذلك الأولى)، ألقِ الماء المقدس على لاعب حي. يمكنك ادخارها لليالٍ لاحقة.\n- عضو فريق المستذئبين (بما في ذلك المصابون): يموت.\n- قروي، أو محايد، أو ليكان، أو نفسك: تموت أنت بدلًا منه. يُعتبر الليكان فردًا من القرية.\n- الحماية: لا يستطيع الطبيب منع الماء المقدس أو موتك العكسي. ولا تستطيع الساحرة إحياء أي شخص قُتل به.\n- التوقيت: إذا قُتلت في نفس الليلة، يظل الماء المقدس نافذ المفعول.\n- المعلومات: ترى القرية الوفيات عند الفجر فقط. ولا يُعلن أبدًا عن استخدام الماء المقدس أو ما إذا كان قد نجح. ويعتمد الكشف عن أدوار الموتى على القواعد المختارة قبل اللعبة.\n- التفاعل مع ذئب ألفا: إذا أصيب هدف ذئب ألفا قبل أن يبلغه الراوي بعدواه، ينجو الهدف، وتموت أنت، وتكتمل العدوى. أما إذا كان قد أُبلغ بالفعل، فيموت بشكل طبيعي.\n- إذا أصبت: ينقلب مفعول مائك المقدس، إن لم يكن مستخدمًا. فيقتل الآن \"الأدوار الهامة\" (افتراضيًا الطبيب والساحرة والعرافة). وإذا استهدفت أي شخص آخر، تموت أنت. يشمل ذلك المستذئبين، والقرويين العاديين، والليكان، ونفسك، والأدوار الهامة التي أصيبت بالعدوى. وإذا أصبت في نفس الليلة التي ألقيت فيها الماء، يُحسم وفقًا للقواعد التي كانت سارية وقت الإلقاء."
    ),
    [ABILITIES.PRIEST_HOLY_WATER],
    {
      classification: text("The Holy Judge", "Le Juge Sacré", "القاضي المقدس"),
      aliases: ["Priest", "priest"],
    }
  ),
  role(
    "fox",
    CATEGORIES.VILLAGE,
    "🦊",
    text("Fox", "Renard", "الثعلب"),
    text(
      "Twice per game, the Fox sniffs out the pack among three neighbors, and the Village learns whether a wolf is near.",
      "Deux fois par partie, le Renard flaire la meute parmi trois voisins, et le Village apprend si un loup rôde à proximité.",
      "مرتين في اللعبة، يتقصى الثعلب أثر القطيع بين ثلاثة جيران، وتعلم القرية ما إذا كان هناك ذئب قريب."
    ),
    text(
      "You are a member of the Village.\n- Uses: You have two investigations per game. Each night you may investigate or skip. Skipping does not use up an investigation.\n- Investigation: Choose three consecutive living players. You may include yourself. Dead players are skipped when counting. The answer is Yes or No: is at least one of them on the Werewolf team? The result is announced to the Village or known only to you, depending on the setting.\n- Positive results: Any Werewolf team member, including infected players, and the Lycan.\n- Protection: The Doctor and the Witch cannot prevent the investigation.\n- Death: If you die that night, your result is not announced.\n- If infected: You keep your ability and remaining uses, but serve the Werewolf team.",
      "Vous êtes un membre du Village.\n- Utilisations : Vous disposez de deux enquêtes par partie. Chaque nuit, vous pouvez enquêter ou passer. Passer ne consomme pas d'enquête.\n- Enquête : Choisissez trois joueurs vivants consécutifs. Vous pouvez vous inclure. Les morts sont ignorés dans le décompte. La réponse est Oui ou Non : l'un d'eux appartient-il aux Loups-garous ? Le résultat est annoncé au Village ou connu de vous seul, selon le paramètre.\n- Résultats positifs : Tout membre des Loups-garous, y compris les infectés et le Lycan.\n- Protection : Le Docteur et la Sorcière ne peuvent empêcher l'enquête.\n- Mort : Si vous mourez cette nuit-là, votre résultat n'est pas annoncé.\n- Si infecté : Vous conservez votre pouvoir et vos utilisations restantes, mais au service des Loups-garous.",
      "أنت فرد من القرية.\n- الاستخدامات: لديك استطلاعان في اللعبة. كل ليلة يمكنك الاستطلاع أو التخطي. التخطي لا يستهلك استطلاعًا.\n- الاستطلاع: اختر ثلاثة لاعبين أحياء متتاليين. يمكنك تضمين نفسك. يتم تخطي اللاعبين الموتى عند العد. الإجابة هي نعم أو لا: هل أحدهم على الأقل في فريق المستذئبين؟ تُعلن النتيجة للقرية أو تُعرف لك وحدك، حسب الإعدادات.\n- النتائج الإيجابية: أي عضو في فريق المستذئبين، بما في ذلك المصابون والليكان.\n- الحماية: لا يستطيع الطبيب والساحرة منع الاستطلاع.\n- الموت: إذا مت في تلك الليلة، فلن تُعلن نتيجتك.\n- إذا أصبت: تحتفظ بقدرتك واستخداماتك المتبقية، لكنك تخدم فريق المستذئبين."
    ),
    [ABILITIES.FOX_INVESTIGATION],
    {
      classification: text("The Tracker", "Le Pisteur", "المتتبع"),
      aliases: ["Fox", "fox"],
    }
  ),
  role(
    "lycan",
    CATEGORIES.VILLAGE,
    "🐺🧬",
    text("Lycan", "Lycan", "الليكان"),
    text(
      "Loyal to the Village, yet cursed to look like a wolf. The Seer, the Fox and the Bear all mistake the Lycan for the enemy.",
      "Fidèle au Village, mais maudit pour ressembler à un loup. La Voyante, le Renard et l'Ours prennent tous le Lycan pour l'ennemi.",
      "مخلص للقرية، لكنه ملعون ليبدو كذئب. تخطئ العرافة والثعلب والدب جميعًا فيظنون الليكان عدوًا."
    ),
    text(
      "You are a member of the Village with no special abilities.\n- Night: You sleep through the entire night.\n- Appearance: The Seer, Fox and Bear detect you as a Werewolf. The Mystic Wolf sees your real role.\n- Holy Water: The Priest's Holy Water treats you as a Villager, so it kills the Priest, not you.\n- If infected: You become a regular Werewolf.",
      "Vous êtes un membre du Village sans pouvoir particulier.\n- Nuit : Vous dormez tout au long de la nuit.\n- Apparence : La Voyante, le Renard et l'Ours vous détectent comme un Loup-garou. Le Loup Mystique voit votre véritable rôle.\n- Eau bénite : L'Eau bénite du Prêtre vous traite comme un Villageois ; elle tue donc le Prêtre, pas vous.\n- Si infecté : Vous devenez un Loup-garou ordinaire.",
      "أنت فرد من القرية لا تملك قدرات خاصة.\n- الليل: تنام طوال الليل.\n- المظهر: تكتشفك العرافة والثعلب والدب كمستذئب. بينما يرى المستذئب الغامض دورك الحقيقي.\n- الماء المقدس: يعاملك الماء المقدس للكاهن كقروي، لذا فهو يقتل الكاهن وليس أنت.\n- إذا أصبت: تصبح مستذئبًا عاديًا."
    ),
    [],
    {
      classification: text("The Cursed", "Le Maudit", "الملعون"),
      aliases: ["Lycan", "lycan"],
    }
  ),
  role(
    "hunter",
    CATEGORIES.VILLAGE,
    HUNTER_ICON,
    text("Hunter", "Chasseur", "الصياد"),
    text(
      "Even in death, the Hunter's aim stays true. With their final breath, they take one player down with them.",
      "Même dans la mort, le tir du Chasseur reste infaillible. Dans son dernier souffle, il emporte un joueur avec lui.",
      "حتى في الموت، تظل رمية الصياد صائبة لا تخطئ. بأنفاسه الأخيرة، يسحب لاعبًا آخر معه إلى الردى."
    ),
    text(
      "You are a member of the Village.\n- When you die: By any cause, you immediately choose one living player to shoot. The target dies.\n- Targets: Any living player, including Werewolves, infected players and Neutrals.\n- Protection: The Doctor cannot prevent the shot and the Witch cannot heal it.\n- Chain effects: The shot is a normal death, so effects such as Lover heartbreak still trigger.\n- If infected: You join the Werewolf team and still shoot when you die.",
      "Vous êtes un membre du Village.\n- À votre mort : Quelle qu'en soit la cause, vous choisissez immédiatement un joueur vivant sur lequel tirer. La cible meurt.\n- Cibles : N'importe quel joueur vivant, y compris les loups, les infectés et les neutres.\n- Protection : Le Docteur ne peut empêcher le tir et la Sorcière ne peut le soigner.\n- Réactions en chaîne : Le tir est une mort normale ; les effets comme le chagrin d'amour s'appliquent donc.\n- Si infecté : Vous rejoignez l'équipe des Loups-garous et tirez quand même à votre mort.",
      "أنت فرد من القرية.\n- عند موتك: لأي سبب كان، تختار فورًا لاعبًا حيًا لإطلاق النار عليه. يموت الهدف.\n- الأهداف: أي لاعب حي، بما في ذلك المستذئبون والمصابون والمحايدون.\n- الحماية: لا يستطيع الطبيب منع الطلقة ولا تستطيع الساحرة علاجها.\n- التأثيرات المتسلسلة: الطلقة تعتبر موتًا طبيعيًا، لذا فإن تأثيرات مثل لوعة فراق العاشقين لا تزال تحدث.\n- إذا أصبت: تنضم إلى فريق المستذئبين ولا تزال تطلق النار عند موتك."
    ),
    [ABILITIES.HUNTER_SHOT],
    {
      classification: text("The Last Shot", "Le Dernier Tir", "الطلقة الأخيرة"),
      aliases: ["Hunter", "hunter"],
    }
  ),
  role(
    "cupid",
    CATEGORIES.VILLAGE,
    CUPID_ICON,
    text("Cupid", "Cupidon", "كيوبيد"),
    text(
      "Before the first dawn, Cupid binds two hearts as one. When one Lover falls, the other follows.",
      "Avant la première aube, Cupidon unit deux cœurs d'un même lien. Quand l'un des Amoureux tombe, l'autre le suit dans la mort.",
      "قبل بزوغ الفجر الأول، يربط كيوبيد قلبين كقلب واحد. وعندما يسقط أحد العاشقين، يتبعه الآخر."
    ),
    text(
      "You are a member of the Village.\n- First night: At the very start of the night, choose two players to become Lovers. You may choose yourself. Your ability is then used up, and you sleep through later nights like a regular Villager.\n- The Lovers: They learn each other's identities, but not each other's roles. They keep their roles and abilities.\n- Victory: The Lovers win only if both survive together until the game ends.\n- Heartbreak: If one Lover dies by any means (vote, Werewolf kill, poison, Holy Water), the other dies immediately. The Doctor and the Witch cannot stop heartbreak. If an attack on a Lover is prevented or healed before they die, no heartbreak happens.\n- Investigations: Seer, Mystic Wolf and Fox see each Lover as their original role and allegiance.\n- Infected Lover: They join the Werewolf team and take part in its decisions, but their goal remains surviving together.\n- Your death: If you die on the first night, the matchmaking still takes effect. If you chose yourself, your partner dies with you.\n- If you are infected: You join the Werewolf team normally.",
      "Vous êtes un membre du Village.\n- Première nuit : Dès le début de la nuit, désignez deux joueurs pour devenir les Amoureux. Vous pouvez vous choisir vous-même. Votre pouvoir est alors épuisé, et vous dormez les nuits suivantes comme un Villageois ordinaire.\n- Les Amoureux : Ils découvrent l'identité de l'autre, mais pas son rôle. Ils conservent leurs rôles et pouvoirs.\n- Victoire : Les Amoureux gagnent uniquement s'ils survivent ensemble jusqu'à la fin de la partie.\n- Chagrin d'amour : Si un Amoureux meurt (vote, attaque des loups, poison, Eau bénite), l'autre meurt sur-le-champ. Le Docteur et la Sorcière ne peuvent empêcher le chagrin d'amour. Si une attaque est contrée ou soignée avant la mort, aucun chagrin d'amour ne se produit.\n- Enquêtes : La Voyante, le Loup Mystique et le Renard voient chaque Amoureux selon son rôle et son allégeance d'origine.\n- Amoureux infecté : Il rejoint les Loups-garous et participe à leurs décisions, mais son but reste de survivre ensemble.\n- Votre mort : Si vous mourez la première nuit, l'union prend effet quand même. Si vous vous étiez choisi, votre partenaire meurt avec vous.\n- Si vous êtes infecté : Vous rejoignez les Loups-garous normalement.",
      "أنت فرد من القرية.\n- الليلة الأولى: في مستهل الليلة، اختر لاعبين ليصبحا عاشقين. يمكنك اختيار نفسك. تُستنفد قدرتك حينها، وتنام في الليالي التالية كقروي عادي.\n- العاشقان: يتعرفان على هوية بعضهما البعض، ولكن ليس على أدوار بعضهما. ويحتفظان بأدوارهما وقدراتهما.\n- النصر: يفوز العاشقان فقط إذا بقيا على قيد الحياة معًا حتى نهاية اللعبة.\n- لوعة الفراق: إذا مات أحد العاشقين بأي وسيلة (تصويت، قتل المستذئبين، سم، ماء مقدس)، يموت الآخر على الفور. لا يستطيع الطبيب والساحرة إيقاف لوعة الفراق. إذا تم منع هجوم على أحد العاشقين أو شفاؤه قبل موته، فلا تحدث لوعة الفراق.\n- الاستطلاعات: ترى العرافة والمستذئب الغامض والثعلب كل عاشق بدوره الأصلي وولائه الحقيقي.\n- العاشق المصاب: ينضم إلى فريق المستذئبين ويشارك في قراراتهم، لكن هدفه يظل البقاء على قيد الحياة معًا.\n- موتك: إذا مت في الليلة الأولى، يظل التوفيق بين العاشقين نافذًا. وإذا كنت قد اخترت نفسك، يموت شريكك معك.\n- إذا أصبت: تنضم إلى فريق المستذئبين بشكل طبيعي."
    ),
    [ABILITIES.CUPID_LINK],
    {
      classification: text("The Matchmaker", "L'Entremetteur", "صانع الروابط"),
      aliases: ["Cupid", "cupid"],
    }
  ),
  role(
    "bear",
    CATEGORIES.VILLAGE,
    "🐻",
    text("Bear", "Ours", "الدب"),
    text(
      "The Bear's instincts never lie. On the first night, it senses whether a wolf sleeps beside it, and the whole Village hears the warning.",
      "L'instinct de l'Ours ne ment jamais. Dès la première nuit, il sent si un loup dort à ses côtés, et tout le Village entend son avertissement.",
      "غريزة الدب لا تكذب أبدًا. في الليلة الأولى، يستشعر ما إذا كان هناك ذئب ينام بجواره، وتسمع القرية بأكملها التحذير."
    ),
    text(
      "You are a member of the Village.\n- First night only: The narrator checks your two neighbors. If at least one belongs to the Werewolf team (the Lycan counts), you receive a danger warning, announced to the Village or heard only by you, depending on the setting.\n- Condition: You must be alive when the check takes place.\n- Later nights: No further checks happen, whatever changes among your neighbors.\n- If infected on the first night: You still receive the warning, and it is still announced to the Village.",
      "Vous êtes un membre du Village.\n- Première nuit uniquement : Le narrateur vérifie vos deux voisins. Si au moins l'un d'eux appartient aux Loups-garous (le Lycan compte), vous recevez une alerte de danger, annoncée au Village ou entendue de vous seul selon le paramètre.\n- Condition : Vous devez être en vie au moment de la vérification.\n- Nuits suivantes : Aucune autre vérification n'a lieu, quels que soient les changements chez vos voisins.\n- Si infecté la première nuit : Vous recevez toujours l'alerte, et elle est toujours annoncée au Village.",
      "أنت فرد من القرية.\n- الليلة الأولى فقط: يتحقق الراوي من جاريك. إذا كان أحدهما على الأقل ينتمي إلى فريق المستذئبين (يُحسب الليكان منهم)، تتلقى تحذيرًا من الخطر، يُعلن للقرية أو تسمعه أنت فقط، حسب الإعدادات.\n- الشرط: يجب أن تكون على قيد الحياة عند إجراء التحقق.\n- الليالي التالية: لا تجرى أي تحققات أخرى، مهما طرأ من تغييرات بين جيرانك.\n- إذا أصبت في الليلة الأولى: لا تزال تتلقى التحذير، ولا يزال يُعلن للقرية."
    ),
    [ABILITIES.BEAR_WARNING],
    {
      classification: text("The Sentinel", "La Sentinelle", "الحارس اليقظ"),
      aliases: ["Bear", "bear"],
    }
  ),
  role(
    "wildChild",
    CATEGORIES.VILLAGE,
    "🧒",
    text("Wild Child", "Enfant sauvage", "الطفل المتوحش"),
    text(
      "Raised among the Village, but drawn to another's path. If their role model falls, the Wild Child follows the howl of the pack.",
      "Élevé au sein du Village, mais attiré par une autre voie. Si son modèle vient à tomber, l'Enfant Sauvage suit le hurlement de la meute.",
      "نشأ بين أهل القرية، لكنه ينجذب إلى درب آخر. وإذا سقط مثله الأعلى، يتبع الطفل المتوحش عواء القطيع."
    ),
    text(
      "You are a member of the Village.\n- First night: Choose any other player as your role model. They are not told.\n- Until you transform: You are a regular Villager.\n- Transformation: If your role model dies by any cause (including a vote), you become a regular Werewolf. You learn the other Werewolves, they learn who you are, and you wake with them from then on.\n- Announcement: The Village is told that your role model died and that a new wolf has risen, but not who it is.\n- If infected: You become a regular Werewolf immediately. The Village is still told when your role model dies.",
      "Vous êtes un membre du Village.\n- Première nuit : Choisissez n'importe quel autre joueur comme modèle. Il n'en est pas informé.\n- Avant transformation : Vous êtes un Villageois ordinaire.\n- Transformation : Si votre modèle meurt, quelle qu'en soit la cause (y compris par vote), vous devenez un Loup-garou ordinaire. Vous découvrez les autres loups, ils apprennent qui vous êtes, et vous vous éveillez avec eux désormais.\n- Annonce : Le Village apprend que votre modèle est mort et qu'un nouveau loup est né, sans révéler qui.\n- Si infecté : Vous devenez immédiatement un Loup-garou ordinaire. Le Village est toujours informé lorsque votre modèle meurt.",
      "أنت فرد من القرية.\n- الليلة الأولى: اختر أي لاعب آخر ليكون مثلك الأعلى. ولا يتم إخباره بذلك.\n- حتى تتحول: أنت قروي عادي.\n- التحول: إذا مات مثلك الأعلى بأي سبب (بما في ذلك التصويت)، تصبح مستذئبًا عاديًا. تتعرف على المستذئبين الآخرين، ويعرفون هويتك، وتستيقظ معهم من حينها فصاعدًا.\n- الإعلان: يُخطر أهل القرية بوفاة مثلك الأعلى وبأن ذئبًا جديدًا قد ظهر، دون الكشف عن هويته.\n- إذا أصبت: تصبح مستذئبًا عاديًا على الفور. ولا يزال يُخطر أهل القرية عند وفاة مثلك الأعلى."
    ),
    [ABILITIES.WILD_CHILD_FATHER],
    {
      classification: text("The Undecided Soul", "L'Âme Indécise", "الروح الحائرة"),
      aliases: ["Wild Child", "wildChild"],
    }
  ),
  role(
    "raven",
    CATEGORIES.VILLAGE,
    "🐦",
    text("Raven", "Corbeau", "الغراب"),
    text(
      "The Raven brands one soul for the gallows. Each day, a single player is marked, and two extra votes fall upon them.",
      "Le Corbeau désigne une âme pour la potence. Chaque jour, un joueur est marqué, et deux voix supplémentaires s'abattent sur lui.",
      "يسم الغراب روحًا واحدة بحبل المشنقة. كل يوم، يُعلَم لاعب واحد، ويسقط عليه صوتان إضافيان."
    ),
    text(
      "You are a member of the Village. You act during the day's voting phase, not at night.\n- Each day: After the discussion, the Village takes a nap and you wake to mark one living player. You can mark yourself, or the same player on consecutive days.\n- Effect: The mark is visible to everyone, but your identity stays hidden. The marked player receives two extra votes against them. They count as normal votes, including for ties.\n- Timing: The nap happens before or after the votes are cast, depending on the rules selected before the game.\n- Limits: If voting is skipped that day, your ability is skipped too. If you die during the night, you cannot mark anyone the next day.\n- If infected: You keep your ability and serve the Werewolf team.",
      "Vous êtes un membre du Village. Vous agissez pendant la phase de vote du jour, et non la nuit.\n- Chaque jour : Après le débat, le Village s'endort pour une sieste et vous vous réveillez pour marquer un joueur vivant. Vous pouvez vous marquer vous-même, ou la même personne plusieurs jours de suite.\n- Effet : La marque est visible de tous, mais votre identité reste secrète. Le joueur marqué reçoit deux voix de pénalité contre lui. Elles comptent comme des votes normaux, y compris pour les égalités.\n- Déroulement : La sieste a lieu avant ou après le vote selon les règles choisies avant la partie.\n- Limites : Si le vote est annulé ce jour-là, votre pouvoir est également ignoré. Si vous mourez durant la nuit, vous ne pouvez marquer personne le lendemain.\n- Si infecté : Vous conservez votre pouvoir au service des Loups-garous.",
      "أنت فرد من القرية. تتصرف أثناء مرحلة التصويت بالنهار، وليس في الليل.\n- كل يوم: بعد النقاش، تأخذ القرية قيلولة وتستيقظ أنت لتعليم لاعب حي واحد. يمكنك تعليم نفسك، أو نفس اللاعب في أيام متتالية.\n- التأثير: العلامة مرئية للجميع، لكن هويتك تظل خفية. يتلقى اللاعب المعلَم صوتين إضافيين ضده. ويُحسبان كأصوات عادية، بما في ذلك عند التعادل.\n- التوقيت: تحدث القيلولة قبل الإدلاء بالأصوات أو بعده، حسب القواعد المختارة قبل اللعبة.\n- الحدود: إذا تم تخطي التصويت في ذلك اليوم، يتم تخطي قدرتك أيضًا. وإذا مت أثناء الليل، فلن تتمكن من تعليم أي شخص في اليوم التالي.\n- إذا أصبت: تحتفظ بقدرتك وتخدم فريق المستذئبين."
    ),
    [ABILITIES.RAVEN_VOTE],
    {
      classification: text("The Omen", "Le Présage", "النذير"),
      aliases: ["Raven", "raven"],
    }
  ),
  role(
    "fool",
    CATEGORIES.VILLAGE,
    "🤪",
    text("Fool", "Idiot du village", "أحمق القرية"),
    text(
      "If the Village votes to hang the Fool, they laugh it off and stay alive—forever silenced from future votes.",
      "Si le Village vote pour pendre l'Idiot, il survit en révélant son rôle — mais perd à jamais le droit de voter.",
      "إذا صوّتت القرية لإعدام الأحمق، ينكشف دوره وينجو، لكنه يفقد حق التصويت بقية اللعبة."
    ),
    text(
      "You are a member of the Village.\n- Lynch survival: If the Village votes you out, your card is revealed, you survive, and you lose your right to vote for the rest of the game.\n- After reveal: You may still speak during discussions and count toward the Village living total until dead.\n- Other deaths: Whether Werewolves, Witch, Priest, or Hunter can kill a revealed Fool is controlled by a pre-game setting.",
      "Vous êtes un membre du Village.\n- Survie au vote : Si le Village vous élimine, votre carte est révélée, vous survivez et perdez le droit de voter pour le reste de la partie.\n- Après révélation : Vous pouvez toujours parler et comptez parmi les vivants jusqu'à votre mort.\n- Autres morts : La possibilité de tuer un Idiot révélé (loups, Sorcière, Prêtre, Chasseur) dépend d'une règle choisie avant la partie.",
      "أنت فرد من القرية.\n- النجاة من التصويت: إذا صوّتت القرية لإخراجك، تُكشف بطاقتك وتنجو، وتفقد حق التصويت بقية اللعبة.\n- بعد الكشف: يمكنك الاستمرار في الكلام وتُحسب ضمن الأحياء حتى تموت.\n- الوفيات الأخرى: يخضع ما إذا كان يمكن للمستذئبين أو الساحرة أو الكاهن أو الصياد قتل الأحمق المكشوف لإعداد قبل اللعبة."
    ),
    [],
    {
      classification: text("The Unhanged", "L'Impendable", "الناجي من المشنقة"),
      aliases: ["Fool", "fool"],
    }
  ),
  role(
    "hangman",
    CATEGORIES.VILLAGE,
    "⚖️",
    text("Hangman", "Bourreau", "الجلاد"),
    text(
      "When the gallows claim a wolf while the Hangman lives, the Village earns a bonus chance to strike again the same day.",
      "Quand la potence réclame un loup tant que le Bourreau vit, le Village obtient une nouvelle occasion de voter le même jour.",
      "عندما تطيح المشنقة بذئب بينما الجلاد حي، تحصل القرية على فرصة تصويت إضافية في نفس اليوم."
    ),
    text(
      "You are a member of the Village.\n- Passive: While you are alive, if the Village lynches a Werewolf, an extra discussion phase and optional second vote happen the same day.\n- Chain: If they lynch another Werewolf during the bonus vote, it chains again.\n- Raven: In Narrator mode, the Raven's +2 curse carries into the bonus vote.\n- Secrecy: Your identity stays hidden.",
      "Vous êtes un membre du Village.\n- Passif : Tant que vous êtes vivant, si le Village élimine un Loup-garou au vote, une discussion supplémentaire et un second vote facultatif ont lieu le même jour.\n- Chaîne : Si un autre loup est éliminé, l'effet se répète.\n- Corbeau : En mode Narrateur, la marque +2 du Corbeau reste active pour le vote bonus.\n- Secret : Votre identité reste cachée.",
      "أنت فرد من القرية.\n- سلبي: طالما كنت حيًا، إذا أعدمت القرية مستذئبًا بالتصويت، تبدأ مرحلة نقاش إضافية وتصويت ثانٍ اختياري في نفس اليوم.\n- التسلسل: إذا أعدمت مستذئبًا آخر، تتكرر الفرصة.\n- الغراب: في وضع الراوي، تنتقل لعنة الغراب (+2) إلى التصويت الإضافي.\n- السرية: تظل هويتك سرية."
    ),
    [],
    {
      classification: text("The Double Noose", "La Double Corde", "المشنقة المزدوجة"),
      aliases: ["Hangman", "hangman"],
    }
  ),
  role(
    "noble",
    CATEGORIES.VILLAGE,
    "👑",
    text("Noble", "Noble", "النبيل"),
    text(
      "A noble fall shakes the Village to silence. If slain at night, the entire next day is skipped in mourning.",
      "La chute d'un noble plonge le Village dans le silence. Tué la nuit, le lendemain entier est sauté en signe de deuil.",
      "سقوط النبيل يصيب القرية بالحداد. إذا قُتل ليلًا، يُتخطى اليوم التالي بالكامل ويُنتقل مباشرة إلى الليل."
    ),
    text(
      "You are a member of the Village.\n- One-time passive: If you die during the night by any cause (Werewolves, Witch poison, Priest Holy Water/backlash, Hunter shot, or heartbreak), the next day phase is skipped and the game goes straight to the next night after announcing casualties.\n- Raven: The Raven's curse is skipped as well.\n- Lynch: If you are voted out during the day, this ability does not trigger.",
      "Vous êtes un membre du Village.\n- Passif unique : Si vous mourez pendant la nuit quelle qu'en soit la cause (loups, poison, Eau bénite, tir du Chasseur ou chagrin), la journée suivante est sautée et la partie passe directement à la nuit suivante après l'annonce des morts.\n- Corbeau : La malédiction du Corbeau est également ignorée.\n- Vote : Si vous êtes éliminé par vote le jour, ce pouvoir ne s'active pas.",
      "أنت فرد من القرية.\n- قدرة سلبية لمرة واحدة: إذا مت أثناء الليل لأي سبب (مستذئبون، سم الساحرة، الماء المقدس، طلقة الصياد، أو لوعة الفراق)، يُتخطى اليوم التالي وتنتقل اللعبة مباشرة إلى الليلة التالية بعد إعلان الضحايا.\n- الغراب: تُتخطى لعنة الغراب أيضًا.\n- التصويت: إذا أُعدمت بالتصويت نهارًا، لا تتفعل هذه القدرة."
    ),
    [],
    {
      classification: text("The Day of Mourning", "Le Jour de Deuil", "يوم الحداد"),
      aliases: ["Noble", "noble"],
    }
  ),
  role(
    "jester",
    CATEGORIES.NEUTRAL,
    "🃏",
    text("Jester", "Bouffon", "المهرج"),
    text(
      "The Jester craves the gallows. Convince the Village to vote you out and you win instantly—alone.",
      "Le Bouffon rêve de la potence. Convainquez le Village de voter contre vous pour gagner immédiatement — seul.",
      "المهرج يسعى إلى المشنقة. أقنع القرية بالتصويت لإخراجك لتفوز فورًا — وحدك."
    ),
    text(
      "You are a Neutral solo player.\n- Victory: If the Village votes you out during the day, you win immediately and the game ends.\n- Other deaths: If you are killed at night or by another ability, you do not win.\n- Detection: The Seer, Fox, and Bear see you as innocent (Village).\n- Infection: If infected by the Alpha Wolf, you lose your solo win condition and join the Werewolf team.",
      "Vous êtes un joueur Neutre solitaire.\n- Victoire : Si le Village vote pour vous éliminer, vous gagnez immédiatement et la partie s'arrête.\n- Autres morts : Si vous mourez la nuit ou par un autre pouvoir, vous ne gagnez pas.\n- Détection : La Voyante, le Renard et l'Ours vous voient innocent (Village).\n- Infection : Si le Loup Alpha vous infecte, vous perdez votre victoire solo et rejoignez les Loups-garous.",
      "أنت لاعب محايد منفرد.\n- النصر: إذا صوّتت القرية لإخراجك نهارًا، تفوز فورًا وتنتهي اللعبة.\n- الوفيات الأخرى: إذا قُتلت ليلًا أو بقدرة أخرى، لا تفوز.\n- الكشف: تراك العرافة والثعلب والدب كبريء (قرية).\n- العدوى: إذا أصابك ذئب ألفا، تفقد شرط فوزك المنفرد وتنضم لفريق المستذئبين."
    ),
    [],
    {
      classification: text("The Fool's Crown", "La Couronne du Fou", "تاج المهرج"),
      aliases: ["Jester", "jester"],
    }
  ),
  role(
    "thief",
    CATEGORIES.NEUTRAL,
    "🗡️",
    text("Thief", "Voleur", "اللص"),
    text(
      "Under cover of the first night, the Thief steals another player's role, leaving the victim as a plain Villager.",
      "Sous couvert de la première nuit, le Voleur dérobe le rôle d'un autre joueur, laissant sa victime simple Villageois.",
      "تحت جنح الليلة الأولى، يسرق اللص دور لاعب آخر ويترك الضحية قرويًا عاديًا."
    ),
    text(
      "This is a Narrator-only role (maximum 1 copy).\n- First night (earliest turn): Choose one other living player to steal their role (cannot pick yourself).\n- Effect: You take their role and team immediately. The victim becomes a plain Villager and is notified that their role was stolen.\n- Afterward: You play with the stolen role's full abilities from that night onward.",
      "Ce rôle est réservé au mode Narrateur (1 exemplaire maximum).\n- Première nuit (tout premier tour) : Choisissez un autre joueur vivant pour voler son rôle (jamais vous-même).\n- Effet : Vous prenez immédiatement son rôle et son équipe. La victime devient simple Villageois et est informée du vol.\n- Suite : Vous jouez avec les pouvoirs du rôle volé dès cette nuit-là.",
      "هذا الدور مخصص لوضع الراوي فقط (نسخة واحدة كحد أقصى).\n- الليلة الأولى (أول دور): اختر لاعبًا حيًا آخر لسرقة دوره (لا يمكنك اختيار نفسك).\n- التأثير: تأخذ دوره وفريقه فورًا. تصبح الضحية قرويًا عاديًا ويتم إبلاغها بسرقة دورها.\n- بعدها: تلعب بكامل قدرات الدور المسروق من تلك الليلة فصاعدًا."
    ),
    [ABILITIES.THIEF_STEAL],
    {
      maxQuantity: 1,
      classification: text("The Role Snatcher", "Le Voleur d'Âmes", "سارق الأدوار"),
      aliases: ["Thief", "thief"],
    }
  ),
  role(
    "threeFaced",
    CATEGORIES.VILLAGE,
    "🎭",
    text("Three-Faced", "Trois-Visages", "ثلاثي الوجوه"),
    text(
      "Three masks, one soul. Each night the Three-Faced wears a different face (Doctor, Seer, then Witch) before the cycle begins anew.",
      "Trois masques, une seule âme. Chaque nuit, le Trois-Visages revêt un visage différent (Docteur, Voyante, puis Sorcière) avant de recommencer le cycle.",
      "ثلاثة أقنعة، وروح واحدة. كل ليلة يرتدي ثلاثي الوجوه وجهًا مختلفًا (الطبيب، ثم العرافة، ثم الساحرة) قبل أن تبدأ الدورة من جديد."
    ),
    text(
      "You are a member of the Village. You follow a fixed three-night cycle. Each form uses that role's abilities and rules exactly, including the Seer setting for announcements.\n- Nights 1, 4, 7…: Doctor.\n- Nights 2, 5, 8…: Seer.\n- Nights 3, 6, 9…: Witch.\n- Potions: You have your own healing and poison potions, separate from the real Witch. Unused potions carry over to your later Witch nights.\n- Skipping: You may skip any night. The cycle always follows the night number.\n- If infected: You keep the cycle and serve the Werewolf team. Each form works like the original role's infected version.",
      "Vous êtes un membre du Village. Vous suivez un cycle fixe de trois nuits. Chaque forme utilise exactement les pouvoirs et règles du rôle correspondant, y compris les paramètres d'annonce de la Voyante.\n- Nuits 1, 4, 7… : Docteur.\n- Nuits 2, 5, 8… : Voyante.\n- Nuits 3, 6, 9… : Sorcière.\n- Potions : Vous disposez de vos propres potions de soin et de poison, distinctes de la vraie Sorcière. Les potions non utilisées sont conservées pour vos futures nuits de Sorcière.\n- Passer son tour : Vous pouvez passer n'importe quelle nuit. Le cycle suit toujours le numéro de la nuit.\n- Si infecté : Vous conservez le cycle au service des Loups-garous. Chaque forme fonctionne comme la version infectée du rôle original.",
      "أنت فرد من القرية. تتبع دورة ثابتة من ثلاث ليالٍ. يستخدم كل شكل قدرات ذلك الدور وقواعده بدقة، بما في ذلك إعدادات إعلانات العرافة.\n- الليالي 1، 4، 7…: الطبيب.\n- الليالي 2، 5، 8…: العرافة.\n- الليالي 3، 6، 9…: الساحرة.\n- الجرعات: لديك جرعتا الشفاء والسم الخاصتان بك، منفصلتين عن الساحرة الحقيقية. وتنتقل الجرعات غير المستخدمة إلى ليالي الساحرة اللاحقة.\n- التخطي: يمكنك تخطي أي ليلة. تتبع الدورة دائمًا رقم الليلة.\n- إذا أصبت: تحتفظ بالدورة وتخدم فريق المستذئبين. ويعمل كل شكل مثل النسخة المصابة من الدور الأصلي."
    ),
    [
      ABILITIES.PROTECT,
      ABILITIES.SEER_INVESTIGATION,
      ABILITIES.THREE_FACED_HEAL,
      ABILITIES.THREE_FACED_POISON,
    ],
    {
      classification: text("The Shifting Mask", "Le Masque Changeant", "القناع المتحول"),
      aliases: ["Three-Faced", "threeFaced", "Three Faced"],
    }
  ),
  role(
    "littleGirl",
    CATEGORIES.VILLAGE,
    "👧",
    text("Little Girl", "Petite Fille", "الفتاة الصغيرة"),
    text(
      "Curious and reckless, the Little Girl dares to peek while the wolves hunt. She may glimpse the pack, but if they notice her, it is her last mistake.",
      "Curieuse et téméraire, la Petite Fille ose entrouvrir les yeux pendant que les loups chassent. Elle peut apercevoir la meute, mais si on la remarque, c'est sa dernière erreur.",
      "فضولية وجريئة، تجرؤ الفتاة الصغيرة على استراق النظر بينما يصطاد المستذئبون. قد تلمح القطيع، ولكن إذا لاحظوها، فستكون تلك غلطتها الأخيرة."
    ),
    text(
      "You are a member of the Village. This is a physical-only role.\n- Each night: You may secretly open your eyes during the Werewolves' turn to see who they are.\n- Caught: If a Werewolf notices you and signals it, you are caught and die. The Doctor and the Witch cannot save you.\n- If infected: You become a regular Werewolf and lose your peeking ability.",
      "Vous êtes un membre du Village. Il s'agit d'un rôle purement physique en jeu réel.\n- Chaque nuit : Vous pouvez discrètement ouvrir les yeux pendant le tour des Loups-garous pour voir qui ils sont.\n- Repérée : Si un Loup vous remarque et le signale, vous êtes découverte et mourez. Le Docteur et la Sorcière ne peuvent pas vous sauver.\n- Si infectée : Vous devenez un Loup-garou ordinaire et perdez votre faculté d'espionnage.",
      "أنتِ فرد من القرية. هذا دور جسدي فيزيائي فقط.\n- كل ليلة: يمكنك فتح عينيك سرًا أثناء دور المستذئبين لترى من هم.\n- الإمساك بك: إذا لاحظك أحد المستذئبين وأشار إلى ذلك، يُمسك بك وتموتين. لا يستطيع الطبيب والساحرة إنقاذك.\n- إذا أصبت: تصبحين مستذئبة عادية وتفقدين قدرتك على استراق النظر."
    ),
    [],
    {
      classification: text("The Curious One", "La Curieuse", "الفضولية"),
      aliases: ["Little Girl", "littleGirl"],
    }
  ),
  // Arabic text: needs native review
  role(
    "mayor",
    CATEGORIES.VILLAGE,
    "🎖️",
    text("Mayor", "Maire", "العمدة"),
    text(
      "A leader in hiding, with pure blood in their veins. When the Mayor shows their face, the Village's voice grows stronger.",
      "Un dirigeant caché, au sang pur dans les veines. Lorsque le Maire révèle son visage, la voix du Village devient plus forte.",
      "قائد متخفٍ، يحمل دمًا نقيًا في عروقه. عندما يكشف العمدة عن وجهه، يصبح صوت القرية أقوى."
    ),
    text(
      "You are a member of the Village.\n- Before revealing: You are a regular Villager and can be killed like one.\n- Reveal: At any time during the day or during voting (never at night), you may show your card to everyone. You are the only role allowed to do this. The reveal is permanent.\n- After revealing: You have three votes.\n- Infection: You are immune to the Alpha Wolf's infection.\n- Succession: If you die, there is no successor.",
      "Vous êtes un membre du Village.\n- Avant la révélation : Vous êtes un Villageois ordinaire et pouvez être tué comme tel.\n- Révélation : À tout moment pendant la journée ou lors d'un vote (jamais la nuit), vous pouvez montrer votre carte à tous. Vous êtes le seul rôle autorisé à le faire. La révélation est définitive.\n- Après révélation : Vous disposez de trois voix.\n- Infection : Vous êtes immunisé contre l'infection du Loup Alpha.\n- Succession : Si vous mourez, il n'y a pas de successeur.",
      "أنت فرد من القرية.\n- قبل الكشف: أنت قروي عادي ويمكن قتلك كأي قروي.\n- الكشف: في أي وقت خلال النهار أو أثناء التصويت (وليس في الليل أبدًا)، يمكنك إظهار بطاقتك للجميع. أنت الدور الوحيد المسموح له بذلك. الكشف دائم ولا رجعة فيه.\n- بعد الكشف: تمتلك ثلاثة أصوات.\n- العدوى: أنت محصن ضد عدوى ذئب ألفا.\n- الخلافة: إذا مت، فليس هناك خليفة."
    ),
    [],
    {
      maxQuantity: 1,
      physicalOnly: false,
      classification: text(
        "The Pure Blood",
        "Le Sang Pur",
        "الدم النقي"
      ),
      aliases: ["mayor", "Mayor"],
    }
  ),
  role(
    "villager",
    CATEGORIES.VILLAGE,
    "👨‍🌾",
    text("Villager", "Villageois", "قروي"),
    text(
      "No gift, no secret, only a voice and a vote. The Villager's greatest weapon is a sharp eye for lies.",
      "Aucun don, aucun secret, seulement une voix et un vote. La meilleure arme du Villageois est un œil acéré contre le mensonge.",
      "لا هبة، لا سر، فقط صوت وتصويت. أمضى سلاح لدى القروي هو عين فاحصة تكشف الأكاذيب."
    ),
    text(
      "You are a member of the Village with no special abilities.\n- Night: You sleep through the entire night.\n- Day: Discuss, share your suspicions and vote to eliminate suspected Werewolves.\n- Voting: On the first day, voting can be skipped. From the second day on, every living player is expected to vote.\n- If infected: You become a regular member of the Werewolf team.",
      "Vous êtes un membre du Village sans pouvoir particulier.\n- Nuit : Vous dormez tout au long de la nuit.\n- Jour : Débattez, partagez vos soupçons et votez pour éliminer les loups-garous présumés.\n- Vote : Le premier jour, le vote peut être passé. Dès le deuxième jour, chaque joueur vivant doit voter.\n- Si infecté : Vous devenez un membre ordinaire de l'équipe des Loups-garous.",
      "أنت فرد من القرية لا تملك قدرات خاصة.\n- الليل: تنام طوال الليل.\n- النهار: تناقش وشارك شكوكك وصوت لإقصاء المشتبه بأنهم مستذئبون.\n- التصويت: في اليوم الأول، يمكن تخطي التصويت. بدءًا من اليوم الثاني، يُتوقع من كل لاعب حي أن يصوت.\n- إذا أصبت: تصبح عضوًا عاديًا في فريق المستذئبين."
    ),
    [],
    {
      isFallback: true,
      classification: text("The Common Folk", "Le Peuple", "عامة الشعب"),
      aliases: ["Villager", "villager"],
    }
  ),
];

export const FALLBACK_ROLE = ROLES.find((role) => role.isFallback) || null;
export const MAYOR_ROLE = ROLES.find((role) => role.id === "mayor") || null;
export const ALL_ROLES = ROLES;

// Roles the user can explicitly set a quantity for in Game Setup.
export const CONFIGURABLE_ROLES = ROLES.filter((role) => !role.isFallback);

export function getMaxQuantityForRole(roleOrId) {
  const role =
    typeof roleOrId === "string" ? getRoleById(roleOrId) : roleOrId;
  if (role && typeof role.maxQuantity === "number") {
    return role.maxQuantity;
  }
  return Infinity;
}

export function getRoleById(id) {
  const direct = ROLES.find((role) => role.id === id);
  if (direct) return direct;
  const normalized = String(id).toLowerCase();
  return (
    ROLES.find(
      (role) =>
        role.id.toLowerCase() === normalized ||
        role.meta?.aliases?.some((a) => a.toLowerCase() === normalized),
    ) || null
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
  if (roleId === "jester" || roleId === "thief") return CATEGORIES.VILLAGE;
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
