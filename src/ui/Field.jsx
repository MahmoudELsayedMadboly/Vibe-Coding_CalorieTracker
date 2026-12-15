import { forwardRef, useId } from "react";
import { Check } from "lucide-react";
import { cx } from "./cx";

// Label + control + hint/error, wired with ids for screen readers.
// The child is a render function receiving the a11y props:
//   <Field label={t("...")}>{(p) => <TextInput {...p} value=... />}</Field>
// hideLabel keeps the label for screen readers only (the placeholder shows it).
export function Field({ label, hideLabel = false, hint, error, className, children }) {
  const id = useId();
  const describedBy = error ? `${id}-err` : hint ? `${id}-hint` : undefined;
  return (
    <div className={cx("ct-field", className)}>
      {label ? (
        <label className={hideLabel ? "ct-sr-only" : "ct-label"} htmlFor={id}>
          {label}
        </label>
      ) : null}
      {children({ id, "aria-describedby": describedBy, "aria-invalid": error ? true : undefined })}
      {error ? (
        <div id={`${id}-err`} className="ct-error-text" role="alert">
          {error}
        </div>
      ) : hint ? (
        <div id={`${id}-hint`} className="ct-hint">
          {hint}
        </div>
      ) : null}
    </div>
  );
}

export const TextInput = forwardRef(function TextInput({ className, icon: Icon, ...rest }, ref) {
  const input = <input ref={ref} className={cx("ct-input", className)} {...rest} />;
  if (!Icon) return input;
  return (
    <div className="ct-input-wrap">
      <Icon aria-hidden="true" />
      {input}
    </div>
  );
});

export const Select = forwardRef(function Select({ className, children, ...rest }, ref) {
  return (
    <select ref={ref} className={cx("ct-input", className)} {...rest}>
      {children}
    </select>
  );
});

export const Textarea = forwardRef(function Textarea({ className, ...rest }, ref) {
  return <textarea ref={ref} className={cx("ct-input", className)} {...rest} />;
});

// Native checkbox (keyboard + forms work as usual) with the Nutrigo look.
export const Checkbox = forwardRef(function Checkbox({ label, className, ...rest }, ref) {
  return (
    <label className={cx("ct-check", className)}>
      <input ref={ref} type="checkbox" {...rest} />
      <span className="ct-check-box" aria-hidden="true">
        <Check strokeWidth={3} />
      </span>
      {label != null ? <span>{label}</span> : null}
    </label>
  );
});
