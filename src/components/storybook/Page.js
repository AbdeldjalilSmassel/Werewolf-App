import React, { memo } from "react";
import { View, ImageBackground, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { PAPER_TEXTURES } from "../../assets";

function Page({
  children,
  pageMode = STORYBOOK_MODES.DAY,
  modeOverride = null,
  isRTLOverride = null,
  padded = true,
  edges,
  useSafeArea = true,
  withTexture = true,
  withEdgeFrame = true,
  style,
  contentStyle,
}) {
  const { mode, colors, spacing, isRTL } = useStorybookTheme(
    pageMode,
    modeOverride,
    isRTLOverride,
  );

  const textureSource =
    mode === STORYBOOK_MODES.NIGHT ? PAPER_TEXTURES.night : PAPER_TEXTURES.day;

  const innerContent = (
    <View
      style={[
        styles.content,
        padded && { paddingHorizontal: spacing.lg },
        { direction: isRTL ? "rtl" : "ltr" },
        contentStyle,
      ]}
    >
      {children}
    </View>
  );

  const texturedBody = withTexture ? (
    <ImageBackground
      source={textureSource}
      resizeMode="repeat"
      fadeDuration={0}
      style={[styles.fill, { backgroundColor: colors.canvas }]}
      imageStyle={styles.textureImage}
    >
      {withEdgeFrame && (
        <>
          <View
            pointerEvents="none"
            style={[styles.edgeTop, { backgroundColor: colors.vignetteEdge }]}
          />
          <View
            pointerEvents="none"
            style={[styles.edgeBottom, { backgroundColor: colors.vignetteEdge }]}
          />
        </>
      )}
      {innerContent}
    </ImageBackground>
  ) : (
    <View style={[styles.fill, { backgroundColor: colors.canvas }]}>
      {innerContent}
    </View>
  );

  if (!useSafeArea) {
    return (
      <View style={[styles.fill, { backgroundColor: colors.canvas }, style]}>
        {texturedBody}
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={edges}
      style={[styles.fill, { backgroundColor: colors.canvas }, style]}
    >
      {texturedBody}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  textureImage: {
    opacity: 0.92,
  },
  edgeTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  edgeBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 6,
  },
  content: {
    flex: 1,
  },
});

export default memo(Page);
