import { describe, it, expect } from 'vitest';
import { formatSpokenTime } from '../src/components/pomodoro/formatSpokenTime';

describe('formatSpokenTime', () => {
  it('reads minutes and seconds in words', () => {
    expect(formatSpokenTime(1470)).toBe('24 minutes 30 seconds');
  });

  it('drops the seconds part when it is zero', () => {
    expect(formatSpokenTime(60)).toBe('1 minute');
    expect(formatSpokenTime(120)).toBe('2 minutes');
  });

  it('uses seconds alone under a minute', () => {
    expect(formatSpokenTime(5)).toBe('5 seconds');
    expect(formatSpokenTime(1)).toBe('1 second');
  });

  it('handles zero and negative input', () => {
    expect(formatSpokenTime(0)).toBe('0 seconds');
    expect(formatSpokenTime(-3)).toBe('0 seconds');
  });

  it('uses singular minute with seconds', () => {
    expect(formatSpokenTime(61)).toBe('1 minute 1 second');
  });
});
