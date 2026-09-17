# Werewolf Role Distributor

A local, offline mobile app (React Native + Expo, plain JavaScript) that sets
up a Werewolf/Mafia-style role configuration and privately distributes roles
to players one phone-pass at a time. **No backend, accounts, or networking —
everything lives on the device for the current session.**

This version implements only the *role distributor* flow described in the
spec. Actual gameplay (night/day phases, voting, win conditions, role
actions) is intentionally NOT implemented yet.

## Running it

```bash
npm install
npx expo start
```

Then scan the QR code with Expo Go (iOS/Android), or press `a` / `i` for an
emulator/simulator, or `w` for web preview.

## App flow

```
Main Screen → New Game → Game Setup → Distribution Confirmation
  → Role Reveal (one player at a time: enter name → reveal → hide → pass)
  → Completion → Main Menu / Start New Distribution
```

## Project structure

```
App.js                     Providers + navigation root
index.js                   Expo entry point
src/
  components/              Reusable UI: buttons, role quantity row, modals...
  screens/                 One file per screen in the flow above
  data/roles.js            Centralized role definitions (see below)
  game/
    distribution.js        Pool building + shuffling (pure, UI-independent)
    validation.js           Setup validation rules (pure, UI-independent)
  context/GameContext.js   App-wide game/session state
  i18n/                    en.js / ar.js dictionaries + I18nContext (t, localize, isRTL)
  theme/                   Light/dark color palettes + ThemeContext
```

`game/distribution.js` and `game/validation.js` have no React or React Native
imports, so they can be imported and exercised directly (e.g. with Jest) if
you want automated tests later.

## Multiple copies of the same role

This is the core data-model requirement for this version, so it's worth
spelling out explicitly:

- Each role is defined **once** in `src/data/roles.js` (`werewolf`, `seer`,
  `doctor`, ...). There is no `seer_1` / `seer_2`.
- "How many of each role this game has" is a **configuration value**, stored
  as `{ roleId: quantity }` in `GameContext`'s `setup.roleQuantities` — e.g.
  `{ werewolf: 3, seer: 2, doctor: 1 }`.
- The Game Setup screen renders every configurable role as a
  `[-] quantity [+]` stepper (`RoleQuantityRow`), never a checkbox.
- At distribution time, `buildRolePool()` expands that quantity map into a
  flat array (`['werewolf','werewolf','werewolf','seer','seer','doctor',...]`),
  fills any remaining slots with the fallback Villager role, and
  `generateDistribution()` shuffles the whole pool with Fisher-Yates before
  handing one entry to each player in turn.
- A player who is dealt any Seer instance simply sees "Seer" — instances are
  never numbered or distinguished in the UI.

## Adding a new role

Add one object to the `ROLES` array in `src/data/roles.js`:

```js
{
  id: 'blacksmith',
  category: CATEGORIES.VILLAGE,
  icon: '🔨',
  isFallback: false,
  names: { en: 'Blacksmith', ar: 'الحداد' },
  descriptions: {
    en: 'Brief description...',
    ar: 'وصف مختصر...',
  },
  meta: {}, // reserved for future gameplay properties
}
```

That's it — the setup screen, quantity steppers, info modal, confirmation
summary, and distribution pool all read from this array automatically.
Adding a new category works the same way: add a value to `CATEGORIES` and
push it into `CATEGORY_ORDER`, then add a `category_<value>` string to
`src/i18n/en.js` and `ar.js`.

## Future-proofing notes

- `meta: {}` on each role is a deliberately empty placeholder for gameplay
  properties that will matter once actual game mechanics are built (night
  action, priority/order, win condition, whether the role can act, whether
  it's unique, etc.). Nothing currently reads from it.
- Localization (`src/i18n`) is centralized and keyed by language code, so
  adding a third language later means adding one more dictionary file and
  registering it in `I18nContext.js` — no screen changes required.
- RTL support here is implemented manually (conditional `flexDirection` /
  `textAlign` driven by the `isRTL` flag) rather than via React Native's
  `I18nManager.forceRTL`, which requires a full app reload and is more
  suited to a native/standalone build. If you later ship a standalone build
  and want true OS-level RTL, that's the natural next step.
- Theme (`src/theme`) is centralized in `colors.js`; both palettes are
  designed as coherent looks rather than one being an inversion of the
  other.
