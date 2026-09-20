import React from "react";
import { Modal, Text, StyleSheet, Pressable, ScrollView } from "react-native";
import { useTheme, elevation, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import PrimaryButton from "./PrimaryButton";
import RoleIcon from "./RoleIcon";

export default function RoleInfoModal({ role, visible, onClose }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  if (!role) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable
        style={[styles.overlay, { backgroundColor: colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              direction: isRTL ? "rtl" : "ltr",
            },
            elevation.medium,
          ]}
          onPress={() => {}}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.copy}
          >
            <RoleIcon
              role={role}
              size={80}
              style={[styles.icon, { color: colors.textPrimary }]}
            />
            <Text
              style={[styles.title, type.card, { color: colors.textPrimary }]}
            >
              {localize(role.names)}
            </Text>
          </ScrollView>
          <Text
            style={[
              styles.subtitle,
              type.helper,
              { color: colors.textSecondary },
            ]}
          >
            {t("roleInfoTitle")}
          </Text>
          <Text
            style={[
              styles.description,
              type.body,
              {
                color: colors.textPrimary,
                textAlign: isRTL ? "right" : "left",
              },
            ]}
          >
            {localize(role.descriptions)}
          </Text>
          <PrimaryButton
            label={t("close")}
            onPress={onClose}
            variant="outline"
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.xl,
    maxHeight: "90%",
  },
  copy: { paddingBottom: spacing.md },
  icon: { fontSize: 36, textAlign: "center", marginBottom: spacing.sm },
  title: { marginBottom: 2, textAlign: "center" },
  subtitle: { marginBottom: spacing.md, textAlign: "center" },
  description: { fontSize: 15, marginBottom: spacing.lg },
});
