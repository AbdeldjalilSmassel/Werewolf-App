import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from "react-native";
import {
  useTheme,
  spacing,
  getTypography,
  gothicBorders,
} from "../../theme";
import { useI18n } from "../../i18n";
import { ACTION_TYPES, TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import {
  getInvestigativeTeam,
  getFoxVisibleTeam,
  getActualTeam,
  isPlayerWolfTeam,
  getPendingWerewolfAttack,
} from "../../game/engine/roleRegistry";
import { isOption2MayorImmune } from "../../game/engine/PlayerStatusSystem";
import GameButton from "../../components/GameButton";
import GothicCard from "../../components/GothicCard";
import RoleCard from "../../components/RoleCard";
import GothicIcon from "../../components/GothicIcon";
import SeerResultCard from "../../components/SeerResultCard";

const SelectablePlayerRow = memo(function SelectablePlayerRow({
  id,
  name,
  subtitle,
  iconName = "villager",
  selected = false,
  disabled = false,
  badgeText,
  badgeIcon,
  variant = "crimson",
  colors,
  type,
  isRTL,
  onPress,
}) {
  const isCrimson = variant === "crimson";
  const activeColor = isCrimson ? colors.danger : colors.primary;
  const activeBg = isCrimson
    ? (colors.selectedCrimsonSurface || colors.surfaceElevated)
    : (colors.selectedSurface || colors.surfaceElevated);

  const handlePress = useCallback(() => {
    if (!disabled && onPress) {
      onPress(id);
    }
  }, [disabled, onPress, id]);

  return (
    <Pressable
      key={id}
      disabled={disabled}
      onPress={handlePress}
      style={[
        styles.playerCard,
        {
          backgroundColor: selected ? activeBg : colors.surfaceVariant,
          borderColor: selected ? activeColor : colors.border,
          opacity: disabled ? 0.4 : 1,
          flexDirection: isRTL ? "row-reverse" : "row",
        },
      ]}
    >
      <GothicIcon
        name={iconName}
        size={20}
        color={selected ? activeColor : colors.textSecondary}
      />
      <Text
        style={[
          styles.playerName,
          type.body,
          {
            color: selected ? activeColor : colors.textPrimary,
            textAlign: isRTL ? "right" : "left",
          },
        ]}
      >
        {name} {subtitle ? subtitle : ""}
      </Text>
      {selected && (
        <View style={styles.selectedIndicatorRow}>
          {badgeIcon && (
            <GothicIcon name={badgeIcon} size={16} color={activeColor} />
          )}
          {badgeText && (
            <Text style={[type.caption, { color: activeColor, fontWeight: "900" }]}>
              {badgeText}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
});

export default function NightActionView({
  gameState,
  currentActionDef,
  witchVictimInfo = "full",
  initialDraft = null,
  onDraftChange = null,
  onSubmitAction,
  onReturnToHall = null,
}) {
  const { colors } = useTheme();
  const { t, localize, isRTL } = useI18n();
  const type = getTypography(isRTL);

  const { roleId, actionType, persona } = currentActionDef;
  const role = getRoleById(roleId);
  const isWerewolfRole =
    role?.category === "werewolf" ||
    role?.category === "werewolves" ||
    role?.faction === "werewolves" ||
    roleId === "werewolf" ||
    roleId === "blackWolf" ||
    roleId === "mysticWolf";

  const threeFacedPersona =
    actionType === ACTION_TYPES.THREE_FACED_CYCLE
      ? persona ||
        (gameState.nightNumber % 3 === 1
          ? "doctor"
          : gameState.nightNumber % 3 === 2
            ? "seer"
            : "witch")
      : null;
  const isDoctorTurn =
    actionType === ACTION_TYPES.DOCTOR_PROTECT || threeFacedPersona === "doctor";
  const isSeerTurn =
    actionType === ACTION_TYPES.SEER_INVESTIGATE || threeFacedPersona === "seer";
  const isWitchTurn =
    actionType === ACTION_TYPES.WITCH_ACT || threeFacedPersona === "witch";
  const threeFacedPersonaRole = threeFacedPersona
    ? getRoleById(threeFacedPersona)
    : null;
  const threeFacedPersonaLabel = threeFacedPersonaRole
    ? localize(threeFacedPersonaRole.names)
    : threeFacedPersona || "";

  const livingPlayers = gameState.players.filter((p) => p.alive);
  const livingWolves = livingPlayers.filter((p) => isPlayerWolfTeam(p));
  const resolvedWitchVictimInfo =
    gameState?.settings?.witchVictimInfo || witchVictimInfo || "full";
  const pendingWolfAttack = getPendingWerewolfAttack(gameState);
  const hasPendingWolfVictim = pendingWolfAttack.hasPendingDeath;
  const wolfVictim = hasPendingWolfVictim ? pendingWolfAttack.victim : null;
  const isWitchPartialVictim = resolvedWitchVictimInfo === "partial";

  // Father Wolf infection availability check (N1 or N2, Father Wolf alive, infection unused)
  const hasFatherWolf = livingPlayers.some((p) => p.roleId === "fatherWolf");
  const canInfect =
    hasFatherWolf &&
    gameState.nightNumber <= 2 &&
    !gameState.roleState?.fatherWolf?.infectionUsed;

  // Local interaction states initialized from draft
  const [selectedTargetId, setSelectedTargetId] = useState(
    initialDraft?.selectedTargetId ?? null,
  );
  const [cupidSelection, setCupidSelection] = useState(
    initialDraft?.cupidSelection ?? [],
  );
  const [foxSelection, setFoxSelection] = useState(
    initialDraft?.foxSelection ?? [],
  );
  const [wolfActionChoice, setWolfActionChoice] = useState(
    initialDraft?.wolfActionChoice ?? "kill",
  ); // "kill" | "infect"
  const [witchHeal, setWitchHeal] = useState(initialDraft?.witchHeal ?? false);
  const [witchPoisonId, setWitchPoisonId] = useState(
    initialDraft?.witchPoisonId ?? null,
  );

  // Inspection modal states
  const [seerPrivateResult, setSeerPrivateResult] = useState(null);
  const [mysticPrivateResult, setMysticPrivateResult] = useState(null);
  const [foxModalResult, setFoxModalResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const draftStateRef = useRef({
    selectedTargetId,
    cupidSelection,
    foxSelection,
    wolfActionChoice,
    witchHeal,
    witchPoisonId,
  });

  draftStateRef.current = {
    selectedTargetId,
    cupidSelection,
    foxSelection,
    wolfActionChoice,
    witchHeal,
    witchPoisonId,
  };

  const draftTimerRef = useRef(null);
  const hasDirtyDraftRef = useRef(false);
  const submittedStepRef = useRef(null);
  const currentStepSig = `${gameState?.nightNumber ?? 0}_${gameState?.currentNightActionIndex ?? 0}_${roleId}_${actionType}`;
  const currentStepSigRef = useRef(currentStepSig);
  currentStepSigRef.current = currentStepSig;
  const onDraftChangeRef = useRef(onDraftChange);
  onDraftChangeRef.current = onDraftChange;
  const onSubmitActionRef = useRef(onSubmitAction);
  onSubmitActionRef.current = onSubmitAction;
  const onReturnToHallRef = useRef(onReturnToHall);
  onReturnToHallRef.current = onReturnToHall;

  const submitActionCleanly = useCallback((payload) => {
    if (submittedStepRef.current === currentStepSigRef.current) {
      return undefined;
    }
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    const wasDirty = hasDirtyDraftRef.current;
    hasDirtyDraftRef.current = false;
    submittedStepRef.current = currentStepSigRef.current;
    const res = onSubmitActionRef.current
      ? onSubmitActionRef.current(payload)
      : undefined;
    if (res && res.success === false) {
      hasDirtyDraftRef.current = wasDirty;
      submittedStepRef.current = null;
    }
    return res;
  }, []);

  // Notify parent of draft updates (debounced to avoid mid-interaction context re-render thrashing)
  const notifyDraft = useCallback((patch) => {
    const nextDraft = {
      ...draftStateRef.current,
      ...patch,
    };
    draftStateRef.current = nextDraft;
    hasDirtyDraftRef.current = true;
    if (onDraftChangeRef.current) {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
      }
      draftTimerRef.current = setTimeout(() => {
        draftTimerRef.current = null;
        if (hasDirtyDraftRef.current && onDraftChangeRef.current) {
          hasDirtyDraftRef.current = false;
          onDraftChangeRef.current(draftStateRef.current);
        }
      }, 400);
    }
  }, []);

  const handleReturnToHall = useCallback(() => {
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    if (hasDirtyDraftRef.current && onDraftChangeRef.current && draftStateRef.current) {
      hasDirtyDraftRef.current = false;
      onDraftChangeRef.current(draftStateRef.current);
    }
    if (onReturnToHallRef.current) {
      onReturnToHallRef.current();
    }
  }, []);

  // Unmount-only cleanup: clear pending timer and flush unsaved dirty drafts without
  // re-running on prop function identity changes (which would trigger an update loop).
  useEffect(() => {
    return () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      if (hasDirtyDraftRef.current && onDraftChangeRef.current && draftStateRef.current) {
        hasDirtyDraftRef.current = false;
        onDraftChangeRef.current(draftStateRef.current);
      }
    };
  }, []);

  // Helper for single player selection
  const handleSelectTarget = useCallback((targetId) => {
    setErrorMsg(null);
    setSelectedTargetId((prev) => {
      const nextId = prev === targetId ? null : targetId;
      notifyDraft({ selectedTargetId: nextId });
      return nextId;
    });
  }, [notifyDraft]);

  // Switch between Kill and Infect for Werewolves
  const handleToggleWolfChoice = useCallback((choice) => {
    setWolfActionChoice((prevChoice) => {
      if (choice === prevChoice) return prevChoice;
      setErrorMsg(null);
      setSelectedTargetId(null);
      notifyDraft({ wolfActionChoice: choice, selectedTargetId: null });
      return choice;
    });
  }, [notifyDraft]);

  // Mutually exclusive Witch actions: activating heal clears poison, selecting poison clears heal
  const handleToggleWitchHeal = useCallback(() => {
    setErrorMsg(null);
    setWitchHeal((prevHeal) => {
      const nextHeal = !prevHeal;
      if (nextHeal) {
        setWitchPoisonId(null);
        notifyDraft({ witchHeal: true, witchPoisonId: null });
      } else {
        notifyDraft({ witchHeal: false });
      }
      return nextHeal;
    });
  }, [notifyDraft]);

  const handleSelectWitchPoison = useCallback((targetId) => {
    setErrorMsg(null);
    setWitchPoisonId((prevPoisonId) => {
      const nextPoisonId = prevPoisonId === targetId ? null : targetId;
      if (nextPoisonId) {
        setWitchHeal(false);
        notifyDraft({ witchPoisonId: nextPoisonId, witchHeal: false });
      } else {
        notifyDraft({ witchPoisonId: null });
      }
      return nextPoisonId;
    });
  }, [notifyDraft]);

  // Cupid multi-selection (exactly 2)
  const toggleCupidPlayer = useCallback((playerId) => {
    setErrorMsg(null);
    setCupidSelection((prev) => {
      let next;
      if (prev.includes(playerId)) {
        next = prev.filter((id) => id !== playerId);
      } else {
        if (prev.length < 2) {
          next = [...prev, playerId];
        } else {
          next = [prev[1], playerId];
        }
      }
      notifyDraft({ cupidSelection: next });
      return next;
    });
  }, [notifyDraft]);

  // Fox multi-selection (3 players)
  const toggleFoxPlayer = useCallback((playerId) => {
    setErrorMsg(null);
    setFoxSelection((prev) => {
      let next;
      if (prev.includes(playerId)) {
        next = prev.filter((id) => id !== playerId);
      } else {
        if (prev.length < 3) {
          next = [...prev, playerId];
        } else {
          next = [prev[1], prev[2], playerId];
        }
      }
      notifyDraft({ foxSelection: next });
      return next;
    });
  }, [notifyDraft]);

  // Seer investigation submit & reveal modal
  const handleSeerInvestigate = useCallback(() => {
    if (!selectedTargetId) {
      setErrorMsg(t("investigatePlayer") || "Choose a player to investigate.");
      return;
    }
    const targetPlayer = gameState.players.find((p) => p.id === selectedTargetId);
    if (!targetPlayer) return;

    const team = getInvestigativeTeam(targetPlayer);
    setSeerPrivateResult({
      name: targetPlayer.name,
      teamId: team,
      team: team === TEAMS.WEREWOLF ? t("teamWerewolf") : t("teamVillage"),
    });
  }, [selectedTargetId, gameState.players, t]);

  const handleSeerFinish = useCallback(() => {
    setSeerPrivateResult(null);
    submitActionCleanly({
      actionType:
        actionType === ACTION_TYPES.THREE_FACED_CYCLE
          ? ACTION_TYPES.THREE_FACED_CYCLE
          : ACTION_TYPES.SEER_INVESTIGATE,
      targetId: selectedTargetId,
    });
  }, [actionType, submitActionCleanly, selectedTargetId]);

  // Mystic Wolf inspection submit & reveal modal
  const handleMysticInspect = useCallback(() => {
    if (!selectedTargetId) {
      setErrorMsg(t("choosePlayer") || "Choose a player to inspect.");
      return;
    }
    const targetPlayer = gameState.players.find((p) => p.id === selectedTargetId);
    if (!targetPlayer) return;

    setMysticPrivateResult({
      name: targetPlayer.name,
      roleId: targetPlayer.roleId,
    });
  }, [selectedTargetId, gameState.players, t]);

  const handleMysticFinish = useCallback(() => {
    setMysticPrivateResult(null);
    submitActionCleanly({
      actionType: ACTION_TYPES.MYSTIC_INVESTIGATE,
      targetId: selectedTargetId,
    });
  }, [submitActionCleanly, selectedTargetId]);

  // Fox investigation submit & modal
  const handleFoxInvestigate = useCallback(() => {
    if (foxSelection.length !== 3) {
      setErrorMsg(t("foxSelectThree") || "Select three players to investigate.");
      return;
    }
    const hasWolf = foxSelection.some((id) => {
      const p = gameState.players.find((pl) => pl.id === id);
      return p && getFoxVisibleTeam(p) === TEAMS.WEREWOLF;
    });

    setFoxModalResult({
      hasWolf,
      message: hasWolf
        ? t("foxScentDetected") || "A scent was detected! At least one target is a Werewolf. Fox keeps its powers."
        : t("foxNoScent") || "No scent detected. None of these players is a Werewolf. Fox loses its powers!",
    });
  }, [foxSelection, gameState.players, t]);

  const handleFoxFinish = useCallback(() => {
    setFoxModalResult(null);
    submitActionCleanly({
      actionType: ACTION_TYPES.FOX_INVESTIGATE,
      targets: foxSelection,
    });
  }, [submitActionCleanly, foxSelection]);

  // General Action Confirmation
  const handleConfirm = useCallback(() => {
    setErrorMsg(null);

    switch (actionType) {
      case ACTION_TYPES.WEREWOLF_KILL: {
        if (!selectedTargetId) {
          setErrorMsg(
            wolfActionChoice === "infect"
              ? t("chooseInfectTarget") || "Choose a player to infect."
              : t("chooseVictim") || "Choose a player to attack.",
          );
          return;
        }

        if (wolfActionChoice === "infect") {
          const res = submitActionCleanly({
            actionType: ACTION_TYPES.FATHER_WOLF_INFECT,
            targetId: selectedTargetId,
          });
          if (res && !res.success) setErrorMsg(res.error);
        } else {
          const res = submitActionCleanly({
            actionType: ACTION_TYPES.WEREWOLF_KILL,
            targetId: selectedTargetId,
          });
          if (res && !res.success) setErrorMsg(res.error);
        }
        break;
      }

      case ACTION_TYPES.DOCTOR_PROTECT: {
        if (!selectedTargetId) {
          setErrorMsg(t("doctorProtectPrompt") || "Choose a player to protect.");
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.DOCTOR_PROTECT,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.WITCH_ACT: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.WITCH_ACT,
          heal: witchHeal,
          poisonTargetId: witchPoisonId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.CUPID_LINK: {
        if (cupidSelection.length !== 2) {
          setErrorMsg(t("cupidSelectTwo") || "Select exactly two players to bind as Lovers.");
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.CUPID_LINK,
          targets: cupidSelection,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.WILD_CHILD_CHOOSE: {
        if (!selectedTargetId) {
          setErrorMsg(t("wildChildSelectRoleModel") || "Select a living player as your role model.");
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.WILD_CHILD_CHOOSE,
          fatherId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.BEAR_CHECK: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.BEAR_CHECK,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.BLACK_WOLF_SILENCE: {
        if (!selectedTargetId) {
          setErrorMsg(t("blackWolfPrompt") || "Select a player to silence or pass.");
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.BLACK_WOLF_SILENCE,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.PRIEST_HOLY_WATER: {
        if (!selectedTargetId) {
          setErrorMsg(t("priestTarget") || "Select a player for Holy Water or pass.");
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.THREE_FACED_CYCLE: {
        const cyclePersona = persona || (gameState.nightNumber % 3 === 1 ? "doctor" : gameState.nightNumber % 3 === 2 ? "seer" : "witch");
        if (cyclePersona === "doctor") {
          if (!selectedTargetId) {
            setErrorMsg(t("doctorProtectPrompt") || "Select a player to protect.");
            return;
          }
          const res = submitActionCleanly({
            actionType: ACTION_TYPES.THREE_FACED_CYCLE,
            targetId: selectedTargetId,
          });
          if (res && !res.success) setErrorMsg(res.error);
        } else if (cyclePersona === "seer") {
          if (!selectedTargetId) {
            setErrorMsg(t("investigatePlayer") || "Select a player to investigate.");
            return;
          }
          handleSeerInvestigate();
        } else {
          // Witch cycle
          const res = submitActionCleanly({
            actionType: ACTION_TYPES.THREE_FACED_CYCLE,
            heal: witchHeal,
            poisonTargetId: witchPoisonId,
          });
          if (res && !res.success) setErrorMsg(res.error);
        }
        break;
      }

      default: {
        submitActionCleanly({ actionType: ACTION_TYPES.PASS });
        break;
      }
    }
  }, [
    actionType,
    selectedTargetId,
    wolfActionChoice,
    witchHeal,
    witchPoisonId,
    cupidSelection,
    persona,
    gameState.nightNumber,
    submitActionCleanly,
    handleSeerInvestigate,
    t,
  ]);

  const handlePass = useCallback(() => {
    if (actionType === ACTION_TYPES.BLACK_WOLF_SILENCE) {
      submitActionCleanly({ actionType: ACTION_TYPES.BLACK_WOLF_SILENCE, targetId: null });
    } else if (actionType === ACTION_TYPES.WITCH_ACT) {
      submitActionCleanly({ actionType: ACTION_TYPES.WITCH_ACT });
    } else if (actionType === ACTION_TYPES.THREE_FACED_CYCLE && threeFacedPersona === "witch") {
      submitActionCleanly({ actionType: ACTION_TYPES.THREE_FACED_CYCLE });
    } else {
      submitActionCleanly({ actionType: ACTION_TYPES.PASS });
    }
  }, [actionType, threeFacedPersona, submitActionCleanly]);

  // Bear neighbor danger calculation for display
  const renderBearStatus = () => {
    const bearPlayer = gameState.players.find((p) => p.roleId === "bear");
    if (!bearPlayer) return null;
    const bearIndex = gameState.players.findIndex((p) => p.id === bearPlayer.id);
    const N = gameState.players.length;
    const left = gameState.players[(bearIndex - 1 + N) % N];
    const right = gameState.players[(bearIndex + 1) % N];
    const isDanger =
      getActualTeam(left) === TEAMS.WEREWOLF ||
      getActualTeam(right) === TEAMS.WEREWOLF;

    return (
      <View style={styles.section}>
        <GothicCard
          variant={isDanger ? "crimson" : "gold"}
          elevated
          style={styles.bearStatusCard}
        >
          <GothicIcon
            name={isDanger ? "blood" : "shield"}
            size={32}
            color={isDanger ? colors.danger : colors.primary}
            medallion
            variant={isDanger ? "crimson" : "gold"}
          />
          <Text
            style={[
              styles.bearStatusTitle,
              type.card,
              { color: isDanger ? colors.danger : colors.primary, textAlign: "center" },
            ]}
          >
            {isDanger
              ? t("bearGrowls") || "🐻 THE BEAR GROWLS FURIOUSLY!"
              : t("bearCalm") || "🐻 THE BEAR RESTS CALMLY."}
          </Text>
          <Text
            style={[
              styles.bearStatusDesc,
              type.body,
              { color: colors.textPrimary, textAlign: "center" },
            ]}
          >
            {isDanger
              ? t("bearNeighborDanger", { left: left?.name, right: right?.name }) ||
                `Danger is adjacent! At least one neighbor (${left?.name} or ${right?.name}) is a Werewolf.`
              : t("bearNeighborsSafe", { left: left?.name, right: right?.name }) ||
                `Neither adjacent neighbor (${left?.name} or ${right?.name}) is a Werewolf.`}
          </Text>
        </GothicCard>
      </View>
    );
  };

  // Dynamic wake-up prompt
  let promptText = "";
  if (roleId === "werewolf") {
    promptText = t("werewolfWakePrompt") || "Wake up the Werewolf Pack together. They agree on a collective decision.";
  } else if (roleId === "seer") {
    promptText = t("seerWakePrompt") || "Wake up the Seer. The Seer investigates one living player.";
  } else if (roleId === "doctor") {
    promptText = t("doctorWakePrompt") || "Wake up the Doctor. The Doctor chooses one player to protect.";
  } else if (roleId === "witch") {
    promptText = t("witchWakePrompt") || "Wake up the Witch. The Witch may choose ONE potion: Revive, Poison, or Pass.";
  } else if (roleId === "cupid") {
    promptText = t("cupidWakePrompt") || "Wake up Cupid. Cupid chooses two players to bind as Lovers.";
  } else if (roleId === "wildChild") {
    promptText = t("wildChildWakePrompt") || "Wake up the Wild Child. Choose a living player as their role model.";
  } else if (roleId === "bear") {
    promptText = t("bearWakePrompt") || "Check the Bear's instincts. Observe adjacent physical neighbors.";
  } else if (roleId === "fox") {
    promptText = t("foxWakePrompt") || "Wake up the Fox. Investigate three adjacent players.";
  } else if (roleId === "blackWolf") {
    promptText = t("blackWolfWakePrompt") || "Wake up the Black Wolf. Choose a player to silence tomorrow.";
  } else if (roleId === "mysticWolf") {
    promptText = t("mysticWolfWakePrompt") || "Wake up the Mystic Wolf. Inspect a player's exact role card.";
  } else if (roleId === "priest") {
    promptText = t("priestWakePrompt") || "Wake up the Priest. Bless one player with Holy Water.";
  } else {
    promptText = t("wakeRole", { role: role ? localize(role.names) : roleId });
  }

  const lastProtectedId =
    threeFacedPersona === "doctor"
      ? gameState.roleState?.threeFaced?.lastProtectedId
      : gameState.roleState?.doctor?.lastProtectedId;
  const lastSilencedId = gameState.roleState?.blackWolf?.lastSilencedId;
  const witchHealingLeft =
    threeFacedPersona === "witch"
      ? gameState.roleState?.threeFaced?.healingPotions ?? 1
      : gameState.roleState?.witch?.healingPotions ?? 1;
  const witchPoisonLeft =
    threeFacedPersona === "witch"
      ? gameState.roleState?.threeFaced?.poisonPotions ?? 1
      : gameState.roleState?.witch?.poisonPotions ?? 1;
  const foxUsesLeft = gameState.roleState?.fox?.usesRemaining ?? 2;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
    >
      {/* Role Banner */}
      <GothicCard
        variant={isWerewolfRole ? "crimson" : "gold"}
        elevated
        style={styles.roleBanner}
      >
        <View style={[styles.roleBannerRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
          <RoleCard role={role} size="roster" selected showName={true} showFaction={false} />
          <View style={styles.roleTextContainer}>
            <Text
              style={[
                styles.roleName,
                type.card,
                {
                  color: isWerewolfRole ? colors.danger : colors.primary,
                  textAlign: isRTL ? "right" : "left",
                },
              ]}
            >
              {roleId === "werewolf"
                ? (t("werewolfPack") || "WEREWOLF PACK").toUpperCase()
                : role
                  ? localize(role.names).toUpperCase()
                  : roleId.toUpperCase()}
            </Text>
            <Text
              style={[
                styles.stepIndicator,
                type.caption,
                { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              ◈ {t("playerOf", {
                current: gameState.currentNightActionIndex + 1,
                total: gameState.currentNightActions?.length || 1,
              })} ◈
            </Text>
            <Text
              style={[
                styles.phaseIndicator,
                type.caption,
                { color: colors.accent || colors.primary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {currentActionDef.phaseKey === "phase_1"
                ? (t("phaseOneFirstNight") || "Phase I — First Night Only")
                : (t("phaseTwoEveryNight") || "Phase II — Every Night")}
            </Text>
          </View>
        </View>
      </GothicCard>

      {/* Living Wolves Pack Roster (for collective wolf turn) */}
      {roleId === "werewolf" && livingWolves.length > 0 && (
        <View style={[styles.infoBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.danger }]}>
          <GothicIcon name="wolf" size={20} color={colors.danger} medallion variant="crimson" />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoBoxText, type.caption, { color: colors.danger }]}>
              {t("livingPackMembers") || "LIVING PACK MEMBERS"}:
            </Text>
            <Text style={[type.body, { color: colors.textPrimary, fontWeight: "700" }]}>
              {livingWolves.map((w) => w.name).join(", ")}
            </Text>
          </View>
        </View>
      )}

      {/* Prompt Card */}
      <View
        style={[
          styles.promptCard,
          {
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderStrong,
            flexDirection: isRTL ? "row-reverse" : "row",
          },
        ]}
      >
        <GothicIcon
          name="moon"
          size={20}
          color={isWerewolfRole ? colors.danger : colors.primary}
          medallion
          variant={isWerewolfRole ? "crimson" : "gold"}
        />
        <Text
          style={[
            styles.promptText,
            type.body,
            { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
          ]}
        >
          {promptText}
        </Text>
      </View>

      {/* Error Banner */}
      {errorMsg && (
        <View style={styles.errorBanner}>
          <View style={styles.errorRow}>
            <GothicIcon name="skull" size={16} color="#E63946" />
            <Text style={[styles.errorText, type.caption, { color: "#FFFFFF" }]}>
              {errorMsg}
            </Text>
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 1. WEREWOLF PACK COLLECTIVE TURN                             */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.WEREWOLF_KILL && (
        <View style={styles.section}>
          {canInfect && (
            <View style={styles.toggleRowContainer}>
              <Text style={[styles.sectionTitle, { color: colors.primary, textAlign: isRTL ? "right" : "left" }]}>
                {t("packDecision") || "PACK DECISION (CHOOSE ONE)"}
              </Text>
              <View style={[styles.modeToggleRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
                <Pressable
                  onPress={() => handleToggleWolfChoice("kill")}
                  style={[
                    styles.modeToggleBtn,
                    wolfActionChoice === "kill" && {
                      backgroundColor: colors.danger,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      { color: wolfActionChoice === "kill" ? "#FFFFFF" : colors.textSecondary },
                    ]}
                  >
                    ⚔️ {t("killAttack") || "Attack / Kill"}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => handleToggleWolfChoice("infect")}
                  style={[
                    styles.modeToggleBtn,
                    wolfActionChoice === "infect" && {
                      backgroundColor: colors.danger,
                      borderColor: colors.danger,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.modeToggleText,
                      { color: wolfActionChoice === "infect" ? "#FFFFFF" : colors.textSecondary },
                    ]}
                  >
                    🐺 {t("infectTarget") || "Alpha Wolf Infect"}
                  </Text>
                </Pressable>
              </View>
              <Text style={[type.caption, { color: colors.textSecondary, textAlign: isRTL ? "right" : "left" }]}>
                * {t("wolfMutualExclusivityNotice") || "Strict rule: Wolves cannot Kill and Infect in the same night."}
              </Text>
            </View>
          )}

          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="target" size={18} color={colors.danger} />
            <Text style={[styles.sectionTitle, { color: colors.danger }]}>
              {wolfActionChoice === "infect"
                ? (t("selectInfectionTarget") || "SELECT LIVING TARGET TO INFECT").toUpperCase()
                : (t("selectVictim") || "SELECT LIVING VICTIM TO KILL").toUpperCase()}
            </Text>
          </View>

          <View style={styles.playerList}>
            {livingPlayers
              .filter((p) => (wolfActionChoice === "infect" ? !isPlayerWolfTeam(p) : true))
              .map((p) => {
                const isWolf = isPlayerWolfTeam(p);
                const isInfectImmune =
                  wolfActionChoice === "infect" && isOption2MayorImmune(p, gameState);
                return (
                  <SelectablePlayerRow
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    subtitle={
                      isInfectImmune
                        ? `(${t("mayorImmuneToInfection") || "Immune to Infection (Mayor)"})`
                        : isWolf
                          ? `(${t("werewolf") || "Wolf"})`
                          : ""
                    }
                    iconName={isWolf ? "wolf" : "villager"}
                    selected={selectedTargetId === p.id}
                    disabled={isInfectImmune}
                    badgeText={wolfActionChoice === "infect" ? t("infect") || "INFECT" : t("target") || "TARGET"}
                    badgeIcon="skull"
                    variant="crimson"
                    colors={colors}
                    type={type}
                    isRTL={isRTL}
                    onPress={handleSelectTarget}
                  />
                );
              })}
          </View>
        </View>
      )}

      {actionType === ACTION_TYPES.THREE_FACED_CYCLE && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon
              name={threeFacedPersona === "doctor" ? "shield" : threeFacedPersona === "seer" ? "eye" : "potion"}
              size={18}
              color={colors.primary}
            />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("threeFacedTurn", { persona: threeFacedPersonaLabel }) ||
                `THREE-FACED: ${threeFacedPersonaLabel}`}
            </Text>
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 2. WITCH MUTUALLY EXCLUSIVE ACTIONS (AND THREE-FACED WITCH)  */}
      {/* ============================================================ */}
      {isWitchTurn && (
        <View style={styles.section}>
          {/* Werewolf Victim Banner */}
          <View
            style={[
              styles.infoBox,
              {
                backgroundColor: wolfVictim
                  ? colors.selectedCrimsonSurface || colors.surfaceElevated
                  : colors.surfaceVariant,
                borderColor: wolfVictim ? colors.danger : colors.border,
                flexDirection: isRTL ? "row-reverse" : "row",
              },
            ]}
          >
            <GothicIcon
              name="blood"
              size={22}
              color={wolfVictim ? colors.danger : colors.textSecondary}
              medallion
              variant={wolfVictim ? "crimson" : "stone"}
            />
            <Text
              style={[
                styles.infoBoxText,
                type.body,
                { color: colors.textPrimary, textAlign: isRTL ? "right" : "left" },
              ]}
            >
              {wolfVictim
                ? isWitchPartialVictim
                  ? t("witchVictimPartialNotification") ||
                    "The werewolves attacked someone tonight (victim hidden)."
                  : t("witchVictimNotification", { name: wolfVictim.name }) ||
                    `Werewolf Victim Tonight: ${wolfVictim.name}`
                : t("witchNoVictim") || "No player was attacked by Werewolves tonight."}
            </Text>
          </View>

          {/* Rule Reminder */}
          <Text
            style={[
              type.caption,
              { color: colors.accent || colors.primary, textAlign: isRTL ? "right" : "left", marginBottom: 4 },
            ]}
          >
            * {t("witchMutualNotice") || "Choose ONE action tonight: Revive, Poison, or Pass. Both potions cannot be used together."}
          </Text>

          {/* Revive Potion Control */}
          <GothicCard variant="gold" elevated={false} style={styles.potionCard}>
            <View style={[styles.potionRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <GothicIcon name="potion" size={24} color={colors.success} medallion variant="emerald" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.potionTitle, { color: colors.textPrimary }]}>
                  {t("healingPotions") || "Revive Potion"} ({witchHealingLeft} {t("remaining") || "left"})
                </Text>
                {witchHealingLeft > 0 && wolfVictim ? (
                  <Pressable
                    onPress={handleToggleWitchHeal}
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: witchHeal ? colors.success : colors.surfaceVariant,
                        borderWidth: 1,
                        borderColor: witchHeal ? colors.success : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: witchHeal ? "#FFFFFF" : colors.textPrimary,
                        fontWeight: "800",
                      }}
                    >
                      {isWitchPartialVictim
                        ? witchHeal
                          ? `✓ ${t("savingVictimAnonymous") || "Reviving tonight's victim"}`
                          : t("saveVictimAnonymous") || "Revive tonight's victim"
                        : witchHeal
                          ? `✓ ${t("savingVictim") || "Reviving"} ${wolfVictim.name}`
                          : `${t("saveVictim") || "Revive"} ${wolfVictim.name}`}
                    </Text>
                  </Pressable>
                ) : (
                  <Text style={[type.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                    {witchHealingLeft <= 0
                      ? t("noHealingPotions") || "No revive potions remaining."
                      : t("noVictimToSave") || "No victim to revive tonight."}
                  </Text>
                )}
              </View>
            </View>
          </GothicCard>

          {/* Poison Potion Control */}
          <GothicCard variant="crimson" elevated={false} style={styles.potionCard}>
            <View style={[styles.potionRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
              <GothicIcon name="skull" size={24} color={colors.danger} medallion variant="crimson" />
              <View style={{ flex: 1 }}>
                <Text style={[styles.potionTitle, { color: colors.textPrimary }]}>
                  {t("poisonPotions") || "Poison Potion"} ({witchPoisonLeft} {t("remaining") || "left"})
                </Text>
                {witchPoisonLeft > 0 ? (
                  <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
                    {livingPlayers.map((p) => {
                      const isTarget = witchPoisonId === p.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => handleSelectWitchPoison(p.id)}
                          style={[
                            styles.smallPlayerRow,
                            {
                              backgroundColor: isTarget
                                ? colors.selectedCrimsonSurface || colors.surfaceElevated
                                : colors.surfaceVariant,
                              borderColor: isTarget ? colors.danger : colors.border,
                              flexDirection: isRTL ? "row-reverse" : "row",
                            },
                          ]}
                        >
                          <Text
                            style={[
                              type.body,
                              {
                                flex: 1,
                                color: isTarget ? colors.danger : colors.textPrimary,
                                fontWeight: isTarget ? "800" : "500",
                                textAlign: isRTL ? "right" : "left",
                              },
                            ]}
                          >
                            {p.name}
                          </Text>
                          {isTarget && (
                            <Text style={[type.caption, { color: colors.danger, fontWeight: "900" }]}>
                              ☠️ {t("poison") || "POISON"}
                            </Text>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text style={[type.caption, { color: colors.textSecondary, marginTop: 4 }]}>
                    {t("noPoisonPotions") || "No poison potions remaining."}
                  </Text>
                )}
              </View>
            </View>
          </GothicCard>
        </View>
      )}

      {/* ============================================================ */}
      {/* 3. WILD CHILD (Night 1 Only)                                 */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.WILD_CHILD_CHOOSE && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="heart" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("chooseRoleModel") || "SELECT ROLE MODEL (FATHER)"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers
              .filter((p) => !currentActionDef.playerIds?.includes(p.id) && getActualTeam(p) !== TEAMS.WEREWOLF)
              .map((p) => (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  iconName="villager"
                  selected={selectedTargetId === p.id}
                  badgeText={`◈ ${t("roleModel") || "ROLE MODEL"}`}
                  variant="gold"
                  colors={colors}
                  type={type}
                  isRTL={isRTL}
                  onPress={handleSelectTarget}
                />
              ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 4. BEAR (Night 1 Only)                                       */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.BEAR_CHECK && renderBearStatus()}

      {/* ============================================================ */}
      {/* 5. FOX INVESTIGATION                                         */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.FOX_INVESTIGATE && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="eye" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("foxSelectThree") || "SELECT 3 CONSECUTIVE SEATED PLAYERS"} ({foxUsesLeft} {t("usesRemaining") || "uses left"})
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="villager"
                selected={foxSelection.includes(p.id)}
                badgeText={`◈ ${t("selected") || "SELECTED"}`}
                variant="gold"
                colors={colors}
                type={type}
                isRTL={isRTL}
                onPress={toggleFoxPlayer}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 6. BLACK WOLF SILENCE                                        */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.BLACK_WOLF_SILENCE && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="silence" size={18} color={colors.danger} />
            <Text style={[styles.sectionTitle, { color: colors.danger }]}>
              {t("chooseSilenceTarget") || "SELECT PLAYER TO SILENCE TOMORROW"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => {
              const isBlocked = lastSilencedId === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={isBlocked ? `(${t("silencedLastNight") || "Silenced Last Night"})` : ""}
                  iconName="silence"
                  selected={selectedTargetId === p.id}
                  disabled={isBlocked}
                  badgeText={`◈ ${t("silence") || "SILENCE"}`}
                  variant="crimson"
                  colors={colors}
                  type={type}
                  isRTL={isRTL}
                  onPress={handleSelectTarget}
                />
              );
            })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 7. MYSTIC WOLF (Inspect exact role)                          */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.MYSTIC_INVESTIGATE && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="eye" size={18} color={colors.danger} />
            <Text style={[styles.sectionTitle, { color: colors.danger }]}>
              {t("chooseMysticTarget") || "CHOOSE PLAYER TO INSPECT EXACT ROLE"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="eye"
                selected={selectedTargetId === p.id}
                badgeText={`◈ ${t("inspect") || "INSPECT"}`}
                variant="crimson"
                colors={colors}
                type={type}
                isRTL={isRTL}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 8. DOCTOR PROTECT (AND THREE-FACED DOCTOR)                   */}
      {/* ============================================================ */}
      {isDoctorTurn && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="shield" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("chooseProtectedPlayer") || "CHOOSE LIVING PLAYER TO PROTECT"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => {
              const isBlocked = lastProtectedId === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={isBlocked ? `(${t("protectedLastNight") || "Protected Last Night"})` : ""}
                  iconName="shield"
                  selected={selectedTargetId === p.id}
                  disabled={isBlocked}
                  badgeText={`🛡️ ${t("protected") || "PROTECTED"}`}
                  variant="gold"
                  colors={colors}
                  type={type}
                  isRTL={isRTL}
                  onPress={handleSelectTarget}
                />
              );
            })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 9. SEER INVESTIGATE (AND THREE-FACED SEER)                   */}
      {/* ============================================================ */}
      {isSeerTurn && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="eye" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("chooseInvestigatePlayer") || "CHOOSE LIVING PLAYER TO INVESTIGATE"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="eye"
                selected={selectedTargetId === p.id}
                badgeText={`◈ ${t("investigate") || "INVESTIGATE"}`}
                variant="gold"
                colors={colors}
                type={type}
                isRTL={isRTL}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 10. CUPID (Night 1 Only)                                     */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.CUPID_LINK && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="heart" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("chooseTwoLovers") || "CHOOSE TWO PLAYERS TO BIND AS LOVERS"} ({cupidSelection.length}/2)
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="heart"
                selected={cupidSelection.includes(p.id)}
                badgeText={`❤️ ${t("lover") || "LOVER"}`}
                variant="gold"
                colors={colors}
                type={type}
                isRTL={isRTL}
                onPress={toggleCupidPlayer}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 11. PRIEST HOLY WATER                                        */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.PRIEST_HOLY_WATER && (
        <View style={styles.section}>
          <View style={[styles.sectionHeaderRow, { flexDirection: isRTL ? "row-reverse" : "row" }]}>
            <GothicIcon name="cross" size={18} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.primary }]}>
              {t("priestHolyWaterTarget") || "CHOOSE PLAYER FOR HOLY WATER"}
            </Text>
          </View>
          <View style={styles.playerList}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="cross"
                selected={selectedTargetId === p.id}
                badgeText={`◈ ${t("target") || "TARGET"}`}
                variant="gold"
                colors={colors}
                type={type}
                isRTL={isRTL}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* Footer Action Buttons */}
      <View style={styles.footerButtons}>
        {isSeerTurn ? (
          <GameButton
            label={t("investigatePlayer") || "Investigate Player"}
            icon="eye"
            onPress={handleSeerInvestigate}
            variant="gold"
            size="large"
            hasOrnaments
          />
        ) : actionType === ACTION_TYPES.MYSTIC_INVESTIGATE ? (
          <GameButton
            label={t("inspectRole") || "Inspect Exact Role"}
            icon="eye"
            onPress={handleMysticInspect}
            variant="crimson"
            size="large"
            hasOrnaments
          />
        ) : actionType === ACTION_TYPES.FOX_INVESTIGATE ? (
          <GameButton
            label={t("investigateGroup") || "Investigate Group"}
            icon="eye"
            onPress={handleFoxInvestigate}
            variant="gold"
            size="large"
            hasOrnaments
          />
        ) : (
          <GameButton
            label={actionType === ACTION_TYPES.BEAR_CHECK ? t("acknowledge") || "Acknowledge" : t("confirmAction") || "Confirm Decision"}
            onPress={handleConfirm}
            variant={isWerewolfRole ? "crimson" : "gold"}
            size="large"
            hasOrnaments
          />
        )}

        {(isWitchTurn ||
          isDoctorTurn ||
          actionType === ACTION_TYPES.PRIEST_HOLY_WATER ||
          actionType === ACTION_TYPES.BLACK_WOLF_SILENCE ||
          actionType === ACTION_TYPES.FOX_INVESTIGATE) && (
          <GameButton
            label={t("passAction") || "Pass / Skip"}
            variant="iron"
            size="regular"
            onPress={handlePass}
          />
        )}

        {onReturnToHall && (
          <GameButton
            label={t("returnToHall") || "Narrator Hall"}
            variant="parchment"
            size="regular"
            icon="castle"
            onPress={handleReturnToHall}
          />
        )}
      </View>

      {/* MODAL: SEER PRIVATE REVEAL */}
      <Modal
        visible={!!seerPrivateResult}
        transparent
        animationType="fade"
        onRequestClose={handleSeerFinish}
      >
        <View style={styles.modalOverlay}>
          {seerPrivateResult && (
            <SeerResultCard
              targetName={seerPrivateResult.name}
              resultTeam={seerPrivateResult.teamId}
              footer={
                <GameButton
                  label={t("closePrivateResult") || "Confirm and Continue"}
                  onPress={handleSeerFinish}
                  variant={seerPrivateResult.teamId === TEAMS.WEREWOLF ? "crimson" : "gold"}
                  size="large"
                  hasOrnaments
                  style={{ marginTop: spacing.sm }}
                />
              }
            />
          )}
        </View>
      </Modal>

      {/* MODAL: MYSTIC WOLF EXACT ROLE REVEAL */}
      <Modal
        visible={!!mysticPrivateResult}
        transparent
        animationType="fade"
        onRequestClose={handleMysticFinish}
      >
        <View style={styles.modalOverlay}>
          <GothicCard variant="crimson" elevated style={styles.modalCard}>
            <View style={styles.modalIconWrap}>
              <RoleCard
                role={getRoleById(mysticPrivateResult?.roleId)}
                size="compact"
                selected
                showName={true}
              />
            </View>
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.danger, textAlign: "center" },
              ]}
            >
              ◈ {t("mysticVision") || "MYSTIC WOLF VISION"} ◈
            </Text>
            <Text
              style={[
                styles.modalBody,
                type.body,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {mysticPrivateResult
                ? `${mysticPrivateResult.name} holds the role: ${
                    getRoleById(mysticPrivateResult.roleId)
                      ? localize(getRoleById(mysticPrivateResult.roleId).names)
                      : mysticPrivateResult.roleId
                  }`
                : ""}
            </Text>
            <GameButton
              label={t("closePrivateResult") || "Confirm and Continue"}
              onPress={handleMysticFinish}
              variant="crimson"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.md }}
            />
          </GothicCard>
        </View>
      </Modal>

      {/* MODAL: FOX RESULT */}
      <Modal
        visible={!!foxModalResult}
        transparent
        animationType="fade"
        onRequestClose={handleFoxFinish}
      >
        <View style={styles.modalOverlay}>
          <GothicCard
            variant={foxModalResult?.hasWolf ? "gold" : "stone"}
            elevated
            style={styles.modalCard}
          >
            <View style={styles.modalIconWrap}>
              <GothicIcon
                name={foxModalResult?.hasWolf ? "wolf" : "shield"}
                size={36}
                color={foxModalResult?.hasWolf ? colors.primary : colors.textSecondary}
              />
            </View>
            <Text
              style={[
                styles.modalTitle,
                type.card,
                { color: colors.primary, textAlign: "center" },
              ]}
            >
              ◈ {t("foxResult") || "FOX SCENT REPORT"} ◈
            </Text>
            <Text
              style={[
                styles.modalBody,
                type.body,
                { color: colors.textPrimary, textAlign: "center" },
              ]}
            >
              {foxModalResult?.message}
            </Text>
            <GameButton
              label={t("closePrivateResult") || "Confirm and Continue"}
              onPress={handleFoxFinish}
              variant="gold"
              size="large"
              hasOrnaments
              style={{ marginTop: spacing.md }}
            />
          </GothicCard>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  phaseIndicator: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.8,
    marginTop: 2,
  },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  roleBanner: {
    padding: spacing.md,
  },
  roleBannerRow: {
    alignItems: "center",
    gap: spacing.md,
  },
  roleTextContainer: { flex: 1 },
  roleName: { fontSize: 20, fontWeight: "900", letterSpacing: 1 },
  stepIndicator: { fontWeight: "700", marginTop: 2, letterSpacing: 1 },
  promptCard: {
    alignItems: "center",
    gap: spacing.md,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  promptText: { flex: 1, lineHeight: 22, fontWeight: "600" },
  errorBanner: {
    padding: spacing.sm,
    backgroundColor: "#281519",
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "#E63946",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xs,
  },
  section: { gap: spacing.sm },
  sectionHeaderRow: {
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  sectionTitle: { fontSize: 14, fontWeight: "900", letterSpacing: 1.1 },
  playerList: { gap: spacing.xs },
  playerCard: {
    minHeight: 52,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: "center",
    gap: spacing.sm,
  },
  playerName: { flex: 1, fontWeight: "700" },
  selectedIndicatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  infoBox: {
    alignItems: "center",
    gap: spacing.sm,
    borderWidth: gothicBorders.beveled,
    borderRadius: gothicBorders.radii.subtle,
    padding: spacing.md,
  },
  infoBoxText: { flex: 1, fontWeight: "700" },
  toggleRowContainer: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  modeToggleRow: {
    flexDirection: "row",
    gap: spacing.xs,
    marginTop: 4,
  },
  modeToggleBtn: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
    borderColor: "#552020",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.3)",
  },
  modeToggleText: {
    fontWeight: "800",
    fontSize: 13,
  },
  potionCard: {
    padding: spacing.md,
  },
  potionRow: {
    alignItems: "flex-start",
    gap: spacing.md,
  },
  potionTitle: { fontSize: 16, fontWeight: "800" },
  toggleBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: gothicBorders.radii.subtle,
    alignItems: "center",
  },
  smallPlayerRow: {
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: gothicBorders.radii.subtle,
    borderWidth: 1,
  },
  bearStatusCard: {
    alignItems: "center",
    padding: spacing.lg,
    gap: spacing.sm,
  },
  bearStatusTitle: {
    fontSize: 18,
    fontWeight: "900",
    letterSpacing: 1,
  },
  bearStatusDesc: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
  },
  footerButtons: { gap: spacing.sm, marginTop: spacing.md },
  errorText: { fontWeight: "700", textAlign: "center" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: spacing.lg,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    padding: spacing.xl,
    gap: spacing.md,
  },
  modalIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  modalTitle: { fontSize: 20, fontWeight: "900", letterSpacing: 1.2 },
  modalBody: { fontSize: 17, fontWeight: "700", lineHeight: 26 },
});
