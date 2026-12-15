import { useEffect, useState } from "react";
import { cx } from "./cx";
import { CountBadge } from "./StatusChip";
import { IconButton } from "./Button";
import { useLayout, LAYOUTS } from "./useLayout";

// Logo: the two-bowl Nutrigo mark + the app name.
// logo: optional image (the leaf logo on the dark green menu).
export function Brand({ name, showName = true, logo }) {
  return (
    <span className="ct-brand">
      {logo ? (
        <img className="ct-brand-logo" src={logo} alt="" aria-hidden="true" draggable="false" />
      ) : (
        <span className="ct-brand-mark" aria-hidden="true">
          <span />
          <span />
        </span>
      )}
      {showName ? <span>{name}</span> : <span className="ct-sr-only">{name}</span>}
    </span>
  );
}

// One navigation entry. iconOnly hides the label visually (it stays the
// accessible name and tooltip).
export function NavItem({ item, current, iconOnly = false, quiet = false, onSelect }) {
  const Icon = item.icon;
  return (
    <button
      type="button"
      className={cx("ct-nav-item", quiet && "ct-nav-item--quiet")}
      aria-current={current ? "page" : undefined}
      aria-label={iconOnly ? item.label : undefined}
      title={iconOnly ? item.label : undefined}
      onClick={() => onSelect(item.id)}
    >
      {Icon ? <Icon aria-hidden="true" /> : null}
      {iconOnly ? null : <span className="ct-nav-label">{item.label}</span>}
      <CountBadge count={item.badge} label={item.badgeLabel} />
    </button>
  );
}

function NavList({ items, currentId, onNavigate, iconOnly, label }) {
  return (
    <nav className="ct-nav" aria-label={label}>
      {items.map((item) => (
        <NavItem key={item.id} item={item} current={item.id === currentId} iconOnly={iconOnly} onSelect={onNavigate} />
      ))}
    </nav>
  );
}

