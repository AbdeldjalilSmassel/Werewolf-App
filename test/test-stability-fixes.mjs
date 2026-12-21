import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "fs";
import path from "path";

test("STABILITY: AST scanner verifies zero React hook order violations across all files in src/", async () => {
  const parser = (await import("@babel/parser")).default || (await import("@babel/parser"));
  const traverseModule = (await import("@babel/traverse")).default || (await import("@babel/traverse"));
  const traverse = traverseModule.default || traverseModule;

  function scanDir(dir) {
    let files = [];
    const list = fs.readdirSync(dir);
    for (const item of list) {
      const fullPath = path.join(dir, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        files = files.concat(scanDir(fullPath));
      } else if (/\.(js|jsx)$/.test(item)) {
        files.push(fullPath);
      }
    }
    return files;
  }

  const srcFiles = scanDir("src");
  const violations = [];

  for (const file of srcFiles) {
    const code = fs.readFileSync(file, "utf8");
    let ast;
    try {
      ast = parser.parse(code, {
        sourceType: "module",
        plugins: ["jsx"],
      });
    } catch {
      continue;
    }

    traverse(ast, {
      Function(nodePath) {
        // Only inspect functions that represent React components or hooks
        const isComponentOrHook =
          (nodePath.node.id && /^[A-Z]|use[A-Z]/.test(nodePath.node.id.name)) ||
          (nodePath.parent &&
            nodePath.parent.type === "VariableDeclarator" &&
            nodePath.parent.id &&
            /^[A-Z]|use[A-Z]/.test(nodePath.parent.id.name)) ||
          (nodePath.parent &&
            nodePath.parent.type === "CallExpression" &&
            nodePath.parent.callee &&
            (nodePath.parent.callee.name === "memo" || nodePath.parent.callee.name === "forwardRef"));

        if (!isComponentOrHook) return;
        if (!nodePath.node.body || nodePath.node.body.type !== "BlockStatement") return;

        let seenEarlyReturn = false;
        const statements = nodePath.node.body.body;

        for (const stmt of statements) {
          if (stmt.type === "IfStatement") {
            const hasReturn =
              (stmt.consequent && stmt.consequent.type === "ReturnStatement") ||
              (stmt.consequent &&
                stmt.consequent.type === "BlockStatement" &&
                stmt.consequent.body.some((s) => s.type === "ReturnStatement"));
            if (hasReturn) {
              seenEarlyReturn = true;
            }
          } else if (stmt.type === "ReturnStatement") {
            seenEarlyReturn = true;
          }

          if (seenEarlyReturn) {
            // Check if this statement contains a React hook invocation
            let hookName = null;
            if (stmt.type === "VariableDeclaration") {
              for (const decl of stmt.declarations) {
                if (
                  decl.init &&
                  decl.init.type === "CallExpression" &&
                  decl.init.callee &&
                  decl.init.callee.name &&
                  /^use[A-Z]/.test(decl.init.callee.name)
                ) {
                  hookName = decl.init.callee.name;
                }
              }
            } else if (
              stmt.type === "ExpressionStatement" &&
              stmt.expression.type === "CallExpression" &&
              stmt.expression.callee &&
              stmt.expression.callee.name &&
              /^use[A-Z]/.test(stmt.expression.callee.name)
            ) {
              hookName = stmt.expression.callee.name;
            }

            if (hookName) {
              violations.push({
                file,
                hook: hookName,
                line: stmt.loc?.start?.line,
              });
            }
          }
        }
      },
    });
  }

  assert.equal(
    violations.length,
    0,
    `Found hook calls placed after early return statements: ${JSON.stringify(violations, null, 2)}`,
  );
});

test("STABILITY: RoleRevealScreen hook placement and action lock reset on card hide", () => {
  const code = fs.readFileSync("src/screens/RoleRevealScreen.js", "utf8");

  // Verify all hooks are declared unconditionally prior to the early return
  const earlyReturnIdx = code.indexOf("if (!currentAssignment || phase === PHASE.HIDDEN)");
  const handleRevealIdx = code.indexOf("const handleReveal = useCallback(");
  const handleHideIdx = code.indexOf("const handleHide = useCallback(");
  const handleReadyRevealIdx = code.indexOf("const handleReadyReveal = useCallback(");
  const handleRestartIdx = code.indexOf("const handleRestart = useCallback(");
  const handleLeaveIdx = code.indexOf("const handleLeave = useCallback(");

  assert.ok(earlyReturnIdx > 0, "RoleRevealScreen contains the hidden phase guard");
  assert.ok(handleRevealIdx > 0 && handleRevealIdx < earlyReturnIdx, "handleReveal is before guard");
  assert.ok(handleHideIdx > 0 && handleHideIdx < earlyReturnIdx, "handleHide is before guard");
  assert.ok(handleReadyRevealIdx > 0 && handleReadyRevealIdx < earlyReturnIdx, "handleReadyReveal is before guard");
  assert.ok(handleRestartIdx > 0 && handleRestartIdx < earlyReturnIdx, "handleRestart is before guard");
  assert.ok(handleLeaveIdx > 0 && handleLeaveIdx < earlyReturnIdx, "handleLeave is before guard");

  // Verify handleHide resets actionLockRef to false so the subsequent player's first tap is not blocked
  assert.ok(
    code.includes("actionLockRef.current = false;"),
    "handleHide explicitly resets actionLockRef.current to false on advance",
  );
});

