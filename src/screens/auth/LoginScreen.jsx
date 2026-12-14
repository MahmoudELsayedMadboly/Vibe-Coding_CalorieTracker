import { t } from "../../i18n";
import { Alert, Button, Field, TextInput } from "../../ui";
import { AuthLayout } from "./AuthLayout";
import buttonArt from "../../assets/auth/login-button.webp";

// Mahmoud's fresh-nutrition button artwork (its baked-in "Login" word and
// icon were removed; the label below is the live t() text).
const artStyle = {
  "--ct-btn-art": `url(${buttonArt})`,
  "--ct-btn-art-ratio": "1592 / 354",
  marginTop: "var(--ct-space-2)",
};

// Log in / Create an account. Pure view: all state and handlers stay in
// App.jsx exactly as before; this only lays them out.
export function LoginScreen({
  authMode,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  busy,
  error,
  notice,
  onSubmit,
  onToggleMode,
  languageToggle,
}) {
  const signup = authMode === "signup";
  return (
    <AuthLayout>
      <div className="ct-auth-card-top">
        <div className="ct-auth-eyebrow">{t("app.eyebrow")}</div>
        {/* Shows the other language in its own name; saved on this device
            and applied to the account on its first login. */}
        <Button variant="link" lang={languageToggle.lang} onClick={languageToggle.onClick}>
          {languageToggle.label}
        </Button>
      </div>
      <h1 className="ct-auth-title">{signup ? t("auth.signupTitle") : t("auth.loginTitle")}</h1>
      <div style={{ height: "var(--ct-space-4)" }} />

      <Field label={t("auth.email")}>
        {(p) => <TextInput {...p} type="email" value={email} onChange={(e) => onEmailChange(e.target.value)} autoComplete="email" />}
      </Field>
      <Field label={t("auth.password")} hint={signup ? t("password.rules") : undefined}>
        {(p) => (
          <TextInput
            {...p}
            type="password"
            value={password}
            onChange={(e) => onPasswordChange(e.target.value)}
            autoComplete={signup ? "new-password" : "current-password"}
          />
        )}
      </Field>

      <Button variant="art" onClick={onSubmit} disabled={busy} style={artStyle}>
        {busy ? t("common.pleaseWait") : signup ? t("auth.signUp") : t("auth.logIn")}
      </Button>

      {error ? <Alert tone="danger" className="ct-auth-msg">{error}</Alert> : null}
      {notice ? <Alert tone="success" className="ct-auth-msg">{notice}</Alert> : null}

      <div className="ct-auth-switch">
        {signup ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
        <Button variant="link" onClick={onToggleMode}>
          {signup ? t("auth.logIn") : t("auth.signUp")}
        </Button>
      </div>
    </AuthLayout>
  );
}
