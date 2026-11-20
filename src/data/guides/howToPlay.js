// ---------------------------------------------------------------------------
// Guide Content: How to Play (General Rules & Concepts)
// Written in friendly board-game rulebook style. English & Arabic.
// Arabic text marked as: needs native review.
// ---------------------------------------------------------------------------

export const HOW_TO_PLAY_SECTIONS = [
  {
    id: "theGame",
    icon: "wolf",
    title: {
      en: "The Game",
      ar: "اللعبة",
    },
    summary: {
      en: "Werewolf is a social game of hidden roles and deception.",
      ar: "المستذئب هي لعبة جماعية تعتمد على الأدوار السرية والخداع.",
    },
    paragraphs: [
      {
        en: "Werewolf is a game of hidden roles. The Village tries to find and eliminate the Werewolves, while the Werewolves secretly eliminate a villager each night.",
        ar: "المستذئب هي لعبة أدوار سرية. تحاول القرية كشف المستذئبين والقضاء عليهم، بينما يقتل المستذئبون قرويًا سرًا في كل ليلة.",
      },
      {
        en: "Each game alternates between Night (when players wake secretly to use their abilities) and Day (when everyone discusses and votes to eliminate a suspect).",
        ar: "تتعاقب في كل لعبة مرحلتان: الليل (حيث يستيقظ اللاعبون سرًا لتنفيذ قدراتهم) والنهار (حيث يتناقش الجميع ويصوتون لإقصاء مشتبه به).",
      },
      {
        en: "The app supports two gameplay modes:\n• Pass and Play: No narrator needed; players pass the phone around in private.\n• Narrator Mode: One player acts as the master narrator running the game using the app.",
        ar: "يدعم التطبيق نمطين للعب:\n• مرر والعب: لا حاجة لراوٍ؛ يمرر اللاعبون الهاتف بينهم سرًا.\n• نمط الراوي: يدير أحد اللاعبين اللعبة كاملة كراوٍ عبر التطبيق.",
      },
    ],
  },
  {
    id: "teams",
    icon: "shield",
    title: {
      en: "Teams & Victory",
      ar: "الفرق والنصر",
    },
    summary: {
      en: "Who you fight for and how your team claims victory.",
      ar: "مع من تقاتل وكيف يحقق فريقك الفوز.",
    },
    paragraphs: [
      {
        en: "• Village: Wins when all Werewolves, including any infected players, are dead.",
        ar: "• القرية: تفوز عند موت جميع المستذئبين، بما في ذلك أي لاعبين مصابين بالعدوى.",
      },
      {
        en: "• Werewolf Team: Includes starting Werewolves plus any infected or transformed Wild Child players. Wins based on the selected Settings option — Option 1 Parity (Default: Wolves >= Villagers or 1 Wolf vs 2 Villagers, e.g., 3 vs 3), Option 2 Total Elimination (0 living Villagers remain), or Option 3 Initial Count (living Villagers <= starting Wolf count with >= 1 Wolf alive; e.g., started with 3 Wolves, 1 Wolf vs 3 Villagers wins). If all Wolves die, Village victory takes priority.",
        ar: "• فريق المستذئبين: يشمل المستذئبين الأساسيين وأي مصاب بالعدوى أو طفل بري متحول. يفوز حسب الخيار المحدد في الإعدادات — الخيار 1 التكافؤ (الافتراضي: الذئاب ≥ القرويين أو 1 ضد 2، مثال 3 ضد 3)، الخيار 2 القضاء التام (لا يتبقى أي قروي حي)، أو الخيار 3 العدد الابتدائي (ينخفض القرويون الأحياء إلى عدد الذئاب الابتدائي أو أقل مع بقاء ذئب حي واحد على الأقل؛ مثال: عند البدء بـ 3 ذئاب يفوز ذئب واحد ضد 3 قرويين). وإذا مات جميع الذئاب، تفوز القرية أولًا.",
      },
      {
        en: "• Neutral: Roles with their own standalone objectives (none currently active in base decks).",
        ar: "• محايد: أدوار لها أهداف مستقلة خاصة بها (لا توجد حاليًا أدوار محايدة نشطة في التشكيلة الأساسية).",
      },
      {
        en: "• Lovers: If both lovers are alive when the game ends, they win together alongside the winning team. Their shared survival goal replaces their original team's goal, but they do not end the game by themselves.",
        ar: "• العاشقان: إذا بقي كلا العاشقين على قيد الحياة عند نهاية اللعبة، فإنهما يفوزان معًا إلى جانب الفريق الفائز. هدفهما المشترك للبقاء يحل محل هدف فريقهما الأصلي، لكنهما لا ينهيان اللعبة بمفردهما.",
      },
      {
        en: "• Cupid: Wins with the Village after acting on Night 1. If Cupid chose himself as a Lover, he wins as a Lover. If infected by the Alpha Wolf, he wins with the Werewolves.",
        ar: "• كيوبيد: يفوز مع القرية بعد تنفيذ قدرته في الليلة الأولى. إذا اختار كيوبيد نفسه كأحد العاشقين، فإنه يفوز كعاشق. وإذا أصيب بعدوى ذئب ألفا، فإنه يفوز مع المستذئبين.",
      },
    ],
  },
  {
    id: "aRound",
    icon: "moon",
    title: {
      en: "A Round of Play",
      ar: "جولة اللعب",
    },
    summary: {
      en: "The continuous cycle from Night to Dawn to Day.",
      ar: "الدورة المستمرة من الليل إلى الفجر ثم النهار.",
    },
    paragraphs: [
      {
        en: "• Night: Special roles wake in turn to use their powers. The Werewolves secretly pick a victim to eliminate.",
        ar: "• الليل: تستيقظ الأدوار الخاصة تباعًا لاستخدام قدراتها. ويختار المستذئبون سرًا ضحية لإقصائها.",
      },
      {
        en: "• Dawn: The narrator or app announces the names of those who perished during the night, or announces that no one died.",
        ar: "• الفجر: يعلن الراوي أو التطبيق أسماء من لقوا حتفهم خلال الليل، أو يعلن أن أحدًا لم يمت.",
      },
      {
        en: "• Day: Living players hold a village discussion, followed by a public vote to eliminate one suspect.",
        ar: "• النهار: يعقد اللاعبون الأحياء نقاشًا عامًا، يليه تصويت علني لإقصاء أحد المشتبه بهم.",
      },
    ],
  },
  {
    id: "voting",
    icon: "scroll",
    title: {
      en: "Voting Rules",
      ar: "قواعد التصويت",
    },
    summary: {
      en: "How village justice is decided during the day.",
      ar: "كيف تتحقق عدالة القرية أثناء النهار.",
    },
    paragraphs: [
      {
        en: "• Day 1 Skip: Voting on Day 1 can be skipped (the Mayor decides under Option 1, or by Village vote under Option 2). If skipped, the Raven's mark is skipped as well.",
        ar: "• تخطي اليوم الأول: يمكن تخطي التصويت في اليوم الأول (يقرر العمدة ذلك في الخيار 1، أو بتصويت القرية في الخيار 2). وإذا تم تخطيه، تُتخطى قدرة الغراب أيضًا.",
      },
      {
        en: "• Day 2 and Onward: Voting is mandatory every single day until the game concludes.",
        ar: "• من اليوم الثاني فصاعدًا: يصبح التصويت إلزاميًا في كل يوم حتى انتهاء اللعبة.",
      },
      {
        en: "• Voting for Yourself: Permitted. Abstaining from voting is NOT permitted; every living eligible voter must cast a vote.",
        ar: "• التصويت لنفسك: مسموح به. الامتناع عن التصويت غير مسموح؛ يجب على كل مصوت حي ومؤهل الإدلاء بصوته.",
      },
      {
        en: "• Public Ballots: Votes in live play are public. In Pass and Play, players cast secret ballots on the device and the app tallies and reveals the final vote count publicly.",
        ar: "• التصويت العلني: التصويت في اللعب الواقعي علني. وفي نمط 'مرر والعب'، يدلي اللاعبون بأصواتهم سرًا عبر الجهاز ثم يكشف التطبيق الحصيلة النهائية علنًا.",
      },
      {
        en: "• Tied Votes: Resolved strictly according to the configured Vote Tie policy (Revote, No Elimination, or Random).",
        ar: "• تعادل الأصوات: يُحسم تمامًا وفقًا لقاعدة تعادل الأصوات المحددة في الإعدادات (إعادة تصويت، لا إقصاء، أو عشوائي).",
      },
      {
        en: "• Last Words: Only a player eliminated by the daytime village vote may speak their last words before dying. Anyone killed during the night, by Hunter shot, or through heartbreak may NOT speak.",
        ar: "• الكلمات الأخيرة: يُسمح فقط للاعب المُقصى بتصويت القرية النهاري بإلقاء كلماته الأخيرة قبل الموت. أما من يُقتل ليلًا، أو برصاصة الصياد، أو بلوعة الفراق فلا يحق له التحدث.",
      },
    ],
  },
  {
    id: "theMayor",
    icon: "crown",
    title: {
      en: "The Mayor",
      ar: "العمدة",
    },
    summary: {
      en: "Two distinct ways the village leadership can be established.",
      ar: "طريقتان متميزتان لتحديد قيادة القرية.",
    },
    paragraphs: [
      {
        en: "• Option 1 (Elected Mayor): On Day 1, candidates volunteer (any role, even a Werewolf), give a campaign speech, and the Village votes. The elected Mayor gets 2 votes and a second speech. The Mayor may yield their second speech to another player (losing their second vote for that day). The Mayor decides whether Day 1 voting is skipped. If the Mayor dies, the Village agrees on a successor. An infected Mayor keeps the title and extra votes.",
        ar: "• الخيار 1 (عمدة منتخب): في اليوم الأول، يترشح المتطوعون (أي دور، حتى لو كان مستذئبًا)، ويلقون خطاباتهم وتصوت القرية. يحصل العمدة المنتخب على صوتين وخطاب ثانٍ. يجوز للعمدة منح خطابه الثاني للاعب آخر (مقابل التنازل عن صوته الإضافي لذلك اليوم). يقرر العمدة ما إذا كان تصويت اليوم الأول سيُلغى. إذا مات العمدة، تتفق القرية على خليفة له. العمدة المصاب بالعدوى يحتفظ بمنصبه وأصواته الإضافية.",
      },
      {
        en: "• Option 2 (Mayor Role Card): The Mayor is a secret Village role dealt during setup and required in the game. The Mayor may reveal their card at any time during the day or during voting (never at night), and this reveal is permanent. Once revealed, the Mayor commands 3 votes. The Mayor is completely immune to infection and has NO successor upon death. On Day 1, the Village votes by majority on whether to skip the vote.",
        ar: "• الخيار 2 (بطاقة دور العمدة): العمدة دور سري من القرية يُوزع أثناء الإعداد وهو إلزامي في اللعبة. يجوز للعمدة كشف بطاقته في أي وقت خلال النهار أو أثناء التصويت (وليس ليلًا أبدًا)، وهذا الكشف دائم ولا رجعة فيه. بمجرد الكشف، يمتلك العمدة 3 أصوات. العمدة محصن تمامًا ضد العدوى ولا يوجد خليفة له عند موته. في اليوم الأول، تقرر القرية بأغلبية الأصوات ما إذا كان سيتم تخطي التصويت.",
      },
    ],
  },
  {
    id: "death",
    icon: "warning",
    title: {
      en: "Death & Elimination",
      ar: "الموت والإقصاء",
    },
    summary: {
      en: "Rules governing fallen villagers, ghosts, and physical play.",
      ar: "القواعد المنظمة للاعبين الذين لقوا حتفهم، الأشباح، واللعب الواقعي.",
    },
    paragraphs: [
      {
        en: "• Chain Deaths: Secondary deaths (such as heartbreak or the Hunter's death-shot) trigger immediately and resolve under the same rules as normal deaths.",
        ar: "• الوفيات المتسلسلة: الوفيات الثانوية (مثل لوعة الفراق أو رصاصة الصياد عند الموت) تُنفذ فورًا وتُعامل كأي موت عادي.",
      },
      {
        en: "• Dead Players: Eliminated players may quietly spectate but may NOT speak, vote, whisper, or give hints. In the app, dead players may view all roles without spoiling.",
        ar: "• اللاعبون الموتى: يجوز للمُقصين المشاهدة بهدوء، لكن لا يحق لهم التحدث أو التصويت أو الهمس أو إعطاء أي تلميحات. في التطبيق، يمكن للموتى رؤية جميع الأدوار دون إفساد اللعبة.",
      },
      {
        en: "• Physical-Only Roles: Roles that rely on physical eye-peeking (such as the Little Girl) are designed exclusively for live physical play with a human narrator, not Pass and Play.",
        ar: "• أدوار اللعب الواقعي: الأدوار التي تعتمد على التلصص بالعينين (مثل الفتاة الصغيرة) مخصصة فقط للعب الواقعي مع راوٍ بشري، وليست لنمط مرر والعب.",
      },
    ],
  },
  {
    id: "werewolves",
    icon: "blood",
    title: {
      en: "The Werewolf Pack",
      ar: "قطيع المستذئبين",
    },
    summary: {
      en: "Pack hierarchy, nightly kills, and wolf decisions.",
      ar: "تسلسل قيادة القطيع، الصيد الليلي، وقرارات الذئاب.",
    },
    paragraphs: [
      {
        en: "• Mandatory Kill: The Werewolves' nightly kill cannot be skipped unless explicitly prevented by an ability (such as the Doctor's protection or an Alpha Wolf infection).",
        ar: "• صيد إلزامي: لا يمكن تخطي القتل الليلي للمستذئبين ما لم يُمنع بقدرة خاصة (مثل حماية الطبيب أو عدوى ذئب ألفا).",
      },
      {
        en: "• Pack Disagreement & Rank: If the Werewolves cannot agree on a victim, the highest-ranking living Werewolf breaks the tie:\n1. Alpha Wolf (Father Wolf)\n2. Mystic Wolf\n3. Regular Werewolf\n4. Infected Werewolf\n5. Black Wolf\nIf there is a tie within the same rank, the choice is picked at random.",
        ar: "• تسلسل قيادة القطيع: إذا تعذر اتفاق المستذئبين على ضحية، يحسم القرار المستذئب الأعلى رتبة بين الأحياء:\n1. ذئب ألفا (الأب الذئب)\n2. الذئب الصوفي\n3. المستذئب العادي\n4. المستذئب المصاب بالعدوى\n5. الذئب الأسود\nوإذا كان التعادل بين أصحاب نفس الرتبة، يُختار الهدف عشوائيًا.",
      },
    ],
  },
  {
    id: "infection",
    icon: "potion",
    title: {
      en: "Alpha Infection",
      ar: "عدوى ذئب ألفا",
    },
    summary: {
      en: "How the cursed bloodline spreads through the village.",
      ar: "كيف تنتقل سلالة الدم الملعونة بين أهل القرية.",
    },
    paragraphs: [
      {
        en: "• The New Wolf: An infected player immediately joins the Werewolf team, keeps their original role and abilities, learns the identities of the pack, wakes with them each night, and can never be infected again.",
        ar: "• الذئب الجديد: ينضم اللاعب المصاب بالعدوى فورًا إلى فريق المستذئبين، ويحتفظ بدوره الأصلي وقدراته، ويتعرف على أفراد القطيع، ويستيقظ معهم كل ليلة، ولا يمكن أن يُصاب بالعدوى مرة أخرى.",
      },
      {
        en: "• Permanent Bond: The infection endures even if the Alpha Wolf dies later in the game.",
        ar: "• عدوى دائمة: تستمر العدوى وتبقى حتى لو مات ذئب ألفا لاحقًا في اللعبة.",
      },
      {
        en: "• Public Announcement: When an infection succeeds, the narrator immediately announces to the room that someone was infected (never revealing who), and repeats this announcement at dawn.",
        ar: "• الإعلان العام: عند نجاح العدوى، يعلن الراوي فورًا للحضور أن شخصًا ما قد أُصيب بالعدوى (دون كشف هويته مطلقًا)، ويعيد هذا الإعلان عند الفجر.",
      },
    ],
  },
];