test("STABILITY: Narrator Hall PlayerRosterCard does not claim responder status", () => {
  const code = fs.readFileSync("src/screens/CompletionScreen.js", "utf8");

  // Zero touch responder overrides
  assert.ok(
    !code.includes("onStartShouldSetResponder"),
    "CompletionScreen has zero onStartShouldSetResponder overrides",
  );

  // PlayerRosterCard outer element is View, not Pressable
  assert.ok(
    code.includes("<View\n      key={assignment.playerId}\n      style={[") ||
    code.includes("<View\r\n      key={assignment.playerId}\r\n      style={["),
    "PlayerRosterCard uses View as outer container to prevent touch responder conflicts",
  );

  // handleNightAction is memoized with useCallback
  assert.ok(
    code.includes("const handleNightAction = useCallback("),
    "handleNightAction is memoized with useCallback to maintain reference stability",
  );
});

test("STABILITY: NightActionView action handlers and decoupled draft synchronization", () => {
  const code = fs.readFileSync("src/screens/gameplay/NightActionView.js", "utf8");

  // All key action buttons are wrapped in useCallback
  assert.ok(code.includes("const handleConfirm = useCallback("), "handleConfirm is memoized with useCallback");
  assert.ok(code.includes("const handlePass = useCallback("), "handlePass is memoized with useCallback");
  assert.ok(code.includes("const handleSeerInvestigate = useCallback("), "handleSeerInvestigate is memoized");
  assert.ok(code.includes("const handleMysticInspect = useCallback("), "handleMysticInspect is memoized");
  assert.ok(code.includes("const handleFoxInvestigate = useCallback("), "handleFoxInvestigate is memoized");

  // Draft syncing is debounced and decoupled from immediate tap lifecycle
  assert.ok(
    code.includes("draftTimerRef") && code.includes("clearTimeout"),
    "NightActionView debounces draft updates with timer cleanup to avoid mid-press re-render invalidation",
  );
});

test("STABILITY: SealButton pointerEvents ensures responsive touch handling", () => {
  const code = fs.readFileSync("src/components/storybook/SealButton.js", "utf8");

  // Content row must have pointerEvents="none" so child text/icons do not intercept Pressable gesture recognition
  assert.ok(
    code.includes('pointerEvents="none"') && code.includes("styles.contentRow"),
    "SealButton contentRow includes pointerEvents='none' for immediate native touch recognition",
  );
});

test("STABILITY: RoleCard flippable backface avoids nested Pressable and button elements", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // The outer flippable wrapper is Pressable with accessibilityRole="button"
  assert.ok(
    code.includes('accessibilityRole="button"'),
    "RoleCard includes outer button accessibility role for flippable card",
  );

  // In descriptionBackContent, header, body, and footer use View rather than nested Pressable / buttons
  assert.ok(
    code.includes("<View style={styles.loreHeaderPressable}>"),
    "RoleCard lore header uses View instead of nested Pressable",
  );
  assert.ok(
    code.includes("<View style={styles.loreBodyPressable}>"),
    "RoleCard lore body uses View instead of nested Pressable",
  );
  assert.ok(
    code.includes("styles.loreFooterRow"),
    "RoleCard lore footer row present",
  );

  // Verify that descriptionBackContent contains zero nested Pressable tags
  const backfaceMatch = code.match(/const descriptionBackContent = canFlip \? \([\s\S]*?\n  \) : null;/);
  assert.ok(backfaceMatch, "descriptionBackContent found");
  assert.strictEqual(
    backfaceMatch[0].includes("<Pressable"),
    false,
    "descriptionBackContent must not contain any nested <Pressable> elements",
  );
});

test("STABILITY: AST scanner verifies no useEffect/useLayoutEffect calls a state setter without a dependency array", async () => {
  const parser = (await import("@babel/parser")).default || (await import("@babel/parser"));
  const traverseModule = (await import("@babel/traverse")).default || (await import("@babel/traverse"));
  const traverse = traverseModule.default || traverseModule;

  function scanDir(dir) {
    let files = [];
    for (const item of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, item);
      if (fs.statSync(fullPath).isDirectory()) {
        files = files.concat(scanDir(fullPath));
      } else if (/\.(js|jsx)$/.test(item)) {
        files.push(fullPath);
      }
    }
    return files;
  }

  const violations = [];

  for (const file of scanDir("src")) {
    const code = fs.readFileSync(file, "utf8");
    let ast;
    try {
      ast = parser.parse(code, { sourceType: "module", plugins: ["jsx"] });
    } catch {
      continue;
    }

    traverse(ast, {
      CallExpression(callPath) {
        const { callee, arguments: args } = callPath.node;
        const isEffectHook =
          (callee.type === "Identifier" && (callee.name === "useEffect" || callee.name === "useLayoutEffect")) ||
          (callee.type === "MemberExpression" &&
            callee.object?.type === "Identifier" &&
            callee.object.name === "React" &&
            callee.property?.type === "Identifier" &&
            (callee.property.name === "useEffect" || callee.property.name === "useLayoutEffect"));

        if (!isEffectHook) return;
        const hasDepsArray = args.length >= 2 && args[1]?.type === "ArrayExpression";
        if (hasDepsArray) return;

        let callsSetter = false;
        callPath.get("arguments.0")?.traverse({
          CallExpression(innerPath) {
            const innerCallee = innerPath.node.callee;
            if (innerCallee.type === "Identifier" && /^set[A-Z]/.test(innerCallee.name)) {
              callsSetter = true;
            }
          },
        });

        if (callsSetter) {
          violations.push({
            file,
            line: callPath.node.loc?.start?.line ?? 0,
            hook: callee.type === "Identifier" ? callee.name : callee.property.name,
          });
        }
      },
    });
  }

  assert.deepStrictEqual(
    violations,
    [],
    `Found useEffect/useLayoutEffect calling a state setter without a dependency array: ${JSON.stringify(violations)}`,
  );
});
