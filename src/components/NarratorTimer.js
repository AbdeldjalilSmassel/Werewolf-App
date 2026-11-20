import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import {
  useTheme,
  radii,
  spacing,
  getTypography,
  elevation,
  gothicBorders,
  gothicElevation,
} from "../theme";
import { useI18n } from "../i18n";
import GameButton from "./GameButton";
import GothicIcon from "./GothicIcon";
import WheelPicker from "./WheelPicker";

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
  textColor,
  secondaryColor,
  titleStyle,
  helperStyle,
}) {
  return (
    <View style={styles.headerWrap}>
      <GothicIcon name="hourglass" size={34} medallion variant="gold" />
      <Text style={[styles.title, titleStyle, { color: textColor }]}>
        {title}
      </Text>
      <Text style={[styles.description, helperStyle, { color: secondaryColor }]}>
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
  isRTL,
}) {
  return (
    <>
      <View
        style={[
          styles.actions,
          { flexDirection: isRTL ? "row-reverse" : "row" },
        ]}
      >
        <GameButton
          label={startOrStopLabel}
          icon={running ? "pause" : "play"}
          onPress={onStartOrStop}
          disabled={isStartDisabled}
          variant={running ? "crimson" : "gold"}
          style={styles.action}
        />
        <GameButton
          label={resetLabel}
          icon="reset"
          onPress={onReset}
          disabled={isResetDisabled}
          variant="iron"
          style={styles.action}
        />
      </View>

      <GameButton
        label={closeLabel}
        onPress={onClose}
        variant="iron"
        hasOrnaments
      />
    </>
  );
});

