/**
 * Turns a remaining-seconds value into words for screen readers,
 * so "24:30" is not read as a ratio.
 *   1470 -> "24 minutes 30 seconds"
 *   60   -> "1 minute"
 *   5    -> "5 seconds"
 */
export function formatSpokenTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;

  const parts: string[] = [];
  if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`);
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds} ${seconds === 1 ? 'second' : 'seconds'}`);
  }
  return parts.join(' ');
}
