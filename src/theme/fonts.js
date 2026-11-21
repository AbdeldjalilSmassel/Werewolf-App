import { useFonts } from "expo-font";
import { Cinzel_600SemiBold } from "@expo-google-fonts/cinzel/600SemiBold";
import { Cinzel_700Bold } from "@expo-google-fonts/cinzel/700Bold";
import { SourceSans3_400Regular } from "@expo-google-fonts/source-sans-3/400Regular";
import { SourceSans3_600SemiBold } from "@expo-google-fonts/source-sans-3/600SemiBold";
import { SourceSans3_700Bold } from "@expo-google-fonts/source-sans-3/700Bold";
import { Amiri_700Bold } from "@expo-google-fonts/amiri/700Bold";
import { IBMPlexSansArabic_400Regular } from "@expo-google-fonts/ibm-plex-sans-arabic/400Regular";
import { IBMPlexSansArabic_600SemiBold } from "@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold";
import { IBMPlexSansArabic_700Bold } from "@expo-google-fonts/ibm-plex-sans-arabic/700Bold";

// Only the exact 9 weights used by the Illuminated Storybook design system
// are imported so Metro bundles zero unused font weights.
export const STORYBOOK_FONT_MAP = Object.freeze({
  Cinzel_600SemiBold,
  Cinzel_700Bold,
  SourceSans3_400Regular,
  SourceSans3_600SemiBold,
  SourceSans3_700Bold,
  Amiri_700Bold,
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
});

/**
 * Non-blocking font loader hook.
 * Returns `true` once all storybook fonts have loaded and `false` while loading
 * or if loading fails — allowing the app to render immediately on frame 1 with
 * safe system font fallbacks.
 */
export function useStorybookFonts() {
  const [loaded, error] = useFonts(STORYBOOK_FONT_MAP);
  if (error) {
    return false;
  }
  return Boolean(loaded);
}
