import { useState } from "react";
import {
  Home, Users, ClipboardList, Bell, Settings, Search, Plus, Save, Zap,
  LogOut, User, UtensilsCrossed, Check, Send, Trash2, Beef, Wheat, Droplet,
} from "lucide-react";
import { t, useLanguage } from "../../i18n";
import { LoginScreen } from "../../screens/auth/LoginScreen";
import { PasswordGateScreen } from "../../screens/auth/PasswordGateScreen";
import { AuthStatusScreen } from "../../screens/auth/AuthLayout";
import { FeedbackBox } from "../../screens/shell/FeedbackBox";
import { ReminderPopups } from "../../screens/shell/ReminderPopups";
import sidebarLogo from "../../assets/dashboard/sidebar-logo.webp";
import sidebarPromo176 from "../../assets/dashboard/sidebar-promo-176.webp";
import sidebarPromo352 from "../../assets/dashboard/sidebar-promo-352.webp";
import {
  AppShell, Button, IconButton, Card, CardHeader, StatCard, ValuePill, ProgressBar, StatusChip, Table, Tabs, Dialog,
  Field, TextInput, Select, Textarea, Checkbox, Stack, Row, Grid, Chat3dIcon, Chat3dTileIcon,
  Home3dIcon, Meal3dIcon, Users3dIcon, Clients3dIcon, ProfileCard3dIcon, Settings3dIcon, Notes3dIcon, Bell3dIcon, User3dIcon,
  Clipboard3dIcon, Shield3dIcon, Sliders3dIcon, History3dIcon, Users3dTileIcon, Clients3dTileIcon,
  Dashboard, KpiRow, KpiCard, WidgetGrid, Widget, WidgetCard, DonutChart, QuickActions, Bell3dTileIcon, Notes3dTileIcon,
} from "..";

// Design preview only: sample data, no Supabase, no saving. All labels come
// from existing t() keys; names and foods below are sample data.
const CLIENTS = [
  { name: "Sara Ahmed", status: "active", target: 1800, today: 1640, plan: "2026-11-01" },
  { name: "Omar Khaled", status: "active", target: 2400, today: 2710, plan: "2026-10-15" },
  { name: "Lina Youssef", status: "invited", target: 1650, today: 0, plan: "2026-12-10" },
  { name: "Karim Nabil", status: "inactive", target: 2100, today: 0, plan: "2026-08-20" },
  { name: "Mona Fathy", status: "active", target: 1900, today: 1720, plan: "2026-11-20" },
];

const MEALS_TODAY = [
  { meal: "breakfast", food: "Oats with banana & honey", g: 250, k: 390 },
  { meal: "breakfast", food: "Boiled eggs", g: 100, k: 155 },
  { meal: "lunch", food: "Grilled chicken breast", g: 200, k: 330 },
  { meal: "lunch", food: "Brown rice", g: 180, k: 200 },
  { meal: "snack", food: "Greek yogurt", g: 170, k: 100 },
  { meal: "dinner", food: "Tuna salad", g: 220, k: 260 },
];

// Owner Home sample (the real text lives in App.jsx, still English only).
const OWNER_TEXT = ["Your coaches", "Clients", "View all clients →", "🔔 Upcoming reminders", "Today 4:30 PM", "Tomorrow 9:00 AM"];
const OWNER_PROFILE = ["Madboly Nutrition", "owner@example.com"];
const OWNER_DETAIL = ["2 invited, 9 active, 1 inactive", "6 invited, 170 active, 8 inactive"];

const NOTE_TITLES = ["Call Sara about her new plan", "Review Omar's check-in photos"];

const MESSAGES = [
  { me: false, text: "Great job hitting your protein yesterday! How did training go?", time: "09:12" },
  { me: true, text: "Thanks coach, legs day was hard but done 💪", time: "09:20" },
  { me: false, text: "Nice. Add 100 g rice after training today.", time: "09:22" },
];

