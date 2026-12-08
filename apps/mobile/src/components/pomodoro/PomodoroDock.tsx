import React, { useCallback, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { PomodoroPill } from './PomodoroPill';
import { PomodoroSheet } from './PomodoroSheet';

/**
 * Pill plus sheet, placed bottom-left on screens that have the task FAB
 * bottom-right. Mount once per screen that should show the timer.
 */
export function PomodoroDock() {
  const [open, setOpen] = useState(false);
  const openSheet = useCallback(() => setOpen(true), []);
  const closeSheet = useCallback(() => setOpen(false), []);

  return (
    <>
      <View style={styles.anchor} pointerEvents="box-none">
        <PomodoroPill onOpen={openSheet} />
      </View>
      <PomodoroSheet visible={open} onClose={closeSheet} />
    </>
  );
}

const styles = StyleSheet.create({
  anchor: {
    position: 'absolute',
    bottom: 24,
    left: 24,
    zIndex: 10,
  },
});
