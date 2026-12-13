import { useState } from "react";
import { Home, Users, ClipboardList, MessageSquare, Bell, Settings, Search, Plus, Save, Zap, Apple, Coffee, Moon, LogOut, User } from "lucide-react";
import { t } from "../../i18n";
import {
  AppShell, Button, IconButton, Card, CardHeader, StatCard, ValuePill, StatusChip, Table, Tabs, Dialog,
  Field, TextInput, Select, Textarea, Checkbox, Stack, Row, Grid,
} from "..";

// Sample data only; every visible word comes from an existing t() key.
export default function Preview() {
  const [view, setView] = useState("home");
  const [tab, setTab] = useState("log");
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(true);

  const nav = [
    { id: "home", label: t("nav.home"), icon: Home },
    { id: "clients", label: t("nav.clients"), icon: Users },
    { id: "plans", label: t("nav.plans"), icon: ClipboardList },
    { id: "chat", label: t("nav.chat"), icon: MessageSquare, badge: 6 },
    { id: "notifications", label: t("nav.notifications"), icon: Bell, badge: 2 },
    { id: "administration", label: t("nav.administration"), icon: Settings },
  ];

  return (
    <AppShell
      appName={t("app.title")}
      navItems={nav}
      currentId={view}
      onNavigate={setView}
      title={nav.find((n) => n.id === view)?.label}
      actions={
        <>
          <IconButton icon={Bell} label={t("nav.notifications")} dot />
          <IconButton icon={User} label={t("nav.account")} />
        </>
      }
      footerItem={{ label: t("app.logOut"), icon: LogOut, onSelect: () => {} }}
    >
      <Stack gap={6}>
        <Card>
          <Grid cols={{ "tablet-landscape": 4 }}>
            <StatCard icon={Zap} tone="accent" label={t("units.kcal")} value="1,850" unit={t("units.kcal")} />
            <StatCard icon={Apple} tone="saffron" label={t("meals.breakfast")} value="420" unit={t("units.kcal")} />
            <StatCard icon={Coffee} tone="orange" label={t("meals.lunch")} value="610" unit={t("units.kcal")} />
            <StatCard icon={Moon} tone="neutral" label={t("meals.dinner")} value="540" unit={t("units.kcal")} />
          </Grid>
        </Card>

        <Grid>
          <Card padded>
            <CardHeader title={t("log.addMeal")} />
            <Field label={t("log.itemName")}>{(p) => <TextInput {...p} placeholder={t("log.itemName")} />}</Field>
            <Field label={t("log.logUnder")} hint={t("log.manualEntry")}>
              {(p) => (
                <Select {...p}>
                  <option>{t("meals.breakfast")}</option>
                  <option>{t("meals.lunch")}</option>
                </Select>
              )}
            </Field>
            <Field label={t("log.caloriesPer100")} error={t("common.genericError")}>{(p) => <TextInput {...p} inputMode="numeric" />}</Field>
            <Field label={t("feedback.ideaLabel")}>{(p) => <Textarea {...p} placeholder={t("feedback.ideaPlaceholder")} />}</Field>
            <Checkbox label={t("common.on")} checked={checked} onChange={(e) => setChecked(e.target.checked)} />
          </Card>

          <Card padded>
            <CardHeader title={t("nav.profile")} />
            <Stack gap={3}>
              <Row>
                <Button icon={Save}>{t("common.save")}</Button>
                <Button variant="secondary">{t("common.close")}</Button>
              </Row>
              <Row>
                <Button variant="highlight" icon={Plus}>{t("log.logItem")}</Button>
                <Button variant="danger">{t("log.removeEntry")}</Button>
              </Row>
              <Row>
                <Button variant="link">{t("log.clearFilter")}</Button>
                <Button disabled>{t("common.saving")}</Button>
              </Row>
              <Row>
                <IconButton icon={Search} label={t("log.filterBy")} variant="outline" />
                <IconButton icon={Settings} label={t("nav.configuration")} variant="ghost" />
              </Row>
              <Button block onClick={() => setOpen(true)}>{t("common.send")}</Button>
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
              <StatusChip tone="accent">{t("meals.breakfast")}</StatusChip>
              <StatusChip tone="saffron">{t("meals.lunch")}</StatusChip>
              <StatusChip tone="orange">{t("meals.snack")}</StatusChip>
            </Row>
          </Card>

          <Card className="ct-span-all">
            <CardHeader title={t("log.myMeals")} actions={<Button icon={Plus}>{t("log.addMeal")}</Button>} />
            <Tabs
              label={t("nav.configuration")}
              value={tab}
              onChange={setTab}
              items={[
                { id: "log", label: t("nav.log") },
                { id: "history", label: t("nav.history") },
                { id: "plan", label: t("nav.plans") },
              ]}
            />
            <Table caption={t("log.myMeals")}>
              <thead>
                <tr>
                  <th>{t("common.date")}</th>
                  <th>{t("log.logUnder")}</th>
                  <th>{t("log.itemName")}</th>
                  <th className="ct-num">{t("log.gramsHeader")}</th>
                  <th className="ct-num">{t("log.caloriesHeader")}</th>
                </tr>
              </thead>
              <tbody>
                {[["2026-12-13", t("meals.breakfast"), "accent", 120, 310], ["2026-12-13", t("meals.lunch"), "saffron", 250, 540], ["2026-12-12", t("meals.snack"), "orange", 40, 180]].map(([d, m, tone, g, k], i) => (
                  <tr key={i} aria-selected={i === 1 ? true : undefined}>
                    <td>{d}</td>
                    <td><StatusChip tone={tone}>{m}</StatusChip></td>
                    <td>{m}</td>
                    <td className="ct-num"><ValuePill value={t("units.gramsValue", { value: g })} /></td>
                    <td className="ct-num">{t("units.kcalValue", { value: k })}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </Card>
        </Grid>
      </Stack>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t("feedback.bugLabel")}
        closeLabel={t("common.close")}
        actions={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>{t("common.close")}</Button>
            <Button onClick={() => setOpen(false)}>{t("common.send")}</Button>
          </>
        }
      >
        <Field label={t("feedback.bugLabel")}>{(p) => <Textarea {...p} placeholder={t("feedback.bugPlaceholder")} />}</Field>
      </Dialog>
    </AppShell>
  );
}
