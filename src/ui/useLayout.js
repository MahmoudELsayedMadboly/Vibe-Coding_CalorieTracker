import { useSyncExternalStore } from "react";
import { layoutFor, gridColumns, LAYOUTS } from "../theme/tokens";

// Current layout mode from the window size and orientation:
// phone-portrait | phone-landscape | tablet-portrait | tablet-landscape.
function read() {
  if (typeof window === "undefined") return LAYOUTS.tabletLandscape;
  return layoutFor(window.innerWidth, window.innerHeight);
}

function subscribe(onChange) {
  window.addEventListener("resize", onChange);
  window.addEventListener("orientationchange", onChange);
  return () => {
    window.removeEventListener("resize", onChange);
    window.removeEventListener("orientationchange", onChange);
  };
}

export function useLayout() {
  return useSyncExternalStore(subscribe, read, () => LAYOUTS.tabletLandscape);
}

export function useGridColumns(overrides) {
  const layout = useLayout();
  return (overrides && overrides[layout]) || gridColumns[layout];
}

export { LAYOUTS };
