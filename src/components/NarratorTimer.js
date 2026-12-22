import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import { ORNAMENTS, StorybookIcon } from "../assets";
import { SealButton, OrnamentDivider } from "./storybook";
import WheelPicker from "./WheelPicker";

const { CornerFlourish } = ORNAMENTS;

const DEFAULT_MINUTES = 3;
const DEFAULT_SECONDS = 0;
const INITIAL_TOTAL_SECONDS = DEFAULT_MINUTES * 60 + DEFAULT_SECONDS; // 180
const NOOP = () => {};

function formatTime(totalSeconds) {
  const safeTotal = Math.max(0, totalSeconds || 0);
  const minutes = Math.floor(safeTotal / 60);
  const seconds = safeTotal % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const TimerHeader = React.memo(function TimerHeader({
  title,
  hint,
  colors,
  borders,
  type,
}) {
  return (
    <View style={styles.headerWrap}>
      <View
        style={[
          styles.iconMedallion,
          {
            backgroundColor: colors.goldSurface,
            borderColor: colors.goldLeaf,
            borderWidth: borders.hairline,
          },
        ]}
      >
        <StorybookIcon name="timer" size={20} color={colors.goldOnSurface} />
      </View>
      <Text style={[styles.title, type.section, { color: colors.inkPrimary }]}>
        {title}
      </Text>
      <Text
        style={[styles.description, type.helper, { color: colors.inkSecondary }]}
      >
        {hint}
      </Text>
    </View>
  );
});

const TimerClockDisplay = React.memo(function TimerClockDisplay({
  remaining,
  isZero,
  primaryColor,
  dangerColor,
}) {
  return (
    <Text
      style={[
        styles.clock,
        {
          color: isZero ? dangerColor : primaryColor,
        },
      ]}
    >
      {formatTime(remaining)}
    </Text>
  );
});

const TimerActions = React.memo(function TimerActions({
  startOrStopLabel,
  onStartOrStop,
  isStartDisabled,
  running,
  resetLabel,
  onReset,
  isResetDisabled,
  closeLabel,
  onClose,
  rowDirection,
  spacing,
  pageMode,
}) {
  return (
    <>
      <View
        style={[
          styles.actions,
          { flexDirection: rowDirection, gap: spacing.sm },
        ]}
      >
        <SealButton
          label={startOrStopLabel}
          icon={running ? "lock" : "timer"}
          onPress={onStartOrStop}
          disabled={isStartDisabled}
          variant={running ? "danger" : "primary"}
          size="regular"
          pageMode={pageMode}
          style={styles.action}
        />
        <SealButton
          label={resetLabel}
          icon="flip"
          onPress={onReset}
          disabled={isResetDisabled}
          variant="secondary"
          size="regular"
          pageMode={pageMode}
          style={styles.action}
        />
      </View>

      <SealButton
        label={closeLabel}
        onPress={onClose}
        variant="secondary"
        size="regular"
        pageMode={pageMode}
      />
    </>
  );
});

function NarratorTimer({
  variant = "pill",
  pageMode = STORYBOOK_MODES.DAY,
  initialTotalSeconds = null,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
  } = useStorybookTheme(pageMode);
  const { t } = useI18n();

  const resolvedInitial =
    typeof initialTotalSeconds === "number" && initialTotalSeconds > 0
      ? Math.floor(initialTotalSeconds)
      : INITIAL_TOTAL_SECONDS;
  const initMin = Math.floor(resolvedInitial / 60);
  const initSec = resolvedInitial % 60;

  const [visible, setVisible] = useState(false);
  const [selectedMinutes, setSelectedMinutes] = useState(initMin);
  const [selectedSeconds, setSelectedSeconds] = useState(initSec);
  const [remaining, setRemaining] = useState(resolvedInitial);
  const [running, setRunning] = useState(false);

  const endTimeRef = useRef(null);
  const remainingRef = useRef(remaining);
  remainingRef.current = remaining;
  const selectedMinutesRef = useRef(selectedMinutes);
  const selectedSecondsRef = useRef(selectedSeconds);
  selectedMinutesRef.current = selectedMinutes;
  selectedSecondsRef.current = selectedSeconds;

  const totalSelectedSeconds = selectedMinutes * 60 + selectedSeconds;

  const handleMinutesChange = useCallback(
    (newMinutes) => {
      selectedMinutesRef.current = newMinutes;
      setSelectedMinutes(newMinutes);
      if (!running) {
        setRemaining(newMinutes * 60 + selectedSecondsRef.current);
      }
    },
    [running],
  );

  const handleSecondsChange = useCallback(
    (newSeconds) => {
      selectedSecondsRef.current = newSeconds;
      setSelectedSeconds(newSeconds);
      if (!running) {
        setRemaining(selectedMinutesRef.current * 60 + newSeconds);
      }
    },
    [running],
  );

  useEffect(() => {
    if (!running) return undefined;

    endTimeRef.current = Date.now() + remainingRef.current * 1000;
    const interval = setInterval(() => {
      const msLeft = endTimeRef.current - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));
      if (secondsLeft !== remainingRef.current) {
        remainingRef.current = secondsLeft;
        setRemaining(secondsLeft);
      }
      if (secondsLeft <= 0) {
        setRunning(false);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [running]);

  const handleStartOrStop = useCallback(() => {
    if (running) {
      setRunning(false);
      return;
    }

    if (remainingRef.current === 0) {
      const dur = selectedMinutesRef.current * 60 + selectedSecondsRef.current;
      if (dur > 0) {
        remainingRef.current = dur;
        setRemaining(dur);
        setRunning(true);
      }
      return;
    }
    setRunning(true);
  }, [running]);

  const handleReset = useCallback(() => {
    setRunning(false);
    setRemaining(selectedMinutesRef.current * 60 + selectedSecondsRef.current);
  }, []);

  const handleClose = useCallback(() => {
    setVisible(false);
  }, []);

  const startOrStopLabel = running ? t("timerStop") : t("startTimer");
  const isStartDisabled =
    !running && totalSelectedSeconds === 0 && remaining === 0;
  const isResetDisabled = running || remaining === totalSelectedSeconds;

  const isRadial = variant === "radial";

  const triggerDisplay = useMemo(() => {
    if (isRadial) {
      return (
        <View style={[styles.radialContainer, { gap: spacing.md, marginVertical: spacing.md }]}>
          <Pressable
            onPress={() => setVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t("narratorTimer")}
            style={({ pressed }) => [
              styles.radialClockOuter,
              elevation.card,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: running ? colors.waxPrimary : colors.goldLeaf,
              },
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.radialClockInner,
                { borderColor: colors.borderStrong },
              ]}
            >
              <StorybookIcon
                name="sun"
                size={22}
                color={running ? colors.waxPrimary : colors.goldInk}
              />
              <Text
                style={[
                  styles.radialDigits,
                  {
                    color:
                      remaining === 0
                        ? colors.semantic.error.text
                        : colors.inkPrimary,
                  },
                ]}
              >
                {formatTime(remaining)}
              </Text>
              <Text
                style={[
                  type.kicker,
                  styles.radialCaption,
                  { color: colors.goldInk },
                ]}
              >
                {running ? t("timerDeliberating") : t("timerTapToAdjust")}
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.radialControlsRow,
              { flexDirection: rowDirection, gap: spacing.sm },
            ]}
          >
            <SealButton
              label={running ? t("timerPause") : t("timerStart")}
              icon="timer"
              onPress={handleStartOrStop}
              disabled={isStartDisabled}
              variant={running ? "secondary" : "primary"}
              size="compact"
              pageMode={pageMode}
              style={styles.radialBtn}
            />
            <SealButton
              label={t("timerReset")}
              icon="flip"
              onPress={handleReset}
              disabled={isResetDisabled}
              variant="secondary"
              size="compact"
              pageMode={pageMode}
              style={styles.radialBtn}
            />
          </View>
        </View>
      );
    }

    return (
      <Pressable
        onPress={() => setVisible(true)}
        accessibilityRole="button"
        accessibilityLabel={t("narratorTimer")}
        style={({ pressed }) => [
          styles.trigger,
          elevation.card,
          {
            flexDirection: rowDirection,
            backgroundColor: pressed
              ? colors.surfacePressed
              : colors.surfaceElevated,
            borderColor: running ? colors.waxPrimary : colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.pill,
            minHeight: spacing.touchMin,
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs + 2,
            gap: spacing.xs + 2,
          },
        ]}
      >
        <StorybookIcon
          name="timer"
          size={16}
          color={running ? colors.waxPrimary : colors.goldInk}
        />
        <Text
          style={[
            styles.triggerText,
            type.button,
            { color: colors.inkPrimary },
          ]}
        >
          {formatTime(remaining)}
        </Text>
      </Pressable>
    );
  }, [
    isRadial,
    running,
    remaining,
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    isStartDisabled,
    isResetDisabled,
    handleStartOrStop,
    handleReset,
    pageMode,
    t,
  ]);

  return (
    <>
      {triggerDisplay}

      {visible && (
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <Pressable
          style={[
            styles.overlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
          onPress={handleClose}
        >
          <Pressable
            style={[
              styles.sheet,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
            onPress={NOOP}
          >
            <View pointerEvents="none" style={styles.cornerTL}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.cornerTR}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
            </View>

            <TimerHeader
              title={t("narratorTimer")}
              hint={t("timerHint")}
              colors={colors}
              borders={borders}
              type={type}
            />

            <OrnamentDivider variant="moon" pageMode={pageMode} />

            <View
              style={[
                styles.pickerContainer,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  borderWidth: borders.hairline,
                  borderRadius: radii.md,
                  paddingVertical: spacing.sm,
                  paddingHorizontal: spacing.md,
                },
              ]}
            >
              <View
                style={[
                  styles.pickerRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <View style={[styles.pickerColumn, { gap: spacing.xs }]}>
                  <WheelPicker
                    value={selectedMinutes}
                    onValueChange={handleMinutesChange}
                    min={0}
                    max={59}
                    disabled={running}
                    pageMode={pageMode}
                  />
                  <Text
                    style={[
                      type.kicker,
                      styles.pickerLabel,
                      { color: colors.inkSecondary },
                    ]}
                  >
                    {t("minutes")}
                  </Text>
                </View>

                <View style={styles.separatorWrap}>
                  <Text
                    style={[
                      styles.colonSeparator,
                      { color: colors.goldInk },
                    ]}
                  >
                    :
                  </Text>
                </View>

                <View style={[styles.pickerColumn, { gap: spacing.xs }]}>
                  <WheelPicker
                    value={selectedSeconds}
                    onValueChange={handleSecondsChange}
                    min={0}
                    max={59}
                    disabled={running}
                    pageMode={pageMode}
                  />
                  <Text
                    style={[
                      type.kicker,
                      styles.pickerLabel,
                      { color: colors.inkSecondary },
                    ]}
                  >
                    {t("seconds")}
                  </Text>
                </View>
              </View>
            </View>

            <TimerClockDisplay
              remaining={remaining}
              isZero={remaining === 0}
              primaryColor={colors.goldInk}
              dangerColor={colors.semantic.error.text}
            />

            <TimerActions
              startOrStopLabel={startOrStopLabel}
              onStartOrStop={handleStartOrStop}
              isStartDisabled={isStartDisabled}
              running={running}
              resetLabel={t("resetTimer")}
              onReset={handleReset}
              isResetDisabled={isResetDisabled}
              closeLabel={t("close")}
              onClose={handleClose}
              rowDirection={rowDirection}
              spacing={spacing}
              pageMode={pageMode}
            />
          </Pressable>
        </Pressable>
      </Modal>
      )}
    </>
  );
}

export default React.memo(NarratorTimer);

const styles = StyleSheet.create({
  trigger: {
    alignSelf: "center",
    alignItems: "center",
  },
  triggerText: {
    fontVariant: ["tabular-nums"],
  },
  pressed: {
    opacity: 0.85,
  },
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  sheet: {
    width: "100%",
    maxWidth: 390,
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 8,
    left: 8,
  },
  cornerTR: {
    position: "absolute",
    top: 8,
    right: 8,
  },
  headerWrap: {
    alignItems: "center",
    gap: 6,
  },
  iconMedallion: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    textAlign: "center",
  },
  description: {
    textAlign: "center",
  },
  pickerContainer: {
    alignItems: "center",
  },
  pickerRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  pickerColumn: {
    alignItems: "center",
  },
  separatorWrap: {
    paddingBottom: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  colonSeparator: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: "900",
  },
  pickerLabel: {
    textAlign: "center",
  },
  clock: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: "800",
    letterSpacing: 1,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  actions: {
    width: "100%",
  },
  action: {
    flex: 1,
    minWidth: 0,
  },
  radialContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  radialClockOuter: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  radialClockInner: {
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  radialDigits: {
    fontSize: 32,
    lineHeight: 38,
    fontWeight: "800",
    letterSpacing: 1.5,
    fontVariant: ["tabular-nums"],
  },
  radialCaption: {
    marginTop: 2,
    textAlign: "center",
  },
  radialControlsRow: {
    alignItems: "center",
    justifyContent: "center",
  },
  radialBtn: {
    minWidth: 112,
  },
});
