// ---------------------------------------------------------------------------
// Guide Content: Role Interactions (Niche Rules & By-Situation Q&A)
// Includes all roles in roles.js (including the Mayor) plus situational scenarios.
// English & Arabic (Arabic marked as: needs native review).
// ---------------------------------------------------------------------------

export const ROLE_INTERACTIONS = [
  {
    roleId: "fatherWolf",
    roleName: { en: "Alpha Wolf (Father Wolf)", ar: "ذئب ألفا (الأب الذئب)" },
    icon: "blood",
    summary: {
      en: "Infection replaces the nightly kill on Night 1 or Night 2 and creates a permanent pack member.",
      ar: "العدوى تحل محل القتل الليلي في الليلة 1 أو 2 وتصنع عضوًا دائمًا في القطيع.",
    },
    rules: [
      {
        short: {
          en: "Can only infect Village or Neutral players, on Night 1 or Night 2, once per game.",
          ar: "يمكنه فقط إصابة لاعبي القرية أو المحايدين، في الليلة 1 أو 2، ولمرة واحدة فقط في اللعبة.",
        },
        detail: {
          en: "Infecting replaces the Werewolf kill for that night. If the Alpha Wolf dies before Night 2 without acting, the infection ability is lost forever. An infection already completed remains active permanently.",
          ar: "العدوى تحل محل القتل الليلي للذئاب لتلك الليلة. إذا مات ذئب ألفا قبل الليلة الثانية دون استخدام قدرته، تضيع القدرة نهائيًا. والعدوى التي تمت بالفعل تظل سارية بشكل دائم.",
        },
      },
      {
        short: {
          en: "The Doctor's protection prevents the infection.",
          ar: "حماية الطبيب تمنع وقوع العدوى.",
        },
        detail: {
          en: "If the Doctor protects the target, the infection is blocked, but the Alpha Wolf's charge is still consumed. The Witch's healing potion cannot stop or undo an infection.",
          ar: "إذا وفر الطبيب الحماية للهدف، تُحبط العدوى وتُستهلك المحاولة دون نتيجة. ولا يمكن لجرعة شفاء الساحرة منع العدوى أو علاجها.",
        },
      },
      {
        short: {
          en: "Priest Holy Water vs. Infection timing.",
          ar: "توقيت الماء المقدس للكاهن ضد المصاب بالعدوى.",
        },
        detail: {
          en: "If the Priest throws Holy Water on the target before the narrator informs them of their infection, the target survives, the Priest dies, and the infection completes. If hit after they are informed, the infected player dies normally. A poisoned infected player dies normally.",
          ar: "إذا رمى الكاهن الماء المقدس على الهدف قبل أن يعلمه الراوي بإصابته، ينجو الهدف ويموت الكاهن وتكتمل العدوى. أما إذا أصابه الماء بعد إعلامه، فيموت المصاب كأي ذئب. وإذا سُمم المصاب بجرعة الساحرة يموت بشكل طبيعي.",
        },
      },
      {
        short: {
          en: "Infected players register as Werewolves to Seer and Fox.",
          ar: "المصاب بالعدوى يظهر كمستذئب للعرافة والثعلب.",
        },
        detail: {
          en: "The Seer and Fox detect an infected player as a Werewolf. The Mystic Wolf inspects them and sees their original underlying role.",
          ar: "تكشف العرافة والثعلب المصاب بالعدوى كذئب. بينما يرى الذئب الصوفي دوره الأصلي الحقيقي.",
        },
      },
    ],
  },
  {
    roleId: "doctor",
    roleName: { en: "Doctor (Protector)", ar: "الطبيب (الحارس)" },
    icon: "shield",
    summary: {
      en: "Guards one player each night against wolf attacks and infection.",
      ar: "يحمي لاعبًا واحدًا كل ليلة من هجمات الذئاب والعدوى.",
    },
    rules: [
      {
        short: {
          en: "Protects against Werewolf kills and Alpha Wolf infections.",
          ar: "يحمي من قتل المستذئبين ومن عدوى ذئب ألفا.",
        },
        detail: {
          en: "The Doctor's shield does NOT protect against the Witch's poison, the Priest's Holy Water, or the Black Wolf's silence.",
          ar: "درع الطبيب لا يحمي من سم الساحرة، ولا من الماء المقدس للكاهن، ولا من إسكات الذئب الأسود.",
        },
      },
      {
        short: {
          en: "Cannot protect the same player on two consecutive nights.",
          ar: "لا يمكنه حماية نفس اللاعب في ليلتين متتاليتين.",
        },
        detail: {
          en: "The Doctor may protect themselves as often as desired, but never two nights in a row.",
          ar: "يجوز للطبيب حماية نفسه كلما رغب، ولكن دون أن يحمي نفسه في ليلتين متتاليتين.",
        },
      },
      {
        short: {
          en: "Protection still holds if the Doctor dies that night.",
          ar: "تظل الحماية سارية وفعالة حتى لو قُتل الطبيب في تلك الليلة.",
        },
        detail: {
          en: "An infected Doctor protects the Werewolf team: defending wolves against Witch poison, Priest water, and even friendly attacks from their own pack.",
          ar: "الطبيب المصاب بالعدوى يدافع عن مصلحة فريق الذئاب: فيحمي الذئاب من سم الساحرة وماء الكاهن وحتى من هجمات قطيعهم الخاصة.",
        },
      },
    ],
  },
  {
    roleId: "witch",
    roleName: { en: "Witch", ar: "الساحرة" },
    icon: "potion",
    summary: {
      en: "Commands one Healing potion and one Poison potion across the game.",
      ar: "تمتلك جرعة شفاء واحدة وجرعة سم واحدة طوال اللعبة.",
    },
    rules: [
      {
        short: {
          en: "Healing only revives a player killed by the Werewolves.",
          ar: "جرعة الشفاء تنقذ فقط لاعبًا قتله المستذئبون.",
        },
        detail: {
          en: "Healing cannot revive someone killed by Holy Water, heartbreak, or poison, and cannot reverse an infection. If the Doctor already prevented the attack, there is nothing to revive.",
          ar: "لا يمكن للشفاء إنقاذ من مات بالماء المقدس أو لوعة الفراق أو السم، ولا يمكنه إبطال العدوى. وإذا كان الطبيب قد صد الهجوم، فلا يوجد ضحية لإحيائها.",
        },
      },
      {
        short: {
          en: "Cannot use both potions on the same night.",
          ar: "لا يمكنها استخدام كلا الجرعتين في نفس الليلة.",
        },
        detail: {
          en: "Potions chosen on the night the Witch dies still take full effect. If infected, she retains all remaining potions for the Werewolf team.",
          ar: "الجرعات المستخدمة في الليلة التي تُقتل فيها الساحرة تظل نافذة المفعول. وإذا أُصيبت بالعدوى، تحتفظ بكل جرعاتها المتبقية لصالح الذئاب.",
        },
      },
    ],
  },
  {
    roleId: "priest",
    roleName: { en: "Priest", ar: "الكاهن" },
    icon: "potion",
    summary: {
      en: "Possesses a single flask of Holy Water that purges evil or backfires lethally.",
      ar: "يمتلك قارورة واحدة من الماء المقدس تُطهر الشر أو ترتد عليه بموت محقق.",
    },
    rules: [
      {
        short: {
          en: "Once per game, Holy Water kills only a true Werewolf team member.",
          ar: "مرة واحدة في اللعبة، الماء المقدس يقتل فقط عضوًا حقيقيًا في فريق الذئاب.",
        },
        detail: {
          en: "Targeting a Villager, Neutral, the Lycan, or himself immediately kills the Priest instead. The Doctor cannot shield against the water or its backfire, and the Witch cannot revive someone killed by Holy Water.",
          ar: "استهداف قروي أو محايد أو المستذئب البشري أو نفسه يقتل الكاهن فورًا. ولا يمكن للطبيب صد الماء أو ردته، ولا تستطيع الساحرة إحياء من قتله الماء المقدس.",
        },
      },
      {
        short: {
          en: "Secret Holy Water resolution.",
          ar: "سرية مفعول الماء المقدس.",
        },
        detail: {
          en: "If the Priest is killed the same night, the water still lands. The Village is never told Holy Water was used; they only see deaths at dawn.",
          ar: "إذا مات الكاهن في نفس الليلة، يُنفذ الماء المقدس عمله. ولا يتم إخبار القرية باستخدام الماء المقدس مطلقًا، بل يعلمون بالوفيات فقط عند الفجر.",
        },
      },
      {
        short: {
          en: "Infected Priest's water flips to target Important Roles.",
          ar: "الماء المقدس للكاهن المصاب ينقلب لاستهداف الأدوار المهمة.",
        },
        detail: {
          en: "If infected, Holy Water kills designated 'important roles' (default Doctor, Witch, Seer). Targeting any other player kills the Priest (including Werewolves, Lycan, himself, or important roles who were already infected).",
          ar: "إذا أُصيب الكاهن، ينقلب الماء المقدس ليقتل الأدوار المهمة المحددة (الطبيب، الساحرة، العرافة). واستهداف أي شخص آخر يقتل الكاهن (بما في ذلك الذئاب، المستذئب البشري، نفسه، أو أي دور مهم أُصيب بالعدوى مسبقًا).",
        },
      },
    ],
  },
  {
    roleId: "cupid",
    roleName: { en: "Cupid & The Lovers", ar: "كيوبيد والعاشقان" },
    icon: "heart",
    summary: {
      en: "Binds two souls in eternal devotion at the very start of Night 1.",
      ar: "يربط روحين برباط أبدي في بداية الليلة الأولى.",
    },
    rules: [
      {
        short: {
          en: "Cupid acts once at the start of Night 1 and may choose himself.",
          ar: "يتصرف كيوبيد مرة واحدة في بداية الليلة الأولى ويجوز له اختيار نفسه.",
        },
        detail: {
          en: "Lovers learn each other's identities but not each other's roles. If one Lover dies by any cause, the other immediately dies of heartbreak.",
          ar: "يتعرف العاشقان على هوية بعضهما البعض دون معرفة أدوار بعضهما. وإذا مات أحد العاشقين لأي سبب، يموت الآخر فورًا بلوعة الفراق.",
        },
      },
      {
        short: {
          en: "Heartbreak cannot be prevented by Doctor or Witch.",
          ar: "لا يمكن للطبيب أو الساحرة منع لوعة الفراق.",
        },
        detail: {
          en: "However, if the primary attack was prevented or healed, no heartbreak occurs. Investigations see Lovers as their original role and allegiance. An infected Lover joins the Werewolves but keeps the Lovers' shared goal.",
          ar: "ولكن إذا أُحبط الهجوم الأساسي أو شُفي، فلا تقع لوعة الفراق. تحقيقات العرافة ترى العشاق بأدوارهم وولائهم الأصلي. العاشق المصاب بالعدوى ينضم للذئاب لكنه يحتفظ بهدف العشاق المشترك.",
        },
      },
    ],
  },
  {
    roleId: "hunter",
    roleName: { en: "Hunter", ar: "الصياد" },
    icon: "bow",
    summary: {
      en: "Fires a retaliatory death-shot upon dying by any means.",
      ar: "يطلق رصاصة انتقامية عند موته بأي وسيلة كانت.",
    },
    rules: [
      {
        short: {
          en: "Shoots one living player immediately upon dying by any cause.",
          ar: "يطلق النار على لاعب حي فور موته بأي سبب كان.",
        },
        detail: {
          en: "Triggers on wolf kills, poison, daytime lynch, and heartbreak. Nobody can prevent or block the shot. If voted out by the Village, the Hunter gives last words, then shoots. An infected Hunter still fires their shot.",
          ar: "تتفعل رصاصته عند هجوم الذئاب، السم، الإعدام النهاري، أو لوعة الفراق. ولا يمكن لأحد منع أو صد الرصاصة. إذا صوّتت القرية على إعدامه، يُلقي كلماته الأخيرة ثم يطلق النار. الصياد المصاب بالعدوى يطلق رصاصته أيضًا.",
        },
      },
    ],
  },
  {
    roleId: "wildChild",
    roleName: { en: "Wild Child", ar: "الطفل البري" },
    icon: "user",
    summary: {
      en: "Chooses a role model on Night 1 and turns into a Werewolf if they die.",
      ar: "يختار قدوة في الليلة الأولى ويتحول إلى مستذئب إذا ماتت قدوته.",
    },
    rules: [
      {
        short: {
          en: "Chooses any other living player as role model on Night 1.",
          ar: "يختار أي لاعب حي آخر كقدوة له في الليلة الأولى.",
        },
        detail: {
          en: "The chosen role model is never told they were picked. If the role model dies by any cause (including voting), the Wild Child transforms into a regular Werewolf, joins the pack, and the room is told a role model died and a new wolf has risen (never who). If infected, they become a Werewolf immediately.",
          ar: "لا يتم إخبار القوة المختارة باختيارها أبدًا. وإذا ماتت القدوة لأي سبب (بما في ذلك التصويت)، يتحول الطفل البري إلى مستذئب عادي وينضم للقطيع، ويُعلن للقرية أن قدوة قد ماتت وأن ذئبًا جديدًا قد ظهر (دون ذكر الأسماء). وإذا أُصيب بعدوى ألفا، يتحول إلى مستذئب فورًا.",
        },
      },
    ],
  },
  {
    roleId: "lycan",
    roleName: { en: "Lycan", ar: "المستذئب البشري" },
    icon: "wolf",
    summary: {
      en: "A loyal villager whose tainted aura misleads mystical investigations.",
      ar: "قروي وفيّ لكن هالته الملوثة تضلل التحقيقات الروحية.",
    },
    rules: [
      {
        short: {
          en: "Belongs to the Village team, but detected as a Werewolf.",
          ar: "ينتمي لفريق القرية، لكنه يُكشف كمستذئب.",
        },
        detail: {
          en: "The Seer, Fox, and Bear detect the Lycan as a Werewolf. The Mystic Wolf sees their true role. Priest Holy Water treats the Lycan as a Villager (and backfires, killing the Priest).",
          ar: "تكشف العرافة والثعلب والدب المستذئب البشري كذئب. بينما يرى الذئب الصوفي دوره الحقيقي. والماء المقدس للكاهن يعامله كقروي (فترتد القارورة وتقتل الكاهن).",
        },
      },
    ],
  },
  {
    roleId: "seer",
    roleName: { en: "Seer", ar: "العرافة" },
    icon: "eye",
    summary: {
      en: "Peeks into the team allegiance of one living player each night.",
      ar: "تستطلع ولاء فريق لاعب حي واحد كل ليلة.",
    },
    rules: [
      {
        short: {
          en: "Results cannot be blocked and succeed even if target dies.",
          ar: "لا يمكن حجب نتائجها، وتنجح حتى لو مات الهدف في نفس الليلة.",
        },
        detail: {
          en: "The Doctor and Witch cannot prevent the Seer's inspection. If the Seer dies the same night, the result is NOT announced. Neutral players appear as Village to the Seer. Announcement mode (public or private) follows the settings.",
          ar: "لا يستطيع الطبيب أو الساحرة منع كشف العرافة. وإذا ماتت العرافة في نفس الليلة، فلا تُعلن النتيجة. واللاعبون المحايدون يظهرون كقرية للعرافة. وطريقة الإعلان (علنية أو خاصة) تتبع الإعدادات.",
        },
      },
    ],
  },
  {
    roleId: "fox",
    roleName: { en: "Fox", ar: "الثعلب" },
    icon: "eye",
    summary: {
      en: "Smells a trio of 3 consecutive living neighbors to detect wolves.",
      ar: "يشم مجموعة من 3 جيران أحياء متتاليين لكشف وجود الذئاب.",
    },
    rules: [
      {
        short: {
          en: "Has 2 total uses across the game; dead players are skipped.",
          ar: "يمتلك محاولتين طوال اللعبة، ويتم تجاوز اللاعبين الموتى.",
        },
        detail: {
          en: "Checks 3 consecutive living players in the circle (can include himself). Yields a Yes/No result. Skipping a night does not consume a use. If the Fox dies that night, results are not announced.",
          ar: "يفحص 3 لاعبين أحياء متتاليين في حلقة الجلوس (ويمكن أن يشمل نفسه). يعطي نتيجة نعم/لا. وتخطي ليلة لا يستهلك المحاولة. وإذا مات الثعلب تلك الليلة، لا تُعلن النتيجة.",
        },
      },
    ],
  },
  {
    roleId: "bear",
    roleName: { en: "Bear", ar: "الدب" },
    icon: "warning",
    summary: {
      en: "Growls on Night 1 if an evil neighbor sits next to him in the physical circle.",
      ar: "يزأر في الليلة الأولى إذا جلس بجواره جار شرير في حلقة الجلوس الواقعية.",
    },
    rules: [
      {
        short: {
          en: "First night only: Checks immediate living physical neighbors.",
          ar: "في الليلة الأولى فقط: يفحص جيرانه المباشرين الأحياء في الحلقة.",
        },
        detail: {
          en: "Checks the player sitting to the left and right. The Lycan counts as a Werewolf for this check. Whether the growl is heard publicly or kept private follows the settings.",
          ar: "يفحص اللاعبين الجالسين عن يمينه ويساره مباشرة. ويُحسب المستذئب البشري كذئب في هذا الفحص. وإعلان التحذير (علني أو خاص) يتبع الإعدادات.",
        },
      },
    ],
  },
  {
    roleId: "mysticWolf",
    roleName: { en: "Mystic Wolf", ar: "الذئب الصوفي" },
    icon: "eye",
    summary: {
      en: "Inspects the exact identity and role of one player each night.",
      ar: "يستطلع الهوية الدقيقة والدور الحقيقي للاعب واحد كل ليلة.",
    },
    rules: [
      {
        short: {
          en: "Learns exact role definitions, seeing through Lycan disguises.",
          ar: "يعرف الدور الدقيق، ويكشف حقيقة تنكر المستذئب البشري.",
        },
        detail: {
          en: "Sees the real role of infected players and Lycans. If the Mystic Wolf dies that night, the result is not announced. Announcement rules follow the settings.",
          ar: "يرى الدور الحقيقي للاعبين المصابين بالعدوى وللمستذئب البشري. وإذا مات الذئب الصوفي في تلك الليلة، فلا تُعلن النتيجة. وتتبع قواعد الإعلان الإعدادات المحددة.",
        },
      },
    ],
  },
  {
    roleId: "blackWolf",
    roleName: { en: "Black Wolf", ar: "الذئب الأسود" },
    icon: "mute",
    summary: {
      en: "Silences one player each day, stripping their ability to speak or gesture.",
      ar: "يخرس لاعبًا واحدًا كل يوم، مجردًا إياه من القدرة على الكلام أو الإشارة.",
    },
    rules: [
      {
        short: {
          en: "Silences one player; cannot target the same player on consecutive days.",
          ar: "يخرس لاعبًا واحدًا، ولا يمكنه استهداف نفس اللاعب في يومين متتاليين.",
        },
        detail: {
          en: "Can target himself, other Werewolves, or infected wolves. Doctor and Witch cannot block silence. A silenced player cannot speak, defend, gesture, or hint, but CAN still vote and use abilities. The silence expires when the next night begins.",
          ar: "يمكنه استهداف نفسه أو ذئاب آخرين أو مصابين. ولا يستطيع الطبيب أو الساحرة منع الإسكات. اللاعب المخرس لا يمكنه التحدث أو الدفاع أو الإشارة أو التلميح، لكن يحق له التصويت واستخدام قدراته. وينتهي الإسكات بحلول الليل التالي.",
        },
      },
    ],
  },
  {
    roleId: "raven",
    roleName: { en: "Raven", ar: "الغراب" },
    icon: "scroll",
    summary: {
      en: "Marks one player with 2 penalty votes during the voting phase.",
      ar: "يميز لاعبًا بصوتين جزائيين ضده أثناء مرحلة التصويت.",
    },
    rules: [
      {
        short: {
          en: "Adds +2 votes against the marked player for that day's vote only.",
          ar: "يضيف +2 صوت ضد اللاعب المحدد لتصويت ذلك اليوم فقط.",
        },
        detail: {
          en: "Votes count fully toward elimination and ties. The Raven may mark himself or the same player on consecutive days. If Day 1 voting is skipped, the mark is skipped. If the Raven dies at night, he cannot mark the next day.",
          ar: "تُحسب الأصوات بالكامل في الإقصاء والتعادل. يجوز للغراب تمييز نفسه أو نفس اللاعب في أيام متتالية. وإذا أُلغي تصويت اليوم الأول، يُلغى التمييز. وإذا مات الغراب ليلًا، لا يمكنه التمييز في اليوم التالي.",
        },
      },
    ],
  },
  {
    roleId: "threeFaced",
    roleName: { en: "Three-Faced", ar: "ذو الوجوه الثلاثة" },
    icon: "masks",
    summary: {
      en: "Cycles powers across nights: Doctor (N1), Seer (N2), Witch (N3).",
      ar: "تتعاقب قدراته كل ليلة: طبيب (الليلة 1)، عرافة (الليلة 2)، ساحرة (الليلة 3).",
    },
    rules: [
      {
        short: {
          en: "Fixed cycle follows the night count even if a night is skipped.",
          ar: "دورة ثابتة تتبع رقم الليلة حتى لو تم تخطي ليلة.",
        },
        detail: {
          en: "Doctor on nights 1, 4, 7... Seer on 2, 5, 8... Witch on 3, 6, 9... Has its own separate potion bank from the true Witch. If infected, each form operates with that role's infected mechanics.",
          ar: "طبيب في الليالي 1، 4، 7... وعرافة في 2، 5، 8... وساحرة في 3، 6، 9... ويمتلك رصيد جرعات منفصل تمامًا عن الساحرة الحقيقية. وإذا أُصيب بالعدوى، تعمل كل شخصية بقواعد ذلك الدور المصاب.",
        },
      },
    ],
  },
  {
    roleId: "littleGirl",
    roleName: { en: "Little Girl", ar: "الفتاة الصغيرة" },
    icon: "eye",
    summary: {
      en: "Physical-only role: secret peeking during the Werewolves' turn.",
      ar: "دور للعب الواقعي فقط: التلصص سرًا أثناء دور المستذئبين.",
    },
    rules: [
      {
        short: {
          en: "Physical play only; peeks secretly while wolves are awake.",
          ar: "للعب الواقعي فقط؛ تتلصص سرًا أثناء استيقاظ الذئاب.",
        },
        detail: {
          en: "If a Werewolf notices her peeking, she dies immediately at dawn. The Doctor and Witch cannot save her. She can spot a transformed Wild Child. If infected, she becomes a regular Werewolf and permanently loses her peeking ability.",
          ar: "إذا لاحظها أحد المستذئبين وهي تتلصص، تموت فورًا عند الفجر. ولا يستطيع الطبيب أو الساحرة إنقاذها. وتستطيع رصد الطفل البري المتحول. وإذا أُصيبت بالعدوى، تصبح مستذئبًا عاديًا وتفقد قدرة التلصص نهائيًا.",
        },
      },
    ],
  },
  {
    roleId: "mayor",
    roleName: { en: "Mayor", ar: "العمدة" },
    icon: "crown",
    summary: {
      en: "Hidden Village leader with 3 votes upon revealing; immune to infection.",
      ar: "قائد القرية المتخفي بـ 3 أصوات عند الكشف؛ محصن ضد العدوى.",
    },
    rules: [
      {
        short: {
          en: "May reveal their card at any time during the day or during voting.",
          ar: "يجوز له كشف بطاقته في أي وقت خلال النهار أو أثناء التصويت.",
        },
        detail: {
          en: "Never at night. The reveal is permanent and awards 3 votes. The Mayor is completely immune to infection and has NO successor when dead. On Day 1, the Village votes by majority whether to skip voting.",
          ar: "ليس في الليل أبدًا. الكشف دائم ويمنح 3 أصوات. العمدة محصن تمامًا ضد العدوى ولا يوجد خليفة له عند موته. وفي اليوم الأول، تقرر القرية بالأغلبية ما إذا كان سيتم تخطي التصويت.",
        },
      },
    ],
  },
  {
    roleId: "villager",
    roleName: { en: "Villager", ar: "القروي" },
    icon: "user",
    summary: {
      en: "Simple, honest villager relying solely on deduction and debate.",
      ar: "قروي بسيط يعتمد فقط على الاستنتاج والنقاش.",
    },
    rules: [
      {
        short: {
          en: "No night action; sleeps peacefully through the night.",
          ar: "لا يمتلك قدرة ليلية؛ ينام بسلام طوال الليل.",
        },
        detail: {
          en: "No special night powers. If infected by the Alpha Wolf, becomes a regular Werewolf and wakes with the pack.",
          ar: "لا يمتلك قدرات ليلية خاصة. وإذا أُصيب بعدوى ذئب ألفا، يصبح مستذئبًا عاديًا ويستيقظ مع القطيع.",
        },
      },
    ],
  },
  {
    roleId: "werewolf",
    roleName: { en: "Werewolf", ar: "المستذئب" },
    icon: "wolf",
    summary: {
      en: "A standard member of the pack hunting every night.",
      ar: "عضو عادي في القطيع يخرج للصيد كل ليلة.",
    },
    rules: [
      {
        short: {
          en: "Wakes with the pack each night to choose one victim to kill.",
          ar: "يستيقظ مع القطيع كل ليلة لاختيار ضحية واحدة لقتلها.",
        },
        detail: {
          en: "Follows pack majority voting. If a tie occurs and cannot be resolved, the rank hierarchy decides.",
          ar: "يتبع تصويت أغلبية القطيع. وإذا تعادل القطيع وتعذر حسمه، يقرر التسلسل القيادي للرتب.",
        },
      },
    ],
  },
  {
    roleId: "detective",
    roleName: { en: "Detective", ar: "المحقق" },
    icon: "eye",
    summary: {
      en: "Each night compares two other living players to learn whether they share a team.",
      ar: "يقارن كل ليلة لاعبين آخرين أحياء لمعرفة ما إذا كانا في نفس الفريق.",
    },
    rules: [
      {
        short: {
          en: "Lycan and infected players count as Werewolves.",
          ar: "يُحسب الليكان والمصابون ضمن فريق المستذئبين.",
        },
        detail: {
          en: "Neutral players follow the pre-game rule (with Village, shared Neutral, or each Neutral solo). Cannot pick self.",
          ar: "يتبع المحايدون القاعدة المحددة قبل اللعبة (مع القرية، أو فريق محايد مشترك، أو كل محايد منفرد). لا يمكن اختيار نفسه.",
        },
      },
    ],
  },
  {
    roleId: "thief",
    roleName: { en: "Thief", ar: "اللص" },
    icon: "users",
    summary: {
      en: "Narrator-only unique role that steals another player's role on Night 1.",
      ar: "دور فريد لوضع الراوي فقط يسرق دور لاعب آخر في الليلة الأولى.",
    },
    rules: [
      {
        short: {
          en: "Victim becomes a plain Villager and is notified privately.",
          ar: "تصبح الضحية قروياً عادياً ويتم إبلاغها سراً.",
        },
        detail: {
          en: "Acts in the earliest slot of Night 1 Phase I. Max 1 copy per game and locked in Pass & Play.",
          ar: "يعمل في أول دور في المرحلة الأولى من الليلة الأولى. نسخة واحدة كحد أقصى ومحظور في مرّر والعب.",
        },
      },
    ],
  },
  {
    roleId: "fool",
    roleName: { en: "Fool", ar: "أحمق القرية" },
    icon: "shield",
    summary: {
      en: "Survives being lynched once, reveals their card, and loses the right to vote.",
      ar: "ينجو من الإعدام بالتصويت وتنكشف بطاقته، لكنه يفقد حق التصويت.",
    },
    rules: [
      {
        short: {
          en: "Still talks and counts as living until killed.",
          ar: "يستمر في الكلام ويُحسب ضمن الأحياء حتى يُقتل.",
        },
        detail: {
          en: "Vulnerability to wolves, poison, Holy Water, and Hunter shot is configurable before the game.",
          ar: "إمكانية قتله بالمستذئبين أو السم أو الماء المقدس أو الصياد قابلة للضبط قبل اللعبة.",
        },
      },
    ],
  },
  {
    roleId: "jester",
    roleName: { en: "Jester", ar: "المهرج" },
    icon: "crown",
    summary: {
      en: "Neutral solo role that wins immediately if voted out by the Village.",
      ar: "دور محايد منفرد يفوز فوراً إذا أعدمته القرية بالتصويت.",
    },
    rules: [
      {
        short: {
          en: "Only day lynching triggers the win; appears innocent to Seer/Fox/Bear.",
          ar: "الإعدام بالتصويت فقط يحقق الفوز؛ ويظهر بريئاً للعرافة والثعلب والدب.",
        },
        detail: {
          en: "If infected by the Alpha Wolf, the Jester loses their solo win condition and joins the Werewolves.",
          ar: "إذا أصابه ذئب ألفا، يفقد شرط فوزه المنفرد وينضم لفريق المستذئبين.",
        },
      },
    ],
  },
  {
    roleId: "guardianAngel",
    roleName: { en: "Guardian Angel", ar: "الملاك الحارس" },
    icon: "shield",
    summary: {
      en: "Shields one player each night against wolf kills, infection, and next-day lynching.",
      ar: "يحمي لاعباً واحداً كل ليلة ضد قتل الذئاب والعدوى وتصويت اليوم التالي.",
    },
    rules: [
      {
        short: {
          en: "Self-protect allowed, not twice in a row. Does not block poison, Holy Water, or Hunter.",
          ar: "حماية النفس مسموحة، لكن ليس مرتين متتاليتين. لا يمنع السم أو الماء المقدس أو الصياد.",
        },
        detail: {
          en: "Shielding a real Werewolf (NOT the Lycan) transforms the Guardian Angel into a Fallen Angel at dawn.",
          ar: "حماية مستذئب حقيقي (وليس الليكان) تحوّل الملاك الحارس إلى ملاك ساقط عند الفجر.",
        },
      },
    ],
  },
  {
    roleId: "fallenAngel",
    roleName: { en: "Fallen Angel", ar: "الملاك الساقط" },
    icon: "warning",
    summary: {
      en: "Werewolf ally who curses one player each night to pierce all protections and heals.",
      ar: "حليف المستذئبين الذي يلعن لاعباً كل ليلة لاختراق جميع الحمايات والشفاء.",
    },
    rules: [
      {
        short: {
          en: "Blocks Doctor, Witch heal, and Guardian Angel shield; cannot repeat same target consecutively.",
          ar: "يعطل الطبيب والساحرة والملاك الحارس؛ لا يمكن تكرار نفس الهدف ليلتين متتاليتين.",
        },
        detail: {
          en: "Votes in the pack and sits right after Mystic Wolf in tiebreak priority.",
          ar: "يصوّت مع القطيع وتأتي أولويته في كسر التعادل مباشرة بعد المستذئب الغامض.",
        },
      },
    ],
  },
  {
    roleId: "whiteWolf",
    roleName: { en: "White Wolf", ar: "الذئب الأبيض" },
    icon: "wolf",
    summary: {
      en: "Hunts with the pack but holds one solo kill to win as the last wolf standing.",
      ar: "يصطاد مع القطيع ويملك ضربة منفردة لمرة واحدة ليفوز كآخر ذئب حي.",
    },
    rules: [
      {
        short: {
          en: "Appears as a Werewolf to everyone and ranks lowest among natural wolves in tiebreaks.",
          ar: "يظهر كمستذئب للجميع وهو الأدنى أولوية بين الذئاب الطبيعية في كسر التعادل.",
        },
        detail: {
          en: "Wins alone only if they are the sole surviving wolf when the Werewolves win.",
          ar: "يفوز وحده فقط إذا كان آخر مستذئب حي عند فوز المستذئبين.",
        },
      },
    ],
  },
  {
    roleId: "hangman",
    roleName: { en: "Hangman", ar: "الجلاد" },
    icon: "scales",
    summary: {
      en: "Passive role granting an extra vote whenever the Village lynches a Werewolf.",
      ar: "دور سلبي يمنح القرية تصويتاً إضافياً كلما أعدمت مستذئباً.",
    },
    rules: [
      {
        short: {
          en: "Can chain if they keep lynching wolves; identity stays secret.",
          ar: "يمكن أن يتسلسل إذا استمروا في إعدام الذئاب؛ وتبقى هويته سرية.",
        },
        detail: {
          en: "In Narrator mode, the Raven's +2 curse carries over into the bonus vote.",
          ar: "في وضع الراوي، تنتقل لعنة الغراب (+2) إلى التصويت الإضافي.",
        },
      },
    ],
  },
  {
    roleId: "noble",
    roleName: { en: "Noble", ar: "النبيل" },
    icon: "crown",
    summary: {
      en: "If killed during the night, the entire next day phase and Raven curse are skipped.",
      ar: "إذا قُتل ليلاً، يُتخطى اليوم التالي بالكامل ولعنة الغراب.",
    },
    rules: [
      {
        short: {
          en: "Triggers on any night death, never on day lynch.",
          ar: "يتفعل عند أي موت ليلي، ولا يتفعل عند الإعدام بالتصويت نهاراً.",
        },
        detail: {
          en: "After announcing night casualties, the game moves straight to the following night.",
          ar: "بعد إعلان ضحايا الليل، تنتقل اللعبة مباشرة إلى الليلة التالية.",
        },
      },
    ],
  },
];

