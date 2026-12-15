import { cx } from "./cx";

// Plain semantic table in a horizontally scrolling wrapper, so wide tables
// stay usable on phones. Callers keep writing <thead>/<tbody>/<tr>/<th>/<td>;
// add className="ct-num" on number columns to right-align them.
export function Table({ caption, className, children, ...rest }) {
  return (
    <div className="ct-table-wrap" role="region" aria-label={caption} tabIndex={caption ? 0 : undefined}>
      <table className={cx("ct-table", className)} {...rest}>
        {caption ? <caption className="ct-sr-only">{caption}</caption> : null}
        {children}
      </table>
    </div>
  );
}
