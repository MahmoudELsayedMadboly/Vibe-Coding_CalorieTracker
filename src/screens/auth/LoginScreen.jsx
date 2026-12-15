import { ArrowRight, Leaf, Lock, Mail } from "lucide-react";
import { t } from "../../i18n";
import { Alert, Button, Field, TextInput } from "../../ui";
import { AuthLayout } from "./AuthLayout";

// Log in / Create an account, in Mahmoud's "Calorie Tracker" login design.
// Pure view: all state and handlers stay in App.jsx exactly as before; this
// only lays them out. (Remember me, Forgot password and Google sign-in from
// the design are new features and are not built here.)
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
      <h1 className="ct-auth-title ct-auth-title--center">{signup ? t("auth.signupTitle") : t("auth.loginTitle")}</h1>

      <div className="ct-auth-fields">
        <Field label={t("auth.email")} hideLabel>
          {(p) => (
            <TextInput
              {...p}
              icon={Mail}
              className="ct-auth-input"
              type="email"
              placeholder={t("auth.email")}
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
              autoComplete="email"
            />
          )}
        </Field>
        <Field label={t("auth.password")} hideLabel hint={signup ? t("password.rules") : undefined}>
          {(p) => (
            <TextInput
              {...p}
              icon={Lock}
              className="ct-auth-input"
              type="password"
              placeholder={t("auth.password")}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              autoComplete={signup ? "new-password" : "current-password"}
            />
          )}
        </Field>
      </div>

      <Button block className="ct-auth-submit" icon={Leaf} iconEnd={ArrowRight} onClick={onSubmit} disabled={busy}>
        <span className="ct-auth-submit-label">{busy ? t("common.pleaseWait") : signup ? t("auth.signUp") : t("auth.logIn")}</span>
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
