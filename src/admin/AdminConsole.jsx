import { useState } from "react";
import { UserPlus } from "lucide-react";
import { supabase } from "../supabaseClient";
import { t } from "../i18n";

// The admin console: the screen only the system admin (role 1) sees.
//
// To add a new control to the console, add one entry to ADMIN_SECTIONS below
// and write its component in this folder. Each section gets the same `ui`
// object (App's shared styles and widgets), so it looks like the rest of the
// app. The tab strip appears by itself as soon as there is more than one
// section.
//
// Every section must be safe on its own: the console only hides itself from
// other roles, so anything it changes has to be checked on the server too
// (the create-user function already does this for creating owners).

const ADMIN_SECTIONS = [
  {
    id: "owners",
    get label() {
      return t("admin.sections.owners");
    },
    icon: UserPlus,
    Component: OwnersSection,
  },
];

export default function AdminConsole({ ui }) {
  const [sectionId, setSectionId] = useState(ADMIN_SECTIONS[0].id);

  const section = ADMIN_SECTIONS.find((s) => s.id === sectionId) || ADMIN_SECTIONS[0];
  const SectionComponent = section.Component;

  return (
    <div>
      {ADMIN_SECTIONS.length > 1 && (
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 4,
            marginBottom: 20,
            borderBottom: `1px solid ${ui.colors.GRID}`,
            paddingBottom: 12,
          }}
        >
          {ADMIN_SECTIONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSectionId(s.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 6,
                padding: "7px 14px",
                borderRadius: 4,
                border: `1px solid ${section.id === s.id ? ui.colors.TEAL : ui.colors.GRID}`,
                background: section.id === s.id ? ui.colors.TEAL_SOFT : ui.colors.PANEL,
                color: section.id === s.id ? ui.colors.TEAL : ui.colors.INK_SOFT,
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 12.5,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <s.icon size={14} />
              {s.label}
            </button>
          ))}
        </div>
      )}

      <SectionComponent ui={ui} />
    </div>
  );
}

// ---------- Owners: create an owner account ----------

// Turns a create-user failure into a message. `reason` is the code the
// function sends back.
function describeCreateOwnerError(reason) {
  switch (reason) {
    case "name_required":
      return t("admin.owners.errors.nameRequired");
    case "email_required":
      return t("admin.owners.errors.emailRequired");
    case "unauthorized":
    case "not_permitted":
    case "invalid_target_role":
      return t("admin.owners.errors.notPermitted");
    case "create_failed":
      return t("admin.owners.errors.createFailed");
    default:
      return t("admin.owners.errors.generic");
  }
}

// supabase.functions.invoke only hands back `data` for a 2xx answer. For a
// 4xx/5xx the JSON body (which carries the `reason`) is on error.context, so
// read it from there.
async function readFunctionAnswer(data, error) {
  if (data && typeof data === "object") {
    return data;
  }

  if (error && error.context && typeof error.context.json === "function") {
    try {
      return await error.context.json();
    } catch (readErr) {
      return null;
    }
  }

  return null;
}

function OwnersSection({ ui }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);

  async function submit(event) {
    event.preventDefault();
    setError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setError(describeCreateOwnerError("name_required"));
      return;
    }

    if (!trimmedEmail || !trimmedEmail.includes("@")) {
      setError(describeCreateOwnerError("email_required"));
      return;
    }

    setBusy(true);

    try {
      // Same function the owner and the coach use to add people. It checks on
      // the server that the caller is an admin, makes the login with a random
      // temporary password, and marks the account "must change password".
      const { data, error: invokeError } = await supabase.functions.invoke("create-user", {
        body: {
          target_role: "owner",
          email: trimmedEmail,
          name: trimmedName,
        },
      });

      const answer = await readFunctionAnswer(data, invokeError);

      if (answer && answer.ok) {
        setCreated({
          email: answer.email || trimmedEmail,
          tempPassword: answer.temp_password,
        });
        setName("");
        setEmail("");
      } else {
        setError(describeCreateOwnerError(answer && answer.reason));
      }
    } catch (err) {
      setError(describeCreateOwnerError(null));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ ...ui.panelStyle, maxWidth: 520 }}>
      <ui.SectionTitle>{t("admin.owners.title")}</ui.SectionTitle>

      <div style={{ fontSize: 12.5, color: ui.colors.INK_SOFT, marginBottom: 16, lineHeight: 1.5 }}>
        {t("admin.owners.intro")}
      </div>

      <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
        <div>
          <label htmlFor="admin-owner-name" style={ui.labelStyle}>
            {t("admin.owners.name")}
          </label>
          <input
            id="admin-owner-name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
            style={ui.inputStyle}
          />
        </div>

        <div>
          <label htmlFor="admin-owner-email" style={ui.labelStyle}>
            {t("admin.owners.email")}
          </label>
          <input
            id="admin-owner-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
            autoComplete="off"
            style={ui.inputStyle}
          />
        </div>

        {error && (
          <div
            role="alert"
            style={{ padding: "8px 10px", background: ui.colors.RED_SOFT, color: ui.colors.RED, borderRadius: 4, fontSize: 12 }}
          >
            {error}
          </div>
        )}

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" disabled={busy} style={{ ...ui.primaryButtonStyle, opacity: busy ? 0.6 : 1 }}>
            {busy ? t("admin.owners.creating") : t("admin.owners.create")}
          </button>
        </div>
      </form>

      {created && (
        <ui.CreatedCredentialsModal
          roleLabel={t("admin.owners.roleLabel")}
          credentials={created}
          onDone={() => setCreated(null)}
        />
      )}
    </div>
  );
}
