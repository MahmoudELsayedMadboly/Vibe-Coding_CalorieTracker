// Turns a theme object (see tokens.js) into CSS variables on <html>, and gives
// components a `vars` map so inline styles can use theme names too:
//   style={{ color: vars.color.textMuted, padding: vars.space[4] }}
// Swapping themes later (dark mode) = applyTheme(darkTheme); nothing else.

import { lightTheme } from "./tokens";

const PREFIX = "--ct";
const FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&display=swap";

function cssName(group, key) {
  return `${PREFIX}-${group}-${String(key).replace(/[A-Z]/g, (m) => "-" + m.toLowerCase())}`;
}

const GROUPS = ["color", "font", "fontSize", "fontWeight", "lineHeight", "space", "radius", "shadow", "size", "borderWidth", "motion", "z"];

function groupName(group) {
  return group.replace(/[A-Z]/g, (m) => "-" + m.toLowerCase());
}

export function themeToCssVars(theme) {
  const out = {};
  for (const group of GROUPS) {
    for (const [key, value] of Object.entries(theme[group] || {})) {
      out[cssName(groupName(group), key)] = String(value);
    }
  }
  return out;
}

// Names only, never values: { color: { page: "var(--ct-color-page)" }, ... }
export const vars = Object.fromEntries(
  GROUPS.map((group) => [
    group,
    Object.fromEntries(Object.keys(lightTheme[group]).map((key) => [key, `var(${cssName(groupName(group), key)})`])),
  ])
);

export function applyTheme(theme = lightTheme, root = typeof document !== "undefined" ? document.documentElement : null) {
  if (!root) return;
  for (const [name, value] of Object.entries(themeToCssVars(theme))) {
    root.style.setProperty(name, value);
  }
}

let fontRequested = false;
function ensureFont() {
  if (fontRequested || typeof document === "undefined") return;
  fontRequested = true;
  if (document.querySelector(`link[href="${FONT_HREF}"]`)) return;
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = FONT_HREF;
  document.head.appendChild(link);
}

// Applied once when any shared component is imported, so screens that are not
// restyled yet are untouched until they start using the new components.
applyTheme(lightTheme);
ensureFont();
