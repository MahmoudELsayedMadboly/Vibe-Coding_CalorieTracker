import { cx } from "./cx";

// Status chip. tone: success | warning | danger | info | neutral, or the
// Nutrigo category fills accent | saffron | orange. The text stays the
// caller's existing label (t() key); the tone only sets the color.
export function StatusChip({ tone = "neutral", icon: Icon, className, children }) {
  return (
    <span className={cx("ct-chip", `ct-chip--${tone}`, className)}>
      {Icon ? <Icon aria-hidden="true" size={12} /> : null}
      {children}
    </span>
  );
}

// Orange count badge (unread messages, notifications).
export function CountBadge({ count, label }) {
  if (!count) return null;
  return (
    <span className="ct-badge" aria-label={label}>
      {count > 99 ? "99+" : count}
    </span>
  );
}