const mealName = (m) =>
  ({ breakfast: t("meals.breakfast"), lunch: t("meals.lunch"), snack: t("meals.snack"), dinner: t("meals.dinner") })[m];
const mealTone = { breakfast: "accent", lunch: "saffron", snack: "orange", dinner: "neutral" };
const statusChip = (s) =>
  s === "active" ? <StatusChip tone="success">{t("status.active")}</StatusChip>
  : s === "invited" ? <StatusChip tone="info">{t("status.invited")}</StatusChip>
  : <StatusChip tone="neutral">{t("status.inactive")}</StatusChip>;

function OwnerHome({ go }) {
  const coaches = [
    { name: "Hani Emam", clients: 48, status: "active" },
    { name: "Sara Ahmed", clients: 32, status: "active" },
    { name: "Ali Hassan", clients: 26, status: "invited" },
  ];
  return (
    <Dashboard>
      <KpiRow>
        <KpiCard icon={Users3dTileIcon} label={OWNER_TEXT[0]} value={12} detail={OWNER_DETAIL[0]} />
        <KpiCard icon={Clients3dTileIcon} label={OWNER_TEXT[1]} value={184} detail={OWNER_DETAIL[1]} />
        <KpiCard icon={Bell3dTileIcon} label={OWNER_TEXT[3]} value={2} />
        <KpiCard icon={Chat3dTileIcon} label={t("nav.chat")} value={3} />
      </KpiRow>
      <WidgetGrid>
        <Widget size="half">
          <WidgetCard title={t("nav.clients")} action={<Button variant="link" onClick={() => go("clients")}>{OWNER_TEXT[2]}</Button>}>
            <DonutChart
              centerValue={184}
              centerLabel={t("nav.clients")}
              segments={[
                { id: "active", label: t("status.active"), value: 170, tone: "primary" },
                { id: "invited", label: t("status.invited"), value: 6, tone: "sage" },
                { id: "inactive", label: t("status.inactive"), value: 8, tone: "neutral" },
              ]}
            />
          </WidgetCard>
        </Widget>
        <Widget size="half">
          <WidgetCard title={OWNER_TEXT[0]} action={<Button variant="link">{t("nav.users")}</Button>}>
            {coaches.map((c) => (
              <div key={c.name} className="ct-list-row">
                <span className="ct-avatar" aria-hidden="true">{c.name.charAt(0)}</span>
                <div className="ct-list-row-main">
                  <div className="ct-list-row-title">{c.name}</div>
                  <span className="ct-list-row-meta"><Users size={14} aria-hidden="true" />{c.clients} {t("nav.clients")}</span>
                </div>
                <StatusChip tone={c.status === "active" ? "success" : "warning"}>{c.status === "active" ? t("status.active") : t("status.invited")}</StatusChip>
              </div>
            ))}
          </WidgetCard>
        </Widget>
        <Widget size="half">
          <section className="ct-card ct-card--padded ct-home-card">
            <h2 className="ct-subtitle ct-home-card-title">{OWNER_TEXT[3]}</h2>
            {NOTE_TITLES.map((title, i) => (
              <div key={title} className="ct-home-row">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong>{title}</strong>
                  <div className="ct-hint">{OWNER_TEXT[4 + i]}</div>
                </div>
                <IconButton icon={Check} variant="outline" label={title} />
              </div>
            ))}
          </section>
        </Widget>
        <Widget size="half">
          <WidgetCard>
            <QuickActions
              items={[
                { id: "users", label: t("nav.users"), icon: Users3dTileIcon, onSelect: () => go("clients") },
                { id: "clients", label: t("nav.clients"), icon: Clients3dTileIcon, onSelect: () => go("clients") },
                { id: "chat", label: t("nav.chat"), icon: Chat3dTileIcon, onSelect: () => go("chat") },
                { id: "notes", label: t("nav.notes"), icon: Notes3dTileIcon, onSelect: () => go("profile") },
              ]}
            />
          </WidgetCard>
        </Widget>
      </WidgetGrid>
    </Dashboard>
  );
}

