import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import {
  useStorybookTheme,
  STORYBOOK_MODES,
  computeContrastRatio,
} from "../theme";
import { SCENERY, StorybookIcon } from "../assets";
import {
  Page,
  ChapterTitle,
  OrnamentDivider,
  SealButton,
  RibbonStepper,
  Banner,
  StatusChip,
  SettingRow,
  RoleCardFrame,
  RoleTile,
  Dialog,
  Toast,
  ScreenHeader,
} from "../components/storybook";

const { EmptyVillageVignette } = SCENERY;

const SAMPLE_COPY = {
  ltr: {
    back: "Home",
    headerBadge: "DEV · Preview",
    title: "The Illuminated Storybook",
    kicker: "DESIGN SYSTEM CODEX",
    subtitle: "Toggle Day/Night and LTR/RTL above to inspect every token and component on your device.",
    step1: "Roles",
    step2: "Players",
    step3: "Rules",
    stepSubtitle: "Chapter II: Gather the villagers and name the seats.",
    swatchSection: "Color Tokens & Contrast",
    typeSection: "Typography Scale",
    ornamentSection: "Ornaments & Scenery",
    buttonsSection: "Seal Buttons",
    bannersSection: "Banners & Warnings",
    chipsSection: "Status & Faction Chips",
    settingsSection: "Setting Rows",
    rolesSection: "Role Tiles & Tipped-In Frames",
    overlaysSection: "Dialogs & Toasts",
    primaryBtn: "Start the Tale",
    secondaryBtn: "Previous Chronicles",
    dangerBtn: "Banish Player",
    ghostBtn: "Reset Defaults",
    disabledBtn: "Disabled Action",
    errTitle: "Pack Imbalance",
    errMsg: "Add at least 1 Werewolf before starting the night.",
    warnTitle: "Mayor Card Locked",
    warnMsg: "Under Elected Mayor, the village elects a Mayor on Day 1 instead of dealing the Mayor card.",
    warnAction: "Switch to Mayor Role",
    infoTitle: "Narrator Tip",
    infoMsg: "Tap any role illustration to inspect its abilities and night order.",
    successTitle: "Story Ready",
    successMsg: "All 8 villagers and rules are sealed.",
    wolfSettingTitle: "Werewolf Win Condition",
    wolfSettingDesc: "Choose when the pack claims victory over Millers Hollow.",
    wolfSettingVal: "Parity",
    ravenTitle: "Raven's Nap Timing",
    ravenDesc: "Required when Raven is in the pack. Pick when the extra votes apply.",
    ravenReq: "Required",
    lockedTitle: "Mayor Secret Card",
    lockedDesc: "Disabled while Elected Mayor mode is active.",
    lockedReason: "Switch Mayor Option to Secret Role in Step 1 to unlock.",
    werewolfName: "Werewolf",
    seerName: "Seer",
    mayorName: "Mayor",
    villagerName: "Villager",
    lycanName: "Lycan",
    remainingLabel: "Auto-filled",
    lockedTileLabel: "Elected Mode",
    openDialog: "Preview Folio Dialog",
    openDangerDialog: "Preview Destructive Dialog",
    showToast: "Trigger Toast Ribbon",
    dialogKicker: "STORYTELLER CONFIRMATION",
    dialogTitle: "Leave Game Setup?",
    dialogBody: "Your current role pack and rule choices will be discarded.",
    dialogConfirm: "Leave Setup",
    dialogCancel: "Stay Here",
    toastMsg: "Settings restored to default rules.",
  },
  rtl: {
    back: "الرئيسية",
    headerBadge: "معاينة التطوير",
    title: "كتاب الحكاية المضيء",
    kicker: "دليل نظام التصميم",
    subtitle: "بدّل بين النهار والليل والعربية والإنجليزية لفحص جميع الألوان والمكوّنات.",
    step1: "الأدوار",
    step2: "اللاعبون",
    step3: "القواعد",
    stepSubtitle: "الفصل الثاني: اجمع أهل القرية وسمِّ المقاعد.",
    swatchSection: "الألوان والتباين",
    typeSection: "مقياس الخطوط",
    ornamentSection: "الزخارف والمشاهد",
    buttonsSection: "أزرار الختم الشمعي",
    bannersSection: "التنبيهات والتحذيرات",
    chipsSection: "شارات الحالة والفصائل",
    settingsSection: "صفوف الإعدادات",
    rolesSection: "بطاقات وإطارات الأدوار",
    overlaysSection: "النوافذ والإشعارات",
    primaryBtn: "ابدأ الحكاية",
    secondaryBtn: "الحكايات السابقة",
    dangerBtn: "إقصاء اللاعب",
    ghostBtn: "استعادة الافتراضي",
    disabledBtn: "زر معطّل",
    errTitle: "خلل في التشكيلة",
    errMsg: "أضف مستذئباً واحداً على الأقل قبل بدء الليل.",
    warnTitle: "بطاقة العمدة مقفلة",
    warnMsg: "في وضع العمدة المُنتخب، تصوّت القرية لاختيار العمدة في اليوم الأول.",
    warnAction: "التبديل إلى دور العمدة",
    infoTitle: "ملاحظة الراوي",
    infoMsg: "المس أي بطاقة لقراءة قدراتها وترتيبها الليلي.",
    successTitle: "التشكيلة جاهزة",
    successMsg: "تم إعداد جميع اللاعبين الثمانية والقواعد.",
    wolfSettingTitle: "شرط فوز المستذئبين",
    wolfSettingDesc: "اختر متى يحقق القطيع النصر على القرية.",
    wolfSettingVal: "التكافؤ",
    ravenTitle: "توقيت علامة الغراب",
    ravenDesc: "مطلوب عند وجود الغراب. اختر متى تُضاف الأصوات الإضافية.",
    ravenReq: "مطلوب",
    lockedTitle: "بطاقة العمدة السرية",
    lockedDesc: "معطّلة أثناء تفعيل انتخاب العمدة في اليوم الأول.",
    lockedReason: "بدّل خيار العمدة في الخطوة الأولى لفتح هذه البطاقة.",
    werewolfName: "المستذئب",
    seerName: "العرّافة",
    mayorName: "العمدة",
    villagerName: "قروي",
    lycanName: "المستذئب البريء",
    remainingLabel: "تلقائي",
    lockedTileLabel: "مقفل",
    openDialog: "عرض نافذة التأكيد",
    openDangerDialog: "عرض نافذة التحذير",
    showToast: "عرض إشعار شريطي",
    dialogKicker: "تأكيد الراوي",
    dialogTitle: "مغادرة إعداد اللعبة؟",
    dialogBody: "سيتم تجاهل تشكيلة الأدوار والإعدادات الحالية.",
    dialogConfirm: "مغادرة الإعداد",
    dialogCancel: "البقاء هنا",
    toastMsg: "تمت استعادة الإعدادات الافتراضية.",
  },
};

