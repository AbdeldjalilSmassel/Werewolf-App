import React, { memo, useCallback, useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
} from "react-native";
import { useStorybookTheme, STORYBOOK_MODES } from "../../theme";
import { useI18n } from "../../i18n";
import { ACTION_TYPES, TEAMS } from "../../game/engine/constants";
import { getRoleById } from "../../data/roles";
import {
  getInvestigativeTeam,
  getSeerVisibleTeam,
  getFoxVisibleTeam,
  getDetectiveVisibleFaction,
  getMysticVisibleRole,
  getActualTeam,
  isPlayerWolfTeam,
  getPendingWerewolfAttack,
} from "../../game/engine/roleRegistry";
import { isOption2MayorImmune } from "../../game/engine/PlayerStatusSystem";
import { ORNAMENTS, StorybookIcon } from "../../assets";
import {
  SealButton,
  StatusChip,
  Banner,
  OrnamentDivider,
} from "../../components/storybook";
import RoleCard from "../../components/RoleCard";
import SeerResultCard from "../../components/SeerResultCard";

const { CornerFlourish } = ORNAMENTS;

const SelectablePlayerRow = memo(function SelectablePlayerRow({
  id,
  name,
  subtitle,
  iconName = "users",
  selected = false,
  disabled = false,
  badgeText,
  badgeIcon,
  variant = "crimson",
  storybook,
  onPress,
}) {
  const {
    colors,
    spacing,
    radii,
    borders,
    type,
    rowDirection,
    textAlign,
  } = storybook;
  const isCrimson = variant === "crimson";
  const activeTone = isCrimson
    ? colors.factions.werewolfDanger
    : colors.factions.village;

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
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.playerCard,
        {
          flexDirection: rowDirection,
          minHeight: spacing.touchMin + 8,
          backgroundColor: selected
            ? activeTone.bg
            : pressed
            ? colors.surfacePressed
            : colors.surfaceElevated,
          borderColor: selected ? activeTone.border : colors.border,
          borderWidth: selected ? borders.medium : borders.hairline,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
          paddingVertical: spacing.sm + 2,
          gap: spacing.sm,
          opacity: disabled ? 0.42 : 1,
        },
      ]}
    >
      <StorybookIcon
        name={iconName}
        size={18}
        color={selected ? activeTone.text : colors.inkMuted}
      />
      <Text
        style={[
          selected ? type.cardTitle : type.bodyStrong,
          styles.playerName,
          {
            color: selected ? activeTone.text : colors.inkPrimary,
            textAlign,
          },
        ]}
      >
        {name} {subtitle ? subtitle : ""}
      </Text>
      {selected && Boolean(badgeText) && (
        <StatusChip
          label={badgeText}
          tone={isCrimson ? "danger" : "village"}
          icon={badgeIcon}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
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
  const storybook = useStorybookTheme(STORYBOOK_MODES.NIGHT);
  const {
    colors,
    spacing,
    radii,
    borders,
    elevation,
    type,
    rowDirection,
    textAlign,
  } = storybook;
  const { t, localize } = useI18n();

  const { roleId, actionType, persona } = currentActionDef;
  const role = getRoleById(roleId);
  const isWerewolfRole =
    role?.category === "werewolf" ||
    role?.category === "werewolves" ||
    role?.faction === "werewolves" ||
    roleId === "werewolf" ||
    roleId === "blackWolf" ||
    roleId === "mysticWolf" ||
    roleId === "fallenAngel" ||
    roleId === "whiteWolf";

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
    actionType === ACTION_TYPES.DOCTOR_PROTECT ||
    threeFacedPersona === "doctor";
  const isSeerTurn =
    actionType === ACTION_TYPES.SEER_INVESTIGATE ||
    threeFacedPersona === "seer";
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
  const [detectiveSelection, setDetectiveSelection] = useState([]);
  const [detectiveModalResult, setDetectiveModalResult] = useState(null);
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
    if (
      hasDirtyDraftRef.current &&
      onDraftChangeRef.current &&
      draftStateRef.current
    ) {
      hasDirtyDraftRef.current = false;
      onDraftChangeRef.current(draftStateRef.current);
    }
    if (onReturnToHallRef.current) {
      onReturnToHallRef.current();
    }
  }, []);

  // Unmount-only cleanup: clear pending timer and flush unsaved dirty drafts
  useEffect(() => {
    return () => {
      if (draftTimerRef.current) {
        clearTimeout(draftTimerRef.current);
        draftTimerRef.current = null;
      }
      if (
        hasDirtyDraftRef.current &&
        onDraftChangeRef.current &&
        draftStateRef.current
      ) {
        hasDirtyDraftRef.current = false;
        onDraftChangeRef.current(draftStateRef.current);
      }
    };
  }, []);

  const handleSelectTarget = useCallback(
    (targetId) => {
      setErrorMsg(null);
      setSelectedTargetId((prev) => {
        const nextId = prev === targetId ? null : targetId;
        notifyDraft({ selectedTargetId: nextId });
        return nextId;
      });
    },
    [notifyDraft],
  );

  const handleToggleWolfChoice = useCallback(
    (choice) => {
      setWolfActionChoice((prevChoice) => {
        if (choice === prevChoice) return prevChoice;
        setErrorMsg(null);
        setSelectedTargetId(null);
        notifyDraft({ wolfActionChoice: choice, selectedTargetId: null });
        return choice;
      });
    },
    [notifyDraft],
  );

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

  const handleSelectWitchPoison = useCallback(
    (targetId) => {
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
    },
    [notifyDraft],
  );

  const toggleCupidPlayer = useCallback(
    (playerId) => {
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
    },
    [notifyDraft],
  );

  const toggleFoxPlayer = useCallback(
    (playerId) => {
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
    },
    [notifyDraft],
  );

  const handleSeerInvestigate = useCallback(() => {
    if (!selectedTargetId) {
      setErrorMsg(t("investigatePlayer") || "Choose a player to investigate.");
      return;
    }
    const targetPlayer = gameState.players.find(
      (p) => p.id === selectedTargetId,
    );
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

  const handleMysticInspect = useCallback(() => {
    if (!selectedTargetId) {
      setErrorMsg(t("choosePlayer") || "Choose a player to inspect.");
      return;
    }
    const targetPlayer = gameState.players.find(
      (p) => p.id === selectedTargetId,
    );
    if (!targetPlayer) return;

    setMysticPrivateResult({
      name: targetPlayer.name,
      roleId: getMysticVisibleRole(targetPlayer),
    });
  }, [selectedTargetId, gameState.players, t]);

  const handleMysticFinish = useCallback(() => {
    setMysticPrivateResult(null);
    submitActionCleanly({
      actionType: ACTION_TYPES.MYSTIC_INVESTIGATE,
      targetId: selectedTargetId,
    });
  }, [submitActionCleanly, selectedTargetId]);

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
        ? t("foxScentDetected") ||
          "A scent was detected! At least one target is a Werewolf. Fox keeps its powers."
        : t("foxNoScent") ||
          "No scent detected. None of these players is a Werewolf. Fox loses its powers!",
    });
  }, [foxSelection, gameState.players, t]);

  const handleFoxFinish = useCallback(() => {
    setFoxModalResult(null);
    submitActionCleanly({
      actionType: ACTION_TYPES.FOX_INVESTIGATE,
      targets: foxSelection,
    });
  }, [submitActionCleanly, foxSelection]);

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
          setErrorMsg(
            t("cupidSelectTwo") || "Select exactly two players to bind as Lovers.",
          );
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
          setErrorMsg(
            t("wildChildSelectRoleModel") ||
              "Select a living player as your role model.",
          );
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
          setErrorMsg(
            t("blackWolfPrompt") || "Select a player to silence or pass.",
          );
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
          setErrorMsg(
            t("priestTarget") || "Select a player for Holy Water or pass.",
          );
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.PRIEST_HOLY_WATER,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.THIEF_STEAL: {
        if (!selectedTargetId) {
          setErrorMsg(t("thiefSelectTarget"));
          return;
        }
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.THIEF_STEAL,
          targetId: selectedTargetId,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.GUARDIAN_ANGEL_SHIELD: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.GUARDIAN_ANGEL_SHIELD,
          targetId: selectedTargetId || null,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.FALLEN_ANGEL_CURSE: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.FALLEN_ANGEL_CURSE,
          targetId: selectedTargetId || null,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.WHITE_WOLF_KILL: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.WHITE_WOLF_KILL,
          targetId: selectedTargetId || null,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.RAVEN_CURSE: {
        const res = submitActionCleanly({
          actionType: ACTION_TYPES.RAVEN_CURSE,
          targetId: selectedTargetId || null,
        });
        if (res && !res.success) setErrorMsg(res.error);
        break;
      }

      case ACTION_TYPES.THREE_FACED_CYCLE: {
        const cyclePersona =
          persona ||
          (gameState.nightNumber % 3 === 1
            ? "doctor"
            : gameState.nightNumber % 3 === 2
            ? "seer"
            : "witch");
        if (cyclePersona === "doctor") {
          if (!selectedTargetId) {
            setErrorMsg(
              t("doctorProtectPrompt") || "Select a player to protect.",
            );
            return;
          }
          const res = submitActionCleanly({
            actionType: ACTION_TYPES.THREE_FACED_CYCLE,
            targetId: selectedTargetId,
          });
          if (res && !res.success) setErrorMsg(res.error);
        } else if (cyclePersona === "seer") {
          if (!selectedTargetId) {
            setErrorMsg(
              t("investigatePlayer") || "Select a player to investigate.",
            );
            return;
          }
          handleSeerInvestigate();
        } else {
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
      submitActionCleanly({
        actionType: ACTION_TYPES.BLACK_WOLF_SILENCE,
        targetId: null,
      });
    } else if (actionType === ACTION_TYPES.WITCH_ACT) {
      submitActionCleanly({ actionType: ACTION_TYPES.WITCH_ACT });
    } else if (
      actionType === ACTION_TYPES.THREE_FACED_CYCLE &&
      threeFacedPersona === "witch"
    ) {
      submitActionCleanly({ actionType: ACTION_TYPES.THREE_FACED_CYCLE });
    } else {
      submitActionCleanly({ actionType: ACTION_TYPES.PASS });
    }
  }, [actionType, threeFacedPersona, submitActionCleanly]);

  const renderBearStatus = () => {
    const bearPlayer = gameState.players.find((p) => p.roleId === "bear");
    if (!bearPlayer) return null;
    const bearIndex = gameState.players.findIndex((p) => p.id === bearPlayer.id);
    const N = gameState.players.length;
    const left = gameState.players[(bearIndex - 1 + N) % N];
    const right = gameState.players[(bearIndex + 1) % N];
    const isDanger =
      getSeerVisibleTeam(left) === TEAMS.WEREWOLF ||
      getSeerVisibleTeam(right) === TEAMS.WEREWOLF;
    const tone = isDanger
      ? colors.factions.werewolfDanger
      : colors.semantic.success;

    return (
      <View
        style={[
          styles.bearStatusCard,          {
            backgroundColor: tone.bg,
            borderColor: tone.border,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            padding: spacing.lg,
            gap: spacing.sm,
          },
        ]}
      >
        <View
          style={[
            styles.roundMedallion,
            {
              backgroundColor: colors.surface,
              borderColor: tone.border,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon
            name={isDanger ? "paw" : "shield"}
            size={22}
            color={tone.text}
          />
        </View>
        <Text style={[type.section, styles.centered, { color: tone.text }]}>
          {isDanger
            ? t("bearGrowls") || "The Bear growls!"
            : t("bearCalm") || "The Bear rests calmly."}
        </Text>
        <Text style={[type.body, styles.centered, { color: colors.inkPrimary }]}>
          {isDanger
            ? t("bearNeighborDanger", { left: left?.name, right: right?.name }) ||
              `Danger is adjacent! At least one neighbor (${left?.name} or ${right?.name}) is a Werewolf.`
            : t("bearNeighborsSafe", { left: left?.name, right: right?.name }) ||
              `Neither adjacent neighbor (${left?.name} or ${right?.name}) is a Werewolf.`}
        </Text>
      </View>
    );
  };

  let promptText = "";
  if (roleId === "werewolf") {
    promptText =
      t("werewolfWakePrompt") ||
      "Wake up the Werewolf Pack together. They agree on a collective decision.";
  } else if (roleId === "seer") {
    promptText =
      t("seerWakePrompt") ||
      "Wake up the Seer. The Seer investigates one living player.";
  } else if (roleId === "doctor") {
    promptText =
      t("doctorWakePrompt") ||
      "Wake up the Doctor. The Doctor chooses one player to protect.";
  } else if (roleId === "witch") {
    promptText =
      t("witchWakePrompt") ||
      "Wake up the Witch. The Witch may choose ONE potion: Revive, Poison, or Pass.";
  } else if (roleId === "cupid") {
    promptText =
      t("cupidWakePrompt") ||
      "Wake up Cupid. Cupid chooses two players to bind as Lovers.";
  } else if (roleId === "wildChild") {
    promptText =
      t("wildChildWakePrompt") ||
      "Wake up the Wild Child. Choose a living player as their role model.";
  } else if (roleId === "bear") {
    promptText =
      t("bearWakePrompt") ||
      "Check the Bear's instincts. Observe adjacent physical neighbors.";
  } else if (roleId === "fox") {
    promptText =
      t("foxWakePrompt") ||
      "Wake up the Fox. Investigate three adjacent players.";
  } else if (roleId === "blackWolf") {
    promptText =
      t("blackWolfWakePrompt") ||
      "Wake up the Black Wolf. Choose a player to silence tomorrow.";
  } else if (roleId === "mysticWolf") {
    promptText =
      t("mysticWolfWakePrompt") ||
      "Wake up the Mystic Wolf. Inspect a player's exact role card.";
  } else if (roleId === "priest") {
    promptText =
      t("priestWakePrompt") ||
      "Wake up the Priest. Bless one player with Holy Water.";
  } else if (roleId === "raven") {
    promptText =
      t("ravenWakePrompt") ||
      "Wake up the Raven. Choose one living player to mark with +2 extra votes for tomorrow.";
  } else if (roleId === "detective") {
    promptText = t("detectiveWakePrompt");
  } else if (roleId === "thief") {
    promptText = t("thiefWakePrompt");
  } else if (roleId === "guardianAngel") {
    promptText = t("guardianAngelWakePrompt");
  } else if (roleId === "fallenAngel") {
    promptText = t("fallenAngelWakePrompt");
  } else if (roleId === "whiteWolf") {
    promptText = t("whiteWolfWakePrompt");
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

  const roleAccent = isWerewolfRole
    ? colors.factions.werewolfDanger
    : colors.factions.village;

  return (
    <ScrollView
      style={styles.scrollView}
      contentContainerStyle={{
        paddingHorizontal: spacing.lg,
        paddingTop: spacing.sm,
        paddingBottom: spacing.xxl,
        gap: spacing.md,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Role Header Plate */}
      <View
        style={[
          styles.roleBanner,          {
            backgroundColor: colors.surface,
            borderColor: roleAccent.border,
            borderWidth: borders.medium,
            borderRadius: radii.lg,
            padding: spacing.md,
          },
        ]}
      >
        <View pointerEvents="none" style={styles.cornerTL}>
          <CornerFlourish color={colors.goldLeaf} size={14} position="tl" />
        </View>
        <View pointerEvents="none" style={styles.cornerTR}>
          <CornerFlourish color={colors.goldLeaf} size={14} position="tr" />
        </View>

        <View
          style={[
            styles.roleBannerRow,
            { flexDirection: rowDirection, gap: spacing.md },
          ]}
        >
          <RoleCard
            role={role}
            size="roster"
            selected
            showName={true}
            showFaction={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={styles.roleTextContainer}>
            <Text
              style={[
                type.section,
                { color: roleAccent.text, textAlign },
              ]}
            >
              {roleId === "werewolf"
                ? t("werewolfPack") || "Werewolf Pack"
                : `${role ? localize(role.names) : roleId}${currentActionDef.actorName ? ` — ${currentActionDef.actorName}` : ""}`}
            </Text>
            <Text
              style={[
                type.caption,
                { color: colors.inkSecondary, textAlign, marginTop: 2 },
              ]}
            >
              {t("playerOf", {
                current: gameState.currentNightActionIndex + 1,
                total: gameState.currentNightActions?.length || 1,
              })}
            </Text>
            <View style={{ marginTop: spacing.xs }}>
              <StatusChip
                label={
                  currentActionDef.phaseKey === "phase_1"
                    ? t("phaseOneFirstNight") || "Phase I — First Night Only"
                    : t("phaseTwoEveryNight") || "Phase II — Every Night"
                }
                tone={isWerewolfRole ? "danger" : "village"}
                icon="moon"
                pageMode={STORYBOOK_MODES.NIGHT}
              />
            </View>
          </View>
        </View>
      </View>

      {/* Living Wolves Pack Roster */}
      {isWerewolfRole && livingWolves.length > 0 && (
        <View
          style={[
            styles.infoBox,
            {
              flexDirection: rowDirection,
              backgroundColor: colors.factions.werewolfDanger.bg,
              borderColor: colors.factions.werewolfDanger.border,
              borderWidth: borders.hairline,
              borderRadius: radii.md,
              padding: spacing.md,
              gap: spacing.sm,
            },
          ]}
        >
          <StorybookIcon
            name="wolf"
            size={20}
            color={colors.factions.werewolfDanger.text}
          />
          <View style={styles.flexOne}>
            <Text
              style={[
                type.kicker,
                { color: colors.factions.werewolfDanger.text, textAlign },
              ]}
            >
              {t("livingPackMembers") || "Living Pack Members"}
            </Text>
            <Text
              style={[
                type.bodyStrong,
                { color: colors.inkPrimary, textAlign, marginTop: 2 },
              ]}
            >
              {livingWolves.map((w) => w.name).join(", ")}
            </Text>
          </View>
        </View>
      )}

      {/* Narrator Prompt Card */}
      <View
        style={[
          styles.promptCard,
          {
            flexDirection: rowDirection,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.borderStrong,
            borderWidth: borders.hairline,
            borderRadius: radii.md,
            padding: spacing.md,
            gap: spacing.sm + 2,
          },
        ]}
      >
        <View
          style={[
            styles.smallMedallion,
            {
              backgroundColor: roleAccent.bg,
              borderColor: roleAccent.border,
              borderWidth: borders.hairline,
            },
          ]}
        >
          <StorybookIcon name="moon" size={16} color={roleAccent.text} />
        </View>
        <Text
          style={[
            type.bodyStrong,
            styles.flexOne,
            { color: colors.inkPrimary, textAlign },
          ]}
        >
          {promptText}
        </Text>
      </View>

      {/* Error Banner */}
      {Boolean(errorMsg) && (
        <Banner
          variant="error"
          message={errorMsg}
          tornEdge={false}
          pageMode={STORYBOOK_MODES.NIGHT}
        />
      )}

      {/* ============================================================ */}
      {/* 1. WEREWOLF PACK COLLECTIVE TURN                             */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.WEREWOLF_KILL && (
        <View style={{ gap: spacing.sm }}>
          {canInfect && (
            <View style={{ gap: spacing.xs }}>
              <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
                {t("packDecision") || "Pack Decision (Choose One)"}
              </Text>
              <View
                style={[
                  styles.modeToggleRow,
                  { flexDirection: rowDirection, gap: spacing.sm },
                ]}
              >
                <Pressable
                  onPress={() => handleToggleWolfChoice("kill")}
                  accessibilityRole="button"
                  accessibilityState={{ selected: wolfActionChoice === "kill" }}
                  style={[
                    styles.modeToggleBtn,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.md,
                      borderWidth:
                        wolfActionChoice === "kill"
                          ? borders.medium
                          : borders.hairline,
                      borderColor:
                        wolfActionChoice === "kill"
                          ? colors.waxBorder
                          : colors.borderStrong,
                      backgroundColor:
                        wolfActionChoice === "kill"
                          ? colors.waxPrimary
                          : colors.surfaceElevated,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="swords"
                    size={15}
                    color={
                      wolfActionChoice === "kill"
                        ? colors.onWax
                        : colors.inkSecondary
                    }
                  />
                  <Text
                    style={[
                      type.button,
                      {
                        color:
                          wolfActionChoice === "kill"
                            ? colors.onWax
                            : colors.inkSecondary,
                      },
                    ]}
                  >
                    {t("killAttack") || "Attack / Kill"}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleToggleWolfChoice("infect")}
                  accessibilityRole="button"
                  accessibilityState={{
                    selected: wolfActionChoice === "infect",
                  }}
                  style={[
                    styles.modeToggleBtn,
                    {
                      flexDirection: rowDirection,
                      minHeight: spacing.touchMin,
                      borderRadius: radii.md,
                      borderWidth:
                        wolfActionChoice === "infect"
                          ? borders.medium
                          : borders.hairline,
                      borderColor:
                        wolfActionChoice === "infect"
                          ? colors.waxBorder
                          : colors.borderStrong,
                      backgroundColor:
                        wolfActionChoice === "infect"
                          ? colors.waxPrimary
                          : colors.surfaceElevated,
                      gap: spacing.xs,
                    },
                  ]}
                >
                  <StorybookIcon
                    name="wolf"
                    size={15}
                    color={
                      wolfActionChoice === "infect"
                        ? colors.onWax
                        : colors.inkSecondary
                    }
                  />
                  <Text
                    style={[
                      type.button,
                      {
                        color:
                          wolfActionChoice === "infect"
                            ? colors.onWax
                            : colors.inkSecondary,
                      },
                    ]}
                  >
                    {t("infectTarget") || "Alpha Wolf Infect"}
                  </Text>
                </Pressable>
              </View>
              <Text style={[type.caption, { color: colors.inkSecondary, textAlign }]}>
                {t("wolfMutualExclusivityNotice") ||
                  "Strict rule: Wolves cannot Kill and Infect in the same night."}
              </Text>
            </View>
          )}

          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon
              name="paw"
              size={16}
              color={colors.factions.werewolfDanger.text}
            />
            <Text
              style={[
                type.kicker,
                { color: colors.factions.werewolfDanger.text, textAlign },
              ]}
            >
              {wolfActionChoice === "infect"
                ? t("selectInfectionTarget") || "Select living target to infect"
                : t("selectVictim") || "Select living victim to kill"}
            </Text>
          </View>

          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers
              .filter((p) =>
                wolfActionChoice === "infect" ? !isPlayerWolfTeam(p) : true,
              )
              .map((p) => {
                const isWolf = isPlayerWolfTeam(p);
                const isInfectImmune =
                  wolfActionChoice === "infect" &&
                  isOption2MayorImmune(p, gameState);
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
                    iconName={isWolf ? "wolf" : "users"}
                    selected={selectedTargetId === p.id}
                    disabled={isInfectImmune}
                    badgeText={
                      wolfActionChoice === "infect"
                        ? t("infect") || "Infect"
                        : t("target") || "Target"
                    }
                    badgeIcon="paw"
                    variant="crimson"
                    storybook={storybook}
                    onPress={handleSelectTarget}
                  />
                );
              })}
          </View>
        </View>
      )}

      {actionType === ACTION_TYPES.THREE_FACED_CYCLE && (
        <View
          style={[
            styles.sectionHeaderRow,
            { flexDirection: rowDirection, gap: spacing.xs + 2 },
          ]}
        >
          <StorybookIcon
            name={
              threeFacedPersona === "doctor"
                ? "shield"
                : threeFacedPersona === "seer"
                ? "eye"
                : "potion"
            }
            size={16}
            color={colors.goldInk}
          />
          <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
            {t("threeFacedTurn", { persona: threeFacedPersonaLabel }) ||
              `Three-Faced: ${threeFacedPersonaLabel}`}
          </Text>
        </View>
      )}

      {/* ============================================================ */}
      {/* 2. WITCH MUTUALLY EXCLUSIVE ACTIONS (AND THREE-FACED WITCH)  */}
      {/* ============================================================ */}
      {isWitchTurn && (
        <View style={{ gap: spacing.md }}>
          <Banner
            variant={wolfVictim ? "error" : "info"}
            message={
              wolfVictim
                ? isWitchPartialVictim
                  ? t("witchVictimPartialNotification") ||
                    "The werewolves attacked someone tonight (victim hidden)."
                  : t("witchVictimNotification", { name: wolfVictim.name }) ||
                    `Werewolf Victim Tonight: ${wolfVictim.name}`
                : t("witchNoVictim") ||
                  "No player was attacked by Werewolves tonight."
            }
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />

          {Boolean(wolfVictim && pendingWolfAttack?.isCursed) && (
            <Banner
              variant="warning"
              message={t("witchVictimCursedWarning")}
              tornEdge={false}
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          )}

          <Text style={[type.caption, { color: colors.goldInk, textAlign }]}>
            {t("witchMutualNotice") ||
              "Choose ONE action tonight: Revive, Poison, or Pass. Both potions cannot be used together."}
          </Text>

          {/* Revive Potion Control */}
          <View
            style={[
              styles.potionCard,              {
                backgroundColor: colors.surface,
                borderColor: colors.semantic.success.border,
                borderWidth: borders.hairline,
                borderRadius: radii.lg,
                padding: spacing.md,
              },
            ]}
          >
            <View
              style={[
                styles.potionRow,
                { flexDirection: rowDirection, gap: spacing.md },
              ]}
            >
              <View
                style={[
                  styles.smallMedallion,
                  {
                    backgroundColor: colors.semantic.success.bg,
                    borderColor: colors.semantic.success.border,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                <StorybookIcon
                  name="potion"
                  size={18}
                  color={colors.semantic.success.icon}
                />
              </View>
              <View style={styles.flexOne}>
                <Text
                  style={[
                    type.cardTitle,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {t("healingPotions") || "Revive Potion"} ({witchHealingLeft}{" "}
                  {t("remaining") || "left"})
                </Text>
                {witchHealingLeft > 0 && wolfVictim ? (
                  <Pressable
                    onPress={handleToggleWitchHeal}
                    accessibilityRole="button"
                    accessibilityState={{ selected: witchHeal }}
                    style={[
                      styles.toggleBtn,
                      {
                        flexDirection: rowDirection,
                        minHeight: spacing.touchMin,
                        backgroundColor: witchHeal
                          ? colors.semantic.success.bg
                          : colors.surfaceElevated,
                        borderColor: witchHeal
                          ? colors.semantic.success.border
                          : colors.borderStrong,
                        borderWidth: witchHeal ? borders.medium : borders.hairline,
                        borderRadius: radii.md,
                        marginTop: spacing.sm,
                        paddingVertical: spacing.sm,
                        paddingHorizontal: spacing.md,
                        gap: spacing.xs + 2,
                      },
                    ]}
                  >
                    {witchHeal && (
                      <StorybookIcon
                        name="check"
                        size={16}
                        color={colors.semantic.success.text}
                      />
                    )}
                    <Text
                      style={[
                        type.button,
                        {
                          color: witchHeal
                            ? colors.semantic.success.text
                            : colors.inkPrimary,
                        },
                      ]}
                    >
                      {isWitchPartialVictim
                        ? witchHeal
                          ? t("savingVictimAnonymous") ||
                            "Reviving tonight's victim"
                          : t("saveVictimAnonymous") ||
                            "Revive tonight's victim"
                        : witchHeal
                        ? `${t("savingVictim") || "Reviving"} ${wolfVictim.name}`
                        : `${t("saveVictim") || "Revive"} ${wolfVictim.name}`}
                    </Text>
                  </Pressable>
                ) : (
                  <Text
                    style={[
                      type.caption,
                      {
                        color: colors.inkSecondary,
                        textAlign,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    {witchHealingLeft <= 0
                      ? t("noHealingPotions") || "No revive potions remaining."
                      : t("noVictimToSave") || "No victim to revive tonight."}
                  </Text>
                )}
              </View>
            </View>
          </View>

          {/* Poison Potion Control */}
          <View
            style={[
              styles.potionCard,              {
                backgroundColor: colors.surface,
                borderColor: colors.factions.werewolfDanger.border,
                borderWidth: borders.hairline,
                borderRadius: radii.lg,
                padding: spacing.md,
              },
            ]}
          >
            <View
              style={[
                styles.potionRow,
                { flexDirection: rowDirection, gap: spacing.md },
              ]}
            >
              <View
                style={[
                  styles.smallMedallion,
                  {
                    backgroundColor: colors.factions.werewolfDanger.bg,
                    borderColor: colors.factions.werewolfDanger.border,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                <StorybookIcon
                  name="warning"
                  size={18}
                  color={colors.factions.werewolfDanger.text}
                />
              </View>
              <View style={styles.flexOne}>
                <Text
                  style={[
                    type.cardTitle,
                    { color: colors.inkPrimary, textAlign },
                  ]}
                >
                  {t("poisonPotions") || "Poison Potion"} ({witchPoisonLeft}{" "}
                  {t("remaining") || "left"})
                </Text>
                {witchPoisonLeft > 0 ? (
                  <View style={{ gap: spacing.xs + 2, marginTop: spacing.sm }}>
                    {livingPlayers.map((p) => {
                      const isTarget = witchPoisonId === p.id;
                      return (
                        <Pressable
                          key={p.id}
                          onPress={() => handleSelectWitchPoison(p.id)}
                          accessibilityRole="button"
                          accessibilityState={{ selected: isTarget }}
                          style={[
                            styles.smallPlayerRow,
                            {
                              flexDirection: rowDirection,
                              minHeight: spacing.touchMin,
                              backgroundColor: isTarget
                                ? colors.factions.werewolfDanger.bg
                                : colors.surfaceElevated,
                              borderColor: isTarget
                                ? colors.factions.werewolfDanger.border
                                : colors.border,
                              borderWidth: isTarget
                                ? borders.medium
                                : borders.hairline,
                              borderRadius: radii.md,
                              paddingHorizontal: spacing.md,
                              paddingVertical: spacing.xs + 2,
                              gap: spacing.sm,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              isTarget ? type.cardTitle : type.bodyStrong,
                              styles.flexOne,
                              {
                                color: isTarget
                                  ? colors.factions.werewolfDanger.text
                                  : colors.inkPrimary,
                                textAlign,
                              },
                            ]}
                          >
                            {p.name}
                          </Text>
                          {isTarget && (
                            <StatusChip
                              label={t("poison") || "Poison"}
                              tone="danger"
                              icon="potion"
                              pageMode={STORYBOOK_MODES.NIGHT}
                            />
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                ) : (
                  <Text
                    style={[
                      type.caption,
                      {
                        color: colors.inkSecondary,
                        textAlign,
                        marginTop: spacing.xs,
                      },
                    ]}
                  >
                    {t("noPoisonPotions") || "No poison potions remaining."}
                  </Text>
                )}
              </View>
            </View>
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 3. WILD CHILD (Night 1 Only)                                 */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.WILD_CHILD_CHOOSE && (
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="heart" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("chooseRoleModel") || "Select Role Model"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers
              .filter(
                (p) => !currentActionDef.playerIds?.includes(p.id),
              )
              .map((p) => (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  iconName="users"
                  selected={selectedTargetId === p.id}
                  badgeText={t("roleModel") || "Role Model"}
                  badgeIcon="heart"
                  variant="gold"
                  storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="eye" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("foxSelectThree") || "Select 3 consecutive seated players"} (
              {foxUsesLeft} {t("usesRemaining") || "uses left"})
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="users"
                selected={foxSelection.includes(p.id)}
                badgeText={t("selected") || "Selected"}
                badgeIcon="check"
                variant="gold"
                storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon
              name="lock"
              size={16}
              color={colors.factions.werewolfDanger.text}
            />
            <Text
              style={[
                type.kicker,
                { color: colors.factions.werewolfDanger.text, textAlign },
              ]}
            >
              {t("chooseSilenceTarget") || "Select player to silence tomorrow"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => {
              const isBlocked = lastSilencedId === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={
                    isBlocked
                      ? `(${t("silencedLastNight") || "Silenced Last Night"})`
                      : ""
                  }
                  iconName="lock"
                  selected={selectedTargetId === p.id}
                  disabled={isBlocked}
                  badgeText={t("silence") || "Silence"}
                  badgeIcon="lock"
                  variant="crimson"
                  storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon
              name="eye"
              size={16}
              color={colors.factions.werewolfDanger.text}
            />
            <Text
              style={[
                type.kicker,
                { color: colors.factions.werewolfDanger.text, textAlign },
              ]}
            >
              {t("chooseMysticTarget") || "Choose player to inspect exact role"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="eye"
                selected={selectedTargetId === p.id}
                badgeText={t("inspect") || "Inspect"}
                badgeIcon="eye"
                variant="crimson"
                storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="shield" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("chooseProtectedPlayer") || "Choose living player to protect"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => {
              const isBlocked = lastProtectedId === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={
                    isBlocked
                      ? `(${t("protectedLastNight") || "Protected Last Night"})`
                      : ""
                  }
                  iconName="shield"
                  selected={selectedTargetId === p.id}
                  disabled={isBlocked}
                  badgeText={t("protected") || "Protected"}
                  badgeIcon="shield"
                  variant="gold"
                  storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="eye" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("chooseInvestigatePlayer") ||
                "Choose living player to investigate"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="eye"
                selected={selectedTargetId === p.id}
                badgeText={t("investigate") || "Investigate"}
                badgeIcon="eye"
                variant="gold"
                storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="heart" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("chooseTwoLovers") || "Choose two players to bind as Lovers"} (
              {cupidSelection.length}/2)
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="heart"
                selected={cupidSelection.includes(p.id)}
                badgeText={t("lover") || "Lover"}
                badgeIcon="heart"
                variant="gold"
                storybook={storybook}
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
        <View style={{ gap: spacing.sm }}>
          <View
            style={[
              styles.sectionHeaderRow,
              { flexDirection: rowDirection, gap: spacing.xs + 2 },
            ]}
          >
            <StorybookIcon name="potion" size={16} color={colors.goldInk} />
            <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
              {t("priestHolyWaterTarget") || "Choose player for Holy Water"}
            </Text>
          </View>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="potion"
                selected={selectedTargetId === p.id}
                badgeText={t("target") || "Target"}
                badgeIcon="potion"
                variant="gold"
                storybook={storybook}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 12. THIEF ROLE STEAL (Night 1, Narrator Only)                */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.THIEF_STEAL && (
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="info"
            message={t("thiefNarratorPrompt")}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers
              .filter((p) => !currentActionDef?.playerIds?.includes(p.id))
              .map((p) => {
                const targetRole = getRoleById(p.roleId);
                return (
                  <SelectablePlayerRow
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    subtitle={targetRole ? `(${localize(targetRole.names)})` : ""}
                    iconName="users"
                    selected={selectedTargetId === p.id}
                    badgeText={t("target")}
                    badgeIcon="check"
                    variant="gold"
                    storybook={storybook}
                    onPress={handleSelectTarget}
                  />
                );
              })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 13. DETECTIVE COMPARE TWO PLAYERS                            */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.DETECTIVE_COMPARE && (
        <View style={{ gap: spacing.sm }}>
          <Text style={[type.kicker, { color: colors.goldInk, textAlign }]}>
            {t("detectiveSelectTwoPrompt")}
          </Text>
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers
              .filter((p) => !currentActionDef?.playerIds?.includes(p.id))
              .map((p) => {
                const isSelected = detectiveSelection.includes(p.id);
                return (
                  <SelectablePlayerRow
                    key={p.id}
                    id={p.id}
                    name={p.name}
                    iconName="eye"
                    selected={isSelected}
                    badgeText={t("selected")}
                    badgeIcon="eye"
                    variant="gold"
                    storybook={storybook}
                    onPress={() => {
                      setDetectiveSelection((prev) => {
                        if (prev.includes(p.id)) return prev.filter((id) => id !== p.id);
                        if (prev.length >= 2) return [prev[1], p.id];
                        return [...prev, p.id];
                      });
                    }}
                  />
                );
              })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 14. GUARDIAN ANGEL SHIELD                                    */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.GUARDIAN_ANGEL_SHIELD && (
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="info"
            message={t("guardianAngelPrompt")}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => {
              const actorId = currentActionDef?.playerIds?.[0];
              const gaState = gameState.roleState?.guardianAngel || {};
              const lastShielded =
                (actorId && gaState.lastShieldedByPlayer?.[actorId]) ||
                gaState.lastShieldedId;
              const isConsecutive = lastShielded === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={isConsecutive ? `(${t("cannotRepeatLastNight")})` : ""}
                  iconName="shield"
                  selected={selectedTargetId === p.id}
                  disabled={isConsecutive}
                  badgeText={t("shieldedLabel")}
                  badgeIcon="shield"
                  variant="gold"
                  storybook={storybook}
                  onPress={handleSelectTarget}
                />
              );
            })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 15. FALLEN ANGEL CURSE                                       */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.FALLEN_ANGEL_CURSE && (
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="warning"
            message={t("fallenAngelPrompt")}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => {
              const actorId = currentActionDef?.playerIds?.[0];
              const faState = gameState.roleState?.fallenAngel || {};
              const lastCursed =
                (actorId && faState.lastCursedByPlayer?.[actorId]) ||
                faState.lastCursedId;
              const isConsecutive = lastCursed === p.id;
              return (
                <SelectablePlayerRow
                  key={p.id}
                  id={p.id}
                  name={p.name}
                  subtitle={isConsecutive ? `(${t("cannotRepeatLastNight")})` : ""}
                  iconName="warning"
                  selected={selectedTargetId === p.id}
                  disabled={isConsecutive}
                  badgeText={t("cursedLabel")}
                  badgeIcon="warning"
                  variant="crimson"
                  storybook={storybook}
                  onPress={handleSelectTarget}
                />
              );
            })}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 16. WHITE WOLF SOLO STRIKE                                   */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.WHITE_WOLF_KILL && (
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="warning"
            message={t("whiteWolfStrikePrompt")}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="wolf"
                selected={selectedTargetId === p.id}
                badgeText={t("target")}
                badgeIcon="swords"
                variant="crimson"
                storybook={storybook}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* ============================================================ */}
      {/* 17. RAVEN CURSE (+2 Extra Votes)                             */}
      {/* ============================================================ */}
      {actionType === ACTION_TYPES.RAVEN_CURSE && (
        <View style={{ gap: spacing.sm }}>
          <Banner
            variant="info"
            message={t("ravenCursePrompt") || "Choose one living player to receive +2 extra votes against them."}
            tornEdge={false}
            pageMode={STORYBOOK_MODES.NIGHT}
          />
          <View style={{ gap: spacing.xs + 2 }}>
            {livingPlayers.map((p) => (
              <SelectablePlayerRow
                key={p.id}
                id={p.id}
                name={p.name}
                iconName="feather"
                selected={selectedTargetId === p.id}
                badgeText={t("statusMarked") || "Marked (+2)"}
                badgeIcon="feather"
                variant="gold"
                storybook={storybook}
                onPress={handleSelectTarget}
              />
            ))}
          </View>
        </View>
      )}

      {/* Footer Action Buttons (lockMs=0 for immediate narrator stepping) */}
      <View style={{ gap: spacing.sm, marginTop: spacing.md }}>
        {isSeerTurn ? (
          <SealButton
            label={t("investigatePlayer") || "Investigate Player"}
            icon="eye"
            showSeal
            lockMs={0}
            onPress={handleSeerInvestigate}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        ) : actionType === ACTION_TYPES.MYSTIC_INVESTIGATE ? (
          <SealButton
            label={t("inspectRole") || "Inspect Exact Role"}
            icon="eye"
            showSeal
            lockMs={0}
            onPress={handleMysticInspect}
            variant="danger"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        ) : actionType === ACTION_TYPES.FOX_INVESTIGATE ? (
          <SealButton
            label={t("investigateGroup") || "Investigate Group"}
            icon="eye"
            showSeal
            lockMs={0}
            onPress={handleFoxInvestigate}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        ) : actionType === ACTION_TYPES.DETECTIVE_COMPARE ? (
          <SealButton
            label={t("detectiveCompareButton")}
            icon="eye"
            showSeal
            lockMs={0}
            onPress={() => {
              if (detectiveSelection.length !== 2) {
                setErrorMsg(t("detectiveSelectTwoPrompt"));
                return;
              }
              const pA = gameState.players.find((p) => p.id === detectiveSelection[0]);
              const pB = gameState.players.find((p) => p.id === detectiveSelection[1]);
              if (!pA || !pB) return;
              const rule = gameState.settings?.detectiveNeutralTeamRule || "with_village";
              const sameTeam =
                getDetectiveVisibleFaction(pA, rule) ===
                getDetectiveVisibleFaction(pB, rule);
              setDetectiveModalResult({
                targetAName: pA.name,
                targetBName: pB.name,
                sameTeam,
              });
            }}
            variant="primary"
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        ) : (
          <SealButton
            label={
              actionType === ACTION_TYPES.BEAR_CHECK
                ? t("acknowledge") || "Acknowledge"
                : t("confirmAction") || "Confirm Decision"
            }
            icon="check"
            showSeal
            lockMs={0}
            onPress={handleConfirm}
            variant={isWerewolfRole ? "danger" : "primary"}
            size="large"
            pageMode={STORYBOOK_MODES.NIGHT}
          />
        )}

        {(isWitchTurn ||
          isDoctorTurn ||
          actionType === ACTION_TYPES.PRIEST_HOLY_WATER ||
          actionType === ACTION_TYPES.BLACK_WOLF_SILENCE ||
          actionType === ACTION_TYPES.FOX_INVESTIGATE ||
          actionType === ACTION_TYPES.GUARDIAN_ANGEL_SHIELD ||
          actionType === ACTION_TYPES.FALLEN_ANGEL_CURSE ||
          actionType === ACTION_TYPES.WHITE_WOLF_KILL ||
          actionType === ACTION_TYPES.RAVEN_CURSE) && (
          <SealButton
            label={t("passAction") || "Pass / Skip"}
            variant="secondary"
            size="regular"
            lockMs={0}
            pageMode={STORYBOOK_MODES.NIGHT}
            onPress={handlePass}
          />
        )}

        {onReturnToHall && (
          <SealButton
            label={t("returnToHall") || "Narrator Hall"}
            variant="secondary"
            size="regular"
            icon="scroll"
            lockMs={0}
            pageMode={STORYBOOK_MODES.NIGHT}
            onPress={handleReturnToHall}
          />
        )}
      </View>

      {/* MODAL: DETECTIVE PRIVATE REVEAL */}
      <Modal
        visible={Boolean(detectiveModalResult)}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setDetectiveModalResult(null);
          submitActionCleanly({
            actionType: ACTION_TYPES.DETECTIVE_COMPARE,
            targets: detectiveSelection,
          });
        }}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
        >
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.goldLeaf,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <Text style={[type.section, { color: colors.goldInk, textAlign: "center" }]}>
              {t("detectiveAnnouncementTitle")}
            </Text>
            {detectiveModalResult && (
              <Text style={[type.bodyStrong, { color: colors.inkPrimary, textAlign: "center" }]}>
                {detectiveModalResult.sameTeam
                  ? t("detectiveResultSameTeam", {
                      a: detectiveModalResult.targetAName,
                      b: detectiveModalResult.targetBName,
                    })
                  : t("detectiveResultDifferentTeam", {
                      a: detectiveModalResult.targetAName,
                      b: detectiveModalResult.targetBName,
                    })}
              </Text>
            )}
            <SealButton
              label={t("acknowledge")}
              icon="check"
              showSeal
              lockMs={0}
              variant="primary"
              size="large"
              pageMode={STORYBOOK_MODES.NIGHT}
              onPress={() => {
                setDetectiveModalResult(null);
                submitActionCleanly({
                  actionType: ACTION_TYPES.DETECTIVE_COMPARE,
                  targets: detectiveSelection,
                });
              }}
            />
          </View>
        </View>
      </Modal>

      {/* MODAL: SEER PRIVATE REVEAL */}
      <Modal
        visible={Boolean(seerPrivateResult)}
        transparent
        animationType="fade"
        onRequestClose={handleSeerFinish}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
        >
          {seerPrivateResult && (
            <SeerResultCard
              targetName={seerPrivateResult.name}
              resultTeam={seerPrivateResult.teamId}
              pageMode={STORYBOOK_MODES.NIGHT}
              footer={
                <SealButton
                  label={t("closePrivateResult") || "Confirm and Continue"}
                  icon="check"
                  showSeal
                  lockMs={0}
                  onPress={handleSeerFinish}
                  variant={
                    seerPrivateResult.teamId === TEAMS.WEREWOLF
                      ? "danger"
                      : "primary"
                  }
                  size="large"
                  pageMode={STORYBOOK_MODES.NIGHT}
                  style={{ marginTop: spacing.sm }}
                />
              }
            />
          )}
        </View>
      </Modal>

      {/* MODAL: MYSTIC WOLF EXACT ROLE REVEAL */}
      <Modal
        visible={Boolean(mysticPrivateResult)}
        transparent
        animationType="fade"
        onRequestClose={handleMysticFinish}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
        >
          <View
            style={[
              styles.modalCard,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: colors.factions.werewolfDanger.border,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View pointerEvents="none" style={styles.cornerTL}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.cornerTR}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
            </View>

            <View style={styles.modalIconWrap}>
              <RoleCard
                role={getRoleById(mysticPrivateResult?.roleId)}
                size="compact"
                selected
                showName={true}
                pageMode={STORYBOOK_MODES.NIGHT}
              />
            </View>
            <Text
              style={[
                type.section,
                styles.centered,
                { color: colors.factions.werewolfDanger.text },
              ]}
            >
              {t("mysticVision") || "Mystic Wolf Vision"}
            </Text>
            <OrnamentDivider variant="paw" pageMode={STORYBOOK_MODES.NIGHT} />
            <Text
              style={[
                type.bodyStrong,
                styles.centered,
                { color: colors.inkPrimary },
              ]}
            >
              {mysticPrivateResult
                ? `${mysticPrivateResult.name} — ${
                    getRoleById(mysticPrivateResult.roleId)
                      ? localize(getRoleById(mysticPrivateResult.roleId).names)
                      : mysticPrivateResult.roleId
                  }`
                : ""}
            </Text>
            <SealButton
              label={t("closePrivateResult") || "Confirm and Continue"}
              icon="check"
              showSeal
              lockMs={0}
              onPress={handleMysticFinish}
              variant="danger"
              size="large"
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          </View>
        </View>
      </Modal>

      {/* MODAL: FOX RESULT */}
      <Modal
        visible={Boolean(foxModalResult)}
        transparent
        animationType="fade"
        onRequestClose={handleFoxFinish}
      >
        <View
          style={[
            styles.modalOverlay,
            { backgroundColor: colors.scrim, padding: spacing.lg },
          ]}
        >
          <View
            style={[
              styles.modalCard,
              elevation.floating,
              {
                backgroundColor: colors.surface,
                borderColor: foxModalResult?.hasWolf
                  ? colors.goldLeaf
                  : colors.borderStrong,
                borderWidth: borders.medium,
                borderRadius: radii.lg,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View pointerEvents="none" style={styles.cornerTL}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tl" />
            </View>
            <View pointerEvents="none" style={styles.cornerTR}>
              <CornerFlourish color={colors.goldLeaf} size={16} position="tr" />
            </View>

            <View style={styles.modalIconWrap}>
              <View
                style={[
                  styles.roundMedallion,
                  {
                    backgroundColor: foxModalResult?.hasWolf
                      ? colors.goldSurface
                      : colors.surfaceElevated,
                    borderColor: foxModalResult?.hasWolf
                      ? colors.goldLeaf
                      : colors.borderStrong,
                    borderWidth: borders.hairline,
                  },
                ]}
              >
                <StorybookIcon
                  name={foxModalResult?.hasWolf ? "wolf" : "shield"}
                  size={24}
                  color={
                    foxModalResult?.hasWolf
                      ? colors.goldOnSurface
                      : colors.inkSecondary
                  }
                />
              </View>
            </View>
            <Text
              style={[
                type.section,
                styles.centered,
                { color: colors.goldInk },
              ]}
            >
              {t("foxResult") || "Fox Scent Report"}
            </Text>
            <OrnamentDivider variant="moon" pageMode={STORYBOOK_MODES.NIGHT} />
            <Text
              style={[
                type.bodyStrong,
                styles.centered,
                { color: colors.inkPrimary },
              ]}
            >
              {foxModalResult?.message}
            </Text>
            <SealButton
              label={t("closePrivateResult") || "Confirm and Continue"}
              icon="check"
              showSeal
              lockMs={0}
              onPress={handleFoxFinish}
              variant="primary"
              size="large"
              pageMode={STORYBOOK_MODES.NIGHT}
            />
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  roleBanner: {
    width: "100%",
    position: "relative",
    overflow: "hidden",
  },
  cornerTL: {
    position: "absolute",
    top: 6,
    left: 6,
  },
  cornerTR: {
    position: "absolute",
    top: 6,
    right: 6,
  },
  roleBannerRow: {
    alignItems: "center",
  },
  roleTextContainer: {
    flex: 1,
    minWidth: 0,
  },
  promptCard: {
    alignItems: "center",
  },
  smallMedallion: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  roundMedallion: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  flexOne: {
    flex: 1,
    minWidth: 0,
  },
  centered: {
    textAlign: "center",
  },
  sectionHeaderRow: {
    alignItems: "center",
    marginTop: 4,
  },
  playerCard: {
    alignItems: "center",
  },
  playerName: {
    flex: 1,
    minWidth: 0,
  },
  infoBox: {
    alignItems: "center",
  },
  modeToggleRow: {
    width: "100%",
  },
  modeToggleBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  potionCard: {
    width: "100%",
  },
  potionRow: {
    alignItems: "flex-start",
  },
  toggleBtn: {
    alignItems: "center",
    justifyContent: "center",
  },
  smallPlayerRow: {
    alignItems: "center",
  },
  bearStatusCard: {
    alignItems: "center",
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    position: "relative",
    overflow: "hidden",
  },
  modalIconWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
});
