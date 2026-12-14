import { t } from "../../i18n";
import { Brand, Card, useLayout, LAYOUTS } from "../../ui";
import hero960 from "../../assets/auth/login-hero-960.webp";
import hero1536 from "../../assets/auth/login-hero-1536.webp";

// Mahmoud's "Eat Healthy, Live Better" artwork. Decorative (alt=""): the
// page title and form say what the screen is.
function HeroImage({ className, sizes }) {
  return (
    <img
      className={className}
      src={hero960}
      srcSet={`${hero960} 960w, ${hero1536} 1536w`}
      sizes={sizes}
      alt=""
      aria-hidden="true"
      draggable="false"
    />
  );
}

// Frame for every signed-out / pre-app screen.
//   Tablet landscape / desktop: artwork panel on the start side, form beside it.
//   Phone and tablet portrait: artwork banner on top, form card below.
//   Phone landscape (short screen): brand + form card only.
export function AuthLayout({ children }) {
  const layout = useLayout();
  const split = layout === LAYOUTS.tabletLandscape;
  const banner = layout === LAYOUTS.phonePortrait || layout === LAYOUTS.tabletPortrait;
  return (
    <div className="ct-root ct-auth" data-layout={layout}>
      {split ? (
        <aside className="ct-auth-art">
          {/* Blurred copy fills any spare space so the real picture can be
              shown whole (no cropping) at any screen shape. */}
          <HeroImage className="ct-auth-art-fill" sizes="55vw" />
          <HeroImage className="ct-auth-art-img" sizes="55vw" />
        </aside>
      ) : null}
      <main className="ct-auth-main">
        <div className="ct-auth-column">
          {banner ? <HeroImage className="ct-auth-banner" sizes="100vw" /> : null}
          {!split && !banner ? (
            <div className="ct-auth-phone-brand">
              <Brand name={t("app.title")} />
            </div>
          ) : null}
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
