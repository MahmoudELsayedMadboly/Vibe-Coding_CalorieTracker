import { t } from "../../i18n";
import { Alert, Button, Field, TextInput } from "../../ui";
import { AuthLayout } from "./AuthLayout";

// Forced "Set new password" gate (status "required") and the load-failed
// state (any other non-clear status). Pure view; logic stays in App.jsx.
export function PasswordGateScreen({
  status,
  password,
  onPasswordChange,
  confirm,
  onConfirmChange,
  busy,
  error,
  onSubmit,
  loadErrorText,
  onRetry,
  onLogout,
}) {
  return (
    <AuthLayout>
      <div className="ct-auth-card-top">
        <div className="ct-auth-eyebrow">{t("app.eyebrow")}</div>
      </div>
      {status === "required" ? (
        <>
          <h1 className="ct-auth-title">{t("forcedPassword.title")}</h1>
          <p className="ct-auth-intro">{t("forcedPassword.intro")}</p>

          <Field label={t("password.new")}>
            {(p) => <TextInput {...p} type="password" value={password} onChange={(e) => onPasswordChange(e.target.value)} autoComplete="new-password" disabled={busy} />}
          </Field>
          <Field label={t("password.confirm")} hint={t("password.rules")}>
            {(p) => <TextInput {...p} type="password" value={confirm} onChange={(e) => onConfirmChange(e.target.value)} autoComplete="new-password" disabled={busy} />}
          </Field>

          <Button block onClick={onSubmit} disabled={busy} style={{ marginTop: "var(--ct-space-2)" }}>
            {busy ? t("common.pleaseWait") : t("forcedPassword.submit")}
          </Button>

          {error ? <Alert tone="danger" className="ct-auth-msg">{error}</Alert> : null}
        </>
      ) : (
        <>
          <h1 className="ct-auth-title">{t("loadFailed.title")}</h1>
          <p className="ct-auth-intro">{loadErrorText || t("loadFailed.body")}</p>
          <Button block onClick={onRetry}>{t("common.tryAgain")}</Button>
        </>
      )}

      <div className="ct-auth-switch">
        <Button variant="link" onClick={onLogout}>{t("app.logOut")}</Button>
      </div>
    </AuthLayout>
  );
}
