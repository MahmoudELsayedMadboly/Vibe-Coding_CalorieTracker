// Nutrigo theme: the single source of every color, font, size, space, radius,
// shadow and breakpoint the new UI uses. Components never write raw values;
// they use these names (in JS) or the matching CSS variables (in ui.css).
//
// Source: Figma Community "Nutrigo - Health Nutrition & Diet Admin Dashboard"
// (Style & Component page). A second theme (dark mode, brand variants) is
// just another object with the same shape passed to applyTheme().
//
// Palette: Nutrigo's layout and components, toned down to an enterprise look
// (Mahmoud, 2026-12-13: "more enterprise & professional"): deep green
// primary, neutral grey surfaces, warm tones only as small accents, Inter,
// tighter radii, hairline borders. Every text pair meets 4.5:1.

export const lightTheme = {
  color: {
    // Surfaces (neutral, cool greys; no cream)
    page: "#F5F6F8",
    surface: "#FFFFFF",
    surfaceSubtle: "#F8F9FA", // value pills, row hover
    surfaceMuted: "#EEF0F3",
    surfaceCream: "#F1F3F5", // quiet buttons (name kept for compatibility)

    // Text
    text: "#1A2230",
    textStrong: "#0B1220",
    textSecondary: "#3D4654",
    textMuted: "#5B6472", // 6.0:1 on white, 5.5:1 on page
    textSubtle: "#8A93A0", // icons and decoration only
    textOnAccent: "#FFFFFF",
    textInverse: "#FFFFFF",

    // Lines
    border: "#E3E6EA",
    borderStrong: "#C5CBD3",
    focusRing: "#145A32",

    // Brand: "Forest Green + Sage" (Mahmoud's design system, 2026-12-15);
    // warm tones only as small accents
    accent: "#145A32",
    accentHover: "#0F4627",
    accentPressed: "#0B3A20",
    accentSoft: "#E8F5EC",
    accentText: "#145A32",
    secondary: "#2E7D32",
    sage: "#A8D5BA",
    light: "#F3FAF6",

    // Dark green sidebar / phone tab bar
    navBg: "#145A32",
    navText: "#E8F5EC", // 7.6:1 on navBg
    navTextMuted: "#C9E4D2", // 6.2:1 on navBg
    navActiveText: "#0D3F22",
    navHover: "rgba(255, 255, 255, 0.10)",
    navDivider: "rgba(255, 255, 255, 0.16)",
    saffron: "#9A6212", // amber accent (icons/text)
    saffronSoft: "#FDF3E1",
    orange: "#B4532A", // rust accent (badges, dots)
    orangeSoft: "#FCEDE6",
    orangeText: "#A3361F",

    // Status (chips, alerts)
    success: "#145A32",
    successSoft: "#E8F5EC",
    warning: "#8A5A0B",
    warningSoft: "#FDF3E1",
    danger: "#B42318",
    dangerStrong: "#D92D20",
    dangerSoft: "#FDECEA",
    dangerSubtle: "#FEF6F5",
    info: "#1D4E89",
    infoStrong: "#2E6BB8",
    infoSoft: "#E8F0FA",
    neutral: "#3D4654",
    neutralSoft: "#EEF0F3",

    // Macros (charts, macro pills)
    macroProtein: "#B4532A",
    macroCarbs: "#C08A2E",
    macroFat: "#2E7D32",

    overlay: "rgba(11, 18, 32, 0.45)",
    disabledBg: "#EEF0F3",
    disabledText: "#8A93A0",
  },

  font: {
    family: "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif",
    familyNumeric: "'Inter', system-ui, sans-serif",
  },

  fontSize: {
    xs: "11px",
    sm: "12px",
    md: "14px",
    lg: "16px",
    xl: "18px",
    "2xl": "20px",
    "3xl": "28px",
    "4xl": "32px",
    authTitle: "40px", // login title on the big login picture
  },
  fontWeight: { regular: 400, medium: 500, semibold: 600, bold: 700 },
  lineHeight: { tight: 1.1, snug: 1.3, normal: 1.5 },
  letterSpacing: { caps: "0.06em" },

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
    sm: "4px", // value pills, checkboxes
    md: "6px", // chips, small controls
    lg: "8px", // buttons, inputs, icon buttons
    xl: "8px", // nav items
    "2xl": "10px", // cards, dialogs
    pill: "999px", // count badges
    authCard: "24px", // login card
    dashboard: "14px", // dashboard cards (Forest Green design)
  },

  // Depth: layered soft shadows (Mahmoud asked for a more 3D feel).
  shadow: {
    none: "none",
    card: "0 1px 2px rgba(16, 24, 40, 0.06), 0 4px 12px rgba(16, 24, 40, 0.06)",
    cardHover: "0 2px 4px rgba(16, 24, 40, 0.06), 0 12px 24px rgba(16, 24, 40, 0.10)",
    raised: "0 2px 4px rgba(16, 24, 40, 0.06), 0 12px 24px rgba(16, 24, 40, 0.10)",
    dialog: "0 8px 16px rgba(16, 24, 40, 0.10), 0 24px 48px rgba(16, 24, 40, 0.18)",
    nav: "0 -1px 0 #E3E6EA, 0 -6px 16px rgba(16, 24, 40, 0.06)",
    sidebar: "1px 0 0 #E3E6EA, 6px 0 24px rgba(16, 24, 40, 0.04)",
    button: "0 1px 2px rgba(16, 24, 40, 0.14), 0 3px 8px rgba(20, 90, 50, 0.28), inset 0 1px 0 rgba(255, 255, 255, 0.20)",
    buttonHover: "0 2px 4px rgba(16, 24, 40, 0.14), 0 6px 14px rgba(20, 90, 50, 0.32), inset 0 1px 0 rgba(255, 255, 255, 0.20)",
    control: "0 1px 2px rgba(16, 24, 40, 0.06), inset 0 -1px 0 rgba(16, 24, 40, 0.05)",
    pressed: "inset 0 2px 4px rgba(16, 24, 40, 0.20)",
    inset: "inset 0 1px 2px rgba(16, 24, 40, 0.08)",
    tile: "inset 0 1px 0 rgba(255, 255, 255, 0.8), 0 2px 6px rgba(16, 24, 40, 0.10)",
    navActive: "inset 0 1px 0 rgba(255, 255, 255, 0.7), 0 1px 3px rgba(20, 90, 50, 0.18)",
    chip: "inset 0 0 0 1px rgba(16, 24, 40, 0.06)",
    progressFill: "inset 0 1px 0 rgba(255, 255, 255, 0.3)",
    focus: "0 0 0 3px #CDE8D6",
  },

  gradient: {
    accent: "linear-gradient(180deg, #2E7D32 0%, #145A32 100%)",
    accentHover: "linear-gradient(180deg, #27702B 0%, #0F4627 100%)",
    authPage: "linear-gradient(160deg, #F3FAF6 0%, #E8F5EC 55%, #D3EBDB 100%)", // login: soft green side
    surface: "linear-gradient(180deg, #FFFFFF 0%, #FAFBFC 100%)",
    control: "linear-gradient(180deg, #FFFFFF 0%, #F6F7F9 100%)",
    navActive: "linear-gradient(180deg, #C5E8A0 0%, #9CCC65 100%)", // lime pill on the dark sidebar
    nav: "linear-gradient(180deg, #1B6B3A 0%, #145A32 55%, #0F4627 100%)", // dark green sidebar
    iconPebble: "radial-gradient(circle at 35% 30%, #FFFFFF 0%, #F3FAF6 55%, #D3EBDB 100%)", // behind 3D menu icons,
    tileAccent: "linear-gradient(145deg, #F3FAF6 0%, #D3EBDB 100%)",
    tileSaffron: "linear-gradient(145deg, #FFF8EA 0%, #F8E2B8 100%)",
    tileOrange: "linear-gradient(145deg, #FEF3EE 0%, #F6D5C6 100%)",
    tileNeutral: "linear-gradient(145deg, #F7F8FA 0%, #E1E5EA 100%)",
    progress: "linear-gradient(180deg, #43A047 0%, #2E7D32 100%)",
    progressOver: "linear-gradient(180deg, #E5483C 0%, #B42318 100%)",
  },

  elevation: { lift: "-1px", liftHover: "-2px", artHover: "brightness(1.03) saturate(1.05)", artDisabled: "0.6", artFill: "blur(24px) saturate(1.1) brightness(1.02)" },

  size: {
    control: "44px", // minimum height of every button / input (a11y)
    controlSm: "36px", // visual size inside a 44px hit area only
    icon: "20px",
    iconSm: "16px",
    icon3d: "24px", // 3D image icons in nav
    icon3dTile: "40px", // 3D image icons in stat tiles
    icon3dPebble: "32px", // 3D menu icon on its round light badge (dark green menus)
    brandLogo: "36px", // leaf logo in the dark green menu
    kpiMin: "200px", // narrowest dashboard number card before it wraps
    donut: "150px", // ring chart on dashboard cards
    quickAction: "120px", // narrowest quick-action tile
    avatarSm: "36px", // initials circle in dashboard lists
    kpiIcon: "56px", // round icon badge on a dashboard number card
    sidebar: "223px",
    rail: "76px",
    topBar: "64px",
    bottomBar: "64px",
    contentMax: "1440px",
    dialog: "520px",
    authControl: "52px", // login inputs
    artButton: "192px", // artwork Log in button: ~43px tall at its 4.5:1 shape, min 44px
    // Login scene (Mahmoud's full login picture): its shape, and where the
    // live form sits on the picture's white card, in % of the picture.
    authSceneRatio: "1536 / 1024",
    authFormStart: "62%",
    authFormTop: "12%",
    authFormWidth: "33.4%",
    authFormHeight: "75%",
  },

  borderWidth: { thin: "1px", thick: "2px" },

  motion: { fast: "120ms ease", normal: "200ms ease", spin: "800ms linear infinite" },
  z: { nav: 20, overlay: 40, dialog: 50, toast: 1100 }, // toast stays above the older screens' modals (z-index 1000)
};

// Breakpoints and layout modes. These are the only numbers that cannot be CSS
// variables (media queries can't read them), so JS decides the layout and
// sets data-layout on the shell; CSS styles by that attribute.
export const fontStylesheet =
  "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";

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
