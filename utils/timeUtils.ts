
/**
 * Formats seconds into MM:SS format.
 * @param seconds - The time in seconds.
 * @returns Formatted string (e.g., "01:30").
 */
export const formatTime = (seconds: number): string => {
  if (isNaN(seconds)) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = (seconds % 60).toFixed(0).padStart(2, '0');
  return `${mins}:${secs}`;
};
