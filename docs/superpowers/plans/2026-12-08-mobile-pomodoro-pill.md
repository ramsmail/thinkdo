# Mobile Pomodoro Pill and Sheet — Implementation Plan

**Date:** 2026-12-08
**Status:** Draft — awaiting approval of the open decisions below before implementation
**Scope:** `apps/mobile` only (UI layer). No changes to timer logic, `packages/db`, `packages/core`, or sync rules.

## Goal

Stop the pomodoro timer from occupying the top of the Home screen, so the task list keeps focus. Replace it with a small floating tomato pill that shows the countdown while a session runs. Tapping the pill opens a bottom sheet with the existing timer and controls.

## Current state

- `PomodoroProvider` wraps the app root in `apps/mobile/src/app/_layout.tsx`, so timer state already survives navigation. Moving the UI does not touch timing.
- `TodayHeader` (`apps/mobile/src/components/home/TodayHeader.tsx`) renders the timer block: `PomodoroTimer` and `TimerControls` inside `timerSection`.
- `PomodoroTimer` and `TimerControls` live in `packages/ui` and are already reusable.
- The screen dim and keep-awake effect (commit `8842976`) runs in the provider, so it keeps working whichever UI is visible.

## Proposed decisions (defaults — confirm or change)

| # | Decision | Proposed default | Why |
|---|----------|------------------|-----|
| 1 | Where the pill appears | Home and Tasks tabs only | Keeps it off Settings and other screens |
| 2 | Collapsed state when idle | Always visible (🍅 only when idle, 🍅 + `mm:ss` when running) | Discoverable; it's the only way to start a timer |
| 3 | Header timer block | Removed | Avoids two timers on the same screen |
| 4 | Sheet implementation | React Native `Modal` with a slide-up backdrop, no new dependency | Enough for v1; a gesture library can come later |

If any default changes, update the table and the tasks below before implementing.

## Tasks

### 1. Pill component

**New file:** `apps/mobile/src/components/pomodoro/PomodoroPill.tsx`

- Reads `displayTime`, `isRunning`, and `start`/`pause` from `usePomodoro()`.
- Renders a pressable pill: 🍅 plus `displayTime` when `isRunning`, 🍅 alone when idle.
- Tapping calls `onOpen` (a prop). It does not start or pause the timer.
- `accessibilityLabel`: "Pomodoro timer, 24 minutes 30 seconds remaining" when running, "Open pomodoro timer" when idle. Build the spoken time from the seconds value so screen readers don't read `24:30` as a ratio.
- Styling: NativeWind classes or `StyleSheet` in the same style as `PomodoroTimer`. Use `homeColors` (white card, indigo accent) so it reads on the light Home background.

### 2. Sheet component

**New file:** `apps/mobile/src/components/pomodoro/PomodoroSheet.tsx`

- Built on `Modal` with `animationType="slide"`, `transparent`, and a backdrop `Pressable` that calls `onClose`.
- Contains `PomodoroTimer` and `TimerControls` from `@thinkdo/ui`, passing the same props `TodayHeader` passes today.
- Closes on backdrop tap and Android back button (`onRequestClose`).
- Respects safe-area bottom inset with `useSafeAreaInsets`.
- Does not stop the timer on close. Closing the sheet only hides it.

### 3. Mount the pill on Home and Tasks

- Add the pill and sheet to the tabs layout (`apps/mobile/src/app/(tabs)/_layout.tsx`), so they render above the tab bar only on the tabs we want.
- Hide the pill on tabs outside the list in decision 1. Confirm the exact tab route names from the layout file before editing.
- Position: absolute, bottom = tab bar height + bottom safe-area inset + 12 px, right-aligned.
- Add bottom padding to the Home and Tasks lists so the last row isn't hidden behind the pill.

### 4. Remove the header timer block

**File:** `apps/mobile/src/components/home/TodayHeader.tsx`

- Remove the `timerSection` view, the `PomodoroTimer` and `TimerControls` usage, and the now-unused `timerSection` style and `pomodoroState` wiring for the timer.
- Keep the progress card, energy strip, and the rest of the header unchanged.
- Remove the `@thinkdo/ui` imports that are no longer used.

### 5. Tests

- Unit test for the pill's accessibility-label builder (a small pure helper, e.g. `formatSpokenTime(seconds)`): covers `24:30` → "24 minutes 30 seconds", `1:00` → "1 minute", `0:05` → "5 seconds".
- Existing `usePomodoro` tests stay as they are. No new timer logic is added.
- Run `pnpm exec vitest run` in `apps/mobile`. Expected: all tests pass, including the existing 93.

## Verification

- `pnpm exec tsc --noEmit` in `apps/mobile`: no new errors beyond the 10 existing SVG-typing errors in `ProgressRing.tsx` and nearby.
- On a device (Android and iOS, notched if possible):
  - Pill sits above the tab bar and does not cover row swipe actions in `SwipeableTaskRow` at the bottom of the list.
  - Tapping the pill opens the sheet. Start, pause, and reset work from the sheet.
  - Closing the sheet with backdrop tap and Android back leaves the timer running, and the pill still shows the countdown.
  - Dim and keep-awake still activate and release (regression check for `8842976`).
  - The Home header no longer shows the timer, and the task list starts higher on the screen.
- Confirm the expected rows appear. Silent failures are the highest-risk class here, so check the sheet actually shows the running time, not just that it opens.

## Accessibility

- Pill and sheet controls have labels and minimum 44×44 pt touch targets.
- Focus moves into the sheet when it opens and returns to the pill when it closes.

## Out of scope

- Separate OS-level window or picture-in-picture (not available on phones without native work).
- Draggable pill position.
- Lock-screen or notification timer (separate feature).
- Changes to timer behaviour, durations, or the dim/keep-awake logic.

## Open questions

1. Confirm the four defaults in the decisions table, or pick alternatives.
2. Should the pill show during a session on other tabs, even though it's hidden there by default?