function Clients() {
  const [q, setQ] = useState("");
  const rows = CLIENTS.filter((c) => c.name.toLowerCase().includes(q.toLowerCase()));
  return (
    <Card>
      <CardHeader actions={<Button icon={Plus}>{t("nav.clients")}</Button>}>
        <div style={{ flex: 1, minWidth: "calc(var(--ct-space-12) * 4)" }}>
          <TextInput icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("log.filterBy")} aria-label={t("log.filterBy")} />
        </div>
      </CardHeader>
      <Table caption={t("nav.clients")}>
        <thead>
          <tr>
            <th>{t("profile.name")}</th>
            <th>{t("profile.planDates")}</th>
            <th className="ct-num">{t("plan.dailyTarget")}</th>
            <th className="ct-num">{t("log.dailyTotal")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.name}>
              <td><strong>{c.name}</strong></td>
              <td>{c.plan}</td>
              <td className="ct-num">{t("units.kcalValue", { value: c.target })}</td>
              <td className="ct-num">{c.today ? <ValuePill value={t("units.kcalValue", { value: c.today })} /> : <span className="ct-text-muted">{t("history.notLogged")}</span>}</td>
              <td>{statusChip(c.status)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Card>
  );
}

function DailyLog() {
  const [rows, setRows] = useState(MEALS_TODAY);
  const [open, setOpen] = useState(false);
  const total = rows.reduce((s, r) => s + r.k, 0);
  return (
    <Stack gap={6}>
      <Card>
        <Grid cols={{ "tablet-landscape": 4 }}>
          <StatCard icon={Zap} tone="accent" label={t("log.dailyTotal")} value={total.toLocaleString()} unit={t("units.kcal")} footer={t("log.ofTarget", { actual: total, target: 1800 })} />
          <StatCard icon={Wheat} tone="saffron" label={t("plan.carbs")} value="182" unit="g" />
          <StatCard icon={Beef} tone="orange" label={t("plan.protein")} value="121" unit="g" />
          <StatCard icon={Droplet} tone="neutral" label={t("plan.fat")} value="48" unit="g" />
        </Grid>
      </Card>
      <Card>
        <CardHeader title={t("log.myMeals")} actions={<Button icon={Plus} onClick={() => setOpen(true)}>{t("log.addMeal")}</Button>} />
        <Table caption={t("log.myMeals")}>
          <thead>
            <tr>
              <th>{t("log.logUnder")}</th>
              <th>{t("log.itemName")}</th>
              <th className="ct-num">{t("log.gramsHeader")}</th>
              <th className="ct-num">{t("log.caloriesHeader")}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                <td><StatusChip tone={mealTone[r.meal]}>{mealName(r.meal)}</StatusChip></td>
                <td>{r.food}</td>
                <td className="ct-num"><ValuePill value={t("units.gramsValue", { value: r.g })} /></td>
                <td className="ct-num">{t("units.kcalValue", { value: r.k })}</td>
                <td className="ct-num">
                  <IconButton icon={Trash2} label={t("log.removeEntry")} variant="ghost" onClick={() => setRows(rows.filter((_, j) => j !== i))} />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Card>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("log.addMeal")}
        closeLabel={t("common.close")}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t("common.close")}</Button>
            <Button icon={Plus} onClick={() => { setRows([...rows, { meal: "snack", food: "Apple", g: 150, k: 78 }]); setOpen(false); }}>{t("log.logItem")}</Button>
          </>
        }
      >
        <Field label={t("log.logUnder")}>
          {(p) => (
            <Select {...p}>
              <option>{t("meals.breakfast")}</option><option>{t("meals.lunch")}</option><option>{t("meals.snack")}</option><option>{t("meals.dinner")}</option>
            </Select>
          )}
        </Field>
        <Field label={t("log.fromList")}>{(p) => <TextInput {...p} icon={Search} placeholder={t("log.allFoods")} />}</Field>
        <Field label={t("log.gramsHeader")}>{(p) => <TextInput {...p} inputMode="numeric" defaultValue="150" />}</Field>
      </Dialog>
    </Stack>
  );
}

