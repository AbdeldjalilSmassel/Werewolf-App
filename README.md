# Werewolf — Role Distributor & Game Companion

An offline mobile and web app built with **React Native + Expo** (plain JavaScript) for setting up, privately distributing roles, and running full Werewolf/Mafia-style games on a single device. **No backend, accounts, or networking — everything lives locally on the device.**

---

## Features

- **Two Full Game Modes**
  - **Narrator Mode:** Dedicated Narrator Hall with living/fallen roster tracking, status chips, ability counters, night order timeline, night memory log, and built-in discussion timer.
  - **Pass & Play Mode:** Private one-phone-pass-at-a-time handoffs with strict role-scoped views for night actions, mayor elections, secret voting, and death triggers.
- **19 Roles (Multiple Copies Supported)**
  - **Werewolf Team (4):** Werewolf, Father Wolf (Alpha Wolf), Black Wolf, Mystic Wolf
  - **Village Team (15):** Seer, Doctor (Protector), Witch, Priest, Fox, Lycan, Hunter, Cupid, Bear, Wild Child, Raven, Three-Faced, Little Girl, Mayor, Villager
  - Each role is defined once in `src/data/roles.js`; game configuration stores `{ roleId: quantity }` in `setup.roleQuantities`, and remaining slots are filled with Villagers before Fisher-Yates shuffling.
- **3-Step Game Setup**
  - Step 1: Player count (4–24), Game Mode, Mayor option (Elected vs. Secret Role), built-in & custom presets, and role quantities.
  - Step 2: Random or Manual assignment with optional player names.
  - Step 3: Configurable pre-game rules (Werewolf win conditions, tie policy, death reveals, role announcements, Witch/Three-Faced potion counts, Raven's Nap timing, and discussion timer).
- **Custom Presets & Previous Games**
  - Save, edit, and delete custom role configurations via `AsyncStorage`.
  - Automatically persists recent games (up to 3) so sessions can be resumed mid-game.
- **The Illuminated Storybook UI**
  - Warm parchment **Day** pages and deep indigo **Night** pages with Auto / Day / Night preference switching.
  - Full-bleed `2:3` flippable role cards with detailed lore on the reverse face.
- **Multilingual + RTL**
  - Full **English**, **French**, and **Arabic** support with runtime RTL layout switching.
- **In-App Guides & Grimoire**
  - Built-in rulebook covering How to Play, Game Settings, Role Interactions, and a browsable Role Grimoire.

---

## Getting Started

```bash
npm install
npm start
```

Available scripts:

| Command | Description |
| :--- | :--- |
| `npm start` | Start the Expo dev server |
| `npm run android` | Launch on Android emulator/device |
| `npm run ios` | Launch on iOS simulator/device |
| `npm run web` | Launch the web preview |
| `npm test` | Run the Node automated test suite (`test/run-all-tests.mjs`) |

---

## App Flow

```text
Main Screen
  ├─ New Game → Step 1 (Roles & Mode) → Step 2 (Players & Assignment) → Step 3 (Rules)
  │    → Role Reveal (one pass at a time) → Narrator Handoff → Narrator Hall / Gameplay
  ├─ Previous Games → Resume saved session
  ├─ Grimoire (Role Information)
  └─ Rulebook (How to Play, Settings, Role Interactions)
```

---

## Project Structure

```text
App.js                         Providers (SafeArea, Theme, I18n, Game) + navigation root
index.js                       Expo entry point
src/
  assets/                      Paper textures, crest, SVG icons, ornaments & scenery
  components/                  Shared UI (RoleCard, NarratorTimer, NightOrderTimeline, modals...)
    storybook/                 Illuminated Storybook primitives (Page, SealButton, SettingRow, Dialog...)
  context/GameContext.js       App-wide setup, distribution, gameplay & persistence state
  data/                        Role registry (roles.js), card metadata (roleCards.js), guides/
  game/                        Pure UI-independent setup, distribution, presets, validation, settings
    engine/                    Full pure-JS GameEngine (night order, voting, win conditions, privacy filter)
  i18n/                        en.js, fr.js, ar.js dictionaries + I18nContext (t, localize, isRTL)
  navigation/RootNavigator.js  Native stack navigation with anti-spoiler gesture guards
  screens/                     Setup, reveal, handoff, Narrator Hall, Grimoire, guides, history
    gameplay/                  Phase views for Narrator and Pass & Play gameplay
  services/                    AsyncStorage persistence (GameStorageService, CustomPresetService)
  theme/                       Storybook Day/Night tokens, typography, fonts & ThemeContext
test/                          Node test runner (engine, stability, privacy, design tokens, card assets)
```

> **Note:** `src/game/` and `src/game/engine/` have zero React / React Native imports, so game rules, win conditions, voting, night ordering, and privacy filtering are tested directly in Node via `npm test`.
> **Note:** Private artwork (`assets/`, `design-assets/`), internal docs (`docs/`), and local EAS/Expo configs are intentionally gitignored.

---

## Adding a New Role

1. Add the role definition to `ROLES` in `src/data/roles.js` (`id`, `category`, localized `names` / `descriptions` / `detailedDescriptions`, abilities).
2. Add its `2:3` card image in `assets/cards/` and register it in `src/data/roleCards.js`.
3. Add any night-order or action handling in `src/game/engine/` (`roleRegistry.js`, `NightOrder.js`, `ActionValidator.js`, `GameEngine.js`) if the role acts during gameplay.
4. Add unit tests under `test/` and run `npm test`.

---

## License

See [LICENSE](LICENSE).
