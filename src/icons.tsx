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

// Footer tab icons (outline style, 24px grid)
export function HomeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5" />
    </svg>
  );
}

export function TrophyIcon({ size = 24 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 4h8v5a4 4 0 0 1-8 0V4z" />
      <path d="M16 6h3v1a3 3 0 0 1-3 3M8 6H5v1a3 3 0 0 0 3 3" />
      <path d="M12 13v4M8 21h8M9 21v-1.5a1.5 1.5 0 0 1 1.5-1.5h3a1.5 1.5 0 0 1 1.5 1.5V21" />
    </svg>
  );
}

export function ShieldIcon({ size = 24 }: { size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}
