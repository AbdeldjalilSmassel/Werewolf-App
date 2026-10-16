import React, { useMemo } from "react";
import { View, StyleSheet, Dimensions, Image } from "react-native";
import { useTheme } from "../theme";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const BG_VILLAGE_FOREST = require("../../assets/backgrounds/village-forest-path.jpg");
const BG_GALLOWS_TRIBUNAL = require("../../assets/backgrounds/gallows-tribunal.jpg");
const BG_ROUND_TABLE = require("../../assets/backgrounds/round-table-lobby.png");

export default function AtmosphericBackdrop({ phase = "twilight", variant = "auto" }) {
  const { colors } = useTheme();

  // Select master artwork texture based on phase and explicit variant
  const bgImage = useMemo(() => {
    if (variant === "forest") return BG_VILLAGE_FOREST;
    if (variant === "tribunal") return BG_GALLOWS_TRIBUNAL;
    if (variant === "lobby") return BG_ROUND_TABLE;
    if (variant === "none") return null;

    // Automatic variant selection based on gameplay phase
    switch (phase) {
      case "trial":
      case "voting":
        return BG_GALLOWS_TRIBUNAL;
      case "lobby":
      case "setup":
        return BG_ROUND_TABLE;
      case "night":
      case "day":
      case "daybreak":
      case "twilight":
      case "werewolfWin":
      case "villageWin":
      default:
        return BG_VILLAGE_FOREST;
    }
  }, [phase, variant]);

  // Phase-specific atmospheric lighting palette
  const mood = useMemo(() => {
    switch (phase) {
      case "night":
        return {
          moonColor: "#E0ECF8",
          haloColor: "rgba(100, 140, 185, 0.18)",
          mistTint: "rgba(12, 19, 29, 0.72)",
          mountainTint: "#0D141F",
          treeTint: "#080C13",
          villageTint: "#05080D",
          lanternColor: "#D4AF37",
        };
      case "day":
      case "daybreak":
        return {
          moonColor: "#FFF2C4",
          haloColor: "rgba(229, 184, 105, 0.22)",
          mistTint: "rgba(28, 22, 16, 0.55)",
          mountainTint: "#1E1815",
          treeTint: "#13100E",
          villageTint: "#0C0A09",
          lanternColor: "#FFD166",
        };
      case "trial":
      case "voting":
        return {
          moonColor: "#E5B869",
          haloColor: "rgba(180, 80, 30, 0.20)",
          mistTint: "rgba(20, 14, 12, 0.75)",
          mountainTint: "#15100E",
          treeTint: "#0F0B0A",
          villageTint: "#0A0706",
          lanternColor: "#FF9F1C",
        };
      case "werewolfWin":
        return {
          moonColor: "#E63946",
          haloColor: "rgba(214, 40, 40, 0.32)",
          mistTint: "rgba(26, 8, 10, 0.80)",
          mountainTint: "#1A0A0C",
          treeTint: "#120507",
          villageTint: "#0A0304",
          lanternColor: "#E63946",
        };
      case "villageWin":
        return {
          moonColor: "#FFE599",
          haloColor: "rgba(212, 175, 55, 0.28)",
          mistTint: "rgba(20, 24, 18, 0.52)",
          mountainTint: "#141A14",
          treeTint: "#0E140E",
          villageTint: "#080D08",
          lanternColor: "#FFD166",
        };
      case "twilight":
      default:
        return {
          moonColor: "#E8E4D8",
          haloColor: "rgba(197, 160, 89, 0.16)",
          mistTint: "rgba(10, 14, 20, 0.68)",
          mountainTint: "#111822",
          treeTint: "#0B1017",
          villageTint: "#070B10",
          lanternColor: "#D4AF37",
        };
    }
  }, [phase]);

  return (
    <View pointerEvents="none" style={styles.container}>
      {/* Master Reference Artwork Underlay */}
      {bgImage && (
        <Image
          source={bgImage}
          style={styles.masterArtUnderlay}
          resizeMode="cover"
        />
      )}
      {/* Contrast Vignette to guarantee text legibility */}
      <View
        style={[
          styles.artworkVignette,
          { backgroundColor: mood.mistTint },
        ]}
      />

      {/* Lunar Aura / Ambient Glow */}
      <View
        style={[
          styles.moonHaloOuter,
          { backgroundColor: mood.haloColor },
        ]}
      />
      <View
        style={[
          styles.moonHaloInner,
          { backgroundColor: mood.haloColor },
        ]}
      />

      {/* Moon Disc */}
      <View style={[styles.moonDisc, { backgroundColor: mood.moonColor }]}>
        {/* Soft shadow crescent inside the moon */}
        <View style={[styles.moonShadow, { backgroundColor: colors.background }]} />
      </View>

      {/* Distant Pinpoint Stars */}
      <View style={[styles.star, { top: "7%", left: "14%", opacity: 0.6 }]} />
      <View style={[styles.star, { top: "11%", left: "32%", opacity: 0.4 }]} />
      <View style={[styles.star, { top: "6%", left: "58%", opacity: 0.7 }]} />
      <View style={[styles.star, { top: "15%", left: "82%", opacity: 0.5 }]} />
      <View style={[styles.star, { top: "20%", left: "22%", opacity: 0.3 }]} />
      <View style={[styles.starMedium, { top: "9%", left: "46%", opacity: 0.75 }]} />
      <View style={[styles.starMedium, { top: "14%", left: "74%", opacity: 0.6 }]} />

      {/* Distant Mountain Ridges */}
      <View
        style={[
          styles.mountainRidgeBack,
          { backgroundColor: mood.mountainTint },
        ]}
      />
      <View
        style={[
          styles.mountainRidgeMid,
          { backgroundColor: mood.treeTint },
        ]}
      />

      {/* Forest Pine Silhouettes */}
      <View style={styles.forestContainer}>
        {/* Repeating stylized pine trees of varying heights */}
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, left: 10, height: 75, borderLeftWidth: 16, borderRightWidth: 16 }]} />
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, left: 36, height: 95, borderLeftWidth: 18, borderRightWidth: 18 }]} />
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, left: 68, height: 65, borderLeftWidth: 14, borderRightWidth: 14 }]} />
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, right: 18, height: 90, borderLeftWidth: 17, borderRightWidth: 17 }]} />
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, right: 46, height: 70, borderLeftWidth: 15, borderRightWidth: 15 }]} />
        <View style={[styles.pineTree, { borderBottomColor: mood.treeTint, right: 74, height: 85, borderLeftWidth: 16, borderRightWidth: 16 }]} />
      </View>

      {/* Village Skyline: Gabled Cottages & Gothic Church Spire */}
      <View style={styles.villageContainer}>
        {/* Left cottage */}
        <View style={[styles.cottageRoof, { borderBottomColor: mood.villageTint, left: 40 }]} />
        <View style={[styles.cottageWall, { backgroundColor: mood.villageTint, left: 45 }]}>
          <View style={[styles.cottageWindow, { backgroundColor: mood.lanternColor }]} />
        </View>

        {/* Center Gothic Church Spire */}
        <View style={[styles.steepleRoof, { borderBottomColor: mood.villageTint, left: SCREEN_WIDTH * 0.48 - 18 }]}>
          {/* Spire peak */}
          <View style={[styles.spirePoint, { backgroundColor: mood.villageTint }]} />
        </View>
        <View style={[styles.steepleTower, { backgroundColor: mood.villageTint, left: SCREEN_WIDTH * 0.48 - 14 }]}>
          <View style={[styles.steepleWindow, { backgroundColor: mood.lanternColor }]} />
        </View>

        {/* Right cottage */}
        <View style={[styles.cottageRoof, { borderBottomColor: mood.villageTint, right: 55 }]} />
        <View style={[styles.cottageWall, { backgroundColor: mood.villageTint, right: 60 }]}>
          <View style={[styles.cottageWindow, { backgroundColor: mood.lanternColor }]} />
        </View>
      </View>

      {/* Layered Nocturnal Mist Shroud (Protects foreground readability) */}
      <View
        style={[
          styles.mistLayerBack,
          { backgroundColor: mood.mistTint },
        ]}
      />
      <View
        style={[
          styles.mistLayerFront,
          { backgroundColor: colors.background },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: "hidden",
  },
  masterArtUnderlay: {
    ...StyleSheet.absoluteFillObject,
    width: "100%",
    height: "100%",
    opacity: 0.36,
  },
  artworkVignette: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.70,
  },
  moonHaloOuter: {
    position: "absolute",
    width: 320,
    height: 320,
    borderRadius: 160,
    top: -90,
    right: -70,
  },
  moonHaloInner: {
    position: "absolute",
    width: 170,
    height: 170,
    borderRadius: 85,
    top: -20,
    right: 5,
  },
  moonDisc: {
    position: "absolute",
    width: 68,
    height: 68,
    borderRadius: 34,
    top: 32,
    right: 54,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  moonShadow: {
    position: "absolute",
    width: 58,
    height: 58,
    borderRadius: 29,
    top: -12,
    left: -14,
    opacity: 0.88,
  },
  star: {
    position: "absolute",
    width: 2,
    height: 2,
    borderRadius: 1,
    backgroundColor: "#FAF2E1",
  },
  starMedium: {
    position: "absolute",
    width: 3.5,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: "#FAF2E1",
    shadowColor: "#FAF2E1",
    shadowOpacity: 0.8,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 0 },
  },
  mountainRidgeBack: {
    position: "absolute",
    width: "150%",
    height: 180,
    borderRadius: 130,
    bottom: 40,
    left: "-25%",
    opacity: 0.8,
  },
  mountainRidgeMid: {
    position: "absolute",
    width: "140%",
    height: 150,
    borderRadius: 110,
    bottom: 20,
    right: "-20%",
    opacity: 0.9,
  },
  forestContainer: {
    position: "absolute",
    width: "100%",
    height: 110,
    bottom: 60,
  },
  pineTree: {
    position: "absolute",
    bottom: 0,
    width: 0,
    height: 80,
    borderLeftWidth: 16,
    borderRightWidth: 16,
    borderBottomWidth: 80,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
    opacity: 0.85,
  },
  villageContainer: {
    position: "absolute",
    width: "100%",
    height: 85,
    bottom: 25,
  },
  cottageRoof: {
    position: "absolute",
    bottom: 28,
    width: 0,
    height: 0,
    borderLeftWidth: 26,
    borderRightWidth: 26,
    borderBottomWidth: 32,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  cottageWall: {
    position: "absolute",
    bottom: 0,
    width: 42,
    height: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  cottageWindow: {
    width: 6,
    height: 8,
    borderRadius: 1,
    opacity: 0.85,
    shadowColor: "#D4AF37",
    shadowOpacity: 0.8,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 0 },
  },
  steepleRoof: {
    position: "absolute",
    bottom: 34,
    width: 0,
    height: 0,
    borderLeftWidth: 18,
    borderRightWidth: 18,
    borderBottomWidth: 50,
    borderLeftColor: "transparent",
    borderRightColor: "transparent",
  },
  spirePoint: {
    position: "absolute",
    top: -14,
    left: -1.5,
    width: 3,
    height: 14,
  },
  steepleTower: {
    position: "absolute",
    bottom: 0,
    width: 28,
    height: 34,
    alignItems: "center",
    paddingTop: 4,
  },
  steepleWindow: {
    width: 7,
    height: 12,
    borderTopLeftRadius: 3.5,
    borderTopRightRadius: 3.5,
    opacity: 0.9,
    shadowColor: "#D4AF37",
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  mistLayerBack: {
    position: "absolute",
    width: "100%",
    height: 140,
    bottom: 0,
    opacity: 0.82,
  },
  mistLayerFront: {
    position: "absolute",
    width: "100%",
    height: 70,
    bottom: 0,
    opacity: 0.92,
  },
});