function Chat() {
  const [msgs, setMsgs] = useState(MESSAGES);
  const [text, setText] = useState("");
  const send = () => { if (text.trim()) { setMsgs([...msgs, { me: true, text, time: "now" }]); setText(""); } };
  return (
    <Card padded>
      <CardHeader title={t("chat.yourCoach")} />
      <Stack gap={3} style={{ marginBottom: "var(--ct-space-5)" }}>
        {msgs.map((m, i) => (
          <div key={i} style={{
            alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: "80%", padding: "var(--ct-space-3) var(--ct-space-4)",
            borderRadius: "var(--ct-radius-2xl)", background: m.me ? "var(--ct-color-accent-soft)" : "var(--ct-color-surface-muted)",
          }}>
            <div>{m.text}</div>
            <div className="ct-text-muted" style={{ fontSize: "var(--ct-font-size-xs)", textAlign: "end" }}>{m.time}</div>
          </div>
        ))}
      </Stack>
      <Row gap={2} style={{ flexWrap: "nowrap" }}>
        <TextInput value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder={t("chat.placeholder")} aria-label={t("chat.placeholder")} />
        <IconButton icon={Send} label={t("common.send")} variant="outline" onClick={send} />
      </Row>
    </Card>
  );
}

function Profile() {
  const [tab, setTab] = useState("basic");
  const [goal, setGoal] = useState("cut");
  return (
    <Card padded>
      <Tabs label={t("nav.profile")} value={tab} onChange={setTab} items={[{ id: "basic", label: t("profile.basicInfo") }, { id: "goal", label: t("profile.goal") }]} />
      <div style={{ marginTop: "var(--ct-space-5)" }}>
        {tab === "basic" ? (
          <Grid cols={{ "tablet-landscape": 2, "phone-landscape": 2 }} gap={4}>
            <Field label={t("profile.name")}>{(p) => <TextInput {...p} defaultValue="Sara Ahmed" />}</Field>
            <Field label={t("profile.mobile")}>{(p) => <TextInput {...p} defaultValue="+20 100 000 0000" />}</Field>
            <Field label={t("profile.height")}>{(p) => <TextInput {...p} defaultValue="165" inputMode="numeric" />}</Field>
            <Field label={t("profile.startingWeight")} hint={t("profile.weightLocked")}>{(p) => <TextInput {...p} defaultValue="72" disabled />}</Field>
            <Field label={t("profile.activity")}>
              {(p) => <Select {...p}><option>{t("activity.light")}</option><option>{t("activity.moderate")}</option></Select>}
            </Field>
            <Field label={t("profile.healthNotes")}>{(p) => <Textarea {...p} placeholder={t("profile.healthNotesPlaceholder")} />}</Field>
          </Grid>
        ) : (
          <Stack gap={4}>
            <Row gap={2}>
              {["cut", "maintain", "bulk"].map((g) => (
                <Button key={g} variant={goal === g ? "primary" : "secondary"} onClick={() => setGoal(g)}>
                  {{ cut: t("profile.cut"), maintain: t("profile.maintain"), bulk: t("profile.bulk") }[g]}
                </Button>
              ))}
            </Row>
            <Checkbox label={t("notifications.dailySummary")} defaultChecked />
            <Checkbox label={t("notifications.warnLimit")} />
          </Stack>
        )}
      </div>
      <Row justify="end" style={{ marginTop: "var(--ct-space-4)" }}>
        <Button icon={Save}>{t("profile.saveConfig")}</Button>
      </Row>
    </Card>
  );
}

