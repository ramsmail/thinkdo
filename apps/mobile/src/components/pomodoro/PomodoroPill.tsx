import React from 'react';
import { Pressable, Text, StyleSheet } from 'react-native';
import { usePomodoro } from '../../contexts/PomodoroContext';
import { homeColors } from '../home/homeTheme';
import { formatSpokenTime } from './formatSpokenTime';

interface Props {
  onOpen: () => void;
}

/**
 * Small floating tomato. Shows the countdown while a session runs, the icon
 * alone when idle. Tapping opens the sheet; it never starts or pauses the timer.
 */
export function PomodoroPill({ onOpen }: Props) {
  const { displayTime, timeRemaining, isRunning } = usePomodoro();

  const label = isRunning
    ? `Pomodoro timer, ${formatSpokenTime(timeRemaining)} remaining`
    : 'Open pomodoro timer';

  return (
    <Pressable
      onPress={onOpen}
      style={({ pressed }) => [
        styles.pill,
        isRunning && styles.running,
        pressed && styles.pressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={label}
      testID="pomodoro-pill"
    >
      <Text style={styles.icon} importantForAccessibility="no">🍅</Text>
      {isRunning && (
        <Text style={styles.time} importantForAccessibility="no">{displayTime}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 48,
    minWidth: 48,
    paddingHorizontal: 14,
    borderRadius: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: homeColors.card,
    borderWidth: 1,
    borderColor: homeColors.cardBorder,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 6,
  },
  running: {
    borderColor: homeColors.accent,
  },
  pressed: {
    opacity: 0.7,
  },
  icon: {
    fontSize: 18,
  },
  time: {
    fontSize: 15,
    fontWeight: '700',
    color: homeColors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
});
