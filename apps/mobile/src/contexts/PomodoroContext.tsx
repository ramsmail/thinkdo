import React, { createContext, useContext, useEffect, useMemo, ReactNode } from 'react';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Brightness from 'expo-brightness';
import { usePomodoro as useTimerHook, type PomodoroState } from '../hooks/usePomodoro';

const KEEP_AWAKE_TAG = 'pomodoro-running';
// Dim value while a session runs: readable, but much less battery than full brightness.
const RUNNING_BRIGHTNESS = 0.15;

type PomodoroContextValue = Pick<
  PomodoroState,
  'displayTime' | 'timeRemaining' | 'isRunning' | 'start' | 'pause' | 'reset'
>;

const PomodoroContext = createContext<PomodoroContextValue | undefined>(undefined);

/**
 * Provider that wraps the entire app to manage timer state globally.
 * The timer persists as the user navigates between screens.
 */
export function PomodoroProvider({ children }: { children: ReactNode }) {
  const timerState = useTimerHook();
  const { isRunning } = timerState;

  // Keep the screen on and dimmed only while a session runs. Restores on pause,
  // reset, completion (isRunning -> false) and unmount.
  useEffect(() => {
    if (!isRunning) return;

    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    Brightness.setBrightnessAsync(RUNNING_BRIGHTNESS).catch(() => {});

    return () => {
      deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => {});
      Brightness.restoreSystemBrightnessAsync().catch(() => {});
    };
  }, [isRunning]);

  const value = useMemo<PomodoroContextValue>(
    () => ({
      displayTime: timerState.displayTime,
      timeRemaining: timerState.timeRemaining,
      isRunning: timerState.isRunning,
      start: timerState.start,
      pause: timerState.pause,
      reset: timerState.reset,
    }),
    [
      timerState.displayTime,
      timerState.timeRemaining,
      timerState.isRunning,
      timerState.start,
      timerState.pause,
      timerState.reset,
    ]
  );

  return (
    <PomodoroContext.Provider value={value}>
      {children}
    </PomodoroContext.Provider>
  );
}

/**
 * Custom hook to access the pomodoro timer from any component.
 * Must be used inside a PomodoroProvider.
 *
 * @throws Error if used outside PomodoroProvider
 * @returns Timer state and control methods
 */
export function usePomodoro(): PomodoroContextValue {
  const context = useContext(PomodoroContext);
  if (!context) {
    throw new Error(
      'usePomodoro must be used within PomodoroProvider. ' +
        'Make sure the app root is wrapped with <PomodoroProvider>.'
    );
  }
  return context;
}
