import React from "react";
import GothicCard from "./GothicCard";

export default function SurfaceCard({
  children,
  style,
  elevated = true,
  variant = "iron",
  hasCorners = true,
}) {
  return (
    <GothicCard
      style={style}
      elevated={elevated}
      variant={variant}
      hasCorners={hasCorners}
    >
      {children}
    </GothicCard>
  );
}
