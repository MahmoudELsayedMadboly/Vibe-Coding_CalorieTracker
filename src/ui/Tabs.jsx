import { useRef } from "react";
import { cx } from "./cx";

// Accessible tab list. items: [{ id, label }]. Arrow keys / Home / End move
// between tabs; the caller keeps owning the selected value.
export function Tabs({ items, value, onChange, label, className }) {
  const refs = useRef({});
  function onKeyDown(e, index) {
    const last = items.length - 1;
    const rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const prev = rtl ? "ArrowRight" : "ArrowLeft";
    let target = null;
    if (e.key === next) target = index === last ? 0 : index + 1;
    else if (e.key === prev) target = index === 0 ? last : index - 1;
    else if (e.key === "Home") target = 0;
    else if (e.key === "End") target = last;
    if (target === null) return;
    e.preventDefault();
    const item = items[target];
    onChange(item.id);
    refs.current[item.id]?.focus();
  }
  return (
    <div role="tablist" aria-label={label} className={cx("ct-tabs", className)}>
      {items.map((item, i) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => (refs.current[item.id] = el)}
            type="button"
            role="tab"
            id={`tab-${item.id}`}
            aria-selected={selected}
            aria-controls={item.panelId}
            tabIndex={selected ? 0 : -1}
            className="ct-tab"
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