// Bottom tab bar (phone portrait). Scrolls sideways if there are more items
// than fit; which items belong here is decided with the App shell screen.
export function BottomTabBar({ items, currentId, onNavigate, label }) {
  return (
    <nav className="ct-tabbar" aria-label={label} style={items.length > 5 ? { overflowX: "auto" } : undefined}>
      {items.map((item) => {
        const Icon = item.icon;
        const current = item.id === currentId;
        return (
          <button
            key={item.id}
            type="button"
            className="ct-tabbar-item"
            aria-current={current ? "page" : undefined}
            onClick={() => onNavigate(item.id)}
            style={items.length > 5 ? { flex: "0 0 auto", minWidth: "calc(var(--ct-size-bottom-bar) + var(--ct-space-4))" } : undefined}
          >
            <span className="ct-tabbar-icon">
              {Icon ? <Icon aria-hidden="true" /> : null}
              <CountBadge count={item.badge} label={item.badgeLabel} />
            </span>
            <span className="ct-tabbar-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

// Responsive app frame. Picks one of four layouts from the screen size:
//   phone portrait   -> top bar + 1 column + bottom tab bar
//   phone landscape  -> compact top bar with icon nav + 2 columns
//   tablet portrait  -> icon rail (opens to full sidebar) + 2 columns
//   tablet landscape -> full sidebar + multi-column (desktop too)
// Props are all existing app data: nav items [{ id, label, icon, badge }],
// the current view id, the onNavigate handler, title and top-bar actions.
// footerItem ({ label, icon, onSelect }, e.g. Log out) sits at the bottom of
// the sidebar and the rail. logo: brand image for the dark menu. profile
// ({ name, detail }): who is signed in, under the brand. sidebarExtra: a
// decorative block above the footer (wide sidebar only). On phones (no sidebar) it is an icon button at
// the end of the top bar. eyebrow is a small caps line above the title.
export function AppShell({
  appName,
  eyebrow,
  navItems,
  currentId,
  onNavigate,
  title,
  actions,
  footerItem,
  navLabel,
  railToggleLabel,
  logo,
  profile,
  sidebarExtra,
  children,
}) {
  const layout = useLayout();
  const [railOpen, setRailOpen] = useState(false);

  // Close the expanded rail on navigation, layout change or Escape.
  useEffect(() => setRailOpen(false), [currentId, layout]);
  useEffect(() => {
    if (!railOpen) return undefined;
    const onKey = (e) => e.key === "Escape" && setRailOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [railOpen]);

  const footer = (iconOnly) =>
    footerItem ? (
      <NavItem item={{ id: "__footer", ...footerItem }} iconOnly={iconOnly} quiet onSelect={() => footerItem.onSelect()} />
    ) : null;

  const fullSidebar = (extraClass) => (
    <aside className={cx("ct-sidebar", extraClass)}>
      <Brand name={appName} logo={logo} />
      {profile ? (
        <div className="ct-sidebar-profile">
          <span className="ct-avatar" aria-hidden="true">
            {(profile.name || "?").trim().charAt(0).toUpperCase()}
          </span>
          <span className="ct-sidebar-profile-text">
            <span className="ct-sidebar-profile-name">{profile.name}</span>
            {profile.detail ? <span className="ct-sidebar-profile-detail">{profile.detail}</span> : null}
          </span>
        </div>
      ) : null}
      <NavList items={navItems} currentId={currentId} onNavigate={onNavigate} label={navLabel} />
      {sidebarExtra ? <div className="ct-sidebar-extra">{sidebarExtra}</div> : null}
      {footer(false)}
    </aside>
  );

  const isPhone = layout === LAYOUTS.phonePortrait || layout === LAYOUTS.phoneLandscape;
  const heading = (
    <div className="ct-topbar-heading">
      {eyebrow ? <div className="ct-eyebrow">{eyebrow}</div> : null}
      <h1 className="ct-topbar-title">{title}</h1>
    </div>
  );

  const topBar = (
    <header className="ct-topbar">
      {layout === LAYOUTS.phonePortrait || layout === LAYOUTS.phoneLandscape ? <Brand name={appName} showName={false} logo={logo} /> : null}
      {layout === LAYOUTS.phoneLandscape ? (
        <nav className="ct-topbar-nav" aria-label={navLabel}>
          {navItems.map((item) => (
            <NavItem key={item.id} item={item} current={item.id === currentId} iconOnly={item.id !== currentId} onSelect={onNavigate} />
          ))}
        </nav>
      ) : (
        heading
      )}
      {actions || (isPhone && footerItem) ? (
        <div className="ct-topbar-actions">
          {actions}
          {isPhone && footerItem ? <IconButton icon={footerItem.icon} label={footerItem.label} variant="ghost" onClick={() => footerItem.onSelect()} /> : null}
        </div>
      ) : null}
    </header>
  );

  return (
    <div className="ct-root ct-shell" data-layout={layout}>
      {layout === LAYOUTS.tabletLandscape ? fullSidebar() : null}

      {layout === LAYOUTS.tabletPortrait ? (
        <>
          <aside className="ct-sidebar ct-sidebar--rail">
            <button
              type="button"
              className="ct-nav-item ct-focusable"
              aria-expanded={railOpen}
              aria-label={railToggleLabel || appName}
              title={railToggleLabel || appName}
              onClick={() => setRailOpen(true)}
              style={{ justifyContent: "center", padding: 0, width: "var(--ct-size-control)" }}
            >
              <Brand name={appName} showName={false} logo={logo} />
            </button>
            <NavList items={navItems} currentId={currentId} onNavigate={onNavigate} iconOnly label={navLabel} />
            {footer(true)}
          </aside>
          {railOpen ? (
            <>
              <button type="button" className="ct-scrim" aria-hidden="true" tabIndex={-1} onClick={() => setRailOpen(false)} />
              {fullSidebar("ct-sidebar--overlay")}
            </>
          ) : null}
        </>
      ) : null}

      <div className="ct-main">
        {layout === LAYOUTS.tabletLandscape || layout === LAYOUTS.tabletPortrait ? (
          <div style={{ padding: "var(--ct-space-7) var(--ct-space-7) 0" }}>{topBar}</div>
        ) : (
          topBar
        )}
        <main className="ct-content">
          {layout === LAYOUTS.phoneLandscape && title ? (
            <div style={{ marginBottom: "var(--ct-space-4)" }}>
              {eyebrow ? <div className="ct-eyebrow">{eyebrow}</div> : null}
              <h1 className="ct-title" style={{ fontSize: "var(--ct-font-size-xl)" }}>
                {title}
              </h1>
            </div>
          ) : null}
          {children}
        </main>
      </div>

      {layout === LAYOUTS.phonePortrait ? (
        <BottomTabBar items={navItems} currentId={currentId} onNavigate={onNavigate} label={navLabel} />
      ) : null}
    </div>
  );
}
