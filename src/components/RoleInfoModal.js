import React from "react";
import {
  Modal,
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
} from "react-native";
import { useTheme, elevation, radii, spacing, getTypography } from "../theme";
import { useI18n } from "../i18n";
import { getRoleCardAsset } from "../data/roleCards";
import PrimaryButton from "./PrimaryButton";

export default function RoleInfoModal({ role, visible, onClose }) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  if (!role) return null;

  const cardAsset = getRoleCardAsset(role);
  const descriptionText = localize(
    role.detailedDescriptions || role.descriptions,
  );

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
            },
            elevation.medium,
          ]}
          onPress={(e) => e?.stopPropagation?.()}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollContent}
          >
            {cardAsset ? (
              <View style={styles.imageWrap}>
                <Image
                  source={cardAsset}
                  style={styles.cardImage}
                  resizeMode="contain"
                />
              </View>
            ) : null}

            <Text
              style={[
                styles.title,
                type.card,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {localize(role.names)}
            </Text>

            <Text
              style={[
                styles.subtitle,
                type.caption,
                {
                  color: colors.primary,
                  textAlign: "center",
                },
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
              {descriptionText}
            </Text>
          </ScrollView>

          <View style={styles.footer}>
            <PrimaryButton
              label={t("close")}
              onPress={onClose}
              variant="outline"
            />
          </View>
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
    padding: spacing.lg,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    maxHeight: "85%",
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
  },
  scrollContent: {
    alignItems: "center",
    paddingBottom: spacing.md,
  },
  imageWrap: {
    width: 140,
    height: 168,
    marginBottom: spacing.md,
    borderRadius: radii.md,
    overflow: "hidden",
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "700",
    marginBottom: 4,
  },
  subtitle: {
    marginBottom: spacing.md,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    width: "100%",
  },
  footer: {
    marginTop: spacing.md,
    width: "100%",
  },
});
