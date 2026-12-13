import { cx } from "./cx";

export function Card({ as: Tag = "section", padded = false, className, children, ...rest }) {
  return (
    <Tag className={cx("ct-card", padded && "ct-card--padded", className)} {...rest}>
      {children}
    </Tag>
  );
}

// Card title row with optional actions on the end side.
export function CardHeader({ title, actions, as: Heading = "h2", children }) {
  return (
    <div className="ct-card-header">
      {title != null ? <Heading className="ct-subtitle">{title}</Heading> : null}
      {children}
      {actions ? <div className="ct-row" style={{ gap: "var(--ct-space-2)" }}>{actions}</div> : null}
    </div>
  );
}

// Nutrigo statistic: colored icon tile + label + big value + unit.
// tone: accent | saffron | orange | neutral
export function StatCard({ icon: Icon, tone = "accent", label, value, unit, footer, className }) {
  return (
    <div className={cx("ct-stat", className)}>
      <span className={cx("ct-stat-icon", `ct-stat-icon--${tone}`)} aria-hidden="true">
        {Icon ? <Icon /> : null}
      </span>
      <div style={{ minWidth: 0 }}>
        <div className="ct-stat-label">{label}</div>
        <div className="ct-stat-value">
          {value}
          {unit ? <span className="ct-stat-unit">{unit}</span> : null}
        </div>
        {footer ? <div className="ct-stat-label">{footer}</div> : null}
      </div>
    </div>
  );
}

// Small grey pill for a number + unit inside tables, e.g. "25 gr".
export function ValuePill({ value, unit }) {
  return (
    <span className="ct-value-pill">
      <span>{value}</span>
      {unit ? <span className="ct-text-muted">{unit}</span> : null}
    </span>
  );
}
