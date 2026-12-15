import { cx } from "./cx";

// Inline message box. tone: danger | success | info | warning.
// Errors are announced to screen readers as they appear.
export function Alert({ tone = "info", className, children }) {
  return (
    <div className={cx("ct-alert", `ct-alert--${tone}`, className)} role={tone === "danger" ? "alert" : "status"}>
      {children}
    </div>
  );
}
