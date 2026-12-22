import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { ACTION_TYPES } from "../src/game/engine/constants.js";

const require = createRequire(import.meta.url);
const Module = require("module");
const babel = require("@babel/core");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, "..");

function createFakeDOM() {
  class FakeEvent {
    constructor(type) {
      this.type = type;
    }
    preventDefault() {}
    stopPropagation() {}
  }

  let doc;
  class FakeNode {
    constructor(nodeType, nodeName) {
      this.nodeType = nodeType;
      this.nodeName = nodeName;
      this.tagName = nodeName;
      this.childNodes = [];
      this.parentNode = null;
      this.attributes = {};
      this.style = {};
      this._listeners = {};
      this.ownerDocument = doc;
    }
    set textContent(v) {
      this.childNodes = [];
      if (v != null && v !== "") {
        const tn = doc.createTextNode(String(v));
        tn.parentNode = this;
        this.childNodes.push(tn);
      }
    }
    get textContent() {
      if (this.nodeType === 3) return this.nodeValue || "";
      return this.childNodes.map((c) => c.textContent).join("");
    }
    get firstChild() {
      return this.childNodes[0] || null;
    }
    get nextSibling() {
      if (!this.parentNode) return null;
      const idx = this.parentNode.childNodes.indexOf(this);
      return this.parentNode.childNodes[idx + 1] || null;
    }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.childNodes.push(child);
      return child;
    }
    insertBefore(newChild, refChild) {
      if (!refChild) return this.appendChild(newChild);
      if (newChild.parentNode) newChild.parentNode.removeChild(newChild);
      const idx = this.childNodes.indexOf(refChild);
      newChild.parentNode = this;
      if (idx === -1) this.childNodes.push(newChild);
      else this.childNodes.splice(idx, 0, newChild);
      return newChild;
    }
    removeChild(child) {
      const idx = this.childNodes.indexOf(child);
      if (idx >= 0) {
        this.childNodes.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
    setAttribute(k, v) {
      this.attributes[k] = String(v);
    }
    removeAttribute(k) {
      delete this.attributes[k];
    }
    getAttribute(k) {
      return this.attributes[k] ?? null;
    }
    addEventListener(type, fn) {
      (this._listeners[type] ||= []).push(fn);
    }
    removeEventListener(type, fn) {
      if (!this._listeners[type]) return;
      this._listeners[type] = this._listeners[type].filter((f) => f !== fn);
    }
    dispatchEvent(evt) {
      const list = this._listeners[evt.type] || [];
      list.forEach((fn) => fn(evt));
      return true;
    }
    contains() {
      return false;
    }
    focus() {}
    blur() {}
  }

  class FakeIframe extends FakeNode {}
  class FakeShadowRoot {}

  doc = {
    nodeType: 9,
    nodeName: "#document",
    activeElement: null,
    createElement(tag) {
      return new FakeNode(1, String(tag).toUpperCase());
    },
    createElementNS(_ns, tag) {
      return new FakeNode(1, String(tag).toUpperCase());
    },
    createTextNode(text) {
      const n = new FakeNode(3, "#text");
      n.nodeValue = String(text);
      return n;
    },
    createComment(text) {
      const n = new FakeNode(8, "#comment");
      n.nodeValue = String(text);
      return n;
    },
    addEventListener() {},
    removeEventListener() {},
    defaultView: null,
  };
  doc.body = doc.createElement("body");
  doc.documentElement = doc.createElement("html");
  doc.documentElement.appendChild(doc.body);
  doc.defaultView = globalThis;

  return { doc, FakeNode, FakeIframe, FakeShadowRoot, FakeEvent };
}

function collectNodes(node, tag) {
  const out = [];
  if (!node) return out;
  if (node.nodeName === tag.toUpperCase()) out.push(node);
  for (const ch of node.childNodes || []) out.push(...collectNodes(ch, tag));
  return out;
}

function getText(node) {
  if (!node) return "";
  if (node.nodeType === 3) return node.nodeValue || "";
  return (node.childNodes || []).map(getText).join(" ");
}

function getReactProps(domNode) {
  const key = Object.keys(domNode).find((k) => k.startsWith("__reactProps$"));
  return key ? domNode[key] : null;
}

function installHarnessHooks(memoryStorage) {
  const savedGlobals = {
    window: globalThis.window,
    document: globalThis.document,
    HTMLElement: globalThis.HTMLElement,
    HTMLIFrameElement: globalThis.HTMLIFrameElement,
    Element: globalThis.Element,
    Node: globalThis.Node,
    Event: globalThis.Event,
    ShadowRoot: globalThis.ShadowRoot,
    IS_REACT_ACT_ENVIRONMENT: globalThis.IS_REACT_ACT_ENVIRONMENT,
  };

  const { doc, FakeNode, FakeIframe, FakeShadowRoot, FakeEvent } = createFakeDOM();
  globalThis.window = globalThis;
  globalThis.document = doc;
  globalThis.HTMLElement = FakeNode;
  globalThis.HTMLIFrameElement = FakeIframe;
  globalThis.Element = FakeNode;
  globalThis.Node = FakeNode;
  globalThis.Event = FakeEvent;
  globalThis.ShadowRoot = FakeShadowRoot;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;

  const origPng = require.extensions[".png"];
  const origJpg = require.extensions[".jpg"];
  const origJpeg = require.extensions[".jpeg"];
  const origJs = require.extensions[".js"];
  const origLoad = Module._load;

  require.extensions[".png"] = (mod) => {
    mod.exports = 1;
  };
  require.extensions[".jpg"] = (mod) => {
    mod.exports = 1;
  };
  require.extensions[".jpeg"] = (mod) => {
    mod.exports = 1;
  };

  Module._load = function (request, parent, isMain) {
    if (request === "react-native") {
      const React = origLoad.call(this, "react", parent, isMain);
      const makeHost = (tag) =>
        React.forwardRef((props, ref) => {
          const { children, onPress, onClick, style, ...rest } = props || {};
          return React.createElement(
            tag,
            {
              ...rest,
              ref,
              "data-onpress": onPress ? "1" : undefined,
              "data-array-style": Array.isArray(style) ? "1" : undefined,
              "data-label": typeof rest.label === "string" ? rest.label : undefined,
              onClick: onPress || onClick,
            },
            children
          );
        });
      const AnimatedValue = class {
        constructor(v) {
          this._v = v;
        }
        setValue(v) {
          this._v = v;
        }
        stopAnimation() {}
        interpolate() {
          return 0;
        }
      };
      return {
        View: makeHost("rn-view"),
        Text: makeHost("rn-text"),
        ScrollView: React.forwardRef((props, ref) => {
          React.useImperativeHandle(ref, () => ({ scrollTo: () => {}, scrollToOffset: () => {} }));
          return React.createElement("rn-scroll", props, props.children);
        }),
        FlatList: React.forwardRef((props, ref) => {
          React.useImperativeHandle(ref, () => ({ scrollToOffset: () => {} }));
          return React.createElement("rn-flatlist", props);
        }),
        Pressable: makeHost("rn-pressable"),
        TouchableOpacity: makeHost("rn-touchable"),
        Image: makeHost("rn-image"),
        ImageBackground: makeHost("rn-image-bg"),
        ActivityIndicator: makeHost("rn-activity"),
        Modal: ({ visible, children }) =>
          visible ? React.createElement("rn-modal", null, children) : null,
        TextInput: makeHost("rn-input"),
        StyleSheet: {
          create: (s) => s,
          flatten: (s) => (Array.isArray(s) ? Object.assign({}, ...s.filter(Boolean)) : s || {}),
          hairlineWidth: 1,
          absoluteFillObject: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
        },
        Platform: { OS: "android", select: (o) => o.android ?? o.default },
        Animated: {
          Value: AnimatedValue,
          View: makeHost("rn-animated-view"),
          timing: () => ({ start: (cb) => cb && cb({ finished: true }) }),
          parallel: () => ({ start: (cb) => cb && cb({ finished: true }) }),
        },
        Easing: { out: () => () => {}, cubic: () => {} },
        AccessibilityInfo: { isReduceMotionEnabled: async () => false },
        BackHandler: { addEventListener: () => ({ remove: () => {} }) },
        I18nManager: { isRTL: false, forceRTL: () => {}, allowRTL: () => {} },
        Alert: { alert: () => {} },
        useWindowDimensions: () => ({ width: 400, height: 800 }),
        Dimensions: { get: () => ({ width: 400, height: 800 }) },
      };
    }
    if (request === "@react-native-async-storage/async-storage") {
      return {
        getItem: async (k) => memoryStorage.get(k) ?? null,
        setItem: async (k, v) => {
          memoryStorage.set(k, String(v));
        },
        removeItem: async (k) => {
          memoryStorage.delete(k);
        },
      };
    }
    if (request === "expo-status-bar") {
      return { StatusBar: () => null };
    }
    if (request === "react-native-safe-area-context") {
      const React = origLoad.call(this, "react", parent, isMain);
      return {
        SafeAreaProvider: ({ children }) => children,
        SafeAreaView: ({ children }) => React.createElement("rn-safearea", null, children),
        useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
      };
    }
    if (request === "react-native-svg") {
      const React = origLoad.call(this, "react", parent, isMain);
      const makeSvg = (tag) => ({ children }) => React.createElement(tag, null, children);
      const Svg = makeSvg("rn-svg");
      return {
        __esModule: true,
        default: Svg,
        Svg,
        Path: makeSvg("rn-svg-path"),
        Circle: makeSvg("rn-svg-circle"),
        Line: makeSvg("rn-svg-line"),
        Polyline: makeSvg("rn-svg-polyline"),
        Rect: makeSvg("rn-svg-rect"),
        G: makeSvg("rn-svg-g"),
      };
    }
    return origLoad.call(this, request, parent, isMain);
  };

  require.extensions[".js"] = function (module, filename) {
    if (filename.startsWith(path.join(ROOT, "src"))) {
      const src = fs.readFileSync(filename, "utf8");
      const transformed = babel.transformSync(src, {
        filename,
        plugins: [
          "@babel/plugin-transform-react-jsx",
          "@babel/plugin-transform-modules-commonjs",
        ],
      });
      return module._compile(transformed.code, filename);
    }
    return origJs(module, filename);
  };

  return {
    doc,
    cleanup() {
      Module._load = origLoad;
      require.extensions[".js"] = origJs;
      require.extensions[".png"] = origPng;
      require.extensions[".jpg"] = origJpg;
      require.extensions[".jpeg"] = origJpeg;
      for (const [k, v] of Object.entries(savedGlobals)) {
        if (v === undefined) delete globalThis[k];
        else globalThis[k] = v;
      }
    },
  };
}

test.describe("Narrator Mode React 19 Render Stability", () => {
  const memoryStorage = new Map();
  let env;
  let React;
  let createRoot;
  let act;
  let I18nProvider;
  let ThemeProvider;
  let GameProvider;
  let useGame;
  let CompletionScreen;
  let GameplayScreen;
  let NightActionView;

  test.before(() => {
    env = installHarnessHooks(memoryStorage);
    React = require("react");
    createRoot = require("react-dom/client").createRoot;
    act = React.act;
    I18nProvider = require(path.join(ROOT, "src/i18n")).I18nProvider;
    ThemeProvider = require(path.join(ROOT, "src/theme")).ThemeProvider;
    const ctx = require(path.join(ROOT, "src/context/GameContext"));
    GameProvider = ctx.GameProvider;
    useGame = ctx.useGame;
    CompletionScreen = require(path.join(ROOT, "src/screens/CompletionScreen")).default;
    GameplayScreen = require(path.join(ROOT, "src/screens/gameplay/GameplayScreen")).default;
    NightActionView = require(path.join(ROOT, "src/screens/gameplay/NightActionView")).default;
  });

  test.after(() => {
    env?.cleanup();
  });

  async function mountNarratorHarness({ strictMode = true, onRender } = {}) {
    memoryStorage.clear();
    const container = env.doc.createElement("div");
    env.doc.body.appendChild(container);
    const root = createRoot(container);
    const errors = [];
    const origErr = console.error;
    console.error = (...args) => {
      const msg = args.map(String).join(" ");
      errors.push(msg);
    };

    const refBox = { game: null, route: "Main", setStack: null };

    function StackHarness() {
      const [stack, setStack] = React.useState(["Main"]);
      const game = useGame();
      refBox.game = game;
      const topRoute = stack[stack.length - 1];
      refBox.route = topRoute;
      refBox.setStack = setStack;

      const topRouteRef = React.useRef(topRoute);
      topRouteRef.current = topRoute;

      if (onRender) onRender(topRoute);

      const navMapRef = React.useRef({});
      const getNav = (screenName) => {
        if (!navMapRef.current[screenName]) {
          navMapRef.current[screenName] = {
            navigate: (name) => {
              setStack((prev) => (prev[prev.length - 1] === name ? prev : [...prev, name]));
            },
            replace: (name) => {
              setStack((prev) =>
                prev[prev.length - 1] === name ? prev : [...prev.slice(0, -1), name]
              );
            },
            reset: ({ routes }) => {
              const next = routes.map((r) => r.name);
              setStack(next);
            },
            goBack: () => {
              setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
            },
            isFocused: () => topRouteRef.current === screenName,
          };
        }
        return navMapRef.current[screenName];
      };

      return React.createElement(
        React.Fragment,
        null,
        stack.includes("Completion") &&
          React.createElement(CompletionScreen, { navigation: getNav("Completion") }),
        stack.includes("Gameplay") &&
          React.createElement(GameplayScreen, { navigation: getNav("Gameplay") }),
        topRoute === "GuideHub" &&
          React.createElement("rn-view", { "data-child-screen": "GuideHub" })
      );
    }

    const appTree = React.createElement(
      ThemeProvider,
      null,
      React.createElement(
        I18nProvider,
        null,
        React.createElement(GameProvider, null, React.createElement(StackHarness))
      )
    );

    await act(async () => {
      root.render(strictMode ? React.createElement(React.StrictMode, null, appTree) : appTree);
    });

    async function setupSixPlayerGame(rolesConfig = { werewolf: 1, seer: 1, witch: 1, doctor: 1 }) {
      await act(async () => {
        refBox.game.setGameMode("narrator");
        refBox.game.setPlayerCount(6);
        for (const [roleId, qty] of Object.entries(rolesConfig)) {
          refBox.game.setRoleQuantity(roleId, qty);
        }
      });
      await act(async () => {
        refBox.game.startDistribution();
      });
      await act(async () => {
        for (let i = 0; i < 6; i++) {
          refBox.game.recordCurrentPlayerName(`Player${i + 1}`);
          refBox.game.markCurrentPlayerRevealed();
          refBox.game.advanceToNextPlayer();
        }
        refBox.game.confirmNarratorHandoff();
        refBox.setStack(["Completion"]);
      });
    }

    function findPressable(predicate) {
      const pressables = collectNodes(container, "rn-pressable");
      return pressables.find((p) => {
        const props = getReactProps(p);
        return props?.onClick && predicate(getText(p).trim(), p, props);
      });
    }

    function findLastPressable(predicate) {
      const pressables = collectNodes(container, "rn-pressable");
      for (let i = pressables.length - 1; i >= 0; i--) {
        const p = pressables[i];
        const props = getReactProps(p);
        if (props?.onClick && predicate(getText(p).trim(), p, props)) {
          return p;
        }
      }
      return undefined;
    }

    function clickPressable(predicate, labelForErr, fromEnd = false) {
      const node = fromEnd ? findLastPressable(predicate) : findPressable(predicate);
      assert.ok(node, `Expected pressable matching ${labelForErr}`);
      getReactProps(node).onClick();
    }

    async function unmount() {
      console.error = origErr;
      await act(async () => {
        root.unmount();
      });
      if (container.parentNode) container.parentNode.removeChild(container);
    }

    return {
      container,
      refBox,
      errors,
      setupSixPlayerGame,
      findPressable,
      findLastPressable,
      clickPressable,
      unmount,
    };
  }

  test("1-8 & 12: Narrator Hall, Night Orders, Complete/Skip/Return/Resume/Re-enter & Child Screen Return in StrictMode", async () => {
    const h = await mountNarratorHarness({ strictMode: true });
    try {
      // 1. Mount Narrator Hall + NightOrderTimeline in StrictMode
      await h.setupSixPlayerGame({ werewolf: 1, seer: 1, witch: 1, doctor: 1 });
      assert.equal(h.refBox.route, "Completion");
      assert.ok(
        collectNodes(h.container, "rn-text").some((n) =>
          getText(n).toLowerCase().includes("narrator roster")
        ),
        "Narrator Hall should render cleanly"
      );

      // 2. Open Pre-Night-1 Mayor Election -> nominate 1 candidate (wins unopposed) -> Night 1 Intro
      await act(async () => {
        h.clickPressable(
          (txt) => txt.includes("Mayor") || txt.includes("Begin Night 1"),
          "Mayor Election / Begin Night 1",
        );
      });
      assert.equal(h.refBox.route, "Gameplay");
      if (h.refBox.game.gameState?.phase === "mayor_election") {
        await act(async () => {
          const p0 = h.refBox.game.gameState.players[0].id;
          h.refBox.game.engineSetMayorElectionCandidates([p0]);
        });
        await act(async () => {
          h.refBox.game.engineProceedFromMayorElection();
        });
      }
      assert.equal(h.refBox.game.gameState?.phase, "night_intro");

      await act(async () => {
        h.refBox.game.engineProceedFromNightIntro();
      });
      assert.equal(h.refBox.game.gameState?.phase, "night_action");
      const firstAction = h.refBox.game.gameState.currentNightActions[0];
      assert.equal(firstAction.roleId, "doctor");

      // Select first living player row in NightActionView (last match avoids Hall roster behind Gameplay) and wait past 400ms timer
      await act(async () => {
        h.clickPressable(
          (txt) => txt.startsWith("Player"),
          "Player row for Doctor",
          true
        );
      });
      await act(async () => {
        await new Promise((r) => setTimeout(r, 450));
      });
      const doctorKey = `1_0_doctor_${firstAction.actionType}`;
      assert.ok(h.refBox.game.draftSelections[doctorKey], "Doctor draft should be saved");

      // 5. Return to Hall with dirty draft -> draft stays saved, route returns to Completion
      await act(async () => {
        h.clickPressable((txt) => txt.includes("Return to Narrator Hall"), "Return to Narrator Hall", true);
      });
      assert.equal(h.refBox.route, "Completion");
      assert.ok(h.refBox.game.draftSelections[doctorKey], "Draft persists after returning to Hall");
      assert.ok(h.findPressable((txt) => txt.includes("Resume Night 1")), "Hall shows Resume Night 1");

      // 6 & 7. Resume Night 1 & re-enter visited step multiple times
      await act(async () => {
        h.clickPressable((txt) => txt.includes("Resume Night 1"), "Resume Night 1");
      });
      assert.equal(h.refBox.route, "Gameplay");
      assert.equal(h.refBox.game.gameState.currentNightActionIndex, 0);

      // Tap back to Hall and resume a second time
      await act(async () => {
        h.clickPressable((txt) => txt.includes("Return to Narrator Hall"), "Return to Narrator Hall 2nd", true);
      });
      await act(async () => {
        h.clickPressable((txt) => txt.includes("Resume Night 1"), "Resume Night 1 2nd");
      });

      // 3 & 12. Confirm Doctor action once; ensure index advances cleanly by 1 and old draft stays cleared
      await act(async () => {
        h.clickPressable((txt) => txt.includes("Confirm Action"), "Confirm Action for Doctor", true);
      });
      assert.equal(h.refBox.game.gameState.currentNightActionIndex, 1);
      assert.equal(
        h.refBox.game.draftSelections[doctorKey],
        undefined,
        "Confirmed step draft must not be re-written by unmount cleanup"
      );
      assert.equal(
        h.refBox.game.gameState.pendingNightActions?.doctorProtections?.length,
        1
      );

      // 4. Advance/skip subsequent Night action (Werewolves confirm / Seer / Witch skip) without duplicate execution
      const secondAction = h.refBox.game.gameState.currentNightActions[1];
      if (secondAction.roleId === "seer") {
        await act(async () => {
          h.clickPressable((txt) => txt.startsWith("Player"), "Target for Seer", true);
        });
        await act(async () => {
          h.clickPressable((txt) => txt.includes("Investigate Player"), "Investigate Player", true);
        });
        await act(async () => {
          h.clickPressable((txt) => txt.includes("Close & Put Seer to Sleep"), "Close Seer Modal", true);
        });
      } else {
        await act(async () => {
          h.clickPressable(
            (txt) => txt.startsWith("Player") && !txt.includes("(Wolf)"),
            "Target for second step",
            true
          );
        });
        await act(async () => {
          h.clickPressable((txt) => txt.includes("Confirm Action"), "Confirm second step", true);
        });
      }
      assert.equal(h.refBox.game.gameState.currentNightActionIndex, 2);

      // Step 2 should be Witch (or Doctor/optional), test Skip / Pass button if present
      const skipBtn = h.findLastPressable((txt) => txt.includes("Skip / Pass"));
      if (skipBtn) {
        const idxBeforePass = h.refBox.game.gameState.currentNightActionIndex;
        await act(async () => {
          getReactProps(skipBtn).onClick();
        });
        assert.equal(
          h.refBox.game.gameState.currentNightActionIndex,
          idxBeforePass + 1,
          "Skip / Pass advances exactly 1 step without double-submit"
        );
      }

      // 8. Child screen push & return while Completion + Gameplay are mounted
      await act(async () => {
        h.refBox.setStack((prev) => [...prev, "GuideHub"]);
      });
      assert.equal(h.refBox.route, "GuideHub");
      await act(async () => {
        h.refBox.setStack((prev) => prev.slice(0, -1));
      });
      assert.equal(h.refBox.route, "Gameplay");

      // Zero React errors / Maximum update depth exceeded
      assert.deepEqual(h.errors, []);
    } finally {
      await h.unmount();
    }
  });

  async function driveActiveNightStep(h) {
    const skipBtn = h.findLastPressable((txt) => txt.includes("Skip / Pass"));
    if (skipBtn) {
      await act(async () => {
        getReactProps(skipBtn).onClick();
      });
      return;
    }
    const targetBtn = h.findLastPressable(
      (txt) => txt.startsWith("Player") && !txt.includes("(Wolf)")
    );
    if (targetBtn) {
      await act(async () => {
        getReactProps(targetBtn).onClick();
      });
    }
    const seerBtn = h.findLastPressable((txt) => txt.includes("Investigate Player"));
    if (seerBtn) {
      await act(async () => {
        getReactProps(seerBtn).onClick();
      });
      const closeSeer = h.findLastPressable((txt) => txt.includes("Close & Put Seer to Sleep"));
      assert.ok(closeSeer, "Expected Seer modal close button");
      await act(async () => {
        getReactProps(closeSeer).onClick();
      });
      return;
    }
    await act(async () => {
      h.clickPressable((txt) => txt.includes("Confirm Action"), "Confirm Action", true);
    });
  }

  test("9: Two complete Narrator Mode Night sequences (Night 1 -> Day 1 -> Night 2 -> Day 2) without update-depth errors", async () => {
    const h = await mountNarratorHarness({ strictMode: true });
    try {
      await h.setupSixPlayerGame({ werewolf: 1, seer: 1, witch: 0, doctor: 1 });

      // Night 1 (complete pre-Night-1 Mayor election first when elected mode is active)
      await act(async () => {
        h.clickPressable(
          (txt) => txt.includes("Mayor") || txt.includes("Begin Night 1"),
          "Mayor Election / Begin Night 1",
        );
      });
      if (h.refBox.game.gameState?.phase === "mayor_election") {
        await act(async () => {
          const p0 = h.refBox.game.gameState.players[0].id;
          h.refBox.game.engineSetMayorElectionCandidates([p0]);
        });
        await act(async () => {
          h.refBox.game.engineProceedFromMayorElection();
        });
      }
      await act(async () => {
        h.refBox.game.engineProceedFromNightIntro();
      });

      let guard = 0;
      while (h.refBox.game.gameState?.phase === "night_action" && guard++ < 10) {
        await driveActiveNightStep(h);
      }
      assert.equal(h.refBox.game.gameState?.phase, "daybreak", "Night 1 completes into daybreak");

      // Complete Day 1: Daybreak -> Discussion -> Voting -> Vote Resolution -> Next Night 2
      await act(async () => {
        h.refBox.game.engineProceedToDiscussion();
      });
      await act(async () => {
        h.refBox.game.engineProceedToVoting();
      });
      await act(async () => {
        h.refBox.game.engineResolveVoting("skip");
      });
      assert.equal(h.refBox.game.gameState?.phase, "vote_resolution");

      await act(async () => {
        h.refBox.game.engineProceedToNextNight();
      });
      assert.equal(h.refBox.game.gameState?.nightNumber, 2);

      // Run complete Night 2 sequence
      await act(async () => {
        if (h.refBox.game.gameState.phase !== "night_intro") {
          h.refBox.game.engineStartNight();
        }
        h.refBox.game.engineProceedFromNightIntro();
      });
      assert.equal(h.refBox.game.gameState?.phase, "night_action");

      let guard2 = 0;
      while (h.refBox.game.gameState?.phase === "night_action" && guard2++ < 10) {
        await driveActiveNightStep(h);
      }
      assert.equal(h.refBox.game.gameState?.phase, "daybreak", "Night 2 completes into daybreak");
      assert.deepEqual(h.errors, []);
    } finally {
      await h.unmount();
    }
  });

  test("10-12: Saved Narrator game resume, idempotent draft updates, and NightActionView single-submit guard", async () => {
    const h = await mountNarratorHarness({ strictMode: false });
    try {
      await h.setupSixPlayerGame({ werewolf: 1, seer: 1, witch: 0, doctor: 1 });
      await act(async () => {
        h.refBox.game.initGameplay();
        h.refBox.game.engineStartNight();
        h.refBox.game.engineProceedFromNightIntro();
      });

      const snapshotState = JSON.parse(JSON.stringify(h.refBox.game.gameState));
      const snapshotAssignments = JSON.parse(JSON.stringify(h.refBox.game.assignments));

      // 11. Idempotency check: updating identical draft twice preserves reference identity
      const draftKey = "1_0_doctor_protect";
      await act(async () => {
        h.refBox.game.updateDraftSelection(draftKey, { selectedTargetId: "p1", extraTargets: [] });
      });
      const firstDraftsRef = h.refBox.game.draftSelections;
      await act(async () => {
        h.refBox.game.updateDraftSelection(draftKey, { selectedTargetId: "p1", extraTargets: [] });
      });
      assert.strictEqual(
        h.refBox.game.draftSelections,
        firstDraftsRef,
        "Identical draft update must not trigger a new state reference"
      );

      // 10. Resume saved Narrator Mode session cleanly and verify refs synced
      await act(async () => {
        h.refBox.game.resumeGameSession({
          setup: h.refBox.game.setup,
          assignments: snapshotAssignments,
          gameState: snapshotState,
        });
      });
      assert.equal(h.refBox.game.gameState?.phase, "night_action");
      let res;
      await act(async () => {
        res = h.refBox.game.engineSubmitNightAction({ actionType: "pass" });
      });
      assert.equal(res.success, true, "engineSubmitNightAction succeeds immediately after resumeGameSession");

      // 12. Direct NightActionView single-submit guard & safe unmount without infinite loop
      let submitCount = 0;
      let draftCalls = 0;
      const singleActionContainer = env.doc.createElement("div");
      env.doc.body.appendChild(singleActionContainer);
      const singleRoot = createRoot(singleActionContainer);
      const currentActionDef = {
        roleId: "doctor",
        actionType: ACTION_TYPES.DOCTOR_PROTECT,
        playerIds: [snapshotState.players[0].id],
      };

      await act(async () => {
        singleRoot.render(
          React.createElement(
            ThemeProvider,
            null,
            React.createElement(
              I18nProvider,
              null,
              React.createElement(NightActionView, {
                gameState: snapshotState,
                currentActionDef,
                initialDraft: { selectedTargetId: snapshotState.players[1].id },
                onDraftChange: () => {
                  draftCalls += 1;
                },
                onSubmitAction: () => {
                  submitCount += 1;
                  return { success: true };
                },
                onReturnToHall: () => {},
              })
            )
          )
        );
      });

      const passNode = collectNodes(singleActionContainer, "rn-pressable").find((p) => {
        const props = getReactProps(p);
        return props?.onClick && getText(p).includes("Skip / Pass");
      });
      assert.ok(passNode, "Expected Pass pressable in NightActionView");
      const callsBefore = draftCalls;
      await act(async () => {
        getReactProps(passNode).onClick();
        getReactProps(passNode).onClick();
      });
      await act(async () => {
        singleRoot.unmount();
      });
      if (singleActionContainer.parentNode) singleActionContainer.parentNode.removeChild(singleActionContainer);

      assert.equal(submitCount, 1, "Double-tap + unmount must execute action submission only once");
      assert.equal(
        draftCalls,
        callsBefore,
        "Unmounting after submitting action must not re-save draft"
      );
      assert.deepEqual(h.errors, []);
    } finally {
      await h.unmount();
    }
  });
});