const menuIcons = () => [
  [Home3dIcon, t("nav.home")], [Clients3dIcon, t("nav.clients")], [Users3dIcon, t("nav.users")], [Clipboard3dIcon, t("nav.plans")], [Settings3dIcon, t("nav.administration")],
  [Chat3dIcon, t("nav.chat")], [Bell3dIcon, t("nav.notifications")], [Notes3dIcon, t("nav.notes")], [User3dIcon, t("nav.account")],
  [Shield3dIcon, t("nav.admin")], [ProfileCard3dIcon, t("nav.profile")], [Sliders3dIcon, t("nav.configuration")], [Meal3dIcon, t("nav.log")],
  [History3dIcon, t("nav.history")],
];

function Components() {
  return (
    <Grid>
      <Card padded className="ct-span-all">
        <CardHeader title={t("app.title")} />
        <Row style={{ gap: "var(--ct-space-6)" }}>
          {menuIcons().map(([Icon, label]) => (
            <Stack key={label} gap={2} style={{ alignItems: "center", width: "var(--ct-size-sidebar)", maxWidth: "calc(var(--ct-size-control) * 2.5)" }}>
              <Icon size="tile" />
              <span className="ct-hint">{label}</span>
            </Stack>
          ))}
        </Row>
      </Card>
      <Card padded>
        <CardHeader title={t("common.save")} />
        <Stack gap={3}>
          <Row><Button icon={Save}>{t("common.save")}</Button><Button variant="secondary">{t("common.close")}</Button></Row>
          <Row><Button variant="highlight" icon={Plus}>{t("log.logItem")}</Button><Button variant="danger">{t("log.removeEntry")}</Button></Row>
          <Row><Button variant="link">{t("log.clearFilter")}</Button><Button disabled>{t("common.saving")}</Button></Row>
          <Row><IconButton icon={Search} label={t("log.filterBy")} variant="outline" /><IconButton icon={Bell} label={t("nav.notifications")} dot /></Row>
        </Stack>
      </Card>
      <Card padded>
        <CardHeader title={t("nav.users")} />
        <Row gap={2}>
          <StatusChip tone="success">{t("status.active")}</StatusChip>
          <StatusChip tone="neutral">{t("status.inactive")}</StatusChip>
          <StatusChip tone="info">{t("status.invited")}</StatusChip>
          <StatusChip tone="warning">{t("status.draft")}</StatusChip>
          <StatusChip tone="danger">{t("status.exceeded")}</StatusChip>
          <StatusChip tone="success">{t("status.onTarget")}</StatusChip>
        </Row>
      </Card>
      <Card padded>
        <CardHeader title={t("log.caloriesPer100")} />
        <Field label={t("log.itemName")} error={t("log.selectOrType")}>{(p) => <TextInput {...p} />}</Field>
      </Card>
    </Grid>
  );
}

