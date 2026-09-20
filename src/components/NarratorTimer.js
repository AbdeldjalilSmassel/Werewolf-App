import React, { useEffect, useRef, useState, useCallback } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";
import PrimaryButton from "./PrimaryButton";
import WheelPicker from "./WheelPicker";

const DEFAULT_MINUTES = 3;
const DEFAULT_SECONDS = 0;
const INITIAL_TOTAL_SECONDS = DEFAULT_MINUTES * 60 + DEFAULT_SECONDS; // 180

function formatTime(totalSeconds) {
  const safeTotal = Math.max(0, totalSeconds || 0);
  const minutes = Math.floor(safeTotal / 60);
  const seconds = safeTotal % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

export default function NarratorTimer() {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const [visible, setVisible] = useState(false);
  const [selectedMinutes, setSelectedMinutes] = useState(DEFAULT_MINUTES);
  const [selectedSeconds, setSelectedSeconds] = useState(DEFAULT_SECONDS);
  const [remaining, setRemaining] = useState(INITIAL_TOTAL_SECONDS);
  const [running, setRunning] = useState(false);

  const endTimeRef = useRef(null);
  const selectedMinutesRef = useRef(selectedMinutes);
  const selectedSecondsRef = useRef(selectedSeconds);
  selectedMinutesRef.current = selectedMinutes;
  selectedSecondsRef.current = selectedSeconds;

  const totalSelectedSeconds = selectedMinutes * 60 + selectedSeconds;

  // Immediate duration update when scrolling wheels
  const handleMinutesChange = useCallback(
    (newMinutes) => {
      selectedMinutesRef.current = newMinutes;
      setSelectedMinutes(newMinutes);
      if (!running) {
        setRemaining(newMinutes * 60 + selectedSecondsRef.current);
      }
    },
    [running]
  );

  const handleSecondsChange = useCallback(
    (newSeconds) => {
      selectedSecondsRef.current = newSeconds;
      setSelectedSeconds(newSeconds);
      if (!running) {
        setRemaining(selectedMinutesRef.current * 60 + newSeconds);
      }
    },
    [running]
  );

  // Drift-Free Countdown Engine
  useEffect(() => {
    if (!running) return undefined;

    endTimeRef.current = Date.now() + remaining * 1000;
    const interval = setInterval(() => {
      const msLeft = endTimeRef.current - Date.now();
      const secondsLeft = Math.max(0, Math.ceil(msLeft / 1000));
      setRemaining(secondsLeft);
      if (secondsLeft <= 0) {
        setRunning(false);
      }
    }, 250);

    return () => clearInterval(interval);
  }, [running]);

  const handleStartOrStop = () => {
    if (running) {
      // Direct Stop
      setRunning(false);
      return;
    }

    // Start / Resume
    if (remaining === 0) {
      if (totalSelectedSeconds > 0) {
        setRemaining(totalSelectedSeconds);
        setRunning(true);
      }
      return;
    }
    setRunning(true);
  };

  const handleReset = () => {
    setRunning(false);
    setRemaining(totalSelectedSeconds);
  };

  const stopLabel = isRTL ? "إيقاف" : t("startTimer") === "Démarrer" ? "Arrêter" : "Stop";
  const startOrStopLabel = running ? stopLabel : t("startTimer");
  const isStartDisabled = !running && totalSelectedSeconds === 0 && remaining === 0;

  return (
    <>
      <Pressable
        onPress={() => setVisible(true)}
        style={({ pressed }) => [
          styles.trigger,
          { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          pressed && styles.pressed,
        ]}
      >
        <Text style={styles.watch}>⏱</Text>
        <Text style={[styles.triggerText, type.caption, { color: colors.textPrimary }]}>
          {formatTime(remaining)}
        </Text>
      </Pressable>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          style={[styles.overlay, { backgroundColor: colors.overlay }]}
          onPress={() => setVisible(false)}
        >
          <Pressable
            style={[
              styles.sheet,
              { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
            ]}
            onPress={() => {}}
          >
            <Text style={[styles.title, type.title, { color: colors.textPrimary }]}>
              ⏱ {t("narratorTimer")}
            </Text>
            <Text style={[styles.description, type.helper, { color: colors.textSecondary }]}>
              {t("timerHint")}
            </Text>

            {/* iOS-Style Wheel Picker for Minutes & Seconds */}
            <View
              style={[
                styles.pickerContainer,
                { backgroundColor: colors.surface, borderColor: colors.border },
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

            {/* Large Active Countdown Display */}
            <Text
              style={[
                styles.clock,
                {
                  color: remaining === 0 ? colors.danger : colors.primary,
                },
              ]}
            >
              {formatTime(remaining)}
            </Text>

            {/* Controls */}
            <View
              style={[
                styles.actions,
                { flexDirection: isRTL ? "row-reverse" : "row" },
              ]}
            >
              <PrimaryButton
                label={startOrStopLabel}
                onPress={handleStartOrStop}
                disabled={isStartDisabled}
                variant={running ? "danger" : "primary"}
                style={styles.action}
              />
              <PrimaryButton
                label={t("resetTimer")}
                onPress={handleReset}
                disabled={running || remaining === totalSelectedSeconds}
                variant="outline"
                style={styles.action}
              />
            </View>

            <PrimaryButton
              label={t("close")}
              onPress={() => setVisible(false)}
              variant="outline"
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    ...elevation.low,
  },
  watch: { fontSize: 16 },
  triggerText: { fontWeight: "900", letterSpacing: 0.5 },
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
    borderWidth: 1,
    borderRadius: radii.lg,
    padding: spacing.xl,
    gap: spacing.md,
    ...elevation.medium,
  },
  title: { textAlign: "center" },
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
});
