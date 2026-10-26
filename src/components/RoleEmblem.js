import React from "react";
import RoleCard from "./RoleCard";

export default function RoleEmblem({ role, size = 140 }) {
  return (
    <RoleCard
      role={role || "werewolf"}
      width={size}
      showName={size >= 100}
      showFaction={size >= 120}
    />
  );
}
