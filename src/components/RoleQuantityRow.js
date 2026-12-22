import React, { memo, useCallback } from "react";
import { Dimensions } from "react-native";
import { spacing, STORYBOOK_MODES } from "../theme";
import { useI18n } from "../i18n";
import LazyRoleCard from "./LazyRoleCard";
import { RoleTile } from "./storybook";

const COLUMN_GAP = 12;
const TOTAL_HORIZONTAL_PADDING = spacing.lg * 2;
const DEFAULT_SCREEN_WIDTH = Dimensions.get("window").width;

function RoleQuantityRow({
  role,
  quantity,
  cardWidth: propCardWidth,
  isAutoFallback = false,
  locked = false,
  lockedWarning = null,
  onLockedPress,
  maxQuantity = Infinity,
  onIncrement,
  onDecrement,
  onIncrementRole,
  onDecrementRole,
  incrementDisabled,
}) {
  const { t, localize } = useI18n();

  const availableWidth = Math.max(260, DEFAULT_SCREEN_WIDTH - TOTAL_HORIZONTAL_PADDING);
  const cardWidth =
    propCardWidth || Math.floor((availableWidth - COLUMN_GAP) / 2);

  const isSelected = !locked && quantity > 0;
  const roleName = role ? localize(role.names) : "";
  const faction = role?.category || "village";
  const isIncDisabled = Boolean(
    locked || incrementDisabled || quantity >= maxQuantity,
  );

  const handleInc = useCallback(() => {
    if (locked) return;
    if (onIncrementRole) {
      onIncrementRole(role.id);
    } else if (onIncrement) {
      onIncrement();
    }
  }, [locked, onIncrementRole, onIncrement, role.id]);

  const handleDec = useCallback(() => {
    if (locked) return;
    if (onDecrementRole) {
      onDecrementRole(role.id);
    } else if (onDecrement) {
      onDecrement();
    }
  }, [locked, onDecrementRole, onDecrement, role.id]);

  const cardSlot = (
    <LazyRoleCard
      role={role}
      width={cardWidth}
      flippable={true}
      selected={isSelected}
      disabled={locked}
      badge={isSelected ? `×${quantity}` : null}
    />
  );

  return (
    <RoleTile
      roleId={role.id}
      roleName={roleName}
      faction={faction}
      quantity={quantity}
      width={cardWidth}
      locked={locked}
      lockedLabel={lockedWarning ? t("roleLocked") : t("roleLocked")}
      onLockedPress={onLockedPress}
      isAutoFallback={isAutoFallback}
      autoFallbackLabel={t("remainingVillagers")}
      incrementDisabled={isIncDisabled}
      onIncrement={handleInc}
      onDecrement={handleDec}
      decreaseAccessibilityLabel={`Decrease ${roleName}`}
      increaseAccessibilityLabel={`Increase ${roleName}`}
      cardSlot={cardSlot}
      pageMode={STORYBOOK_MODES.DAY}
    />
  );
}

export default memo(RoleQuantityRow);
