import { Card, useLayout, LAYOUTS } from "../../ui";
import scene1024 from "../../assets/auth/login-scene-1024.webp";
import scene1536 from "../../assets/auth/login-scene-1536.webp";
import brand320 from "../../assets/auth/login-brand-320.webp";
import brand640 from "../../assets/auth/login-brand-640.webp";

// Mahmoud's "Calorie Tracker" login picture (logo, tagline, food photo and
// the white card with its waves; the card's own text was removed so the live
// form can sit on it).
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
//   Tablet landscape / desktop: the whole login picture, with the live form
//   placed on its white card.
//   Phone and tablet portrait, phone landscape: logo banner, form card below.
export function AuthLayout({ children }) {
  const layout = useLayout();
  if (layout === LAYOUTS.tabletLandscape) {
    const sceneSrcSet = `${scene1024} 1024w, ${scene1536} 1536w`;
    return (
      <div className="ct-root ct-auth ct-auth--scene" data-layout={layout}>
        <Art className="ct-auth-scene-fill" src={scene1024} />
        <div className="ct-auth-scene">
          <Art className="ct-auth-scene-img" src={scene1536} srcSet={sceneSrcSet} sizes="100vw" />
          <main className="ct-auth-scene-form">{children}</main>
        </div>
      </div>
    );
  }
  return (
    <div className="ct-root ct-auth" data-layout={layout}>
      <main className="ct-auth-main">
        <div className="ct-auth-column">
          <Art className="ct-auth-banner" src={brand640} srcSet={`${brand320} 320w, ${brand640} 640w`} sizes="(max-width: 600px) 90vw, 480px" />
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
