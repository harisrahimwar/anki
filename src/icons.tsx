// Small shared icons. They use currentColor, so they take the text colour around them.

// Spark (lightning bolt) for Spark Points
export function SparkIcon({ size = 16 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z" />
    </svg>
  );
}

// Flame for the daily streak
export function FlameIcon({ size = 16 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2c1 3.5-1.5 5.5-3 7.5C7.6 11.4 7 13 7 14.5A5 5 0 0 0 17 14.5c0-2.6-1.4-4.4-2.6-5.6.1 1.6-.5 2.8-1.6 3.4C13.6 8.5 13.6 5 12 2z" />
    </svg>
  );
}

// Outlined flame, used by the week streak tracker (StreakWeek)
export function FlameOutlineIcon({ size = 16 }: { size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 2.5c1 3.5-1.5 5.5-3 7.5C7.6 11.9 7 13.4 7 15a5 5 0 0 0 10 0c0-2.6-1.4-4.4-2.6-5.6.1 1.6-.5 2.8-1.6 3.4.8-3.8.8-7.3-.8-10.3z" />
      <path d="M12 20a2 2 0 0 1-2-2c0-1.2.9-2 2-3.2 1.1 1.2 2 2 2 3.2a2 2 0 0 1-2 2z" />
    </svg>
  );
}
