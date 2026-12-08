// React versions of the designer's kit components (ds components.js).
// Each one outputs the same markup and class names as the kit, so the
// kit's CSS (src/styles/ds/*) styles them. Only the components this app
// uses so far are here; add more from the kit as features need them.
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import { Link } from "react-router";
import { Icon, type IconName } from "./icons";

/* ---------- NGCA Page Header ----------
   "default": nav row + big title. "shrink": compact bar with a centred title.
   `backTo` adds the round back button (a link to that path). */
export function PageHeader({
  title,
  sub,
  variant = "default",
  backTo,
}: {
  title: string;
  sub?: string; // small line under the title (app addition, e.g. Home greeting)
  variant?: "default" | "shrink";
  backTo?: string;
}) {
  const back = backTo ? (
    <Link className="nav-btn" to={backTo} aria-label="Back">
      <Icon name="arrow-left" />
    </Link>
  ) : (
    <span />
  );

  if (variant === "shrink") {
    return (
      <header className="ngca-header ngca-header--shrink">
        <div className="ngca-header__bar">
          {back}
          <h1 className="ngca-header__title t-h4">{title}</h1>
        </div>
      </header>
    );
  }
  return (
    <header className={`ngca-header${backTo ? "" : " ngca-header--no-nav"}`}>
      {/* The nav row holds the back button (the kit also puts close / help /
          notifications here, which this app doesn't have yet), so it's
          left out when there's nothing to show */}
      {backTo && (
        <div className="ngca-header__nav">
          {back}
          <div className="ngca-header__right" />
        </div>
      )}
      <h1 className="ngca-header__title t-h2">
        {title}
        {sub && <span className="ngca-header__sub t-base-r">{sub}</span>}
      </h1>
    </header>
  );
}

/* ---------- CD/SectionTitle ---------- */
export function SectionTitle({ title }: { title: string }) {
  return (
    <div className="section-title">
      <h2 className="t-h5">{title}</h2>
    </div>
  );
}

/* ---------- DQ/Button3D ----------
   Full-width pill with a 3D base that presses down when tapped. */
type Button3DType = "primary" | "success" | "error" | "yellow" | "secondary";
// `variant` is the kit's Type (colour); `type` stays the normal HTML button
// type ("button" by default, "submit" inside forms).
export function Button3D({
  variant = "primary",
  children,
  disabled,
  type = "button",
  ...rest
}: { variant?: Button3DType; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      type={type}
      disabled={disabled}
      className={`btn3d btn3d--${disabled ? "disabled" : variant} dq-press t-base-b`}
    >
      {children}
    </button>
  );
}

/* ---------- DQ/SmallButton ---------- */
export function SmallButton({
  variant = "secondary",
  children,
  type = "button",
  ...rest
}: { variant?: "primary" | "secondary" | "success"; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} type={type} className={`sbtn sbtn--${variant} dq-press t-sm-b`}>
      {children}
    </button>
  );
}

/* ---------- DQ/StatPill ---------- */
const STAT_ICON: Record<"streak" | "points" | "rank", IconName> = {
  streak: "flame",
  points: "star",
  rank: "trophy",
};
export function StatPill({
  type,
  value,
  label,
}: {
  type: "streak" | "points" | "rank";
  value: ReactNode;
  label: string;
}) {
  return (
    <div className={`stat-pill stat-pill--${type}`}>
      <span className="stat-pill__icon">
        <Icon name={STAT_ICON[type]} size={18} />
      </span>
      <span className="stat-pill__text">
        <span className="t-base-b">{value}</span>
        <span className="t-xs-r c-secondary">{label}</span>
      </span>
    </div>
  );
}

/* ---------- DQ/MultiplierChip ---------- */
const CHIP_ICON: Record<"points" | "streak" | "speed" | "combo" | "double", IconName> = {
  points: "star",
  streak: "flame",
  speed: "zap",
  combo: "sparkles",
  double: "sparkles",
};
export function MultiplierChip({
  type,
  children,
}: {
  type: keyof typeof CHIP_ICON;
  children: ReactNode;
}) {
  return (
    <span className={`mchip mchip--${type} t-sm-b`}>
      <Icon name={CHIP_ICON[type]} size={16} />
      {children}
    </span>
  );
}

/* ---------- DQ/ProgressSegment ---------- */
export type SegmentState = "todo" | "current" | "correct" | "wrong";
export function ProgressSegment({ state }: { state: SegmentState }) {
  return <span className={`pseg pseg--${state}`} />;
}

/* ---------- DQ/ScoreLine ---------- */
export function ScoreLine({
  type,
  label,
  value,
}: {
  type: "default" | "bonus" | "multiplier" | "total";
  label: string;
  value: string;
}) {
  const total = type === "total";
  return (
    <div className={`score-line score-line--${type}`}>
      <span className={`score-line__label ${total ? "t-h5" : "t-base-r"}`}>{label}</span>
      <span className={`score-line__value ${total ? "t-h4" : "t-base-b"}`}>{value}</span>
    </div>
  );
}

/* ---------- Profile picture ----------
   Players have no pictures yet, so this shows their initial on the kit's
   Digi-yellow avatar circle. */
