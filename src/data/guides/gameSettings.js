// ---------------------------------------------------------------------------
// Guide Content: Game Settings Explained
// Short, clear entry per setting with what it does, options, default, and why it exists.
// English & Arabic (Arabic marked as: needs native review).
// ---------------------------------------------------------------------------

export const GAME_SETTINGS_GUIDES = [
  {
    id: "mayorOption",
    icon: "crown",
    title: {
      en: "Mayor Election Mode",
      ar: "طريقة اختيار العمدة",
    },
    whatItDoes: {
      en: "Decides whether the village elects a leader on Day 1 or if the Mayor is dealt as a secret role card.",
      ar: "تحدد ما إذا كانت القرية ستنتخب قائدًا في اليوم الأول أو إذا كان العمدة سيُوزع كبطاقة دور سرية.",
    },
    options: {
      en: "Option 1 (Elected) or Option 2 (Mayor Role Card)",
      ar: "الخيار 1 (عمدة منتخب) أو الخيار 2 (بطاقة دور العمدة)",
    },
    defaultValue: {
      en: "Must choose (no default)",
      ar: "اختيار إلزامي (لا يوجد افتراضي)",
    },
    whyItExists: {
      en: "Lets groups choose between campaign speeches and social politics versus a dedicated high-stakes bluffing card.",
      ar: "تتيح للمجموعات الاختيار بين الخطابات الانتخابية والسياسة الاجتماعية، أو لعب دور مميز يعتمد على الخداع والمفاجأة.",
    },
  },
  {
    id: "witchVictimInfo",
    icon: "potion",
    title: {
      en: "Witch Information on Victim",
      ar: "معلومات الساحرة عن الضحية",
    },
    whatItDoes: {
      en: "Controls whether the Witch learns the exact name of the Werewolves' victim or only that an attack took place.",
      ar: "تحدد ما إذا كانت الساحرة ستعرف الاسم الدقيق لضحية المستذئبين أو ستعلم فقط بوقوع هجوم.",
    },
    options: {
      en: "Full (learns victim's name) or Partial (only learns an attack occurred)",
      ar: "كاملة (تعرف اسم الضحية) أو جزئية (تعلم فقط بوقوع هجوم)",
    },
    defaultValue: {
      en: "Full",
      ar: "كاملة",
    },
    whyItExists: {
      en: "Full gives the Witch precise tactical choice, while Partial turns reviving into an unpredictable gamble.",
      ar: "المعلومات الكاملة تمنح الساحرة خيارًا تكتيكيًا دقيقًا، بينما تجعل المعلومات الجزئية قرار الإحياء مغامرة غير محسومة.",
    },
  },
  {
    id: "deathRoleReveal",
    icon: "eye",
    title: {
      en: "Role Reveal on Elimination",
      ar: "كشف الدور عند الإقصاء",
    },
    whatItDoes: {
      en: "Dictates what information the village learns when any player dies.",
      ar: "تحدد المعلومات التي تكتشفها القرية عند موت أي لاعب.",
    },
    options: {
      en: "Role, Allegiance, or None",
      ar: "الدور كاملًا، الولاء فقط، أو لا شيء",
    },
    defaultValue: {
      en: "Role",
      ar: "الدور كاملًا",
    },
    whyItExists: {
      en: "Role provides clear deductive clues, Allegiance tests deduction, and None creates tension and total fog-of-war.",
      ar: "كشف الدور يمنح أدلة استنتاجية واضحة، وكشف الولاء يختبر الذكاء، بينما يخلق حجب المعلومة توترًا وغموضًا تامًا.",
    },
    details: {
      en: "• Under Role: An infected player is revealed with both their original role and Werewolf allegiance, and a Lover is revealed as a Lover.\n• Under None and Allegiance: Lovers are NOT revealed as Lovers.\n• Remaining Wolves: The Village is told how many Werewolves remain under Role and Allegiance, but NOT under None.",
      ar: "• عند اختيار 'الدور': يُكشف اللاعب المصاب بدوره الأصلي وولائه للذئاب معًا، ويُكشف العاشق كعاشق.\n• عند اختيار 'لا شيء' أو 'الولاء': لا يُكشف العشاق كعشاق.\n• الذئاب المتبقون: يتم إخبار القرية بعدد المستذئبين المتبقين في نمطي 'الدور' و'الولاء'، ولكن ليس في نمط 'لا شيء'.",
    },
  },
  {
    id: "voteTiePolicy",
    icon: "swords",
    title: {
      en: "Vote Tie Resolution",
      ar: "حسم تعادل الأصوات",
    },
    whatItDoes: {
      en: "Determines what happens when daytime voting ends in a tie between top candidates.",
      ar: "تحدد ما يحدث عندما ينتهي التصويت النهاري بالتعادل بين المرشحين الأعلى أصواتًا.",
    },
    options: {
      en: "Revote (held immediately), No Elimination, or Random (chance decides)",
      ar: "إعادة التصويت فورًا، لا إقصاء، أو اختيار عشوائي",
    },
    defaultValue: {
      en: "Revote",
      ar: "إعادة التصويت",
    },
    whyItExists: {
      en: "Revoting gives players a second chance to debate and persuade; No Elimination rewards indecisive defense; Random raises the stakes.",
      ar: "إعادة التصويت تمنح فرصة ثانية للنقاش والإقناع؛ وعدم الإقصاء يكافئ الدفاع الحذر؛ بينما يرفع الاختيار العشوائي درجة التحدي.",
    },
  },
  {
    id: "wolvesCanTargetOwnTeam",
    icon: "blood",
    title: {
      en: "Werewolves Target Own Team",
      ar: "استهداف الذئاب لفريقهم",
    },
    whatItDoes: {
      en: "Allows or forbids the Werewolves from choosing one of their own pack members as their nightly victim.",
      ar: "تسمح للمستذئبين أو تمنعهم من اختيار أحد أفراد قطيعهم كضحية ليلية.",
    },
    options: {
      en: "Yes (allowed) or No (forbidden)",
      ar: "نعم (مسموح) أو لا (ممنوع)",
    },
    defaultValue: {
      en: "Yes",
      ar: "نعم",
    },
    whyItExists: {
      en: "Enables advanced deceptive sacrifices and bluffs, or keeps wolf targeting strictly aimed at enemies.",
      ar: "تتيح التضحيات الخداعية المتقدمة لتمويه القرية، أو تحصر استهداف الذئاب في الأعداء فقط.",
    },
  },
  {
    id: "seerResultAnnouncement",
    icon: "eye",
    title: {
      en: "Seer Investigation Announcement",
      ar: "إعلان نتيجة العرافة",
    },
    whatItDoes: {
      en: "Controls whether the Seer's Night inspection result is announced publicly to the room at dawn or only revealed privately to the Seer.",
      ar: "تحدد ما إذا كانت نتيجة فحص العرافة الليلي ستُعلن للجميع عند الفجر أو تظل سرًا يعرفه العراف فقط.",
    },
    options: {
      en: "Announced (publicly at dawn) or Only the Seer",
      ar: "معلنة للقرية عند الفجر، أو للعرافة فقط",
    },
    defaultValue: {
      en: "Announced",
      ar: "معلنة للقرية",
    },
    whyItExists: {
      en: "Announced forces wolves to counter public revelations, while Only the Seer forces the Seer to decide when to reveal themselves.",
      ar: "الإعلان العام يجبر الذئاب على مواجهة الحقائق، بينما يحتم الإعلان الخاص على العرافة اختيار التوقيت المناسب لكشف نفسها.",
    },
  },
  {
    id: "foxResultAnnouncement",
    icon: "eye",
    title: {
      en: "Fox Investigation Announcement",
      ar: "إعلان نتيجة الثعلب",
    },
    whatItDoes: {
      en: "Controls whether the Fox's smell test (Wolf detected Yes/No among 3 neighbours) is announced publicly or kept private.",
      ar: "تحدد ما إذا كانت نتيجة فحص الثعلب (وجود ذئب نعم/لا بين 3 جيران) ستُعلن علنًا أو تبقى خاصة.",
    },
    options: {
      en: "Announced or Only the Fox",
      ar: "معلنة للقرية، أو للثعلب فقط",
    },
    defaultValue: {
      en: "Announced",
      ar: "معلنة للقرية",
    },
    whyItExists: {
      en: "Announced gives the village immediate directional clues, while Only the Fox protects the Fox from early targeting.",
      ar: "الإعلان العام يمنح القرية أدلة توجيهية فورية، بينما يحمي الإعلان الخاص الثعلب من الاستهداف المبكر.",
    },
  },
  {
    id: "bearWarningAnnouncement",
    icon: "warning",
    title: {
      en: "Bear Growl Announcement",
      ar: "إعلان تحذير الدب",
    },
    whatItDoes: {
      en: "Controls whether the Bear's Night 1 neighbor danger warning (growl) is heard by everyone or whispered only to the Bear.",
      ar: "تحدد ما إذا كان تحذير الدب في الليلة الأولى (زئير الخطر عند وجود ذئب بجواره) سيسمعه الجميع أو يقتصر على الدب وحده.",
    },
    options: {
      en: "Announced or Only the Bear",
      ar: "معلنة للقرية، أو للدب فقط",
    },
    defaultValue: {
      en: "Announced",
      ar: "معلنة للقرية",
    },
    whyItExists: {
      en: "A public growl immediately creates drama around the Bear's physical seating neighbors.",
      ar: "الزئير العلني يخلق إثارة فورية وشكوكًا حول الجيران الجالسين بجوار الدب مباشرة.",
    },
  },
  {
    id: "mysticWolfRevealAnnouncement",
    icon: "eye",
    title: {
      en: "Mystic Wolf Inspection Announcement",
      ar: "إعلان كشف الذئب الصوفي",
    },
    whatItDoes: {
      en: "Controls whether the room is told that the Mystic Wolf conducted an inspection or if the pack operates completely silently.",
      ar: "تحدد ما إذا كان سيُعلن للقرية أن الذئب الصوفي قد أجرى فحصًا أو أن القطيع يعمل في سرية تامة.",
    },
    options: {
      en: "Announced or Only the Mystic Wolf",
      ar: "معلنة للقرية، أو للذئب الصوفي فقط",
    },
    defaultValue: {
      en: "Announced",
      ar: "معلنة للقرية",
    },
    whyItExists: {
      en: "Announced signals to the village that a mystic wolf is actively probing roles, raising tension.",
      ar: "الإعلان العام ينبه القرية إلى أن هناك ذئبًا يتقصى الأدوار سرًا، مما يرفع وتيرة الحذر.",
    },
  },
  {
    id: "werewolfWinCondition",
    icon: "blood",
    title: {
      en: "Werewolf Win Condition",
      ar: "شرط فوز المستذئبين",
    },
    whatItDoes: {
      en: "Specifies how the Werewolf team achieves victory. Infected and transformed players count as Wolves; Neutral roles count as non-Wolves.",
      ar: "يحدد الطريقة التي يحقق بها فريق المستذئبين الفوز. يُحسب المصابون بالعدوى والطفل البري المتحول كذئاب؛ ويُحسب المحايدون ضمن غير الذئاب.",
    },
    options: {
      en: "Option 1: Parity (Default), Option 2: Total Elimination, or Option 3: Initial Count",
      ar: "الخيار 1: التكافؤ (الافتراضي)، الخيار 2: القضاء التام، أو الخيار 3: العدد الابتدائي",
    },
    defaultValue: {
      en: "Option 1 (Parity)",
      ar: "الخيار 1 (التكافؤ)",
    },
    whyItExists: {
      en: "Lets your group pick the match length and tension: standard Parity ends when Wolves tie voting weight or reach 1v2; Total Elimination plays to the last survivor; Initial Count rewards attrition.",
      ar: "يتيح للمجموعة اختيار وتيرة المباراة: التكافؤ القياسي ينهي اللعب عند تساوي الأصوات أو بقاء 1 ضد 2؛ القضاء التام يستمر حتى آخر ناجٍ؛ والعدد الابتدائي يكافئ الاستنزاف.",
    },
    details: {
      en: "• Option 1 — Parity (Default): Werewolves win when living Wolves equal or outnumber living non-Wolves, OR when exactly 1 Wolf and 2 Villagers remain. Example: 3 Wolves vs 3 Villagers, or 1 Wolf vs 2 Villagers → Wolves win.\n• Option 2 — Total Elimination: Werewolves win only when all non-Wolves are dead (0 living Villagers). Example: 5 Wolves vs 1 Villager still continues.\n• Option 3 — Initial Count: Werewolves win when living non-Wolves drop to the starting Wolf count or fewer, while at least 1 Wolf is alive. An Alpha Wolf counts as 1 normal Wolf (no extra +1 for infection), and infections or Wild Child transformation never increase the starting count. Example: Started with 3 Wolves → 1 Wolf vs 3 Villagers means Wolves win; if 0 Wolves survive, the Village wins.",
      ar: "• الخيار 1 — التكافؤ (الافتراضي): يفوز المستذئبون عندما يساوي عددهم الأحياء غير الذئاب أو يفوقهم، أو عندما يتبقى ذئب واحد ضد قرويَّين. مثال: 3 ذئاب ضد 3 قرويين، أو ذئب واحد ضد قرويَّين ← فوز الذئاب.\n• الخيار 2 — القضاء التام: يفوز المستذئبون فقط عندما يموت جميع غير الذئاب (0 قرويين أحياء). مثال: 5 ذئاب ضد قروي واحد تستمر اللعبة.\n• الخيار 3 — العدد الابتدائي: يفوز المستذئبون عندما ينخفض غير الذئاب الأحياء إلى عدد الذئاب الابتدائي أو أقل، مع بقاء ذئب واحد حيًا على الأقل. يُحسب ذئب ألفا كذئب واحد فقط (دون +1 إضافي للعدوى)، ولا تزيد العدوى أو تحول الطفل البري من العدد الابتدائي. مثال: بدأت اللعبة بـ 3 ذئاب ← بقاء ذئب واحد ضد 3 قرويين يعني فوز الذئاب؛ وإذا لم يبقَ أي ذئب، تفوز القرية.",
    },
  },
  {
    id: "ravenNapTiming",
    icon: "scroll",
    title: {
      en: "Raven's Nap Timing",
      ar: "توقيت إغفاءة الغراب",
    },
    whatItDoes: {
      en: "Determines whether the village sleeps and the Raven places their 2-vote curse before or after daytime votes are cast.",
      ar: "يحدد ما إذا كانت القرية ستغفو ويضع الغراب لعنة الصوتين قبل بدء التصويت النهاري أو بعده.",
    },
    options: {
      en: "Before the votes or After the votes",
      ar: "قبل التصويت، أو بعد التصويت",
    },
    defaultValue: {
      en: "Must choose if Raven is in the game",
      ar: "اختيار إلزامي إذا كان الغراب في اللعبة",
    },
    whyItExists: {
      en: "Before allows players to adjust their voting around the marked victim; After springs the 2 extra votes as a surprise resolution.",
      ar: "التنفيذ 'قبل' يتيح للاعبين توجيه أصواتهم بناءً على الهدف المميز؛ بينما يجعل التنفيذ 'بعد' الصوتين الإضافيين مفاجأة حاسمة للنتائج.",
    },
    details: {
      en: "• The Village takes a short nap and the Raven marks one player with 2 penalty votes, which count fully toward elimination and ties.",
      ar: "• تأخذ القرية إغفاءة قصيرة ويحدد الغراب لاعبًا لينال صوتين إضافيين ضده، ويُحسبان بالكامل في الإقصاء والتعادل.",
    },
  },
  {
    id: "infectedPriestImportantRoles",
    icon: "potion",
    title: {
      en: "Infected Priest's Target Roles",
      ar: "أدوار كاهن الظلام المهمة",
    },
    whatItDoes: {
      en: "Defines which key village roles an infected Priest's Holy Water is tuned to eliminate.",
      ar: "تحدد الأدوار الرئيسية في القرية التي يُقضي عليها الماء المقدس عندما يكون الكاهن مصابًا بالعدوى.",
    },
    options: {
      en: "Any village roles (default: Doctor, Witch, Seer)",
      ar: "أي أدوار من القرية (الافتراضي: الطبيب، الساحرة، العرافة)",
    },
    defaultValue: {
      en: "Doctor, Witch, Seer",
      ar: "الطبيب، الساحرة، العرافة",
    },
    whyItExists: {
      en: "Inverts the Priest's holy blessing into a deadly weapon targeted specifically at the Village's most powerful defenders.",
      ar: "يحول بركة الكاهن إلى سلاح فتاك موجه خصيصًا ضد أقوى المدافعين عن القرية.",
    },
    details: {
      en: "• If infected, the Priest's Holy Water flips: It kills the designated 'important roles', but the Priest instantly dies if they target anyone else (including Werewolves, Lycan, or uninfected villagers).",
      ar: "• إذا أُصيب الكاهن، ينقلب مفعول الماء المقدس: فهو يقتل فقط 'الأدوار المهمة' المحددة، بينما يموت الكاهن فورًا إذا استهدف أي شخص آخر (بما في ذلك المستذئبون، المستذئب البشري، أو القرويون العاديون).",
    },
  },
  {
    id: "potionCounts",
    icon: "potion",
    title: {
      en: "Witch & Three-Faced Potions",
      ar: "جرعات الساحرة وذي الوجوه الثلاثة",
    },
    whatItDoes: {
      en: "Sets how many Healing and Poisoning potions are available to the Witch and Three-Faced roles.",
      ar: "تحدد عدد جرعات الشفاء والسم المتاحة للساحرة ودور ذي الوجوه الثلاثة.",
    },
    options: {
      en: "Custom potion counts (0 to 3 each)",
      ar: "أعداد مخصصة للجرعات (من 0 إلى 3 لكل نوع)",
    },
    defaultValue: {
      en: "1 Healing and 1 Poison",
      ar: "جرعة شفاء واحدة وجرعة سم واحدة",
    },
    whyItExists: {
      en: "Allows adjusting potion economy for longer matches or chaotic high-elimination rounds.",
      ar: "تتيح موازنة قوة الجرعات في المباريات الطويلة أو الجولات الحماسية سريعة الإقصاء.",
    },
  },
  {
    id: "discussionTimer",
    icon: "scroll",
    title: {
      en: "Discussion Timer",
      ar: "مؤقت النقاش",
    },
    whatItDoes: {
      en: "Places an optional countdown on the daytime village discussion before voting begins.",
      ar: "يضع عدادًا تنازليًا اختياريًا لنقاش القرية النهاري قبل بدء التصويت.",
    },
    options: {
      en: "None, or custom durations (60s, 90s, 120s, 180s, 300s)",
      ar: "بدون مؤقت، أو مدد محددة (60ث، 90ث، 120ث، 180ث، 300ث)",
    },
    defaultValue: {
      en: "None (untimed discussions)",
      ar: "بدون مؤقت (نقاش حر)",
    },
    whyItExists: {
      en: "Keeps village debates brisk and prevents discussions from stalling or dragging on.",
      ar: "يحافظ على حيوية النقاشات ويمنع المماطلة والتردد أثناء التداول.",
    },
  },
];