// Simulated sign-in flow: Log in -> Set new password -> app. Log out returns
// here. Nothing is sent anywhere.
function useDemoAuth() {
  const [stage, setStage] = useState("login"); // login | loading | gate | app
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [newPw, setNewPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [gateError, setGateError] = useState(null);
  const wait = (fn) => { setBusy(true); setTimeout(() => { setBusy(false); fn(); }, 700); };
  return {
    stage,
    login: {
      authMode: mode, email, onEmailChange: setEmail, password, onPasswordChange: setPassword, busy, error, notice,
      onSubmit: () => {
        setError(null); setNotice(null);
        if (!email || !password) return setError(t("auth.errors.missingFields"));
        wait(() => {
          if (mode === "signup") return setNotice(t("auth.signupNotice"));
          setStage("loading");
          setTimeout(() => setStage("gate"), 900);
        });
      },
      onToggleMode: () => { setMode(mode === "signup" ? "login" : "signup"); setError(null); setNotice(null); },
      languageToggle: { lang: "ar", label: t("language.ar"), onClick: () => {} },
    },
    gate: {
      status: "required", password: newPw, onPasswordChange: setNewPw, confirm, onConfirmChange: setConfirm, busy, error: gateError,
      onSubmit: () => {
        setGateError(null);
        if (newPw.length < 8) return setGateError(t("password.tooShort8"));
        if (newPw !== confirm) return setGateError(t("password.mismatch"));
        wait(() => setStage("app"));
      },
      onRetry: () => {},
      onLogout: () => setStage("login"),
    },
    logout: () => { setStage("login"); setPassword(""); setNewPw(""); setConfirm(""); },
  };
}

export default function Preview() {
  useLanguage();
  const auth = useDemoAuth();
  const [view, setView] = useState("home");
  const idea = useDemoFeedback(t("feedback.ideaEmpty"));
  const bug = useDemoFeedback(t("feedback.bugEmpty"));
  const [popups, setPopups] = useState(() => [
    { key: "a", kind: "pre", title: NOTE_TITLES[0], whenText: t("reminders.inOneHour", { time: "4:30 PM" }) },
    { key: "b", kind: "due", title: NOTE_TITLES[1], whenText: t("reminders.dueNow", { time: "3:30 PM" }) },
  ]);
  const closePopup = (p) => setPopups((prev) => prev.filter((x) => x.key !== p.key));
  if (auth.stage === "login") return <LoginScreen {...auth.login} />;
  if (auth.stage === "loading") return <AuthStatusScreen message={t("app.loadingData")} />;
  if (auth.stage === "gate") return <PasswordGateScreen {...auth.gate} />;
  const nav = [
    { id: "home", label: t("nav.home"), icon: Home3dIcon },
    { id: "log", label: t("nav.log"), icon: Meal3dIcon },
    { id: "clients", label: t("nav.clients"), icon: Clients3dIcon },
    { id: "chat", label: t("nav.chat"), icon: Chat3dIcon, badge: 3 },
    { id: "profile", label: t("nav.profile"), icon: ProfileCard3dIcon },
    { id: "administration", label: t("nav.administration"), icon: Settings3dIcon },
  ];
  const screens = { home: <OwnerHome go={setView} />, log: <DailyLog />, clients: <Clients />, chat: <Chat />, profile: <Profile />, administration: <Components /> };
  return (
    <AppShell
      appName={t("app.title")}
      eyebrow={t("app.eyebrow")}
      navLabel={t("app.title")}
      navItems={nav}
      currentId={view}
      onNavigate={setView}
      title={nav.find((n) => n.id === view)?.label}
      actions={<span className="ct-status-text">{t("app.savedStatus")}</span>}
      footerItem={{ label: t("app.logOut"), icon: LogOut, onSelect: auth.logout }}
      logo={sidebarLogo}
      profile={{ name: OWNER_PROFILE[0], detail: OWNER_PROFILE[1] }}
      sidebarExtra={<img src={sidebarPromo176} srcSet={`${sidebarPromo176} 1x, ${sidebarPromo352} 2x`} alt="" aria-hidden="true" />}
    >
      {screens[view]}
      <div style={{ marginTop: "var(--ct-space-7)" }}>
        <FeedbackBox idea={idea} bug={bug} />
      </div>
      <ReminderPopups popups={popups} onClose={closePopup} onCloseAll={() => setPopups([])} />
    </AppShell>
  );
}

// Feedback box demo: same checks as the app (empty text -> error), no saving.
function useDemoFeedback(emptyMessage) {
  const [value, setValue] = useState("");
  const [flash, setFlash] = useState(false);
  const [error, setError] = useState("");
  return {
    value,
    onChange: setValue,
    flash,
    error,
    onSend: () => {
      setError("");
      if (!value.trim()) { setError(emptyMessage); return; }
      setValue(""); setFlash(true); setTimeout(() => setFlash(false), 2500);
    },
  };
}
