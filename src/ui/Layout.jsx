import { cx } from "./cx";
import { useGridColumns } from "./useLayout";

const gap = (n) => (n == null ? undefined : `var(--ct-space-${n})`);

// Vertical stack. gap = theme space step (0-12).
export function Stack({ gap: g = 4, as: Tag = "div", className, style, children, ...rest }) {
  return (
    <Tag className={cx("ct-stack", className)} style={{ gap: gap(g), ...style }} {...rest}>
      {children}
    </Tag>
  );
}

// Horizontal row that wraps. justify: start | between | end | center.
export function Row({ gap: g = 3, justify = "start", align = "center", as: Tag = "div", className, style, children, ...rest }) {
  const map = { start: "flex-start", between: "space-between", end: "flex-end", center: "center" };
  return (
    <Tag className={cx("ct-row", className)} style={{ gap: gap(g), justifyContent: map[justify], alignItems: align, ...style }} {...rest}>
      {children}
    </Tag>
  );
}

// Responsive grid: 1 column phone portrait, 2 phone landscape / tablet
// portrait, 3 tablet landscape and desktop. Override per layout with
// cols={{ "tablet-landscape": 4 }}. <div className="ct-span-all"> spans all.
export function Grid({ cols, gap: g = 4, className, style, children, ...rest }) {
  const n = useGridColumns(cols);
  return (
    <div className={cx("ct-grid", className)} style={{ "--ct-grid-cols": n, gap: gap(g), ...style }} {...rest}>
      {children}
    </div>
  );
}

// Page title + actions. Used inside content when the top bar title isn't enough.
export function PageHeader({ title, actions, as: Heading = "h1" }) {
  return (
    <div className="ct-page-header">
      <Heading className="ct-title">{title}</Heading>
      {actions ? <div className="ct-row" style={{ gap: "var(--ct-space-3)" }}>{actions}</div> : null}
    </div>
  );
}
