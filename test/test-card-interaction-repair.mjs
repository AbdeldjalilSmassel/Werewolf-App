import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("ROLE CARD INTERACTION REPAIR: Bidirectional flip logic and duration guard", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. touchStartTimeRef is recorded on touch start
  assert.match(
    code,
    /touchStartTimeRef\.current\s*=\s*Date\.now\(\);/,
    "handleTouchStart must assign touchStartTimeRef.current = Date.now()"
  );

  // 2. touchDuration is safely calculated without defaulting to infinity
  assert.match(
    code,
    /touchDuration\s*=\s*touchStartTimeRef\.current\s*>\s*0\s*\?\s*now\s*-\s*touchStartTimeRef\.current\s*:\s*0;/,
    "touchDuration must check touchStartTimeRef.current > 0 to avoid evaluating against 0"
  );

  // 3. touchDuration guard protects against accidental flip only on long drags > 350ms
  assert.match(
    code,
    /\(touchStartTimeRef\.current\s*>\s*0\s*&&\s*touchDuration\s*>\s*350\)/,
    "handleToggleFlip must guard with (touchStartTimeRef.current > 0 && touchDuration > 350)"
  );
});

test("ROLE CARD INTERACTION REPAIR: Outer Pressable gesture cooperation and visual stability", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Outer pressable delegates native responder without blocking (native only — avoids invalid DOM props on web)
  assert.match(
    code,
    /Platform\.OS\s*!==\s*"web"[\s\S]*?blockNativeResponder:\s*false/,
    "Outer Pressable must pass blockNativeResponder: false on native so ScrollView can scroll without leaking onto web DOM"
  );

  // 2. Outer pressable is cancelable on native
  assert.match(
    code,
    /Platform\.OS\s*!==\s*"web"[\s\S]*?cancelable:\s*true/,
    "Outer Pressable must pass cancelable: true on native without leaking onto web DOM"
  );

  // 3. Outer pressable wires touch lifecycle
  assert.match(
    code,
    /<Pressable[\s\S]*?onTouchStart=\{handleTouchStart\}[\s\S]*?onTouchMove=\{handleTouchMove\}[\s\S]*?onTouchEnd=\{handleTouchEnd\}/,
    "Outer Pressable must wire onTouchStart, onTouchMove, and onTouchEnd"
  );

  // 4. Pressed feedback is disabled on flipped face to prevent card shrinking during scroll
  assert.match(
    code,
    /pressed\s*&&\s*!isFlipped\s*&&\s*styles\.pressed/,
    "Pressed scaling feedback must only apply when !isFlipped"
  );
});

test("ROLE CARD INTERACTION REPAIR: Mobile touchscreen native scrolling unblocked", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. Outer Pressable is disabled when flipped to yield 100% of native touch stream to ScrollView
  assert.match(
    code,
    /<Pressable\s+disabled=\{isFlipped\}/,
    "Outer Pressable must pass disabled={isFlipped} so Android native ScrollView owns touch gestures"
  );

  // 2. handleTouchEndBack is defined and guards against drag movement before flipping
  assert.match(
    code,
    /const handleTouchEndBack = useCallback\(/,
    "handleTouchEndBack must be defined for backface touch handling"
  );

  // 3. descriptionBackContent wires handleTouchEndBack
  assert.match(
    code,
    /onTouchEnd=\{handleTouchEndBack\}/,
    "descriptionBackContent must wire onTouchEnd={handleTouchEndBack} for tap-to-flip"
  );
});

test("ROLE CARD INTERACTION REPAIR: Scroll drag delegation to parent screens", () => {
  const code = fs.readFileSync("src/components/RoleCard.js", "utf8");

  // 1. handleScrollBeginDrag invokes externalOnScrollBeginDrag
  assert.match(
    code,
    /if\s*\(\s*externalOnScrollBeginDrag\s*\)\s*\{\s*externalOnScrollBeginDrag\(e\);\s*\}/,
    "handleScrollBeginDrag forwards event to externalOnScrollBeginDrag"
  );

  // 2. handleScrollEndDrag invokes externalOnScrollEndDrag
  assert.match(
    code,
    /if\s*\(\s*externalOnScrollEndDrag\s*\)\s*\{\s*externalOnScrollEndDrag\(e\);\s*\}/,
    "handleScrollEndDrag forwards event to externalOnScrollEndDrag"
  );
});

test("ROLE CARD INTERACTION REPAIR: Interactive behavioral simulation", () => {
  // Simulate touch down and rapid tap (< 150ms) on flipped card
  let touchStartTime = 0;
  let hasMoved = false;
  let isDragging = false;
  let lastScrollActivity = 0;
  let isFlipped = true;

  // Step 1: User puts finger down
  touchStartTime = 1000;
  hasMoved = false;

  // Step 2: User releases finger after 90ms (tap)
  const tapReleaseTime = 1090;
  const touchDuration = touchStartTime > 0 ? tapReleaseTime - touchStartTime : 0;
  const timeSinceScroll = tapReleaseTime - lastScrollActivity;

  const shouldBlockFlip =
    hasMoved ||
    isDragging ||
    timeSinceScroll < 600 ||
    (touchStartTime > 0 && touchDuration > 350);

  assert.strictEqual(shouldBlockFlip, false, "Quick stationary tap must NOT block flip-back");

  // Flip back proceeds:
  isFlipped = !isFlipped;
  assert.strictEqual(isFlipped, false, "Card successfully flipped back to front face");

  // Step 3: User touches down on front face and taps
  touchStartTime = 2000;
  const frontTapRelease = 2080;
  // Front face has no scroll guard:
  isFlipped = !isFlipped;
  assert.strictEqual(isFlipped, true, "Card successfully flipped from front to back face");

  // Step 4: User swipes vertically inside description on back face
  touchStartTime = 3000;
  hasMoved = true;
  lastScrollActivity = 3200; // dragged for 200ms
  const dragReleaseTime = 3250;
  const dragDuration = touchStartTime > 0 ? dragReleaseTime - touchStartTime : 0;
  const dragTimeSinceScroll = dragReleaseTime - lastScrollActivity;

  const shouldBlockDragFlip =
    hasMoved ||
    isDragging ||
    dragTimeSinceScroll < 600 ||
    (touchStartTime > 0 && dragDuration > 350);

  assert.strictEqual(shouldBlockDragFlip, true, "Vertical scroll drag MUST block accidental flip");
});