export const SITUATION_INTERACTIONS = [
  {
    id: "loverInfected",
    question: {
      en: "What if my Lover is infected?",
      ar: "ماذا لو أُصيب العاشق بالعدوى؟",
    },
    answer: {
      en: "They join the Werewolves, but keep the Lovers' goal to survive together.",
      ar: "ينضم إلى المستذئبين، لكنه يحتفظ بهدف العشاق المشترك للبقاء معًا على قيد الحياة.",
    },
  },
  {
    id: "doctorVsHolyWater",
    question: {
      en: "Can the Doctor stop the Priest's Holy Water?",
      ar: "هل يستطيع الطبيب إيقاف الماء المقدس للكاهن؟",
    },
    answer: {
      en: "No. The Doctor cannot protect against Holy Water or its backfire.",
      ar: "لا. لا يستطيع الطبيب الحماية من الماء المقدس أو من ردته القاتلة.",
    },
  },
  {
    id: "hunterHeartbreakShot",
    question: {
      en: "What if the Hunter dies from heartbreak?",
      ar: "ماذا لو مات الصياد بلوعة الفراق؟",
    },
    answer: {
      en: "He still shoots. The death trigger activates immediately upon any death.",
      ar: "يطلق النار كالمعتاد. تتفعل رصاصة الموت فورًا عند موته بأي سبب كان.",
    },
  },
  {
    id: "witchSavesPriestVictim",
    question: {
      en: "Can the Witch save someone killed by the Priest?",
      ar: "هل تستطيع الساحرة إنقاذ من قتله الكاهن؟",
    },
    answer: {
      en: "No. Healing only revives victims attacked by the Werewolves.",
      ar: "لا. جرعة الشفاء تنقذ فقط ضحايا هجمات المستذئبين.",
    },
  },
  {
    id: "alphaWolfDeathInfection",
    question: {
      en: "What happens when the Alpha Wolf dies?",
      ar: "ماذا يحدث عند موت ذئب ألفا؟",
    },
    answer: {
      en: "Infected players stay infected permanently. If he dies before Night 2 without acting, the ability is lost.",
      ar: "اللاعبون المصابون يظلون مصابين بشكل دائم. وإذا مات قبل الليلة 2 دون استخدام قدرته، تضيع القدرة نهائيًا.",
    },
  },
  {
    id: "wildChildModelLynch",
    question: {
      en: "What if the Wild Child's role model is voted out?",
      ar: "ماذا لو تم إعدام قدوة الطفل البري بالتصويت؟",
    },
    answer: {
      en: "The Wild Child transforms into a Werewolf immediately upon their death.",
      ar: "يتحول الطفل البري إلى مستذئب فورًا عند موتها.",
    },
  },
  {
    id: "seerTargetDies",
    question: {
      en: "Do the Seer's results work on a player who dies that night?",
      ar: "هل تنجح نتيجة العرافة على لاعب يموت في نفس الليلة؟",
    },
    answer: {
      en: "Yes. The inspection succeeds even if the target is killed that night.",
      ar: "نعم. ينجح الاستطلاع حتى لو قُتل الهدف في نفس الليلة.",
    },
  },
];
