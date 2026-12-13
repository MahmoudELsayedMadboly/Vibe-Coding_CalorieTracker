// Nutrigo theme: the single source of every color, font, size, space, radius,
// shadow and breakpoint the new UI uses. Components never write raw values;
// they use these names (in JS) or the matching CSS variables (in ui.css).
//
// Source: Figma Community "Nutrigo - Health Nutrition & Diet Admin Dashboard"
// (Style & Component page). A second theme (dark mode, brand variants) is
// just another object with the same shape passed to applyTheme().
//
// Accessibility deviation from the Figma file: its Gray-20 (#8A8C90) is only
// 3.4:1 on white, below the 4.5:1 body-text minimum, so secondary text uses
// `textMuted` (#696C72, 5.1:1 on white, 4.7:1 on the cream page). #8A8C90 is
// kept as `textSubtle` for icons and decorative strokes only.

export const lightTheme = {
  color: {
    // Surfaces
    page: "#F9F4F2", // Cream-BG
    surface: "#FFFFFF", // cards, nav, tables
    surfaceSubtle: "#F6F6F7", // Gray-BG-Subtle: value pills, zebra, inputs
    surfaceMuted: "#F2F3F4", // Gray-BG
    surfaceCream: "#F9F4F2", // logout / quiet buttons on white

    // Text
    text: "#272932", // Black
    textStrong: "#00070F",
    textSecondary: "#52545B", // Gray-30
    textMuted: "#696C72", // AA-safe secondary text
    textSubtle: "#8A8C90", // Gray-20: icons and decoration only
    textOnAccent: "#272932",
    textInverse: "#FFFFFF",

    // Lines
    border: "#E1E1E2", // Gray-Line
    borderStrong: "#B3B7BA", // Gray-10
    focusRing: "#4A6B10",

    // Brand
    accent: "#C2E66E", // Green (lime): primary buttons, active nav
    accentHover: "#B2D95A",
    accentPressed: "#A3CC4A",
    accentSoft: "#EEF8D6",
    accentText: "#3E5C0A", // lime-family text on white / soft lime
    saffron: "#FFCB65",
    saffronSoft: "#FFF6E0",
    orange: "#FFA257", // highlights, badges
    orangeSoft: "#FFF2E8", // Orange-Subtle
    orangeText: "#8A4B0F",

    // Status (chips, alerts)
    success: "#4A6B10",
    successSoft: "#EEF8D6",
    warning: "#8A4B0F",
    warningSoft: "#FFF2E8",
    danger: "#B42318",
    dangerStrong: "#FF434E", // Red-30: dots, icons
    dangerSoft: "#FFE1E3", // Red-10
    dangerSubtle: "#FFF4F4",
    info: "#1F5F99",
    infoStrong: "#3384C6", // Blue-Dark
    infoSoft: "#E8F5FF", // Blue-Subtle
    neutral: "#52545B",
    neutralSoft: "#F2F3F4",

    // Macros (charts, macro pills)
    macroProtein: "#FFA257",
    macroCarbs: "#FFCB65",
    macroFat: "#C2E66E",

    overlay: "rgba(0, 7, 15, 0.45)",
    disabledBg: "#F2F3F4",
    disabledText: "#8A8C90",
  },

  font: {
    family: "'Poppins', system-ui, -apple-system, 'Segoe UI', sans-serif",
    familyNumeric: "'Poppins', system-ui, sans-serif",
  },

  // Sizes follow the Figma type scale (Heading / Title / Button / Paragraph).
  fontSize: {
    xs: "11px",
    sm: "12px",
    md: "14px",
    lg: "16px",
    xl: "18px",
    "2xl": "22px",
    "3xl": "28px",
    "4xl": "32px",
  },
  fontWeight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
  lineHeight: { tight: 1.1, snug: 1.3, normal: 1.5 },

  space: {
    0: "0px",
    1: "4px",
    2: "8px",
    3: "12px",
    4: "16px",
    5: "20px",
    6: "24px",
    7: "28px",
    8: "32px",
    10: "40px",
    12: "48px",
  },

  radius: {
    sm: "6px", // value pills
    md: "10px", // small buttons
    lg: "12px", // buttons, inputs, icon buttons
    xl: "14px", // nav items
    "2xl": "16px", // cards, stat icon tiles
    pill: "999px", // chips
  },

  shadow: {
    none: "none",
    card: "0 1px 2px rgba(0, 7, 15, 0.04)",
    raised: "0 4px 16px rgba(0, 7, 15, 0.08)",
    dialog: "0 16px 48px rgba(0, 7, 15, 0.18)",
    nav: "0 -1px 0 #E1E1E2",
  },

  size: {
    control: "44px", // minimum height of every button / input (a11y)
    controlSm: "36px", // visual size inside a 44px hit area only
    icon: "20px",
    iconSm: "16px",
    sidebar: "223px",
    rail: "76px",
    topBar: "64px",
    bottomBar: "64px",
    contentMax: "1440px",
    dialog: "520px",
  },

  borderWidth: { thin: "1px", thick: "2px" },

  motion: { fast: "120ms ease", normal: "200ms ease" },
  z: { nav: 20, overlay: 40, dialog: 50 },
};

// Breakpoints and layout modes. These are the only numbers that cannot be CSS
// variables (media queries can't read them), so JS decides the layout and
// sets data-layout on the shell; CSS styles by that attribute.
export const breakpoints = {
  phoneMax: 599, // shortest side below 600 = phone
  tabletLandscapeMin: 1024, // width at or above this = full sidebar
};

export const LAYOUTS = {
  phonePortrait: "phone-portrait", // bottom tab bar, 1 column
  phoneLandscape: "phone-landscape", // compact top bar, 2 columns
  tabletPortrait: "tablet-portrait", // collapsible icon rail, 2 columns
  tabletLandscape: "tablet-landscape", // full sidebar, multi-column (desktop too)
};

export const gridColumns = {
  [LAYOUTS.phonePortrait]: 1,
  [LAYOUTS.phoneLandscape]: 2,
  [LAYOUTS.tabletPortrait]: 2,
  [LAYOUTS.tabletLandscape]: 3,
};

export function layoutFor(width, height) {
  const landscape = width > height;
  const phone = Math.min(width, height) <= breakpoints.phoneMax;
  if (phone) return landscape ? LAYOUTS.phoneLandscape : LAYOUTS.phonePortrait;
  if (width >= breakpoints.tabletLandscapeMin) return LAYOUTS.tabletLandscape;
  return LAYOUTS.tabletPortrait;
}
