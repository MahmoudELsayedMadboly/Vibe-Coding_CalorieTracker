import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { IconButton } from "./Button";
import { useLayout } from "./useLayout";

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Modal dialog: centered on tablet/desktop, bottom sheet on phone portrait.
// Escape and the close button call onClose; focus is kept inside while open
// and returns to the opener afterwards. `closeLabel` = existing t() text.
export function Dialog({ open, onClose, title, closeLabel, actions, children }) {
  const titleId = useId();
  const panel = useRef(null);
  const layout = useLayout();

  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const first = panel.current?.querySelector(FOCUSABLE);
    (first || panel.current)?.focus();
    function onKey(e) {
      if (e.key === "Escape" && onClose) {
        e.stopPropagation();
        onClose();
      } else if (e.key === "Tab" && panel.current) {
        const nodes = [...panel.current.querySelectorAll(FOCUSABLE)];
        if (!nodes.length) return;
        const a = nodes[0];
        const z = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          z.focus();
        } else if (!e.shiftKey && document.activeElement === z) {
          e.preventDefault();
          a.focus();
        }
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      if (opener && opener.focus) opener.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div
      className="ct-dialog-backdrop"
      data-layout={layout}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && onClose) onClose();
      }}
    >
      <div ref={panel} className="ct-dialog" role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} tabIndex={-1}>
        <div className="ct-dialog-head">
          {title ? (
            <h2 id={titleId} className="ct-subtitle">
              {title}
            </h2>
          ) : (
            <span />
          )}
          {onClose && closeLabel ? <IconButton icon={X} label={closeLabel} variant="ghost" onClick={onClose} /> : null}
        </div>
        {children}
        {actions ? <div className="ct-dialog-actions">{actions}</div> : null}
      </div>
    </div>,
    document.body
  );
}
