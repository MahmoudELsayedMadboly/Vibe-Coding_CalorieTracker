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
