import React from "react";
import { View, Image, StyleSheet } from "react-native";
import {
  ROLE_CARD_ASSETS,
  CARD_ASPECT_RATIO,
  getRoleCardMeta,
} from "../data/roleCards";

export const ROLE_ASSETS = ROLE_CARD_ASSETS;

export const WEREWOLF_ICON = ROLE_CARD_ASSETS.werewolf;
export const SEER_ICON = ROLE_CARD_ASSETS.seer;
export const PROTECTOR_ICON = ROLE_CARD_ASSETS.doctor;
export const WITCH_ICON = ROLE_CARD_ASSETS.witch;
export const HUNTER_ICON = ROLE_CARD_ASSETS.hunter;
export const CUPID_ICON = ROLE_CARD_ASSETS.cupid;

const TEXT_STYLE_KEYS = new Set([
  "fontSize",
  "color",
  "fontWeight",
  "fontFamily",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textAlign",
  "textDecorationLine",
  "textDecorationStyle",
  "textDecorationColor",
  "textShadowColor",
  "textShadowOffset",
  "textShadowRadius",
  "textTransform",
]);

function extractViewStyle(styleObj) {
  if (!styleObj) return {};
  const viewStyle = {};
  for (const key of Object.keys(styleObj)) {
    if (!TEXT_STYLE_KEYS.has(key) && key !== "borderRadius") {
      viewStyle[key] = styleObj[key];
    }
  }
  return viewStyle;
}

export function resolveRoleImage(role, icon, roleIdProp) {
  const targetIcon = icon !== undefined ? icon : role?.card || role?.icon;
  const effectiveRoleId =
    role?.id || (typeof role === "string" ? role : roleIdProp) || null;

  if (effectiveRoleId && ROLE_CARD_ASSETS[effectiveRoleId]) {
    return {
      source: ROLE_CARD_ASSETS[effectiveRoleId],
      roleId: effectiveRoleId,
      isCardArtwork: true,
    };
  }

  if (
    typeof targetIcon === "number" ||
    (targetIcon &&
      typeof targetIcon === "object" &&
      (targetIcon.uri || targetIcon.testUri))
  ) {
    let roleId = effectiveRoleId;
    if (!roleId) {
      for (const [id, asset] of Object.entries(ROLE_CARD_ASSETS)) {
        if (targetIcon === asset) {
          roleId = id;
          break;
        }
      }
    }
    return { source: targetIcon, roleId, isCardArtwork: true };
  }

  return {
    source: ROLE_CARD_ASSETS.werewolf,
    roleId: "werewolf",
    isCardArtwork: true,
  };
}

export default function RoleIcon({
  role,
  roleId,
  icon,
  size = 44,
  style,
}) {
  const imageInfo = resolveRoleImage(role, icon, roleId);
  const flattened = StyleSheet.flatten(style) || {};
  const cardWidth =
    typeof flattened.width === "number"
      ? flattened.width
      : Math.max(36, Math.round(size));
  const cardHeight = Math.round(cardWidth / CARD_ASPECT_RATIO);
  const isWerewolf =
    role?.category === "werewolf" ||
    role?.category === "werewolves" ||
    ["werewolf", "fatherWolf", "blackWolf", "mysticWolf"].includes(
      imageInfo?.roleId
    );
  const borderColor = isWerewolf ? "#9E2A2B" : "#C5A059";
  const cardMeta = getRoleCardMeta(imageInfo?.roleId);
  const viewStyle = extractViewStyle(flattened);

  return (
    <View
      style={[
        styles.cardFrame,
        viewStyle,
        {
          width: cardWidth,
          height: cardHeight,
          borderRadius: Math.max(5, Math.round(cardWidth * 0.12)),
          borderColor,
          backgroundColor: cardMeta.backgroundColor || "#0D0B10",
        },
      ]}
    >
      <Image
        source={imageInfo.source}
        style={styles.cardImage}
        resizeMode="contain"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  cardFrame: {
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0D0B10",
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  cardImage: {
    width: "100%",
    height: "100%",
  },
});
