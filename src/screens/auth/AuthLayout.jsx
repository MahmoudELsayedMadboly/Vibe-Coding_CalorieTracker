import { Card, useLayout, LAYOUTS } from "../../ui";
import panel480 from "../../assets/auth/login-panel-480.webp";
import panel800 from "../../assets/auth/login-panel-800.webp";
import brand320 from "../../assets/auth/login-brand-320.webp";
import brand640 from "../../assets/auth/login-brand-640.webp";

// Mahmoud's "Calorie Tracker" login artwork (logo, tagline and food photo).
// Decorative (alt=""): the page title and form say what the screen is.
function Art({ className, src, srcSet, sizes }) {
  return <img className={className} src={src} srcSet={srcSet} sizes={sizes} alt="" aria-hidden="true" draggable="false" />;
}

// Soft leaf/wave decoration in the card's bottom corner (theme colors only).
function CardWave() {
  return (
    <svg className="ct-auth-wave" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="ct-auth-wave-back" d="M0 70 C90 20 170 110 260 70 C320 44 370 50 400 62 L400 120 L0 120 Z" />
      <path className="ct-auth-wave-front" d="M0 96 C80 64 150 124 250 98 C320 80 370 88 400 100 L400 120 L0 120 Z" />
    </svg>
  );
}

// Frame for every signed-out / pre-app screen.
//   Tablet landscape / desktop: artwork panel on the start side, form card
//   on a soft green background beside it.
//   Phone and tablet portrait, phone landscape: logo banner, form card below.
export function AuthLayout({ children }) {
  const layout = useLayout();
  const split = layout === LAYOUTS.tabletLandscape;
  return (
    <div className="ct-root ct-auth" data-layout={layout}>
      {split ? (
        <aside className="ct-auth-art">
          <Art className="ct-auth-art-img" src={panel800} srcSet={`${panel480} 480w, ${panel800} 800w`} sizes="55vw" />
        </aside>
      ) : null}
      <main className="ct-auth-main">
        <div className="ct-auth-column">
          {split ? null : <Art className="ct-auth-banner" src={brand640} srcSet={`${brand320} 320w, ${brand640} 640w`} sizes="(max-width: 600px) 90vw, 480px" />}
          <Card className="ct-auth-card">
            {children}
            <CardWave />
          </Card>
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
