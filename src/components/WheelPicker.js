import React, { useEffect, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { useTheme, radii } from "../theme";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 3;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS; // 132px

export default function WheelPicker({
  value = 0,
  onValueChange,
  min = 0,
  max = 59,
  disabled = false,
  testID,
}) {
  const { colors } = useTheme();
  const listRef = useRef(null);
  const isUserScrolling = useRef(false);
  const scrollTimeoutRef = useRef(null);
  const [internalValue, setInternalValue] = useState(value);

  // Generate numbers array [0, 1, ..., max]
  const data = useRef(
    Array.from({ length: max - min + 1 }, (_, i) => min + i)
  ).current;

  // Sync internal value when prop changes from outside
  useEffect(() => {
    setInternalValue(value);
    if (!isUserScrolling.current && listRef.current) {
      listRef.current.scrollToOffset({
        offset: (value - min) * ITEM_HEIGHT,
        animated: false,
      });
    }
  }, [value, min]);

  const commitValueFromOffset = useCallback(
    (offsetY) => {
      const index = Math.round(offsetY / ITEM_HEIGHT);
      const clamped = Math.max(min, Math.min(max, index + min));
      setInternalValue(clamped);
      if (onValueChange && clamped !== value) {
        onValueChange(clamped);
      }
    },
    [min, max, onValueChange, value]
  );

  const handleScrollEnd = useCallback(
    (e) => {
      isUserScrolling.current = false;
      commitValueFromOffset(e.nativeEvent.contentOffset.y);
    },
    [commitValueFromOffset]
  );

  const handleScroll = useCallback(
    (e) => {
      if (Platform.OS === "web") {
        if (scrollTimeoutRef.current) {
          clearTimeout(scrollTimeoutRef.current);
        }
        scrollTimeoutRef.current = setTimeout(() => {
          isUserScrolling.current = false;
          commitValueFromOffset(e.nativeEvent.contentOffset.y);
        }, 120);
      }
    },
    [commitValueFromOffset]
  );

  const handleItemPress = useCallback(
    (item) => {
      if (disabled) return;
      setInternalValue(item);
      listRef.current?.scrollToOffset({
        offset: (item - min) * ITEM_HEIGHT,
        animated: true,
      });
      if (onValueChange && item !== value) {
        onValueChange(item);
      }
    },
    [disabled, min, onValueChange, value]
  );

  const renderItem = useCallback(
    ({ item }) => {
      const isSelected = item === internalValue;
      return (
        <Pressable
          style={[styles.item, { height: ITEM_HEIGHT }]}
          onPress={() => handleItemPress(item)}
          disabled={disabled}
        >
          <Text
            style={[
              styles.itemText,
              isSelected
                ? [styles.selectedItemText, { color: colors.textPrimary }]
                : [styles.unselectedItemText, { color: colors.textSecondary }],
            ]}
          >
            {String(item).padStart(2, "0")}
          </Text>
        </Pressable>
      );
    },
    [colors.textPrimary, colors.textSecondary, disabled, handleItemPress, internalValue]
  );

  return (
    <View
      style={[
        styles.container,
        {
          height: PICKER_HEIGHT,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
      pointerEvents={disabled ? "none" : "auto"}
      testID={testID}
    >
      {/* Central Selection Highlight Window */}
      <View
        style={[
          styles.selectionBand,
          {
            top: ITEM_HEIGHT,
            height: ITEM_HEIGHT,
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
        pointerEvents="none"
      />

      <FlatList
        ref={listRef}
        data={data}
        keyExtractor={(item) => String(item)}
        renderItem={renderItem}
        getItemLayout={(_, index) => ({
          length: ITEM_HEIGHT,
          offset: ITEM_HEIGHT * index,
          index,
        })}
        initialScrollIndex={Math.max(0, Math.min(data.length - 1, value - min))}
        ListHeaderComponent={<View style={{ height: ITEM_HEIGHT }} />}
        ListFooterComponent={<View style={{ height: ITEM_HEIGHT }} />}
        snapToInterval={ITEM_HEIGHT}
        decelerationRate={Platform.OS === "ios" ? "fast" : 0.9}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!disabled}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        onScrollBeginDrag={() => {
          isUserScrolling.current = true;
        }}
        onMomentumScrollBegin={() => {
          isUserScrolling.current = true;
        }}
        onMomentumScrollEnd={handleScrollEnd}
        onScrollEndDrag={handleScrollEnd}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 90,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
  },
  selectionBand: {
    position: "absolute",
    left: 4,
    right: 4,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderRadius: radii.sm,
  },
  listContent: {
    paddingHorizontal: 0,
  },
  item: {
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    textAlign: "center",
    fontVariant: ["tabular-nums"],
  },
  selectedItemText: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  unselectedItemText: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: "500",
    opacity: 0.38,
  },
});