function NarratorTimer({ variant = "pill" }) {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [visible, setVisible] = useState(false);
  const [selectedMinutes, setSelectedMinutes] = useState(DEFAULT_MINUTES);
  const [selectedSeconds, setSelectedSeconds] = useState(DEFAULT_SECONDS);
  const [remaining, setRemaining] = useState(INITIAL_TOTAL_SECONDS);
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

  const stopLabel = isRTL
    ? "إيقاف"
    : t("startTimer") === "Démarrer"
    ? "Arrêter"
    : "Stop";
  const startOrStopLabel = running ? stopLabel : t("startTimer");
  const isStartDisabled =
    !running && totalSelectedSeconds === 0 && remaining === 0;
  const isResetDisabled = running || remaining === totalSelectedSeconds;

  const isRadial = variant === "radial";

  const triggerDisplay = useMemo(() => {
    if (isRadial) {
      return (
        <View style={styles.radialContainer}>
          <Pressable
            onPress={() => setVisible(true)}
            style={({ pressed }) => [
              styles.radialClockOuter,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: running ? colors.danger : colors.primary,
              },
              running ? gothicElevation.crimsonGlow : gothicElevation.goldGlow,
              pressed && styles.pressed,
            ]}
          >
            <View
              style={[
                styles.radialClockInner,
                { borderColor: colors.borderStrong },
              ]}
            >
              <GothicIcon name="sun" size={22} color="#D4AF37" />
              <Text
                style={[
                  styles.radialDigits,
                  {
                    color:
                      remaining === 0 ? colors.danger : colors.textPrimary,
                  },
                ]}
              >
                {formatTime(remaining)}
              </Text>
              <Text
                style={[
                  styles.radialCaption,
                  type.helper,
                  { color: colors.primary },
                ]}
              >
                {running ? "DELIBERATING" : "TAP TO ADJUST"}
              </Text>
            </View>
          </Pressable>

          <View
            style={[
              styles.radialControlsRow,
              { flexDirection: isRTL ? "row-reverse" : "row" },
            ]}
          >
            <Pressable
              onPress={handleStartOrStop}
              style={[
                styles.radialBtn,
                {
                  backgroundColor: running ? colors.surface : colors.primary,
                  borderColor: running ? colors.borderStrong : "#FDE68A",
                },
                !running && gothicElevation.goldGlow,
              ]}
            >
              <GothicIcon
                name={running ? "pause" : "play"}
                size={13}
                color={running ? colors.textPrimary : colors.onPrimary}
              />
              <Text
                style={[
                  styles.radialBtnText,
                  { color: running ? colors.textPrimary : colors.onPrimary },
                ]}
              >
                {running ? "PAUSE" : "START"}
              </Text>
            </Pressable>

            <Pressable
              onPress={handleReset}
              disabled={isResetDisabled}
              style={[
                styles.radialBtn,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.borderStrong,
                  opacity: isResetDisabled ? 0.45 : 1,
                },
              ]}
            >
              <GothicIcon name="reset" size={13} color={colors.textPrimary} />
              <Text
                style={[styles.radialBtnText, { color: colors.textPrimary }]}
              >
                RESET
              </Text>
            </Pressable>
          </View>
        </View>
      );
    }

    return (
      <Pressable
        onPress={() => setVisible(true)}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderStrong,
          },
          pressed && styles.pressed,
        ]}
      >
        <GothicIcon name="hourglass" size={15} color={colors.primary} />
        <Text
          style={[
            styles.triggerText,
            type.caption,
            { color: colors.textPrimary },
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
    isResetDisabled,
    handleStartOrStop,
    handleReset,
    isRTL,
    type.caption,
    type.helper,
  ]);

  return (
    <>
      {triggerDisplay}

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={handleClose}
      >
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={handleClose}
        >
          <Pressable
            style={[
              styles.sheet,
              {
                backgroundColor: colors.surface,
                borderColor: colors.borderStrong,
              },
            ]}
            onPress={NOOP}
          >
            <TimerHeader
              title={t("narratorTimer")}
              hint={t("timerHint")}
              textColor={colors.textPrimary}
              secondaryColor={colors.textSecondary}
              titleStyle={type.title}
              helperStyle={type.helper}
            />

            <View
              style={[
                styles.pickerContainer,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.pickerRow,
                  { flexDirection: isRTL ? "row-reverse" : "row" },
                ]}
              >
                <View style={styles.pickerColumn}>
                  <WheelPicker
                    value={selectedMinutes}
                    onValueChange={handleMinutesChange}
                    min={0}
                    max={59}
                    disabled={running}
                  />
                  <Text
                    style={[
                      styles.pickerLabel,
                      type.caption,
                      { color: colors.textSecondary },
                    ]}
                  >
                    {t("minutes")}
                  </Text>
                </View>

                <View style={styles.separatorWrap}>
                  <Text
                    style={[
                      styles.colonSeparator,
                      { color: colors.textSecondary },
                    ]}
                  >
                    :
                  </Text>
                </View>

                <View style={styles.pickerColumn}>
                  <WheelPicker
                    value={selectedSeconds}
                    onValueChange={handleSecondsChange}
                    min={0}
                    max={59}
                    disabled={running}
                  />
                  <Text
                    style={[
                      styles.pickerLabel,
                      type.caption,
                      { color: colors.textSecondary },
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
              primaryColor="#FDE68A"
              dangerColor={colors.danger}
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
              isRTL={isRTL}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

export default React.memo(NarratorTimer);

const styles = StyleSheet.create({
  trigger: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.2,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...elevation.low,
  },
  triggerText: { fontWeight: "900", letterSpacing: 0.6 },
  pressed: { opacity: 0.8 },
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.lg,
  },
  sheet: {
    width: "100%",
    maxWidth: 390,
    borderWidth: 1.5,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...elevation.medium,
  },
  headerWrap: {
    alignItems: "center",
    gap: 6,
  },
  title: { textAlign: "center", fontWeight: "900" },
  description: { textAlign: "center" },
  pickerContainer: {
    borderWidth: 1,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    alignItems: "center",
  },
  pickerRow: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  pickerColumn: {
    alignItems: "center",
    gap: spacing.xs,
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
    textTransform: "uppercase",
    letterSpacing: 0.8,
    fontWeight: "600",
  },
  clock: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: "900",
    letterSpacing: 1,
    textAlign: "center",
    marginVertical: spacing.xs,
    fontVariant: ["tabular-nums"],
  },
  actions: { gap: spacing.sm },
  action: { flex: 1, minWidth: 0 },
  radialContainer: {
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
    marginVertical: spacing.md,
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
    fontWeight: "900",
    letterSpacing: 1.5,
    fontVariant: ["tabular-nums"],
  },
  radialCaption: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    marginTop: 2,
  },
  radialControlsRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  radialBtn: {
    flexDirection: "row",
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1.5,
    minWidth: 108,
    alignItems: "center",
    justifyContent: "center",
  },
  radialBtnText: {
    fontSize: 12,
    fontWeight: "900",
    letterSpacing: 1,
  },
});
