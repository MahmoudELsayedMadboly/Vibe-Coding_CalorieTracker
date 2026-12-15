import { t } from "../i18n";
import { cx } from "./cx";

// Dashboard building blocks (Forest Green design). Built so new cards can be
// added later without touching the layout:
//   <Dashboard>
//     <KpiRow> ...any number of <KpiCard/> (they wrap to new rows) </KpiRow>
//     <WidgetGrid> ...any number of <Widget size="half|third|two-thirds|full"/> </WidgetGrid>
//   </Dashboard>
// Phones show one column; tablets two; desktops use the sizes.
export function Dashboard({ children, className }) {
  return <div className={cx("ct-dashboard", className)}>{children}</div>;
}

export function KpiRow({ children, label }) {
  return (
    <div className="ct-kpi-row" role="group" aria-label={label}>
      {children}
    </div>
  );
}

// One headline number. icon: a 3D tile icon or lucide icon. Pass loading /
// error / empty instead of value while the data isn't there.
// detail: small line under the label; action: e.g. a link button.
export function KpiCard({ icon: Icon, label, value, detail, action, loading = false, error, empty }) {
  return (
    <section className="ct-kpi" aria-busy={loading || undefined}>
      {Icon ? (
        <span className="ct-kpi-icon" aria-hidden="true">
          <Icon size="tile" />
        </span>
      ) : null}
      <div className="ct-kpi-body">
        {error ? (
          <>
            <h2 className="ct-kpi-label">{label}</h2>
            <div className="ct-error-text">{error}</div>
          </>
        ) : loading ? (
          <>
            <h2 className="ct-kpi-label">{label}</h2>
            <div className="ct-hint">{t("common.loading")}</div>
          </>
        ) : empty ? (
          <>
            <h2 className="ct-kpi-label">{label}</h2>
            <div className="ct-hint">{empty}</div>
          </>
        ) : (
          <>
            <div className="ct-kpi-value">{value}</div>
            <h2 className="ct-kpi-label">{label}</h2>
            {detail ? <div className="ct-kpi-detail">{detail}</div> : null}
          </>
        )}
        {action ? <div className="ct-kpi-action">{action}</div> : null}
      </div>
    </section>
  );
}

export function WidgetGrid({ children }) {
  return <div className="ct-widget-grid">{children}</div>;
}

// size: share of the row on desktop. full | two-thirds | half | third
export function Widget({ size = "half", children }) {
  return <div className={cx("ct-widget", `ct-widget--${size}`)}>{children}</div>;
}

// Card with a title row (and optional action on the end side, e.g. a
// "View all" link) for anything placed in a Widget.
export function WidgetCard({ title, action, children, className }) {
  return (
    <section className={cx("ct-widget-card", className)}>
      {title || action ? (
        <div className="ct-widget-card-head">
          {title ? <h2 className="ct-widget-card-title">{title}</h2> : <span />}
          {action ? <div className="ct-widget-card-action">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

// Ring chart with the total in the middle and a legend beside it.
// segments: [{ id, label, value, tone: "primary" | "sage" | "neutral" | "amber" }]
export function DonutChart({ segments, centerValue, centerLabel }) {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const r = 15.915; // circumference ~100, so dash lengths are percentages
  let offset = 25; // start at 12 o'clock
  return (
    <div className="ct-donut">
      <div className="ct-donut-ring">
        <svg viewBox="0 0 42 42" aria-hidden="true" focusable="false">
          <circle className="ct-donut-track" cx="21" cy="21" r={r} />
          {total > 0
            ? segments.map((s) => {
                const pct = (s.value / total) * 100;
                const el = (
                  <circle
                    key={s.id}
                    className={`ct-donut-seg ct-donut-seg--${s.tone}`}
                    cx="21"
                    cy="21"
                    r={r}
                    strokeDasharray={`${pct} ${100 - pct}`}
                    strokeDashoffset={offset}
                  />
                );
                offset -= pct;
                return el;
              })
            : null}
        </svg>
        <div className="ct-donut-center">
          <span className="ct-donut-value">{centerValue}</span>
          <span className="ct-donut-label">{centerLabel}</span>
        </div>
      </div>
      <ul className="ct-donut-legend">
        {segments.map((s) => (
          <li key={s.id}>
            <span className={`ct-donut-dot ct-donut-seg--${s.tone}`} aria-hidden="true" />
            <strong>{total > 0 ? Math.round((s.value / total) * 100) : 0}%</strong>
            <span>
              {s.label} ({s.value})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Grid of big shortcut tiles. items: [{ id, label, icon (3D tile icon), onSelect }]
export function QuickActions({ items }) {
  return (
    <div className="ct-quick-actions">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <button key={item.id} type="button" className="ct-quick-action" onClick={item.onSelect}>
            {Icon ? <Icon size="tile" /> : null}
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
