import React, { useEffect, useState } from "react";
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useTheme, radii, spacing, getTypography, elevation } from "../theme";
import { useI18n } from "../i18n";
import PrimaryButton from "./PrimaryButton";

const DEFAULT_SECONDS = 180;

function formatTime(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function positiveInteger(value) {
  const number = Number.parseInt(String(value).replace(/[^0-9]/g, ""), 10);
  return Number.isFinite(number) ? number : 0;
}

export default function NarratorTimer() {
  const { colors } = useTheme();
  const { t, isRTL } = useI18n();
  const type = getTypography(isRTL);
  const [visible, setVisible] = useState(false);
  const [remaining, setRemaining] = useState(DEFAULT_SECONDS);
  const [running, setRunning] = useState(false);
  const [minutes, setMinutes] = useState("3");
  const [seconds, setSeconds] = useState("0");

  useEffect(() => {
    if (!running || remaining <= 0) return undefined;
    const timer = setInterval(() => setRemaining((value) => value - 1), 1000);
    return () => clearInterval(timer);
  }, [running, remaining]);

  useEffect(() => {
    if (remaining === 0) setRunning(false);
  }, [remaining]);

  const applyDuration = () => {
    const next = positiveInteger(minutes) * 60 + Math.min(59, positiveInteger(seconds));
    if (next > 0) {
      setRemaining(next);
      setRunning(false);
    }
    return next;
  };

  const startOrPause = () => {
    if (running) {
      setRunning(false);
      return;
    }
    if (remaining === 0) {
      if (applyDuration() > 0) setRunning(true);
      return;
    }
    setRunning(true);
  };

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
        <Pressable style={[styles.overlay, { backgroundColor: colors.overlay }]} onPress={() => setVisible(false)}>
          <Pressable
            style={[styles.sheet, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
            onPress={() => {}}
          >
            <Text style={[styles.title, type.title, { color: colors.textPrimary }]}>
              ⏱ {t("narratorTimer")}
            </Text>
            <Text style={[styles.description, type.helper, { color: colors.textSecondary }]}>
              {t("timerHint")}
            </Text>
            <View style={[styles.inputs, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, type.caption, { color: colors.textSecondary }]}>{t("minutes")}</Text>
                <TextInput
                  value={minutes}
                  onChangeText={setMinutes}
                  keyboardType="number-pad"
                  maxLength={3}
                  style={[styles.input, type.card, { color: colors.textPrimary, backgroundColor: colors.surface, borderColor: colors.border }]}
                />
              </View>
              <View style={styles.inputWrap}>
                <Text style={[styles.inputLabel, type.caption, { color: colors.textSecondary }]}>{t("seconds")}</Text>
                <TextInput
                  value={seconds}
                  onChangeText={setSeconds}
                  keyboardType="number-pad"
                  maxLength={2}
                  style={[styles.input, type.card, { color: colors.textPrimary, backgroundColor: colors.surface, borderColor: colors.border }]}
                />
              </View>
            </View>
            <PrimaryButton label={t("setTimer")} onPress={applyDuration} variant="outline" />
            <Text style={[styles.clock, { color: remaining === 0 ? colors.danger : colors.primary }]}>
              {formatTime(remaining)}
            </Text>
            <View style={[styles.actions, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <PrimaryButton label={running ? t("pauseTimer") : t("startTimer")} onPress={startOrPause} style={styles.action} />
              <PrimaryButton label={t("resetTimer")} onPress={applyDuration} variant="outline" style={styles.action} />
            </View>
            <PrimaryButton label={t("close")} onPress={() => setVisible(false)} variant="outline" />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: { alignSelf: "center", flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 1, borderRadius: radii.pill, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, ...elevation.low },
  watch: { fontSize: 16 },
  triggerText: { fontWeight: "900", letterSpacing: 0.5 },
  pressed: { opacity: 0.8 },
  overlay: { flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg },
  sheet: { width: "100%", maxWidth: 390, borderWidth: 1, borderRadius: radii.lg, padding: spacing.xl, gap: spacing.md, ...elevation.medium },
  title: { textAlign: "center" },
  description: { textAlign: "center" },
  inputs: { gap: spacing.md },
  inputWrap: { flex: 1, gap: spacing.xs },
  inputLabel: { textAlign: "center", textTransform: "uppercase", letterSpacing: 0.8 },
  input: { minHeight: 50, borderWidth: 1, borderRadius: radii.md, textAlign: "center", paddingHorizontal: spacing.sm },
  clock: { fontSize: 48, lineHeight: 56, fontWeight: "900", letterSpacing: 1, textAlign: "center", marginVertical: spacing.sm },
  actions: { gap: spacing.sm },
  action: { flex: 1, minWidth: 0 },
});
