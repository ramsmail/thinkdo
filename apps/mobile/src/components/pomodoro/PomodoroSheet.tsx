import React from 'react';
import { Modal, Pressable, View, Text, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PomodoroTimer, TimerControls } from '@thinkdo/ui';
import { usePomodoro } from '../../contexts/PomodoroContext';
import { homeColors } from '../home/homeTheme';

interface Props {
  visible: boolean;
  onClose: () => void;
}

/**
 * Bottom sheet with the full timer and controls. Closing it only hides the
 * sheet; the timer keeps running and the pill keeps showing the countdown.
 */
export function PomodoroSheet({ visible, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { displayTime, isRunning, start, pause, reset } = usePomodoro();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close pomodoro timer"
        />
        <View
          style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />
          <Text style={styles.title}>Focus session</Text>
          <PomodoroTimer displayTime={displayTime} isRunning={isRunning} />
          <TimerControls
            isRunning={isRunning}
            onStart={start}
            onPause={pause}
            onReset={reset}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.35)',
  },
  sheet: {
    backgroundColor: homeColors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 12,
    alignItems: 'stretch',
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: homeColors.cardBorder,
    marginBottom: 4,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: homeColors.textPrimary,
    textAlign: 'center',
  },
});
