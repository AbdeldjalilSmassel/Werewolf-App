import React from "react";
import GameButton from "./GameButton";

export default function PrimaryButton({
  label,
  onPress,
  disabled,
  variant = "primary",
  loading,
  style,
  textStyle,
  icon,
  hasOrnaments,
  size,
  children,
}) {
  const buttonVariant =
    variant === "outline"
      ? "iron"
      : variant === "danger"
      ? "crimson"
      : "gold";

  return (
    <GameButton
      label={label}
      onPress={onPress}
      disabled={disabled}
      variant={buttonVariant}
      loading={loading}
      style={style}
      textStyle={textStyle}
      icon={icon}
      hasOrnaments={hasOrnaments}
      size={size}
    >
      {children}
    </GameButton>
  );
}
