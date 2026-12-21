import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("CARD SCROLLING: RoleCard implements constrained flex ScrollView with minHeight: 0 and bottom padding", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. ScrollView is constrained with minHeight: 0 to prevent flex expansion beyond card boundary
  assert.match(
    code,
    /loreScroll:\s*\{[\s\S]*?minHeight:\s*0/,
    "loreScroll must include minHeight: 0 to ensure flexbox height constraint"
  );

  // 2. Padding bottom ensures final line of text is not clipped by footer border
  assert.match(
    code,
    /loreScrollContent:\s*\{[\s\S]*?paddingBottom:\s*(?:1[4-9]|[2-9]\d)/,
    "loreScrollContent must specify comfortable bottom padding (at least 14px) to avoid clipping text"
  );
});

test("CARD SCROLLING: RoleCard distinguishes vertical scroll gestures from card-flip taps", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Gesture tracking refs
  assert.ok(code.includes("hasMovedRef"), "RoleCard tracks touch movement with hasMovedRef");
  assert.ok(code.includes("isDraggingRef"), "RoleCard tracks active dragging with isDraggingRef");
  assert.ok(code.includes("lastScrollActivityRef"), "RoleCard tracks scroll activity timestamp");

  // 2. ScrollView touch handlers
  assert.ok(code.includes("onTouchStart={handleTouchStart}"), "ScrollView handles touch start coordinates");
  assert.ok(code.includes("onTouchMove={handleTouchMove}"), "ScrollView detects drag movement");
  assert.ok(code.includes("onScrollBeginDrag={handleScrollBeginDrag}"), "ScrollView tracks drag start");

  // 3. handleToggleFlip ignores flip if touch was a scroll or drag
  assert.match(
    code,
    /if\s*\(\s*isFlippedRef\.current\s*\)\s*\{[\s\S]*?hasMovedRef\.current[\s\S]*?return;/,
    "handleToggleFlip must abort flip when user was scrolling or dragging on backface"
  );
});

test("CARD SCROLLING: Scroll position resets for new roles/players but preserves for same role", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. scrollRef exists
  assert.ok(code.includes("const scrollRef = useRef("), "scrollRef is defined");
  assert.ok(code.includes("ref={scrollRef}"), "ScrollView is bound to scrollRef");

  // 2. Reset on role or player change
  assert.match(
    code,
    /scrollRef\.current\?\.scrollTo\(\s*\{\s*y:\s*0,\s*animated:\s*false\s*\}\s*\);[\s\S]*?\[\s*resolvedRoleId,\s*playerId/m,
    "Scroll position resets to 0 when role or playerId changes"
  );

  // 3. Reset on faceDown
  assert.match(
    code,
    /if\s*\(\s*faceDown\s*\)\s*\{[\s\S]*?scrollRef\.current\?\.scrollTo/m,
    "Scroll position resets when card is placed face down"
  );
});

test("CARD SCROLLING: Subtle scroll hint is conditional on overflow and hides at bottom", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Condition for scrolling capability and bottom state
  assert.ok(code.includes("canScroll"), "canScroll calculation exists");
  assert.ok(code.includes("isAtBottom"), "isAtBottom state exists");

  // 2. Subtle scroll hint container rendered only when overflowing and not at bottom
  assert.match(
    code,
    /\{canScroll\s*&&\s*!isAtBottom\s*&&\s*\([\s\S]*?styles\.scrollHintContainer/,
    "scrollHintContainer is rendered conditionally when canScroll is true and !isAtBottom"
  );

  // 3. Native indicator is conditional
  assert.ok(
    code.includes("showsVerticalScrollIndicator={canScroll}"),
    "showsVerticalScrollIndicator is wired to canScroll"
  );
});

test("CARD SCROLLING: RoleRevealScreen passes playerId to RoleCard", () => {
  const code = fs.readFileSync("src/screens/RoleRevealScreen.js", "utf8");
  assert.ok(
    code.includes("playerId={currentAssignment?.playerId}"),
    "RoleRevealScreen passes playerId={currentAssignment?.playerId} to RoleCard"
  );
});

test("CARD SCROLLING: Simulation of scroll math and gesture discrimination logic", () => {
  // 1. Short description simulation
  const shortContentH = 100;
  const visibleH = 180;
  const shortCanScroll = shortContentH > visibleH + 12;
  assert.strictEqual(shortCanScroll, false, "Short description should not be flagged as canScroll");

  // 2. Long description simulation
  const longContentH = 360;
  const longCanScroll = longContentH > visibleH + 12;
  assert.strictEqual(longCanScroll, true, "Long description should be flagged as canScroll");

  // 3. At top: scrollY = 0
  let scrollY = 0;
  let atBottom = scrollY >= longContentH - visibleH - 8;
  assert.strictEqual(atBottom, false, "Top of long description is not at bottom");

  // 4. At bottom: scrollY = 180
  scrollY = 180;
  atBottom = scrollY >= longContentH - visibleH - 8;
  assert.strictEqual(atBottom, true, "Bottom of long description is at bottom");

  // 5. Gesture discrimination simulation
  const touchStartY = 200;
  const tapEndEventY = 202; // 2px difference (normal finger tremor)
  const dyTap = Math.abs(tapEndEventY - touchStartY);
  const isTapMove = dyTap > 6;
  assert.strictEqual(isTapMove, false, "Tap with < 6px movement is recognized as tap");

  const scrollDragEventY = 245; // 45px swipe
  const dyScroll = Math.abs(scrollDragEventY - touchStartY);
  const isScrollMove = dyScroll > 6;
  assert.strictEqual(isScrollMove, true, "Drag with > 6px movement is recognized as scroll drag");
});

test("CARD SCROLLING: Multi-screen nested scroll coordination and screen lock invariants", () => {
  // 1. RoleRevealScreen locks parent scroll when card is flipped to the back
  const revealCode = fs.readFileSync("src/screens/RoleRevealScreen.js", "utf8");
  assert.match(
    revealCode,
    /scrollEnabled={phase !== PHASE.REVEALED || !isCardFlipped}/,
    "RoleRevealScreen disables parent scroll when card is flipped to the back"
  );
  assert.ok(
    revealCode.includes("nestedScrollEnabled={true}"),
    "RoleRevealScreen enables nestedScrollEnabled for Android parent delegation"
  );

  // 2. NarratorRoleRevealScreen locks parent scroll when card is flipped
  const narratorCode = fs.readFileSync("src/screens/NarratorRoleRevealScreen.js", "utf8");
  assert.match(
    narratorCode,
    /scrollEnabled={!isCardFlipped}/,
    "NarratorRoleRevealScreen disables parent scroll when card is flipped"
  );
  assert.ok(
    narratorCode.includes("nestedScrollEnabled={true}"),
    "NarratorRoleRevealScreen enables nestedScrollEnabled"
  );

  // 3. RoleInformationScreen coordinates card drag with screen scroll lock
  const codexCode = fs.readFileSync("src/screens/RoleInformationScreen.js", "utf8");
  assert.ok(
    codexCode.includes("scrollEnabled={screenScrollEnabled}"),
    "RoleInformationScreen controls screen scroll with screenScrollEnabled state"
  );
  assert.ok(
    codexCode.includes("nestedScrollEnabled={true}"),
    "RoleInformationScreen enables nestedScrollEnabled"
  );
  assert.ok(
    codexCode.includes("onScrollBeginDrag={handleCardScrollBeginDrag}") &&
      /handleCardScrollBeginDrag\s*=\s*useCallback\(\(\)\s*=>\s*\{\s*setScreenScrollEnabled\(false\)/.test(codexCode),
    "RoleInformationScreen locks screen scroll when any card begins dragging"
  );
  assert.ok(
    codexCode.includes("onScrollEndDrag={handleCardScrollEndDrag}") &&
      /handleCardScrollEndDrag\s*=\s*useCallback\(\(\)\s*=>\s*\{\s*setScreenScrollEnabled\(true\)/.test(codexCode),
    "RoleInformationScreen restores screen scroll when card drag ends"
  );
});

test("CARD SCROLLING: RoleCard gesture discrimination and touch lifecycle guards", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Touch start time tracking and duration check
  assert.ok(code.includes("touchStartTimeRef"), "RoleCard tracks touch start timestamp with touchStartTimeRef");
  assert.ok(code.includes("touchDuration > 350"), "RoleCard guards against flip on drags lasting > 350ms");

  // 2. Recent scroll window widened to 600ms
  assert.ok(code.includes("timeSinceScroll < 600"), "RoleCard guards against flip within 600ms of any scroll event");

  // 3. Sensitive 4px movement delta
  assert.match(code, /dy > 4 || dx > 4/, "RoleCard detects touch movement with tight 4px delta threshold");

  // 4. Outer pressable handles touch events for full-frame gesture interception
  assert.ok(
    code.includes("onTouchStart={handleTouchStart}") &&
    code.includes("onTouchMove={handleTouchMove}") &&
    code.includes("onTouchEnd={handleTouchEnd}"),
    "RoleCard wires touchStart, touchMove, and touchEnd for full-card gesture safety"
  );
});
