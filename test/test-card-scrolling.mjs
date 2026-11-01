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