export function Avatar({ name, size = 40 }: { name: string; size?: 40 | 68 }) {
  return (
    <span
      className={`avatar avatar--initial${size === 68 ? " avatar--68" : ""}`}
      aria-hidden="true"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

/* ---------- DQ/TabBar + DQ/TabItem ----------
   The kit's bar has Home / Leaderboard / Friends / Rewards. This app has
   Home / Leaderboard / Rewards / Admin for now; Admin's icon is always red. */
type Tab = "home" | "leaderboard" | "rewards" | "admin";
const TABS: { value: Tab; label: string; icon: IconName; to: string }[] = [
  { value: "home", label: "Home", icon: "home", to: "/" },
  { value: "leaderboard", label: "Leaderboard", icon: "trophy", to: "/leaderboard" },
  { value: "rewards", label: "Rewards", icon: "gift", to: "/rewards" },
  { value: "admin", label: "Admin", icon: "shield", to: "/admin" },
];
export function TabBar({ active }: { active: Tab }) {
  return (
    <nav className="tab-bar tab-bar--app" aria-label="Main">
      {TABS.map((tab) => {
        const isActive = tab.value === active;
        return (
          <Link
            key={tab.value}
            to={tab.to}
            className={`tab-item tab-item--${tab.value}${isActive ? " is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="tab-item__icon">
              <Icon name={tab.icon} size={22} />
            </span>
            <span className="t-xs-b">{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/* ---------- CD/Dialog ----------
   Centred card over a dark scrim. Clicking the scrim calls onClose.
   `tone="info"` swaps the kit's red warning icon for a blue one. */
export function Dialog({
  icon,
  tone = "warning",
  title,
  body,
  onClose,
  children,
}: {
  icon: IconName;
  tone?: "warning" | "info";
  title: string;
  body: string;
  onClose: () => void;
  children: ReactNode; // the action buttons
}) {
  return (
    <>
      <div className="scrim is-entering" onClick={onClose} />
      <div
        className="dialog is-entering"
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className={`dialog__icon${tone === "info" ? " dialog__icon--info" : ""}`}>
          <Icon name={icon} size={24} />
        </div>
        <div className="dialog__text">
          <h2 className="t-h5">{title}</h2>
          <p className="t-sm-r c-tertiary">{body}</p>
        </div>
        <div className="dialog__actions">{children}</div>
      </div>
    </>
  );
}

/* ---------- DQ/EmptyState (empty, error) ---------- */
export function EmptyCard({
  icon,
  title,
  text,
  warn = false,
  actionLabel,
  onAction,
}: {
  icon: IconName;
  title: string;
  text: string;
  warn?: boolean;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className={`empty-card${warn ? " empty-card--warn" : ""}`} role={warn ? "alert" : undefined}>
      <span className="empty-card__icon">
        <Icon name={icon} size={24} />
      </span>
      <p className="t-base-b">{title}</p>
      <p className="t-sm-r c-secondary">{text}</p>
      {actionLabel && onAction && (
        <SmallButton variant="primary" onClick={onAction}>
          {actionLabel}
        </SmallButton>
      )}
    </div>
  );
}

/* ---------- DQ/Skeleton (loading placeholder) ---------- */
export function Skeleton({ height, style }: { height: number; style?: CSSProperties }) {
  return <div className="skel" style={{ height, ...style }} aria-hidden="true" />;
}

/* ---------- Badge (library, sm) ---------- */
export function Badge({
  kind = "primary",
  children,
}: {
  kind?: "primary" | "success" | "gray";
  children: ReactNode;
}) {
  return <span className={`badge badge--${kind} t-xs-b`}>{children}</span>;
}

/* ---------- NGCA tabs (Primary): pill-shaped segmented tabs ---------- */
export function TabsPrimary<T extends string>({
  items,
  value,
  onChange,
}: {
  items: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="ngca-tabs--primary is-fill" role="tablist">
      {items.map((item) => (
        <button
          key={item.value}
          type="button"
          role="tab"
          aria-selected={item.value === value}
          className={`ngca-tab-p t-base-b${item.value === value ? " is-checked" : ""}`}
          onClick={() => onChange(item.value)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Bottom sheet (CD/SheetHeader + sheet) ----------
   Slides up over the screen. The scrim or the close button calls onClose. */
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <>
      <div className="scrim is-entering" onClick={onClose} />
      <section className="sheet is-entering" role="dialog" aria-modal="true" aria-label={title}>
        <div className="sheet__header">
          <div className="sheet__handle" />
          <div className="sheet__row">
            <h2 className="t-h5">{title}</h2>
            <button className="sheet__close" type="button" aria-label="Close" onClick={onClose}>
              <Icon name="x" size={18} />
            </button>
          </div>
        </div>
        {children}
      </section>
    </>
  );
}

/* ---------- DQ/Toast ----------
   A short message pill near the bottom of the screen. The page decides when
   to show and hide it (see Rewards for a 2.5 s timer). */
export function Toast({
  kind = "success",
  top = false,
  children,
}: {
  kind?: "success" | "error";
  top?: boolean; // show at the top instead, e.g. while a bottom sheet is open
  children: ReactNode;
}) {
  return (
    <div className={`toast-host${top ? " toast-host--top" : ""}`}>
      <div className={`toast${kind === "error" ? " toast--error" : ""}`} role="status">
        <span className="toast__icon">
          <Icon name={kind === "error" ? "x" : "check"} size={18} />
        </span>
        <span className="t-sm-b">{children}</span>
      </div>
    </div>
  );
}