const ICON_GALLERY = [
  "wolf", "paw", "moon", "sun", "crown", "book", "scroll", "compass",
  "shield", "swords", "eye", "potion", "heart", "feather", "lock", "timer",
  "scales", "flip", "warning", "check", "users", "settings", "arrowBack", "chevron",
];

export default function StyleGuideScreen({ navigation }) {
  const [previewMode, setPreviewMode] = useState(STORYBOOK_MODES.DAY);
  const [previewRTL, setPreviewRTL] = useState(false);
  const [step, setStep] = useState(2);
  const [settingExpanded, setSettingExpanded] = useState(false);
  const [wolfQty, setWolfQty] = useState(2);
  const [seerQty, setSeerQty] = useState(1);
  const [dialogVisible, setDialogVisible] = useState(false);
  const [dialogDestructive, setDialogDestructive] = useState(false);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastVariant, setToastVariant] = useState("success");

  const { width: screenWidth } = useWindowDimensions();
  const tileWidth = Math.floor(Math.max(260, screenWidth - 32 - 12) / 2);

  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    isRTL,
    rowDirection,
    textAlign,
  } = useStorybookTheme(previewMode, previewMode, previewRTL);

  const copy = previewRTL ? SAMPLE_COPY.rtl : SAMPLE_COPY.ltr;

  const triggerToast = useCallback((variant = "success") => {
    setToastVariant(variant);
    setToastVisible(true);
  }, []);

  const swatches = [
    { name: "Canvas", bg: colors.canvas, fg: colors.inkPrimary },
    { name: "Surface", bg: colors.surface, fg: colors.inkPrimary },
    { name: "Wax Seal", bg: colors.waxPrimary, fg: colors.onWax },
    { name: "Gold Tint", bg: colors.goldSurface, fg: colors.goldOnSurface },
    { name: "Village", bg: colors.factions.village.bg, fg: colors.factions.village.text },
    { name: "Wolf Moss", bg: colors.factions.werewolf.bg, fg: colors.factions.werewolf.text },
    { name: "Danger Red", bg: colors.factions.werewolfDanger.bg, fg: colors.factions.werewolfDanger.text },
    { name: "Neutral Plum", bg: colors.factions.neutral.bg, fg: colors.factions.neutral.text },
  ];

  return (
    <Page
      pageMode={previewMode}
      modeOverride={previewMode}
      isRTLOverride={previewRTL}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxxl + spacing.xl, gap: spacing.lg }}
      >
        <ScreenHeader
          backLabel={copy.back}
          onBack={() => navigation.goBack()}
          badgeText={copy.headerBadge}
          badgeIcon={previewMode === STORYBOOK_MODES.NIGHT ? "moon" : "sun"}
          scenery={previewMode === STORYBOOK_MODES.NIGHT ? "moon" : "village"}
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />

        {/* Interactive Day/Night & LTR/RTL Preview Switcher */}
        <View
          style={[
            styles.toggleBar,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.surface,
              borderColor: colors.borderStrong,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              padding: spacing.xs,
              gap: spacing.xs,
            },
          ]}
        >
          <Pressable
            onPress={() => setPreviewMode(STORYBOOK_MODES.DAY)}
            accessibilityRole="button"
            style={[
              styles.togglePill,
              {
                minHeight: spacing.touchMin,
                borderRadius: radii.sm,
                backgroundColor:
                  previewMode === STORYBOOK_MODES.DAY ? colors.waxPrimary : "transparent",
              },
            ]}
          >
            <Text
              style={[
                type.caption,
                {
                  color:
                    previewMode === STORYBOOK_MODES.DAY ? colors.onWax : colors.inkPrimary,
                },
              ]}
            >
              Day Parchment
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPreviewMode(STORYBOOK_MODES.NIGHT)}
            accessibilityRole="button"
            style={[
              styles.togglePill,
              {
                minHeight: spacing.touchMin,
                borderRadius: radii.sm,
                backgroundColor:
                  previewMode === STORYBOOK_MODES.NIGHT ? colors.waxPrimary : "transparent",
              },
            ]}
          >
            <Text
              style={[
                type.caption,
                {
                  color:
                    previewMode === STORYBOOK_MODES.NIGHT ? colors.onWax : colors.inkPrimary,
                },
              ]}
            >
              Night Indigo
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setPreviewRTL((prev) => !prev)}
            accessibilityRole="button"
            style={[
              styles.togglePill,
              {
                minHeight: spacing.touchMin,
                borderRadius: radii.sm,
                backgroundColor: previewRTL ? colors.goldSurface : colors.surfaceSunken,
                borderColor: colors.border,
                borderWidth: borders.hairline,
              },
            ]}
          >
            <Text
              style={[
                type.caption,
                { color: previewRTL ? colors.goldOnSurface : colors.inkPrimary },
              ]}
            >
              {previewRTL ? "RTL · العربية" : "LTR · EN"}
            </Text>
          </Pressable>
        </View>

        {/* ChapterTitle with DropCap (auto-skipped in Arabic RTL) */}
        <ChapterTitle
          kicker={copy.kicker}
          title={copy.title}
          subtitle={copy.subtitle}
          dropCap
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />

        {/* Bookmark Ribbon Stepper (tap step cycle below) */}
        <View style={{ gap: spacing.sm }}>
          <RibbonStepper
            steps={[
              { key: "1", numeral: "I", label: copy.step1 },
              { key: "2", numeral: "II", label: copy.step2 },
              { key: "3", numeral: "III", label: copy.step3 },
            ]}
            currentStep={step}
            subtitle={copy.stepSubtitle}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <View style={[styles.inlineRow, { flexDirection: rowDirection, gap: spacing.xs }]}>
            {[1, 2, 3].map((n) => (
              <SealButton
                key={n}
                label={`Step ${n}`}
                variant={step === n ? "primary" : "secondary"}
                size="compact"
                onPress={() => setStep(n)}
                pageMode={previewMode}
                modeOverride={previewMode}
                isRTLOverride={previewRTL}
                style={{ flex: 1 }}
              />
            ))}
          </View>
        </View>

        {/* Color Tokens & Verified WCAG Ratios */}
        <OrnamentDivider
          label={copy.swatchSection}
          icon="sparkles"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={[styles.swatchGrid, { flexDirection: rowDirection, gap: spacing.sm }]}>
          {swatches.map((sw) => {
            const ratio = computeContrastRatio(sw.fg, sw.bg).toFixed(1);
            return (
              <View
                key={sw.name}
                style={[
                  styles.swatchCard,
                  {
                    backgroundColor: sw.bg,
                    borderColor: colors.borderStrong,
                    borderWidth: borders.hairline,
                    borderRadius: radii.sm,
                    padding: spacing.sm,
                  },
                ]}
              >
                <Text style={[type.caption, { color: sw.fg, textAlign }]}>
                  {sw.name}
                </Text>
                <Text style={[type.helper, { color: sw.fg, textAlign }]}>
                  {sw.bg} · {ratio}:1
                </Text>
              </View>
            );
          })}
        </View>

        {/* Typography Scale */}
        <OrnamentDivider
          label={copy.typeSection}
          icon="book"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View
          style={{
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderWidth: borders.hairline,
            borderRadius: radii.md,
            padding: spacing.md,
            gap: spacing.xs,
          }}
        >
          <Text style={[type.hero, { color: colors.inkPrimary, textAlign }]}>Hero Title</Text>
          <Text style={[type.chapter, { color: colors.inkPrimary, textAlign }]}>Chapter Heading</Text>
          <Text style={[type.section, { color: colors.inkPrimary, textAlign }]}>Section Heading</Text>
          <Text style={[type.cardTitle, { color: colors.inkPrimary, textAlign }]}>Card Title · عنوان البطاقة</Text>
          <Text style={[type.body, { color: colors.inkSecondary, textAlign }]}>
            Body copy stays warm and readable in dim light. النص العربي واضح ومتزن في الإضاءة الخافتة.
          </Text>
          <Text style={[type.helper, { color: colors.inkMuted, textAlign }]}>Helper caption (13pt)</Text>
          <Text style={[type.timer, { color: colors.goldInk, textAlign }]}>02:45</Text>
        </View>

        {/* Ornaments, Scenery & Icons */}
        <OrnamentDivider
          label={copy.ornamentSection}
          icon="feather"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <OrnamentDivider variant="vines" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
        <OrnamentDivider variant="moon" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
        <OrnamentDivider variant="paw" tone="werewolf" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
        <View style={styles.vignetteCenter}>
          <EmptyVillageVignette
            frameColor={colors.goldLeaf}
            surfaceColor={colors.surfaceSunken}
            primaryColor={colors.sceneryPrimary}
            windowColor={colors.sceneryWindow}
            moonColor={colors.sceneryMoon}
          />
        </View>
        <View
          style={[
            styles.iconGrid,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              padding: spacing.md,
              gap: spacing.md,
            },
          ]}
        >
          {ICON_GALLERY.map((iconName) => (
            <View key={iconName} style={styles.iconCell}>
              <StorybookIcon
                name={iconName}
                size={20}
                color={colors.inkPrimary}
                isRTL={isRTL}
              />
            </View>
          ))}
        </View>

        {/* SealButton Variants & States */}
        <OrnamentDivider
          label={copy.buttonsSection}
          icon="swords"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={{ gap: spacing.sm }}>
          <SealButton
            label={copy.primaryBtn}
            icon="swords"
            showSeal
            size="large"
            variant="primary"
            onPress={() => triggerToast("success")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <SealButton
            label={copy.secondaryBtn}
            icon="scroll"
            variant="secondary"
            onPress={() => triggerToast("info")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <SealButton
            label={copy.dangerBtn}
            icon="warning"
            variant="danger"
            onPress={() => triggerToast("error")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <View style={[styles.inlineRow, { flexDirection: rowDirection, gap: spacing.sm }]}>
            <SealButton
              label={copy.ghostBtn}
              variant="ghost"
              size="compact"
              onPress={() => triggerToast("warning")}
              pageMode={previewMode}
              modeOverride={previewMode}
              isRTLOverride={previewRTL}
              style={{ flex: 1 }}
            />
            <SealButton
              label={copy.disabledBtn}
              variant="primary"
              size="compact"
              disabled
              onPress={() => {}}
              pageMode={previewMode}
              modeOverride={previewMode}
              isRTLOverride={previewRTL}
              style={{ flex: 1 }}
            />
          </View>
        </View>

        {/* Banners */}
        <OrnamentDivider
          label={copy.bannersSection}
          icon="warning"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="error"
            title={copy.errTitle}
            message={copy.errMsg}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <Banner
            variant="warning"
            title={copy.warnTitle}
            message={copy.warnMsg}
            actionLabel={copy.warnAction}
            onAction={() => triggerToast("warning")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <Banner
            variant="info"
            title={copy.infoTitle}
            message={copy.infoMsg}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <Banner
            variant="success"
            title={copy.successTitle}
            message={copy.successMsg}
            tornEdge={false}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
        </View>

        {/* Status Chips */}
        <OrnamentDivider
          label={copy.chipsSection}
          icon="crown"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={[styles.chipsWrap, { flexDirection: rowDirection, gap: spacing.xs }]}>
          <StatusChip label="Village" tone="village" icon="shield" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Werewolf" tone="werewolf" icon="paw" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Infected" tone="danger" icon="wolf" scopeTag="· Perm" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Lover" tone="neutral" icon="heart" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Protected" tone="info" icon="shield" scopeTag="· Night" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Marked +2" tone="warning" icon="feather" scopeTag="· Day" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Alive" tone="success" icon="check" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
          <StatusChip label="Silenced" tone="muted" icon="lock" pageMode={previewMode} modeOverride={previewMode} isRTLOverride={previewRTL} />
        </View>

        {/* Setting Rows */}
        <OrnamentDivider
          label={copy.settingsSection}
          icon="settings"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={{ gap: spacing.sm }}>
          <SettingRow
            title={copy.wolfSettingTitle}
            description={copy.wolfSettingDesc}
            valuePreview={copy.wolfSettingVal}
            icon="wolf"
            collapsible
            expanded={settingExpanded}
            onToggleExpand={() => setSettingExpanded((v) => !v)}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          >
            <Text style={[type.helper, { color: colors.inkSecondary, textAlign }]}>
              Option 1: Parity · Option 2: Total Elimination · Option 3: Initial Count
            </Text>
          </SettingRow>

          <SettingRow
            title={copy.ravenTitle}
            description={copy.ravenDesc}
            icon="feather"
            requiredLabel={copy.ravenReq}
            missingRequired
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />

          <SettingRow
            title={copy.lockedTitle}
            description={copy.lockedDesc}
            icon="crown"
            locked
            lockedReason={copy.lockedReason}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
        </View>

        {/* Role Tiles & Tipped-In Frames */}
        <OrnamentDivider
          label={copy.rolesSection}
          icon="wolf"
          tone="werewolf"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={[styles.tileGrid, { flexDirection: rowDirection, gap: spacing.md }]}>
          <RoleTile
            roleId="werewolf"
            roleName={copy.werewolfName}
            faction="werewolf"
            quantity={wolfQty}
            width={tileWidth}
            onIncrement={() => setWolfQty((q) => Math.min(4, q + 1))}
            onDecrement={() => setWolfQty((q) => Math.max(0, q - 1))}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <RoleTile
            roleId="seer"
            roleName={copy.seerName}
            faction="village"
            quantity={seerQty}
            width={tileWidth}
            onIncrement={() => setSeerQty((q) => Math.min(2, q + 1))}
            onDecrement={() => setSeerQty((q) => Math.max(0, q - 1))}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <RoleTile
            roleId="mayor"
            roleName={copy.mayorName}
            faction="village"
            quantity={0}
            width={tileWidth}
            locked
            lockedLabel={copy.lockedTileLabel}
            onLockedPress={() => triggerToast("warning")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <RoleTile
            roleId="villager"
            roleName={copy.villagerName}
            faction="village"
            quantity={5}
            width={tileWidth}
            isAutoFallback
            autoFallbackLabel={copy.remainingLabel}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
        </View>

        {/* Card Frame Comparison: Lycan (white-bg clash test) & Sealed Face-Down */}
        <View style={[styles.tileGrid, { flexDirection: rowDirection, gap: spacing.md }]}>
          <RoleCardFrame
            roleId="lycan"
            roleName={copy.lycanName}
            faction="village"
            factionLabel="Village"
            showFaction
            selected
            width={tileWidth}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <RoleCardFrame
            faceDown
            width={tileWidth}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
        </View>

        {/* Dialogs & Toasts */}
        <OrnamentDivider
          label={copy.overlaysSection}
          icon="scroll"
          pageMode={previewMode}
          modeOverride={previewMode}
          isRTLOverride={previewRTL}
        />
        <View style={{ gap: spacing.sm }}>
          <SealButton
            label={copy.openDialog}
            variant="secondary"
            onPress={() => {
              setDialogDestructive(false);
              setDialogVisible(true);
            }}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <SealButton
            label={copy.openDangerDialog}
            variant="danger"
            onPress={() => {
              setDialogDestructive(true);
              setDialogVisible(true);
            }}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
          <SealButton
            label={copy.showToast}
            variant="primary"
            onPress={() => triggerToast("success")}
            pageMode={previewMode}
            modeOverride={previewMode}
            isRTLOverride={previewRTL}
          />
        </View>
      </ScrollView>

      <Dialog
        visible={dialogVisible}
        destructive={dialogDestructive}
        kicker={copy.dialogKicker}
        title={copy.dialogTitle}
        body={copy.dialogBody}
        confirmLabel={copy.dialogConfirm}
        cancelLabel={copy.dialogCancel}
        onConfirm={() => {
          setDialogVisible(false);
          triggerToast(dialogDestructive ? "warning" : "success");
        }}
        onCancel={() => setDialogVisible(false)}
        pageMode={previewMode}
        modeOverride={previewMode}
        isRTLOverride={previewRTL}
      />

      <Toast
        visible={toastVisible}
        variant={toastVariant}
        message={copy.toastMsg}
        onDismiss={() => setToastVisible(false)}
        pageMode={previewMode}
        modeOverride={previewMode}
        isRTLOverride={previewRTL}
      />
    </Page>
  );
}

const styles = StyleSheet.create({
  toggleBar: {
    width: "100%",
    alignItems: "center",
  },
  togglePill: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  inlineRow: {
    width: "100%",
    alignItems: "center",
  },
  swatchGrid: {
    flexWrap: "wrap",
  },
  swatchCard: {
    width: "48%",
  },
  vignetteCenter: {
    alignItems: "center",
  },
  iconGrid: {
    flexWrap: "wrap",
    justifyContent: "center",
  },
  iconCell: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsWrap: {
    flexWrap: "wrap",
  },
  tileGrid: {
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
});
