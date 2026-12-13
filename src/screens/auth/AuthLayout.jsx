import { t } from "../../i18n";
import { Brand, Card, useLayout, LAYOUTS } from "../../ui";

// Frame for every signed-out / pre-app screen. Tablet landscape and desktop:
// green brand panel on the start side, form on the other. Phones and tablet
// portrait: brand above a single centered card.
export function AuthLayout({ children }) {
  const layout = useLayout();
  const split = layout === LAYOUTS.tabletLandscape;
  return (
    <div className="ct-root ct-auth" data-layout={layout}>
      {split ? (
        <aside className="ct-auth-brand">
          <Brand name={t("app.title")} />
          <div className="ct-auth-hero">
            <h2>{t("app.title")}</h2>
            <p style={{ textTransform: "capitalize" }}>{t("app.eyebrow")}</p>
          </div>
          <span className="ct-auth-rings" aria-hidden="true" />
        </aside>
      ) : null}
      <main className="ct-auth-main">
        <div style={{ width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
          {split ? null : (
            <div className="ct-auth-phone-brand">
              <Brand name={t("app.title")} />
            </div>
          )}
          <Card className="ct-auth-card">{children}</Card>
        </div>
      </main>
    </div>
  );
}

// Full-screen "Checking session…" / "Loading your data…" state.
export function AuthStatusScreen({ message }) {
  return (
    <div className="ct-root ct-auth-status" role="status">
      <span className="ct-spinner" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
