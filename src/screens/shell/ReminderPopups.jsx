import { Bell, X } from "lucide-react";
import { t } from "../../i18n";
import { Button, IconButton } from "../../ui";

// Note-reminder pop-ups in the end-bottom corner (coach and owner).
// Pure view: App owns which pop-ups are showing and what closing does.
// popups: [{ key, kind: "pre" | "due", title, whenText }]
export function ReminderPopups({ popups, onClose, onCloseAll }) {
  if (popups.length === 0) return null;
  return (
    <div className="ct-reminders" role="region" aria-label={t("reminders.region")} aria-live="assertive">
      {popups.length > 1 && (
        <Button variant="secondary" onClick={onCloseAll}>
          {t("reminders.closeAll", { count: popups.length })}
        </Button>
      )}
      {popups.map((popup) => (
        <div key={popup.key} role="alert" className={popup.kind === "due" ? "ct-reminder ct-reminder--due" : "ct-reminder"}>
          <Bell className="ct-reminder-icon" aria-hidden="true" />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="ct-reminder-when">{popup.whenText}</div>
            <div className="ct-reminder-title" dir="auto">
              {popup.title}
            </div>
          </div>
          <IconButton icon={X} variant="ghost" label={t("reminders.closeFor", { title: popup.title })} title={t("common.close")} onClick={() => onClose(popup)} />
        </div>
      ))}
    </div>
  );
}
