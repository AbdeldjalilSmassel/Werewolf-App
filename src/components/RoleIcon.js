import React from "react";
import { View, Text, Image, StyleSheet } from "react-native";

export const ROLE_ASSETS = {
  werewolf: require("../../design-assets/werewolf-icon/werewolf-icon.png"),
  seer: require("../../design-assets/role-icons/seer.png"),
  doctor: require("../../design-assets/role-icons/protector.png"),
  protector: require("../../design-assets/role-icons/protector.png"),
  witch: require("../../design-assets/role-icons/witch.png"),
  hunter: require("../../design-assets/role-icons/hunter.png"),
  cupid: require("../../design-assets/role-icons/cupid.png"),
};

export const WEREWOLF_ICON = ROLE_ASSETS.werewolf;
export const SEER_ICON = ROLE_ASSETS.seer;
export const PROTECTOR_ICON = ROLE_ASSETS.doctor;
export const WITCH_ICON = ROLE_ASSETS.witch;
export const HUNTER_ICON = ROLE_ASSETS.hunter;
export const CUPID_ICON = ROLE_ASSETS.cupid;

// Outermost radial bounds in 1024x1024 canvas for circular containers (RoleEmblem):
// Scaled so every role sits with ~3.5px margin inside a 96px circle (radius 48px).
const CIRCULAR_SCALE_FACTORS = {
  werewolf: 1.04,
  seer: 1.06,
  doctor: 1.10,
  protector: 1.10,
  witch: 1.08,
  hunter: 0.85,
  cupid: 0.82,
};

// Rectangular/square scale factor: All 6 assets have Cartesian bounds ~430px (84.4%).
// A 1.07x multiplier expands visible artwork to ~90-92% of the container,
// leaving 1.2-1.8px safe margin inside small slots (26px/30px/42px) without collision.
const RECTANGULAR_SCALE_FACTOR = 1.07;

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
    if (!TEXT_STYLE_KEYS.has(key)) {
      viewStyle[key] = styleObj[key];
    }
  }
  return viewStyle;
}

export function resolveRoleImage(role, icon) {
  const targetIcon = icon !== undefined ? icon : role?.icon;

  // Direct asset object or require number
  if (
    typeof targetIcon === "number" ||
    (targetIcon && typeof targetIcon === "object" && (targetIcon.uri || targetIcon.testUri))
  ) {
    // If targetIcon matches one of our known constants, resolve roleId for scale adjustments
    let roleId = role?.id || null;
    if (!roleId) {
      for (const [id, asset] of Object.entries(ROLE_ASSETS)) {
        if (targetIcon === asset) {
          roleId = id;
          break;
        }
      }
    }
    return { source: targetIcon, roleId };
  }

  // Known role ID
  if (role?.id && ROLE_ASSETS[role.id]) {
    return { source: ROLE_ASSETS[role.id], roleId: role.id };
  }

  // Fallback match by known emoji or asset reference
  if (targetIcon === "🐺" || targetIcon === WEREWOLF_ICON) {
    return { source: ROLE_ASSETS.werewolf, roleId: "werewolf" };
  }
  if ((targetIcon === "🔮" && (!role || role.id === "seer")) || targetIcon === SEER_ICON) {
    return { source: ROLE_ASSETS.seer, roleId: "seer" };
  }
  if ((targetIcon === "🛡️" && (!role || role.id === "doctor")) || targetIcon === PROTECTOR_ICON) {
    return { source: ROLE_ASSETS.doctor, roleId: "doctor" };
  }
  if ((targetIcon === "🧪" && (!role || role.id === "witch")) || targetIcon === WITCH_ICON) {
    return { source: ROLE_ASSETS.witch, roleId: "witch" };
  }
  if ((targetIcon === "🏹" && (!role || role.id === "hunter")) || targetIcon === HUNTER_ICON) {
    return { source: ROLE_ASSETS.hunter, roleId: "hunter" };
  }
  if ((targetIcon === "💘" && (!role || role.id === "cupid")) || targetIcon === CUPID_ICON) {
    return { source: ROLE_ASSETS.cupid, roleId: "cupid" };
  }

  return null;
}

export default function RoleIcon({
  role,
  icon,
  size = 24,
  isCircular = false,
  style,
  resizeMode = "contain",
}) {
  const imageInfo = resolveRoleImage(role, icon);

  if (imageInfo) {
    const flattened = StyleSheet.flatten(style) || {};
    const containerWidth =
      typeof flattened.width === "number" ? flattened.width : size;
    const containerHeight =
      typeof flattened.height === "number"
        ? flattened.height
        : typeof flattened.width === "number"
        ? flattened.width
        : size;

    const baseDimension = Math.min(containerWidth, containerHeight);
    const circular =
      isCircular ||
      (flattened.borderRadius && flattened.borderRadius >= baseDimension / 2);

    const scaleFactor = circular
      ? CIRCULAR_SCALE_FACTORS[imageInfo.roleId] || 1.0
      : RECTANGULAR_SCALE_FACTOR;

    const imageSize = Math.round(baseDimension * scaleFactor);
    const viewStyle = extractViewStyle(flattened);

    return (
      <View
        style={[
          styles.imageContainer,
          {
            width: containerWidth,
            height: containerHeight,
          },
          viewStyle,
        ]}
      >
        <Image
          source={imageInfo.source}
          style={{ width: imageSize, height: imageSize }}
          resizeMode={resizeMode}
        />
      </View>
    );
  }

  const targetIcon = icon !== undefined ? icon : role?.icon;
  return <Text style={style}>{targetIcon}</Text>;
}

const styles = StyleSheet.create({
  imageContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
});

