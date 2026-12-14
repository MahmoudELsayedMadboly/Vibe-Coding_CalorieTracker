import { t } from "../../i18n";
import { Button, Card, Field, TextInput } from "../../ui";

// "Suggest a new idea" / "Report a bug" box shown under the top bar.
// Pure view: text, flash and error state and the send handler come from App.
// As before, Send is a button click only (Enter does not submit).
function FeedbackField({ label, placeholder, value, onChange, onSend, flash, error }) {
  return (
    <Field label={label} error={error || undefined}>
      {(a11y) => (
        <>
          <div className="ct-input-row">
            <TextInput {...a11y} type="text" placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
            <Button variant="secondary" onClick={onSend}>
              {t("common.send")}
            </Button>
          </div>
          {flash ? <div className="ct-success-text">{t("feedback.thanks")}</div> : null}
        </>
      )}
    </Field>
  );
}

export function FeedbackBox({ idea, bug }) {
  return (
    <Card padded className="ct-feedback">
      <FeedbackField label={t("feedback.ideaLabel")} placeholder={t("feedback.ideaPlaceholder")} {...idea} />
      <FeedbackField label={t("feedback.bugLabel")} placeholder={t("feedback.bugPlaceholder")} {...bug} />
    </Card>
  );
}
