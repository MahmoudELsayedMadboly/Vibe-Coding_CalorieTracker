import { forwardRef } from "react";
import { cx } from "./cx";

// variant: primary (lime) | secondary (outlined) | quiet (cream) | highlight
// (saffron) | danger | link. Always at least 44px tall.
export const Button = forwardRef(function Button(
  { variant = "primary", block = false, icon: Icon, iconEnd: IconEnd, className, type = "button", children, ...rest },
  ref
) {
  return (
    <button ref={ref} type={type} className={cx("ct-btn", `ct-btn--${variant}`, block && "ct-btn--block", className)} {...rest}>
      {Icon ? <Icon aria-hidden="true" /> : null}
      {children}
      {IconEnd ? <IconEnd aria-hidden="true" /> : null}
    </button>
  );
});

// Square 44x44 icon button. `label` is required (screen readers, tooltip).
// variant: solid (white) | ghost | outline. `dot` shows the orange unread dot.
export const IconButton = forwardRef(function IconButton(
  { icon: Icon, label, variant = "solid", dot = false, className, type = "button", children, ...rest },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cx("ct-icon-btn", variant !== "solid" && `ct-icon-btn--${variant}`, className)}
      {...rest}
    >
      {Icon ? <Icon aria-hidden="true" /> : children}
      {dot ? <span className="ct-dot" aria-hidden="true" /> : null}
    </button>
  );
});
