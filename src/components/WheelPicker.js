import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  Platform,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../theme";

const ITEM_HEIGHT = 44;
const VISIBLE_ITEMS = 3;
const PICKER_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS; // 132px

// Standalone memoized wheel item component.
// Re-renders ONLY when its own selection state, disabled state, or color changes.
const WheelItem = React.memo(
  function WheelItem({
    item,
    isSelected,
    onPress,
    disabled,
    textColor,
    unselectedColor,
  }) {
    return (
      <Pressable
        style={styles.item}
        onPress={() => onPress(item)}
        disabled={disabled}
      >
        <Text
          style={[
            styles.itemText,
            {
              color: isSelected ? textColor : unselectedColor,
              opacity: isSelected ? 1.0 : 0.4,
              fontWeight: isSelected ? "700" : "500",
            },
          ]}
        >
          {item < 10 ? `0${item}` : `${item}`}
        </Text>
      </Pressable>
    );
  },
  (prev, next) => {
    return (
      prev.item === next.item &&
      prev.isSelected === next.isSelected &&
      prev.disabled === next.disabled &&
      prev.textColor === next.textColor &&
      prev.unselectedColor === next.unselectedColor
    );
  }
);

const WheelPicker = React.memo(function WheelPicker({
  value = 0,
  onValueChange,
  min = 0,
  max = 59,
  disabled = false,
  pageMode = STORYBOOK_MODES.DAY,
  testID,
}) {
  const { colors, radii, borders } = useStorybookTheme(pageMode);
  const listRef = useRef(null);
  const isUserScrolling = useRef(false);
  const lastIndexRef = useRef(value);
  const onValueChangeRef = useRef(onValueChange);
  onValueChangeRef.current = onValueChange;

  const [internalValue, setInternalValue] = useState(value);

  // Generate numbers array [min, min+1, ..., max] once
  const data = useMemo(
    () => Array.from({ length: max - min + 1 }, (_, i) => min + i),
    [min, max]
  );

  // Sync internal value when prop changes from outside (e.g. reset or initial open)
  useEffect(() => {
    if (value !== lastIndexRef.current) {
      lastIndexRef.current = value;
      setInternalValue(value);
      if (!isUserScrolling.current && listRef.current) {
        listRef.current.scrollToOffset({
          offset: (value - min) * ITEM_HEIGHT,
          animated: false,
        });
      }
    }
  }, [value, min]);

  // Active native scroll handler:
  // Only triggers state & callbacks when the centered integer index actually changes.
  const handleScroll = useCallback(
    (e) => {
      const offsetY = e.nativeEvent.contentOffset.y;
      const rawIndex = Math.round(offsetY / ITEM_HEIGHT);
      const clamped = Math.max(min, Math.min(max, rawIndex + min));

      if (clamped !== lastIndexRef.current) {
        lastIndexRef.current = clamped;
        setInternalValue(clamped);
        onValueChangeRef.current?.(clamped);
      }
    },
    [min, max]
  );

  const handleScrollEnd = useCallback(
    (e) => {
      isUserScrolling.current = false;
      const offsetY = e.nativeEvent.contentOffset.y;
      const rawIndex = Math.round(offsetY / ITEM_HEIGHT);
      const clamped = Math.max(min, Math.min(max, rawIndex + min));

      if (clamped !== lastIndexRef.current) {
        lastIndexRef.current = clamped;
        setInternalValue(clamped);
        onValueChangeRef.current?.(clamped);
      }
    },
    [min, max]
  );

  const handleItemPress = useCallback(
    (item) => {
      if (disabled) return;
      lastIndexRef.current = item;
      setInternalValue(item);
      listRef.current?.scrollToOffset({
        offset: (item - min) * ITEM_HEIGHT,
        animated: true,
      });
      if (item !== value) {
        onValueChangeRef.current?.(item);
      }
    },
    [disabled, min, value]
  );

  const getItemLayout = useCallback(
    (_, index) => ({
      length: ITEM_HEIGHT,
      offset: ITEM_HEIGHT * index,
      index,
    }),
    []
  );

  const renderItem = useCallback(
    ({ item }) => (
      <WheelItem
        item={item}
        isSelected={item === internalValue}
        onPress={handleItemPress}
        disabled={disabled}
        textColor={colors.goldOnSurface}
        unselectedColor={colors.inkMuted}
      />
    ),
    [colors.goldOnSurface, colors.inkMuted, disabled, handleItemPress, internalValue]
  );

  const headerFooterComponent = useMemo(
    () => <View style={styles.spacer} />,
    []
  );

  return (
    <View
      style={[
        styles.container,
        {
          opacity: disabled ? 0.45 : 1,
        },
      ]}
      pointerEvents={disabled ? "none" : "auto"}
      testID={testID}
    >
      {/* Central Selection Highlight Band */}
      <View
        style={[
          styles.selectionBand,
          {
            backgroundColor: colors.goldSurface,
            borderColor: colors.goldLeaf,
            borderTopWidth: borders.hairline,
            borderBottomWidth: borders.hairline,
            borderRadius: radii.sm,
          },
        ]}
        pointerEvents="none"
      />

      <FlatList
        ref={listRef}
        data={data}
        extraData={internalValue}
        keyExtractor={(item) => String(item)}
        renderItem={renderItem}
        getItemLayout={getItemLayout}
        initialScrollIndex={Math.max(0, Math.min(data.length - 1, value - min))}
        ListHeaderComponent={headerFooterComponent}
        ListFooterComponent={headerFooterComponent}
        snapToInterval={ITEM_HEIGHT}
        snapToAlignment="start"
        decelerationRate={Platform.OS === "ios" ? "fast" : 0.98}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!disabled}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        initialNumToRender={60}
        maxToRenderPerBatch={60}
        windowSize={5}
        removeClippedSubviews={false}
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
});

export default WheelPicker;

const styles = StyleSheet.create({
  container: {
    width: 90,
    height: PICKER_HEIGHT,
    overflow: "hidden",
    position: "relative",
    justifyContent: "center",
  },
  selectionBand: {
    position: "absolute",
    left: 4,
    right: 4,
    top: ITEM_HEIGHT,
    height: ITEM_HEIGHT,
  },
  listContent: {
    paddingHorizontal: 0,
  },
  spacer: {
    height: ITEM_HEIGHT,
  },
  item: {
    height: ITEM_HEIGHT,
    alignItems: "center",
    justifyContent: "center",
  },
  itemText: {
    fontSize: 24,
    lineHeight: 28,
    textAlign: "center",
    fontVariant: ["tabular-nums"],
    letterSpacing: 0.5,
  },
});
