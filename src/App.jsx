import { useState, useEffect, useMemo, useRef } from "react";
import { Plus, Trash2, Check, AlertTriangle, TrendingDown, Save, Home, Users, ClipboardList, Bell, Settings, MessageSquare, Pencil, X, Send, User, StickyNote, Clock, Search, Coffee, Dumbbell, Utensils, Zap, Moon, Apple, ChevronLeft, ChevronRight, Camera, Paperclip, FileText, Image as ImageIcon, ShieldCheck } from "lucide-react";
import { supabase } from "./supabaseClient";
import AdminConsole from "./admin/AdminConsole";
import { t, useLanguage, setLanguage, getLanguage, intlLocale, mirrorInRTL, readStoredLanguage } from "./i18n";

const INK = "#1B2430";
const INK_SOFT = "#5B6472";
const PAPER = "#F5F6F1";
const PANEL = "#FFFFFF";
const GRID = "#DDE1D6";
const TEAL = "#146B6B";
const TEAL_SOFT = "#DCEAE8";
const GREEN = "#3C7A42";
const GREEN_SOFT = "#E4EFE1";
const AMBER = "#B4790C";
const AMBER_SOFT = "#F5E9D3";
const RED = "#A13A2E";
const RED_SOFT = "#F5E0DC";
const MACRO_COLORS = { protein: TEAL, carbs: AMBER, fat: RED };

const TOLERANCE = 0.05;

const HISTORY_CHART_HEIGHT = 180;
const HISTORY_COL_WIDTH = 28;
const HISTORY_COL_GAP = 6;

// Labels in these lists are getters so they're read in the current
// language at render time.
const ACTIVITY_LEVELS = [
  { id: "sedentary", get label() { return t("activity.sedentary"); }, mult: 1.2 },
  { id: "light", get label() { return t("activity.light"); }, mult: 1.375 },
  { id: "moderate", get label() { return t("activity.moderate"); }, mult: 1.55 },
  { id: "active", get label() { return t("activity.active"); }, mult: 1.725 },
  { id: "very_active", get label() { return t("activity.veryActive"); }, mult: 1.9 },
];

const RATES = [
  { id: "mild", get label() { return t("rates.mild"); }, kcal: 250 },
  { id: "moderate", get label() { return t("rates.moderate"); }, kcal: 500 },
  { id: "aggressive", get label() { return t("rates.aggressive"); }, kcal: 750 },
];

// Display/picker order. meal_logs.meal and plan_foods.meal store these exact
// English strings, so they're only translated for display (mealLabel /
// courseLabel), never when saved or compared.
const MEALS = ["Breakfast", "Before training", "Lunch", "After training", "Dinner", "Snack"];
const COURSES = ["Main", "Side1", "Side2", "Drink", "Dessert"];

const MEAL_LABEL_KEYS = {
  Breakfast: "meals.breakfast",
  "Before training": "meals.beforeTraining",
  Lunch: "meals.lunch",
  "After training": "meals.afterTraining",
  Dinner: "meals.dinner",
  Snack: "meals.snack",
};
const COURSE_LABEL_KEYS = {
  Main: "courses.main",
  Side1: "courses.side1",
  Side2: "courses.side2",
  Drink: "courses.drink",
  Dessert: "courses.dessert",
};

function mealLabel(meal) {
  return MEAL_LABEL_KEYS[meal] ? t(MEAL_LABEL_KEYS[meal]) : meal;
}

function courseLabel(course) {
  return COURSE_LABEL_KEYS[course] ? t(COURSE_LABEL_KEYS[course]) : course;
}

const MEASUREMENT_FIELDS = [
  { key: "neck", get label() { return t("bodyParts.neck"); } },
  { key: "waist", get label() { return t("bodyParts.waist"); } },
  { key: "shoulder", get label() { return t("bodyParts.shoulder"); } },
  { key: "chest", get label() { return t("bodyParts.chest"); } },
  { key: "abdomen", get label() { return t("bodyParts.abdomen"); } },
  { key: "thighs", get label() { return t("bodyParts.thighs"); } },
];

function draftKey(userId) {
  return `calorie-tracker-draft-${userId}`;
}

function saveDraft(userId, data) {
  try {
    sessionStorage.setItem(draftKey(userId), JSON.stringify(data));
  } catch (err) {
    console.error("Draft save error:", err);
  }
}

function loadDraft(userId) {
  try {
    const raw = sessionStorage.getItem(draftKey(userId));
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    console.error("Draft load error:", err);
    return null;
  }
}

function clearDraft(userId) {
  try {
    sessionStorage.removeItem(draftKey(userId));
  } catch (err) {
    console.error("Draft clear error:", err);
  }
}

// Local calendar date (not UTC) — <input type="date"> works in the browser's
// local timezone, so using toISOString() here can shift the date by a day
// and desync it from the min/max the picker actually enforces.
function localDateStr(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function todayStr() {
  return localDateStr(new Date());
}

// Client files (Profile screen). Must match the "client-files" bucket and
// the client_files constraints in 20261012000000_client_files.sql.
const CLIENT_FILE_MAX_BYTES = 10 * 1024 * 1024;
const CLIENT_FILE_MAX_COUNT = 20;
const CLIENT_FILE_EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
const CLIENT_FILE_MIME_BY_EXT = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

// file.type can be empty (some Android pickers), so fall back to the
// extension. Returns null for anything not allowed.
function clientFileMimeType(file) {
  if (file.type) return CLIENT_FILE_EXT[file.type] ? file.type : null;
  const extMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
  return (extMatch && CLIENT_FILE_MIME_BY_EXT[extMatch[1].toLowerCase()]) || null;
}

function formatFileSize(bytes) {
  if (bytes < 1024) return t("units.bytes", { value: bytes });
  if (bytes < 1024 * 1024) return t("units.kilobytes", { value: Math.round(bytes / 1024) });
  return t("units.megabytes", { value: Number((bytes / (1024 * 1024)).toFixed(1)) });
}

function threeDaysAgoStr() {
  const d = new Date();
  d.setDate(d.getDate() - 3);
  return localDateStr(d);
}

function generateLinkCode() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  let code = "";
  for (let i = 0; i < 8; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// Pure calendar-date arithmetic on "YYYY-MM-DD" strings, done in UTC so DST
// shifts in the local timezone can't push the result onto the wrong day.
function parseDateStr(s) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function addDaysStr(s, days) {
  const d = parseDateStr(s);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetweenStr(a, b) {
  return Math.round((parseDateStr(b) - parseDateStr(a)) / 86400000);
}

function planDurationLabel(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return t("status.noPlan");
  const days = daysBetweenStr(dateFrom, dateTo);
  if (days < 0) return t("status.noPlan");
  const months = Math.max(1, Math.round(days / 30));
  return t("planDuration.months", { count: months });
}

// Whole years between a "YYYY-MM-DD" date of birth and today, done in UTC
// for the same DST-safety reason as the other calendar-date helpers above.
function calcAgeFromDOB(dobStr) {
  if (!dobStr) return null;

  const dob = parseDateStr(dobStr);
  const now = parseDateStr(todayStr());

  let age = now.getUTCFullYear() - dob.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dob.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dob.getUTCDate())) {
    age -= 1;
  }

  return age;
}

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "Oct 3". English keeps the fixed abbreviations; other languages use Intl
// (UTC, since the string is a calendar date).
function shortDayLabel(s) {
  const [, m, d] = s.split("-").map(Number);
  if (getLanguage() === "en") return `${MONTH_ABBR[m - 1]} ${d}`;
  return parseDateStr(s).toLocaleDateString(intlLocale(), { month: "short", day: "numeric", timeZone: "UTC" });
}

function computeBMI(profile) {
  const weight = Number(profile.weightKg) || 0;
  const heightM = (Number(profile.heightCm) || 0) / 100;

  if (weight <= 0 || heightM <= 0) {
    return null;
  }

  const bmi = weight / (heightM * heightM);
  const normalMin = 18.5 * heightM * heightM;
  const normalMax = 24.9 * heightM * heightM;

  // `category` is saved to profile.bmi_category_current, so it stays
  // English; screens show bmiCategoryLabel() instead.
  let category;
  let categoryKey;
  let status;

  if (bmi < 18.5) {
    category = "Underweight";
    categoryKey = "bmi.underweight";
    status = "yellow";
  } else if (bmi < 25) {
    category = "Normal weight";
    categoryKey = "bmi.normal";
    status = "green";
  } else if (bmi < 30) {
    category = "Overweight";
    categoryKey = "bmi.overweight";
    status = "red";
  } else if (bmi < 35) {
    category = "Obese (Class I)";
    categoryKey = "bmi.obese1";
    status = "red";
  } else if (bmi < 40) {
    category = "Obese (Class II)";
    categoryKey = "bmi.obese2";
    status = "red";
  } else {
    category = "Obese (Class III)";
    categoryKey = "bmi.obese3";
    status = "red";
  }

  let percentDiff = 0;
  let diffLabel = "within";

  if (weight > normalMax) {
    percentDiff = ((weight - normalMax) / normalMax) * 100;
    diffLabel = "above";
  } else if (weight < normalMin) {
    percentDiff = ((normalMin - weight) / normalMin) * 100;
    diffLabel = "below";
  }

  return { bmi, category, categoryKey, status, percentDiff, diffLabel };
}

function bmiCategoryLabel(bmiInfo) {
  return t(bmiInfo.categoryKey);
}

function bmiSentence(bmiInfo) {
  if (bmiInfo.status === "green") return t("bmi.sentenceWithin");
  const vars = { percent: bmiInfo.percentDiff.toFixed(1), category: bmiCategoryLabel(bmiInfo).toLowerCase() };
  return bmiInfo.diffLabel === "above" ? t("bmi.sentenceAbove", vars) : t("bmi.sentenceBelow", vars);
}

// Weight used for BMI and plan math: the most recent check-in that recorded
// a weight (body_measurements.weight_kg), else the fixed starting weight
// (profile.original_weight_kg). measuredAt and row are null for the fallback
// so the UI can label it "Starting weight" instead of a check-in date.
function resolveCurrentWeight(measurementRows, originalWeightKg) {
  const latest = sortMeasurementsNewestFirst(measurementRows).find(
    (m) => m.weight_kg !== null && m.weight_kg !== undefined
  );
  if (latest) return { weightKg: Number(latest.weight_kg), measuredAt: String(latest.measured_at).slice(0, 10), row: latest };
  const original = Number(originalWeightKg);
  return original > 0 ? { weightKg: original, measuredAt: null, row: null } : null;
}

// Newest check-in first; created_at breaks ties between entries on the same day.
function sortMeasurementsNewestFirst(measurementRows) {
  return [...(measurementRows || [])].sort((a, b) => {
    if (a.measured_at !== b.measured_at) return a.measured_at < b.measured_at ? 1 : -1;
    return (b.created_at || "").localeCompare(a.created_at || "");
  });
}

// Most recent check-in that recorded at least one body measurement. Resolved
// independently of resolveCurrentWeight(): a weight-only entry doesn't hide
// older measurements, and vice versa.
function resolveLatestMeasurements(measurementRows) {
  return (
    sortMeasurementsNewestFirst(measurementRows).find((m) =>
      MEASUREMENT_FIELDS.some((f) => m[f.key] !== null && m[f.key] !== undefined)
    ) || null
  );
}

function computePlan(profile, goal) {
  const weight = Number(profile.weightKg) || 0;
  const height = Number(profile.heightCm) || 0;
  const age = Number(profile.age) || 0;

  let bmr;

  if (profile.sex === "male") {
    bmr = 10 * weight + 6.25 * height - 5 * age + 5;
  } else {
    bmr = 10 * weight + 6.25 * height - 5 * age - 161;
  }

  const activityInfo = ACTIVITY_LEVELS.find((a) => a.id === profile.activity) || ACTIVITY_LEVELS[2];
  const tdee = bmr * activityInfo.mult;

  let targetCalories = tdee;

  if (goal.type === "cut" || goal.type === "bulk") {
    const rateInfo = RATES.find((r) => r.id === goal.rate) || RATES[1];
    const sign = goal.type === "cut" ? -1 : 1;
    targetCalories = tdee + sign * rateInfo.kcal;
  }

  let proteinPerKg;

  if (goal.type === "cut") {
    proteinPerKg = 2.0;
  } else if (goal.type === "bulk") {
    proteinPerKg = 1.8;
  } else {
    proteinPerKg = 1.6;
  }

  const proteinG = Math.round(weight * proteinPerKg);
  const fatG = Math.round((targetCalories * 0.27) / 9);
  const carbG = Math.round(Math.max(targetCalories - proteinG * 4 - fatG * 9, 0) / 4);

  return {
    calories: Math.round(targetCalories),
    protein: proteinG,
    carbs: carbG,
    fat: fatG,
  };
}

const COUNTRY_DIAL_CODES = [
  { label: "Egypt", code: "+20" },
  { label: "Saudi Arabia", code: "+966" },
  { label: "UAE", code: "+971" },
  { label: "Kuwait", code: "+965" },
  { label: "Qatar", code: "+974" },
  { label: "Bahrain", code: "+973" },
  { label: "Oman", code: "+968" },
  { label: "Jordan", code: "+962" },
  { label: "Lebanon", code: "+961" },
  { label: "Iraq", code: "+964" },
  { label: "Syria", code: "+963" },
  { label: "Yemen", code: "+967" },
  { label: "Libya", code: "+218" },
  { label: "Tunisia", code: "+216" },
  { label: "Algeria", code: "+213" },
  { label: "Morocco", code: "+212" },
  { label: "Sudan", code: "+249" },
  { label: "Palestine", code: "+970" },
  { label: "United States/Canada", code: "+1" },
  { label: "United Kingdom", code: "+44" },
  { label: "Germany", code: "+49" },
  { label: "France", code: "+33" },
  { label: "Italy", code: "+39" },
  { label: "Spain", code: "+34" },
  { label: "Turkey", code: "+90" },
  { label: "India", code: "+91" },
  { label: "Pakistan", code: "+92" },
  { label: "China", code: "+86" },
  { label: "Russia", code: "+7" },
  { label: "Brazil", code: "+55" },
  { label: "Australia", code: "+61" },
];

function splitPhoneByDialCode(phone) {
  if (!phone) return { code: "+20", number: "" };
  const byLongestCode = [...COUNTRY_DIAL_CODES].sort((a, b) => b.code.length - a.code.length);
  const match = byLongestCode.find((c) => phone.startsWith(c.code));
  if (!match) return { code: "+20", number: phone.replace(/\D/g, "") };
  return { code: match.code, number: phone.slice(match.code.length) };
}

// owner_coaches.status lifecycle: invited → active (first password change,
// set by a DB trigger) → inactive (owner deactivated).
const COACH_STATUSES = ["invited", "active", "inactive"];

function coachStatusMeta(status) {
  if (status === "active") return { label: t("status.active"), color: GREEN, soft: GREEN_SOFT };
  if (status === "inactive") return { label: t("status.inactive"), color: INK_SOFT, soft: GRID };
  return { label: t("status.invited"), color: AMBER, soft: AMBER_SOFT };
}

// coach_clients.status follows the same invited → active → inactive
// lifecycle as owner_coaches.status, so the badge reads it the same way.
function clientStatusMeta(status) {
  return coachStatusMeta(status);
}

function CoachStatusBadge({ status }) {
  const meta = coachStatusMeta(status);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 8px",
        borderRadius: 4,
        background: meta.soft,
        color: meta.color,
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 10.5,
        fontWeight: 700,
        textTransform: "uppercase",
        letterSpacing: 0.4,
      }}
    >
      {meta.label}
    </span>
  );
}

// The Edge Function's JSON body. supabase.functions.invoke puts a non-2xx
// response in `error` (body unread) instead of `data`, so read it from there
// too — that's where a { ok: false, reason } rejection can end up.
async function invokeEdgeFunction(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (!error) return data;
  if (error.context && typeof error.context.json === "function") {
    try {
      const parsed = await error.context.json();
      if (parsed && typeof parsed === "object") return parsed;
    } catch (_) {
      // Not JSON; fall through to the original error.
    }
  }
  throw error;
}

// client_profile.plan_status lifecycle:
//   no_plan  — no plan_foods rows yet
//   draft    — plan saved but never sent (plan_sent_at is null)
//   active   — plan sent to the client
//   inactive — coach deactivated a previously sent plan
// plan_foods is the source of truth for whether a plan exists at all, so a
// stored status without any foods (or a legacy null with foods) is
// normalized here rather than trusted as-is.
function resolvePlanStatus(storedStatus, hasFoods) {
  if (!hasFoods) return "no_plan";
  if (storedStatus === "active" || storedStatus === "inactive" || storedStatus === "draft") return storedStatus;
  return "draft";
}

// Coach-facing status. Unsent changes (draft rows) show as "Draft" even
// when the client still sees an active/inactive published plan underneath.
function coachPlanStatus(storedStatus, hasPublished, hasDraft) {
  return hasDraft ? "draft" : resolvePlanStatus(storedStatus, hasPublished);
}

// Splits a client's plan_foods rows into the published plan
// (is_draft = false, what the client sees) and the coach's draft.
// Coach screens show the draft when one exists.
function splitPlanVersions(rows) {
  const draft = rows.filter((r) => r.is_draft);
  const published = rows.filter((r) => !r.is_draft);
  return {
    hasDraft: draft.length > 0,
    hasPublished: published.length > 0,
    coachRows: draft.length > 0 ? draft : published,
  };
}

function planStatusMeta(status) {
  if (status === "active") return { label: t("status.active"), color: GREEN, soft: GREEN_SOFT };
  if (status === "draft") return { label: t("status.draft"), color: TEAL, soft: TEAL_SOFT };
  if (status === "inactive") return { label: t("status.inactive"), color: INK_SOFT, soft: "#EEEEEC" };
  return { label: t("status.noPlan"), color: INK_SOFT, soft: "#EEEEEC" };
}

function eventKindLabel(kind) {
  return kind === "time" ? "Time" : "Threshold";
}

// Renders a coach_event_types default_value / client_event_assignments
// override_value jsonb ({ time } or { percent }) for display.
function formatEventValue(kind, value) {
  if (kind === "time") return (value && value.time) || "—";
  return value && value.percent != null ? `${value.percent}%` : "—";
}

function PlanStatusBadge({ status }) {
  const meta = planStatusMeta(status);

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        padding: "3px 10px",
        borderRadius: 4,
        background: meta.soft,
        color: meta.color,
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 10.5,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: 0.4,
      }}
    >
      {meta.label}
    </span>
  );
}

function UnreadBadge({ count }) {
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: 16,
        height: 16,
        padding: "0 4px",
        borderRadius: 8,
        background: RED,
        color: "#FFFFFF",
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 10,
        fontWeight: 700,
        marginInlineStart: "auto",
      }}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}

// Maps a create-user `reason` to a message. roleLabel is the kind of
// account being created ("client", "coach") for the generic fallback.
function describeCreateUserError(reason, roleLabel) {
  switch (reason) {
    case "not_a_coach":
      return "Your account isn't set up as a coach, so you can't add clients.";
    case "invite_failed":
      return "The invite couldn't be sent. Please try again.";
    case "email_required":
      return "Enter an email address.";
    default:
      return reason ? `Couldn't add ${roleLabel}: ${reason}` : `Couldn't add ${roleLabel}. Please try again.`;
  }
}

// Maps an edit-user `reason` to a message, like describeCreateUserError.
function describeEditUserError(reason, roleLabel) {
  switch (reason) {
    case "email_required":
      return "Enter an email address.";
    default:
      return reason ? `Couldn't update ${roleLabel}: ${reason}` : `Couldn't update ${roleLabel}. Please try again.`;
  }
}

// Supabase Auth error codes with their own translated message.
const AUTH_ERROR_KEYS = {
  invalid_credentials: "auth.errors.invalidCredentials",
  email_not_confirmed: "auth.errors.emailNotConfirmed",
  over_request_rate_limit: "auth.errors.rateLimited",
  over_email_send_rate_limit: "auth.errors.rateLimited",
  user_already_exists: "auth.errors.alreadySignedUp",
  email_exists: "auth.errors.alreadySignedUp",
  weak_password: "auth.errors.weakPassword",
  same_password: "auth.errors.samePassword",
  signup_disabled: "auth.errors.signupDisabled",
};

// Message for a caught Supabase error. Supabase's own messages are English
// only, so English keeps showing them as before, and other languages show
// the translated message for a known auth code or the given fallback key.
function errorText(err, fallbackKey) {
  if (getLanguage() === "en") return err && err.message ? err.message : t(fallbackKey);
  const codeKey = err && err.code && AUTH_ERROR_KEYS[err.code];
  return t(codeKey || fallbackKey);
}

// "Couldn't X: <Supabase message>" in English, as before; other languages
// get the translated sentence without the English-only reason.
function errorWithReason(err, reasonKey, genericKey) {
  if (getLanguage() !== "en") return t(genericKey);
  return t(reasonKey, { reason: err && err.message ? err.message : t("common.unknownError") });
}

// The screen each role lands on after login (and after the forced
// password change). The system admin starts on the admin console; clients
// and standalone users start on "setup".
function homeViewForRole(roleId) {
  if (roleId === 1) return "admin";
  if (roleId === 2 || roleId === 4) return "home";
  return "setup";
}

// Total calories for a list of meal_logs entries. Shared by the client's
// Daily log / History and the coach's Client Meal Log so both show the
// exact same number.
function sumCalories(entries) {
  return entries.reduce((sum, e) => sum + (e.calories || 0), 0);
}

// "green" within ±TOLERANCE of target, "yellow" under, "red" over. Used for
// every on/under/over-target colour in the app (client screens, coach
// dashboard's Needs attention card, coach Client Meal Log).
function statusFor(actual, target) {
  if (target <= 0) return "green";

  const low = target * (1 - TOLERANCE);
  const high = target * (1 + TOLERANCE);

  if (actual > high) return "red";
  if (actual < low) return "yellow";
  return "green";
}

// Labels are getters so they're read in the current language at render time.
const STATUS_META = {
  green: { color: GREEN, soft: GREEN_SOFT, get label() { return t("status.onTarget"); }, icon: Check },
  red: { color: RED, soft: RED_SOFT, get label() { return t("status.exceeded"); }, icon: AlertTriangle },
  yellow: { color: AMBER, soft: AMBER_SOFT, get label() { return t("status.belowTarget"); }, icon: TrendingDown },
};

function StatusBadge({ status }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        padding: "3px 8px",
        borderRadius: 4,
        background: meta.soft,
        color: meta.color,
        fontFamily: "'IBM Plex Mono', monospace",
        fontSize: 10.5,
        fontWeight: 600,
        textTransform: "uppercase",
        letterSpacing: 0.4,
      }}
    >
      <Icon size={11} strokeWidth={2.5} />
      {meta.label}
    </span>
  );
}

function MetricRow({ label, actual, target, unit }) {
  const status = statusFor(actual, target);
  const meta = STATUS_META[status];
  const pct = target > 0 ? Math.min((actual / target) * 100, 160) : 0;

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 6 }}>
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{label}</span>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5 }}>
            {Math.round(actual)}
            {unit} <span style={{ color: INK_SOFT }}>/ {Math.round(target)}{unit}</span>
          </span>
          <StatusBadge status={status} />
        </div>
      </div>
      <div style={{ position: "relative", height: 10, background: PAPER, border: `1px solid ${GRID}`, borderRadius: 3, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            insetInlineStart: `${(100 - TOLERANCE * 100)}%`,
            width: `${TOLERANCE * 2 * 100}%`,
            top: 0,
            bottom: 0,
            background: GREEN_SOFT,
          }}
        />
        <div
          style={{
            position: "absolute",
            insetInlineStart: 0,
            width: `${pct}%`,
            top: 0,
            bottom: 0,
            borderInlineEnd: `2px solid ${meta.color}`,
          }}
        />
      </div>
    </div>
  );
}

// Daily target block: calories as the headline number, macros as a dot
// legend underneath. Used on the client's My Plan screen and on the coach's
// Plan Builder / Plan Details screens. Missing values render as "—".
function DailyTargetCard({ calories, protein, carbs, fat, style }) {
  const show = (v) => (v === null || v === undefined || v === "" ? "—" : v);

  return (
    <div
      style={{
        display: "inline-block",
        maxWidth: "100%",
        boxSizing: "border-box",
        padding: "10px 14px",
        background: TEAL_SOFT,
        borderRadius: 6,
        ...style,
      }}
    >
      <div
        style={{
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: 11,
          fontWeight: 700,
          color: TEAL,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        }}
      >
        {t("plan.dailyTarget")}
      </div>
      <div style={{ display: "flex", alignItems: "baseline", gap: 5, margin: "2px 0 8px" }}>
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700, lineHeight: 1.1, color: INK }}>
          {show(calories)}
        </span>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: INK_SOFT }}>{t("units.kcal")}</span>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", columnGap: 16, rowGap: 4 }}>
        {[
          { key: "protein", label: t("plan.protein"), value: protein },
          { key: "carbs", label: t("plan.carbs"), value: carbs },
          { key: "fat", label: t("plan.fat"), value: fat },
        ].map((m) => (
          <span key={m.key} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, whiteSpace: "nowrap" }}>
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: MACRO_COLORS[m.key], flexShrink: 0 }} />
            <span style={{ color: INK_SOFT }}>{m.label}</span>
            <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, color: INK }}>{m.value === null || m.value === undefined || m.value === "" ? "—" : t("units.gramsValue", { value: m.value })}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

// Shared "cards per meal" layout used by the coach's Plan Builder, the
// coach's Plan Details screen, and the client's My Plan screen — all three
// display the same grouped meal/course/food structure, editable only in
// the Plan Builder (via onRemoveFood).
function MealPlanCards({ foods, onRemoveFood }) {
  const mealsWithFood = MEALS.filter((mealName) => foods.some((f) => f.meal === mealName));
  if (mealsWithFood.length === 0) return null;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 16 }}>
      {mealsWithFood.map((mealName) => {
        const mealFoods = foods.filter((f) => f.meal === mealName);

        return (
          <div key={mealName} style={{ background: PANEL, border: `1px solid ${GRID}`, borderRadius: 6, padding: 14 }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                padding: "4px 8px",
                background: TEAL_SOFT,
                borderRadius: 4,
                marginBottom: 10,
              }}
            >
              <span
                style={{
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 14,
                  fontWeight: 700,
                  color: TEAL,
                  textTransform: "uppercase",
                  letterSpacing: 0.5,
                }}
              >
                {mealLabel(mealName)}
              </span>
            </div>

            {COURSES.map((courseName) => {
              const courseFoods = mealFoods.filter((f) => (f.course || "Main") === courseName);
              if (courseFoods.length === 0) return null;

              return (
                <div key={courseName} style={{ marginBottom: 8 }}>
                  <div
                    style={{
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: 11,
                      fontWeight: 700,
                      color: GREEN,
                      background: GREEN_SOFT,
                      textTransform: "uppercase",
                      letterSpacing: 0.5,
                      padding: "2px 8px",
                      borderRadius: 4,
                      display: "inline-block",
                    }}
                  >
                    {courseLabel(courseName)}
                  </div>
                  {courseFoods.map((f) => (
                    <div key={f.id} style={foodRowStyle}>
                      <div>
                        <div dir="auto" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{f.name}</div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                          {t("plan.foodRow", { grams: f.grams, calories: f.calories })}
                        </div>
                      </div>
                      {onRemoveFood && (
                        <button onClick={() => onRemoveFood(f.id)} style={iconButtonStyle} aria-label={t("plan.removeFood")}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export default function CalorieTrackerApp() {
  const [session, setSession] = useState(undefined);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authError, setAuthError] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState(null);

  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [setupSavedFlash, setSetupSavedFlash] = useState(false);
  const [view, setView] = useState("setup");
  const [configTab, setConfigTab] = useState("profile");
  const [adminTab, setAdminTab] = useState("planTypes");
  const [notificationSettings, setNotificationSettings] = useState(null);
  const [thresholdPercentDraft, setThresholdPercentDraft] = useState("");
  const telegramPollRef = useRef(null);
  const [roleId, setRoleId] = useState(null);

  const [eventTypes, setEventTypes] = useState([]);
  const [eventTypesLoading, setEventTypesLoading] = useState(false);
  const [eventTypesError, setEventTypesError] = useState(null);
  const [placeholders, setPlaceholders] = useState([]);
  const [eventTypeFormOpen, setEventTypeFormOpen] = useState(false);
  const [editingEventTypeId, setEditingEventTypeId] = useState(null);
  const [eventTypeFormName, setEventTypeFormName] = useState("");
  const [eventTypeFormKind, setEventTypeFormKind] = useState("threshold");
  const [eventTypeFormTimeValue, setEventTypeFormTimeValue] = useState("");
  const [eventTypeFormPercentValue, setEventTypeFormPercentValue] = useState("");
  const [eventTypeFormMessage, setEventTypeFormMessage] = useState("");
  const [eventTypeFormBusy, setEventTypeFormBusy] = useState(false);
  const [eventTypeFormError, setEventTypeFormError] = useState(null);
  const eventTypeMessageRef = useRef(null);

  const [notifView, setNotifView] = useState("byEvent");
  const [notifDetailEventTypeId, setNotifDetailEventTypeId] = useState(null);
  const [notifDetailClientId, setNotifDetailClientId] = useState(null);
  const [notifDetailRows, setNotifDetailRows] = useState([]);
  const [notifDetailLoading, setNotifDetailLoading] = useState(false);
  const [notifDetailError, setNotifDetailError] = useState(null);
  const [notifPickerOpen, setNotifPickerOpen] = useState(false);
  const [notifPickerCheckedIds, setNotifPickerCheckedIds] = useState([]);
  const [notifPickerBusy, setNotifPickerBusy] = useState(false);
  const [notifPickerError, setNotifPickerError] = useState(null);
  const [notifOverrideEditingId, setNotifOverrideEditingId] = useState(null);
  const [notifOverrideDraft, setNotifOverrideDraft] = useState("");
  const [notifOverrideBusy, setNotifOverrideBusy] = useState(false);
  const [notifOverrideError, setNotifOverrideError] = useState(null);
  const [notifRemoveBusyId, setNotifRemoveBusyId] = useState(null);

  const [clientDetailCopyBusy, setClientDetailCopyBusy] = useState(false);
  const [clientDetailCopyFlash, setClientDetailCopyFlash] = useState(null);

  const [clients, setClients] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(false);
  const [clientsError, setClientsError] = useState(null);
  const [clientsView, setClientsView] = useState("grid");
  const [clientsPage, setClientsPage] = useState(1);
  // Optional { label, ids } narrowing of the Clients grid, set from the Home
  // "Needs attention" card's "+N more" link.
  const [clientsIdFilter, setClientsIdFilter] = useState(null);
  const [selectedClientId, setSelectedClientId] = useState(null);

  // Coach Home dashboard cards. Each section keeps its own
  // { status: "loading" | "ready" | "error", data, error } so one failing
  // query never blanks the others.
  const [homeAttention, setHomeAttention] = useState({ status: "loading", data: null, error: null });
  const [homePending, setHomePending] = useState({ status: "loading", data: null, error: null });
  const [homeUnread, setHomeUnread] = useState({ status: "loading", data: null, error: null });
  const [homeActivity, setHomeActivity] = useState({ status: "loading", data: null, error: null });
  const [homeReminders, setHomeReminders] = useState({ status: "loading", data: null, error: null });

  // Coach's read-only Client Meal Log (view "client-meal-log", for selectedClientId).
  const [mealLogDate, setMealLogDate] = useState(todayStr());
  const [mealLogDay, setMealLogDay] = useState({ status: "loading", data: null, error: null });
  const [mealLogTrend, setMealLogTrend] = useState({ status: "loading", data: null, error: null });
  // "<clientId>|<date>" of the latest meal-log request, so a slow response
  // for a previous day can't overwrite the one now on screen.
  const mealLogRequestKeyRef = useRef(null);

  // Coach's full-screen check-in History (view "client-checkin-history", for
  // selectedClientId). The ref holds the client of the latest request so a
  // slow response for a previous client can't overwrite the current one.
  const [checkInHistory, setCheckInHistory] = useState({ status: "loading", data: null, error: null });
  const checkInHistoryClientRef = useRef(null);
  // Progress photo shown full-size over the page (Client Details and History).
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  // Coach Notes tab (coach_notes table).
  const [notes, setNotes] = useState([]);
  const [notesLoading, setNotesLoading] = useState(false);
  const [notesError, setNotesError] = useState(null);
  const [notesSearch, setNotesSearch] = useState("");
  const [notesView, setNotesView] = useState("list");
  const [editingNote, setEditingNote] = useState(null);
  const [noteFormTitle, setNoteFormTitle] = useState("");
  const [noteFormContent, setNoteFormContent] = useState("");
  const [noteFormReminderOn, setNoteFormReminderOn] = useState(false);
  const [noteFormReminderAt, setNoteFormReminderAt] = useState("");
  const [noteFormBusy, setNoteFormBusy] = useState(false);
  const [noteFormError, setNoteFormError] = useState(null);
  // Reminder pop-ups (coaches and owners). The mute flag lives on
  // user_info.reminder_sound_muted; the refresh key tells the watcher to
  // reload after a note or reminder changes.
  const [reminderSoundMuted, setReminderSoundMuted] = useState(false);
  const [notificationPermission, setNotificationPermission] = useState(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  );
  const [reminderRefreshKey, setReminderRefreshKey] = useState(0);
  // Set right before navigating to Plans so the "reset Plans to list" effect
  // opens the builder for this client instead.
  const pendingPlanBuilderClientIdRef = useRef(null);
  const [addClientName, setAddClientName] = useState("");
  const [addClientEmail, setAddClientEmail] = useState("");
  const [addClientPhoneCountryCode, setAddClientPhoneCountryCode] = useState("+20");
  const [addClientPhoneNumber, setAddClientPhoneNumber] = useState("");
  const [addClientPlanTypeId, setAddClientPlanTypeId] = useState("");
  const [addClientBusy, setAddClientBusy] = useState(false);
  const [addClientMessage, setAddClientMessage] = useState(null);
  const [createdClientCredentials, setCreatedClientCredentials] = useState(null);

  // Owner Home / Users: this owner's coaches (owner_coaches), same
  // { status, data, error } shape as the coach Home cards.
  const [ownerCoaches, setOwnerCoaches] = useState({ status: "loading", data: null, error: null });
  // Owner Clients screen: every client of this owner's coaches, from the
  // owner_list_clients() RPC (name, email, coach, link status, first login).
  const [ownerClients, setOwnerClients] = useState({ status: "loading", data: null, error: null });
  const [ownerClientsSearch, setOwnerClientsSearch] = useState("");
  const [ownerClientsFilter, setOwnerClientsFilter] = useState("all");
  const [ownerClientBusyId, setOwnerClientBusyId] = useState(null);
  const [ownerClientsActionError, setOwnerClientsActionError] = useState(null);
  const [newCoachFormOpen, setNewCoachFormOpen] = useState(false);
  const [newCoachName, setNewCoachName] = useState("");
  const [newCoachEmail, setNewCoachEmail] = useState("");
  const [newCoachPhoneCountryCode, setNewCoachPhoneCountryCode] = useState("+20");
  const [newCoachPhoneNumber, setNewCoachPhoneNumber] = useState("");
  const [newCoachBusy, setNewCoachBusy] = useState(false);
  const [newCoachError, setNewCoachError] = useState(null);
  const [createdCoachCredentials, setCreatedCoachCredentials] = useState(null);
  // Set while the New coach form is editing an existing coach (edit-user).
  const [editingCoachId, setEditingCoachId] = useState(null);
  const [coachesNameFilter, setCoachesNameFilter] = useState("");
  const [coachesStatusFilter, setCoachesStatusFilter] = useState("all");
  const [coachesPage, setCoachesPage] = useState(1);

  // Owner's Coach Details screen, mirroring the coach's clientDetail state.
  const [selectedCoachId, setSelectedCoachId] = useState(null);
  const [coachDetail, setCoachDetail] = useState(null);
  const [coachDetailLoading, setCoachDetailLoading] = useState(false);
  const [coachDetailError, setCoachDetailError] = useState(null);
  const [coachDetailBusy, setCoachDetailBusy] = useState(false);
  const [coachDetailFlash, setCoachDetailFlash] = useState(null);
  const [editingClientId, setEditingClientId] = useState(null);

  const [clientDetail, setClientDetail] = useState(null);
  const [clientDetailLoading, setClientDetailLoading] = useState(false);
  const [clientDetailError, setClientDetailError] = useState(null);
  const [clientDetailBusy, setClientDetailBusy] = useState(false);
  const [clientDetailFlash, setClientDetailFlash] = useState(null);

  const [planTypes, setPlanTypes] = useState([]);
  const [planTypesLoading, setPlanTypesLoading] = useState(false);
  const [planTypesError, setPlanTypesError] = useState(null);
  const [newPlanTypeName, setNewPlanTypeName] = useState("");
  const [addPlanTypeBusy, setAddPlanTypeBusy] = useState(false);
  const [addPlanTypeError, setAddPlanTypeError] = useState(null);

  const [globalFoods, setGlobalFoods] = useState([]);
  const [globalFoodsLoading, setGlobalFoodsLoading] = useState(false);
  const [globalFoodsError, setGlobalFoodsError] = useState(null);
  const [selectedGlobalFoodIds, setSelectedGlobalFoodIds] = useState([]);
  const [transferBusy, setTransferBusy] = useState(false);
  const [transferError, setTransferError] = useState(null);

  const [editingFoodId, setEditingFoodId] = useState(null);
  const [editFoodName, setEditFoodName] = useState("");
  const [editFoodCalPer100g, setEditFoodCalPer100g] = useState("");
  const [editFoodError, setEditFoodError] = useState(null);
  const [editFoodBusy, setEditFoodBusy] = useState(false);

  const [plansView, setPlansView] = useState("list");
  const [clientPlanSummaries, setClientPlanSummaries] = useState({});
  const [clientPlanSummariesLoading, setClientPlanSummariesLoading] = useState(false);
  const [clientPlanStatuses, setClientPlanStatuses] = useState({});

  const [planBuilderClientId, setPlanBuilderClientId] = useState(null);
  const [clientPlanFoods, setClientPlanFoods] = useState([]);
  const [clientPlanLoading, setClientPlanLoading] = useState(false);
  const [clientPlanError, setClientPlanError] = useState(null);
  const [clientPlanName, setClientPlanName] = useState("");
  const [clientPlanDateFrom, setClientPlanDateFrom] = useState("");
  const [clientPlanDateTo, setClientPlanDateTo] = useState("");
  const [clientPlanStatus, setClientPlanStatus] = useState(null);
  const [clientPlanSuggestedCalories, setClientPlanSuggestedCalories] = useState(null);
  const [clientPlanTargetCalories, setClientPlanTargetCalories] = useState("");
  const [clientPlanTargetProtein, setClientPlanTargetProtein] = useState("");
  const [clientPlanTargetCarb, setClientPlanTargetCarb] = useState("");
  const [clientPlanTargetFat, setClientPlanTargetFat] = useState("");
  const [newClientPlanFood, setNewClientPlanFood] = useState({ foodKey: "", grams: "", calories: "", meal: "Breakfast", course: "Main" });
  const [clientPlanAddError, setClientPlanAddError] = useState(null);
  const [clientPlanSaveBusy, setClientPlanSaveBusy] = useState(false);
  const [clientPlanSaveError, setClientPlanSaveError] = useState(null);
  const [clientPlanSendBusy, setClientPlanSendBusy] = useState(false);
  const [clientPlanSendError, setClientPlanSendError] = useState(null);

  const [planDetailsClientId, setPlanDetailsClientId] = useState(null);
  const [planDetailsLoading, setPlanDetailsLoading] = useState(false);
  const [planDetailsError, setPlanDetailsError] = useState(null);
  const [planDetailsFoods, setPlanDetailsFoods] = useState([]);
  const [planDetailsStatus, setPlanDetailsStatus] = useState(null);
  const [planDetailsDeactivateBusy, setPlanDetailsDeactivateBusy] = useState(false);
  const [planDetailsTargets, setPlanDetailsTargets] = useState({ calories: null, protein: null, carbs: null, fat: null });
  const [planDetailsToggleError, setPlanDetailsToggleError] = useState(null);
  const [planDetailsHasDraft, setPlanDetailsHasDraft] = useState(false);
  const [planDetailsDraftBusy, setPlanDetailsDraftBusy] = useState(null);
  const [planDetailsDraftError, setPlanDetailsDraftError] = useState(null);
  const [clientPlanHasDraft, setClientPlanHasDraft] = useState(false);
  const [clientPlanDiscardBusy, setClientPlanDiscardBusy] = useState(false);
  const [planListSendingClientId, setPlanListSendingClientId] = useState(null);
  const [planListSendError, setPlanListSendError] = useState(null);
  const [planDetailsRemoveBusy, setPlanDetailsRemoveBusy] = useState(false);

  const [ownPlanStatus, setOwnPlanStatus] = useState("active");

  // The other side of the open chat thread: a client (coach view), the
  // owner (coach view), or a coach (owner view). Clients use myCoachId.
  const [chatPeerId, setChatPeerId] = useState(null);
  // Coach view: the owner they belong to, pinned at the top of their chat list.
  const [chatOwner, setChatOwner] = useState(null);
  const [myCoachId, setMyCoachId] = useState(null);
  const [myCoachName, setMyCoachName] = useState(null);
  const [myCoachLoading, setMyCoachLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [chatError, setChatError] = useState(null);
  const [chatInput, setChatInput] = useState("");
  const [chatSending, setChatSending] = useState(false);
  const [chatSendError, setChatSendError] = useState(null);
  const [chatUnreadByClient, setChatUnreadByClient] = useState({});

  const [profile, setProfile] = useState({ sex: "male", age: 30, dateOfBirth: "", healthNotes: "", originalWeightKg: 75, heightCm: 175, activity: "moderate" });
  const [coachOwnedInfo, setCoachOwnedInfo] = useState({ name: "", email: "", phone: "", planDateFrom: null, planDateTo: null, planTypeName: null });
  const [coachSetPlanTargets, setCoachSetPlanTargets] = useState({ calories: null, protein: null, carb: null, fat: null });

  const [measurements, setMeasurements] = useState([]);
  const [newMeasurement, setNewMeasurement] = useState({ date: todayStr(), weightKg: "", neck: "", waist: "", shoulder: "", chest: "", abdomen: "", thighs: "" });
  const [measurementSaving, setMeasurementSaving] = useState(false);
  const [measurementError, setMeasurementError] = useState(null);

  const [photos, setPhotos] = useState([]);
  const [newPhotoDate, setNewPhotoDate] = useState(todayStr());
  const [photoFile, setPhotoFile] = useState(null);
  const photoFileInputRef = useRef(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [photoError, setPhotoError] = useState(null);

  const [clientFiles, setClientFiles] = useState([]);
  const [clientFilesLoading, setClientFilesLoading] = useState(false);
  const [clientFilesError, setClientFilesError] = useState(null);
  const [clientFileUploads, setClientFileUploads] = useState([]);
  const [clientFileDeletingId, setClientFileDeletingId] = useState(null);
  const clientFileInputRef = useRef(null);

  const [accountEmail, setAccountEmail] = useState("");
  const [avatarPath, setAvatarPath] = useState(null);
  const [avatarUrl, setAvatarUrl] = useState(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const avatarFileInputRef = useRef(null);

  const language = useLanguage();
  const [languageSaving, setLanguageSaving] = useState(false);
  const [languageFlash, setLanguageFlash] = useState(false);
  const [languageError, setLanguageError] = useState(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordFlash, setPasswordFlash] = useState(false);

  // Forced password change (user_info.must_change_password), checked by
  // load() on every login. Keyed by user id and "unknown" until that read
  // succeeds — the render gate fails closed, so the app stays hidden until
  // it's "clear" for the user who is actually signed in.
  const [passwordGate, setPasswordGate] = useState({ userId: null, status: "unknown" });
  const [forcedPassword, setForcedPassword] = useState("");
  const [forcedPasswordConfirm, setForcedPasswordConfirm] = useState("");
  const [forcedPasswordBusy, setForcedPasswordBusy] = useState(false);
  const [forcedPasswordError, setForcedPasswordError] = useState(null);
  // Set once auth.updateUser succeeds, so a retry after the flag re-read
  // failed doesn't re-submit the password (Supabase rejects an unchanged one).
  const forcedPasswordUpdatedRef = useRef(false);

  // Organization name on the Account screen. For an owner it's their own
  // user_info.organization_name (editable); for a coach it's read-only,
  // fetched from their owner's row via owner_coaches.
  const [organizationName, setOrganizationName] = useState("");
  const [organizationNameDraft, setOrganizationNameDraft] = useState("");
  const [organizationNameSaving, setOrganizationNameSaving] = useState(false);
  const [organizationNameFlash, setOrganizationNameFlash] = useState(false);
  const [organizationNameError, setOrganizationNameError] = useState(null);

  const [goal, setGoal] = useState({ type: "maintain", rate: "moderate" });
  const [planOverride, setPlanOverride] = useState(null);
  const [foods, setFoods] = useState([]);
  const [logs, setLogs] = useState({});
  const [selectedDate, setSelectedDate] = useState(todayStr());
  const [logMeal, setLogMeal] = useState("Breakfast");

  const [newFood, setNewFood] = useState({ personalFoodId: "", grams: "", calories: "", meal: "Breakfast", course: "Main" });
  const [addFoodError, setAddFoodError] = useState(null);
  const [personalFoods, setPersonalFoods] = useState([]);
  const [newPersonalFood, setNewPersonalFood] = useState({ name: "", calPer100g: "" });
  const [personalFoodError, setPersonalFoodError] = useState(null);
  const [entryFoodId, setEntryFoodId] = useState("");
  const [customName, setCustomName] = useState("");
  const [entryGrams, setEntryGrams] = useState("");
  const [entryCalPer100g, setEntryCalPer100g] = useState("");
  const [entryError, setEntryError] = useState(null);
  const [savedPlanOverride, setSavedPlanOverride] = useState(null);
  const [planDateFrom, setPlanDateFrom] = useState("");
  const [planDateTo, setPlanDateTo] = useState("");
  const [planName, setPlanName] = useState("");
  const [comparisonDate, setComparisonDate] = useState(todayStr());
  const [tableFilterType, setTableFilterType] = useState("");
  const [tableFilterDateFrom, setTableFilterDateFrom] = useState("");
  const [tableFilterDateTo, setTableFilterDateTo] = useState("");
  const [tableFilterMeal, setTableFilterMeal] = useState("");
  const [tableFilterFood, setTableFilterFood] = useState("");
  const [tablePage, setTablePage] = useState(1);

  const [ideaText, setIdeaText] = useState("");
  const [ideaError, setIdeaError] = useState(null);
  const [ideaFlash, setIdeaFlash] = useState(false);
  const [bugText, setBugText] = useState("");
  const [bugError, setBugError] = useState(null);
  const [bugFlash, setBugFlash] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));

    // supabase-js re-checks the session whenever the tab becomes visible
    // again and emits SIGNED_IN / TOKEN_REFRESHED with a fresh session object
    // for the same user. Every loader effect depends on `session`, so
    // swapping the object would refetch every screen and wipe unsaved form
    // state (e.g. the Plan Builder). The client keeps the refreshed token
    // internally; React only needs a new object when the user changes.
    const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession((prev) => {
        const sameUser = prev && newSession && prev.user && newSession.user && prev.user.id === newSession.user.id;
        if (sameUser && (event === "SIGNED_IN" || event === "TOKEN_REFRESHED")) return prev;
        return newSession;
      });
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    return () => {
      if (telegramPollRef.current) clearInterval(telegramPollRef.current);
    };
  }, []);

  // Keep the draft in sync with the last-saved value, but only when that
  // saved value actually changes (initial load, or our own onBlur save) —
  // never on every keystroke, which would fight the user's typing.
  useEffect(() => {
    setThresholdPercentDraft(notificationSettings?.threshold_percent ?? "");
  }, [notificationSettings?.threshold_percent]);

  function passwordStrengthError(pw) {
    if (pw.length < 8) return t("password.tooShort8");
    if (!/[a-z]/.test(pw)) return t("password.needsLowercase");
    if (!/[A-Z]/.test(pw)) return t("password.needsUppercase");
    if (!/[0-9]/.test(pw)) return t("password.needsNumber");
    if (!/[^A-Za-z0-9]/.test(pw)) return t("password.needsSpecial");
    return null;
  }

  async function handleAuthSubmit() {
    setAuthError(null);
    setAuthNotice(null);

    if (!authEmail || !authPassword) {
      setAuthError(t("auth.errors.missingFields"));
      return;
    }

    if (authMode === "signup") {
      const strengthError = passwordStrengthError(authPassword);
      if (strengthError) {
        setAuthError(strengthError);
        return;
      }
    }

    setAuthBusy(true);

    try {
      if (authMode === "signup") {
        const { data, error } = await supabase.auth.signUp({ email: authEmail, password: authPassword });
        if (error) throw error;

        // Supabase returns a "fake" user with no error when the email is already
        // registered and confirmed (this is intentional, to avoid leaking which
        // emails exist). An empty identities array is the documented way to tell.
        if (data && data.user && data.user.identities && data.user.identities.length === 0) {
          setAuthError(t("auth.errors.alreadySignedUp"));
        } else {
          setAuthNotice(t("auth.signupNotice"));
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: authEmail, password: authPassword });
        if (error) throw error;
      }
    } catch (err) {
      setAuthError(errorText(err, "common.genericError"));
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleLogout() {
    if (session && session.user) clearDraft(session.user.id);
    await supabase.auth.signOut();
    setLoaded(false);
  }

  useEffect(() => {
    if (!session) return;

    async function load() {
      const userId = session.user.id;

      setLoaded(false);
      setPasswordGate({ userId, status: "unknown" });
      setForcedPassword("");
      setForcedPasswordConfirm("");
      setForcedPasswordError(null);
      forcedPasswordUpdatedRef.current = false;

      try {
        // Read before anything else so a later load failure can't leave the
        // gate open. A missing user_info row (legacy standalone user) means
        // no forced change; a query error leaves the gate "unknown".
        const { data: gateRow, error: gateErr } = await supabase
          .from("user_info")
          .select("must_change_password, role_id")
          .eq("id", userId)
          .maybeSingle();
        if (gateErr) throw gateErr;

        // Supabase Auth doesn't know about owner_coaches, so a coach the
        // owner deactivated can still sign in. Sign them straight back out
        // before anything renders.
        if (gateRow && gateRow.role_id === 2) {
          const { data: coachLink, error: coachLinkErr } = await supabase
            .from("owner_coaches")
            .select("status")
            .eq("coach_id", userId)
            .maybeSingle();
          if (coachLinkErr) throw coachLinkErr;
          if (coachLink && coachLink.status === "inactive") {
            await supabase.auth.signOut();
            setAuthError("Your account has been deactivated by your organization owner. Contact them for access.");
            return;
          }
        }

        setPasswordGate({ userId, status: gateRow && gateRow.must_change_password ? "required" : "clear" });

        let { data: profileRow, error: profileErr } = await supabase
          .from("profile")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();
        if (profileErr) throw profileErr;

        if (!profileRow) {
          const { data: legacyProfile, error: legacyErr } = await supabase
            .from("profile")
            .select("*")
            .is("user_id", null)
            .limit(1)
            .maybeSingle();
          if (legacyErr) throw legacyErr;

          if (legacyProfile) {
            // First login ever: claim all unowned legacy rows across every table.
            await supabase.from("profile").update({ user_id: userId }).is("user_id", null);
            await supabase.from("food_list").update({ user_id: userId }).is("user_id", null);
            await supabase.from("plan_foods").update({ user_id: userId }).is("user_id", null);
            await supabase.from("meal_logs").update({ user_id: userId }).is("user_id", null);

            const { data: claimed, error: reErr } = await supabase
              .from("profile")
              .select("*")
              .eq("user_id", userId)
              .maybeSingle();
            if (reErr) throw reErr;
            profileRow = claimed;
          } else {
            const { data: created, error: createErr } = await supabase
              .from("profile")
              .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: false })
              .select()
              .single();
            if (createErr) throw createErr;
            profileRow = created;
          }
        }

        let { data: notifRow, error: notifErr } = await supabase
          .from("notification_settings")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();
        if (notifErr) throw notifErr;

        if (!notifRow) {
          const { data: createdNotif, error: createNotifErr } = await supabase
            .from("notification_settings")
            .upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: false })
            .select()
            .single();
          if (createNotifErr) throw createNotifErr;
          notifRow = createdNotif;
        }

        setNotificationSettings(notifRow);

        console.log("[roleId debug] querying user_info for userId:", userId);

        const { data: userInfoRow, error: userInfoErr } = await supabase
          .from("user_info")
          .select("role_id, first_login_at, name, email, phone, avatar_path, language_preference, organization_name")
          .eq("id", userId)
          .maybeSingle();

        console.log("[roleId debug] userInfoErr:", userInfoErr);
        console.log("[roleId debug] raw userInfoRow:", userInfoRow);

        if (userInfoErr) throw userInfoErr;

        setAccountEmail(userInfoRow?.email || "");
        // language_preference is NOT NULL DEFAULT 'en', so it can't say
        // whether the user ever chose. On their first login (first_login_at
        // still empty, set further down) the language picked on this
        // device's login screen wins and is saved to the account; after
        // that the account's value wins. Anything but "ar" means English.
        if (userInfoRow && !userInfoRow.first_login_at) {
          const deviceLanguage = readStoredLanguage() || getLanguage();
          supabase
            .from("user_info")
            .update({ language_preference: deviceLanguage })
            .eq("id", userId)
            .then(({ error }) => {
              if (error) console.error("Couldn't save the language preference:", error);
            });
        } else if (userInfoRow) {
          const accountLanguage = userInfoRow.language_preference === "ar" ? "ar" : "en";
          setLanguage(accountLanguage).catch((err) => console.error("Couldn't load the account's language:", err));
        }
        // Only an owner's own row carries the organization name; a coach's
        // is loaded from their owner by loadCoachOrganizationName.
        if (userInfoRow?.role_id === 4) {
          setOrganizationName(userInfoRow?.organization_name || "");
          setOrganizationNameDraft(userInfoRow?.organization_name || "");
        }
        setAvatarPath(userInfoRow?.avatar_path || null);
        if (userInfoRow?.avatar_path) {
          const { data: avatarSigned, error: avatarSignedErr } = await supabase.storage
            .from("avatars")
            .createSignedUrl(userInfoRow.avatar_path, 3600);
          if (avatarSignedErr) console.error("Couldn't create signed avatar URL:", avatarSignedErr);
          setAvatarUrl(avatarSigned?.signedUrl || null);
        } else {
          setAvatarUrl(null);
        }

        // A standalone user (no coach) has no client_profile row at all, so
        // their own plan stays effectively "active" by default. A coach's
        // client has this row, and their plan is only visible once the coach
        // has sent it (resolved against plan_foods below, after it loads).
        let ownPlanStatusValue = "active";
        let hasSelfClientProfile = false;
        let ownPlanDateFrom = null;
        let ownPlanDateTo = null;
        let ownPlanTypeName = null;
        let ownPlanTargets = { calories: null, protein: null, carb: null, fat: null };
        try {
          const { data: selfClientProfileRow } = await supabase
            .from("client_profile")
            .select("plan_status, date_from, date_to, plan_type_id, target_calories, target_protein_g, target_carb_g, target_fat_g")
            .eq("user_id", userId)
            .maybeSingle();
          if (selfClientProfileRow) {
            hasSelfClientProfile = true;
            ownPlanStatusValue = selfClientProfileRow.plan_status || null;
            ownPlanDateFrom = selfClientProfileRow.date_from || null;
            ownPlanDateTo = selfClientProfileRow.date_to || null;
            ownPlanTargets = {
              calories: selfClientProfileRow.target_calories ?? null,
              protein: selfClientProfileRow.target_protein_g ?? null,
              carb: selfClientProfileRow.target_carb_g ?? null,
              fat: selfClientProfileRow.target_fat_g ?? null,
            };
            if (selfClientProfileRow.plan_type_id) {
              const { data: planTypeRow } = await supabase
                .from("coach_plan_types")
                .select("name")
                .eq("id", selfClientProfileRow.plan_type_id)
                .maybeSingle();
              ownPlanTypeName = (planTypeRow && planTypeRow.name) || null;
            }
          }
        } catch (e) {
          // No client_profile row / not a coach's client — stays "active".
        }
        setCoachSetPlanTargets(ownPlanTargets);
        setCoachOwnedInfo({
          name: userInfoRow?.name || "",
          email: userInfoRow?.email || "",
          phone: userInfoRow?.phone || "",
          planDateFrom: ownPlanDateFrom,
          planDateTo: ownPlanDateTo,
          planTypeName: ownPlanTypeName,
        });

        const [personalFoodsRes, planFoodsRes, logsRes, measurementsRes, photosRes] = await Promise.all([
          supabase.from("food_list").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
          // Never the coach's unsent draft (also enforced by RLS).
          supabase.from("plan_foods").select("*").eq("user_id", userId).eq("is_draft", false).order("created_at", { ascending: true }),
          supabase.from("meal_logs").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
          supabase.from("body_measurements").select("*").eq("user_id", userId).order("measured_at", { ascending: false }),
          supabase.from("progress_photos").select("*").eq("user_id", userId).order("taken_at", { ascending: false }),
        ]);

        if (personalFoodsRes.error) throw personalFoodsRes.error;
        if (planFoodsRes.error) throw planFoodsRes.error;
        if (logsRes.error) throw logsRes.error;
        setOwnPlanStatus(
          hasSelfClientProfile ? resolvePlanStatus(ownPlanStatusValue, (planFoodsRes.data || []).length > 0) : ownPlanStatusValue
        );
        // Measurements/photos are a secondary section of the load — a failure here
        // (e.g. a bad column name or transient DB error) must not abort the rest of
        // load(), which still needs to run and set roleId below.
        if (measurementsRes.error) console.error("Couldn't load body measurements:", measurementsRes.error);
        if (photosRes.error) console.error("Couldn't load progress photos:", photosRes.error);

        const p = profileRow;

        if (p) {
          const dob = p.date_of_birth || "";
          const dobAge = calcAgeFromDOB(dob);

          setProfile({
            sex: p.sex || "male",
            age: dobAge !== null ? dobAge : (p.age ?? 30),
            dateOfBirth: dob,
            healthNotes: p.health_notes || "",
            originalWeightKg: p.original_weight_kg ?? 75,
            heightCm: p.height_cm ?? 175,
            activity: p.activity || "moderate",
          });
          console.log("[roleId debug] value passed to setRoleId:", userInfoRow?.role_id ?? null);
          setRoleId(userInfoRow?.role_id ?? null);
          setGoal({ type: p.goal_type || "maintain", rate: p.goal_rate || "moderate" });

          const hasOverride = p.plan_override_calories !== null && p.plan_override_calories !== undefined;
          const override = hasOverride
            ? {
                calories: p.plan_override_calories,
                protein: p.plan_override_protein,
                carbs: p.plan_override_carbs,
                fat: p.plan_override_fat,
              }
            : null;
          setPlanOverride(override);
          setSavedPlanOverride(override);

          // If there's an unsaved draft from earlier in this browser session
          // (e.g. the page reloaded before the user hit Save), restore it
          // over the saved DB values so in-progress edits aren't lost.
          const draft = loadDraft(userId);
          if (draft) {
            if (draft.profile) {
              // Drafts saved before weightKg was renamed to originalWeightKg.
              const { weightKg: legacyWeightKg, ...draftProfile } = draft.profile;
              if (draftProfile.originalWeightKg === undefined && legacyWeightKg !== undefined) {
                draftProfile.originalWeightKg = legacyWeightKg;
              }
              setProfile(draftProfile);
            }
            if (draft.goal) setGoal(draft.goal);
            if (draft.planOverride !== undefined) setPlanOverride(draft.planOverride);
          }
        }

        setPersonalFoods(
          (personalFoodsRes.data || []).map((f) => ({
            id: f.id,
            name: f.name,
            calPer100g: f.cal_per_100g,
          }))
        );

        const planFoodsRows = planFoodsRes.data || [];

        setFoods(
          planFoodsRows.map((f) => ({
            id: f.id,
            name: f.name,
            grams: f.grams,
            meal: f.meal,
            course: f.course || "Main",
            calories: f.calories,
            protein: 0,
            carbs: 0,
            fat: 0,
          }))
        );

        const loadedPlanDateFrom = (planFoodsRows[0] && planFoodsRows[0].plan_date_from) || "";
        const loadedPlanDateTo = (planFoodsRows[0] && planFoodsRows[0].plan_date_to) || "";
        setPlanDateFrom(loadedPlanDateFrom);
        setPlanDateTo(loadedPlanDateTo);
        setPlanName((planFoodsRows[0] && planFoodsRows[0].plan_name) || "");

        const today = todayStr();
        const todayOutsidePlanRange =
          loadedPlanDateFrom && loadedPlanDateTo && (today < loadedPlanDateFrom || today > loadedPlanDateTo);
        setComparisonDate(todayOutsidePlanRange ? loadedPlanDateFrom : today);

        const logsByDate = {};
        (logsRes.data || []).forEach((row) => {
          const entry = {
            id: row.id,
            name: row.name,
            meal: row.meal,
            grams: row.grams,
            calories: row.calories,
            protein: row.protein,
            carbs: row.carbs,
            fat: row.fat,
          };
          if (!logsByDate[row.log_date]) logsByDate[row.log_date] = [];
          logsByDate[row.log_date].push(entry);
        });
        setLogs(logsByDate);

        setMeasurements(measurementsRes.data || []);

        const photoRows = photosRes.data || [];
        if (photoRows.length > 0) {
          const { data: signedUrls, error: signedUrlErr } = await supabase.storage
            .from("progress-photos")
            .createSignedUrls(photoRows.map((row) => row.photo_path), 3600);
          if (signedUrlErr) console.error("Couldn't create signed photo URLs:", signedUrlErr);

          const urlByPath = {};
          (signedUrls || []).forEach((s) => {
            if (s.signedUrl) urlByPath[s.path] = s.signedUrl;
          });

          setPhotos(photoRows.map((row) => ({ ...row, url: urlByPath[row.photo_path] || null })));
        } else {
          setPhotos([]);
        }

        if (userInfoRow && !userInfoRow.first_login_at) {
          const { error: firstLoginErr } = await supabase
            .from("user_info")
            .update({ first_login_at: new Date().toISOString(), verified: true })
            .eq("id", userId);
          if (firstLoginErr) console.error("Couldn't set first_login_at:", firstLoginErr);
        }
      } catch (err) {
        console.error("Load error:", err);
        setSaveError(errorWithReason(err, "loadFailed.data", "loadFailed.dataGeneric"));
      } finally {
        setLoaded(true);
      }
    }

    load();
  }, [session?.user?.id]);

  async function persist(next) {
    if (!session || !session.user) return false;
    const userId = session.user.id;

    setSaving(true);
    setSaveError(null);

    try {
      // Profile / goal / plan override all live on the single profile row.
      if (
        next.profile !== undefined ||
        next.goal !== undefined ||
        next.planOverride !== undefined
      ) {
        const p = next.profile ?? profile;
        const g = next.goal ?? goal;
        const o = next.planOverride !== undefined ? next.planOverride : planOverride;
        // Starting weight is fixed once a check-in has recorded a weight;
        // from then on the trend lives in body_measurements.weight_kg.
        const startingWeightLocked = measurements.some((m) => m.weight_kg !== null && m.weight_kg !== undefined);
        const currentWeight = resolveCurrentWeight(measurements, p.originalWeightKg);
        const bmiResult = computeBMI({ ...p, weightKg: currentWeight ? currentWeight.weightKg : null });

        const { error } = await supabase
          .from("profile")
          .update({
            sex: p.sex,
            age: Number(p.age) || null,
            date_of_birth: p.dateOfBirth || null,
            health_notes: p.healthNotes || null,
            ...(startingWeightLocked ? {} : { original_weight_kg: Number(p.originalWeightKg) || null }),
            height_cm: Number(p.heightCm) || null,
            activity: p.activity,
            goal_type: g.type,
            goal_rate: g.rate,
            plan_override_calories: o ? o.calories : null,
            plan_override_protein: o ? o.protein : null,
            plan_override_carbs: o ? o.carbs : null,
            plan_override_fat: o ? o.fat : null,
            bmi_current: bmiResult ? Number(bmiResult.bmi.toFixed(1)) : null,
            bmi_category_current: bmiResult ? bmiResult.category : null,
            bmi_status: bmiResult ? bmiResult.status : null,
            bmi_percent_diff: bmiResult ? Number(bmiResult.percentDiff.toFixed(1)) : null,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", userId);

        if (error) throw error;
      }

      // Plan date range is shared across the whole plan, so it lives on every plan_foods row.
      if (next.planDateFrom !== undefined || next.planDateTo !== undefined) {
        const dFrom = next.planDateFrom !== undefined ? next.planDateFrom : planDateFrom;
        const dTo = next.planDateTo !== undefined ? next.planDateTo : planDateTo;

        const { error: dateErr } = await supabase
          .from("plan_foods")
          .update({
            plan_date_from: dFrom || null,
            plan_date_to: dTo || null,
          })
          .eq("user_id", userId);

        if (dateErr) throw dateErr;
      }

      // Plan name is shared across the whole plan, so it lives on every plan_foods row.
      if (next.planName !== undefined) {
        const name = next.planName;

        const { error: nameErr } = await supabase
          .from("plan_foods")
          .update({ plan_name: name || null })
          .eq("user_id", userId);

        if (nameErr) throw nameErr;
      }

      // Notification settings: single row per user_id, updated in place.
      if (next.notificationSettings !== undefined) {
        const n = next.notificationSettings;

        const { error: notifErr } = await supabase
          .from("notification_settings")
          .update({
            daily_summary_enabled: !!n.daily_summary_enabled,
            daily_summary_time: n.daily_summary_time || null,
            threshold_enabled: !!n.threshold_enabled,
            threshold_percent:
              n.threshold_percent === "" || n.threshold_percent === null || n.threshold_percent === undefined
                ? null
                : Number(n.threshold_percent),
            link_code: n.link_code || null,
          })
          .eq("user_id", userId);

        if (notifErr) throw notifErr;
      }

      // Configured meal plan ("Food materials" / "Create a plan"): full replace, scoped to this user only.
      if (next.foods !== undefined) {
        const list = next.foods;
        const { error: delErr } = await supabase.from("plan_foods").delete().eq("user_id", userId);
        if (delErr) throw delErr;

        if (list.length > 0) {
          const rows = list.map((f) => ({
            id: f.id,
            user_id: userId,
            name: f.name,
            grams: f.grams,
            meal: f.meal,
            course: f.course,
            calories: f.calories,
            plan_date_from: (f.plan_date_from !== undefined ? f.plan_date_from : planDateFrom) || null,
            plan_date_to: (f.plan_date_to !== undefined ? f.plan_date_to : planDateTo) || null,
            plan_name: (f.plan_name !== undefined ? f.plan_name : planName) || null,
          }));
          const { error: insErr } = await supabase.from("plan_foods").insert(rows);
          if (insErr) throw insErr;
        }
      }

      // Daily logs: full replace, flattening the {date: [entries]} shape into rows, scoped to this user only.
      if (next.logs !== undefined) {
        const dict = next.logs;
        const { error: delErr } = await supabase.from("meal_logs").delete().eq("user_id", userId);
        if (delErr) throw delErr;

        const rows = [];
        Object.keys(dict).forEach((date) => {
          (dict[date] || []).forEach((e) => {
            rows.push({
              id: e.id,
              user_id: userId,
              log_date: date,
              meal: e.meal,
              name: e.name,
              grams: e.grams || 0,
              calories: e.calories || 0,
              protein: e.protein || 0,
              carbs: e.carbs || 0,
              fat: e.fat || 0,
            });
          });
        });

        if (rows.length > 0) {
          const { error: insErr } = await supabase.from("meal_logs").insert(rows);
          if (insErr) throw insErr;
        }
      }

      return true;
    } catch (err) {
      console.error("Storage error:", err);
      setSaveError(errorWithReason(err, "save.failed", "save.failedGeneric"));
      return false;
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!loaded || !session || !session.user) return;
    saveDraft(session.user.id, { profile, goal, planOverride });
  }, [profile, goal, planOverride, loaded, session]);

  const hasWeightCheckIn = measurements.some((m) => m.weight_kg !== null && m.weight_kg !== undefined);
  const currentWeight = useMemo(
    () => resolveCurrentWeight(measurements, profile.originalWeightKg),
    [measurements, profile.originalWeightKg]
  );
  const computedPlan = useMemo(
    () => computePlan({ ...profile, weightKg: currentWeight ? currentWeight.weightKg : 0 }, goal),
    [profile, goal, currentWeight]
  );
  const bmiInfo = useMemo(
    () => computeBMI({ ...profile, weightKg: currentWeight ? currentWeight.weightKg : 0 }),
    [profile, currentWeight]
  );
  const effectivePlan = planOverride || computedPlan;

  const dayEntries = logs[selectedDate] || [];

  const uniquePlanFoodNames = useMemo(() => {
    return Array.from(new Set(foods.map((f) => f.name)));
  }, [foods]);

  // Calories-per-100g for each plan food, derived from the plan_foods row's
  // own configured grams/calories ratio rather than looked up by name in
  // personalFoods — the personal food list can be edited or a food removed
  // from it after it was added to the plan, which would silently break a
  // name-based lookup there.
  const planFoodCalPer100gByName = useMemo(() => {
    const map = {};
    foods.forEach((f) => {
      if (!(f.name in map) && f.grams > 0) {
        map[f.name] = ((f.calories || 0) / f.grams) * 100;
      }
    });
    return map;
  }, [foods]);

  // "Plan comparison" section — steps through every day in the plan's
  // configured date range, comparing that day's logged entries against the
  // plan (which applies identically to every day, it isn't day-specific).
  const planTotalDays = useMemo(() => {
    if (!planDateFrom || !planDateTo) return 1;
    return Math.max(1, daysBetweenStr(planDateFrom, planDateTo) + 1);
  }, [planDateFrom, planDateTo]);

  const comparisonDayIndex = useMemo(() => {
    if (!planDateFrom) return 1;
    return Math.min(planTotalDays, Math.max(1, daysBetweenStr(planDateFrom, comparisonDate) + 1));
  }, [planDateFrom, comparisonDate, planTotalDays]);

  const actualEntriesForDay = useMemo(() => logs[comparisonDate] || [], [logs, comparisonDate]);

  const dailyActualTotal = useMemo(
    () => sumCalories(actualEntriesForDay),
    [actualEntriesForDay]
  );

  const dailyStatus = statusFor(dailyActualTotal, effectivePlan.calories);

  // Only foods actually logged today show up here — the plan's full food
  // list is a menu of options, not a checklist everything must appear on.
  const mealComparisons = useMemo(() => {
    return MEALS.map((mealName) => {
      const mealActualEntries = actualEntriesForDay.filter((e) => e.meal === mealName);

      const seenNames = new Set();
      const loggedFoodRows = [];
      mealActualEntries.forEach((e) => {
        const key = (e.name || "").trim().toLowerCase();
        if (seenNames.has(key)) return;
        seenNames.add(key);

        const matchingActual = mealActualEntries.filter((x) => (x.name || "").trim().toLowerCase() === key);
        // Configured target is summed across the whole plan regardless of
        // which meal/course it's configured under — only the food name
        // needs to match. Display grouping still follows where it was logged.
        const matchingConfigured = foods.filter((f) => f.name.trim().toLowerCase() === key);

        loggedFoodRows.push({
          name: e.name,
          matched: matchingConfigured.length > 0,
          actualGrams: matchingActual.reduce((sum, x) => sum + (x.grams || 0), 0),
          actualCalories: matchingActual.reduce((sum, x) => sum + (x.calories || 0), 0),
          configuredGrams: matchingConfigured.reduce((sum, f) => sum + (f.grams || 0), 0),
          configuredCalories: matchingConfigured.reduce((sum, f) => sum + (f.calories || 0), 0),
        });
      });

      const mealActualTotal = mealActualEntries.reduce((sum, e) => sum + (e.calories || 0), 0);
      const mealConfiguredTotal = loggedFoodRows.reduce((sum, r) => sum + r.configuredCalories, 0);

      return { mealName, mealActualEntries, loggedFoodRows, mealActualTotal, mealConfiguredTotal };
    }).filter((m) => m.mealActualEntries.length > 0);
  }, [foods, actualEntriesForDay]);

  function goToPrevComparisonDay() {
    if (!planDateFrom) return;
    const prev = addDaysStr(comparisonDate, -1);
    if (prev >= planDateFrom) setComparisonDate(prev);
  }

  function goToNextComparisonDay() {
    if (!planDateTo) return;
    const next = addDaysStr(comparisonDate, 1);
    if (next <= planDateTo) setComparisonDate(next);
  }

  const entryCalories = entryFoodId
    ? Math.round(((planFoodCalPer100gByName[entryFoodId] || 0) * (Number(entryGrams) || 0)) / 100)
    : (Number(entryCalPer100g)
        ? Math.round((Number(entryCalPer100g) * (Number(entryGrams) || 0)) / 100)
        : 0);

  const dayTotals = useMemo(() => {
    return dayEntries.reduce(
      (acc, e) => ({
        calories: acc.calories + e.calories,
        protein: acc.protein + e.protein,
        carbs: acc.carbs + e.carbs,
        fat: acc.fat + e.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [dayEntries]);

  const planEntries = useMemo(() => {
    let fromDate;
    let toDate;

    if (planDateFrom && planDateTo) {
      fromDate = planDateFrom;
      toDate = planDateTo;
    } else {
      const cutoff = new Date();
      cutoff.setDate(cutoff.getDate() - 13);
      fromDate = cutoff.toISOString().slice(0, 10);
      toDate = todayStr();
    }

    const rows = [];

    Object.keys(logs).forEach((date) => {
      if (date >= fromDate && date <= toDate) {
        (logs[date] || []).forEach((e) => rows.push({ ...e, date }));
      }
    });

    rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

    return rows;
  }, [logs, planDateFrom, planDateTo]);

  const filteredMealEntries = useMemo(() => {
    return planEntries.filter((e) => {
      if (tableFilterType === "date") {
        const validRange = !(tableFilterDateFrom && tableFilterDateTo && tableFilterDateTo < tableFilterDateFrom);
        if (validRange) {
          if (tableFilterDateFrom && e.date < tableFilterDateFrom) return false;
          if (tableFilterDateTo && e.date > tableFilterDateTo) return false;
        }
      }
      if (tableFilterType === "meal" && tableFilterMeal && e.meal !== tableFilterMeal) return false;
      if (tableFilterType === "food" && tableFilterFood && e.name !== tableFilterFood) return false;
      return true;
    });
  }, [planEntries, tableFilterType, tableFilterDateFrom, tableFilterDateTo, tableFilterMeal, tableFilterFood]);

  const uniqueFoodNames = useMemo(() => {
    return Array.from(new Set(planEntries.map((e) => e.name))).sort();
  }, [planEntries]);

  const TABLE_PAGE_SIZE = 7;
  const totalTablePages = Math.max(1, Math.ceil(filteredMealEntries.length / TABLE_PAGE_SIZE));
  const clampedTablePage = Math.min(tablePage, totalTablePages);
  const pagedMealEntries = filteredMealEntries.slice(
    (clampedTablePage - 1) * TABLE_PAGE_SIZE,
    clampedTablePage * TABLE_PAGE_SIZE
  );

  async function saveSetup() {
    const ok = await persist({ profile, goal, planOverride });

    if (ok) {
      setSavedPlanOverride(planOverride);
      setSetupSavedFlash(true);
      setTimeout(() => setSetupSavedFlash(false), 2500);
      if (session && session.user) clearDraft(session.user.id);
    }
  }

  function numOrNull(v) {
    return v !== "" && v !== null && v !== undefined ? Number(v) : null;
  }

  async function addMeasurement() {
    if (!session || !session.user) return;
    const userId = session.user.id;

    setMeasurementSaving(true);
    setMeasurementError(null);

    try {
      const payload = {
        user_id: userId,
        measured_at: newMeasurement.date || todayStr(),
        weight_kg: numOrNull(newMeasurement.weightKg),
        neck: numOrNull(newMeasurement.neck),
        waist: numOrNull(newMeasurement.waist),
        shoulder: numOrNull(newMeasurement.shoulder),
        chest: numOrNull(newMeasurement.chest),
        abdomen: numOrNull(newMeasurement.abdomen),
        thighs: numOrNull(newMeasurement.thighs),
      };

      const { data, error } = await supabase.from("body_measurements").insert(payload).select().single();
      if (error) throw error;

      setMeasurements((prev) => [data, ...prev].sort((a, b) => (a.measured_at < b.measured_at ? 1 : -1)));
      setNewMeasurement({ date: todayStr(), weightKg: "", neck: "", waist: "", shoulder: "", chest: "", abdomen: "", thighs: "" });
    } catch (err) {
      setMeasurementError(errorText(err, "measurements.saveFailed"));
    } finally {
      setMeasurementSaving(false);
    }
  }

  async function uploadProgressPhoto() {
    if (!session || !session.user || !photoFile) return;
    const userId = session.user.id;

    setPhotoUploading(true);
    setPhotoError(null);

    try {
      // Don't put the original filename in the key: spaces and other
      // characters outside Storage's allowed charset fail with "Invalid key".
      const extMatch = /\.([a-zA-Z0-9]+)$/.exec(photoFile.name);
      const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
      const path = `${userId}/${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage.from("progress-photos").upload(path, photoFile);
      if (uploadErr) throw uploadErr;

      const takenAt = newPhotoDate || todayStr();
      const { data, error: insertErr } = await supabase
        .from("progress_photos")
        .insert({ user_id: userId, taken_at: takenAt, photo_path: path })
        .select()
        .single();
      if (insertErr) throw insertErr;

      const { data: signedData, error: signedErr } = await supabase.storage
        .from("progress-photos")
        .createSignedUrl(path, 3600);
      if (signedErr) console.error("Couldn't create signed photo URL:", signedErr);

      setPhotos((prev) => [{ ...data, url: signedData?.signedUrl || null }, ...prev].sort((a, b) => (a.taken_at < b.taken_at ? 1 : -1)));
      setPhotoFile(null);
      if (photoFileInputRef.current) photoFileInputRef.current.value = "";
    } catch (err) {
      setPhotoError(errorText(err, "photos.uploadFailed"));
    } finally {
      setPhotoUploading(false);
    }
  }

  async function uploadAvatar(file) {
    if (!session || !session.user || !file) return;
    const userId = session.user.id;

    setAvatarUploading(true);
    setAvatarError(null);

    try {
      const extMatch = /\.([a-zA-Z0-9]+)$/.exec(file.name);
      const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
      const path = `${userId}/avatar.${ext}`;

      const { error: uploadErr } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
      if (uploadErr) throw uploadErr;

      const { error: updateErr } = await supabase.from("user_info").update({ avatar_path: path }).eq("id", userId);
      if (updateErr) throw updateErr;

      const { data: signedData, error: signedErr } = await supabase.storage
        .from("avatars")
        .createSignedUrl(path, 3600);
      if (signedErr) console.error("Couldn't create signed avatar URL:", signedErr);

      setAvatarPath(path);
      setAvatarUrl(signedData?.signedUrl || null);
      if (avatarFileInputRef.current) avatarFileInputRef.current.value = "";
    } catch (err) {
      setAvatarError(errorText(err, "account.avatarError"));
    } finally {
      setAvatarUploading(false);
    }
  }

  async function loadClientFiles() {
    if (!session || !session.user) return;

    setClientFilesLoading(true);
    setClientFilesError(null);

    try {
      const { data: rows, error } = await supabase
        .from("client_files")
        .select("id, storage_path, file_name, mime_type, size_bytes, created_at")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Thumbnails are a nicety: if signing fails, images fall back to an icon.
      const imagePaths = (rows || []).filter((row) => row.mime_type.startsWith("image/")).map((row) => row.storage_path);
      const urlByPath = {};
      if (imagePaths.length > 0) {
        const { data: signed, error: signErr } = await supabase.storage.from("client-files").createSignedUrls(imagePaths, 3600);
        if (signErr) console.error("Couldn't create signed file URLs:", signErr);
        (signed || []).forEach((s) => {
          if (s.path && s.signedUrl) urlByPath[s.path] = s.signedUrl;
        });
      }

      setClientFiles((rows || []).map((row) => ({ ...row, thumbUrl: urlByPath[row.storage_path] || null })));
    } catch (err) {
      setClientFilesError(errorText(err, "files.loadFailed"));
    } finally {
      setClientFilesLoading(false);
    }
  }

  async function uploadClientFiles(fileList) {
    if (!session || !session.user) return;
    const userId = session.user.id;
    const picked = Array.from(fileList || []);
    if (picked.length === 0) return;

    // Check type, size and the 20-file cap up front; the bucket and the
    // client_files constraints enforce the same limits server-side.
    let slots = CLIENT_FILE_MAX_COUNT - clientFiles.length;
    const queue = picked.map((file, i) => {
      const mime = clientFileMimeType(file);
      let error = null;
      if (!mime) error = t("files.wrongType");
      else if (file.size > CLIENT_FILE_MAX_BYTES) error = t("files.tooLarge", { size: formatFileSize(file.size) });
      else if (file.size === 0) error = t("files.empty");
      else if (slots <= 0) error = t("files.limit", { max: CLIENT_FILE_MAX_COUNT });
      else slots -= 1;
      return { key: `${Date.now()}-${i}-${file.name}`, file, mime, name: file.name, status: error ? "failed" : "queued", error };
    });

    setClientFileUploads((prev) => [...prev, ...queue.map(({ file, ...u }) => u)]);
    if (clientFileInputRef.current) clientFileInputRef.current.value = "";

    const setStatus = (key, patch) => setClientFileUploads((prev) => prev.map((u) => (u.key === key ? { ...u, ...patch } : u)));

    for (const item of queue) {
      if (item.status !== "queued") continue;
      setStatus(item.key, { status: "uploading" });

      // Row first: the storage upload policy requires it, which is what
      // makes the 20-file cap hold. Keep the original name out of the key.
      const path = `${userId}/${crypto.randomUUID()}.${CLIENT_FILE_EXT[item.mime]}`;
      const { data: row, error: insertErr } = await supabase
        .from("client_files")
        .insert({ user_id: userId, storage_path: path, file_name: item.name.slice(0, 255), mime_type: item.mime, size_bytes: item.file.size })
        .select("id, storage_path, file_name, mime_type, size_bytes, created_at")
        .single();
      if (insertErr) {
        setStatus(item.key, { status: "failed", error: errorText(insertErr, "files.saveFailed") });
        continue;
      }

      const { error: uploadErr } = await supabase.storage
        .from("client-files")
        .upload(path, item.file, { contentType: item.mime, upsert: false });
      if (uploadErr) {
        const { error: cleanupErr } = await supabase.from("client_files").delete().eq("id", row.id);
        if (cleanupErr) console.error("Couldn't remove the row for a failed upload:", cleanupErr);
        setStatus(item.key, { status: "failed", error: errorText(uploadErr, "files.uploadFailed") });
        continue;
      }

      let thumbUrl = null;
      if (item.mime.startsWith("image/")) {
        const { data: signed, error: signErr } = await supabase.storage.from("client-files").createSignedUrl(path, 3600);
        if (signErr) console.error("Couldn't create signed file URL:", signErr);
        thumbUrl = signed?.signedUrl || null;
      }

      setClientFiles((prev) => [{ ...row, thumbUrl }, ...prev]);
      setClientFileUploads((prev) => prev.filter((u) => u.key !== item.key));
    }
  }

  async function openClientFile(file) {
    // Open the tab before the await: Safari (and the iOS home-screen app)
    // block window.open calls that don't come straight from a tap.
    const tab = window.open("", "_blank");
    const { data, error } = await supabase.storage.from("client-files").createSignedUrl(file.storage_path, 300);
    if (error || !data?.signedUrl) {
      if (tab) tab.close();
      setClientFilesError(errorText(error, "files.openFailed"));
      return;
    }
    if (tab) {
      tab.opener = null;
      tab.location.href = data.signedUrl;
    } else {
      window.location.href = data.signedUrl;
    }
  }

  async function deleteClientFile(file) {
    if (!window.confirm(t("files.deleteConfirm", { name: file.file_name }))) return;

    setClientFileDeletingId(file.id);
    setClientFilesError(null);

    try {
      // File first, then the row: a leftover row stays listed and can be
      // deleted again; a leftover object would be invisible.
      const { error: removeErr } = await supabase.storage.from("client-files").remove([file.storage_path]);
      if (removeErr) throw removeErr;
      const { error: deleteErr } = await supabase.from("client_files").delete().eq("id", file.id);
      if (deleteErr) throw deleteErr;
      setClientFiles((prev) => prev.filter((f) => f.id !== file.id));
    } catch (err) {
      setClientFilesError(errorText(err, "files.deleteFailed"));
    } finally {
      setClientFileDeletingId(null);
    }
  }

  // Switches the app right away, then saves the choice to the account so it
  // follows the user to their other devices.
  async function saveLanguagePreference(next) {
    if (!session || !session.user) return;

    setLanguageSaving(true);
    setLanguageError(null);

    try {
      await setLanguage(next);
    } catch (err) {
      console.error("Couldn't load language:", err);
      setLanguageError(t("language.loadError"));
      setLanguageSaving(false);
      return;
    }

    try {
      const { error } = await supabase.from("user_info").update({ language_preference: next }).eq("id", session.user.id);
      if (error) throw error;
      setLanguageFlash(true);
      setTimeout(() => setLanguageFlash(false), 2500);
    } catch (err) {
      setLanguageError(errorText(err, "language.saveError"));
    } finally {
      setLanguageSaving(false);
    }
  }

  async function submitChangePassword() {
    setPasswordError(null);

    if (!newPassword || newPassword.length < 6) {
      setPasswordError(t("password.tooShort6"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError(t("password.mismatch"));
      return;
    }

    setPasswordSaving(true);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;

      setNewPassword("");
      setConfirmPassword("");
      setPasswordFlash(true);
      setTimeout(() => setPasswordFlash(false), 2500);
    } catch (err) {
      setPasswordError(errorText(err, "password.changeFailed"));
    } finally {
      setPasswordSaving(false);
    }
  }

  async function submitForcedPasswordChange() {
    if (!session || !session.user) return;
    setForcedPasswordError(null);

    if (!forcedPasswordUpdatedRef.current) {
      const strengthError = passwordStrengthError(forcedPassword);
      if (strengthError) {
        setForcedPasswordError(strengthError);
        return;
      }
      if (forcedPassword !== forcedPasswordConfirm) {
        setForcedPasswordError(t("password.mismatch"));
        return;
      }
    }

    setForcedPasswordBusy(true);

    try {
      if (!forcedPasswordUpdatedRef.current) {
        const { error } = await supabase.auth.updateUser({ password: forcedPassword });
        if (error) throw error;
        forcedPasswordUpdatedRef.current = true;
      }

      // The flag is cleared server-side by the auth.users password trigger
      // (users can't write it themselves), so re-read it to confirm.
      const { data: flagRow, error: flagErr } = await supabase
        .from("user_info")
        .select("must_change_password")
        .eq("id", session.user.id)
        .maybeSingle();
      if (flagErr) throw flagErr;
      if (flagRow && flagRow.must_change_password) {
        throw new Error("must_change_password still set after password change");
      }

      forcedPasswordUpdatedRef.current = false;
      setForcedPassword("");
      setForcedPasswordConfirm("");
      setView(homeViewForRole(roleId));
      setPasswordGate({ userId: session.user.id, status: "clear" });
    } catch (err) {
      setForcedPasswordError(
        forcedPasswordUpdatedRef.current
          ? t("forcedPassword.partialFailure")
          : errorText(err, "password.changeFailed")
      );
    } finally {
      setForcedPasswordBusy(false);
    }
  }

  // Coach's Account screen: the organization name of the owner they belong
  // to (owner_coaches → owner's user_info.organization_name). Read-only.
  async function loadCoachOrganizationName() {
    if (!session || !session.user) return;

    setOrganizationNameError(null);

    try {
      const { data: link, error: linkErr } = await supabase
        .from("owner_coaches")
        .select("owner_id")
        .eq("coach_id", session.user.id)
        .maybeSingle();
      if (linkErr) throw linkErr;
      if (!link) {
        setOrganizationName("");
        return;
      }

      const { data: owner, error: ownerErr } = await supabase
        .from("user_info")
        .select("organization_name")
        .eq("id", link.owner_id)
        .maybeSingle();
      if (ownerErr) throw ownerErr;
      setOrganizationName((owner && owner.organization_name) || "");
    } catch (err) {
      setOrganizationNameError(errorText(err, "account.organizationLoadError"));
    }
  }

  async function saveOrganizationName() {
    if (!session || !session.user) return;

    const next = organizationNameDraft.trim();
    setOrganizationNameSaving(true);
    setOrganizationNameError(null);

    try {
      const { error } = await supabase
        .from("user_info")
        .update({ organization_name: next || null })
        .eq("id", session.user.id);
      if (error) throw error;
      setOrganizationName(next);
      setOrganizationNameDraft(next);
      setOrganizationNameFlash(true);
      setTimeout(() => setOrganizationNameFlash(false), 2500);
    } catch (err) {
      setOrganizationNameError(errorText(err, "account.organizationSaveError"));
    } finally {
      setOrganizationNameSaving(false);
    }
  }

  async function updateNotificationSettings(patch) {
    if (!notificationSettings) return;
    const next = { ...notificationSettings, ...patch };
    const ok = await persist({ notificationSettings: next });
    if (ok) setNotificationSettings(next);
  }

  async function connectTelegram() {
    if (!notificationSettings) return;

    let code = notificationSettings.link_code;

    if (!code) {
      code = generateLinkCode();
      const next = { ...notificationSettings, link_code: code };
      const ok = await persist({ notificationSettings: next });
      if (!ok) return;
      setNotificationSettings(next);
    }

    window.open(`https://t.me/Mmadboly_bot?start=${code}`, "_blank");

    pollTelegramConnection();
  }

  // After the user is sent to Telegram to link their account, poll in the
  // background so the "Connected" status flips on its own — without this,
  // it only ever updated on the next full login. Doesn't touch `saving`,
  // since a background poll shouldn't disable the rest of the form.
  function pollTelegramConnection() {
    if (!session || !session.user) return;
    if (telegramPollRef.current) return;

    const userId = session.user.id;
    const intervalMs = 3000;
    const maxAttempts = Math.ceil(120000 / intervalMs);
    let attempts = 0;

    telegramPollRef.current = setInterval(async () => {
      attempts += 1;

      const { data, error } = await supabase
        .from("notification_settings")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (!error && data) {
        setNotificationSettings(data);
        if (data.target) {
          clearInterval(telegramPollRef.current);
          telegramPollRef.current = null;
          return;
        }
      }

      if (attempts >= maxAttempts) {
        clearInterval(telegramPollRef.current);
        telegramPollRef.current = null;
      }
    }, intervalMs);
  }

  async function checkTelegramConnection() {
    if (!session || !session.user) return;

    setSaving(true);
    setSaveError(null);

    try {
      const { data, error } = await supabase
        .from("notification_settings")
        .select("*")
        .eq("user_id", session.user.id)
        .maybeSingle();
      if (error) throw error;
      setNotificationSettings(data);
    } catch (err) {
      console.error("Check connection error:", err);
      setSaveError(errorWithReason(err, "notifications.checkFailed", "notifications.checkFailedGeneric"));
    } finally {
      setSaving(false);
    }
  }

  function fillMessageTemplate(template, values) {
    let out = template || "";
    Object.keys(values).forEach((key) => {
      out = out.split(`{${key}}`).join(String(values[key]));
    });
    return out;
  }

  // Coach-scoped threshold check: this client has an active coach, so the
  // coach's own coach_event_types / client_event_assignments drive the
  // message instead of the standalone notification_settings columns.
  async function checkCoachThreshold(logsAfter, userId, targetCalories, entryDate, coachId) {
    try {
      if (!targetCalories) return;

      const { data: assignments, error } = await supabase
        .from("client_event_assignments")
        .select("id, override_value, last_sent_date, coach_event_types!inner(coach_id, name, condition_kind, message_template, default_value)")
        .eq("client_id", userId)
        .eq("coach_event_types.coach_id", coachId)
        .eq("enabled", true)
        .eq("coach_event_types.condition_kind", "threshold");
      if (error || !assignments || assignments.length === 0) return;

      const today = todayStr();
      const todayTotal = (logsAfter[entryDate] || []).reduce((sum, e) => sum + (e.calories || 0), 0);
      const pct = (todayTotal / targetCalories) * 100;

      const { data: userInfo } = await supabase.from("user_info").select("name").eq("id", userId).maybeSingle();
      const clientName = (userInfo && userInfo.name) || "there";

      for (const row of assignments) {
        if (row.last_sent_date === today) continue;

        const eventType = row.coach_event_types;
        const effectivePercent =
          Number(row.override_value?.percent ?? eventType.default_value?.percent) || 0;

        if (pct < effectivePercent) continue;

        const message = fillMessageTemplate(eventType.message_template, {
          name: clientName,
          calories: Math.round(todayTotal),
          target: Math.round(targetCalories),
          percent: Math.round(effectivePercent),
        });

        await supabase.functions.invoke("send-notification", {
          body: { user_id: userId, message, type: "coach_threshold" },
        });

        await supabase
          .from("client_event_assignments")
          .update({ last_sent_date: today })
          .eq("id", row.id);
      }
    } catch (err) {
      console.error("Coach threshold notification check failed (non-critical):", err);
    }
  }

  // Best-effort background check, fired after a meal is logged — never
  // surfaces errors or blocks the UI, since a missed notification isn't
  // worth interrupting the logging flow over.
  async function checkCalorieThreshold(logsAfter, userId, targetCalories, entryDate) {
    try {
      const { data: coachLink } = await supabase
        .from("coach_clients")
        .select("coach_id")
        .eq("client_id", userId)
        .eq("status", "active")
        .maybeSingle();

      if (coachLink && coachLink.coach_id) {
        await checkCoachThreshold(logsAfter, userId, targetCalories, entryDate, coachLink.coach_id);
        return;
      }

      const { data: notifRow, error } = await supabase
        .from("notification_settings")
        .select("threshold_enabled, threshold_percent, threshold_last_sent_date, target")
        .eq("user_id", userId)
        .maybeSingle();
      if (error || !notifRow) return;
      if (!notifRow.threshold_enabled || !notifRow.target) return;

      const today = todayStr();
      if (notifRow.threshold_last_sent_date === today) return;
      if (!targetCalories) return;

      const todayTotal = (logsAfter[entryDate] || []).reduce((sum, e) => sum + (e.calories || 0), 0);
      const pct = (todayTotal / targetCalories) * 100;
      const thresholdPct = Number(notifRow.threshold_percent) || 0;

      console.log("[checkCalorieThreshold] entryDate:", entryDate, "todayTotal:", todayTotal, "targetCalories:", targetCalories, "pct:", pct, "thresholdPct:", thresholdPct);

      if (pct >= thresholdPct) {
        console.log("[checkCalorieThreshold] threshold reached, sending notification");
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: userId,
            message: `⚠️ Attention please! You've reached ${Math.round(thresholdPct)}% of your daily calorie target.`,
            type: "threshold",
          },
        });

        await supabase
          .from("notification_settings")
          .update({ threshold_last_sent_date: today })
          .eq("user_id", userId);
      } else {
        console.log("[checkCalorieThreshold] threshold not reached, skipping notification");
      }
    } catch (err) {
      console.error("Threshold notification check failed (non-critical):", err);
    }
  }

  async function addFood() {
    setAddFoodError(null);

    if (!newFood.personalFoodId) {
      setAddFoodError(t("food.selectFirst"));
      return;
    }

    const match = personalFoods.find((f) => f.id === newFood.personalFoodId);

    if (!match) {
      setAddFoodError(t("food.notInList"));
      return;
    }

    const grams = Number(newFood.grams);

    if (!grams || grams <= 0) {
      setAddFoodError(t("food.enterGrams"));
      return;
    }

    const alreadyInMeal = foods.some((f) => f.name === match.name && f.meal === newFood.meal && f.course === newFood.course);

    if (alreadyInMeal) {
      setAddFoodError(t("food.alreadyAdded", { name: match.name, meal: mealLabel(newFood.meal), course: courseLabel(newFood.course) }));
      return;
    }

    const food = {
      id: crypto.randomUUID(),
      name: match.name,
      grams,
      meal: newFood.meal,
      course: newFood.course,
      calories: match.calPer100g ? Math.round((match.calPer100g * grams) / 100) : 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      plan_date_from: planDateFrom,
      plan_date_to: planDateTo,
      plan_name: planName,
    };

    const { error: insErr } = await supabase.from("plan_foods").insert({
      id: food.id,
      user_id: session.user.id,
      name: food.name,
      grams: food.grams,
      meal: food.meal,
      course: food.course,
      calories: food.calories,
      plan_name: food.plan_name || null,
      plan_date_from: food.plan_date_from || null,
      plan_date_to: food.plan_date_to || null,
    });

    if (!insErr) {
      setFoods([...foods, food]);
      setNewFood({ personalFoodId: "", grams: "", calories: "", meal: newFood.meal, course: newFood.course });
    } else {
      setAddFoodError(t("food.saveFailed"));
    }
  }

  async function removeFood(id) {
    const { error: delErr } = await supabase.from("plan_foods").delete().eq("id", id).eq("user_id", session.user.id);

    if (!delErr) {
      setFoods(foods.filter((f) => f.id !== id));
    } else {
      setAddFoodError(t("food.removeFailed"));
    }
  }

  async function submitFeedback(kind) {
    const isIdea = kind === "idea";
    const text = (isIdea ? ideaText : bugText).trim();
    const setError = isIdea ? setIdeaError : setBugError;
    const setText = isIdea ? setIdeaText : setBugText;
    const setFlash = isIdea ? setIdeaFlash : setBugFlash;

    setError(null);

    if (!text) {
      setError(isIdea ? t("feedback.ideaEmpty") : t("feedback.bugEmpty"));
      return;
    }

    const { error } = await supabase.from("feedback").insert({
      id: crypto.randomUUID(),
      user_id: session.user.id,
      type: kind,
      message: text,
    });

    if (!error) {
      setText("");
      setFlash(true);
      setTimeout(() => setFlash(false), 2500);
    } else {
      setError(t("feedback.submitFailed"));
    }
  }

  async function loadClients() {
    if (!session) return;

    setClientsLoading(true);
    setClientsError(null);

    try {
      const { data: links, error: linksErr } = await supabase
        .from("coach_clients")
        .select("client_id, status")
        .eq("coach_id", session.user.id)
        .in("status", COACH_STATUSES);
      if (linksErr) throw linksErr;

      const clientIds = (links || []).map((l) => l.client_id);
      const statusById = {};
      (links || []).forEach((l) => {
        statusById[l.client_id] = l.status;
      });

      if (clientIds.length === 0) {
        setClients([]);
        return;
      }

      const [infosRes, profilesRes] = await Promise.all([
        supabase.from("user_info").select("id, name, first_login_at").in("id", clientIds),
        supabase.from("client_profile").select("user_id, date_from, date_to").in("user_id", clientIds),
      ]);
      if (infosRes.error) throw infosRes.error;
      if (profilesRes.error) throw profilesRes.error;

      const infoById = {};
      (infosRes.data || []).forEach((row) => {
        infoById[row.id] = row;
      });

      const profileByClientId = {};
      (profilesRes.data || []).forEach((row) => {
        profileByClientId[row.user_id] = row;
      });

      setClients(
        clientIds.map((id) => {
          const info = infoById[id] || {};
          const clientProfile = profileByClientId[id] || {};
          return {
            id,
            name: info.name || "(name unavailable)",
            status: statusById[id],
            active: statusById[id] === "active",
            firstLoginAt: info.first_login_at || null,
            dateFrom: clientProfile.date_from || null,
            dateTo: clientProfile.date_to || null,
          };
        })
      );
    } catch (err) {
      setClientsError(err && err.message ? err.message : "Couldn't load your clients.");
    } finally {
      setClientsLoading(false);
    }
  }

  // Owner Home / Users: this owner's coaches with their name, owner_coaches
  // status, and number of active clients (coach_clients status "active").
  async function loadOwnerCoaches() {
    if (!session) return;

    setOwnerCoaches((prev) => ({ status: "loading", data: prev.data, error: null }));

    try {
      const { data: links, error: linksErr } = await supabase
        .from("owner_coaches")
        .select("coach_id, status")
        .eq("owner_id", session.user.id);
      if (linksErr) throw linksErr;

      const coachIds = (links || []).map((l) => l.coach_id);
      if (coachIds.length === 0) {
        setOwnerCoaches({ status: "ready", data: [], error: null });
        return;
      }

      const [infosRes, clientLinksRes] = await Promise.all([
        supabase.from("user_info").select("id, name").in("id", coachIds),
        supabase.from("coach_clients").select("coach_id").in("coach_id", coachIds).eq("status", "active"),
      ]);
      if (infosRes.error) throw infosRes.error;
      if (clientLinksRes.error) throw clientLinksRes.error;

      const nameById = {};
      (infosRes.data || []).forEach((row) => {
        nameById[row.id] = row.name;
      });
      const clientCountByCoach = {};
      (clientLinksRes.data || []).forEach((row) => {
        clientCountByCoach[row.coach_id] = (clientCountByCoach[row.coach_id] || 0) + 1;
      });

      setOwnerCoaches({
        status: "ready",
        data: links
          .map((l) => ({
            id: l.coach_id,
            name: nameById[l.coach_id] || "(name unavailable)",
            status: COACH_STATUSES.includes(l.status) ? l.status : "invited",
            clientCount: clientCountByCoach[l.coach_id] || 0,
          }))
          .sort((a, b) => a.name.localeCompare(b.name)),
        error: null,
      });
    } catch (err) {
      setOwnerCoaches({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load your coaches." });
    }
  }

  async function loadOwnerClients() {
    if (!session) return;

    setOwnerClients((prev) => ({ status: "loading", data: prev.data, error: null }));

    try {
      const { data, error } = await supabase.rpc("owner_list_clients");
      if (error) throw error;
      setOwnerClients({
        status: "ready",
        data: (data || []).map((row) => ({
          id: row.client_id,
          name: row.name || "(name unavailable)",
          email: row.email || "",
          status: COACH_STATUSES.includes(row.status) ? row.status : "invited",
          coachId: row.coach_id,
          coachName: row.coach_name || "(name unavailable)",
          firstLoginAt: row.first_login_at,
        })),
        error: null,
      });
    } catch (err) {
      setOwnerClients({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load your clients." });
    }
  }

  async function ownerToggleClientStatus(client) {
    // Same transitions as the coach's toggle: deactivate from invited or
    // active, reactivate always to active.
    const nextStatus = client.status === "inactive" ? "active" : "inactive";

    setOwnerClientBusyId(client.id);
    setOwnerClientsActionError(null);

    try {
      const { error } = await supabase.rpc("owner_set_client_status", { p_client_id: client.id, p_status: nextStatus });
      if (error) throw error;
      loadOwnerClients();
      loadOwnerCoaches();
    } catch (err) {
      setOwnerClientsActionError(err && err.message ? err.message : "Couldn't update this client's status. Please try again.");
    } finally {
      setOwnerClientBusyId(null);
    }
  }

  async function ownerAssignClient(client, coachId) {
    if (!coachId || coachId === client.coachId) return;
    const newCoach = (ownerCoaches.data || []).find((c) => c.id === coachId);
    const newCoachName = newCoach ? newCoach.name : "the new coach";
    const confirmed = window.confirm(
      `Move ${client.name} from ${client.coachName} to ${newCoachName}?\n\n` +
        `Their sent plan and targets stay. Any unsent plan changes, their plan type, and ${client.coachName}'s notification rules for them are removed. ` +
        `${client.coachName} will no longer see their data.`
    );
    if (!confirmed) return;

    setOwnerClientBusyId(client.id);
    setOwnerClientsActionError(null);

    try {
      const { error } = await supabase.rpc("owner_assign_client", { p_client_id: client.id, p_coach_id: coachId });
      if (error) throw error;
      loadOwnerClients();
      loadOwnerCoaches();
    } catch (err) {
      setOwnerClientsActionError(err && err.message ? err.message : "Couldn't move this client. Please try again.");
    } finally {
      setOwnerClientBusyId(null);
    }
  }

  function startNewCoach() {
    setNewCoachName("");
    setNewCoachEmail("");
    setNewCoachPhoneCountryCode("+20");
    setNewCoachPhoneNumber("");
    setNewCoachError(null);
    setEditingCoachId(null);
    setNewCoachFormOpen(true);
  }

  // Coach Details: user_info fields, owner_coaches status, and client counts.
  async function loadCoachDetail(coachId) {
    if (!session || !coachId) return;

    setCoachDetailLoading(true);
    setCoachDetailError(null);

    try {
      const [infoRes, linkRes, clientLinksRes] = await Promise.all([
        supabase.from("user_info").select("id, name, email, phone, first_login_at").eq("id", coachId).maybeSingle(),
        supabase.from("owner_coaches").select("status").eq("owner_id", session.user.id).eq("coach_id", coachId).maybeSingle(),
        supabase.from("coach_clients").select("status").eq("coach_id", coachId),
      ]);
      if (infoRes.error) throw infoRes.error;
      if (linkRes.error) throw linkRes.error;
      if (clientLinksRes.error) throw clientLinksRes.error;

      if (!linkRes.data) {
        setCoachDetail(null);
        return;
      }

      const info = infoRes.data || {};
      const clientLinks = clientLinksRes.data || [];

      setCoachDetail({
        id: coachId,
        name: info.name || "(name unavailable)",
        email: info.email || null,
        phone: info.phone || null,
        firstLoginAt: info.first_login_at || null,
        status: COACH_STATUSES.includes(linkRes.data.status) ? linkRes.data.status : "invited",
        clientCount: clientLinks.length,
        activeClientCount: clientLinks.filter((l) => l.status === "active").length,
      });
    } catch (err) {
      setCoachDetailError(err && err.message ? err.message : "Couldn't load this coach.");
    } finally {
      setCoachDetailLoading(false);
    }
  }

  // Number of coach_clients rows for a coach, for the "has clients" messages
  // (neither the DB error nor delete-user's reason carries the count).
  async function countCoachClients(coachId) {
    const { count, error } = await supabase
      .from("coach_clients")
      .select("client_id", { count: "exact", head: true })
      .eq("coach_id", coachId);
    if (error) throw error;
    return count || 0;
  }

  async function coachHasClientsMessage(coachId, action) {
    let countLabel = "one or more";
    try {
      countLabel = String(await countCoachClients(coachId));
    } catch (_) {
      // Keep the generic wording if the count itself can't be read.
    }
    return `This coach has ${countLabel} client(s). Move them to another coach (Clients) or remove them before ${action} this coach.`;
  }

  function startEditCoach(coach) {
    const { code, number } = splitPhoneByDialCode(coach.phone);
    setNewCoachName(coach.name || "");
    setNewCoachEmail(coach.email || "");
    setNewCoachPhoneCountryCode(code);
    setNewCoachPhoneNumber(number);
    setNewCoachError(null);
    setEditingCoachId(coach.id);
    setNewCoachFormOpen(true);
    setView("users");
  }

  function cancelCoachForm() {
    setNewCoachError(null);
    setNewCoachFormOpen(false);
    if (editingCoachId) {
      setEditingCoachId(null);
      setView("coach-detail");
    }
  }

  async function submitEditCoach() {
    setNewCoachError(null);
    const coachId = editingCoachId;
    const name = newCoachName.trim();
    const email = newCoachEmail.trim();

    if (!name) {
      setNewCoachError("Enter the coach's name.");
      return;
    }
    if (!email) {
      setNewCoachError(describeCreateUserError("email_required", "coach"));
      return;
    }

    setNewCoachBusy(true);

    const phoneNumber = newCoachPhoneNumber.trim();
    const combinedPhone = phoneNumber ? `${newCoachPhoneCountryCode}${phoneNumber}` : null;

    try {
      const data = await invokeEdgeFunction("edit-user", {
        target_role: "coach",
        target_id: coachId,
        email,
        name,
        phone: combinedPhone,
      });

      if (data && data.ok) {
        setEditingCoachId(null);
        setNewCoachFormOpen(false);
        setView("coach-detail");
        setSelectedCoachId(coachId);
        setCoachDetailFlash("Coach details updated.");
        setTimeout(() => setCoachDetailFlash(null), 2500);
        loadCoachDetail(coachId);
        loadOwnerCoaches();
      } else {
        setNewCoachError(describeEditUserError(data && data.reason, "coach"));
      }
    } catch (err) {
      setNewCoachError("Couldn't update the coach. Please try again.");
    } finally {
      setNewCoachBusy(false);
    }
  }

  async function toggleCoachStatus(coach) {
    const nextStatus = coach.status === "inactive" ? "active" : "inactive";

    setCoachDetailBusy(true);
    setCoachDetailError(null);

    try {
      const { data, error } = await supabase
        .from("owner_coaches")
        .update({ status: nextStatus })
        .eq("owner_id", session.user.id)
        .eq("coach_id", coach.id)
        .select("status");
      if (error) {
        const errorText = [error.message, error.details, error.hint].filter(Boolean).join(" ");
        if (nextStatus === "inactive" && errorText.includes("coach_has_clients")) {
          setCoachDetailError(await coachHasClientsMessage(coach.id, "deactivating"));
          return;
        }
        throw error;
      }
      // RLS silently filters out a disallowed update instead of erroring.
      if (!data || data.length === 0) throw new Error("You don't have permission to change this coach's status.");

      loadCoachDetail(coach.id);
      loadOwnerCoaches();
    } catch (err) {
      setCoachDetailError(err && err.message ? err.message : "Couldn't update this coach's status. Please try again.");
    } finally {
      setCoachDetailBusy(false);
    }
  }

  async function deleteCoach(coachId, name) {
    const confirmed = window.confirm(`Are you sure? This permanently deletes ${name} and all their data.`);
    if (!confirmed) return;

    setCoachDetailBusy(true);
    setCoachDetailError(null);

    try {
      const data = await invokeEdgeFunction("delete-user", { target_role: "coach", target_id: coachId });

      if (data && data.ok) {
        setOwnerCoaches((prev) => (prev.data ? { ...prev, data: prev.data.filter((c) => c.id !== coachId) } : prev));
        setSelectedCoachId(null);
        setCoachDetail(null);
        setView("users");
      } else if (data && data.reason === "has_clients") {
        setCoachDetailError(await coachHasClientsMessage(coachId, "deleting"));
      } else {
        setCoachDetailError(
          data && data.reason ? `Couldn't delete this coach: ${data.reason}` : "Couldn't delete this coach. Please try again."
        );
      }
    } catch (err) {
      setCoachDetailError("Couldn't delete this coach. Please try again.");
    } finally {
      setCoachDetailBusy(false);
    }
  }

  async function submitNewCoach() {
    setNewCoachError(null);
    const name = newCoachName.trim();
    const email = newCoachEmail.trim();

    if (!name) {
      setNewCoachError("Enter the coach's name.");
      return;
    }
    if (!email) {
      setNewCoachError(describeCreateUserError("email_required", "coach"));
      return;
    }

    setNewCoachBusy(true);

    const phoneNumber = newCoachPhoneNumber.trim();
    const combinedPhone = phoneNumber ? `${newCoachPhoneCountryCode}${phoneNumber}` : null;

    try {
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          target_role: "coach",
          email,
          name,
          phone: combinedPhone,
        },
      });
      if (error) throw error;

      if (data && data.ok) {
        setCreatedCoachCredentials({
          email: data.email || email,
          tempPassword: data.temp_password,
        });
        setNewCoachFormOpen(false);
        loadOwnerCoaches();
      } else {
        setNewCoachError(describeCreateUserError(data && data.reason, "coach"));
      }
    } catch (err) {
      setNewCoachError("Couldn't create the coach. Please try again.");
    } finally {
      setNewCoachBusy(false);
    }
  }

  // Loads the four coach Home cards. A shared base (this coach's active
  // client ids + names) is fetched first; then each card loads in parallel
  // inside its own try/catch so one failing query only affects its own card.
  async function loadHomeDashboard() {
    if (!session) return;

    const markLoading = (prev) => ({ status: "loading", data: prev.data, error: null });
    setHomeAttention(markLoading);
    setHomePending(markLoading);
    setHomeUnread(markLoading);
    setHomeActivity(markLoading);
    setHomeReminders(markLoading);

    // Reminders only depend on the coach's own notes, so they load alongside
    // (not after) the shared client fetch and survive it failing.
    const remindersPromise = loadHomeReminders();

    let base;
    try {
      // Invited clients are included so Needs attention can flag the ones
      // who've never logged in; deactivated clients are left out.
      const { data: links, error: linksErr } = await supabase
        .from("coach_clients")
        .select("client_id")
        .eq("coach_id", session.user.id)
        .in("status", ["invited", "active"]);
      if (linksErr) throw linksErr;

      const clientIds = (links || []).map((l) => l.client_id);
      const infoById = {};
      if (clientIds.length > 0) {
        const { data: infos, error: infosErr } = await supabase
          .from("user_info")
          .select("id, name, avatar_path, first_login_at")
          .in("id", clientIds);
        if (infosErr) throw infosErr;
        (infos || []).forEach((row) => {
          infoById[row.id] = row;
        });
      }

      base = {
        coachId: session.user.id,
        clientIds,
        infoById,
        nameOf: (id) => (infoById[id] && infoById[id].name) || "(name unavailable)",
      };
    } catch (err) {
      const failed = { status: "error", data: null, error: err && err.message ? err.message : "Couldn't load your clients." };
      setHomeAttention(failed);
      setHomePending(failed);
      setHomeUnread(failed);
      setHomeActivity(failed);
      await remindersPromise;
      return;
    }

    await Promise.all([
      loadHomeAttention(base),
      loadHomePending(base),
      loadHomeUnread(base),
      loadHomeActivity(base),
      remindersPromise,
    ]);
  }

  async function loadHomeAttention(base) {
    try {
      const { clientIds, infoById, nameOf } = base;
      if (clientIds.length === 0) {
        setHomeAttention({ status: "ready", data: { flagged: [], total: 0, allIds: [] }, error: null });
        return;
      }

      const today = todayStr();
      const [todayLogsRes, profilesRes, ...latestLogResults] = await Promise.all([
        supabase.from("meal_logs").select("user_id, calories").in("user_id", clientIds).eq("log_date", today),
        supabase.from("client_profile").select("user_id, target_calories").in("user_id", clientIds),
        ...clientIds.map((id) =>
          supabase.from("meal_logs").select("log_date").eq("user_id", id).order("log_date", { ascending: false }).limit(1)
        ),
      ]);
      if (todayLogsRes.error) throw todayLogsRes.error;
      if (profilesRes.error) throw profilesRes.error;
      latestLogResults.forEach((res) => {
        if (res.error) throw res.error;
      });

      const todayEntriesById = {};
      (todayLogsRes.data || []).forEach((row) => {
        if (!todayEntriesById[row.user_id]) todayEntriesById[row.user_id] = [];
        todayEntriesById[row.user_id].push(row);
      });

      const targetById = {};
      (profilesRes.data || []).forEach((row) => {
        targetById[row.user_id] = Number(row.target_calories) || 0;
      });

      const inactive = [];
      const overTarget = [];
      clientIds.forEach((id, i) => {
        if (!(infoById[id] && infoById[id].first_login_at)) {
          inactive.push({ id, kind: "inactive", daysSince: Infinity, reason: "Never logged in" });
          return;
        }

        const latestRow = (latestLogResults[i].data || [])[0];
        if (!latestRow) {
          inactive.push({ id, kind: "inactive", daysSince: Infinity, reason: "No meals logged yet" });
          return;
        }

        const daysSince = daysBetweenStr(latestRow.log_date, today);
        if (daysSince > 2) {
          inactive.push({ id, kind: "inactive", daysSince, reason: `No log in ${daysSince} days` });
          return;
        }

        const target = targetById[id];
        const actual = sumCalories(todayEntriesById[id] || []);
        if (target > 0 && statusFor(actual, target) === "red") {
          const percentOver = Math.max(1, Math.round(((actual - target) / target) * 100));
          overTarget.push({ id, kind: "over", percentOver, reason: `${percentOver}% over target` });
        }
      });

      inactive.sort((a, b) => b.daysSince - a.daysSince);
      overTarget.sort((a, b) => b.percentOver - a.percentOver);
      const allFlagged = [...inactive, ...overTarget];
      const shown = allFlagged.slice(0, 5);

      // Avatars are a nicety: if signing fails (e.g. storage policy), fall
      // back to initials rather than failing the card.
      const avatarUrlByPath = {};
      const avatarPaths = shown.map((f) => infoById[f.id] && infoById[f.id].avatar_path).filter(Boolean);
      if (avatarPaths.length > 0) {
        try {
          const { data: signed } = await supabase.storage.from("avatars").createSignedUrls(avatarPaths, 3600);
          (signed || []).forEach((s) => {
            if (s.signedUrl) avatarUrlByPath[s.path] = s.signedUrl;
          });
        } catch (avatarErr) {
          console.error("Couldn't sign client avatars (non-critical):", avatarErr);
        }
      }

      setHomeAttention({
        status: "ready",
        data: {
          flagged: shown.map((f) => {
            const avatarPath = infoById[f.id] && infoById[f.id].avatar_path;
            return { ...f, name: nameOf(f.id), avatarUrl: (avatarPath && avatarUrlByPath[avatarPath]) || null };
          }),
          total: allFlagged.length,
          allIds: allFlagged.map((f) => f.id),
        },
        error: null,
      });
    } catch (err) {
      setHomeAttention({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't check your clients." });
    }
  }

  async function loadHomePending(base) {
    try {
      const { clientIds, nameOf } = base;
      if (clientIds.length === 0) {
        setHomePending({ status: "ready", data: { noPlan: [], requestsCount: 0 }, error: null });
        return;
      }

      const [profilesRes, requestsRes] = await Promise.all([
        supabase.from("client_profile").select("user_id, plan_status").in("user_id", clientIds),
        supabase
          .from("plan_food_requests")
          .select("id", { count: "exact", head: true })
          .in("client_id", clientIds)
          .eq("status", "pending"),
      ]);
      if (profilesRes.error) throw profilesRes.error;
      if (requestsRes.error) throw requestsRes.error;

      const planStatusById = {};
      (profilesRes.data || []).forEach((row) => {
        planStatusById[row.user_id] = row.plan_status || null;
      });

      // plan_status is null (no client_profile row / legacy), "no_plan",
      // "draft", "active" or "inactive" — only active/inactive mean a plan
      // has been sent.
      const noPlan = clientIds
        .filter((id) => planStatusById[id] !== "active" && planStatusById[id] !== "inactive")
        .map((id) => ({ id, name: nameOf(id), planStatus: planStatusById[id] === "draft" ? "draft" : null }))
        .sort((a, b) => a.name.localeCompare(b.name));

      setHomePending({ status: "ready", data: { noPlan, requestsCount: requestsRes.count || 0 }, error: null });
    } catch (err) {
      setHomePending({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load pending setup." });
    }
  }

  async function loadHomeUnread(base) {
    try {
      const { coachId, clientIds, nameOf } = base;
      if (clientIds.length === 0) {
        setHomeUnread({ status: "ready", data: { total: 0, byClient: [] }, error: null });
        return;
      }

      const { data, error } = await supabase
        .from("messages")
        .select("sender_id")
        .eq("recipient_id", coachId)
        .in("sender_id", clientIds)
        .is("read_at", null);
      if (error) throw error;

      const countById = {};
      (data || []).forEach((row) => {
        countById[row.sender_id] = (countById[row.sender_id] || 0) + 1;
      });

      const byClient = Object.entries(countById)
        .map(([id, count]) => ({ id, name: nameOf(id), count }))
        .sort((a, b) => b.count - a.count);

      setHomeUnread({ status: "ready", data: { total: (data || []).length, byClient: byClient.slice(0, 5) }, error: null });
    } catch (err) {
      setHomeUnread({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load unread messages." });
    }
  }

  async function loadHomeActivity(base) {
    try {
      const { coachId, clientIds, infoById, nameOf } = base;
      if (clientIds.length === 0) {
        setHomeActivity({ status: "ready", data: [], error: null });
        return;
      }

      const [requestsRes, messagesRes] = await Promise.all([
        supabase
          .from("plan_food_requests")
          .select("id, client_id, name, created_at")
          .in("client_id", clientIds)
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("messages")
          .select("id, sender_id, created_at")
          .eq("recipient_id", coachId)
          .in("sender_id", clientIds)
          .order("created_at", { ascending: false })
          .limit(30),
      ]);
      if (requestsRes.error) throw requestsRes.error;
      if (messagesRes.error) throw messagesRes.error;

      const items = [];

      clientIds.forEach((id) => {
        const firstLoginAt = infoById[id] && infoById[id].first_login_at;
        if (firstLoginAt) {
          items.push({ key: `setup-${id}`, kind: "setup", clientId: id, at: firstLoginAt, text: `${nameOf(id)} completed setup` });
        }
      });

      (requestsRes.data || []).forEach((row) => {
        items.push({
          key: `request-${row.id}`,
          kind: "request",
          clientId: row.client_id,
          at: row.created_at,
          text: `${nameOf(row.client_id)} requested ${row.name || "a food"}`,
        });
      });

      // Only the latest message per client, so one chatty conversation
      // doesn't crowd everything else out of the feed.
      const seenSenders = new Set();
      (messagesRes.data || []).forEach((row) => {
        if (seenSenders.has(row.sender_id)) return;
        seenSenders.add(row.sender_id);
        items.push({
          key: `message-${row.id}`,
          kind: "message",
          clientId: row.sender_id,
          at: row.created_at,
          text: `${nameOf(row.sender_id)} sent a message`,
        });
      });

      items.sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
      setHomeActivity({ status: "ready", data: items.slice(0, 10), error: null });
    } catch (err) {
      setHomeActivity({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load recent activity." });
    }
  }

  function openClientDetailFromHome(clientId) {
    setSelectedClientId(clientId);
    setView("client-detail");
  }

  function openPlanBuilderFromHome(clientId) {
    pendingPlanBuilderClientIdRef.current = clientId;
    setView("plans");
  }

  function openChatWithClient(clientId) {
    setChatPeerId(clientId);
    setView("chat");
  }

  // There's no dedicated food-request approval screen yet; Administration →
  // Food list is the closest place a coach manages foods.
  function openFoodRequests() {
    setAdminTab("foodList");
    setView("administration");
  }

  function openClientsFiltered(label, ids) {
    setClientsIdFilter({ label, ids });
    setClientsView("grid");
    setClientsPage(1);
    setView("clients");
  }

  // Non-dismissed reminders due within the next 48 hours, plus any already
  // overdue (no lower bound on reminder_at). Shows the first few; `total`
  // drives the card's "+N more → Notes" link.
  async function loadHomeReminders() {
    try {
      const horizon = new Date(Date.now() + REMINDER_WINDOW_MS).toISOString();
      const { data, error, count } = await supabase
        .from("coach_notes")
        .select("*", { count: "exact" })
        .eq("user_id", session.user.id)
        .eq("reminder_dismissed", false)
        .not("reminder_at", "is", null)
        .lte("reminder_at", horizon)
        .order("reminder_at", { ascending: true })
        .limit(HOME_REMINDERS_SHOWN);
      if (error) throw error;
      const items = data || [];
      setHomeReminders({ status: "ready", data: { items, total: count ?? items.length }, error: null });
    } catch (err) {
      setHomeReminders({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load reminders." });
    }
  }

  async function dismissReminder(noteId) {
    // Optimistic: drop the row right away, resync from the server on failure.
    removeHomeReminder(noteId);

    const { error } = await supabase.from("coach_notes").update({ reminder_dismissed: true }).eq("id", noteId);
    if (error) {
      console.error("Couldn't dismiss reminder:", error);
      loadHomeReminders();
      return;
    }
    markReminderDismissedLocally(noteId);
  }

  function removeHomeReminder(noteId) {
    setHomeReminders((prev) => {
      if (!prev.data || !prev.data.items.some((n) => n.id === noteId)) return prev;
      return { ...prev, data: { items: prev.data.items.filter((n) => n.id !== noteId), total: prev.data.total - 1 } };
    });
  }

  // After a reminder is dismissed (Home card or the due pop-up): update the
  // Notes list and Home card, and let the reminder watcher drop it.
  function markReminderDismissedLocally(noteId) {
    removeHomeReminder(noteId);
    setNotes((prev) => prev.map((n) => (n.id === noteId ? { ...n, reminder_dismissed: true } : n)));
    setReminderRefreshKey((k) => k + 1);
  }

  async function toggleReminderSound() {
    const next = !reminderSoundMuted;
    setReminderSoundMuted(next);
    const { error } = await supabase.from("user_info").update({ reminder_sound_muted: next }).eq("id", session.user.id);
    if (error) {
      console.error("Couldn't save the reminder sound setting:", error);
      setReminderSoundMuted(!next);
    }
  }

  async function enableSystemNotifications() {
    if (typeof Notification === "undefined") return;
    try {
      setNotificationPermission(await Notification.requestPermission());
    } catch (err) {
      console.error("Notification permission request failed:", err);
    }
  }

  function openClientCheckInHistory(clientId) {
    setSelectedClientId(clientId);
    setView("client-checkin-history");
  }

  // Every check-in (newest first), the client's height for per-row BMI, and
  // all progress photos grouped by taken_at date. Photos and measurements
  // are independent — they are never paired row-to-row.
  async function loadClientCheckInHistory(clientId) {
    checkInHistoryClientRef.current = clientId;
    const isCurrent = () => checkInHistoryClientRef.current === clientId;
    setCheckInHistory({ status: "loading", data: null, error: null });

    try {
      const [profileRes, measurementsRes, photosRes] = await Promise.all([
        supabase.from("profile").select("height_cm").eq("user_id", clientId).maybeSingle(),
        supabase.from("body_measurements").select("*").eq("user_id", clientId),
        supabase
          .from("progress_photos")
          .select("*")
          .eq("user_id", clientId)
          .order("taken_at", { ascending: false })
          .order("created_at", { ascending: true }),
      ]);
      if (profileRes.error) throw profileRes.error;
      if (measurementsRes.error) throw measurementsRes.error;
      if (photosRes.error) throw photosRes.error;

      const photoRows = photosRes.data || [];
      const urlByPath = {};
      if (photoRows.length > 0) {
        const { data: signedUrls, error: signedUrlErr } = await supabase.storage
          .from("progress-photos")
          .createSignedUrls(photoRows.map((row) => row.photo_path), 3600);
        if (signedUrlErr) console.error("Couldn't create signed photo URLs:", signedUrlErr);
        (signedUrls || []).forEach((u) => {
          if (u.signedUrl) urlByPath[u.path] = u.signedUrl;
        });
      }

      // Rows arrive newest date first, so same-date photos are adjacent.
      const photoGroups = [];
      photoRows.forEach((row) => {
        const date = String(row.taken_at).slice(0, 10);
        const photo = { id: row.id, takenAt: date, url: urlByPath[row.photo_path] || null };
        const last = photoGroups[photoGroups.length - 1];
        if (last && last.date === date) last.photos.push(photo);
        else photoGroups.push({ date, photos: [photo] });
      });

      if (!isCurrent()) return;
      setCheckInHistory({
        status: "ready",
        data: {
          heightCm: profileRes.data ? profileRes.data.height_cm : null,
          measurements: sortMeasurementsNewestFirst(measurementsRes.data),
          photoGroups,
        },
        error: null,
      });
    } catch (err) {
      if (!isCurrent()) return;
      setCheckInHistory({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load check-in history." });
    }
  }

  function openClientMealLog(clientId) {
    setSelectedClientId(clientId);
    setMealLogDate(todayStr());
    setView("client-meal-log");
  }

  // The day's entries plus the client's calorie target (the target is also
  // what the 7-day trend is coloured against).
  async function loadCoachMealLogDay(clientId, date) {
    const isCurrent = () => mealLogRequestKeyRef.current === `${clientId}|${date}`;
    setMealLogDay({ status: "loading", data: null, error: null });
    try {
      const [logsRes, profileRes] = await Promise.all([
        supabase
          .from("meal_logs")
          .select("id, name, meal, grams, calories, protein, carbs, fat")
          .eq("user_id", clientId)
          .eq("log_date", date)
          .order("created_at", { ascending: true }),
        supabase.from("client_profile").select("target_calories").eq("user_id", clientId).maybeSingle(),
      ]);
      if (logsRes.error) throw logsRes.error;
      if (profileRes.error) throw profileRes.error;
      if (!isCurrent()) return;

      setMealLogDay({
        status: "ready",
        data: {
          date,
          entries: logsRes.data || [],
          target: Number(profileRes.data && profileRes.data.target_calories) || 0,
        },
        error: null,
      });
    } catch (err) {
      if (!isCurrent()) return;
      setMealLogDay({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load this day's meals." });
    }
  }

  async function loadCoachMealLogTrend(clientId, endDate) {
    const isCurrent = () => mealLogRequestKeyRef.current === `${clientId}|${endDate}`;
    setMealLogTrend({ status: "loading", data: null, error: null });
    try {
      const startDate = addDaysStr(endDate, -6);
      const { data, error } = await supabase
        .from("meal_logs")
        .select("log_date, calories")
        .eq("user_id", clientId)
        .gte("log_date", startDate)
        .lte("log_date", endDate);
      if (error) throw error;
      if (!isCurrent()) return;

      const entriesByDate = {};
      (data || []).forEach((row) => {
        if (!entriesByDate[row.log_date]) entriesByDate[row.log_date] = [];
        entriesByDate[row.log_date].push(row);
      });

      const days = [];
      for (let i = 0; i < 7; i++) {
        const date = addDaysStr(startDate, i);
        const entries = entriesByDate[date] || [];
        days.push({ date, actualTotal: sumCalories(entries), hasEntries: entries.length > 0 });
      }
      setMealLogTrend({ status: "ready", data: days, error: null });
    } catch (err) {
      if (!isCurrent()) return;
      setMealLogTrend({ status: "error", data: null, error: err && err.message ? err.message : "Couldn't load the 7-day trend." });
    }
  }

  function openNoteFromHome(note) {
    startEditNote(note);
    setView("notes");
  }

  async function loadNotes() {
    if (!session) return;

    setNotesLoading(true);
    setNotesError(null);

    try {
      const { data, error } = await supabase
        .from("coach_notes")
        .select("*")
        .eq("user_id", session.user.id)
        .order("updated_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
      if (error) throw error;
      setNotes(data || []);
    } catch (err) {
      setNotesError(err && err.message ? err.message : "Couldn't load your notes.");
    } finally {
      setNotesLoading(false);
    }
  }

  function startNewNote() {
    setEditingNote(null);
    setNoteFormTitle("");
    setNoteFormContent("");
    setNoteFormReminderOn(false);
    setNoteFormReminderAt("");
    setNoteFormError(null);
    setNotesView("form");
  }

  function startEditNote(note) {
    setEditingNote(note);
    setNoteFormTitle(note.title || "");
    setNoteFormContent(note.content || "");
    setNoteFormReminderOn(!!note.reminder_at);
    setNoteFormReminderAt(note.reminder_at ? toDateTimeLocalValue(new Date(note.reminder_at)) : "");
    setNoteFormError(null);
    setNotesView("form");
  }

  function cancelNoteForm() {
    setEditingNote(null);
    setNoteFormError(null);
    setNotesView("list");
  }

  function toggleNoteFormReminder(on) {
    setNoteFormReminderOn(on);
    if (on && !noteFormReminderAt) {
      const tomorrowMorning = new Date();
      tomorrowMorning.setDate(tomorrowMorning.getDate() + 1);
      tomorrowMorning.setHours(9, 0, 0, 0);
      setNoteFormReminderAt(toDateTimeLocalValue(tomorrowMorning));
    }
  }

  async function submitNoteForm() {
    const content = noteFormContent.trim();
    if (!content) {
      setNoteFormError("Write something in the note first.");
      return;
    }

    let reminderAt = null;
    if (noteFormReminderOn) {
      // A datetime-local value has no offset, so Date parses it as local time.
      const parsed = noteFormReminderAt ? new Date(noteFormReminderAt) : null;
      if (!parsed || Number.isNaN(parsed.getTime())) {
        setNoteFormError("Pick a date and time for the reminder, or turn it off.");
        return;
      }
      reminderAt = parsed.toISOString();
    }

    const fields = { title: noteFormTitle.trim() || null, content, reminder_at: reminderAt };

    setNoteFormBusy(true);
    setNoteFormError(null);

    try {
      if (editingNote) {
        // A new or changed reminder_at is reset (pop-ups pending, not
        // dismissed) by the coach_notes_reset_reminder_state trigger.
        const update = { ...fields, updated_at: new Date().toISOString() };

        const { error } = await supabase.from("coach_notes").update(update).eq("id", editingNote.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("coach_notes")
          .insert({ ...fields, user_id: session.user.id, reminder_dismissed: false });
        if (error) throw error;
      }

      setEditingNote(null);
      setNotesView("list");
      loadNotes();
      setReminderRefreshKey((k) => k + 1);
    } catch (err) {
      setNoteFormError(err && err.message ? err.message : "Couldn't save that note.");
    } finally {
      setNoteFormBusy(false);
    }
  }

  async function deleteNote(note) {
    const confirmed = window.confirm(`Delete "${noteDisplayTitle(note)}"? This can't be undone.`);
    if (!confirmed) return;

    const { error } = await supabase.from("coach_notes").delete().eq("id", note.id);
    if (error) {
      window.alert(`Couldn't delete the note: ${error.message}`);
      return;
    }

    setNotes((prev) => prev.filter((n) => n.id !== note.id));
    removeHomeReminder(note.id);
    setReminderRefreshKey((k) => k + 1);
    if (editingNote && editingNote.id === note.id) cancelNoteForm();
  }

  async function loadEventTypes() {
    if (!session) return;

    setEventTypesLoading(true);
    setEventTypesError(null);

    try {
      const { data, error } = await supabase
        .from("coach_event_types")
        .select("*")
        .eq("coach_id", session.user.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setEventTypes(data || []);
    } catch (err) {
      setEventTypesError(err && err.message ? err.message : "Couldn't load event types.");
    } finally {
      setEventTypesLoading(false);
    }
  }

  async function loadPlaceholders() {
    try {
      const { data, error } = await supabase
        .from("notification_placeholders")
        .select("*")
        .order("token", { ascending: true });
      if (error) throw error;
      setPlaceholders(data || []);
    } catch (err) {
      console.error("Couldn't load notification placeholders:", err);
    }
  }

  function startAddEventType() {
    setEditingEventTypeId(null);
    setEventTypeFormName("");
    setEventTypeFormKind("threshold");
    setEventTypeFormTimeValue("");
    setEventTypeFormPercentValue("");
    setEventTypeFormMessage("");
    setEventTypeFormError(null);
    setEventTypeFormOpen(true);
  }

  function startEditEventType(et) {
    setEditingEventTypeId(et.id);
    setEventTypeFormName(et.name);
    setEventTypeFormKind(et.condition_kind);
    setEventTypeFormTimeValue(et.condition_kind === "time" ? (et.default_value && et.default_value.time) || "" : "");
    setEventTypeFormPercentValue(
      et.condition_kind === "threshold" && et.default_value && et.default_value.percent != null
        ? String(et.default_value.percent)
        : ""
    );
    setEventTypeFormMessage(et.message_template || "");
    setEventTypeFormError(null);
    setEventTypeFormOpen(true);
  }

  function cancelEventTypeForm() {
    setEventTypeFormOpen(false);
    setEditingEventTypeId(null);
  }

  function insertPlaceholderToken(token) {
    const el = eventTypeMessageRef.current;
    if (!el) {
      setEventTypeFormMessage((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? eventTypeFormMessage.length;
    const end = el.selectionEnd ?? eventTypeFormMessage.length;
    const next = eventTypeFormMessage.slice(0, start) + token + eventTypeFormMessage.slice(end);
    setEventTypeFormMessage(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursor = start + token.length;
      el.setSelectionRange(cursor, cursor);
    });
  }

  async function submitEventTypeForm() {
    setEventTypeFormError(null);

    if (!eventTypeFormName.trim()) {
      setEventTypeFormError("Enter an event name.");
      return;
    }

    let defaultValue;
    if (eventTypeFormKind === "time") {
      if (!eventTypeFormTimeValue) {
        setEventTypeFormError("Pick a default time.");
        return;
      }
      defaultValue = { time: eventTypeFormTimeValue };
    } else {
      const pct = Number(eventTypeFormPercentValue);
      if (!eventTypeFormPercentValue || Number.isNaN(pct)) {
        setEventTypeFormError("Enter a default percent.");
        return;
      }
      defaultValue = { percent: pct };
    }

    setEventTypeFormBusy(true);
    try {
      if (editingEventTypeId) {
        const { error } = await supabase
          .from("coach_event_types")
          .update({
            name: eventTypeFormName.trim(),
            condition_kind: eventTypeFormKind,
            default_value: defaultValue,
            message_template: eventTypeFormMessage,
          })
          .eq("id", editingEventTypeId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("coach_event_types").insert({
          coach_id: session.user.id,
          name: eventTypeFormName.trim(),
          condition_kind: eventTypeFormKind,
          default_value: defaultValue,
          message_template: eventTypeFormMessage,
        });
        if (error) throw error;
      }
      setEventTypeFormOpen(false);
      setEditingEventTypeId(null);
      loadEventTypes();
    } catch (err) {
      setEventTypeFormError(err && err.message ? err.message : "Couldn't save this event type.");
    } finally {
      setEventTypeFormBusy(false);
    }
  }

  // Both Notifications lenses (By event / By client) read and write the same
  // client_event_assignments rows; the detail screen just scopes them either
  // to one event type or to one client.
  async function loadNotifDetailRows() {
    if (!session) return;
    const byEvent = notifView === "byEvent";
    const scopeId = byEvent ? notifDetailEventTypeId : notifDetailClientId;
    if (!scopeId) return;

    setNotifDetailLoading(true);
    setNotifDetailError(null);
    try {
      const { data, error } = await supabase
        .from("client_event_assignments")
        .select("*, coach_event_types!inner(coach_id)")
        .eq("coach_event_types.coach_id", session.user.id)
        .eq(byEvent ? "event_type_id" : "client_id", scopeId)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setNotifDetailRows(data || []);
    } catch (err) {
      setNotifDetailError(err && err.message ? err.message : "Couldn't load assignments.");
    } finally {
      setNotifDetailLoading(false);
    }
  }

  function switchNotifView(nextView) {
    setNotifView(nextView);
    setNotifDetailEventTypeId(null);
    setNotifDetailClientId(null);
  }

  function openNotifPicker() {
    setNotifPickerCheckedIds([]);
    setNotifPickerError(null);
    setNotifPickerOpen(true);
  }

  function closeNotifPicker() {
    setNotifPickerOpen(false);
    setNotifPickerCheckedIds([]);
    setNotifPickerError(null);
  }

  function toggleNotifPickerId(id) {
    setNotifPickerCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function saveNotifPicker() {
    if (notifPickerCheckedIds.length === 0) {
      closeNotifPicker();
      return;
    }

    const byEvent = notifView === "byEvent";
    setNotifPickerBusy(true);
    setNotifPickerError(null);
    try {
      // client_event_assignments has no coach_id column; the coach is derived
      // through event_type_id -> coach_event_types.coach_id.
      const rows = notifPickerCheckedIds.map((id) => ({
        client_id: byEvent ? id : notifDetailClientId,
        event_type_id: byEvent ? notifDetailEventTypeId : id,
        enabled: true,
        override_value: null,
      }));
      // ignoreDuplicates: a row assigned meanwhile from the other lens keeps
      // its existing override rather than being reset to the default.
      const { error } = await supabase
        .from("client_event_assignments")
        .upsert(rows, { onConflict: "client_id,event_type_id", ignoreDuplicates: true });
      if (error) throw error;
      closeNotifPicker();
      loadNotifDetailRows();
    } catch (err) {
      setNotifPickerError(err && err.message ? err.message : "Couldn't save assignments.");
    } finally {
      setNotifPickerBusy(false);
    }
  }

  function startEditOverride(row, eventType) {
    const effective = row.override_value || eventType.default_value || {};
    const current = eventType.condition_kind === "time" ? effective.time : effective.percent;
    setNotifOverrideEditingId(row.id);
    setNotifOverrideDraft(current !== null && current !== undefined ? String(current) : "");
    setNotifOverrideError(null);
  }

  function cancelEditOverride() {
    setNotifOverrideEditingId(null);
    setNotifOverrideDraft("");
    setNotifOverrideError(null);
  }

  async function removeAssignment(row, eventType, client) {
    const confirmed = window.confirm(`Remove ${client.name} from "${eventType.name}"?`);
    if (!confirmed) return;

    setNotifRemoveBusyId(row.id);
    setNotifDetailError(null);
    try {
      const { error } = await supabase.from("client_event_assignments").delete().eq("id", row.id);
      if (error) throw error;
      if (notifOverrideEditingId === row.id) cancelEditOverride();
      // Refetch rather than filter locally so the grid reflects what's
      // actually in the table (e.g. an RLS-blocked delete removes nothing).
      loadNotifDetailRows();
    } catch (err) {
      setNotifDetailError(err && err.message ? err.message : "Couldn't remove this assignment.");
    } finally {
      setNotifRemoveBusyId(null);
    }
  }

  async function saveOverride(row, eventType) {
    const isTime = eventType.condition_kind === "time";
    const pct = Number(notifOverrideDraft);
    if (!notifOverrideDraft || (!isTime && Number.isNaN(pct))) {
      setNotifOverrideError(isTime ? "Pick a time." : "Enter a percent.");
      return;
    }
    const value = isTime ? { time: notifOverrideDraft } : { percent: pct };
    const defaults = eventType.default_value || {};
    // Saving the event's own default clears the override instead of pinning
    // the client to a copy of it (so later default changes still apply).
    const matchesDefault = isTime ? defaults.time === value.time : Number(defaults.percent) === value.percent;

    setNotifOverrideBusy(true);
    setNotifOverrideError(null);
    try {
      const { data, error } = await supabase
        .from("client_event_assignments")
        .update({ override_value: matchesDefault ? null : value })
        .eq("id", row.id)
        .select()
        .maybeSingle();
      if (error) throw error;
      if (data) setNotifDetailRows((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      cancelEditOverride();
    } catch (err) {
      setNotifOverrideError(err && err.message ? err.message : "Couldn't save this value.");
    } finally {
      setNotifOverrideBusy(false);
    }
  }

  async function copyClientTelegramInviteLink(clientId, existingCode) {
    setClientDetailCopyBusy(true);
    try {
      let code = existingCode;
      // TEMP DEBUG: remove once the invite-link upsert issue is diagnosed.
      console.log("[invite-link debug] handler fired", {
        clientId,
        sessionUserId: session && session.user ? session.user.id : "(no session)",
        clientIdIsSessionUser: !!(session && session.user && clientId === session.user.id),
        existingCode: existingCode || null,
        willUpsert: !code,
      });
      if (!code) {
        code = generateLinkCode();
        const payload = { user_id: clientId, link_code: code };
        // TEMP DEBUG
        console.log("[invite-link debug] upserting notification_settings", payload);
        const { error, status } = await supabase
          .from("notification_settings")
          .upsert(payload, { onConflict: "user_id" });
        // TEMP DEBUG
        console.log("[invite-link debug] upsert result", { status, error });
        if (error) {
          // TEMP DEBUG: surface every field Postgres/PostgREST returns.
          console.error("[invite-link debug] upsert failed", {
            message: error.message,
            code: error.code,
            details: error.details,
            hint: error.hint,
            full: error,
          });
          throw error;
        }
        setClientDetail((prev) => (prev ? { ...prev, telegramLinkCode: code } : prev));
      }
      await navigator.clipboard.writeText(`https://t.me/Mmadboly_bot?start=${code}`);
      setClientDetailCopyFlash("Link copied");
      setTimeout(() => setClientDetailCopyFlash(null), 2000);
    } catch (err) {
      console.error("Couldn't generate/copy invite link:", err);
    } finally {
      setClientDetailCopyBusy(false);
    }
  }

  async function loadPlanTypes() {
    if (!session) return;

    setPlanTypesLoading(true);
    setPlanTypesError(null);

    try {
      const { data, error } = await supabase
        .from("coach_plan_types")
        .select("*")
        .eq("coach_id", session.user.id)
        .order("created_at", { ascending: true });
      if (error) throw error;
      setPlanTypes(data || []);
    } catch (err) {
      setPlanTypesError(err && err.message ? err.message : "Couldn't load your plan types.");
    } finally {
      setPlanTypesLoading(false);
    }
  }

  useEffect(() => {
    if (roleId === 1 || roleId === 2 || roleId === 4) {
      setView(homeViewForRole(roleId));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleId]);

  useEffect(() => {
    if (roleId === 4 && (view === "home" || view === "users")) {
      loadOwnerCoaches();
    }
    if (roleId === 4 && (view === "home" || view === "clients")) {
      loadOwnerClients();
    }
    if (roleId === 4 && (view === "clients" || view === "chat")) {
      loadOwnerCoaches();
    }
    if (roleId === 2 && view === "chat") {
      loadChatOwner();
    }
    if (roleId === 4 && view === "home") {
      setHomeReminders((prev) => ({ status: "loading", data: prev.data, error: null }));
      loadHomeReminders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, session]);

  useEffect(() => {
    if (view !== "clients") {
      setOwnerClientsActionError(null);
    }
    if (view !== "users") {
      setNewCoachFormOpen(false);
      setEditingCoachId(null);
    }
  }, [view]);

  useEffect(() => {
    if (roleId === 4 && view === "coach-detail" && selectedCoachId) {
      loadCoachDetail(selectedCoachId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, selectedCoachId, session]);

  useEffect(() => {
    if (roleId === 2) {
      loadCoachOrganizationName();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleId, session]);

  useEffect(() => {
    if (roleId === 2 && (view === "home" || (view === "clients" && clientsView === "grid") || view === "plans" || view === "chat" || view === "notifications")) {
      loadClients();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, clientsView, session]);

  useEffect(() => {
    if (roleId === 2 && view === "home") {
      loadHomeDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, session]);

  useEffect(() => {
    if (view !== "clients") {
      setClientsIdFilter(null);
    }
  }, [view]);

  useEffect(() => {
    if (roleId === 2 && view === "client-meal-log" && selectedClientId) {
      mealLogRequestKeyRef.current = `${selectedClientId}|${mealLogDate}`;
      loadCoachMealLogDay(selectedClientId, mealLogDate);
      loadCoachMealLogTrend(selectedClientId, mealLogDate);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, selectedClientId, mealLogDate, session]);

  useEffect(() => {
    if ((roleId === 2 || roleId === 4) && view === "notes") {
      loadNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, session]);

  // Read separately from the login user_info query so a missing column
  // (frontend deployed before the migration) can't break sign-in.
  useEffect(() => {
    if (!session || (roleId !== 2 && roleId !== 4)) return;
    let cancelled = false;
    supabase
      .from("user_info")
      .select("reminder_sound_muted")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) {
          console.error("Couldn't load the reminder sound setting:", error);
          return;
        }
        setReminderSoundMuted(!!(data && data.reminder_sound_muted));
      });
    return () => {
      cancelled = true;
    };
  }, [session, roleId]);

  // Leaving Notes always returns it to the list; entering it keeps whatever
  // openNoteFromHome set up (same pattern as the Chat selection).
  useEffect(() => {
    if (view !== "notes") {
      setNotesView("list");
      setEditingNote(null);
      setNotesSearch("");
    }
  }, [view]);

  useEffect(() => {
    if (roleId === 2 && (view === "clients" || view === "administration" || view === "client-detail")) {
      loadPlanTypes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, session]);

  useEffect(() => {
    if (roleId === 2 && view === "administration" && adminTab === "foodList") {
      loadGlobalFoods();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, adminTab, session]);

  useEffect(() => {
    if (roleId === 2 && view === "administration" && adminTab === "notificationTypes") {
      loadEventTypes();
      loadPlaceholders();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, adminTab, session]);

  useEffect(() => {
    if (roleId === 2 && view === "notifications") {
      loadEventTypes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, session]);

  useEffect(() => {
    if (roleId === 2 && view === "notifications") {
      closeNotifPicker();
      cancelEditOverride();
      setNotifDetailRows([]);
      loadNotifDetailRows();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, notifView, notifDetailEventTypeId, notifDetailClientId, session]);

  useEffect(() => {
    if (roleId === 2 && view === "plans" && planBuilderClientId) {
      loadClientPlan(planBuilderClientId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, planBuilderClientId, session]);

  useEffect(() => {
    if (roleId === 2 && view === "plans" && plansView === "details" && planDetailsClientId) {
      loadPlanDetails(planDetailsClientId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, plansView, planDetailsClientId, session]);

  useEffect(() => {
    if (view === "plans") {
      const pendingBuilderClientId = pendingPlanBuilderClientIdRef.current;
      pendingPlanBuilderClientIdRef.current = null;
      setPlansView(pendingBuilderClientId ? "builder" : "list");
      setPlanBuilderClientId(pendingBuilderClientId);
      setPlanDetailsClientId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  useEffect(() => {
    if (roleId === 2 && view === "plans" && plansView === "list") {
      loadClientPlanSummaries(clients.filter((c) => c.active).map((c) => c.id));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, plansView, clients, session]);

  useEffect(() => {
    if (roleId === 2 && view === "client-detail" && selectedClientId) {
      loadClientDetail(selectedClientId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, selectedClientId, session]);

  useEffect(() => {
    if (roleId === 2 && view === "client-checkin-history" && selectedClientId) {
      loadClientCheckInHistory(selectedClientId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, selectedClientId, session]);

  // The photo overlay belongs to the screen that opened it.
  useEffect(() => {
    setLightboxPhoto(null);
  }, [view]);

  useEffect(() => {
    if (roleId === 3) {
      loadMyCoach();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleId, session]);

  // Reloads (and re-signs thumbnails) each time the Profile tab opens.
  useEffect(() => {
    if (session && roleId !== 2 && roleId !== 4 && view === "setup" && configTab === "profile") {
      loadClientFiles();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, configTab, roleId, session]);

  useEffect(() => {
    if (view !== "chat") {
      setChatPeerId(null);
      setChatMessages([]);
      setChatError(null);
      setChatInput("");
      setChatSendError(null);
    }
  }, [view]);

  useEffect(() => {
    if (!session) {
      setChatUnreadByClient({});
      return;
    }

    loadUnreadCounts();

    const channel = supabase
      .channel(`chat-unread-${session.user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "messages", filter: `recipient_id=eq.${session.user.id}` },
        () => {
          loadUnreadCounts();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  useEffect(() => {
    if (view !== "chat" || !session) return;

    const myId = session.user.id;
    const otherId = roleId === 2 || roleId === 4 ? chatPeerId : myCoachId;
    if (!otherId) {
      setChatMessages([]);
      return;
    }

    loadChatThread(otherId);

    const channel = supabase
      .channel(`chat-thread-${myId}-${otherId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `sender_id=eq.${otherId}` },
        (payload) => {
          const row = payload.new;
          if (row.recipient_id !== myId) return;
          setChatMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
          markConversationRead(otherId);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `sender_id=eq.${myId}` },
        (payload) => {
          const row = payload.new;
          if (row.recipient_id !== otherId) return;
          setChatMessages((prev) => (prev.some((m) => m.id === row.id) ? prev : [...prev, row]));
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, roleId, chatPeerId, myCoachId, session]);

  // Coach view: the owner they belong to (owner_coaches), for the pinned
  // chat thread. Coaches can already read their owner's user_info row.
  async function loadChatOwner() {
    if (!session) return;

    try {
      const { data: link, error: linkErr } = await supabase
        .from("owner_coaches")
        .select("owner_id")
        .eq("coach_id", session.user.id)
        .maybeSingle();
      if (linkErr) throw linkErr;
      if (!link || !link.owner_id) {
        setChatOwner(null);
        return;
      }

      const { data: owner } = await supabase.from("user_info").select("name").eq("id", link.owner_id).maybeSingle();
      setChatOwner({ id: link.owner_id, name: (owner && owner.name) || "Owner" });
    } catch (err) {
      console.error("Couldn't load your owner for chat:", err);
      setChatOwner(null);
    }
  }

  async function loadMyCoach() {
    if (!session) return;

    setMyCoachLoading(true);

    try {
      const { data, error } = await supabase
        .from("coach_clients")
        .select("coach_id")
        .eq("client_id", session.user.id)
        .eq("status", "active")
        .maybeSingle();
      if (error) throw error;

      const coachId = (data && data.coach_id) || null;
      setMyCoachId(coachId);

      if (coachId) {
        const { data: coachInfo } = await supabase.from("user_info").select("name").eq("id", coachId).maybeSingle();
        // An empty name shows as "Your coach" (translated) where it's used.
        setMyCoachName((coachInfo && coachInfo.name) || "");
      } else {
        setMyCoachName(null);
      }
    } catch (err) {
      setMyCoachId(null);
      setMyCoachName(null);
    } finally {
      setMyCoachLoading(false);
    }
  }

  async function loadUnreadCounts() {
    if (!session) return;

    try {
      const { data, error } = await supabase
        .from("messages")
        .select("sender_id")
        .eq("recipient_id", session.user.id)
        .is("read_at", null);
      if (error) throw error;

      const byClient = {};
      (data || []).forEach((row) => {
        byClient[row.sender_id] = (byClient[row.sender_id] || 0) + 1;
      });
      setChatUnreadByClient(byClient);
    } catch (err) {
      // Unread badge is a convenience indicator; a failure here shouldn't block chat.
    }
  }

  async function loadChatThread(otherId) {
    if (!session || !otherId) return;

    setChatLoading(true);
    setChatError(null);

    try {
      const myId = session.user.id;
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .or(`and(sender_id.eq.${myId},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${myId})`)
        .order("created_at", { ascending: true });
      if (error) throw error;

      setChatMessages(data || []);
      await markConversationRead(otherId);
    } catch (err) {
      setChatError(errorText(err, "chat.loadFailed"));
    } finally {
      setChatLoading(false);
    }
  }

  async function markConversationRead(otherId) {
    if (!session || !otherId) return;

    try {
      const { error } = await supabase
        .from("messages")
        .update({ read_at: new Date().toISOString() })
        .eq("recipient_id", session.user.id)
        .eq("sender_id", otherId)
        .is("read_at", null);
      if (error) throw error;

      setChatUnreadByClient((prev) => {
        if (!prev[otherId]) return prev;
        const next = { ...prev };
        delete next[otherId];
        return next;
      });
    } catch (err) {
      // Best-effort; the unread badge will resync on the next load.
    }
  }

  // Best-effort background push, fired after a chat message is sent — never
  // surfaces errors or blocks the chat UI, same as checkCalorieThreshold.
  // Intentionally leaves the message body out of the notification text
  // (only the sender's name), since it goes through an external channel.
  async function notifyNewChatMessage(recipientId, senderId) {
    try {
      const { data: senderInfo } = await supabase
        .from("user_info")
        .select("name")
        .eq("id", senderId)
        .maybeSingle();

      const senderName = (senderInfo && senderInfo.name) || "Someone";

      await supabase.functions.invoke("send-notification", {
        body: {
          user_id: recipientId,
          message: `💬 You have a new message from ${senderName}.`,
          type: "chat_message",
        },
      });
    } catch (err) {
      console.error("Chat notification failed (non-critical):", err);
    }
  }

  async function sendChatMessage(otherId) {
    const body = chatInput.trim();
    if (!body || !otherId || !session) return;

    setChatSending(true);
    setChatSendError(null);

    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({ sender_id: session.user.id, recipient_id: otherId, body })
        .select()
        .single();
      if (error) throw error;

      setChatMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
      setChatInput("");
      notifyNewChatMessage(otherId, session.user.id);
    } catch (err) {
      setChatSendError(errorText(err, "chat.sendFailed"));
    } finally {
      setChatSending(false);
    }
  }

  async function loadClientDetail(clientId) {
    if (!session || !clientId) return;

    setClientDetailLoading(true);
    setClientDetailError(null);

    try {
      const [infoRes, profileRes, linkRes, ownProfileRes, measurementsRes, photosRes, planFoodsRes, notifRes] = await Promise.all([
        supabase.from("user_info").select("id, name, email, phone, first_login_at").eq("id", clientId).maybeSingle(),
        supabase
          .from("client_profile")
          .select("user_id, date_from, date_to, plan_type_id, plan_status")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase.from("coach_clients").select("status").eq("coach_id", session.user.id).eq("client_id", clientId).maybeSingle(),
        supabase
          .from("profile")
          .select("date_of_birth, age, sex, activity, goal_type, goal_rate, health_notes, original_weight_kg, height_cm")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase.from("body_measurements").select("*").eq("user_id", clientId).order("measured_at", { ascending: false }),
        supabase
          .from("progress_photos")
          .select("*")
          .eq("user_id", clientId)
          .order("taken_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1),
        supabase.from("plan_foods").select("id", { count: "exact", head: true }).eq("user_id", clientId).eq("is_draft", false),
        supabase.from("notification_settings").select("target, link_code").eq("user_id", clientId).maybeSingle(),
      ]);
      if (infoRes.error) throw infoRes.error;
      if (profileRes.error) throw profileRes.error;
      if (linkRes.error) throw linkRes.error;
      if (ownProfileRes.error) throw ownProfileRes.error;
      if (measurementsRes.error) throw measurementsRes.error;
      if (photosRes.error) throw photosRes.error;
      if (planFoodsRes.error) throw planFoodsRes.error;

      const info = infoRes.data || {};
      const clientProfile = profileRes.data || {};
      const link = linkRes.data || {};
      const ownProfile = ownProfileRes.data || {};
      const notif = notifRes.data || {};

      const measurementRows = measurementsRes.data || [];

      const currentWeight = resolveCurrentWeight(measurementRows, ownProfile.original_weight_kg);
      const latestMeasurementsRow = resolveLatestMeasurements(measurementRows);

      const photoRows = photosRes.data || [];
      let progressPhotos = [];
      if (photoRows.length > 0) {
        // Photos are a nicety: if signing fails (e.g. storage policy), show
        // the dates without images rather than failing the screen.
        const { data: signedUrls, error: signedUrlErr } = await supabase.storage
          .from("progress-photos")
          .createSignedUrls(photoRows.map((row) => row.photo_path), 3600);
        if (signedUrlErr) console.error("Couldn't create signed photo URLs:", signedUrlErr);
        const urlByPath = {};
        (signedUrls || []).forEach((u) => {
          if (u.signedUrl) urlByPath[u.path] = u.signedUrl;
        });
        progressPhotos = photoRows.map((row) => ({ id: row.id, takenAt: row.taken_at, url: urlByPath[row.photo_path] || null }));
      }

      const hasPlan = (planFoodsRes.count || 0) > 0;

      let planTypeName = null;
      if (clientProfile.plan_type_id) {
        const cached = planTypes.find((pt) => pt.id === clientProfile.plan_type_id);
        if (cached) {
          planTypeName = cached.name;
        } else {
          const { data: ptRow, error: ptErr } = await supabase
            .from("coach_plan_types")
            .select("name")
            .eq("id", clientProfile.plan_type_id)
            .maybeSingle();
          if (ptErr) throw ptErr;
          planTypeName = ptRow ? ptRow.name : null;
        }
      }

      setClientDetail({
        id: clientId,
        name: info.name || "(name unavailable)",
        email: info.email || null,
        phone: info.phone || null,
        dateFrom: clientProfile.date_from || null,
        dateTo: clientProfile.date_to || null,
        planTypeId: clientProfile.plan_type_id || null,
        planTypeName,
        firstLoginAt: info.first_login_at || null,
        coachStatus: link.status || "invited",
        hasActivePlan: hasPlan && clientProfile.plan_status === "active",
        dateOfBirth: ownProfile.date_of_birth || null,
        // Age from DOB when the client set one; otherwise the age they typed in.
        age: ownProfile.date_of_birth ? calcAgeFromDOB(ownProfile.date_of_birth) : ownProfile.age ?? null,
        sex: ownProfile.sex || null,
        originalWeightKg: ownProfile.original_weight_kg ?? null,
        currentWeight,
        heightCm: ownProfile.height_cm ?? null,
        activity: ownProfile.activity || null,
        goalType: ownProfile.goal_type || null,
        goalRate: ownProfile.goal_rate || null,
        progressPhotos,
        healthNotes: ownProfile.health_notes || null,
        bmiInfo: computeBMI({ weightKg: currentWeight ? currentWeight.weightKg : null, heightCm: ownProfile.height_cm }),
        latestMeasurementsRow,
        telegramTarget: notif.target || null,
        telegramLinkCode: notif.link_code || null,
      });
    } catch (err) {
      setClientDetailError(err && err.message ? err.message : "Couldn't load this client.");
    } finally {
      setClientDetailLoading(false);
    }
  }

  function startAddClient() {
    setAddClientName("");
    setAddClientEmail("");
    setAddClientPhoneCountryCode("+20");
    setAddClientPhoneNumber("");
    setAddClientPlanTypeId("");
    setAddClientMessage(null);
    setCreatedClientCredentials(null);
    setEditingClientId(null);
    setClientsView("add");
  }

  function startEditClient(client) {
    const { code, number } = splitPhoneByDialCode(client.phone);
    setAddClientName(client.name || "");
    setAddClientEmail(client.email || "");
    setAddClientPhoneCountryCode(code);
    setAddClientPhoneNumber(number);
    setAddClientPlanTypeId(client.planTypeId || "");
    setAddClientMessage(null);
    setCreatedClientCredentials(null);
    setEditingClientId(client.id);
    setClientsView("add");
    setView("clients");
  }

  async function submitEditClient() {
    setAddClientMessage(null);
    const clientId = editingClientId;
    const name = addClientName.trim();
    const email = addClientEmail.trim();

    if (!name) {
      setAddClientMessage({ type: "error", text: "Enter the client's name." });
      return;
    }
    if (!email) {
      setAddClientMessage({ type: "error", text: describeCreateUserError("email_required", "client") });
      return;
    }

    setAddClientBusy(true);

    const phoneNumber = addClientPhoneNumber.trim();
    const combinedPhone = phoneNumber ? `${addClientPhoneCountryCode}${phoneNumber}` : null;

    try {
      const { data, error } = await supabase.functions.invoke("edit-client", {
        body: {
          client_id: clientId,
          email,
          name,
          phone: combinedPhone,
          plan_type_id: addClientPlanTypeId || null,
        },
      });
      if (error) throw error;

      if (data && data.ok) {
        setEditingClientId(null);
        setClientsView("grid");
        setView("client-detail");
        setSelectedClientId(clientId);
        setClientDetailFlash("Client details updated.");
        setTimeout(() => setClientDetailFlash(null), 2500);
        loadClientDetail(clientId);
        loadClients();
      } else {
        setAddClientMessage({ type: "error", text: describeCreateUserError(data && data.reason, "client") });
      }
    } catch (err) {
      setAddClientMessage({ type: "error", text: "Couldn't update the client. Please try again." });
    } finally {
      setAddClientBusy(false);
    }
  }

  async function removeClient(clientId, name) {
    const confirmed = window.confirm(`Are you sure? This permanently deletes ${name} and all their data.`);
    if (!confirmed) return;

    setClientDetailBusy(true);
    setClientDetailError(null);

    try {
      // Goes through delete-user (service role) so the login account is
      // removed too, and a refusal comes back as a reason instead of a
      // silent zero-row delete.
      const data = await invokeEdgeFunction("delete-user", { target_role: "client", target_id: clientId });

      if (data && data.ok) {
        setSelectedClientId(null);
        setClientDetail(null);
        setView("clients");
        setClientsView("grid");
        loadClients();
      } else if (data && data.reason === "not_authorized") {
        setClientDetailError("You can only remove your own clients.");
      } else {
        setClientDetailError(
          data && data.reason ? `Couldn't remove this client: ${data.reason}` : "Couldn't remove this client. Please try again."
        );
      }
    } catch (err) {
      setClientDetailError("Couldn't remove this client. Please try again.");
    } finally {
      setClientDetailBusy(false);
    }
  }

  async function toggleClientStatus(client) {
    // Deactivating works from both "invited" and "active". Reactivating
    // always goes back to "active".
    const nextStatus = client.coachStatus === "inactive" ? "active" : "inactive";

    setClientDetailBusy(true);
    setClientDetailError(null);

    try {
      const { data, error } = await supabase
        .from("coach_clients")
        .update({ status: nextStatus })
        .eq("coach_id", session.user.id)
        .eq("client_id", client.id)
        .select("client_id");
      if (error) throw error;
      // An update RLS refuses matches zero rows instead of erroring.
      if (!data || data.length === 0) throw new Error("You don't have permission to change this client's status.");

      loadClientDetail(client.id);
      loadClients();
    } catch (err) {
      setClientDetailError(err && err.message ? err.message : "Couldn't update this client's status. Please try again.");
    } finally {
      setClientDetailBusy(false);
    }
  }

  async function submitAddClient() {
    setAddClientMessage(null);
    const name = addClientName.trim();
    const email = addClientEmail.trim();

    if (!name) {
      setAddClientMessage({ type: "error", text: "Enter the client's name." });
      return;
    }
    if (!email) {
      setAddClientMessage({ type: "error", text: describeCreateUserError("email_required", "client") });
      return;
    }

    setAddClientBusy(true);

    const phoneNumber = addClientPhoneNumber.trim();
    const combinedPhone = phoneNumber ? `${addClientPhoneCountryCode}${phoneNumber}` : null;

    try {
      const { data, error } = await supabase.functions.invoke("create-user", {
        body: {
          target_role: "client",
          email,
          name,
          phone: combinedPhone,
          plan_type_id: addClientPlanTypeId || null,
        },
      });
      if (error) throw error;

      if (data && data.ok) {
        setCreatedClientCredentials({
          email: data.email || email,
          tempPassword: data.temp_password,
        });
        setAddClientName("");
        setAddClientEmail("");
        setAddClientPhoneCountryCode("+20");
        setAddClientPhoneNumber("");
        setAddClientPlanTypeId("");
        setClientsView("grid");
        loadClients();
      } else {
        setAddClientMessage({ type: "error", text: describeCreateUserError(data && data.reason, "client") });
      }
    } catch (err) {
      setAddClientMessage({ type: "error", text: "Couldn't send the invite. Please try again." });
    } finally {
      setAddClientBusy(false);
    }
  }

  async function submitAddPlanType() {
    setAddPlanTypeError(null);
    const name = newPlanTypeName.trim();

    if (!name) {
      setAddPlanTypeError("Enter a plan type name.");
      return;
    }

    setAddPlanTypeBusy(true);

    try {
      const { error } = await supabase.from("coach_plan_types").insert({ coach_id: session.user.id, name });
      if (error) throw error;
      setNewPlanTypeName("");
      loadPlanTypes();
    } catch (err) {
      setAddPlanTypeError(err && err.message ? err.message : "Couldn't add plan type. Please try again.");
    } finally {
      setAddPlanTypeBusy(false);
    }
  }

  async function deletePlanType(id) {
    setPlanTypesError(null);
    try {
      const { error } = await supabase.from("coach_plan_types").delete().eq("id", id).eq("coach_id", session.user.id);
      if (error) throw error;
      loadPlanTypes();
    } catch (err) {
      setPlanTypesError(err && err.message ? err.message : "Couldn't delete plan type.");
    }
  }

  async function loadGlobalFoods() {
    setGlobalFoodsLoading(true);
    setGlobalFoodsError(null);

    try {
      const { data, error } = await supabase.from("global_food_list").select("*").order("name", { ascending: true });
      if (error) throw error;

      setGlobalFoods(
        (data || []).map((f) => ({
          id: f.id,
          name: f.name,
          calPer100g: f.cal_per_100g,
        }))
      );
    } catch (err) {
      setGlobalFoodsError(err && err.message ? err.message : "Couldn't load the global food list.");
    } finally {
      setGlobalFoodsLoading(false);
    }
  }

  async function loadClientPlan(clientId) {
    setClientPlanLoading(true);
    setClientPlanError(null);
    setClientPlanAddError(null);
    setClientPlanSaveError(null);
    setClientPlanSendError(null);
    setNewClientPlanFood({ foodKey: "", grams: "", calories: "", meal: "Breakfast", course: "Main" });

    try {
      const [planFoodsRes, profileRes, draftRes, ownProfileRes, weightCheckInRes] = await Promise.all([
        supabase.from("plan_foods").select("*").eq("user_id", clientId).order("created_at", { ascending: true }),
        supabase
          .from("client_profile")
          .select("date_from, date_to, plan_status, target_calories, target_protein_g, target_carb_g, target_fat_g")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase
          .from("client_plan_drafts")
          .select("date_from, date_to, target_calories, target_protein_g, target_carb_g, target_fat_g")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase
          .from("profile")
          .select("sex, age, original_weight_kg, height_cm, activity, goal_type, goal_rate")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase
          .from("body_measurements")
          .select("weight_kg, measured_at, created_at")
          .eq("user_id", clientId)
          .not("weight_kg", "is", null)
          .order("measured_at", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(1),
      ]);
      if (planFoodsRes.error) throw planFoodsRes.error;
      if (profileRes.error) throw profileRes.error;
      if (draftRes.error) throw draftRes.error;
      if (ownProfileRes.error) throw ownProfileRes.error;
      if (weightCheckInRes.error) throw weightCheckInRes.error;

      const versions = splitPlanVersions(planFoodsRes.data || []);
      const rows = versions.coachRows;
      // Draft targets/dates win while a draft exists, so the coach keeps
      // editing what they last saved rather than the published plan.
      const clientProfile = { ...(profileRes.data || {}), ...(versions.hasDraft && draftRes.data ? draftRes.data : {}) };
      const ownProfile = ownProfileRes.data || {};

      setClientPlanFoods(
        rows.map((f) => ({
          id: f.id,
          name: f.name,
          grams: f.grams,
          meal: f.meal,
          course: f.course || "Main",
          calories: f.calories,
        }))
      );
      setClientPlanName((rows[0] && rows[0].plan_name) || "");
      setClientPlanStatus(coachPlanStatus(clientProfile.plan_status, versions.hasPublished, versions.hasDraft));
      setClientPlanHasDraft(versions.hasDraft);

      if (rows.length > 0) {
        setClientPlanDateFrom(rows[0].plan_date_from || "");
        setClientPlanDateTo(rows[0].plan_date_to || "");
      } else {
        setClientPlanDateFrom(clientProfile.date_from || "");
        setClientPlanDateTo(clientProfile.date_to || "");
      }

      const suggested = computePlan(
        {
          sex: ownProfile.sex || "male",
          age: ownProfile.age,
          weightKg: (resolveCurrentWeight(weightCheckInRes.data, ownProfile.original_weight_kg) || {}).weightKg,
          heightCm: ownProfile.height_cm,
          activity: ownProfile.activity || "moderate",
        },
        { type: ownProfile.goal_type || "maintain", rate: ownProfile.goal_rate }
      );
      setClientPlanSuggestedCalories(suggested.calories);

      setClientPlanTargetCalories(
        clientProfile.target_calories !== null && clientProfile.target_calories !== undefined
          ? String(clientProfile.target_calories)
          : String(suggested.calories)
      );
      setClientPlanTargetProtein(
        clientProfile.target_protein_g !== null && clientProfile.target_protein_g !== undefined
          ? String(clientProfile.target_protein_g)
          : ""
      );
      setClientPlanTargetCarb(
        clientProfile.target_carb_g !== null && clientProfile.target_carb_g !== undefined
          ? String(clientProfile.target_carb_g)
          : ""
      );
      setClientPlanTargetFat(
        clientProfile.target_fat_g !== null && clientProfile.target_fat_g !== undefined
          ? String(clientProfile.target_fat_g)
          : ""
      );
    } catch (err) {
      setClientPlanError(err && err.message ? err.message : "Couldn't load this client's plan.");
    } finally {
      setClientPlanLoading(false);
    }
  }

  async function loadClientPlanSummaries(clientIds) {
    if (!clientIds || clientIds.length === 0) {
      setClientPlanSummaries({});
      setClientPlanStatuses({});
      return;
    }

    setClientPlanSummariesLoading(true);

    try {
      const [foodsRes, profilesRes] = await Promise.all([
        supabase.from("plan_foods").select("user_id, meal, is_draft").in("user_id", clientIds),
        supabase.from("client_profile").select("user_id, plan_status").in("user_id", clientIds),
      ]);
      if (foodsRes.error) throw foodsRes.error;
      if (profilesRes.error) throw profilesRes.error;

      const rowsByClient = {};
      (foodsRes.data || []).forEach((row) => {
        if (!rowsByClient[row.user_id]) rowsByClient[row.user_id] = [];
        rowsByClient[row.user_id].push(row);
      });

      const summaries = {};
      const versionsByClient = {};
      Object.keys(rowsByClient).forEach((id) => {
        const versions = splitPlanVersions(rowsByClient[id]);
        versionsByClient[id] = versions;
        summaries[id] = new Set(versions.coachRows.map((r) => r.meal)).size;
      });

      const storedStatuses = {};
      (profilesRes.data || []).forEach((row) => {
        storedStatuses[row.user_id] = row.plan_status || null;
      });
      const statuses = {};
      clientIds.forEach((id) => {
        const versions = versionsByClient[id] || { hasPublished: false, hasDraft: false };
        statuses[id] = coachPlanStatus(storedStatuses[id], versions.hasPublished, versions.hasDraft);
      });

      setClientPlanSummaries(summaries);
      setClientPlanStatuses(statuses);
    } catch (err) {
      // Plan status is a convenience indicator on the client list; a failure here
      // shouldn't block the coach from opening a client's plan.
    } finally {
      setClientPlanSummariesLoading(false);
    }
  }

  function editClientPlan(clientId) {
    setPlanBuilderClientId(clientId);
    setPlansView("builder");
  }

  function backToClientsList() {
    setPlansView("list");
    setPlanBuilderClientId(null);
    setPlanDetailsClientId(null);
  }

  function addClientPlanFood() {
    setClientPlanAddError(null);

    if (!newClientPlanFood.foodKey) {
      setClientPlanAddError("Select a food from the list first.");
      return;
    }

    const match = personalFoods.find((f) => f.id === newClientPlanFood.foodKey);

    if (!match) {
      setClientPlanAddError("That food is no longer available. Please pick another.");
      return;
    }

    const grams = Number(newClientPlanFood.grams);

    if (!grams || grams <= 0) {
      setClientPlanAddError("Enter a gram amount.");
      return;
    }

    const alreadyInMeal = clientPlanFoods.some(
      (f) => f.name === match.name && f.meal === newClientPlanFood.meal && f.course === newClientPlanFood.course
    );

    if (alreadyInMeal) {
      setClientPlanAddError(`"${match.name}" is already added under ${newClientPlanFood.meal} / ${newClientPlanFood.course}. Pick a different meal or course to add it again.`);
      return;
    }

    const food = {
      id: crypto.randomUUID(),
      name: match.name,
      grams,
      meal: newClientPlanFood.meal,
      course: newClientPlanFood.course,
      calories: match.calPer100g ? Math.round((match.calPer100g * grams) / 100) : 0,
    };

    setClientPlanFoods([...clientPlanFoods, food]);
    setNewClientPlanFood({ foodKey: "", grams: "", calories: "", meal: newClientPlanFood.meal, course: newClientPlanFood.course });
  }

  function removeClientPlanFood(id) {
    setClientPlanFoods(clientPlanFoods.filter((f) => f.id !== id));
  }

  async function saveClientPlan() {
    if (!planBuilderClientId) return;

    setClientPlanSaveError(null);

    const missing = clientPlanMissingRequirements();
    if (missing.length > 0) {
      setClientPlanSaveError(`Can't save yet. Missing: ${missing.join(", ")}.`);
      return;
    }

    setClientPlanSaveBusy(true);

    try {
      // Writes only the draft (plan_foods is_draft rows + client_plan_drafts);
      // the client keeps seeing the published plan until Send. Nothing is
      // written until this point, so leaving the builder unsaved is a no-op.
      const { error } = await supabase.rpc("save_client_plan", {
        p_client_id: planBuilderClientId,
        p_foods: clientPlanFoods.map((f) => ({
          name: f.name,
          grams: f.grams,
          meal: f.meal,
          course: f.course,
          calories: f.calories,
        })),
        p_plan_name: clientPlanName || null,
        p_date_from: clientPlanDateFrom || null,
        p_date_to: clientPlanDateTo || null,
        p_target_calories: Number(clientPlanTargetCalories),
        p_target_protein_g: Number(clientPlanTargetProtein),
        p_target_carb_g: Number(clientPlanTargetCarb),
        p_target_fat_g: Number(clientPlanTargetFat),
      });
      if (error) throw error;

      setClientPlanStatus("draft");
      setClientPlanHasDraft(true);
      setClientPlanStatuses((prev) => ({ ...prev, [planBuilderClientId]: "draft" }));
      setClientPlanSummaries((prev) => ({
        ...prev,
        [planBuilderClientId]: new Set(clientPlanFoods.map((f) => f.meal)).size,
      }));
    } catch (err) {
      setClientPlanSaveError(err && err.message ? err.message : "Couldn't save this plan. Please try again.");
    } finally {
      setClientPlanSaveBusy(false);
    }
  }

  // Same send action from the Plan Builder and from the Plans list.
  // Publishes the draft in one transaction: replaces the client-visible
  // rows and targets, marks the plan active/sent, and clears the draft.
  async function markClientPlanSent(clientId) {
    const { error } = await supabase.rpc("send_client_plan", { p_client_id: clientId });
    if (error) throw error;
    setClientPlanStatuses((prev) => ({ ...prev, [clientId]: "active" }));
  }

  // Throws away the draft; the published plan (if any) is untouched.
  async function discardClientPlanDraftById(clientId) {
    const { error } = await supabase.rpc("discard_client_plan_draft", { p_client_id: clientId });
    if (error) throw error;
  }

  async function discardClientPlanDraft() {
    if (!planBuilderClientId || !clientPlanHasDraft) return;
    if (!window.confirm("Discard all saved changes and go back to the last sent version of this plan? This can't be undone.")) return;

    setClientPlanSaveError(null);
    setClientPlanDiscardBusy(true);

    try {
      await discardClientPlanDraftById(planBuilderClientId);
      await loadClientPlan(planBuilderClientId);
    } catch (err) {
      setClientPlanSaveError(err && err.message ? err.message : "Couldn't discard the draft. Please try again.");
    } finally {
      setClientPlanDiscardBusy(false);
    }
  }

  async function sendClientPlan() {
    if (!planBuilderClientId || !clientPlanHasDraft) return;

    setClientPlanSendError(null);
    setClientPlanSendBusy(true);

    try {
      await markClientPlanSent(planBuilderClientId);
      setClientPlanStatus("active");
      setClientPlanHasDraft(false);
    } catch (err) {
      setClientPlanSendError(err && err.message ? err.message : "Couldn't send this plan. Please try again.");
    } finally {
      setClientPlanSendBusy(false);
    }
  }

  async function sendClientPlanFromList(clientId) {
    setPlanListSendError(null);
    setPlanListSendingClientId(clientId);

    try {
      await markClientPlanSent(clientId);
    } catch (err) {
      setPlanListSendError(err && err.message ? err.message : "Couldn't send this plan. Please try again.");
    } finally {
      setPlanListSendingClientId(null);
    }
  }

  // What's still needed before the Plan Builder can save. Mirrored
  // server-side in save_client_plan.
  function clientPlanMissingRequirements() {
    const missing = [];
    const filled = (v) => v !== "" && v !== null && v !== undefined && Number(v) > 0;
    if (!filled(clientPlanTargetCalories)) missing.push("target calories");
    if (!filled(clientPlanTargetProtein)) missing.push("target protein");
    if (!filled(clientPlanTargetCarb)) missing.push("target carbs");
    if (!filled(clientPlanTargetFat)) missing.push("target fat");
    if (clientPlanFoods.length === 0) missing.push("at least one food");
    return missing;
  }

  async function loadPlanDetails(clientId) {
    setPlanDetailsLoading(true);
    setPlanDetailsError(null);
    setPlanDetailsToggleError(null);
    setPlanDetailsDraftError(null);

    try {
      const [planFoodsRes, profileRes, draftRes] = await Promise.all([
        supabase.from("plan_foods").select("*").eq("user_id", clientId).order("created_at", { ascending: true }),
        supabase
          .from("client_profile")
          .select("plan_status, target_calories, target_protein_g, target_carb_g, target_fat_g")
          .eq("user_id", clientId)
          .maybeSingle(),
        supabase
          .from("client_plan_drafts")
          .select("target_calories, target_protein_g, target_carb_g, target_fat_g")
          .eq("user_id", clientId)
          .maybeSingle(),
      ]);
      if (planFoodsRes.error) throw planFoodsRes.error;
      if (profileRes.error) throw profileRes.error;
      if (draftRes.error) throw draftRes.error;

      const versions = splitPlanVersions(planFoodsRes.data || []);
      const clientProfile = profileRes.data || {};
      const targets = versions.hasDraft && draftRes.data ? draftRes.data : clientProfile;

      setPlanDetailsFoods(
        versions.coachRows.map((f) => ({
          id: f.id,
          name: f.name,
          grams: f.grams,
          meal: f.meal,
          course: f.course || "Main",
          calories: f.calories,
        }))
      );
      // planDetailsStatus is the published (client-visible) status, which
      // Deactivate/Reactivate acts on; the badge layers the draft on top.
      setPlanDetailsStatus(resolvePlanStatus(clientProfile.plan_status, versions.hasPublished));
      setPlanDetailsHasDraft(versions.hasDraft);
      setPlanDetailsTargets({
        calories: targets.target_calories ?? null,
        protein: targets.target_protein_g ?? null,
        carbs: targets.target_carb_g ?? null,
        fat: targets.target_fat_g ?? null,
      });
    } catch (err) {
      setPlanDetailsError(err && err.message ? err.message : "Couldn't load this client's plan.");
    } finally {
      setPlanDetailsLoading(false);
    }
  }

  async function runPlanDetailsDraftAction(clientId, action) {
    if (action === "discard" && !window.confirm("Discard all saved changes and go back to the last sent version of this plan? This can't be undone.")) return;

    setPlanDetailsDraftError(null);
    setPlanDetailsDraftBusy(action);

    try {
      if (action === "send") await markClientPlanSent(clientId);
      else await discardClientPlanDraftById(clientId);
      await loadPlanDetails(clientId);
    } catch (err) {
      setPlanDetailsDraftError(err && err.message ? err.message : `Couldn't ${action} this draft. Please try again.`);
    } finally {
      setPlanDetailsDraftBusy(null);
    }
  }

  function openClientPlanDetails(clientId) {
    setPlanDetailsClientId(clientId);
    setPlansView("details");
  }

  // Deactivate ↔ Reactivate. Only an already-sent plan can be toggled; the
  // button itself is never disabled by status (only while busy), so a draft
  // or missing plan gets an explanation instead.
  async function toggleClientPlanActive(clientId) {
    setPlanDetailsToggleError(null);

    if (planDetailsStatus !== "active" && planDetailsStatus !== "inactive") {
      setPlanDetailsToggleError(
        planDetailsStatus === "draft" || planDetailsHasDraft
          ? "This plan hasn't been sent yet, so there's nothing to deactivate. Send it first."
          : "This client doesn't have a plan yet."
      );
      return;
    }

    const nextStatus = planDetailsStatus === "active" ? "inactive" : "active";
    setPlanDetailsDeactivateBusy(true);

    try {
      const { error } = await supabase
        .from("client_profile")
        .update({ plan_status: nextStatus })
        .eq("user_id", clientId);
      if (error) throw error;

      setPlanDetailsStatus(nextStatus);
      setClientPlanStatuses((prev) => ({ ...prev, [clientId]: nextStatus }));
    } catch (err) {
      setPlanDetailsToggleError(
        err && err.message
          ? err.message
          : `Couldn't ${nextStatus === "inactive" ? "deactivate" : "reactivate"} this plan. Please try again.`
      );
    } finally {
      setPlanDetailsDeactivateBusy(false);
    }
  }

  async function removeClientPlanEntirely(clientId, name) {
    const confirmed = window.confirm(
      `Remove ${name || "this client"}'s plan? This permanently deletes all of their plan foods and can't be undone.`
    );
    if (!confirmed) return;

    setPlanDetailsError(null);
    setPlanDetailsRemoveBusy(true);

    try {
      const { error } = await supabase.from("plan_foods").delete().eq("user_id", clientId);
      if (error) throw error;

      const { error: draftErr } = await supabase.from("client_plan_drafts").delete().eq("user_id", clientId);
      if (draftErr) throw draftErr;

      const { error: statusErr } = await supabase
        .from("client_profile")
        .update({ plan_status: "no_plan", plan_sent_at: null })
        .eq("user_id", clientId);
      if (statusErr) throw statusErr;

      setClientPlanSummaries((prev) => ({ ...prev, [clientId]: 0 }));
      setClientPlanStatuses((prev) => ({ ...prev, [clientId]: "no_plan" }));
      setPlansView("list");
      setPlanDetailsClientId(null);
    } catch (err) {
      setPlanDetailsError(err && err.message ? err.message : "Couldn't remove this plan. Please try again.");
    } finally {
      setPlanDetailsRemoveBusy(false);
    }
  }

  async function addPersonalFood() {
    setPersonalFoodError(null);

    if (!newPersonalFood.name) {
      setPersonalFoodError(t("food.nameRequired"));
      return;
    }

    const hasCalories = newPersonalFood.calPer100g !== "" && newPersonalFood.calPer100g !== null && newPersonalFood.calPer100g !== undefined;
    const calPer100g = hasCalories ? Number(newPersonalFood.calPer100g) : null;

    if (hasCalories && (!calPer100g || calPer100g <= 0)) {
      setPersonalFoodError(t("food.caloriesPositive"));
      return;
    }

    const duplicate = personalFoods.some((f) => f.name.toLowerCase() === newPersonalFood.name.trim().toLowerCase());

    if (duplicate) {
      setPersonalFoodError(t("food.duplicate"));
      return;
    }

    const entry = {
      id: crypto.randomUUID(),
      name: newPersonalFood.name.trim(),
      calPer100g,
    };

    const { error: insErr } = await supabase.from("food_list").insert({
      id: entry.id,
      user_id: session.user.id,
      name: entry.name,
      cal_per_100g: entry.calPer100g,
    });

    if (!insErr) {
      setPersonalFoods([...personalFoods, entry]);
      setNewPersonalFood({ name: "", calPer100g: "" });
    } else {
      setPersonalFoodError(t("food.saveFailed"));
    }
  }

  async function removePersonalFood(id) {
    const { error: delErr } = await supabase.from("food_list").delete().eq("id", id).eq("user_id", session.user.id);

    if (!delErr) {
      setPersonalFoods(personalFoods.filter((f) => f.id !== id));
    } else {
      setPersonalFoodError(t("food.removeFailed"));
    }
  }

  function toggleGlobalFoodSelection(id) {
    setSelectedGlobalFoodIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  async function transferSelectedGlobalFoods() {
    setTransferError(null);

    const selected = globalFoods.filter((f) => selectedGlobalFoodIds.includes(f.id));
    if (selected.length === 0) return;

    setTransferBusy(true);

    try {
      const ownNames = new Set(personalFoods.map((f) => f.name.trim().toLowerCase()));
      const toInsert = selected.filter((f) => !ownNames.has(f.name.trim().toLowerCase()));

      if (toInsert.length > 0) {
        const { error } = await supabase.from("food_list").insert(
          toInsert.map((f) => ({
            id: crypto.randomUUID(),
            user_id: session.user.id,
            name: f.name,
            cal_per_100g: f.calPer100g,
          }))
        );
        if (error) throw error;
      }

      setSelectedGlobalFoodIds([]);

      const { data, error: reloadErr } = await supabase
        .from("food_list")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: true });
      if (reloadErr) throw reloadErr;

      setPersonalFoods((data || []).map((f) => ({ id: f.id, name: f.name, calPer100g: f.cal_per_100g })));
    } catch (err) {
      setTransferError(err && err.message ? err.message : "Couldn't transfer the selected foods. Please try again.");
    } finally {
      setTransferBusy(false);
    }
  }

  function startEditFood(food) {
    setEditingFoodId(food.id);
    setEditFoodName(food.name);
    setEditFoodCalPer100g(food.calPer100g ? String(food.calPer100g) : "");
    setEditFoodError(null);
  }

  function cancelEditFood() {
    setEditingFoodId(null);
    setEditFoodError(null);
  }

  async function saveEditFood() {
    setEditFoodError(null);

    const name = editFoodName.trim();
    if (!name) {
      setEditFoodError("Fill in the food name.");
      return;
    }

    const hasCalories = editFoodCalPer100g !== "" && editFoodCalPer100g !== null && editFoodCalPer100g !== undefined;
    const calPer100g = hasCalories ? Number(editFoodCalPer100g) : null;

    if (hasCalories && (!calPer100g || calPer100g <= 0)) {
      setEditFoodError("Calories per 100g must be a positive number, or left blank.");
      return;
    }

    setEditFoodBusy(true);

    try {
      const { error } = await supabase
        .from("food_list")
        .update({ name, cal_per_100g: calPer100g })
        .eq("id", editingFoodId)
        .eq("user_id", session.user.id);
      if (error) throw error;

      setPersonalFoods(personalFoods.map((f) => (f.id === editingFoodId ? { ...f, name, calPer100g } : f)));
      setEditingFoodId(null);
    } catch (err) {
      setEditFoodError(err && err.message ? err.message : "Couldn't save changes. Please try again.");
    } finally {
      setEditFoodBusy(false);
    }
  }

  async function addEntry() {
    setEntryError(null);

    if (entryFoodId && customName) {
      setEntryError(t("log.onlyOne"));
      return;
    }

    if (!entryFoodId && !customName) {
      setEntryError(t("log.selectOrType"));
      return;
    }

    const grams = Number(entryGrams);

    if (!grams || grams <= 0) {
      setEntryError(t("food.enterGrams"));
      return;
    }

    let entry;

    if (entryFoodId) {
      const calPer100g = planFoodCalPer100gByName[entryFoodId] || 0;

      entry = {
        id: crypto.randomUUID(),
        name: entryFoodId,
        meal: logMeal,
        grams,
        calories: Math.round((calPer100g * grams) / 100),
        protein: 0,
        carbs: 0,
        fat: 0,
      };
    } else {
      const calPer100g = Number(entryCalPer100g);

      if (!entryCalPer100g || !calPer100g || calPer100g <= 0) {
        setEntryError(t("log.enterCaloriesPer100"));
        return;
      }

      entry = {
        id: crypto.randomUUID(),
        name: customName,
        meal: logMeal,
        grams,
        calories: Math.round((calPer100g * grams) / 100),
        protein: 0,
        carbs: 0,
        fat: 0,
      };
    }

    const nextLogs = { ...logs, [selectedDate]: [...dayEntries, entry] };
    const ok = await persist({ logs: nextLogs });

    if (ok) {
      setLogs(nextLogs);
      setEntryFoodId("");
      setCustomName("");
      setEntryGrams("");
      setEntryCalPer100g("");

      checkCalorieThreshold(nextLogs, session.user.id, effectivePlan.calories, selectedDate);
    } else {
      setEntryError(t("log.saveFailed"));
    }
  }

  async function removeEntryOn(date, id) {
    const nextDay = (logs[date] || []).filter((e) => e.id !== id);
    const nextLogs = { ...logs, [date]: nextDay };
    const ok = await persist({ logs: nextLogs });

    if (ok) {
      setLogs(nextLogs);
    } else {
      setEntryError(t("log.removeFailed"));
    }
  }

  const planExpired = !planDateFrom || !planDateTo || planDateTo < todayStr() || ownPlanStatus !== "active";

  const historyDayDates = useMemo(() => {
    if (planExpired) return [];
    const count = daysBetweenStr(planDateFrom, planDateTo) + 1;
    const dates = [];
    for (let i = 0; i < count; i++) dates.push(addDaysStr(planDateFrom, i));
    return dates;
  }, [planExpired, planDateFrom, planDateTo]);

  const historyDayData = useMemo(() => {
    return historyDayDates.map((date) => {
      const entries = logs[date] || [];
      const actualTotal = sumCalories(entries);
      return { date, actualTotal, hasEntries: entries.length > 0 };
    });
  }, [historyDayDates, logs]);

  const historyMaxScale = useMemo(() => {
    const maxActual = historyDayData.reduce((max, d) => Math.max(max, d.actualTotal), 0);
    return Math.max(effectivePlan.calories, maxActual, 1) * 1.1;
  }, [historyDayData, effectivePlan.calories]);

  if (session === undefined) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif", padding: "3rem", textAlign: "center", color: INK_SOFT }}>
        {t("app.checkingSession")}
      </div>
    );
  }

  if (session === null) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif", background: PAPER, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <div style={{ background: PANEL, border: `1px solid ${GRID}`, borderRadius: 6, padding: "2rem", width: "100%", maxWidth: 360 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, marginBottom: 6 }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TEAL, letterSpacing: 1.5, textTransform: "uppercase" }}>
              {t("app.eyebrow")}
            </div>
            {/* Shows the other language in its own name; saved on this device
                and applied to the account on its first login. */}
            <button
              lang={language === "ar" ? "en" : "ar"}
              onClick={() => setLanguage(language === "ar" ? "en" : "ar").catch(() => setAuthError(t("language.loadError")))}
              style={{ ...linkButtonStyle, fontSize: 12 }}
            >
              {language === "ar" ? t("language.en") : t("language.ar")}
            </button>
          </div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, margin: "0 0 20px 0" }}>
            {authMode === "signup" ? t("auth.signupTitle") : t("auth.loginTitle")}
          </h1>

          <label style={labelStyle}>{t("auth.email")}</label>
          <input
            type="email"
            value={authEmail}
            onChange={(e) => setAuthEmail(e.target.value)}
            style={inputStyle}
            autoComplete="email"
          />

          <label style={labelStyle}>{t("auth.password")}</label>
          <input
            type="password"
            value={authPassword}
            onChange={(e) => setAuthPassword(e.target.value)}
            style={inputStyle}
            autoComplete={authMode === "signup" ? "new-password" : "current-password"}
          />
          {authMode === "signup" && (
            <div style={{ marginTop: -10, marginBottom: 14, fontSize: 11, color: INK_SOFT, lineHeight: 1.4 }}>
              {t("password.rules")}
            </div>
          )}

          <button
            onClick={handleAuthSubmit}
            disabled={authBusy}
            style={{ ...primaryButtonStyle, width: "100%", marginTop: 4, opacity: authBusy ? 0.6 : 1 }}
          >
            {authBusy ? t("common.pleaseWait") : authMode === "signup" ? t("auth.signUp") : t("auth.logIn")}
          </button>

          {authError && (
            <div style={{ marginTop: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
              {authError}
            </div>
          )}
          {authNotice && (
            <div style={{ marginTop: 10, padding: "8px 10px", background: TEAL_SOFT, color: TEAL, borderRadius: 4, fontSize: 12 }}>
              {authNotice}
            </div>
          )}

          <div style={{ marginTop: 16, textAlign: "center", fontSize: 12.5, color: INK_SOFT }}>
            {authMode === "signup" ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
            <button
              onClick={() => { setAuthMode(authMode === "signup" ? "login" : "signup"); setAuthError(null); setAuthNotice(null); }}
              style={{ background: "none", border: "none", color: TEAL, fontWeight: 600, cursor: "pointer", padding: 0, fontSize: 12.5 }}
            >
              {authMode === "signup" ? t("auth.logIn") : t("auth.signUp")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!loaded || passwordGate.userId !== session.user.id) {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif", padding: "3rem", textAlign: "center", color: INK_SOFT }}>
        {t("app.loadingData")}
      </div>
    );
  }

  // Forced password change gate. Every screen of the app renders below this
  // point, so nothing past here (nav, views, deep links into a `view`) is
  // reachable until user_info.must_change_password is confirmed false for
  // the signed-in user (the check above already holds back a gate that
  // belongs to a previous user).
  const passwordGateStatus = passwordGate.status;
  if (passwordGateStatus !== "clear") {
    return (
      <div style={{ fontFamily: "'Inter', sans-serif", background: PAPER, minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "2rem" }}>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        <div style={{ background: PANEL, border: `1px solid ${GRID}`, borderRadius: 6, padding: "2rem", width: "100%", maxWidth: 360 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TEAL, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>
            {t("app.eyebrow")}
          </div>
          {passwordGateStatus === "required" ? (
            <>
              <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, margin: "0 0 8px 0" }}>
                {t("forcedPassword.title")}
              </h1>
              <div style={{ fontSize: 12.5, color: INK_SOFT, marginBottom: 18, lineHeight: 1.5 }}>
                {t("forcedPassword.intro")}
              </div>

              <label style={labelStyle}>{t("password.new")}</label>
              <input
                type="password"
                value={forcedPassword}
                onChange={(e) => setForcedPassword(e.target.value)}
                style={inputStyle}
                autoComplete="new-password"
                disabled={forcedPasswordBusy}
              />
              <label style={labelStyle}>{t("password.confirm")}</label>
              <input
                type="password"
                value={forcedPasswordConfirm}
                onChange={(e) => setForcedPasswordConfirm(e.target.value)}
                style={inputStyle}
                autoComplete="new-password"
                disabled={forcedPasswordBusy}
              />
              <div style={{ marginTop: -10, marginBottom: 14, fontSize: 11, color: INK_SOFT, lineHeight: 1.4 }}>
                {t("password.rules")}
              </div>

              <button
                onClick={submitForcedPasswordChange}
                disabled={forcedPasswordBusy}
                style={{ ...primaryButtonStyle, width: "100%", marginTop: 4, opacity: forcedPasswordBusy ? 0.6 : 1 }}
              >
                {forcedPasswordBusy ? t("common.pleaseWait") : t("forcedPassword.submit")}
              </button>

              {forcedPasswordError && (
                <div style={{ marginTop: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                  {forcedPasswordError}
                </div>
              )}
            </>
          ) : (
            <>
              <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 22, fontWeight: 700, margin: "0 0 8px 0" }}>
                {t("loadFailed.title")}
              </h1>
              <div style={{ fontSize: 12.5, color: INK_SOFT, marginBottom: 18, lineHeight: 1.5 }}>
                {saveError || t("loadFailed.body")}
              </div>
              <button onClick={() => window.location.reload()} style={{ ...primaryButtonStyle, width: "100%" }}>
                {t("common.tryAgain")}
              </button>
            </>
          )}

          <div style={{ marginTop: 16, textAlign: "center" }}>
            <button onClick={handleLogout} style={{ ...linkButtonStyle, fontSize: 12.5 }}>
              {t("app.logOut")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const totalClientsCount = clients.length;
  const activeClientsCount = clients.filter((c) => c.status === "active").length;
  const invitedClientsCount = clients.filter((c) => c.status === "invited").length;
  const inactiveClientsCount = clients.filter((c) => c.status === "inactive").length;

  const CLIENTS_PAGE_SIZE = 10;
  const gridClients = clientsIdFilter ? clients.filter((c) => clientsIdFilter.ids.includes(c.id)) : clients;
  const totalClientsPages = Math.max(1, Math.ceil(gridClients.length / CLIENTS_PAGE_SIZE));
  const clampedClientsPage = Math.min(clientsPage, totalClientsPages);
  const pagedClients = gridClients.slice(
    (clampedClientsPage - 1) * CLIENTS_PAGE_SIZE,
    clampedClientsPage * CLIENTS_PAGE_SIZE
  );

  // Owner's Users grid: name + status filters, paged like the Clients grid.
  const COACHES_PAGE_SIZE = 10;
  const coachesNameQuery = coachesNameFilter.trim().toLowerCase();
  const filteredOwnerCoaches = (ownerCoaches.data || []).filter(
    (c) =>
      (coachesStatusFilter === "all" || c.status === coachesStatusFilter) &&
      (!coachesNameQuery || c.name.toLowerCase().includes(coachesNameQuery))
  );
  const totalCoachesPages = Math.max(1, Math.ceil(filteredOwnerCoaches.length / COACHES_PAGE_SIZE));
  const clampedCoachesPage = Math.min(coachesPage, totalCoachesPages);
  const pagedOwnerCoaches = filteredOwnerCoaches.slice(
    (clampedCoachesPage - 1) * COACHES_PAGE_SIZE,
    clampedCoachesPage * COACHES_PAGE_SIZE
  );

  const activePlanClients = clients.filter((c) => c.active);

  const chatUnreadTotal = Object.values(chatUnreadByClient).reduce((sum, n) => sum + n, 0);

  // A client is "managed" only when they have an active coach relationship
  // (coach_clients row with status "active") — never inferred from role_id
  // alone, since a standalone user also has roleId 3 but no coach.
  const isManagedClient = !!myCoachId;
  const clientPlanMissing = clientPlanMissingRequirements();

  // Shared between the standalone "Measurements"/"Progress photos" sub-tabs
  // (unmanaged users, own Save button) and the merged Profile Info screen
  // (managed clients, consolidated into the screen's single Save button).
  function renderMeasurementsSection(showOwnSaveButton) {
    return (
    <>
      <label style={labelStyle}>{t("common.date")}</label>
      <input
        type="date"
        value={newMeasurement.date}
        max={todayStr()}
        onChange={(e) => setNewMeasurement({ ...newMeasurement, date: e.target.value })}
        style={inputStyle}
      />

      <label style={labelStyle}>{t("measurements.weightKg")}</label>
      <input
        type="number"
        value={newMeasurement.weightKg}
        onChange={(e) => setNewMeasurement({ ...newMeasurement, weightKg: e.target.value })}
        style={inputStyle}
      />

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
        {MEASUREMENT_FIELDS.map((f) => (
          <div key={f.key}>
            <label style={labelStyle}>{t("measurements.fieldCm", { field: f.label })}</label>
            <input
              type="number"
              value={newMeasurement[f.key]}
              onChange={(e) => setNewMeasurement({ ...newMeasurement, [f.key]: e.target.value })}
              style={{ ...inputStyle, marginBottom: 0 }}
            />
          </div>
        ))}
      </div>

      {showOwnSaveButton && (
        <button
          onClick={addMeasurement}
          disabled={measurementSaving}
          style={{ ...primaryButtonStyle, marginTop: 14, width: "auto", background: GREEN, border: `1px solid ${GREEN}` }}
        >
          <Plus size={14} strokeWidth={2.5} />
          {measurementSaving ? t("common.saving") : t("measurements.add")}
        </button>
      )}
      {showOwnSaveButton && measurementError && (
        <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
          {measurementError}
        </div>
      )}

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 12, marginTop: 18 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
          {t("measurements.past")}
        </div>

        {measurements.length === 0 ? (
          <div style={{ fontSize: 12, color: INK_SOFT }}>{t("measurements.empty")}</div>
        ) : (
          measurements.map((m) => (
            <div key={m.id} style={{ padding: "8px 0", borderBottom: `1px solid ${GRID}` }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 12.5, fontWeight: 600, marginBottom: 3 }}>
                {shortDayLabel(String(m.measured_at).slice(0, 10))}
              </div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT }}>
                {[
                  ...(m.weight_kg !== null && m.weight_kg !== undefined ? [t("measurements.weightValue", { value: m.weight_kg })] : []),
                  ...MEASUREMENT_FIELDS.filter((f) => m[f.key] !== null && m[f.key] !== undefined).map((f) =>
                    t("measurements.fieldValue", { field: f.label, value: m[f.key] })
                  ),
                ].join(" · ") || t("measurements.noValues")}
              </div>
            </div>
          ))
        )}
      </div>
    </>
    );
  }

  function renderPhotosSection(showOwnSaveButton) {
    return (
    <>
      <label style={labelStyle}>{t("common.date")}</label>
      <input
        type="date"
        value={newPhotoDate}
        max={todayStr()}
        onChange={(e) => setNewPhotoDate(e.target.value)}
        style={inputStyle}
      />

      <label style={labelStyle}>{t("photos.photo")}</label>
      <input
        type="file"
        accept="image/*"
        ref={photoFileInputRef}
        onChange={(e) => setPhotoFile(e.target.files && e.target.files[0] ? e.target.files[0] : null)}
        style={{ ...inputStyle, padding: "6px 0" }}
      />

      {showOwnSaveButton && (
        <button
          onClick={uploadProgressPhoto}
          disabled={photoUploading || !photoFile}
          style={{ ...primaryButtonStyle, marginTop: 4, width: "auto", background: GREEN, border: `1px solid ${GREEN}` }}
        >
          <Save size={14} strokeWidth={2.5} />
          {photoUploading ? t("common.uploading") : t("photos.upload")}
        </button>
      )}
      {showOwnSaveButton && photoError && (
        <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
          {photoError}
        </div>
      )}

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 12, marginTop: 18 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
          {t("photos.past")}
        </div>

        {photos.length === 0 ? (
          <div style={{ fontSize: 12, color: INK_SOFT }}>{t("photos.empty")}</div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: 12 }}>
            {photos.map((p) => (
              <div key={p.id}>
                {p.url ? (
                  <img
                    src={p.url}
                    alt={t("photos.alt", { date: p.taken_at })}
                    style={{ width: "100%", aspectRatio: "3 / 4", objectFit: "cover", borderRadius: 4, border: `1px solid ${GRID}`, display: "block" }}
                  />
                ) : (
                  <div style={{ width: "100%", aspectRatio: "3 / 4", borderRadius: 4, border: `1px solid ${GRID}`, background: PAPER }} />
                )}
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT, marginTop: 4, textAlign: "center" }}>
                  {shortDayLabel(String(p.taken_at).slice(0, 10))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
    );
  }

  const notificationsSectionContent = !notificationSettings ? (
    <div style={{ fontSize: 12, color: INK_SOFT }}>{t("notifications.loading")}</div>
  ) : (
    <>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          padding: "12px 14px",
          background: notificationSettings.target ? GREEN_SOFT : "#EEEEEC",
          borderRadius: 4,
          marginBottom: 14,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 13,
              fontWeight: 600,
              color: notificationSettings.target ? GREEN : INK_SOFT,
            }}
          >
            {notificationSettings.target ? t("notifications.telegramConnected") : t("notifications.telegramNotConnected")}
          </div>
          {!notificationSettings.target && (
            <div style={{ fontSize: 11.5, color: INK_SOFT, marginTop: 4, maxWidth: 320, lineHeight: 1.4 }}>
              {t("notifications.telegramHelp")}
            </div>
          )}
        </div>
        <button
          onClick={checkTelegramConnection}
          style={{ ...secondaryButtonStyle, fontSize: 11, padding: "6px 10px", flexShrink: 0 }}
          disabled={saving}
        >
          {t("notifications.checkConnection")}
        </button>
      </div>

      {!notificationSettings.target && (
        <button
          onClick={connectTelegram}
          style={{ ...primaryButtonStyle, width: "auto", marginBottom: 20 }}
          disabled={saving}
        >
          {t("notifications.connectTelegram")}
        </button>
      )}

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16 }}>
        <label style={labelStyle}>{t("notifications.dailySummary")}</label>
        <button
          onClick={() =>
            updateNotificationSettings({ daily_summary_enabled: !notificationSettings.daily_summary_enabled })
          }
          style={{ ...toggleStyle(!!notificationSettings.daily_summary_enabled), marginBottom: 14 }}
          disabled={saving}
        >
          {notificationSettings.daily_summary_enabled ? t("common.on") : t("common.off")}
        </button>

        {notificationSettings.daily_summary_enabled && (
          <>
            <label style={labelStyle}>{t("notifications.atWhatTime")}</label>
            <input
              type="time"
              value={notificationSettings.daily_summary_time || ""}
              onChange={(e) => updateNotificationSettings({ daily_summary_time: e.target.value })}
              style={inputStyle}
              disabled={saving}
            />
          </>
        )}

        <label style={labelStyle}>{t("notifications.warnLimit")}</label>
        <button
          onClick={() =>
            updateNotificationSettings({ threshold_enabled: !notificationSettings.threshold_enabled })
          }
          style={{ ...toggleStyle(!!notificationSettings.threshold_enabled), marginBottom: 14 }}
          disabled={saving}
        >
          {notificationSettings.threshold_enabled ? t("common.on") : t("common.off")}
        </button>

        {notificationSettings.threshold_enabled && (
          <>
            <label style={labelStyle}>{t("notifications.warnPercent")}</label>
            <input
              type="number"
              value={thresholdPercentDraft}
              onChange={(e) => setThresholdPercentDraft(e.target.value)}
              onBlur={() => {
                if (thresholdPercentDraft !== (notificationSettings.threshold_percent ?? "")) {
                  updateNotificationSettings({ threshold_percent: thresholdPercentDraft });
                }
              }}
              style={inputStyle}
              disabled={saving}
            />
          </>
        )}
      </div>

      {saveError && (
        <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
          {saveError}
        </div>
      )}
    </>
  );

  async function saveProfileInfoAll() {
    const hasMeasurementInput = ["weightKg", ...MEASUREMENT_FIELDS.map((f) => f.key)].some(
      (k) => newMeasurement[k] !== "" && newMeasurement[k] !== null && newMeasurement[k] !== undefined
    );
    const hasPhotoInput = !!photoFile;

    const tasks = [saveSetup()];
    if (hasMeasurementInput) tasks.push(addMeasurement());
    if (hasPhotoInput) tasks.push(uploadProgressPhoto());

    await Promise.all(tasks);
  }

  const accountScreenContent = (
    <div style={panelStyle}>
      <SectionTitle>{t("account.title")}</SectionTitle>

      <div style={{ marginBottom: 20 }}>
        <label style={labelStyle}>{t("account.email")}</label>
        <div style={{ fontSize: 13 }}>{accountEmail || "—"}</div>
      </div>

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
          {t("account.avatarTitle")}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 10 }}>
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={t("account.avatarAlt")}
              style={{ width: 72, height: 72, borderRadius: "50%", objectFit: "cover", border: `1px solid ${GRID}` }}
            />
          ) : (
            <div
              style={{
                width: 72,
                height: 72,
                borderRadius: "50%",
                background: PAPER,
                border: `1px solid ${GRID}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: INK_SOFT,
              }}
            >
              <User size={28} />
            </div>
          )}
          <div>
            <input
              type="file"
              accept="image/*"
              ref={avatarFileInputRef}
              onChange={(e) => {
                const file = e.target.files && e.target.files[0] ? e.target.files[0] : null;
                if (file) uploadAvatar(file);
              }}
              style={{ fontSize: 12 }}
              disabled={avatarUploading}
            />
            {avatarUploading && <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 4 }}>{t("common.uploading")}</div>}
          </div>
        </div>
        {avatarError && (
          <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
            {avatarError}
          </div>
        )}
      </div>

      {roleId === 4 && (
        <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
          <label style={labelStyle}>{t("account.organizationName")}</label>
          <div style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
            <input
              type="text"
              placeholder={t("account.organizationPlaceholder")}
              value={organizationNameDraft}
              onChange={(e) => setOrganizationNameDraft(e.target.value)}
              style={{ ...inputStyle, width: 280, marginBottom: 0 }}
              disabled={organizationNameSaving}
            />
            <button
              onClick={saveOrganizationName}
              disabled={organizationNameSaving || organizationNameDraft.trim() === organizationName}
              style={{ ...primaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, opacity: organizationNameSaving || organizationNameDraft.trim() === organizationName ? 0.6 : 1 }}
            >
              <Save size={14} strokeWidth={2.5} />
              {organizationNameSaving ? t("common.saving") : t("common.save")}
            </button>
          </div>
          {organizationNameFlash && <div style={{ fontSize: 11, color: GREEN, marginTop: 4 }}>{t("common.saved")}</div>}
          {organizationNameError && (
            <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
              {organizationNameError}
            </div>
          )}
        </div>
      )}

      {roleId === 2 && (
        <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
          <label style={labelStyle}>{t("account.organizationName")}</label>
          <input
            type="text"
            value={organizationName}
            placeholder="—"
            readOnly
            disabled
            style={{ ...inputStyle, width: 280, marginBottom: 0 }}
          />
          {organizationNameError && (
            <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
              {organizationNameError}
            </div>
          )}
        </div>
      )}

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
        <label style={labelStyle}>{t("language.label")}</label>
        <select
          value={language}
          onChange={(e) => saveLanguagePreference(e.target.value)}
          style={{ ...inputStyle, width: 220 }}
          disabled={languageSaving}
        >
          <option value="en" lang="en">{t("language.en")}</option>
          <option value="ar" lang="ar">{t("language.ar")}</option>
        </select>
        {languageFlash && <div style={{ fontSize: 11, color: GREEN, marginTop: 4 }}>{t("common.saved")}</div>}
        {languageError && (
          <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
            {languageError}
          </div>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
          {t("account.changePassword")}
        </div>
        <label style={labelStyle}>{t("password.new")}</label>
        <input
          type="password"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          style={inputStyle}
          disabled={passwordSaving}
        />
        <label style={labelStyle}>{t("password.confirm")}</label>
        <input
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          style={inputStyle}
          disabled={passwordSaving}
        />
        <button
          onClick={submitChangePassword}
          disabled={passwordSaving}
          style={{ ...primaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}` }}
        >
          {passwordFlash ? <Check size={14} strokeWidth={2.5} /> : <Save size={14} strokeWidth={2.5} />}
          {passwordSaving ? t("common.saving") : passwordFlash ? t("account.passwordChanged") : t("account.changePassword")}
        </button>
        {passwordError && (
          <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
            {passwordError}
          </div>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16 }}>
        <button onClick={handleLogout} style={secondaryButtonStyle}>
          {t("app.logOut")}
        </button>
      </div>
    </div>
  );

  // Shared by coach and owner Home.
  function renderRemindersCard() {
    return (
      <HomeCard
        title="🔔 Upcoming reminders"
        accent={
          !homeReminders.data || homeReminders.data.items.length === 0
            ? GREEN
            : homeReminders.data.items.some((n) => new Date(n.reminder_at).getTime() < Date.now())
            ? RED
            : AMBER
        }
        state={homeReminders}
      >
        {({ items, total }) =>
          items.length === 0 ? (
            <HomeEmptyState>No upcoming reminders.</HomeEmptyState>
          ) : (
            <>
              {items.map((note) => (
                <HomeRow key={note.id}>
                  <button
                    onClick={() => openNoteFromHome(note)}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      flex: 1,
                      minWidth: 0,
                      border: "none",
                      background: "transparent",
                      padding: 0,
                      cursor: "pointer",
                      textAlign: "start",
                    }}
                  >
                    <span style={{ ...homeRowNameStyle, maxWidth: "100%" }}>{noteDisplayTitle(note)}</span>
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 4,
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: 11,
                        color: reminderColor(note.reminder_at),
                        fontWeight: new Date(note.reminder_at).getTime() < Date.now() ? 700 : 400,
                      }}
                    >
                      <Clock size={11} />
                      {formatReminderLabel(note.reminder_at)}
                    </span>
                  </button>
                  <button
                    onClick={() => dismissReminder(note.id)}
                    title="Dismiss reminder"
                    aria-label={`Dismiss reminder for ${noteDisplayTitle(note)}`}
                    style={{ ...iconButtonStyle, border: `1px solid ${GRID}`, borderRadius: 4, padding: 5, color: GREEN }}
                  >
                    <Check size={14} />
                  </button>
                </HomeRow>
              ))}
              {total > items.length && (
                <button onClick={() => setView("notes")} style={{ ...linkButtonStyle, marginTop: 10 }}>
                  +{total - items.length} more → Notes
                </button>
              )}
            </>
          )
        }
      </HomeCard>
    );
  }

  // Shared by the coach and owner Notes tabs.
  function renderNotesScreen() {
    return (
      <div>
        {notesView === "form" ? (
          <div style={{ ...panelStyle, maxWidth: 640 }}>
            <SectionTitle>{editingNote ? "Edit note" : "New note"}</SectionTitle>

            <label style={labelStyle}>Title (optional)</label>
            <input
              type="text"
              placeholder="e.g. Check in with Sara about carbs"
              value={noteFormTitle}
              onChange={(e) => setNoteFormTitle(e.target.value)}
              style={inputStyle}
              disabled={noteFormBusy}
            />

            <label style={labelStyle}>Note</label>
            <textarea
              placeholder="Write your note…"
              value={noteFormContent}
              onChange={(e) => setNoteFormContent(e.target.value)}
              rows={8}
              style={{ ...inputStyle, resize: "vertical", fontFamily: "'IBM Plex Mono', monospace" }}
              disabled={noteFormBusy}
            />

            <label style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, fontSize: 13, cursor: "pointer" }}>
              <input
                type="checkbox"
                checked={noteFormReminderOn}
                onChange={(e) => toggleNoteFormReminder(e.target.checked)}
                disabled={noteFormBusy}
              />
              <Clock size={14} color={TEAL} />
              Remind me
            </label>
            {noteFormReminderOn && (
              <input
                type="datetime-local"
                value={noteFormReminderAt}
                onChange={(e) => setNoteFormReminderAt(e.target.value)}
                style={{ ...inputStyle, maxWidth: 260 }}
                disabled={noteFormBusy}
              />
            )}
            {editingNote && editingNote.reminder_dismissed && editingNote.reminder_at && noteFormReminderOn && (
              <div style={{ fontSize: 11.5, color: INK_SOFT, marginTop: -8, marginBottom: 14 }}>
                This reminder was dismissed. Change the time to turn it back on.
              </div>
            )}

            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={submitNoteForm} style={primaryButtonStyle} disabled={noteFormBusy}>
                {noteFormBusy ? "Saving…" : "Save note"}
              </button>
              <button onClick={cancelNoteForm} style={secondaryButtonStyle} disabled={noteFormBusy}>
                Cancel
              </button>
              {editingNote && (
                <button
                  onClick={() => deleteNote(editingNote)}
                  style={{ ...secondaryButtonStyle, marginInlineStart: "auto", color: RED }}
                  disabled={noteFormBusy}
                >
                  <Trash2 size={13} /> Delete
                </button>
              )}
            </div>

            {noteFormError && (
              <div style={{ marginTop: 12, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                {noteFormError}
              </div>
            )}
          </div>
        ) : (
          (() => {
            const query = notesSearch.trim().toLowerCase();
            const visibleNotes = query
              ? notes.filter((n) => `${n.title || ""}\n${n.content || ""}`.toLowerCase().includes(query))
              : notes;

            return (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <div style={{ position: "relative", flex: 1, maxWidth: 320 }}>
                    <Search size={14} color={INK_SOFT} style={{ position: "absolute", insetInlineStart: 10, top: 10 }} />
                    <input
                      type="text"
                      placeholder="Search notes"
                      value={notesSearch}
                      onChange={(e) => setNotesSearch(e.target.value)}
                      style={{ ...inputStyle, marginBottom: 0, paddingInlineStart: 30 }}
                    />
                  </div>
                  <button onClick={startNewNote} style={primaryButtonStyle}>
                    + New note
                  </button>
                </div>

                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 16, marginBottom: 16, fontSize: 12.5, color: INK_SOFT }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer" }}>
                    <input type="checkbox" checked={!reminderSoundMuted} onChange={toggleReminderSound} />
                    Play a sound with reminders
                  </label>
                  {notificationPermission === "default" && (
                    <button onClick={enableSystemNotifications} style={linkButtonStyle}>
                      <Bell size={13} style={{ verticalAlign: -2, marginInlineEnd: 4 }} />
                      Enable notifications
                    </button>
                  )}
                  {notificationPermission === "granted" && <span>Notifications on</span>}
                  {notificationPermission === "denied" && <span>Notifications are blocked in your browser settings.</span>}
                </div>

                {notesLoading && notes.length === 0 ? (
                  <div style={{ fontSize: 12, color: INK_SOFT }}>Loading notes…</div>
                ) : notesError ? (
                  <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                    {notesError}
                  </div>
                ) : notes.length === 0 ? (
                  <div style={{ ...panelStyle, textAlign: "center" }}>
                    <div style={{ fontSize: 13, color: INK_SOFT, marginBottom: 16 }}>No notes yet</div>
                    <button onClick={startNewNote} style={{ ...primaryButtonStyle, display: "inline-flex" }}>
                      + New note
                    </button>
                  </div>
                ) : visibleNotes.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: INK_SOFT }}>No notes match "{notesSearch.trim()}".</div>
                ) : (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 12 }}>
                    {visibleNotes.map((note) => {
                      const active = isActiveReminder(note);
                      const edited = note.updated_at && new Date(note.updated_at).getTime() - new Date(note.created_at).getTime() > 1000;
                      return (
                        <div
                          key={note.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => startEditNote(note)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") startEditNote(note);
                          }}
                          style={{
                            ...panelStyle,
                            padding: "0.9rem 1rem",
                            cursor: "pointer",
                            display: "flex",
                            flexDirection: "column",
                            gap: 6,
                            borderInlineStart: `3px solid ${active ? reminderColor(note.reminder_at) : GRID}`,
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <div style={{ ...homeRowNameStyle, flex: 1, minWidth: 0 }}>{noteDisplayTitle(note)}</div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteNote(note);
                              }}
                              aria-label={`Delete ${noteDisplayTitle(note)}`}
                              style={{ ...iconButtonStyle, color: INK_SOFT, padding: 2 }}
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          {note.title && note.title.trim() && (
                            <div
                              style={{
                                fontSize: 12.5,
                                color: INK_SOFT,
                                whiteSpace: "pre-wrap",
                                overflow: "hidden",
                                display: "-webkit-box",
                                WebkitLineClamp: 3,
                                WebkitBoxOrient: "vertical",
                              }}
                            >
                              {note.content}
                            </div>
                          )}

                          {note.reminder_at && (
                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 4,
                                fontFamily: "'IBM Plex Mono', monospace",
                                fontSize: 11,
                                color: active ? reminderColor(note.reminder_at) : INK_SOFT,
                                textDecoration: active ? "none" : "line-through",
                              }}
                              title={active ? "Active reminder" : "Reminder dismissed"}
                            >
                              <Clock size={11} />
                              {formatNoteTimestamp(note.reminder_at)}
                              {active && (
                                <span
                                  style={{
                                    marginInlineStart: 4,
                                    padding: "1px 6px",
                                    borderRadius: 999,
                                    background: reminderColor(note.reminder_at) === RED ? RED_SOFT : reminderColor(note.reminder_at) === AMBER ? AMBER_SOFT : TEAL_SOFT,
                                    fontFamily: "'Space Grotesk', sans-serif",
                                    fontSize: 10,
                                    fontWeight: 700,
                                    textTransform: "uppercase",
                                    letterSpacing: 0.4,
                                  }}
                                >
                                  {reminderColor(note.reminder_at) === RED ? "Due" : "Reminder"}
                                </span>
                              )}
                            </div>
                          )}

                          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT, marginTop: "auto" }}>
                            {edited ? `Updated ${formatNoteTimestamp(note.updated_at)}` : `Created ${formatNoteTimestamp(note.created_at)}`}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()
        )}
      </div>
    );
  }

  return (
    <div style={{ fontFamily: "'Inter', sans-serif", background: PAPER, color: INK, padding: "2rem", maxWidth: 960, margin: "0 auto" }}>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link
        href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap"
        rel="stylesheet"
      />

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", borderBottom: `1px solid ${GRID}`, paddingBottom: 16, marginBottom: 20 }}>
        <div>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TEAL, letterSpacing: 1.5, textTransform: "uppercase", marginBottom: 6 }}>
            {t("app.eyebrow")}
          </div>
          <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 24, fontWeight: 700, margin: 0 }}>
            {view === "setup" && (isManagedClient ? t("nav.profile") : t("nav.configuration"))}
            {view === "log" && t("nav.log")}
            {view === "history" && t("nav.history")}
            {view === "home" && t("nav.home")}
            {view === "users" && t("nav.users")}
            {view === "clients" && t("nav.clients")}
            {view === "plans" && t("nav.plans")}
            {view === "administration" && t("nav.administration")}
            {view === "chat" && t("nav.chat")}
            {view === "notifications" && t("nav.notifications")}
            {view === "notes" && t("nav.notes")}
            {view === "account" && t("nav.account")}
            {view === "admin" && t("nav.admin")}
            {view === "client-detail" && t("nav.clientDetail")}
            {view === "coach-detail" && t("nav.coachDetail")}
            {view === "client-meal-log" && t("nav.mealLog")}
            {view === "client-checkin-history" && t("nav.checkinHistory")}
          </h1>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
            {saving ? t("app.savingStatus") : t("app.savedStatus")}
          </span>
          <button onClick={handleLogout} style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px" }}>
            {t("app.logOut")}
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, padding: "10px 14px", background: PANEL, border: `1px solid ${GRID}`, borderRadius: 6, marginBottom: 20 }}>
        <div style={{ flex: "1 1 240px", minWidth: 200 }}>
          <label style={labelStyle}>{t("feedback.ideaLabel")}</label>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              placeholder={t("feedback.ideaPlaceholder")}
              value={ideaText}
              onChange={(e) => setIdeaText(e.target.value)}
              style={{ ...smallInputStyle, flex: 1 }}
            />
            <button onClick={() => submitFeedback("idea")} style={{ ...secondaryButtonStyle, fontSize: 11, padding: "7px 10px" }}>
              {t("common.send")}
            </button>
          </div>
          {ideaFlash && <div style={{ marginTop: 4, fontSize: 11, color: GREEN }}>{t("feedback.thanks")}</div>}
          {ideaError && <div style={{ marginTop: 4, fontSize: 11, color: RED }}>{ideaError}</div>}
        </div>
        <div style={{ flex: "1 1 240px", minWidth: 200 }}>
          <label style={labelStyle}>{t("feedback.bugLabel")}</label>
          <div style={{ display: "flex", gap: 6 }}>
            <input
              type="text"
              placeholder={t("feedback.bugPlaceholder")}
              value={bugText}
              onChange={(e) => setBugText(e.target.value)}
              style={{ ...smallInputStyle, flex: 1 }}
            />
            <button onClick={() => submitFeedback("bug")} style={{ ...secondaryButtonStyle, fontSize: 11, padding: "7px 10px" }}>
              {t("common.send")}
            </button>
          </div>
          {bugFlash && <div style={{ marginTop: 4, fontSize: 11, color: GREEN }}>{t("feedback.thanks")}</div>}
          {bugError && <div style={{ marginTop: 4, fontSize: 11, color: RED }}>{bugError}</div>}
        </div>
      </div>

      {roleId !== 1 && roleId !== 2 && roleId !== 4 && (
      <>
      <div style={{ display: "flex", gap: 4, marginBottom: 20 }}>
        {[
          { id: "setup", label: isManagedClient ? t("nav.profile") : t("nav.configuration") },
          { id: "log", label: t("nav.log") },
          { id: "history", label: t("nav.history") },
          ...(roleId === 3 ? [{ id: "chat", label: t("nav.chat") }] : []),
          ...(isManagedClient ? [{ id: "notifications", label: t("nav.notifications") }] : []),
          { id: "account", label: t("nav.account") },
        ].map((t) => (
          <button
            key={t.id}
            onClick={() => setView(t.id)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              padding: "8px 16px",
              borderRadius: 4,
              border: `1px solid ${view === t.id ? TEAL : GRID}`,
              background: view === t.id ? TEAL_SOFT : PANEL,
              color: view === t.id ? TEAL : INK_SOFT,
              fontFamily: "'Space Grotesk', sans-serif",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            {t.label}
            {t.id === "chat" && chatUnreadTotal > 0 && <UnreadBadge count={chatUnreadTotal} />}
          </button>
        ))}
      </div>

      {view === "setup" && (
        <div>
          <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${GRID}`, paddingBottom: 12 }}>
            {(isManagedClient
              ? [
                  { id: "profile", label: t("configTabs.profileInfo") },
                  { id: "myPlan", label: t("configTabs.myPlan") },
                ]
              : [
                  { id: "profile", label: t("configTabs.profileProgram") },
                  { id: "measurements", label: t("configTabs.measurements") },
                  { id: "photos", label: t("configTabs.photos") },
                  { id: "foodListConfig", label: t("configTabs.foodList") },
                  { id: "foodMaterials", label: t("configTabs.createPlan") },
                  { id: "notifications", label: t("nav.notifications") },
                ]
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setConfigTab(tab.id)}
                style={{
                  padding: "7px 14px",
                  borderRadius: 4,
                  border: `1px solid ${configTab === tab.id ? TEAL : GRID}`,
                  background: configTab === tab.id ? TEAL_SOFT : PANEL,
                  color: configTab === tab.id ? TEAL : INK_SOFT,
                  fontFamily: "'Space Grotesk', sans-serif",
                  fontSize: 12.5,
                  fontWeight: 600,
                  cursor: "pointer",
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {configTab === "profile" && (
            <div style={panelStyle}>
              <SectionTitle>{isManagedClient ? t("configTabs.profileInfo") : t("configTabs.profileProgram")}</SectionTitle>

              <div style={{ borderBottom: `1px solid ${GRID}`, paddingBottom: 16, marginBottom: 20 }}>
                {!isManagedClient && (
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {t("profile.accountSetByCoach")}
                  </div>
                )}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                  <div>
                    <div style={labelStyle}>{t("profile.name")}</div>
                    <div style={{ fontSize: 13 }}><bdi>{coachOwnedInfo.name || "—"}</bdi></div>
                  </div>
                  <div>
                    <div style={labelStyle}>{t("account.email")}</div>
                    <div style={{ fontSize: 13 }}><bdi dir="ltr">{coachOwnedInfo.email || "—"}</bdi></div>
                  </div>
                  <div>
                    <div style={labelStyle}>{t("profile.mobile")}</div>
                    <div style={{ fontSize: 13 }}><bdi dir="ltr">{coachOwnedInfo.phone || "—"}</bdi></div>
                  </div>
                  <div>
                    <div style={labelStyle}>{t("profile.planDates")}</div>
                    <div style={{ fontSize: 13 }}>
                      {coachOwnedInfo.planDateFrom || coachOwnedInfo.planDateTo
                        ? t("common.dateRange", { from: coachOwnedInfo.planDateFrom || "—", to: coachOwnedInfo.planDateTo || "—" })
                        : "—"}
                    </div>
                  </div>
                  {isManagedClient && (
                    <div>
                      <div style={labelStyle}>{t("profile.planType")}</div>
                      <div style={{ fontSize: 13 }}>{coachOwnedInfo.planTypeName || "—"}</div>
                    </div>
                  )}
                </div>
              </div>

              {isManagedClient && (
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                  {t("profile.basicInfo")}
                </div>
              )}

              <label style={labelStyle}>{t("profile.sex")}</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {["male", "female"].map((s) => (
                  <button key={s} onClick={() => setProfile({ ...profile, sex: s })} style={toggleStyle(profile.sex === s)}>
                    {s === "male" ? t("profile.male") : t("profile.female")}
                  </button>
                ))}
              </div>

              <label style={labelStyle}>{t("profile.dateOfBirth")}</label>
              <input
                type="date"
                value={profile.dateOfBirth || ""}
                max={todayStr()}
                onChange={(e) => {
                  const val = e.target.value;
                  const computedAge = calcAgeFromDOB(val);
                  setProfile({ ...profile, dateOfBirth: val, age: computedAge !== null ? computedAge : profile.age });
                }}
                style={inputStyle}
              />
              {profile.dateOfBirth && (
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginTop: -8, marginBottom: 14 }}>
                  {t("profile.ageFromBirth", { age: profile.age })}
                </div>
              )}

              <label style={labelStyle}>{profile.dateOfBirth ? t("profile.ageCalculated") : t("profile.age")}</label>
              <input
                type="number"
                value={profile.age}
                onChange={(e) => setProfile({ ...profile, age: e.target.value })}
                style={profile.dateOfBirth ? { ...inputStyle, background: GRID, color: INK_SOFT } : inputStyle}
                readOnly={!!profile.dateOfBirth}
                disabled={!!profile.dateOfBirth}
              />

              <label style={labelStyle}>{t("profile.startingWeight")}</label>
              <input
                type="number"
                value={profile.originalWeightKg}
                onChange={(e) => setProfile({ ...profile, originalWeightKg: e.target.value })}
                style={hasWeightCheckIn ? { ...inputStyle, background: GRID, color: INK_SOFT } : inputStyle}
                readOnly={hasWeightCheckIn}
                disabled={hasWeightCheckIn}
              />
              {hasWeightCheckIn && (
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginTop: -8, marginBottom: 14 }}>
                  {t("profile.weightLocked")}
                </div>
              )}

              <label style={labelStyle}>{t("profile.height")}</label>
              <input type="number" value={profile.heightCm} onChange={(e) => setProfile({ ...profile, heightCm: e.target.value })} style={inputStyle} />

              <label style={labelStyle}>{t("profile.activity")}</label>
              <select value={profile.activity} onChange={(e) => setProfile({ ...profile, activity: e.target.value })} style={inputStyle}>
                {ACTIVITY_LEVELS.map((a) => (
                  <option key={a.id} value={a.id}>{a.label}</option>
                ))}
              </select>

              <label style={labelStyle}>{t("profile.healthNotes")}</label>
              <textarea
                value={profile.healthNotes || ""}
                onChange={(e) => setProfile({ ...profile, healthNotes: e.target.value })}
                placeholder={t("profile.healthNotesPlaceholder")}
                rows={3}
                style={{ ...inputStyle, resize: "vertical", fontFamily: "'IBM Plex Mono', monospace" }}
              />

              <label style={labelStyle}>{t("files.label")}</label>
              <div style={{ marginBottom: 14 }}>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginBottom: 8 }}>
                  {t("files.help", { max: CLIENT_FILE_MAX_COUNT })}
                </div>
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,application/pdf,.jpg,.jpeg,.png,.webp,.pdf"
                  ref={clientFileInputRef}
                  onChange={(e) => uploadClientFiles(e.target.files)}
                  style={{ display: "none" }}
                />
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                  <button
                    type="button"
                    onClick={() => clientFileInputRef.current && clientFileInputRef.current.click()}
                    disabled={clientFiles.length >= CLIENT_FILE_MAX_COUNT}
                    style={{ ...secondaryButtonStyle, opacity: clientFiles.length >= CLIENT_FILE_MAX_COUNT ? 0.5 : 1 }}
                  >
                    <Paperclip size={14} /> {t("files.attach")}
                  </button>
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT }}>
                    {clientFiles.length} / {CLIENT_FILE_MAX_COUNT}
                  </span>
                </div>

                {clientFileUploads.map((u) => (
                  <div
                    key={u.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                      padding: "8px 10px",
                      marginBottom: 6,
                      borderRadius: 4,
                      background: u.status === "failed" ? RED_SOFT : PAPER,
                      color: u.status === "failed" ? RED : INK,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div dir="auto" style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 600, textAlign: "start" }}>{u.name}</div>
                      <div style={{ fontSize: 11.5 }}>
                        {u.status === "queued" ? t("files.waiting") : u.status === "uploading" ? t("common.uploading") : u.error}
                      </div>
                    </div>
                    {u.status === "failed" && (
                      <button
                        type="button"
                        onClick={() => setClientFileUploads((prev) => prev.filter((x) => x.key !== u.key))}
                        style={{ border: "none", background: "transparent", color: RED, cursor: "pointer", padding: 4, display: "flex" }}
                        aria-label={t("files.dismiss")}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}

                {clientFilesError && (
                  <div style={{ padding: "8px 10px", marginBottom: 6, background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                    {clientFilesError}
                  </div>
                )}

                {clientFilesLoading && clientFiles.length === 0 && (
                  <div style={{ fontSize: 12, color: INK_SOFT }}>{t("files.loading")}</div>
                )}

                {clientFiles.map((f) => (
                  <div
                    key={f.id}
                    style={{ display: "flex", alignItems: "center", gap: 10, padding: "6px 0", borderTop: `1px solid ${GRID}` }}
                  >
                    <button
                      type="button"
                      onClick={() => openClientFile(f)}
                      style={{ display: "flex", alignItems: "center", gap: 10, flex: 1, minWidth: 0, border: "none", background: "transparent", padding: 0, cursor: "pointer", textAlign: "start", color: INK }}
                    >
                      {f.thumbUrl ? (
                        <img src={f.thumbUrl} alt="" style={{ width: 48, height: 48, objectFit: "cover", borderRadius: 4, border: `1px solid ${GRID}`, flexShrink: 0 }} />
                      ) : (
                        <div style={{ width: 48, height: 48, borderRadius: 4, border: `1px solid ${GRID}`, background: PAPER, display: "flex", alignItems: "center", justifyContent: "center", color: INK_SOFT, flexShrink: 0 }}>
                          {f.mime_type === "application/pdf" ? <FileText size={22} /> : <ImageIcon size={22} />}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div dir="auto" style={{ fontSize: 13, fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", textAlign: "start" }}>{f.file_name}</div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                          {t("files.meta", { size: formatFileSize(f.size_bytes), date: localDateStr(new Date(f.created_at)) })}
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteClientFile(f)}
                      disabled={clientFileDeletingId === f.id}
                      style={{ border: "none", background: "transparent", color: RED, cursor: "pointer", padding: 8, display: "flex", flexShrink: 0, opacity: clientFileDeletingId === f.id ? 0.5 : 1 }}
                      aria-label={t("files.deleteLabel", { name: f.file_name })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>

              <label style={labelStyle}>{t("profile.goal")}</label>
              <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                {["cut", "maintain", "bulk"].map((g) => (
                  <button key={g} onClick={() => setGoal({ ...goal, type: g })} style={{ ...toggleStyle(goal.type === g), flex: 1 }}>
                    {g === "cut" ? t("profile.cut") : g === "bulk" ? t("profile.bulk") : t("profile.maintain")}
                  </button>
                ))}
              </div>

              {goal.type !== "maintain" && (
                <>
                  <label style={labelStyle}>{t("profile.pace")}</label>
                  <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                    {RATES.map((r) => (
                      <button key={r.id} onClick={() => setGoal({ ...goal, rate: r.id })} style={{ ...toggleStyle(goal.rate === r.id), flex: 1, fontSize: 11 }}>
                        {r.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {!isManagedClient && bmiInfo && (
                <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 12, marginTop: 4, marginBottom: 4 }}>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {t("bmi.title")}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "baseline",
                      padding: "8px 10px",
                      background: STATUS_META[bmiInfo.status].soft,
                      borderRadius: 4,
                      marginBottom: 8,
                    }}
                  >
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 12, fontWeight: 700, color: STATUS_META[bmiInfo.status].color, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      {bmiCategoryLabel(bmiInfo)}
                    </span>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: STATUS_META[bmiInfo.status].color }}>
                      {t("bmi.value", { value: bmiInfo.bmi.toFixed(1) })}
                      {bmiInfo.diffLabel !== "within" &&
                        ` · ${
                          bmiInfo.diffLabel === "above"
                            ? t("bmi.aboveStandard", { percent: bmiInfo.percentDiff.toFixed(1) })
                            : t("bmi.belowStandard", { percent: bmiInfo.percentDiff.toFixed(1) })
                        }`}
                    </span>
                  </div>

                  <p style={{ fontSize: 12.5, lineHeight: 1.6, color: INK, margin: "0 0 4px 0" }}>
                    {bmiSentence(bmiInfo)}
                  </p>
                  <p style={{ fontSize: 10.5, lineHeight: 1.5, color: INK_SOFT, margin: 0, fontStyle: "italic" }}>
                    {t("bmi.disclaimer")}
                  </p>
                </div>
              )}

              {!isManagedClient && (
              <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 12, marginTop: 4 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "baseline",
                    padding: "8px 10px",
                    background: TEAL_SOFT,
                    borderRadius: 4,
                    marginBottom: 10,
                  }}
                >
                  <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 12, fontWeight: 700, color: TEAL, textTransform: "uppercase", letterSpacing: 0.5 }}>
                    {planOverride
                      ? (JSON.stringify(planOverride) === JSON.stringify(savedPlanOverride) ? t("profile.activeManual") : t("profile.proposedManual"))
                      : t("profile.activeCalculated")}
                  </span>
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: TEAL }}>
                    {t("profile.macroSummary", { calories: effectivePlan.calories, protein: effectivePlan.protein, carbs: effectivePlan.carbs, fat: effectivePlan.fat })}
                  </span>
                </div>

                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT, marginBottom: 8 }}>
                  {t("profile.calculatedPlan", {
                    summary: t("profile.macroSummary", { calories: computedPlan.calories, protein: computedPlan.protein, carbs: computedPlan.carbs, fat: computedPlan.fat }),
                  })}
                </div>
                <button
                  onClick={() => { setPlanOverride(null); setSavedPlanOverride(null); persist({ planOverride: null }); }}
                  style={{ ...toggleStyle(!planOverride), fontSize: 11, marginBottom: 10 }}
                >
                  {t("profile.useCalculated")}
                </button>

                <label style={labelStyle}>{t("profile.manualTarget")}</label>
                <input
                  type="number"
                  placeholder={t("profile.manualTargetPlaceholder")}
                  value={planOverride ? planOverride.calories : ""}
                  onChange={(e) => {
                    const cal = Number(e.target.value) || 0;
                    const manual = {
                      calories: cal,
                      protein: computedPlan.protein,
                      carbs: Math.round(Math.max(cal - computedPlan.protein * 4 - computedPlan.fat * 9, 0) / 4),
                      fat: computedPlan.fat,
                    };
                    setPlanOverride(cal > 0 ? manual : null);
                  }}
                  style={inputStyle}
                />
              </div>
              )}

              {!isManagedClient && (
                <>
                  <button onClick={saveSetup} style={{ ...primaryButtonStyle, marginTop: 8, width: "auto", background: GREEN, border: `1px solid ${GREEN}` }}>
                    {setupSavedFlash ? <Check size={14} strokeWidth={2.5} /> : <Save size={14} strokeWidth={2.5} />}
                    {setupSavedFlash ? t("profile.configSaved") : t("profile.saveConfig")}
                  </button>
                  {saveError && (
                    <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {saveError}
                    </div>
                  )}
                </>
              )}

              {isManagedClient && (
                <>
                  <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 20, marginTop: 24 }}>
                    <SectionTitle>{t("configTabs.measurements")}</SectionTitle>
                    {renderMeasurementsSection(false)}
                  </div>

                  <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 20, marginTop: 24 }}>
                    <SectionTitle>{t("configTabs.photos")}</SectionTitle>
                    {renderPhotosSection(false)}
                  </div>

                  <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 20, marginTop: 24 }}>
                    <button
                      onClick={saveProfileInfoAll}
                      disabled={saving || measurementSaving || photoUploading}
                      style={{ ...primaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}` }}
                    >
                      {setupSavedFlash ? <Check size={14} strokeWidth={2.5} /> : <Save size={14} strokeWidth={2.5} />}
                      {saving || measurementSaving || photoUploading ? t("common.saving") : setupSavedFlash ? t("common.saved") : t("common.save")}
                    </button>
                    {(saveError || measurementError || photoError) && (
                      <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                        {saveError || measurementError || photoError}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {isManagedClient && configTab === "myPlan" && (
            <div style={panelStyle}>
              <SectionTitle>{t("configTabs.myPlan")}</SectionTitle>

              {ownPlanStatus !== "active" ? (
                <div style={{ fontSize: 12, color: INK_SOFT }}>{t("myPlan.noActivePlan")}</div>
              ) : (
                <>
                  {planName && (
                    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 6 }}>
                      <bdi>{planName}</bdi>
                    </div>
                  )}
                  {(planDateFrom || planDateTo) && (
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginBottom: 14 }}>
                      {t("common.dateRange", { from: planDateFrom || "—", to: planDateTo || "—" })}
                    </div>
                  )}

                  <DailyTargetCard
                    calories={coachSetPlanTargets.calories ?? effectivePlan.calories}
                    protein={coachSetPlanTargets.protein ?? effectivePlan.protein}
                    carbs={coachSetPlanTargets.carb ?? effectivePlan.carbs}
                    fat={coachSetPlanTargets.fat ?? effectivePlan.fat}
                    style={{ marginBottom: 18 }}
                  />

                  {foods.length === 0 ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>{t("myPlan.noFoodsFromCoach")}</div>
                  ) : (
                    <MealPlanCards foods={foods} />
                  )}
                </>
              )}
            </div>
          )}

          {!isManagedClient && configTab === "measurements" && (
            <div style={panelStyle}>
              <SectionTitle>{t("configTabs.measurements")}</SectionTitle>
              {renderMeasurementsSection(true)}
            </div>
          )}

          {!isManagedClient && configTab === "photos" && (
            <div style={panelStyle}>
              <SectionTitle>{t("configTabs.photos")}</SectionTitle>
              {renderPhotosSection(true)}
            </div>
          )}

          {!isManagedClient && configTab === "foodMaterials" && (
            <div style={panelStyle}>
              <SectionTitle>{t("configTabs.createPlan")}</SectionTitle>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
                {t("createPlan.define")}
              </div>
              <div style={{ marginBottom: 14 }}>
                <span
                  style={{
                    display: "inline-block",
                    padding: "3px 8px",
                    background: TEAL_SOFT,
                    color: TEAL,
                    borderRadius: 4,
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {t("createPlan.dailyTarget", { calories: effectivePlan.calories })}
                </span>
              </div>
              <div
                style={{
                  fontSize: 12,
                  color: INK_SOFT,
                  lineHeight: 1.5,
                  background: "#EEEEEC",
                  border: `1px solid ${GRID}`,
                  borderRadius: 4,
                  padding: "10px 12px",
                  marginBottom: 14,
                }}
              >
                {t("createPlan.help")}
              </div>

              <label style={labelStyle}>{t("createPlan.name")}</label>
              <input
                type="text"
                placeholder={t("createPlan.namePlaceholder")}
                value={planName}
                onChange={(e) => {
                  const val = e.target.value;
                  setPlanName(val);
                  persist({ planName: val });
                }}
                style={{ ...inputStyle, width: "50%" }}
              />

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 6 }}>
                <div>
                  <label style={labelStyle}>{t("dates.from")}</label>
                  <input
                    type="date"
                    value={planDateFrom}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlanDateFrom(val);
                      if (!planDateTo || val <= planDateTo) persist({ planDateFrom: val });
                    }}
                    style={{ ...inputStyle, marginBottom: 0 }}
                  />
                </div>
                <div>
                  <label style={labelStyle}>{t("dates.to")}</label>
                  <input
                    type="date"
                    value={planDateTo}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPlanDateTo(val);
                      if (!planDateFrom || val >= planDateFrom) persist({ planDateTo: val });
                    }}
                    style={{ ...inputStyle, marginBottom: 0 }}
                  />
                </div>
              </div>
              {planDateFrom && planDateTo && planDateTo < planDateFrom ? (
                <div style={{ marginBottom: 16, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                  {t("dates.invalidRange")}
                </div>
              ) : (
                <div style={{ marginBottom: 16 }} />
              )}

              <div style={{ marginBottom: 14 }}>
                <label style={labelStyle}>{t("food.name")}</label>
                <select
                  value={newFood.personalFoodId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setNewFood({ ...newFood, personalFoodId: id, grams: "", calories: 0 });
                  }}
                  style={inputStyle}
                  disabled={personalFoods.length === 0}
                >
                  <option value="">{personalFoods.length === 0 ? t("food.noneConfigured") : t("food.select")}</option>
                  {personalFoods.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>

                <label style={labelStyle}>{t("food.grams")}</label>
                <input
                  type="number"
                  placeholder={t("food.grams")}
                  value={newFood.grams}
                  onChange={(e) => {
                    const grams = e.target.value;
                    const match = personalFoods.find((f) => f.id === newFood.personalFoodId);
                    const numGrams = Number(grams) || 0;
                    const calories = match && match.calPer100g ? Math.round((match.calPer100g * numGrams) / 100) : 0;
                    setNewFood({ ...newFood, grams, calories });
                  }}
                  style={inputStyle}
                />

                <label style={labelStyle}>{t("food.calories")}</label>
                <input
                  type="number"
                  placeholder={t("food.calories")}
                  value={newFood.calories}
                  readOnly
                  style={{ ...inputStyle, background: PAPER, color: INK_SOFT, cursor: "not-allowed" }}
                />

                <label style={labelStyle}>{t("food.meal")}</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                  {MEALS.map((m) => (
                    <button
                      key={m}
                      onClick={() => setNewFood({ ...newFood, meal: m })}
                      style={{ ...toggleStyle(newFood.meal === m), fontSize: 11, padding: "6px 10px" }}
                    >
                      {mealLabel(m)}
                    </button>
                  ))}
                </div>

                <label style={labelStyle}>{t("food.course")}</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                  {COURSES.map((c) => (
                    <button
                      key={c}
                      onClick={() => setNewFood({ ...newFood, course: c })}
                      style={{ ...toggleStyle(newFood.course === c), fontSize: 11, padding: "6px 10px" }}
                    >
                      {courseLabel(c)}
                    </button>
                  ))}
                </div>

                <button onClick={addFood} style={{ ...secondaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, color: "#FFFFFF" }}>
                  <Plus size={14} strokeWidth={2.5} /> {t("createPlan.addFood")}
                </button>

                {addFoodError && (
                  <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                    {addFoodError}
                  </div>
                )}
              </div>

              <div style={{ maxHeight: 340, overflowY: "auto" }}>
                {foods.length === 0 && <div style={{ fontSize: 12, color: INK_SOFT }}>{t("createPlan.noFoods")}</div>}
                {MEALS.map((mealName) => {
                  const mealFoods = foods.filter((f) => f.meal === mealName);
                  if (mealFoods.length === 0) return null;


                  return (
                    <div key={mealName} style={{ marginBottom: 16 }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "baseline",
                          padding: "4px 8px",
                          background: TEAL_SOFT,
                          borderRadius: 4,
                          marginBottom: 4,
                        }}
                      >
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontSize: 14,
                            fontWeight: 700,
                            color: TEAL,
                            textTransform: "uppercase",
                            letterSpacing: 0.5,
                          }}
                        >
                          {mealLabel(mealName)}
                        </span>
                      </div>
                      {COURSES.map((courseName) => {
                        const courseFoods = mealFoods.filter((f) => (f.course || "Main") === courseName);
                        if (courseFoods.length === 0) return null;

                        return (
                          <div key={courseName} style={{ marginBottom: 8 }}>
                            <div
                              style={{
                                fontFamily: "'Space Grotesk', sans-serif",
                                fontSize: 11,
                                fontWeight: 700,
                                color: GREEN,
                                background: GREEN_SOFT,
                                textTransform: "uppercase",
                                letterSpacing: 0.5,
                                padding: "2px 8px",
                                borderRadius: 4,
                                display: "inline-block",
                              }}
                            >
                              {courseLabel(courseName)}
                            </div>
                            {courseFoods.map((f) => (
                              <div key={f.id} style={foodRowStyle}>
                                <div>
                                  <div dir="auto" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{f.name}</div>
                                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                                    {t("plan.foodRow", { grams: f.grams, calories: f.calories })}
                                  </div>
                                </div>
                                <button onClick={() => removeFood(f.id)} style={iconButtonStyle} aria-label={t("plan.removeFood")}>
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isManagedClient && configTab === "foodListConfig" && (
            <div style={panelStyle}>
              <SectionTitle>{t("configTabs.foodList")}</SectionTitle>
              <div
                style={{
                  fontSize: 12,
                  color: INK_SOFT,
                  lineHeight: 1.5,
                  background: "#EEEEEC",
                  border: `1px solid ${GRID}`,
                  borderRadius: 4,
                  padding: "10px 12px",
                  marginBottom: 14,
                }}
              >
                {t("foodList.help")}
              </div>

              <label style={labelStyle}>{t("food.name")}</label>
              <input
                placeholder={t("food.name")}
                value={newPersonalFood.name}
                onChange={(e) => setNewPersonalFood({ ...newPersonalFood, name: e.target.value })}
                style={inputStyle}
              />
              <label style={labelStyle}>{t("foodList.caloriesOptional")}</label>
              <input
                type="text"
                inputMode="decimal"
                placeholder={t("foodList.caloriesPlaceholder")}
                value={newPersonalFood.calPer100g}
                onChange={(e) => {
                  const raw = e.target.value.replace(/[^0-9.]/g, "");
                  const firstDot = raw.indexOf(".");
                  const sanitized =
                    firstDot === -1 ? raw : raw.slice(0, firstDot + 1) + raw.slice(firstDot + 1).replace(/\./g, "");
                  setNewPersonalFood({ ...newPersonalFood, calPer100g: sanitized });
                }}
                style={inputStyle}
              />
              <button onClick={addPersonalFood} style={{ ...secondaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, color: "#FFFFFF" }}>
                <Plus size={14} strokeWidth={2.5} /> {t("foodList.add")}
              </button>
              {personalFoodError && (
                <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                  {personalFoodError}
                </div>
              )}

              <div style={{ marginTop: 16, maxHeight: 340, overflowY: "auto" }}>
                {personalFoods.length === 0 && <div style={{ fontSize: 12, color: INK_SOFT }}>{t("foodList.empty")}</div>}
                {personalFoods.map((f) => (
                  <div key={f.id} style={foodRowStyle}>
                    <div>
                      <div dir="auto" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{f.name}</div>
                      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                        {f.calPer100g ? t("foodList.perHundred", { value: f.calPer100g }) : t("foodList.noCalories")}
                      </div>
                    </div>
                    <button onClick={() => removePersonalFood(f.id)} style={iconButtonStyle} aria-label={t("plan.removeFood")}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {!isManagedClient && configTab === "notifications" && (
            <div style={panelStyle}>
              <SectionTitle>{t("nav.notifications")}</SectionTitle>
              {notificationsSectionContent}
            </div>
          )}
        </div>
      )}

      {isManagedClient && view === "notifications" && (
        <div style={panelStyle}>
          <SectionTitle>{t("nav.notifications")}</SectionTitle>
          {notificationsSectionContent}
        </div>
      )}

      {view === "account" && accountScreenContent}

      {view === "log" && (
        <>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
          <div style={panelStyle}>
            <SectionTitle>{t("log.addMeal")}</SectionTitle>

            <label style={labelStyle}>{t("common.date")}</label>
            <input
              type="date"
              value={selectedDate}
              min={threeDaysAgoStr()}
              max={todayStr()}
              onChange={(e) => setSelectedDate(e.target.value)}
              style={inputStyle}
            />

            <label style={labelStyle}>{t("log.logUnder")}</label>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
              {MEALS.map((m) => (
                <button
                  key={m}
                  onClick={() => setLogMeal(m)}
                  style={{ ...toggleStyle(logMeal === m), fontSize: 11, padding: "6px 10px" }}
                >
                  {mealLabel(m)}
                </button>
              ))}
            </div>

            <label style={labelStyle}>{t("log.fromList")}</label>
            <select
              value={entryFoodId}
              onChange={(e) => setEntryFoodId(e.target.value)}
              style={inputStyle}
              disabled={uniquePlanFoodNames.length === 0}
            >
              <option value="">{uniquePlanFoodNames.length === 0 ? t("food.noneConfigured") : t("food.select")}</option>
              {uniquePlanFoodNames.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>

            <label style={labelStyle}>{t("log.manualEntry")}</label>
            <input
              placeholder={t("log.itemName")}
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              style={inputStyle}
            />

            <label style={labelStyle}>{t("food.grams")}</label>
            <input type="number" placeholder={t("food.grams")} value={entryGrams} onChange={(e) => setEntryGrams(e.target.value)} style={inputStyle} />

            {customName && !entryFoodId && (
              <>
                <label style={labelStyle}>{t("log.caloriesPer100")}</label>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder={t("log.caloriesPer100")}
                  value={entryCalPer100g}
                  onChange={(e) => setEntryCalPer100g(e.target.value.replace(/[^0-9]/g, ""))}
                  style={inputStyle}
                />
              </>
            )}

            <label style={labelStyle}>{t("log.caloriesForGrams")}</label>
            <input
              type="number"
              value={entryCalories}
              readOnly
              style={{ ...inputStyle, background: PAPER, color: INK_SOFT, cursor: "not-allowed" }}
            />

            <button onClick={addEntry} style={{ ...secondaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, color: "#FFFFFF" }}>
              <Plus size={14} strokeWidth={2.5} /> {t("log.logItem")}
            </button>
            {entryError && (
              <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                {entryError}
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT, marginBottom: 8, textTransform: "uppercase", letterSpacing: 0.5 }}>
                {t("log.myMeals")}
              </div>

              <label style={labelStyle}>{t("log.filterBy")}</label>
              <select
                value={tableFilterType}
                onChange={(e) => {
                  setTableFilterType(e.target.value);
                  setTableFilterDateFrom("");
                  setTableFilterDateTo("");
                  setTableFilterMeal("");
                  setTableFilterFood("");
                  setTablePage(1);
                }}
                style={inputStyle}
              >
                <option value="">{t("log.noFilter")}</option>
                <option value="date">{t("common.date")}</option>
                <option value="meal">{t("food.meal")}</option>
                <option value="food">{t("food.food")}</option>
              </select>

              {tableFilterType === "date" && (
                <>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 6 }}>
                    <div>
                      <label style={labelStyle}>{t("dates.from")}</label>
                      <input
                        type="date"
                        value={tableFilterDateFrom}
                        onChange={(e) => { setTableFilterDateFrom(e.target.value); setTablePage(1); }}
                        style={{ ...inputStyle, marginBottom: 0 }}
                      />
                    </div>
                    <div>
                      <label style={labelStyle}>{t("dates.to")}</label>
                      <input
                        type="date"
                        value={tableFilterDateTo}
                        onChange={(e) => { setTableFilterDateTo(e.target.value); setTablePage(1); }}
                        style={{ ...inputStyle, marginBottom: 0 }}
                      />
                    </div>
                  </div>
                  {tableFilterDateFrom && tableFilterDateTo && tableFilterDateTo < tableFilterDateFrom && (
                    <div style={{ marginBottom: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {t("dates.invalidRange")}
                    </div>
                  )}
                </>
              )}

              {tableFilterType === "meal" && (
                <div style={{ marginBottom: 10 }}>
                  <label style={labelStyle}>{t("food.meal")}</label>
                  <select
                    value={tableFilterMeal}
                    onChange={(e) => { setTableFilterMeal(e.target.value); setTablePage(1); }}
                    style={{ ...inputStyle, marginBottom: 0 }}
                  >
                    <option value="">{t("log.allMeals")}</option>
                    {MEALS.map((m) => (
                      <option key={m} value={m}>{mealLabel(m)}</option>
                    ))}
                  </select>
                </div>
              )}

              {tableFilterType === "food" && (
                <div style={{ marginBottom: 10 }}>
                  <label style={labelStyle}>{t("food.food")}</label>
                  <select
                    value={tableFilterFood}
                    onChange={(e) => { setTableFilterFood(e.target.value); setTablePage(1); }}
                    style={{ ...inputStyle, marginBottom: 0 }}
                  >
                    <option value="">{t("log.allFoods")}</option>
                    {uniqueFoodNames.map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </div>
              )}

              {tableFilterType && (
                <button
                  onClick={() => {
                    setTableFilterType("");
                    setTableFilterDateFrom("");
                    setTableFilterDateTo("");
                    setTableFilterMeal("");
                    setTableFilterFood("");
                    setTablePage(1);
                  }}
                  style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px", marginBottom: 10 }}
                >
                  {t("log.clearFilter")}
                </button>
              )}

              {filteredMealEntries.length === 0 && <div style={{ fontSize: 12, color: INK_SOFT }}>{t("log.noMatch")}</div>}
              {filteredMealEntries.length > 0 && (
                <>
                  <div style={{ border: `1px solid ${GRID}`, borderRadius: 4 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: TEAL_SOFT }}>
                          <th style={thStyle}>{t("common.date")}</th>
                          <th style={thStyle}>{t("food.meal")}</th>
                          <th style={thStyle}>{t("food.food")}</th>
                          <th style={thStyle}>{t("log.gramsHeader")}</th>
                          <th style={thStyle}>{t("log.caloriesHeader")}</th>
                          <th style={thStyle}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {pagedMealEntries.map((e) => (
                          <tr key={e.id} style={{ borderTop: `1px solid ${GRID}` }}>
                            <td style={tdStyle}>{e.date}</td>
                            <td style={tdStyle}>{e.meal ? mealLabel(e.meal) : "—"}</td>
                            <td style={{ ...tdStyle, fontFamily: "'Space Grotesk', sans-serif", fontWeight: 600 }}><bdi>{e.name}</bdi></td>
                            <td style={tdStyle}>{e.grams || 0}</td>
                            <td style={tdStyle}>{e.calories}</td>
                            <td style={{ ...tdStyle, textAlign: "end" }}>
                              <button onClick={() => removeEntryOn(e.date, e.id)} style={iconButtonStyle} aria-label={t("log.removeEntry")}>
                                <Trash2 size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
                    <button
                      onClick={() => setTablePage((p) => Math.max(1, p - 1))}
                      disabled={clampedTablePage <= 1}
                      style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px", opacity: clampedTablePage <= 1 ? 0.5 : 1, cursor: clampedTablePage <= 1 ? "not-allowed" : "pointer" }}
                    >
                      {t("pagination.previous")}
                    </button>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                      {t("pagination.pageOf", { page: clampedTablePage, total: totalTablePages })}
                    </span>
                    <button
                      onClick={() => setTablePage((p) => Math.min(totalTablePages, p + 1))}
                      disabled={clampedTablePage >= totalTablePages}
                      style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px", opacity: clampedTablePage >= totalTablePages ? 0.5 : 1, cursor: clampedTablePage >= totalTablePages ? "not-allowed" : "pointer" }}
                    >
                      {t("pagination.next")}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <div style={panelStyle}>
            <SectionTitle>{t("log.todayVsPlan")}</SectionTitle>
            <MetricRow label={t("food.calories")} actual={dayTotals.calories} target={effectivePlan.calories} unit={` ${t("units.kcal")}`} />
            <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 12, lineHeight: 1.5 }}>
              {t("log.legend", { percent: TOLERANCE * 100 })}
            </div>
          </div>
        </div>

        <div style={{ ...panelStyle, marginTop: 20 }}>
          <SectionTitle>{t("log.planComparison")}</SectionTitle>

          {ownPlanStatus !== "active" ? (
            <div style={{ fontSize: 12, color: INK_SOFT }}>{t("myPlan.noActivePlan")}</div>
          ) : (
          <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <button
              onClick={goToPrevComparisonDay}
              disabled={!planDateFrom || comparisonDayIndex <= 1}
              style={{
                ...secondaryButtonStyle,
                fontSize: 11,
                padding: "5px 10px",
                opacity: !planDateFrom || comparisonDayIndex <= 1 ? 0.5 : 1,
                cursor: !planDateFrom || comparisonDayIndex <= 1 ? "not-allowed" : "pointer",
              }}
            >
              {t("pagination.previous")}
            </button>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                {t("log.dayOf", { day: comparisonDayIndex, total: planTotalDays })}
              </div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 700 }}>
                {comparisonDate}
              </div>
            </div>
            <button
              onClick={goToNextComparisonDay}
              disabled={!planDateTo || comparisonDayIndex >= planTotalDays}
              style={{
                ...secondaryButtonStyle,
                fontSize: 11,
                padding: "5px 10px",
                opacity: !planDateTo || comparisonDayIndex >= planTotalDays ? 0.5 : 1,
                cursor: !planDateTo || comparisonDayIndex >= planTotalDays ? "not-allowed" : "pointer",
              }}
            >
              {t("pagination.next")}
            </button>
          </div>

          {actualEntriesForDay.length === 0 ? (
            <div style={{ fontSize: 12, color: INK_SOFT }}>{t("log.nothingLogged")}</div>
          ) : (
            <>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "16px 18px",
                  background: STATUS_META[dailyStatus].soft,
                  borderRadius: 6,
                  marginBottom: 20,
                }}
              >
                <div>
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: STATUS_META[dailyStatus].color, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 4 }}>
                    {t("log.dailyTotal")}
                  </div>
                  <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700 }}>
                    {dailyActualTotal}
                    <span style={{ fontSize: 15, fontWeight: 600, color: INK_SOFT }}> / {t("units.kcalValue", { value: effectivePlan.calories })}</span>
                  </div>
                </div>
                <StatusBadge status={dailyStatus} />
              </div>

              {mealComparisons.map(({ mealName, loggedFoodRows, mealActualTotal, mealConfiguredTotal }) => {
                return (
                  <div key={mealName} style={{ marginBottom: 18 }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "baseline",
                        padding: "4px 8px",
                        background: TEAL_SOFT,
                        borderRadius: 4,
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontSize: 14,
                          fontWeight: 700,
                          color: TEAL,
                          textTransform: "uppercase",
                          letterSpacing: 0.5,
                        }}
                      >
                        {mealLabel(mealName)}
                      </span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: TEAL }}>
                        {t("log.ofTarget", { actual: mealActualTotal, target: mealConfiguredTotal })}
                      </span>
                    </div>

                    {loggedFoodRows.map((row) => {
                      const foodStatus = statusFor(row.actualCalories, row.configuredCalories);

                      return (
                        <div key={row.name} style={foodRowStyle}>
                          <div>
                            <div dir="auto" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{row.name}</div>
                            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                              {row.matched
                                ? t("log.matchedRow", {
                                    actualGrams: row.actualGrams,
                                    configuredGrams: row.configuredGrams,
                                    actualCalories: row.actualCalories,
                                    configuredCalories: row.configuredCalories,
                                  })
                                : t("log.unmatchedRow", { grams: row.actualGrams, calories: row.actualCalories })}
                            </div>
                          </div>
                          {row.matched ? (
                            <StatusBadge status={foodStatus} />
                          ) : (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                padding: "3px 8px",
                                borderRadius: 4,
                                background: "#EEEEEC",
                                color: INK_SOFT,
                                fontFamily: "'IBM Plex Mono', monospace",
                                fontSize: 10.5,
                                fontWeight: 600,
                                textTransform: "uppercase",
                                letterSpacing: 0.4,
                              }}
                            >
                              {t("log.notTracked")}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}
          </>
          )}
        </div>
        </>
      )}

      {view === "history" && (
        <div style={panelStyle}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, fontWeight: 700, marginBottom: 4 }}>
            {t("history.title")}
          </div>

          {planExpired ? (
            <div style={{ fontSize: 12, color: INK_SOFT, marginTop: 10 }}>{t("myPlan.noActivePlan")}</div>
          ) : (
            <>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT, marginBottom: 20 }}>
                {t("history.dashedLine", { calories: effectivePlan.calories })}
              </div>

              <div dir="ltr" style={{ overflowX: "auto" }}>
                <div style={{ minWidth: historyDayDates.length * (HISTORY_COL_WIDTH + HISTORY_COL_GAP), paddingTop: 20 }}>
                  <div style={{ position: "relative", height: HISTORY_CHART_HEIGHT }}>
                    <div
                      style={{
                        position: "absolute",
                        left: 0,
                        right: 0,
                        top: `${100 - (effectivePlan.calories / historyMaxScale) * 100}%`,
                        borderTop: `2px dashed ${INK_SOFT}`,
                      }}
                    />
                    <span
                      style={{
                        position: "absolute",
                        top: `${100 - (effectivePlan.calories / historyMaxScale) * 100}%`,
                        left: 0,
                        transform: "translateY(-100%)",
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: 10,
                        color: INK_SOFT,
                        background: PANEL,
                        padding: "0 4px 2px 0",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {t("units.kcalValue", { value: effectivePlan.calories })}
                    </span>
                    <div style={{ display: "flex", alignItems: "flex-end", height: "100%", gap: HISTORY_COL_GAP }}>
                      {historyDayData.map((d) => {
                        const status = statusFor(d.actualTotal, effectivePlan.calories);
                        const barPct = d.hasEntries ? Math.max((d.actualTotal / historyMaxScale) * 100, 2) : 0;

                        return (
                          <div
                            key={d.date}
                            style={{
                              width: HISTORY_COL_WIDTH,
                              flexShrink: 0,
                              height: "100%",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "flex-end",
                              alignItems: "center",
                            }}
                          >
                            {d.hasEntries && (
                              <div
                                title={t("history.barTitle", { date: d.date, calories: d.actualTotal })}
                                style={{
                                  width: "70%",
                                  height: `${barPct}%`,
                                  background: STATUS_META[status].color,
                                  borderRadius: "3px 3px 0 0",
                                }}
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: HISTORY_COL_GAP, marginTop: 6 }}>
                    {historyDayData.map((d) => (
                      <div
                        key={d.date}
                        style={{
                          width: HISTORY_COL_WIDTH,
                          flexShrink: 0,
                          textAlign: "center",
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontSize: 9.5,
                          color: INK_SOFT,
                        }}
                      >
                        {shortDayLabel(d.date)}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: 16, margin: "18px 0 22px" }}>
                {["green", "red", "yellow"].map((s) => (
                  <div key={s} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <span style={{ width: 10, height: 10, borderRadius: 2, background: STATUS_META[s].color, display: "inline-block" }} />
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT }}>{STATUS_META[s].label}</span>
                  </div>
                ))}
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 14, borderTop: `2px dashed ${INK_SOFT}`, display: "inline-block" }} />
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT }}>{t("history.target")}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, border: `1px dashed ${GRID}`, display: "inline-block" }} />
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10.5, color: INK_SOFT }}>{t("history.notLogged")}</span>
                </div>
              </div>

              {historyDayData.map((d) => {
                const status = statusFor(d.actualTotal, effectivePlan.calories);

                return (
                  <div
                    key={d.date}
                    style={{ ...foodRowStyle, cursor: "pointer" }}
                    onClick={() => {
                      setComparisonDate(d.date);
                      setView("log");
                    }}
                  >
                    <div>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{d.date}</div>
                      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                        {t("log.ofTarget", { actual: d.actualTotal, target: effectivePlan.calories })}
                      </div>
                    </div>
                    {d.hasEntries ? (
                      <StatusBadge status={status} />
                    ) : (
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          padding: "3px 8px",
                          borderRadius: 4,
                          background: "#EEEEEC",
                          color: INK_SOFT,
                          fontFamily: "'IBM Plex Mono', monospace",
                          fontSize: 10.5,
                          fontWeight: 600,
                          textTransform: "uppercase",
                          letterSpacing: 0.4,
                        }}
                      >
                        {t("history.notLogged")}
                      </span>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {view === "chat" && (
        <div style={panelStyle}>
          <SectionTitle>{t("nav.chat")}</SectionTitle>
          {myCoachLoading ? (
            <div style={{ fontSize: 12, color: INK_SOFT }}>{t("common.loading")}</div>
          ) : !myCoachId ? (
            <div style={{ fontSize: 12.5, color: INK_SOFT }}>{t("chat.noCoach")}</div>
          ) : (
            <ChatThread
              messages={chatMessages}
              loading={chatLoading}
              error={chatError}
              currentUserId={session && session.user.id}
              headerLabel={myCoachName || t("chat.yourCoach")}
              input={chatInput}
              onInputChange={setChatInput}
              onSend={() => sendChatMessage(myCoachId)}
              sending={chatSending}
              sendError={chatSendError}
            />
          )}
        </div>
      )}
      </>
      )}

      {roleId === 2 && (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          <SidebarNav
            items={[
              { id: "home", label: t("nav.home"), icon: Home },
              { id: "clients", label: t("nav.clients"), icon: Users },
              { id: "plans", label: t("nav.plans"), icon: ClipboardList },
              { id: "administration", label: t("nav.administration"), icon: Settings },
              { id: "chat", label: t("nav.chat"), icon: MessageSquare, badge: chatUnreadTotal },
              { id: "notifications", label: t("nav.notifications"), icon: Bell },
              { id: "notes", label: t("nav.notes"), icon: StickyNote },
              { id: "account", label: t("nav.account"), icon: User },
            ]}
            view={view}
            onSelect={setView}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            {view === "home" && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                  <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 20, fontWeight: 700, margin: 0 }}>
                    Home
                  </h2>
                  <button
                    onClick={() => setView("notifications")}
                    aria-label="Notifications"
                    style={{ ...iconButtonStyle, border: `1px solid ${GRID}`, borderRadius: 4, background: PANEL, padding: 8 }}
                  >
                    <Bell size={16} />
                  </button>
                </div>

                <div style={panelStyle}>
                  <SectionTitle>Your clients</SectionTitle>

                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 36, fontWeight: 600, color: INK, marginBottom: 12 }}>
                    {totalClientsCount}
                  </div>

                  <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: GREEN_SOFT,
                        color: GREEN,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {activeClientsCount} Active
                    </span>
                    <span
                      style={{
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: AMBER_SOFT,
                        color: AMBER,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      {invitedClientsCount} Invited
                    </span>
                    {inactiveClientsCount > 0 && (
                      <span
                        style={{
                          padding: "4px 10px",
                          borderRadius: 999,
                          background: GRID,
                          color: INK_SOFT,
                          fontFamily: "'Space Grotesk', sans-serif",
                          fontSize: 12,
                          fontWeight: 700,
                        }}
                      >
                        {inactiveClientsCount} Inactive
                      </span>
                    )}
                  </div>

                  <button
                    onClick={() => setView("clients")}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: TEAL,
                      fontFamily: "'Space Grotesk', sans-serif",
                      fontSize: 13,
                      fontWeight: 600,
                      cursor: "pointer",
                      padding: 0,
                    }}
                  >
                    View all clients →
                  </button>
                </div>

                <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
                  <button onClick={() => setView("clients")} style={primaryButtonStyle}>
                    + Add a client
                  </button>
                  <button onClick={() => setView("plans")} style={secondaryButtonStyle}>
                    Manage plans
                  </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginTop: 20 }}>
                  <HomeCard title="⚠ Needs attention" accent={homeAttention.data && homeAttention.data.total > 0 ? RED : GREEN} state={homeAttention}>
                    {(data) =>
                      data.flagged.length === 0 ? (
                        <HomeEmptyState>All clients on track</HomeEmptyState>
                      ) : (
                        <>
                          {data.flagged.map((f) => (
                            <HomeRow key={f.id}>
                              <ClientAvatar name={f.name} url={f.avatarUrl} />
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={homeRowNameStyle}>{f.name}</div>
                                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: f.kind === "inactive" ? AMBER : RED }}>
                                  {f.reason}
                                </div>
                              </div>
                              <button onClick={() => openClientDetailFromHome(f.id)} style={linkButtonStyle}>
                                View
                              </button>
                            </HomeRow>
                          ))}
                          {data.total > data.flagged.length && (
                            <button
                              onClick={() => openClientsFiltered("clients needing attention", data.allIds)}
                              style={{ ...linkButtonStyle, marginTop: 10 }}
                            >
                              +{data.total - data.flagged.length} more →
                            </button>
                          )}
                        </>
                      )
                    }
                  </HomeCard>

                  <HomeCard title="Pending setup" accent={AMBER} state={homePending}>
                    {(data) =>
                      data.noPlan.length === 0 && data.requestsCount === 0 ? (
                        <HomeEmptyState>Nothing pending</HomeEmptyState>
                      ) : (
                        <>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                            <span style={homeCountStyle}>{data.noPlan.length}</span>
                            <span style={homeCountLabelStyle}>{data.noPlan.length === 1 ? "client without an active plan" : "clients without an active plan"}</span>
                          </div>
                          {data.noPlan.map((c) => (
                            <HomeRow key={c.id}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={homeRowNameStyle}>{c.name}</div>
                                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                                  {c.planStatus === "draft" ? "Draft not sent" : "No plan yet"}
                                </div>
                              </div>
                              <button onClick={() => openPlanBuilderFromHome(c.id)} style={linkButtonStyle}>
                                Build plan
                              </button>
                            </HomeRow>
                          ))}

                          <button
                            onClick={openFoodRequests}
                            style={{
                              display: "flex",
                              alignItems: "baseline",
                              gap: 8,
                              width: "100%",
                              marginTop: 14,
                              paddingTop: 12,
                              border: "none",
                              borderTop: `1px solid ${GRID}`,
                              background: "transparent",
                              cursor: "pointer",
                              textAlign: "start",
                            }}
                          >
                            <span style={homeCountStyle}>{data.requestsCount}</span>
                            <span style={homeCountLabelStyle}>{data.requestsCount === 1 ? "pending food request" : "pending food requests"}</span>
                            <span style={{ ...linkButtonStyle, marginInlineStart: "auto" }}>Review →</span>
                          </button>
                        </>
                      )
                    }
                  </HomeCard>

                  <HomeCard title="💬 Unread messages" accent={TEAL} state={homeUnread}>
                    {(data) =>
                      data.total === 0 ? (
                        <HomeEmptyState>No unread messages</HomeEmptyState>
                      ) : (
                        <>
                          <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 6 }}>
                            <span style={homeCountStyle}>{data.total}</span>
                            <span style={homeCountLabelStyle}>unread</span>
                          </div>
                          {data.byClient.map((c) => (
                            <HomeRow key={c.id}>
                              <div style={{ flex: 1, minWidth: 0, ...homeRowNameStyle }}>{c.name}</div>
                              <UnreadBadge count={c.count} />
                              <button onClick={() => openChatWithClient(c.id)} style={{ ...linkButtonStyle, marginInlineStart: 10 }}>
                                Open chat
                              </button>
                            </HomeRow>
                          ))}
                        </>
                      )
                    }
                  </HomeCard>

                  <HomeCard title="Recent activity" accent={GREEN} state={homeActivity}>
                    {(items) =>
                      items.length === 0 ? (
                        <HomeEmptyState>No recent activity</HomeEmptyState>
                      ) : (
                        items.map((item) => {
                          const ItemIcon = item.kind === "setup" ? Check : item.kind === "request" ? Plus : MessageSquare;
                          const onOpen =
                            item.kind === "setup"
                              ? () => openClientDetailFromHome(item.clientId)
                              : item.kind === "request"
                              ? openFoodRequests
                              : () => openChatWithClient(item.clientId);
                          return (
                            <button
                              key={item.key}
                              onClick={onOpen}
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 10,
                                width: "100%",
                                padding: "8px 0",
                                border: "none",
                                borderTop: `1px solid ${GRID}`,
                                background: "transparent",
                                cursor: "pointer",
                                textAlign: "start",
                                color: INK,
                              }}
                            >
                              <ItemIcon size={14} color={TEAL} style={{ flexShrink: 0 }} />
                              <span style={{ flex: 1, minWidth: 0, fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {item.text}
                              </span>
                              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT, flexShrink: 0 }}>
                                {formatRelativeTime(item.at)}
                              </span>
                            </button>
                          );
                        })
                      )
                    }
                  </HomeCard>

                  {renderRemindersCard()}
                </div>
              </div>
            )}

            {view === "notes" && renderNotesScreen()}

            {view === "clients" && (
              <div>
                {createdClientCredentials && (
                  <CreatedCredentialsModal
                    roleLabel="Client"
                    credentials={createdClientCredentials}
                    onDone={() => setCreatedClientCredentials(null)}
                  />
                )}

                {addClientMessage && (
                  <div
                    style={{
                      marginBottom: 16,
                      padding: "10px 12px",
                      borderRadius: 4,
                      fontSize: 12.5,
                      background: addClientMessage.type === "success" ? GREEN_SOFT : RED_SOFT,
                      color: addClientMessage.type === "success" ? GREEN : RED,
                    }}
                  >
                    {addClientMessage.text}
                  </div>
                )}

                {clientsView === "grid" ? (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <SectionTitle>Clients</SectionTitle>
                      {clients.length > 0 && (
                        <button onClick={startAddClient} style={primaryButtonStyle}>
                          + Add client
                        </button>
                      )}
                    </div>

                    {clientsLoading ? (
                      <div style={{ fontSize: 12, color: INK_SOFT }}>Loading clients…</div>
                    ) : clientsError ? (
                      <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                        {clientsError}
                      </div>
                    ) : clients.length === 0 ? (
                      <div style={{ ...panelStyle, textAlign: "center" }}>
                        <div style={{ fontSize: 13, color: INK_SOFT, marginBottom: 16 }}>
                          There are no clients added yet
                        </div>
                        <button onClick={startAddClient} style={primaryButtonStyle}>
                          + Add client
                        </button>
                      </div>
                    ) : (
                      <>
                        {clientsIdFilter && (
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: 10,
                              padding: "8px 12px",
                              borderRadius: 4,
                              background: AMBER_SOFT,
                              color: AMBER,
                              fontFamily: "'Space Grotesk', sans-serif",
                              fontSize: 12.5,
                              fontWeight: 600,
                            }}
                          >
                            <span>
                              Showing {gridClients.length} {clientsIdFilter.label}
                            </span>
                            <button onClick={() => setClientsIdFilter(null)} style={{ ...linkButtonStyle, color: AMBER }}>
                              Show all clients
                            </button>
                          </div>
                        )}
                        <div style={{ ...panelStyle, padding: 0, overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                              <tr>
                                <th style={thStyle}>Client name</th>
                                <th style={thStyle}>Plan duration</th>
                                <th style={thStyle}>Status</th>
                                <th style={thStyle}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {pagedClients.map((c) => (
                                <tr key={c.id} style={{ borderTop: `1px solid ${GRID}` }}>
                                  <td style={tdStyle}>{c.name}</td>
                                  <td style={tdStyle}>{planDurationLabel(c.dateFrom, c.dateTo)}</td>
                                  <td style={tdStyle}>
                                    <CoachStatusBadge status={c.status} />
                                  </td>
                                  <td style={tdStyle}>
                                    <button
                                      onClick={() => {
                                        setSelectedClientId(c.id);
                                        setView("client-detail");
                                      }}
                                      style={secondaryButtonStyle}
                                    >
                                      View details
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <Pagination page={clampedClientsPage} totalPages={totalClientsPages} onPageChange={setClientsPage} />
                      </>
                    )}
                  </div>
                ) : (
                  <div style={panelStyle}>
                    <SectionTitle>{editingClientId ? "Edit client" : "Add a client"}</SectionTitle>

                    <label style={labelStyle}>Client name</label>
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      value={addClientName}
                      onChange={(e) => setAddClientName(e.target.value)}
                      style={inputStyle}
                      disabled={addClientBusy}
                    />

                    <label style={labelStyle}>Email</label>
                    <input
                      type="email"
                      placeholder="client@example.com"
                      value={addClientEmail}
                      onChange={(e) => setAddClientEmail(e.target.value)}
                      style={inputStyle}
                      disabled={addClientBusy}
                    />

                    <label style={labelStyle}>Plan type (optional)</label>
                    <select
                      value={addClientPlanTypeId}
                      onChange={(e) => setAddClientPlanTypeId(e.target.value)}
                      style={inputStyle}
                      disabled={addClientBusy}
                    >
                      <option value="">No plan type</option>
                      {planTypes.map((pt) => (
                        <option key={pt.id} value={pt.id}>
                          {pt.name}
                        </option>
                      ))}
                    </select>

                    <label style={labelStyle}>Phone number (optional)</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={addClientPhoneCountryCode}
                        onChange={(e) => setAddClientPhoneCountryCode(e.target.value)}
                        style={{ ...inputStyle, flex: "0 0 auto", width: 200 }}
                        disabled={addClientBusy}
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option key={c.label} value={c.code}>
                            {c.label} ({c.code})
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        placeholder="1012345678"
                        value={addClientPhoneNumber}
                        onChange={(e) => setAddClientPhoneNumber(e.target.value.replace(/\D/g, ""))}
                        style={{ ...inputStyle, flex: 1 }}
                        disabled={addClientBusy}
                      />
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        onClick={editingClientId ? submitEditClient : submitAddClient}
                        style={primaryButtonStyle}
                        disabled={addClientBusy}
                      >
                        {addClientBusy ? "Saving…" : "Save"}
                      </button>
                      <button
                        onClick={() => {
                          setAddClientMessage(null);
                          if (editingClientId) {
                            setEditingClientId(null);
                            setView("client-detail");
                          } else {
                            setClientsView("grid");
                          }
                        }}
                        style={secondaryButtonStyle}
                        disabled={addClientBusy}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {view === "plans" && (
              <div style={{ display: "grid", gap: 20 }}>
                {plansView === "list" ? (
                  <div style={panelStyle}>
                    <SectionTitle>Clients</SectionTitle>

                    {clientsLoading ? (
                      <div style={{ fontSize: 12, color: INK_SOFT }}>Loading clients…</div>
                    ) : clientsError ? (
                      <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                        {clientsError}
                      </div>
                    ) : activePlanClients.length === 0 ? (
                      <div style={{ fontSize: 12, color: INK_SOFT }}>You don't have any active clients yet.</div>
                    ) : (
                      <div style={{ padding: 0, overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse" }}>
                          <thead>
                            <tr>
                              <th style={thStyle}>Client name</th>
                              <th style={thStyle}>Plan status</th>
                              <th style={thStyle}></th>
                            </tr>
                          </thead>
                          <tbody>
                            {activePlanClients.map((c) => {
                              const mealsConfigured = clientPlanSummaries[c.id] || 0;
                              const hasPlan = mealsConfigured > 0;
                              return (
                                <tr
                                  key={c.id}
                                  style={{
                                    borderTop: `1px solid ${GRID}`,
                                    cursor: clientPlanSummariesLoading ? "default" : "pointer",
                                    opacity: clientPlanSummariesLoading ? 0.6 : 1,
                                  }}
                                  onClick={() => !clientPlanSummariesLoading && openClientPlanDetails(c.id)}
                                >
                                  <td style={tdStyle}>{c.name}</td>
                                  <td style={tdStyle}>
                                    <PlanStatusBadge status={hasPlan ? clientPlanStatuses[c.id] : "no_plan"} />
                                  </td>
                                  <td style={tdStyle}>
                                    {hasPlan ? (
                                      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                      {clientPlanStatuses[c.id] === "draft" && (
                                        <button
                                          onClick={(e) => { e.stopPropagation(); sendClientPlanFromList(c.id); }}
                                          style={{ ...secondaryButtonStyle, width: "auto", background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" }}
                                          disabled={clientPlanSummariesLoading || planListSendingClientId === c.id}
                                        >
                                          {planListSendingClientId === c.id ? "Sending…" : "Send"}
                                        </button>
                                      )}
                                      <button
                                        onClick={(e) => { e.stopPropagation(); openClientPlanDetails(c.id); }}
                                        style={secondaryButtonStyle}
                                        disabled={clientPlanSummariesLoading}
                                      >
                                        View details
                                      </button>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); editClientPlan(c.id); }}
                                        style={{ ...secondaryButtonStyle, background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" }}
                                        disabled={clientPlanSummariesLoading}
                                      >
                                        Create plan
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                        {clientPlanSummariesLoading && (
                          <div style={{ fontSize: 12, color: INK_SOFT, padding: "8px 10px" }}>Loading plan status…</div>
                        )}
                        {planListSendError && (
                          <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                            {planListSendError}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : plansView === "builder" ? (
                  <div style={panelStyle}>
                    <button
                      onClick={backToClientsList}
                      style={{ ...secondaryButtonStyle, width: "auto", marginBottom: 14 }}
                    >
                      ← Back to clients
                    </button>

                    <SectionTitle>
                      {(clients.find((c) => c.id === planBuilderClientId) || {}).name || "Client"}'s plan
                    </SectionTitle>

                    {clientPlanLoading ? (
                      <div style={{ fontSize: 12, color: INK_SOFT }}>Loading plan…</div>
                    ) : clientPlanError ? (
                      <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                        {clientPlanError}
                      </div>
                    ) : (
                      <>
                        <label style={labelStyle}>Plan name</label>
                        <input
                          type="text"
                          placeholder="e.g. Cutting phase — September"
                          value={clientPlanName}
                          onChange={(e) => setClientPlanName(e.target.value)}
                          style={{ ...inputStyle, width: "50%" }}
                        />

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 6 }}>
                          <div>
                            <label style={labelStyle}>Date from</label>
                            <input
                              type="date"
                              value={clientPlanDateFrom}
                              onChange={(e) => setClientPlanDateFrom(e.target.value)}
                              style={{ ...inputStyle, marginBottom: 0 }}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Date to</label>
                            <input
                              type="date"
                              value={clientPlanDateTo}
                              onChange={(e) => setClientPlanDateTo(e.target.value)}
                              style={{ ...inputStyle, marginBottom: 0 }}
                            />
                          </div>
                        </div>
                        {clientPlanDateFrom && clientPlanDateTo && clientPlanDateTo < clientPlanDateFrom ? (
                          <div style={{ marginBottom: 16, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                            "Date to" can't be earlier than "Date from". Please enter a valid date range.
                          </div>
                        ) : (
                          <div style={{ marginBottom: 16 }} />
                        )}

                        <div style={{ marginBottom: 6 }}>
                          <label style={labelStyle}>Target calories</label>
                          {clientPlanSuggestedCalories !== null && (
                            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginTop: -8, marginBottom: 8 }}>
                              Suggested: {clientPlanSuggestedCalories.toLocaleString()} kcal (based on the client's profile)
                            </div>
                          )}
                          <input
                            type="number"
                            placeholder="e.g. 2200"
                            value={clientPlanTargetCalories}
                            onChange={(e) => setClientPlanTargetCalories(e.target.value)}
                            style={{ ...inputStyle, width: "50%" }}
                          />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 16 }}>
                          <div>
                            <label style={labelStyle}>Protein (g)</label>
                            <input
                              type="number"
                              placeholder="e.g. 150"
                              value={clientPlanTargetProtein}
                              onChange={(e) => setClientPlanTargetProtein(e.target.value)}
                              style={{ ...inputStyle, marginBottom: 0 }}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Carbs (g)</label>
                            <input
                              type="number"
                              placeholder="e.g. 200"
                              value={clientPlanTargetCarb}
                              onChange={(e) => setClientPlanTargetCarb(e.target.value)}
                              style={{ ...inputStyle, marginBottom: 0 }}
                            />
                          </div>
                          <div>
                            <label style={labelStyle}>Fat (g)</label>
                            <input
                              type="number"
                              placeholder="e.g. 70"
                              value={clientPlanTargetFat}
                              onChange={(e) => setClientPlanTargetFat(e.target.value)}
                              style={{ ...inputStyle, marginBottom: 0 }}
                            />
                          </div>
                        </div>

                        <DailyTargetCard
                          calories={clientPlanTargetCalories}
                          protein={clientPlanTargetProtein}
                          carbs={clientPlanTargetCarb}
                          fat={clientPlanTargetFat}
                          style={{ marginBottom: 18 }}
                        />

                        <div style={{ marginBottom: 14 }}>
                          <label style={labelStyle}>Food name</label>
                          <select
                            value={newClientPlanFood.foodKey}
                            onChange={(e) => {
                              const key = e.target.value;
                              setNewClientPlanFood({ ...newClientPlanFood, foodKey: key, grams: "", calories: 0 });
                            }}
                            style={inputStyle}
                            disabled={personalFoods.length === 0}
                          >
                            <option value="">{personalFoods.length === 0 ? "No foods available yet" : "Select a food…"}</option>
                            {personalFoods.map((f) => (
                              <option key={f.id} value={f.id}>
                                {f.name}
                              </option>
                            ))}
                          </select>

                          <label style={labelStyle}>Grams</label>
                          <input
                            type="number"
                            placeholder="Grams"
                            value={newClientPlanFood.grams}
                            onChange={(e) => {
                              const grams = e.target.value;
                              const match = personalFoods.find((f) => f.id === newClientPlanFood.foodKey);
                              const numGrams = Number(grams) || 0;
                              const calories = match && match.calPer100g ? Math.round((match.calPer100g * numGrams) / 100) : 0;
                              setNewClientPlanFood({ ...newClientPlanFood, grams, calories });
                            }}
                            style={inputStyle}
                          />

                          <label style={labelStyle}>Calories</label>
                          <input
                            type="number"
                            placeholder="Calories"
                            value={newClientPlanFood.calories}
                            readOnly
                            style={{ ...inputStyle, background: PAPER, color: INK_SOFT, cursor: "not-allowed" }}
                          />

                          <label style={labelStyle}>Meal</label>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                            {MEALS.map((m) => (
                              <button
                                key={m}
                                onClick={() => setNewClientPlanFood({ ...newClientPlanFood, meal: m })}
                                style={{ ...toggleStyle(newClientPlanFood.meal === m), fontSize: 11, padding: "6px 10px" }}
                              >
                                {m}
                              </button>
                            ))}
                          </div>

                          <label style={labelStyle}>Course</label>
                          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
                            {COURSES.map((c) => (
                              <button
                                key={c}
                                onClick={() => setNewClientPlanFood({ ...newClientPlanFood, course: c })}
                                style={{ ...toggleStyle(newClientPlanFood.course === c), fontSize: 11, padding: "6px 10px" }}
                              >
                                {c}
                              </button>
                            ))}
                          </div>

                          <button
                            onClick={addClientPlanFood}
                            style={{ ...secondaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, color: "#FFFFFF" }}
                          >
                            <Plus size={14} strokeWidth={2.5} /> Add food
                          </button>

                          {clientPlanAddError && (
                            <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                              {clientPlanAddError}
                            </div>
                          )}
                        </div>

                        <div style={{ maxHeight: 480, overflowY: "auto" }}>
                          {clientPlanFoods.length === 0 && <div style={{ fontSize: 12, color: INK_SOFT }}>No foods added to this plan yet.</div>}
                          <MealPlanCards foods={clientPlanFoods} onRemoveFood={removeClientPlanFood} />
                        </div>

                        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginTop: 18, paddingTop: 14, borderTop: `1px solid ${GRID}` }}>
                          <button
                            onClick={saveClientPlan}
                            style={planActionButtonStyle(primaryButtonStyle, clientPlanMissing.length > 0)}
                            disabled={
                              clientPlanSaveBusy ||
                              clientPlanMissing.length > 0 ||
                              (clientPlanDateFrom && clientPlanDateTo && clientPlanDateTo < clientPlanDateFrom)
                            }
                          >
                            {clientPlanSaveBusy ? "Saving…" : "Save"}
                          </button>
                          <button
                            onClick={sendClientPlan}
                            style={{ ...secondaryButtonStyle, width: "auto", background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" }}
                            disabled={!clientPlanHasDraft || clientPlanSendBusy}
                          >
                            {clientPlanSendBusy ? "Sending…" : "Send"}
                          </button>
                          {clientPlanHasDraft && (
                            <button
                              onClick={discardClientPlanDraft}
                              style={{ ...secondaryButtonStyle, width: "auto", border: `1px solid ${RED}`, color: RED }}
                              disabled={clientPlanDiscardBusy}
                            >
                              {clientPlanDiscardBusy ? "Discarding…" : "Discard draft"}
                            </button>
                          )}
                          <PlanStatusBadge status={clientPlanStatus} />
                        </div>

                        {clientPlanMissing.length > 0 && (
                          <div style={{ marginTop: 10, fontSize: 12, color: INK_SOFT }}>
                            To save, add: {clientPlanMissing.join(", ")}.
                          </div>
                        )}

                        {clientPlanSaveError && (
                          <div style={{ marginTop: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                            {clientPlanSaveError}
                          </div>
                        )}
                        {clientPlanSendError && (
                          <div style={{ marginTop: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                            {clientPlanSendError}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : plansView === "details" ? (
                  <div style={panelStyle}>
                    <button
                      onClick={backToClientsList}
                      style={{ ...secondaryButtonStyle, width: "auto", marginBottom: 14 }}
                    >
                      ← Back to clients
                    </button>

                    <SectionTitle>
                      {(clients.find((c) => c.id === planDetailsClientId) || {}).name || "Client"}'s plan
                    </SectionTitle>

                    {planDetailsLoading ? (
                      <div style={{ fontSize: 12, color: INK_SOFT }}>Loading plan…</div>
                    ) : planDetailsError ? (
                      <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                        {planDetailsError}
                      </div>
                    ) : (
                      <>
                        <div style={{ marginBottom: 16 }}>
                          <PlanStatusBadge status={planDetailsHasDraft ? "draft" : planDetailsStatus} />
                        </div>

                        {planDetailsHasDraft && (
                          <div style={{ marginBottom: 16, padding: "10px 12px", background: TEAL_SOFT, borderRadius: 4, fontSize: 12, color: INK }}>
                            {planDetailsStatus === "active" || planDetailsStatus === "inactive"
                              ? `Showing unsent changes. The client still sees the last sent version${planDetailsStatus === "inactive" ? " (currently deactivated)" : ""} until you send.`
                              : "This plan hasn't been sent yet. The client sees no plan until you send it."}
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
                              <button
                                onClick={() => runPlanDetailsDraftAction(planDetailsClientId, "send")}
                                style={{ ...secondaryButtonStyle, width: "auto", background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" }}
                                disabled={!!planDetailsDraftBusy}
                              >
                                {planDetailsDraftBusy === "send" ? "Sending…" : "Send"}
                              </button>
                              <button
                                onClick={() => runPlanDetailsDraftAction(planDetailsClientId, "discard")}
                                style={{ ...secondaryButtonStyle, width: "auto", border: `1px solid ${RED}`, color: RED }}
                                disabled={!!planDetailsDraftBusy}
                              >
                                {planDetailsDraftBusy === "discard" ? "Discarding…" : "Discard draft"}
                              </button>
                            </div>
                            {planDetailsDraftError && (
                              <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                                {planDetailsDraftError}
                              </div>
                            )}
                          </div>
                        )}

                        {planDetailsFoods.length > 0 && (
                          <DailyTargetCard
                            calories={planDetailsTargets.calories}
                            protein={planDetailsTargets.protein}
                            carbs={planDetailsTargets.carbs}
                            fat={planDetailsTargets.fat}
                            style={{ marginBottom: 18 }}
                          />
                        )}

                        <div style={{ marginBottom: 18 }}>
                          {planDetailsFoods.length === 0 && (
                            <div style={{ fontSize: 12, color: INK_SOFT }}>No plan yet.</div>
                          )}
                          <MealPlanCards foods={planDetailsFoods} />
                        </div>

                        {(() => {
                          const noPlanYet = planDetailsFoods.length === 0;
                          const editDisabled = noPlanYet;
                          const removeDisabled = noPlanYet;

                          return (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                              {planDetailsStatus === "inactive" ? (
                                <button
                                  onClick={() => toggleClientPlanActive(planDetailsClientId)}
                                  style={{ ...secondaryButtonStyle, border: `1px solid ${GREEN}`, color: GREEN }}
                                  disabled={planDetailsDeactivateBusy}
                                >
                                  {planDetailsDeactivateBusy ? "Reactivating…" : "Reactivate"}
                                </button>
                              ) : (
                                <button
                                  onClick={() => toggleClientPlanActive(planDetailsClientId)}
                                  style={{ ...secondaryButtonStyle, border: `1px solid ${AMBER}`, color: AMBER }}
                                  disabled={planDetailsDeactivateBusy}
                                >
                                  {planDetailsDeactivateBusy ? "Deactivating…" : "Deactivate"}
                                </button>
                              )}
                              <button
                                onClick={() => editClientPlan(planDetailsClientId)}
                                style={planActionButtonStyle(
                                  { ...secondaryButtonStyle, background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" },
                                  editDisabled
                                )}
                                disabled={editDisabled}
                              >
                                Edit
                              </button>
                              <button
                                onClick={() =>
                                  removeClientPlanEntirely(
                                    planDetailsClientId,
                                    (clients.find((c) => c.id === planDetailsClientId) || {}).name
                                  )
                                }
                                style={planActionButtonStyle(
                                  { ...secondaryButtonStyle, border: `1px solid ${RED}`, color: RED },
                                  removeDisabled
                                )}
                                disabled={planDetailsRemoveBusy || removeDisabled}
                              >
                                {planDetailsRemoveBusy ? "Removing…" : "Remove"}
                              </button>
                              {planDetailsToggleError && (
                                <div style={{ flexBasis: "100%", padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                                  {planDetailsToggleError}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            )}

            {view === "administration" && (
              <div>
                <div style={{ display: "flex", gap: 4, marginBottom: 20, borderBottom: `1px solid ${GRID}`, paddingBottom: 12 }}>
                  {[{ id: "planTypes", label: "Plan types" }, { id: "foodList", label: "Food list" }, { id: "notificationTypes", label: "Notification" }].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setAdminTab(t.id)}
                      style={{
                        padding: "7px 14px",
                        borderRadius: 4,
                        border: `1px solid ${adminTab === t.id ? TEAL : GRID}`,
                        background: adminTab === t.id ? TEAL_SOFT : PANEL,
                        color: adminTab === t.id ? TEAL : INK_SOFT,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                {adminTab === "planTypes" && (
                  <div style={{ display: "grid", gap: 20 }}>
                    <div style={panelStyle}>
                      <SectionTitle>Plan types</SectionTitle>

                      {planTypesLoading ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading plan types…</div>
                      ) : planTypesError ? (
                        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {planTypesError}
                        </div>
                      ) : planTypes.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>You haven't defined any plan types yet.</div>
                      ) : (
                        <div>
                          {planTypes.map((pt) => (
                            <div key={pt.id} style={foodRowStyle}>
                              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>
                                {pt.name}
                              </span>
                              <button onClick={() => deletePlanType(pt.id)} style={iconButtonStyle} aria-label={`Delete ${pt.name}`}>
                                <Trash2 size={15} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={panelStyle}>
                      <SectionTitle>Add plan type</SectionTitle>

                      <label style={labelStyle}>Plan type name</label>
                      <input
                        type="text"
                        placeholder="e.g. Fat loss - 12 weeks"
                        value={newPlanTypeName}
                        onChange={(e) => setNewPlanTypeName(e.target.value)}
                        style={inputStyle}
                        disabled={addPlanTypeBusy}
                      />

                      <button onClick={submitAddPlanType} style={primaryButtonStyle} disabled={addPlanTypeBusy}>
                        {addPlanTypeBusy ? "Adding…" : "Add plan type"}
                      </button>

                      {addPlanTypeError && (
                        <div style={{ marginTop: 12, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {addPlanTypeError}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {adminTab === "foodList" && (
                  <div style={{ display: "grid", gap: 20 }}>
                    <div style={panelStyle}>
                      <SectionTitle>Global food list</SectionTitle>
                      {globalFoodsError && (
                        <div style={{ marginBottom: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {globalFoodsError}
                        </div>
                      )}
                      {transferError && (
                        <div style={{ marginBottom: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {transferError}
                        </div>
                      )}
                      <div style={{ maxHeight: 340, overflowY: "auto" }}>
                        {globalFoods.length === 0 && !globalFoodsLoading && (
                          <div style={{ fontSize: 12, color: INK_SOFT }}>No foods in the global list yet.</div>
                        )}
                        {globalFoods.map((f) => (
                          <label key={f.id} style={{ ...foodRowStyle, justifyContent: "flex-start", gap: 10, cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={selectedGlobalFoodIds.includes(f.id)}
                              onChange={() => toggleGlobalFoodSelection(f.id)}
                              style={{ width: 16, height: 16, cursor: "pointer", flexShrink: 0 }}
                            />
                            <div>
                              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{f.name}</div>
                              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                                {f.calPer100g ? `${f.calPer100g} kcal / 100g` : "No calories set"}
                              </div>
                            </div>
                          </label>
                        ))}
                        {globalFoodsLoading && (
                          <div style={{ fontSize: 12, color: INK_SOFT, paddingTop: 8 }}>Loading global food list…</div>
                        )}
                      </div>
                      <button
                        onClick={transferSelectedGlobalFoods}
                        style={{ ...secondaryButtonStyle, width: "auto", marginTop: 14, background: TEAL, border: `1px solid ${TEAL}`, color: "#FFFFFF" }}
                        disabled={selectedGlobalFoodIds.length === 0 || transferBusy}
                      >
                        {transferBusy ? "Transferring…" : `Transfer selected${selectedGlobalFoodIds.length > 0 ? ` (${selectedGlobalFoodIds.length})` : ""}`}
                      </button>
                    </div>

                    <div style={panelStyle}>
                      <SectionTitle>Add a food</SectionTitle>

                      <label style={labelStyle}>Food name</label>
                      <input
                        placeholder="Food name"
                        value={newPersonalFood.name}
                        onChange={(e) => setNewPersonalFood({ ...newPersonalFood, name: e.target.value })}
                        style={inputStyle}
                      />
                      <label style={labelStyle}>Calories per 100g (optional)</label>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="Calories per 100g"
                        value={newPersonalFood.calPer100g}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/[^0-9.]/g, "");
                          const firstDot = raw.indexOf(".");
                          const sanitized =
                            firstDot === -1 ? raw : raw.slice(0, firstDot + 1) + raw.slice(firstDot + 1).replace(/\./g, "");
                          setNewPersonalFood({ ...newPersonalFood, calPer100g: sanitized });
                        }}
                        style={inputStyle}
                      />
                      <button onClick={addPersonalFood} style={{ ...secondaryButtonStyle, width: "auto", background: GREEN, border: `1px solid ${GREEN}`, color: "#FFFFFF" }}>
                        <Plus size={14} strokeWidth={2.5} /> Add to list
                      </button>
                      {personalFoodError && (
                        <div style={{ marginTop: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {personalFoodError}
                        </div>
                      )}
                    </div>

                    <div style={panelStyle}>
                      <SectionTitle>Your own food list</SectionTitle>
                      {editFoodError && (
                        <div style={{ marginBottom: 10, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {editFoodError}
                        </div>
                      )}
                      <div style={{ maxHeight: 340, overflowY: "auto" }}>
                        {personalFoods.length === 0 && (
                          <div style={{ fontSize: 12, color: INK_SOFT }}>No foods in your list yet.</div>
                        )}
                        {personalFoods.map((f) =>
                          editingFoodId === f.id ? (
                            <div key={f.id} style={{ ...foodRowStyle, gap: 8 }}>
                              <div style={{ display: "flex", gap: 8, flex: 1 }}>
                                <input
                                  placeholder="Food name"
                                  value={editFoodName}
                                  onChange={(e) => setEditFoodName(e.target.value)}
                                  style={{ ...smallInputStyle, flex: 1 }}
                                />
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  placeholder="Cal / 100g"
                                  value={editFoodCalPer100g}
                                  onChange={(e) => {
                                    const raw = e.target.value.replace(/[^0-9.]/g, "");
                                    const firstDot = raw.indexOf(".");
                                    const sanitized =
                                      firstDot === -1 ? raw : raw.slice(0, firstDot + 1) + raw.slice(firstDot + 1).replace(/\./g, "");
                                    setEditFoodCalPer100g(sanitized);
                                  }}
                                  style={{ ...smallInputStyle, width: 100 }}
                                />
                              </div>
                              <button onClick={saveEditFood} style={iconButtonStyle} aria-label="Save changes" disabled={editFoodBusy}>
                                <Check size={15} />
                              </button>
                              <button onClick={cancelEditFood} style={iconButtonStyle} aria-label="Cancel editing" disabled={editFoodBusy}>
                                <X size={15} />
                              </button>
                            </div>
                          ) : (
                            <div key={f.id} style={foodRowStyle}>
                              <div>
                                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{f.name}</div>
                                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
                                  {f.calPer100g ? `${f.calPer100g} kcal / 100g` : "No calories set"}
                                </div>
                              </div>
                              <div style={{ display: "flex", gap: 4 }}>
                                <button onClick={() => startEditFood(f)} style={iconButtonStyle} aria-label="Edit food">
                                  <Pencil size={14} />
                                </button>
                                <button onClick={() => removePersonalFood(f.id)} style={iconButtonStyle} aria-label="Remove food">
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {adminTab === "notificationTypes" && (
                  <div style={{ display: "grid", gap: 20 }}>
                    <div style={panelStyle}>
                      <SectionTitle>Notification event types</SectionTitle>

                      {eventTypesLoading ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading event types…</div>
                      ) : eventTypesError ? (
                        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                          {eventTypesError}
                        </div>
                      ) : eventTypes.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>You haven't defined any notification event types yet.</div>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                              <tr>
                                <th style={thStyle}>Name</th>
                                <th style={thStyle}>Kind</th>
                                <th style={thStyle}>Default value</th>
                                <th style={thStyle}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {eventTypes.map((et) => (
                                <tr key={et.id} style={{ borderBottom: `1px solid ${GRID}` }}>
                                  <td style={tdStyle}>{et.name}</td>
                                  <td style={tdStyle}>{et.condition_kind === "time" ? "Time" : "Threshold"}</td>
                                  <td style={tdStyle}>
                                    {et.condition_kind === "time"
                                      ? (et.default_value && et.default_value.time) || "—"
                                      : et.default_value && et.default_value.percent != null
                                      ? `${et.default_value.percent}%`
                                      : "—"}
                                  </td>
                                  <td style={{ ...tdStyle, textAlign: "end" }}>
                                    <button onClick={() => startEditEventType(et)} style={iconButtonStyle} aria-label={`Edit ${et.name}`}>
                                      <Pencil size={14} />
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      <button onClick={startAddEventType} style={{ ...primaryButtonStyle, width: "auto", marginTop: 16 }}>
                        <Plus size={14} strokeWidth={2.5} /> Add event type
                      </button>
                    </div>

                    {eventTypeFormOpen && (
                      <div style={panelStyle}>
                        <SectionTitle>{editingEventTypeId ? "Edit event type" : "Add event type"}</SectionTitle>

                        <label style={labelStyle}>Event name</label>
                        <input
                          type="text"
                          placeholder="e.g. Calorie threshold warning"
                          value={eventTypeFormName}
                          onChange={(e) => setEventTypeFormName(e.target.value)}
                          style={inputStyle}
                          disabled={eventTypeFormBusy}
                        />

                        <label style={labelStyle}>Condition kind</label>
                        <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                          {[{ id: "time", label: "Time" }, { id: "threshold", label: "Threshold" }].map((k) => (
                            <button
                              key={k.id}
                              onClick={() => setEventTypeFormKind(k.id)}
                              style={toggleStyle(eventTypeFormKind === k.id)}
                              disabled={eventTypeFormBusy}
                            >
                              {k.label}
                            </button>
                          ))}
                        </div>

                        {eventTypeFormKind === "time" ? (
                          <>
                            <label style={labelStyle}>Default value (time)</label>
                            <input
                              type="time"
                              value={eventTypeFormTimeValue}
                              onChange={(e) => setEventTypeFormTimeValue(e.target.value)}
                              style={inputStyle}
                              disabled={eventTypeFormBusy}
                            />
                          </>
                        ) : (
                          <>
                            <label style={labelStyle}>Default value (%)</label>
                            <input
                              type="number"
                              placeholder="e.g. 90"
                              value={eventTypeFormPercentValue}
                              onChange={(e) => setEventTypeFormPercentValue(e.target.value)}
                              style={inputStyle}
                              disabled={eventTypeFormBusy}
                            />
                          </>
                        )}

                        <label style={labelStyle}>Message</label>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 8 }}>
                          {placeholders
                            .filter((p) => p.condition_kind === eventTypeFormKind || p.condition_kind === "both")
                            .map((p) => (
                              <button
                                key={p.id}
                                type="button"
                                onClick={() => insertPlaceholderToken(p.token)}
                                style={{
                                  padding: "3px 8px",
                                  borderRadius: 12,
                                  border: `1px solid ${TEAL}`,
                                  background: TEAL_SOFT,
                                  color: TEAL,
                                  fontFamily: "'IBM Plex Mono', monospace",
                                  fontSize: 11,
                                  cursor: "pointer",
                                }}
                                title={p.label}
                              >
                                {p.token}
                              </button>
                            ))}
                        </div>
                        <textarea
                          ref={eventTypeMessageRef}
                          placeholder="e.g. Hi {name}, you've reached {percent}% of your {target} kcal target."
                          value={eventTypeFormMessage}
                          onChange={(e) => setEventTypeFormMessage(e.target.value)}
                          rows={3}
                          style={{ ...inputStyle, resize: "vertical", fontFamily: "'IBM Plex Mono', monospace" }}
                          disabled={eventTypeFormBusy}
                        />

                        <div style={{ display: "flex", gap: 10 }}>
                          <button onClick={submitEventTypeForm} style={primaryButtonStyle} disabled={eventTypeFormBusy}>
                            {eventTypeFormBusy ? "Saving…" : "Save event type"}
                          </button>
                          <button onClick={cancelEventTypeForm} style={secondaryButtonStyle} disabled={eventTypeFormBusy}>
                            Cancel
                          </button>
                        </div>

                        {eventTypeFormError && (
                          <div style={{ marginTop: 12, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                            {eventTypeFormError}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {view === "chat" && (() => {
              // The owner (if any) is pinned above the active clients.
              const peers = [
                ...(chatOwner ? [{ id: chatOwner.id, name: chatOwner.name, tag: "Owner" }] : []),
                ...activePlanClients.map((c) => ({ id: c.id, name: c.name })),
              ];
              const selectedPeer = peers.find((p) => p.id === chatPeerId);

              return (
                <div style={panelStyle}>
                  <SectionTitle>Chat</SectionTitle>
                  {clientsLoading && peers.length === 0 ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>Loading clients…</div>
                  ) : clientsError && peers.length === 0 ? (
                    <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {clientsError}
                    </div>
                  ) : peers.length === 0 ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>You don't have any active clients yet.</div>
                  ) : (
                    <ChatLayout
                      peers={peers}
                      selectedId={chatPeerId}
                      onSelect={setChatPeerId}
                      unreadById={chatUnreadByClient}
                      emptyLabel="Select a conversation."
                    >
                      {selectedPeer && (
                        <ChatThread
                          messages={chatMessages}
                          loading={chatLoading}
                          error={chatError}
                          currentUserId={session && session.user.id}
                          headerLabel={selectedPeer.name}
                          input={chatInput}
                          onInputChange={setChatInput}
                          onSend={() => sendChatMessage(chatPeerId)}
                          sending={chatSending}
                          sendError={chatSendError}
                        />
                      )}
                    </ChatLayout>
                  )}
                </div>
              );
            })()}

            {view === "notifications" && (() => {
              const byEvent = notifView === "byEvent";
              const detailEventType = byEvent ? eventTypes.find((et) => et.id === notifDetailEventTypeId) : null;
              const detailClient = byEvent ? null : clients.find((c) => c.id === notifDetailClientId);

              // Each assignment row joined with the "other side" of the lens:
              // the client (By event) or the event type (By client).
              const detailRows = notifDetailRows
                .map((row) => ({
                  row,
                  eventType: byEvent ? detailEventType : eventTypes.find((et) => et.id === row.event_type_id),
                  client: byEvent ? clients.find((c) => c.id === row.client_id) : detailClient,
                }))
                .filter((r) => r.eventType && r.client);
              const assignedIds = new Set(notifDetailRows.map((row) => (byEvent ? row.client_id : row.event_type_id)));
              const pickerCandidates = byEvent
                ? activePlanClients.map((c) => ({ id: c.id, label: c.name }))
                : eventTypes.map((et) => ({ id: et.id, label: et.name, sub: `${eventKindLabel(et.condition_kind)} · ${formatEventValue(et.condition_kind, et.default_value)}` }));

              const renderValueCell = ({ row, eventType, client }) => {
                if (notifOverrideEditingId === row.id) {
                  return (
                    <div>
                      <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                        <input
                          type={eventType.condition_kind === "time" ? "time" : "number"}
                          value={notifOverrideDraft}
                          onChange={(e) => setNotifOverrideDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") saveOverride(row, eventType);
                            if (e.key === "Escape") cancelEditOverride();
                          }}
                          style={{ ...smallInputStyle, width: 110 }}
                          disabled={notifOverrideBusy}
                          autoFocus
                        />
                        {eventType.condition_kind !== "time" && <span style={{ fontSize: 12, color: INK_SOFT }}>%</span>}
                        <button onClick={() => saveOverride(row, eventType)} style={iconButtonStyle} aria-label="Save value" disabled={notifOverrideBusy}>
                          <Check size={14} />
                        </button>
                        <button onClick={cancelEditOverride} style={iconButtonStyle} aria-label="Cancel" disabled={notifOverrideBusy}>
                          <X size={14} />
                        </button>
                      </div>
                      {notifOverrideError && <div style={{ marginTop: 4, fontSize: 11, color: RED }}>{notifOverrideError}</div>}
                    </div>
                  );
                }

                const isOverride = !!row.override_value;
                const displayValue = formatEventValue(eventType.condition_kind, isOverride ? row.override_value : eventType.default_value);
                return (
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: 4,
                        background: isOverride ? AMBER_SOFT : "#EEEEEC",
                        color: isOverride ? AMBER : INK_SOFT,
                        fontFamily: "'IBM Plex Mono', monospace",
                        fontSize: 11,
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                      }}
                    >
                      {isOverride ? `Override — ${displayValue}` : `Default — ${displayValue}`}
                    </span>
                    <button onClick={() => startEditOverride(row, eventType)} style={{ ...iconButtonStyle, fontSize: 11, color: TEAL }}>
                      edit
                    </button>
                    <button
                      onClick={() => removeAssignment(row, eventType, client)}
                      style={{ ...iconButtonStyle, fontSize: 11, color: RED }}
                      disabled={notifRemoveBusyId === row.id}
                    >
                      {notifRemoveBusyId === row.id ? "removing…" : "remove"}
                    </button>
                  </div>
                );
              };

              return (
                <div style={{ display: "grid", gap: 20 }}>
                  <div style={{ display: "flex", gap: 4 }}>
                    {[{ id: "byEvent", label: "By event" }, { id: "byClient", label: "By client" }].map((t) => (
                      <button key={t.id} onClick={() => switchNotifView(t.id)} style={toggleStyle(notifView === t.id)}>
                        {t.label}
                      </button>
                    ))}
                  </div>

                  {byEvent && !detailEventType && (
                    <div style={panelStyle}>
                      <SectionTitle>Notification events</SectionTitle>
                      {eventTypesLoading ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading events…</div>
                      ) : eventTypesError ? (
                        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{eventTypesError}</div>
                      ) : eventTypes.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>
                          Define a notification event type first, under Administration → Notification.
                        </div>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                              <tr>
                                <th style={thStyle}>Event</th>
                                <th style={thStyle}>Kind</th>
                                <th style={thStyle}>Default</th>
                                <th style={thStyle}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {eventTypes.map((et) => (
                                <tr key={et.id} style={{ borderTop: `1px solid ${GRID}` }}>
                                  <td style={tdStyle}>{et.name}</td>
                                  <td style={tdStyle}>{eventKindLabel(et.condition_kind)}</td>
                                  <td style={tdStyle}>{formatEventValue(et.condition_kind, et.default_value)}</td>
                                  <td style={{ ...tdStyle, textAlign: "end" }}>
                                    <button onClick={() => setNotifDetailEventTypeId(et.id)} style={{ ...secondaryButtonStyle, display: "inline-flex" }}>
                                      View details
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {!byEvent && !detailClient && (
                    <div style={panelStyle}>
                      <SectionTitle>Clients</SectionTitle>
                      {clientsLoading && clients.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading clients…</div>
                      ) : clientsError ? (
                        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{clientsError}</div>
                      ) : activePlanClients.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>You don't have any active clients yet.</div>
                      ) : (
                        <div style={{ overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                              <tr>
                                <th style={thStyle}>Client</th>
                                <th style={thStyle}></th>
                              </tr>
                            </thead>
                            <tbody>
                              {activePlanClients.map((c) => (
                                <tr key={c.id} style={{ borderTop: `1px solid ${GRID}` }}>
                                  <td style={tdStyle}>{c.name}</td>
                                  <td style={{ ...tdStyle, textAlign: "end" }}>
                                    <button onClick={() => setNotifDetailClientId(c.id)} style={{ ...secondaryButtonStyle, display: "inline-flex" }}>
                                      View details
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {(detailEventType || detailClient) && (
                    <div style={panelStyle}>
                      <button
                        onClick={() => (byEvent ? setNotifDetailEventTypeId(null) : setNotifDetailClientId(null))}
                        style={{ ...secondaryButtonStyle, width: "auto", display: "inline-flex", marginBottom: 14 }}
                      >
                        {byEvent ? "← Back to events" : "← Back to clients"}
                      </button>

                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
                        <div>
                          <SectionTitle>{byEvent ? detailEventType.name : detailClient.name}</SectionTitle>
                          {byEvent && (
                            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginTop: -6 }}>
                              {eventKindLabel(detailEventType.condition_kind)} · Default {formatEventValue(detailEventType.condition_kind, detailEventType.default_value)}
                            </div>
                          )}
                        </div>
                        <button onClick={openNotifPicker} style={primaryButtonStyle}>
                          <Plus size={14} /> {byEvent ? "Assign client" : "Assign event"}
                        </button>
                      </div>

                      <div style={labelStyle}>{byEvent ? "Assigned clients" : "Assigned events"}</div>
                      {notifDetailLoading && notifDetailRows.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading…</div>
                      ) : notifDetailError ? (
                        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{notifDetailError}</div>
                      ) : detailRows.length === 0 ? (
                        <div style={{ fontSize: 12, color: INK_SOFT }}>
                          {byEvent ? "No clients are assigned to this event yet." : "This client has no assigned events yet."}
                        </div>
                      ) : (
                        <div style={{ border: `1px solid ${GRID}`, borderRadius: 4, overflowX: "auto" }}>
                          <table style={{ width: "100%", borderCollapse: "collapse" }}>
                            <thead>
                              <tr>
                                <th style={thStyle}>{byEvent ? "Client" : "Event"}</th>
                                <th style={thStyle}>Value</th>
                              </tr>
                            </thead>
                            <tbody>
                              {detailRows.map((r) => (
                                <tr key={r.row.id} style={{ borderTop: `1px solid ${GRID}` }}>
                                  <td style={tdStyle}>
                                    {byEvent ? r.client.name : r.eventType.name}
                                    {!byEvent && (
                                      <div style={{ fontSize: 11, color: INK_SOFT }}>{eventKindLabel(r.eventType.condition_kind)}</div>
                                    )}
                                  </td>
                                  <td style={tdStyle}>{renderValueCell(r)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  )}

                  {notifPickerOpen && (detailEventType || detailClient) && (
                    <div
                      style={{
                        position: "fixed",
                        inset: 0,
                        background: "rgba(27, 36, 48, 0.5)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        padding: 16,
                        zIndex: 1000,
                      }}
                      onClick={() => !notifPickerBusy && closeNotifPicker()}
                    >
                      <div style={{ ...panelStyle, maxWidth: 420, width: "100%", maxHeight: "80vh", display: "flex", flexDirection: "column" }} onClick={(e) => e.stopPropagation()}>
                        <SectionTitle>{byEvent ? `Assign clients to ${detailEventType.name}` : `Assign events to ${detailClient.name}`}</SectionTitle>

                        <div style={{ overflowY: "auto", marginBottom: 16 }}>
                          {pickerCandidates.length === 0 ? (
                            <div style={{ fontSize: 12, color: INK_SOFT }}>
                              {byEvent ? "You don't have any active clients yet." : "Define a notification event type first, under Administration → Notification."}
                            </div>
                          ) : (
                            pickerCandidates.map((item) => {
                              const alreadyAssigned = assignedIds.has(item.id);
                              return (
                                <label
                                  key={item.id}
                                  style={{ ...foodRowStyle, justifyContent: "flex-start", gap: 10, cursor: alreadyAssigned ? "default" : "pointer", opacity: alreadyAssigned ? 0.6 : 1 }}
                                >
                                  <input
                                    type="checkbox"
                                    checked={alreadyAssigned || notifPickerCheckedIds.includes(item.id)}
                                    onChange={() => toggleNotifPickerId(item.id)}
                                    disabled={alreadyAssigned || notifPickerBusy}
                                    style={{ width: 16, height: 16, cursor: alreadyAssigned ? "default" : "pointer" }}
                                  />
                                  <span style={{ flex: 1 }}>
                                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600 }}>{item.label}</span>
                                    {item.sub && <span style={{ display: "block", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>{item.sub}</span>}
                                  </span>
                                  {alreadyAssigned && <span style={{ fontSize: 11, color: INK_SOFT }}>Assigned</span>}
                                </label>
                              );
                            })
                          )}
                        </div>

                        {notifPickerError && (
                          <div style={{ marginBottom: 12, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{notifPickerError}</div>
                        )}

                        <div style={{ display: "flex", gap: 10 }}>
                          <button onClick={saveNotifPicker} style={primaryButtonStyle} disabled={notifPickerBusy}>
                            {notifPickerBusy ? "Saving…" : "Save"}
                          </button>
                          <button onClick={closeNotifPicker} style={secondaryButtonStyle} disabled={notifPickerBusy}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {view === "account" && accountScreenContent}

            {view === "client-detail" && (
              <div style={{ display: "grid", gap: 16 }}>
                {clientDetailFlash && (
                  <div style={{ padding: "10px 12px", borderRadius: 4, fontSize: 12.5, background: GREEN_SOFT, color: GREEN }}>
                    {clientDetailFlash}
                  </div>
                )}

                {clientDetailError && (
                  <div style={{ padding: "10px 12px", borderRadius: 4, fontSize: 12.5, background: RED_SOFT, color: RED }}>
                    {clientDetailError}
                  </div>
                )}

                {clientDetailLoading ? (
                  <div style={{ fontSize: 12, color: INK_SOFT }}>Loading client…</div>
                ) : clientDetail ? (
                  <div style={panelStyle}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                      <SectionTitle>{clientDetail.name}</SectionTitle>
                      {(() => {
                        const meta = clientStatusMeta(clientDetail.coachStatus);
                        return (
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "3px 10px",
                              borderRadius: 4,
                              background: meta.soft,
                              color: meta.color,
                              fontFamily: "'Space Grotesk', sans-serif",
                              fontSize: 10.5,
                              fontWeight: 700,
                              textTransform: "uppercase",
                              letterSpacing: 0.4,
                            }}
                          >
                            {meta.label}
                          </span>
                        );
                      })()}
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                      <div>
                        <div style={labelStyle}>Email</div>
                        <div style={{ fontSize: 13 }}>{clientDetail.email || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Phone</div>
                        <div style={{ fontSize: 13 }}>{clientDetail.phone || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Plan type</div>
                        <div style={{ fontSize: 13 }}>{clientDetail.planTypeName || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Plan from</div>
                        <div style={{ fontSize: 13 }}>{clientDetail.dateFrom || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Plan to</div>
                        <div style={{ fontSize: 13 }}>{clientDetail.dateTo || "—"}</div>
                      </div>
                    </div>

                    <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Client-reported info
                      </div>

                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
                        <div>
                          <div style={labelStyle}>Gender</div>
                          <div style={{ fontSize: 13 }}>{clientDetail.sex === "female" ? "Female" : clientDetail.sex === "male" ? "Male" : "—"}</div>
                        </div>
                        <div>
                          <div style={labelStyle}>Date of birth</div>
                          <div style={{ fontSize: 13 }}>{clientDetail.dateOfBirth || "—"}</div>
                        </div>
                        <div>
                          <div style={labelStyle}>Age</div>
                          <div style={{ fontSize: 13 }}>{clientDetail.age !== null && clientDetail.age !== undefined ? clientDetail.age : "—"}</div>
                        </div>
                        <div>
                          <div style={labelStyle}>Starting weight</div>
                          <div style={{ fontSize: 13 }}>{clientDetail.originalWeightKg != null ? `${clientDetail.originalWeightKg} kg` : "—"}</div>
                        </div>
                        <div>
                          <div style={labelStyle}>Height</div>
                          <div style={{ fontSize: 13 }}>{clientDetail.heightCm != null ? `${clientDetail.heightCm} cm` : "—"}</div>
                        </div>
                        <div>
                          <div style={labelStyle}>Activity level</div>
                          <div style={{ fontSize: 13 }}>
                            {(ACTIVITY_LEVELS.find((a) => a.id === clientDetail.activity) || {}).label || "—"}
                          </div>
                        </div>
                        <div>
                          <div style={labelStyle}>Goal</div>
                          <div style={{ fontSize: 13 }}>
                            {clientDetail.goalType === "cut" ? "Cut" : clientDetail.goalType === "bulk" ? "Bulk" : clientDetail.goalType === "maintain" ? "Maintain" : "—"}
                          </div>
                        </div>
                        <div>
                          <div style={labelStyle}>Pace</div>
                          <div style={{ fontSize: 13 }}>
                            {clientDetail.goalType === "cut" || clientDetail.goalType === "bulk"
                              ? (RATES.find((r) => r.id === clientDetail.goalRate) || {}).label || "—"
                              : "—"}
                          </div>
                        </div>
                      </div>

                      <div style={{ marginBottom: 16 }}>
                        <div style={labelStyle}>Health notes</div>
                        <div style={{ fontSize: 13, whiteSpace: "pre-wrap" }}>{clientDetail.healthNotes || "None reported"}</div>
                      </div>

                      <LatestCheckInCard
                        currentWeight={clientDetail.currentWeight}
                        bmiInfo={clientDetail.bmiInfo}
                        latestMeasurementsRow={clientDetail.latestMeasurementsRow}
                        latestPhoto={clientDetail.progressPhotos[0] || null}
                        onOpenHistory={() => openClientCheckInHistory(clientDetail.id)}
                        onOpenPhoto={setLightboxPhoto}
                      />
                    </div>

                    <div style={{ borderTop: `1px solid ${GRID}`, paddingTop: 16, marginBottom: 20 }}>
                      <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
                        Notifications
                      </div>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
                        <span
                          style={{
                            fontFamily: "'Space Grotesk', sans-serif",
                            fontSize: 13,
                            fontWeight: 600,
                            color: clientDetail.telegramTarget ? GREEN : INK_SOFT,
                          }}
                        >
                          {clientDetail.telegramTarget ? "Telegram: Connected ✓" : "Telegram: Not connected"}
                        </span>
                        {!clientDetail.telegramTarget && (
                          <button
                            onClick={() => copyClientTelegramInviteLink(clientDetail.id, clientDetail.telegramLinkCode)}
                            style={secondaryButtonStyle}
                            disabled={clientDetailCopyBusy}
                          >
                            Copy invite link
                          </button>
                        )}
                      </div>
                      {clientDetailCopyFlash && (
                        <div
                          style={{
                            marginTop: 8,
                            padding: "6px 10px",
                            background: GREEN_SOFT,
                            color: GREEN,
                            borderRadius: 4,
                            fontSize: 11.5,
                            display: "inline-block",
                          }}
                        >
                          {clientDetailCopyFlash}
                        </div>
                      )}
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button
                        onClick={() => openClientMealLog(clientDetail.id)}
                        style={planActionButtonStyle(primaryButtonStyle, !clientDetail.hasActivePlan)}
                        disabled={clientDetailBusy || !clientDetail.hasActivePlan}
                        title={clientDetail.hasActivePlan ? undefined : "Available once this client has an active plan"}
                      >
                        View meal log
                      </button>
                      <button onClick={() => startEditClient(clientDetail)} style={secondaryButtonStyle} disabled={clientDetailBusy}>
                        Edit
                      </button>
                      <button
                        onClick={() => removeClient(clientDetail.id, clientDetail.name)}
                        style={{ ...secondaryButtonStyle, border: `1px solid ${RED}`, color: RED }}
                        disabled={clientDetailBusy}
                      >
                        Remove
                      </button>
                      <button onClick={() => toggleClientStatus(clientDetail)} style={secondaryButtonStyle} disabled={clientDetailBusy}>
                        {clientDetail.coachStatus === "inactive" ? "Reactivate" : "Deactivate"}
                      </button>
                    </div>
                  </div>
                ) : (
                  !clientDetailError && <div style={{ fontSize: 12, color: INK_SOFT }}>Client not found.</div>
                )}
              </div>
            )}

            {view === "client-meal-log" && (
              <CoachMealLog
                clientName={
                  (clientDetail && clientDetail.id === selectedClientId && clientDetail.name) ||
                  (clients.find((c) => c.id === selectedClientId) || {}).name ||
                  "Client"
                }
                date={mealLogDate}
                onDateChange={setMealLogDate}
                onBack={() => setView("client-detail")}
                day={mealLogDay}
                trend={mealLogTrend}
              />
            )}

            {view === "client-checkin-history" && (
              <CoachCheckInHistory
                clientName={
                  (clientDetail && clientDetail.id === selectedClientId && clientDetail.name) ||
                  (clients.find((c) => c.id === selectedClientId) || {}).name ||
                  "Client"
                }
                onBack={() => setView("client-detail")}
                state={checkInHistory}
                onOpenPhoto={setLightboxPhoto}
              />
            )}

            {lightboxPhoto && <PhotoLightbox photo={lightboxPhoto} onClose={() => setLightboxPhoto(null)} />}
          </div>
        </div>
      )}

      {roleId === 1 && (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          <SidebarNav
            items={[
              { id: "admin", label: t("nav.admin"), icon: ShieldCheck },
              { id: "account", label: t("nav.account"), icon: User },
            ]}
            view={view}
            onSelect={setView}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            {view === "admin" && (
              <AdminConsole
                ui={{
                  panelStyle,
                  labelStyle,
                  inputStyle,
                  primaryButtonStyle,
                  secondaryButtonStyle,
                  SectionTitle,
                  CreatedCredentialsModal,
                  colors: { INK_SOFT, GRID, PANEL, TEAL, TEAL_SOFT, RED, RED_SOFT },
                }}
              />
            )}

            {view === "account" && accountScreenContent}
          </div>
        </div>
      )}

      {roleId === 4 && (
        <div style={{ display: "flex", gap: 24, alignItems: "flex-start" }}>
          <SidebarNav
            items={[
              { id: "home", label: t("nav.home"), icon: Home },
              { id: "users", label: t("nav.users"), icon: Users },
              { id: "clients", label: t("nav.clients"), icon: ClipboardList },
              { id: "chat", label: t("nav.chat"), icon: MessageSquare, badge: chatUnreadTotal },
              { id: "notes", label: t("nav.notes"), icon: StickyNote },
              { id: "account", label: t("nav.account"), icon: User },
            ]}
            view={view}
            onSelect={setView}
          />

          <div style={{ flex: 1, minWidth: 0 }}>
            {view === "home" && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
                <HomeCard title="Your coaches" accent={TEAL} state={ownerCoaches}>
                  {(coaches) =>
                    coaches.length === 0 ? (
                      <HomeEmptyState>You don't have any coaches yet. Add one from Users.</HomeEmptyState>
                    ) : (
                      <div>
                        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700, color: INK }}>
                          {coaches.length}
                        </div>
                        <div style={{ fontSize: 12.5, color: INK_SOFT, marginTop: 4 }}>
                          {COACH_STATUSES.map((st) => `${coaches.filter((c) => c.status === st).length} ${st}`).join(", ")}
                        </div>
                      </div>
                    )
                  }
                </HomeCard>
                <HomeCard title="Clients" accent={TEAL} state={ownerClients}>
                  {(ownerClientRows) =>
                    ownerClientRows.length === 0 ? (
                      <HomeEmptyState>No clients yet.</HomeEmptyState>
                    ) : (
                      <div>
                        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 28, fontWeight: 700, color: INK }}>
                          {ownerClientRows.length}
                        </div>
                        <div style={{ fontSize: 12.5, color: INK_SOFT, marginTop: 4 }}>
                          {COACH_STATUSES.map((st) => `${ownerClientRows.filter((c) => c.status === st).length} ${st}`).join(", ")}
                        </div>
                        <button onClick={() => setView("clients")} style={{ ...linkButtonStyle, marginTop: 10 }}>
                          View all clients →
                        </button>
                      </div>
                    )
                  }
                </HomeCard>
                {renderRemindersCard()}
              </div>
            )}

            {view === "clients" && (() => {
              const activeCoaches = (ownerCoaches.data || []).filter((c) => c.status === "active");
              const query = ownerClientsSearch.trim().toLowerCase();
              const rows = (ownerClients.data || []).filter(
                (c) =>
                  (ownerClientsFilter === "all" || c.status === ownerClientsFilter) &&
                  (!query || `${c.name}\n${c.email}\n${c.coachName}`.toLowerCase().includes(query))
              );

              return (
                <div>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <div style={{ position: "relative", flex: 1, minWidth: 200, maxWidth: 320 }}>
                      <Search size={14} color={INK_SOFT} style={{ position: "absolute", insetInlineStart: 10, top: 10 }} />
                      <input
                        type="text"
                        placeholder="Search name, email or coach"
                        value={ownerClientsSearch}
                        onChange={(e) => setOwnerClientsSearch(e.target.value)}
                        style={{ ...inputStyle, marginBottom: 0, paddingInlineStart: 30 }}
                      />
                    </div>
                    <select
                      value={ownerClientsFilter}
                      onChange={(e) => setOwnerClientsFilter(e.target.value)}
                      style={{ ...inputStyle, width: 160, marginBottom: 0 }}
                      aria-label="Filter by status"
                    >
                      <option value="all">All statuses</option>
                      {COACH_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {coachStatusMeta(st).label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {ownerClientsActionError && (
                    <div style={{ marginBottom: 12, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {ownerClientsActionError}
                    </div>
                  )}

                  {ownerClients.status === "error" ? (
                    <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {ownerClients.error}
                    </div>
                  ) : ownerClients.data == null ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>Loading clients…</div>
                  ) : ownerClients.data.length === 0 ? (
                    <div style={{ ...panelStyle, fontSize: 13, color: INK_SOFT }}>Your coaches don't have any clients yet.</div>
                  ) : rows.length === 0 ? (
                    <div style={{ fontSize: 12.5, color: INK_SOFT }}>No clients match these filters.</div>
                  ) : (
                    <div style={{ ...panelStyle, padding: 0, overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead>
                          <tr>
                            <th style={thStyle}>Name</th>
                            <th style={thStyle}>Email</th>
                            <th style={thStyle}>Coach</th>
                            <th style={thStyle}>Status</th>
                            <th style={thStyle}>First login</th>
                            <th style={thStyle}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((c) => {
                            const busy = ownerClientBusyId === c.id;
                            // The current coach stays listed even if they're no
                            // longer active, so the select shows who it is.
                            const coachOptions = activeCoaches.some((co) => co.id === c.coachId)
                              ? activeCoaches
                              : [{ id: c.coachId, name: c.coachName, status: "inactive" }, ...activeCoaches];
                            return (
                              <tr key={c.id} style={{ borderTop: `1px solid ${GRID}` }}>
                                <td style={tdStyle}>{c.name}</td>
                                <td style={{ ...tdStyle, color: INK_SOFT }}>{c.email || "—"}</td>
                                <td style={tdStyle}>
                                  <select
                                    value={c.coachId || ""}
                                    onChange={(e) => ownerAssignClient(c, e.target.value)}
                                    disabled={busy || activeCoaches.length === 0}
                                    style={{ ...inputStyle, marginBottom: 0, minWidth: 150, padding: "5px 8px" }}
                                    aria-label={`Coach for ${c.name}`}
                                  >
                                    {coachOptions.map((co) => (
                                      <option key={co.id} value={co.id} disabled={co.status !== "active"}>
                                        {co.name}
                                        {co.status !== "active" ? " (not active)" : ""}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td style={tdStyle}>
                                  <CoachStatusBadge status={c.status} />
                                </td>
                                <td style={{ ...tdStyle, color: INK_SOFT }}>{c.firstLoginAt ? formatNoteTimestamp(c.firstLoginAt) : "Never"}</td>
                                <td style={tdStyle}>
                                  <button onClick={() => ownerToggleClientStatus(c)} style={secondaryButtonStyle} disabled={busy}>
                                    {busy ? "Saving…" : c.status === "inactive" ? "Reactivate" : "Deactivate"}
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })()}

            {view === "chat" && (() => {
              const peers = (ownerCoaches.data || [])
                .filter((c) => c.status !== "inactive")
                .map((c) => ({ id: c.id, name: c.name }));
              const selectedPeer = peers.find((p) => p.id === chatPeerId);

              return (
                <div style={panelStyle}>
                  <SectionTitle>Chat</SectionTitle>
                  {ownerCoaches.status === "error" && peers.length === 0 ? (
                    <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
                      {ownerCoaches.error}
                    </div>
                  ) : ownerCoaches.data == null ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>Loading coaches…</div>
                  ) : peers.length === 0 ? (
                    <div style={{ fontSize: 12, color: INK_SOFT }}>You don't have any active coaches yet.</div>
                  ) : (
                    <ChatLayout
                      peers={peers}
                      selectedId={chatPeerId}
                      onSelect={setChatPeerId}
                      unreadById={chatUnreadByClient}
                      emptyLabel="Select a coach to view your conversation."
                    >
                      {selectedPeer && (
                        <ChatThread
                          messages={chatMessages}
                          loading={chatLoading}
                          error={chatError}
                          currentUserId={session && session.user.id}
                          headerLabel={selectedPeer.name}
                          input={chatInput}
                          onInputChange={setChatInput}
                          onSend={() => sendChatMessage(chatPeerId)}
                          sending={chatSending}
                          sendError={chatSendError}
                        />
                      )}
                    </ChatLayout>
                  )}
                </div>
              );
            })()}

            {view === "notes" && renderNotesScreen()}

            {view === "users" && (
              <div>
                {createdCoachCredentials && (
                  <CreatedCredentialsModal
                    roleLabel="Coach"
                    credentials={createdCoachCredentials}
                    onDone={() => setCreatedCoachCredentials(null)}
                  />
                )}

                {newCoachFormOpen ? (
                  <div style={panelStyle}>
                    <SectionTitle>{editingCoachId ? "Edit coach" : "New coach"}</SectionTitle>

                    <label style={labelStyle}>Coach name</label>
                    <input
                      type="text"
                      placeholder="Jane Doe"
                      value={newCoachName}
                      onChange={(e) => setNewCoachName(e.target.value)}
                      style={inputStyle}
                      disabled={newCoachBusy}
                    />

                    <label style={labelStyle}>Email</label>
                    <input
                      type="email"
                      placeholder="coach@example.com"
                      value={newCoachEmail}
                      onChange={(e) => setNewCoachEmail(e.target.value)}
                      style={inputStyle}
                      disabled={newCoachBusy}
                    />

                    <label style={labelStyle}>Phone number (optional)</label>
                    <div style={{ display: "flex", gap: 8 }}>
                      <select
                        value={newCoachPhoneCountryCode}
                        onChange={(e) => setNewCoachPhoneCountryCode(e.target.value)}
                        style={{ ...inputStyle, flex: "0 0 auto", width: 200 }}
                        disabled={newCoachBusy}
                      >
                        {COUNTRY_DIAL_CODES.map((c) => (
                          <option key={c.label} value={c.code}>
                            {c.label} ({c.code})
                          </option>
                        ))}
                      </select>
                      <input
                        type="tel"
                        placeholder="1012345678"
                        value={newCoachPhoneNumber}
                        onChange={(e) => setNewCoachPhoneNumber(e.target.value.replace(/\D/g, ""))}
                        style={{ ...inputStyle, flex: 1 }}
                        disabled={newCoachBusy}
                      />
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={editingCoachId ? submitEditCoach : submitNewCoach} style={primaryButtonStyle} disabled={newCoachBusy}>
                        {newCoachBusy ? "Saving…" : "Save"}
                      </button>
                      <button onClick={cancelCoachForm} style={secondaryButtonStyle} disabled={newCoachBusy}>
                        Cancel
                      </button>
                    </div>

                    {newCoachError && (
                      <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 4, fontSize: 12.5, background: RED_SOFT, color: RED }}>
                        {newCoachError}
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                      <SectionTitle>Coaches</SectionTitle>
                      <button onClick={startNewCoach} style={primaryButtonStyle}>
                        + New coach
                      </button>
                    </div>
                    {ownerCoaches.data && ownerCoaches.data.length > 0 && (
                      <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
                        <input
                          type="text"
                          placeholder="Filter by coach name"
                          value={coachesNameFilter}
                          onChange={(e) => {
                            setCoachesNameFilter(e.target.value);
                            setCoachesPage(1);
                          }}
                          style={{ ...inputStyle, flex: 1, marginBottom: 0 }}
                        />
                        <select
                          value={coachesStatusFilter}
                          onChange={(e) => {
                            setCoachesStatusFilter(e.target.value);
                            setCoachesPage(1);
                          }}
                          style={{ ...inputStyle, width: 160, marginBottom: 0 }}
                        >
                          <option value="all">All</option>
                          {COACH_STATUSES.map((st) => (
                            <option key={st} value={st}>
                              {coachStatusMeta(st).label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                    <OwnerCoachList
                      state={ownerCoaches}
                      rows={pagedOwnerCoaches}
                      emptyText="There are no coaches added yet"
                      noMatchText="No coaches match these filters."
                      onViewDetails={(coachId) => {
                        setSelectedCoachId(coachId);
                        setView("coach-detail");
                      }}
                    />
                    {filteredOwnerCoaches.length > 0 && (
                      <Pagination page={clampedCoachesPage} totalPages={totalCoachesPages} onPageChange={setCoachesPage} />
                    )}
                  </div>
                )}
              </div>
            )}

            {view === "coach-detail" && (
              <div style={{ display: "grid", gap: 16 }}>
                {coachDetailFlash && (
                  <div style={{ padding: "10px 12px", borderRadius: 4, fontSize: 12.5, background: GREEN_SOFT, color: GREEN }}>
                    {coachDetailFlash}
                  </div>
                )}

                {coachDetailError && (
                  <div style={{ padding: "10px 12px", borderRadius: 4, fontSize: 12.5, background: RED_SOFT, color: RED }}>
                    {coachDetailError}
                  </div>
                )}

                {coachDetailLoading ? (
                  <div style={{ fontSize: 12, color: INK_SOFT }}>Loading coach…</div>
                ) : coachDetail ? (
                  <div style={panelStyle}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                      <SectionTitle>{coachDetail.name}</SectionTitle>
                      <CoachStatusBadge status={coachDetail.status} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 20 }}>
                      <div>
                        <div style={labelStyle}>Email</div>
                        <div style={{ fontSize: 13 }}>{coachDetail.email || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Phone</div>
                        <div style={{ fontSize: 13 }}>{coachDetail.phone || "—"}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Active clients</div>
                        <div style={{ fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" }}>{coachDetail.activeClientCount}</div>
                      </div>
                      <div>
                        <div style={labelStyle}>Total clients</div>
                        <div style={{ fontSize: 13, fontFamily: "'IBM Plex Mono', monospace" }}>{coachDetail.clientCount}</div>
                      </div>
                    </div>

                    <div style={{ display: "flex", gap: 10 }}>
                      <button onClick={() => startEditCoach(coachDetail)} style={secondaryButtonStyle} disabled={coachDetailBusy}>
                        Edit
                      </button>
                      <button
                        onClick={() => deleteCoach(coachDetail.id, coachDetail.name)}
                        style={{ ...secondaryButtonStyle, border: `1px solid ${RED}`, color: RED }}
                        disabled={coachDetailBusy}
                      >
                        Remove
                      </button>
                      {coachDetail.status !== "invited" && (
                        <button onClick={() => toggleCoachStatus(coachDetail)} style={secondaryButtonStyle} disabled={coachDetailBusy}>
                          {coachDetail.status === "inactive" ? "Reactivate" : "Deactivate"}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  !coachDetailError && <div style={{ fontSize: 12, color: INK_SOFT }}>Coach not found.</div>
                )}
              </div>
            )}

            {view === "account" && accountScreenContent}
          </div>
        </div>
      )}

      {session && (roleId === 2 || roleId === 4) && (
        <NoteReminderAlerts
          userId={session.user.id}
          muted={reminderSoundMuted}
          refreshKey={reminderRefreshKey}
          onDueDismissed={markReminderDismissedLocally}
        />
      )}
    </div>
  );
}

const REMINDER_LEAD_MS = 60 * 60 * 1000;
const REMINDER_TICK_MS = 15 * 1000;
const REMINDER_REFETCH_MS = 5 * 60 * 1000;

// Watches the signed-in user's note reminders while the app is open and
// shows each one twice: 1 hour before reminder_at ("pre") and at it
// ("due"). Each pop-up is claimed with a conditional update (where
// <column> is null), so across tabs and devices only the first to claim it
// shows it. A reminder already past due shows only the due pop-up; one set
// less than an hour ahead (reminder_set_at) skips the pre pop-up. Nothing
// fires while the app is closed.
function NoteReminderAlerts({ userId, muted, refreshKey, onDueDismissed }) {
  const [popups, setPopups] = useState([]);
  const pendingRef = useRef([]);
  const claimingRef = useRef(new Set());
  const mutedRef = useRef(muted);
  const onDueDismissedRef = useRef(onDueDismissed);
  mutedRef.current = muted;
  onDueDismissedRef.current = onDueDismissed;

  useEffect(() => {
    let active = true;

    async function claim(note, kind) {
      const column = kind === "due" ? "due_reminder_shown_at" : "pre_reminder_shown_at";
      const { data, error } = await supabase
        .from("coach_notes")
        .update({ [column]: new Date().toISOString() })
        .eq("id", note.id)
        .eq("reminder_at", note.reminder_at)
        .eq("reminder_dismissed", false)
        .is(column, null)
        .select("id, title, content, reminder_at");
      if (error) throw error;
      return data && data.length > 0 ? data[0] : null;
    }

    async function evaluate() {
      const now = Date.now();
      const attempts = [];
      for (const note of pendingRef.current) {
        const dueMs = new Date(note.reminder_at).getTime();
        if (Number.isNaN(dueMs)) continue;
        const setMs = note.reminder_set_at ? new Date(note.reminder_set_at).getTime() : null;
        const wantsPre = setMs === null || dueMs - setMs >= REMINDER_LEAD_MS;

        let kind = null;
        if (now >= dueMs) kind = "due";
        else if (now >= dueMs - REMINDER_LEAD_MS && wantsPre && !note.pre_reminder_shown_at) kind = "pre";
        if (!kind) continue;

        // Includes reminder_at so a rescheduled reminder can fire again.
        const key = `${note.id}:${kind}:${note.reminder_at}`;
        if (claimingRef.current.has(key)) continue;
        claimingRef.current.add(key);
        attempts.push(
          claim(note, kind).then(
            (row) => {
              // Won or lost, this pop-up is settled for this note.
              if (kind === "due") pendingRef.current = pendingRef.current.filter((n) => n.id !== note.id);
              else note.pre_reminder_shown_at = note.pre_reminder_shown_at || new Date().toISOString();
              return row ? { key, noteId: row.id, kind, title: noteDisplayTitle(row), reminderAt: row.reminder_at } : null;
            },
            (err) => {
              // Network or server error: let the next tick retry.
              console.error("Couldn't claim note reminder:", err);
              claimingRef.current.delete(key);
              return null;
            }
          )
        );
      }
      if (attempts.length === 0) return;

      const won = (await Promise.all(attempts)).filter(Boolean);
      if (!active || won.length === 0) return;

      setPopups((prev) => {
        // A due pop-up replaces that note's pre pop-up if it's still open.
        const dueIds = new Set(won.filter((p) => p.kind === "due").map((p) => p.noteId));
        return [...won, ...prev.filter((p) => !(p.kind === "pre" && dueIds.has(p.noteId)))];
      });
      if (!mutedRef.current) playReminderChime();
      showSystemReminderNotification(won);
    }

    async function refetch() {
      const { data, error } = await supabase
        .from("coach_notes")
        .select("id, title, content, reminder_at, reminder_set_at, pre_reminder_shown_at, due_reminder_shown_at")
        .eq("user_id", userId)
        .eq("reminder_dismissed", false)
        .not("reminder_at", "is", null)
        .is("due_reminder_shown_at", null)
        .order("reminder_at", { ascending: true })
        .limit(200);
      if (!active) return;
      if (error) {
        console.error("Couldn't load note reminders:", error);
        return;
      }
      pendingRef.current = data || [];
      evaluate();
    }

    // Background tabs throttle timers (about once a minute in Chrome), so a
    // reminder can fire up to a minute late there; coming back to the tab
    // re-checks right away.
    function onVisible() {
      if (document.visibilityState === "visible") refetch();
    }

    refetch();
    const tick = setInterval(evaluate, REMINDER_TICK_MS);
    const refetchTimer = setInterval(refetch, REMINDER_REFETCH_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", refetch);
    return () => {
      active = false;
      clearInterval(tick);
      clearInterval(refetchTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", refetch);
    };
  }, [userId, refreshKey]);

  // Browsers only allow audio after the user has interacted with the page,
  // so unlock the audio context on the first click or key press.
  useEffect(() => {
    function unlock() {
      const ctx = getReminderAudioContext();
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    }
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  function close(popup) {
    setPopups((prev) => prev.filter((p) => p.key !== popup.key));
    if (popup.kind !== "due") return;
    // Closing the due pop-up dismisses the reminder (it leaves the Home card).
    supabase
      .from("coach_notes")
      .update({ reminder_dismissed: true })
      .eq("id", popup.noteId)
      .then(({ error }) => {
        if (error) console.error("Couldn't dismiss reminder:", error);
        else onDueDismissedRef.current(popup.noteId);
      });
  }

  if (popups.length === 0) return null;

  return (
    <div
      role="region"
      aria-label={t("reminders.region")}
      aria-live="assertive"
      style={{
        position: "fixed",
        insetInlineEnd: 16,
        bottom: 16,
        zIndex: 1100,
        width: "min(360px, calc(100vw - 32px))",
        maxHeight: "calc(100vh - 32px)",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      {popups.length > 1 && (
        <button onClick={() => popups.forEach(close)} style={{ ...secondaryButtonStyle, alignSelf: "flex-end", background: PANEL }}>
          {t("reminders.closeAll", { count: popups.length })}
        </button>
      )}
      {popups.map((popup) => {
        const due = popup.kind === "due";
        const at = new Date(popup.reminderAt);
        const time = at.toLocaleTimeString(intlLocale(), { hour: "numeric", minute: "2-digit" });
        const late = due && Date.now() - at.getTime() > 5 * 60 * 1000;
        return (
          <div
            key={popup.key}
            role="alert"
            style={{
              ...panelStyle,
              padding: "0.9rem 1rem",
              borderInlineStart: `3px solid ${due ? RED : AMBER}`,
              boxShadow: "0 6px 24px rgba(27, 36, 48, 0.18)",
              display: "flex",
              alignItems: "flex-start",
              gap: 10,
            }}
          >
            <Bell size={16} color={due ? RED : AMBER} style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: due ? RED : AMBER, marginBottom: 4 }}>
                {due
                  ? late
                    ? t("reminders.wasDue", { when: formatNoteTimestamp(popup.reminderAt) })
                    : t("reminders.dueNow", { time })
                  : t("reminders.inOneHour", { time })}
              </div>
              <div dir="auto" style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 600, color: INK, overflowWrap: "anywhere" }}>
                {popup.title}
              </div>
            </div>
            <button
              onClick={() => close(popup)}
              aria-label={t("reminders.closeFor", { title: popup.title })}
              title={t("common.close")}
              style={{ ...iconButtonStyle, border: `1px solid ${GRID}`, borderRadius: 4, padding: 4, color: INK_SOFT }}
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}

let reminderAudioContext = null;

function getReminderAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;
  if (!reminderAudioContext) {
    try {
      reminderAudioContext = new AudioCtx();
    } catch (err) {
      return null;
    }
  }
  return reminderAudioContext;
}

// A short, soft two-note chime generated with Web Audio (no audio file).
// If the browser hasn't allowed audio yet it stays silent; the pop-up
// shows either way.
function playReminderChime() {
  const ctx = getReminderAudioContext();
  if (!ctx) return;

  const play = () => {
    const start = ctx.currentTime + 0.02;
    [659.25, 880].forEach((freq, i) => {
      const t = start + i * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.12, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.95);
    });
  };

  if (ctx.state === "running") {
    play();
    return;
  }
  // A blocked resume() can stay pending until the next click; don't play a
  // stale chime then.
  const requestedAt = Date.now();
  ctx
    .resume()
    .then(() => {
      if (ctx.state === "running" && Date.now() - requestedAt < 2000) play();
    })
    .catch(() => {});
}

// Only when the tab is hidden and the user turned notifications on from the
// Notes screen; the in-app pop-up covers the visible case.
function showSystemReminderNotification(popups) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  if (document.visibilityState === "visible") return;

  const title =
    popups.length === 1
      ? popups[0].kind === "due"
        ? t("reminders.systemDue")
        : t("reminders.systemSoon")
      : t("reminders.systemCount", { count: popups.length });
  const body = popups.map((p) => p.title).join("\n");
  const options = { body, tag: "note-reminders", icon: "/icons/pwa-192x192.png" };

  const fallback = () => {
    try {
      const n = new Notification(title, options);
      n.onclick = () => window.focus();
    } catch (err) {
      console.error("Couldn't show notification:", err);
    }
  };

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .getRegistration()
      .then((reg) => (reg ? reg.showNotification(title, options) : fallback()))
      .catch(fallback);
  } else {
    fallback();
  }
}

// Left-hand nav used by the coach and owner layouts. An item's optional
// `badge` is an unread count shown next to its label.
function SidebarNav({ items, view, onSelect }) {
  return (
    <div style={{ width: 200, flexShrink: 0, display: "flex", flexDirection: "column", gap: 4 }}>
      {items.map((t) => (
        <button
          key={t.id}
          onClick={() => onSelect(t.id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            padding: "9px 12px",
            borderRadius: 4,
            border: `1px solid ${view === t.id ? TEAL : GRID}`,
            background: view === t.id ? TEAL_SOFT : PANEL,
            color: view === t.id ? TEAL : INK_SOFT,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            textAlign: "start",
          }}
        >
          <t.icon size={16} />
          {t.label}
          {t.badge > 0 && <UnreadBadge count={t.badge} />}
        </button>
      ))}
    </div>
  );
}

// Previous / "Page X of Y" / Next row under a paged grid (coach's Clients,
// owner's Users). `page` should already be clamped to 1..totalPages.
function Pagination({ page, totalPages, onPageChange }) {
  const atFirst = page <= 1;
  const atLast = page >= totalPages;
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10 }}>
      <button
        onClick={() => onPageChange(Math.max(1, page - 1))}
        disabled={atFirst}
        style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px", opacity: atFirst ? 0.5 : 1, cursor: atFirst ? "not-allowed" : "pointer" }}
      >
        {t("pagination.previous")}
      </button>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT }}>
        {t("pagination.pageOf", { page, total: totalPages })}
      </span>
      <button
        onClick={() => onPageChange(Math.min(totalPages, page + 1))}
        disabled={atLast}
        style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px", opacity: atLast ? 0.5 : 1, cursor: atLast ? "not-allowed" : "pointer" }}
      >
        {t("pagination.next")}
      </button>
    </div>
  );
}

function SectionTitle({ children }) {
  return (
    <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, marginBottom: 14, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.5 }}>
      {children}
    </div>
  );
}

// A coach Home dashboard card. `state` is { status, data, error }; children
// is a render function called with `data` once the card has loaded.
// "<Role> created" modal with the email + temp password returned by
// create-user. Shared by the coach's Add client and the owner's New coach.
function CreatedCredentialsModal({ roleLabel, credentials, onDone }) {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(27, 36, 48, 0.5)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 20,
        zIndex: 1000,
      }}
    >
      <div style={{ ...panelStyle, maxWidth: 420, width: "100%" }}>
        <SectionTitle>{roleLabel} created</SectionTitle>
        <div style={{ fontSize: 13, marginBottom: 12 }}>
          {roleLabel} created — share these login details with them:
        </div>
        <div
          style={{
            fontFamily: "'IBM Plex Mono', monospace",
            fontSize: 13,
            background: PAPER,
            border: `1px solid ${GRID}`,
            borderRadius: 4,
            padding: "10px 12px",
            marginBottom: 10,
            lineHeight: 1.8,
          }}
        >
          <div>Email: {credentials.email}</div>
          <div>Temp password: {credentials.tempPassword}</div>
        </div>
        <div style={{ fontSize: 11.5, color: INK_SOFT, marginBottom: 16 }}>
          They'll need to change this password after logging in.
        </div>
        <button onClick={onDone} style={primaryButtonStyle}>
          Done
        </button>
      </div>
    </div>
  );
}

// Owner's Users coach grid, styled like the coach's Clients grid. `state` is
// the loadOwnerCoaches { status, data, error }; `rows` is the filtered,
// paged slice of state.data to show.
function OwnerCoachList({ state, rows, emptyText, noMatchText, onViewDetails }) {
  if (state.status === "error") {
    return (
      <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
        {state.error}
      </div>
    );
  }
  if (!state.data) {
    return <div style={{ fontSize: 12, color: INK_SOFT }}>Loading coaches…</div>;
  }
  if (state.data.length === 0) {
    return (
      <div style={{ ...panelStyle, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: INK_SOFT }}>{emptyText}</div>
      </div>
    );
  }
  if (rows.length === 0) {
    return (
      <div style={{ ...panelStyle, textAlign: "center" }}>
        <div style={{ fontSize: 13, color: INK_SOFT }}>{noMatchText}</div>
      </div>
    );
  }
  return (
    <div style={{ ...panelStyle, padding: 0, overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <th style={thStyle}>Coach name</th>
            <th style={thStyle}>Status</th>
            <th style={thStyle}>Active clients</th>
            <th style={thStyle}></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <tr key={c.id} style={{ borderTop: `1px solid ${GRID}` }}>
              <td style={tdStyle}>{c.name}</td>
              <td style={tdStyle}>
                <CoachStatusBadge status={c.status} />
              </td>
              <td style={{ ...tdStyle, fontFamily: "'IBM Plex Mono', monospace" }}>{c.clientCount}</td>
              <td style={tdStyle}>
                <button onClick={() => onViewDetails(c.id)} style={secondaryButtonStyle}>
                  View details
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HomeCard({ title, accent, state, children }) {
  return (
    <div style={{ ...panelStyle, borderInlineStart: `3px solid ${accent}` }}>
      <SectionTitle>{title}</SectionTitle>
      {state.status === "error" ? (
        <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{state.error}</div>
      ) : state.data == null ? (
        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading…</div>
      ) : (
        children(state.data)
      )}
    </div>
  );
}

function HomeEmptyState({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12.5, color: INK_SOFT }}>
      <Check size={14} color={GREEN} />
      {children}
    </div>
  );
}

function HomeRow({ children }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: `1px solid ${GRID}` }}>{children}</div>
  );
}

function ClientAvatar({ name, url, size = 28 }) {
  if (url) {
    return <img src={url} alt="" style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", border: `1px solid ${GRID}`, flexShrink: 0 }} />;
  }

  const initials = (name || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: TEAL_SOFT,
        color: TEAL,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 11,
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {initials || "?"}
    </div>
  );
}

function formatRelativeTime(isoString) {
  if (!isoString) return "";
  const then = new Date(isoString).getTime();
  if (Number.isNaN(then)) return "";

  const minutes = Math.floor((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(isoString).toLocaleDateString([], { month: "short", day: "numeric" });
}

const MEAL_ICONS = {
  Breakfast: Coffee,
  "Before training": Dumbbell,
  Lunch: Utensils,
  "After training": Zap,
  Dinner: Moon,
  Snack: Apple,
};

// Coach's read-only view of one client's meal_logs for a single day, plus a
// per-meal breakdown chart and a 7-day trend against the calorie target.
function BmiBadge({ bmiInfo }) {
  const meta = STATUS_META[bmiInfo.status];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "baseline",
        gap: 6,
        padding: "4px 9px",
        background: meta.soft,
        color: meta.color,
        borderRadius: 4,
        fontFamily: "'Space Grotesk', sans-serif",
        fontSize: 11.5,
        fontWeight: 700,
        whiteSpace: "nowrap",
      }}
    >
      {bmiInfo.category}
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontWeight: 400 }}>· BMI {bmiInfo.bmi.toFixed(1)}</span>
    </span>
  );
}

function ProgressPhotoThumb({ photo, width, onOpen }) {
  const frame = { width, aspectRatio: "3 / 4", borderRadius: 4, border: `1px solid ${GRID}`, flexShrink: 0, display: "block" };
  if (!photo || !photo.url) {
    return (
      <div style={{ ...frame, background: PAPER, display: "flex", alignItems: "center", justifyContent: "center", color: INK_SOFT }}>
        <Camera size={22} strokeWidth={1.75} aria-label={photo ? "Photo unavailable" : "No progress photo yet"} />
      </div>
    );
  }
  return (
    <button onClick={() => onOpen(photo)} style={{ ...frame, padding: 0, overflow: "hidden", cursor: "zoom-in", background: PAPER }} aria-label={`Open progress photo from ${photo.takenAt}`}>
      <img src={photo.url} alt={`Progress photo from ${photo.takenAt}`} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
    </button>
  );
}

// Coach's Client Details "Latest check-in" card. Weight/BMI come from
// resolveCurrentWeight() and the measurements grid from
// resolveLatestMeasurements(); the two can be different check-ins. Dates
// are shown only in the History screen.
function LatestCheckInCard({ currentWeight, bmiInfo, latestMeasurementsRow, latestPhoto, onOpenHistory, onOpenPhoto }) {
  const captionStyle = { fontSize: 11, color: INK_SOFT, marginTop: 6 };

  const weightCaptionParts = [];
  if (currentWeight && !currentWeight.measuredAt) weightCaptionParts.push("Starting weight");
  if (currentWeight && !bmiInfo) weightCaptionParts.push("BMI unavailable (height not set)");
  const weightCaption = weightCaptionParts.join(" · ");

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8 }}>
        <div style={{ ...labelStyle, marginBottom: 0 }}>Latest check-in</div>
        <button onClick={onOpenHistory} style={{ ...secondaryButtonStyle, fontSize: 11, padding: "5px 10px" }}>
          <Clock size={12} />
          History
        </button>
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
        <ProgressPhotoThumb photo={latestPhoto} width={120} onOpen={onOpenPhoto} />

        <div style={{ flex: "1 1 220px", minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            {currentWeight ? (
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 30, fontWeight: 700, lineHeight: 1 }}>
                {currentWeight.weightKg}
                <span style={{ fontSize: 14, fontWeight: 600, color: INK_SOFT, marginInlineStart: 4 }}>kg</span>
              </span>
            ) : (
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 16, fontWeight: 600, color: INK_SOFT }}>Weight not recorded</span>
            )}
            {bmiInfo && <BmiBadge bmiInfo={bmiInfo} />}
          </div>
          {weightCaption && <div style={captionStyle}>{weightCaption}</div>}

          {latestMeasurementsRow ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 10, marginTop: 12 }}>
              {MEASUREMENT_FIELDS.map((f) => (
                <div key={f.key}>
                  <div style={{ ...labelStyle, marginBottom: 2 }}>{f.label}</div>
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5 }}>
                    {latestMeasurementsRow[f.key] !== null && latestMeasurementsRow[f.key] !== undefined
                      ? `${latestMeasurementsRow[f.key]} cm`
                      : "—"}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ fontSize: 12, color: INK_SOFT, marginTop: 12 }}>No measurements recorded</div>
          )}
        </div>
      </div>
    </div>
  );
}

const HISTORY_MEASUREMENT_COLUMNS = ["waist", "chest", "abdomen", "neck", "shoulder", "thighs"].map((key) =>
  MEASUREMENT_FIELDS.find((f) => f.key === key)
);

// Coach's full-screen check-in History: every body_measurements row as a
// table, then progress photos grouped by date. The two are independent.
function CoachCheckInHistory({ clientName, onBack, state, onOpenPhoto }) {
  const cell = (v, unit) => (v !== null && v !== undefined ? `${v}${unit}` : "");

  let body;
  if (state.status === "loading") {
    body = <div style={{ fontSize: 12, color: INK_SOFT }}>Loading check-in history…</div>;
  } else if (state.status === "error") {
    body = <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{state.error}</div>;
  } else {
    const { heightCm, measurements, photoGroups } = state.data;
    body = (
      <>
        <div style={panelStyle}>
          <SectionTitle>Measurements &amp; weight</SectionTitle>
          {measurements.length === 0 ? (
            <div style={{ fontSize: 12, color: INK_SOFT }}>No check-ins logged yet.</div>
          ) : (
            <div style={{ border: `1px solid ${GRID}`, borderRadius: 4, overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12, whiteSpace: "nowrap" }}>
                <thead>
                  <tr style={{ background: TEAL_SOFT }}>
                    <th style={thStyle}>Date</th>
                    <th style={thStyle}>Weight</th>
                    <th style={thStyle}>BMI</th>
                    {HISTORY_MEASUREMENT_COLUMNS.map((f) => (
                      <th key={f.key} style={thStyle}>{f.label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {measurements.map((m, i) => {
                    const bmi = m.weight_kg !== null && m.weight_kg !== undefined ? computeBMI({ weightKg: m.weight_kg, heightCm }) : null;
                    const isBaseline = i === measurements.length - 1;
                    return (
                      <tr key={m.id} style={{ borderTop: `1px solid ${GRID}` }}>
                        <td style={tdStyle}>
                          {String(m.measured_at).slice(0, 10)}
                          {isBaseline && (
                            <span style={{ marginInlineStart: 6, fontSize: 10, color: INK_SOFT, textTransform: "uppercase", letterSpacing: 0.4 }}>baseline</span>
                          )}
                        </td>
                        <td style={tdStyle}>{cell(m.weight_kg, " kg")}</td>
                        <td style={tdStyle}>{bmi ? bmi.bmi.toFixed(1) : ""}</td>
                        {HISTORY_MEASUREMENT_COLUMNS.map((f) => (
                          <td key={f.key} style={tdStyle}>{cell(m[f.key], " cm")}</td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div style={panelStyle}>
          <SectionTitle>Progress photos</SectionTitle>
          {photoGroups.length === 0 ? (
            <div style={{ fontSize: 12, color: INK_SOFT }}>No progress photos yet.</div>
          ) : (
            <div style={{ display: "grid", gap: 16 }}>
              {photoGroups.map((g) => (
                <div key={g.date}>
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11.5, color: INK_SOFT, marginBottom: 6 }}>
                    {g.date} · {g.photos.length} photo{g.photos.length === 1 ? "" : "s"}
                  </div>
                  <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
                    {g.photos.map((ph) => (
                      <ProgressPhotoThumb key={ph.id} photo={ph} width={96} onOpen={onOpenPhoto} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div>
        <button onClick={onBack} style={{ ...linkButtonStyle, marginBottom: 4 }}>
          ← Back to client details
        </button>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700 }}>{clientName}</div>
      </div>
      {body}
    </div>
  );
}

function PhotoLightbox({ photo, onClose }) {
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={onClose}
      role="dialog"
      aria-label={`Progress photo from ${photo.takenAt}`}
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(10, 14, 20, 0.88)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16, gap: 10 }}
    >
      <button
        onClick={onClose}
        aria-label="Close photo"
        style={{ position: "absolute", top: 12, insetInlineEnd: 12, border: "none", background: "transparent", color: "#fff", cursor: "pointer", padding: 6 }}
      >
        <X size={22} />
      </button>
      <img src={photo.url} alt={`Progress photo from ${photo.takenAt}`} style={{ maxWidth: "100%", maxHeight: "calc(100% - 40px)", objectFit: "contain", borderRadius: 4 }} />
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "#fff" }}>{photo.takenAt}</div>
    </div>
  );
}

function CoachMealLog({ clientName, date, onDateChange, onBack, day, trend }) {
  const today = todayStr();
  const target = (day.data && day.data.target) || 0;

  const mealSections = useMemo(() => {
    if (!day.data) return [];
    const entries = day.data.entries;
    const sections = MEALS.map((meal) => {
      const mealEntries = entries.filter((e) => e.meal === meal);
      return { meal, entries: mealEntries, subtotal: sumCalories(mealEntries) };
    });
    // Anything logged under a legacy / unexpected meal value still counts
    // toward the day total, so surface it rather than silently dropping it.
    const otherEntries = entries.filter((e) => !MEALS.includes(e.meal));
    if (otherEntries.length > 0) {
      sections.push({ meal: "Other", entries: otherEntries, subtotal: sumCalories(otherEntries) });
    }
    return sections;
  }, [day.data]);

  const dayTotal = day.data ? sumCalories(day.data.entries) : 0;
  const status = statusFor(dayTotal, target);
  const percentOfTarget = target > 0 ? Math.round((dayTotal / target) * 100) : null;

  const maxMealSubtotal = Math.max(1, ...mealSections.map((s) => s.subtotal));
  const trendMaxScale = trend.data ? Math.max(target, ...trend.data.map((d) => d.actualTotal), 1) * 1.1 : 1;

  const monoSmall = { fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: INK_SOFT };
  const errorBox = (message) => (
    <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{message}</div>
  );

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <button onClick={onBack} style={{ ...linkButtonStyle, marginBottom: 4 }}>
            ← Back to client details
          </button>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 18, fontWeight: 700 }}>{clientName}</div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            onClick={() => onDateChange(addDaysStr(date, -1))}
            aria-label="Previous day"
            style={{ ...secondaryButtonStyle, padding: "6px 8px" }}
          >
            <ChevronLeft size={14} />
          </button>
          <input
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && onDateChange(e.target.value)}
            style={{ ...inputStyle, marginBottom: 0, width: 160 }}
          />
          <button
            onClick={() => onDateChange(addDaysStr(date, 1))}
            disabled={date >= today}
            aria-label="Next day"
            style={{ ...secondaryButtonStyle, padding: "6px 8px", opacity: date >= today ? 0.5 : 1, cursor: date >= today ? "not-allowed" : "pointer" }}
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {day.status === "error" ? (
        errorBox(day.error)
      ) : !day.data ? (
        <div style={{ fontSize: 12, color: INK_SOFT }}>Loading meals…</div>
      ) : (
        <>
          <div style={{ ...panelStyle, borderInlineStart: `3px solid ${target > 0 ? STATUS_META[status].color : GRID}` }}>
            <SectionTitle>Day total</SectionTitle>
            <div style={{ display: "flex", alignItems: "baseline", flexWrap: "wrap", gap: 12 }}>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 32, fontWeight: 600, color: INK }}>
                {dayTotal}
                <span style={{ fontSize: 16, color: INK_SOFT }}> / {target > 0 ? `${target} kcal` : "no target set"}</span>
              </span>
              {percentOfTarget !== null && (
                <span
                  style={{
                    padding: "4px 10px",
                    borderRadius: 999,
                    background: STATUS_META[status].soft,
                    color: STATUS_META[status].color,
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: 12,
                    fontWeight: 700,
                  }}
                >
                  {percentOfTarget}% of target
                </span>
              )}
            </div>
            <div style={{ fontSize: 11, color: INK_SOFT, marginTop: 10 }}>
              Green means within {TOLERANCE * 100}% of target. Red means over. Amber means under.
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            <div style={panelStyle}>
              <SectionTitle>Calories by meal</SectionTitle>
              <div style={{ display: "grid", gap: 8 }}>
                {mealSections.map((s) => (
                  <div key={s.meal} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ width: 104, flexShrink: 0, fontSize: 12, color: INK, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      {s.meal}
                    </span>
                    <div style={{ flex: 1, height: 14, background: PAPER, borderRadius: 3, overflow: "hidden" }}>
                      <div
                        title={`${s.meal}: ${s.subtotal} kcal`}
                        style={{ width: `${(s.subtotal / maxMealSubtotal) * 100}%`, height: "100%", background: TEAL, borderRadius: 3 }}
                      />
                    </div>
                    <span style={{ ...monoSmall, width: 64, textAlign: "end", flexShrink: 0, color: INK }}>{s.subtotal} kcal</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={panelStyle}>
              <SectionTitle>7-day trend vs target</SectionTitle>
              {trend.status === "error" ? (
                errorBox(trend.error)
              ) : !trend.data ? (
                <div style={{ fontSize: 12, color: INK_SOFT }}>Loading trend…</div>
              ) : (
                <div dir="ltr">
                  <div style={{ position: "relative", height: 150 }}>
                    {target > 0 && (
                      <>
                        <div
                          style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            top: `${100 - (target / trendMaxScale) * 100}%`,
                            borderTop: `2px dashed ${INK_SOFT}`,
                          }}
                        />
                        <span
                          style={{
                            position: "absolute",
                            top: `${100 - (target / trendMaxScale) * 100}%`,
                            left: 0,
                            transform: "translateY(-100%)",
                            ...monoSmall,
                            fontSize: 10,
                            background: PANEL,
                            padding: "0 4px 2px 0",
                          }}
                        >
                          {target} kcal
                        </span>
                      </>
                    )}
                    <div style={{ display: "flex", alignItems: "flex-end", height: "100%", gap: 6 }}>
                      {trend.data.map((d) => (
                        <button
                          key={d.date}
                          onClick={() => onDateChange(d.date)}
                          title={d.hasEntries ? `${d.date}: ${d.actualTotal} kcal` : `${d.date}: not logged`}
                          style={{
                            flex: 1,
                            height: "100%",
                            display: "flex",
                            alignItems: "flex-end",
                            justifyContent: "center",
                            border: "none",
                            background: "transparent",
                            padding: 0,
                            cursor: "pointer",
                          }}
                        >
                          {d.hasEntries ? (
                            <div
                              style={{
                                width: "70%",
                                height: `${Math.max((d.actualTotal / trendMaxScale) * 100, 2)}%`,
                                background: STATUS_META[statusFor(d.actualTotal, target)].color,
                                borderRadius: "3px 3px 0 0",
                                outline: d.date === date ? `2px solid ${INK}` : "none",
                                outlineOffset: 1,
                              }}
                            />
                          ) : (
                            <div style={{ width: "70%", height: 10, border: `1px dashed ${GRID}`, borderRadius: 2 }} />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6, marginTop: 6 }}>
                    {trend.data.map((d) => (
                      <div
                        key={d.date}
                        style={{ ...monoSmall, fontSize: 9.5, flex: 1, textAlign: "center", fontWeight: d.date === date ? 700 : 400, color: d.date === date ? INK : INK_SOFT }}
                      >
                        {shortDayLabel(d.date)}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: "grid", gap: 12 }}>
            {mealSections.map((s) => {
              const MealIcon = MEAL_ICONS[s.meal] || Utensils;
              return (
                <div key={s.meal} style={panelStyle}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: s.entries.length > 0 ? 10 : 0 }}>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 6,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: TEAL_SOFT,
                        color: TEAL,
                        fontFamily: "'Space Grotesk', sans-serif",
                        fontSize: 12,
                        fontWeight: 700,
                      }}
                    >
                      <MealIcon size={13} />
                      {s.meal}
                    </span>
                    {s.entries.length > 0 ? (
                      <span style={{ ...monoSmall, color: INK }}>{s.subtotal} kcal</span>
                    ) : (
                      <span style={{ ...monoSmall, fontStyle: "italic" }}>not logged yet</span>
                    )}
                  </div>
                  {s.entries.map((e) => (
                    <div
                      key={e.id}
                      style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "6px 0", borderTop: `1px solid ${GRID}` }}
                    >
                      <span style={{ fontSize: 13 }}>{e.name}</span>
                      <span style={{ ...monoSmall, whiteSpace: "nowrap" }}>
                        {e.grams ? `${e.grams} g · ` : ""}
                        <span style={{ color: INK }}>{e.calories || 0} kcal</span>
                      </span>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

const REMINDER_WINDOW_MS = 48 * 60 * 60 * 1000;
const HOME_REMINDERS_SHOWN = 5;

// "YYYY-MM-DDTHH:MM" in local time, the format <input type="datetime-local"> expects.
function toDateTimeLocalValue(d) {
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${localDateStr(d)}T${hh}:${mm}`;
}

function noteDisplayTitle(note) {
  if (note.title && note.title.trim()) return note.title.trim();
  const firstLine = (note.content || "").trim().split("\n")[0];
  return firstLine.length > 40 ? `${firstLine.slice(0, 40)}…` : firstLine || t("notes.untitled");
}

function isActiveReminder(note) {
  return !!note.reminder_at && !note.reminder_dismissed;
}

// "Overdue", "Today 3:00 PM", "Tomorrow 9:00 AM", or "Sat 9:00 AM" /
// "Oct 3, 9:00 AM" further out.
function formatReminderLabel(isoString) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  if (d.getTime() < Date.now()) return "Overdue";

  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const dayDiff = daysBetweenStr(todayStr(), localDateStr(d));
  if (dayDiff === 0) return `Today ${time}`;
  if (dayDiff === 1) return `Tomorrow ${time}`;
  if (dayDiff < 7) return `${d.toLocaleDateString([], { weekday: "short" })} ${time}`;
  return `${d.toLocaleDateString([], { month: "short", day: "numeric" })}, ${time}`;
}

function reminderColor(isoString) {
  const ms = new Date(isoString).getTime() - Date.now();
  if (ms < 0) return RED;
  if (ms <= REMINDER_WINDOW_MS) return AMBER;
  return TEAL;
}

function formatNoteTimestamp(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(intlLocale(), { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function formatChatTime(isoString) {
  if (!isoString) return "";
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "";

  const isToday = d.toDateString() === new Date().toDateString();
  const time = d.toLocaleTimeString(intlLocale(), { hour: "2-digit", minute: "2-digit" });
  return isToday ? time : `${d.toLocaleDateString(intlLocale(), { month: "short", day: "numeric" })} ${time}`;
}

const CHAT_INPUT_MIN_HEIGHT = 38;
const CHAT_INPUT_MAX_HEIGHT = 110; // ~4-5 lines before internal scrolling kicks in

// Conversation list on the left, the open thread on the right. Used by the
// coach (owner + clients) and owner (coaches) Chat screens.
function ChatLayout({ peers, selectedId, onSelect, unreadById, emptyLabel, children }) {
  return (
    <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
      <div
        style={{
          width: 220,
          flexShrink: 0,
          display: "flex",
          flexDirection: "column",
          gap: 4,
          maxHeight: 480,
          overflowY: "auto",
        }}
      >
        {peers.map((p) => {
          const unread = unreadById[p.id] || 0;
          const selected = selectedId === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onSelect(p.id)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "9px 12px",
                borderRadius: 4,
                border: `1px solid ${selected ? TEAL : GRID}`,
                background: selected ? TEAL_SOFT : PANEL,
                color: selected ? TEAL : INK,
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
                textAlign: "start",
              }}
            >
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p.name}</span>
              {p.tag && (
                <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: INK_SOFT, textTransform: "uppercase" }}>{p.tag}</span>
              )}
              {unread > 0 && <UnreadBadge count={unread} />}
            </button>
          );
        })}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>{children || <div style={{ fontSize: 12, color: INK_SOFT }}>{emptyLabel}</div>}</div>
    </div>
  );
}

function ChatThread({ messages, loading, error, currentUserId, headerLabel, input, onInputChange, onSend, sending, sendError }) {
  const scrollRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, CHAT_INPUT_MAX_HEIGHT) + "px";
  }, [input]);

  function handleSubmit(e) {
    e.preventDefault();
    onSend();
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!sending && input.trim()) {
        onSend();
      }
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: 480 }}>
      {headerLabel && (
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 700, marginBottom: 10, color: INK }}>
          {headerLabel}
        </div>
      )}

      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflowY: "auto",
          border: `1px solid ${GRID}`,
          borderRadius: 6,
          padding: 12,
          background: PAPER,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          marginBottom: 10,
        }}
      >
        {loading ? (
          <div style={{ fontSize: 12, color: INK_SOFT }}>{t("chat.loading")}</div>
        ) : error ? (
          <div style={{ padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>{error}</div>
        ) : messages.length === 0 ? (
          <div style={{ fontSize: 12, color: INK_SOFT }}>{t("chat.empty")}</div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === currentUserId;
            return (
              <div key={m.id} style={{ display: "flex", justifyContent: isMine ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "70%",
                    padding: "8px 12px",
                    borderRadius: 10,
                    background: isMine ? TEAL : PANEL,
                    color: isMine ? "#FFFFFF" : INK,
                    border: isMine ? "none" : `1px solid ${GRID}`,
                    fontFamily: "'Space Grotesk', sans-serif",
                    fontSize: 13,
                  }}
                >
                  <div dir="auto" style={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>{m.body}</div>
                  <div
                    style={{
                      marginTop: 4,
                      fontFamily: "'IBM Plex Mono', monospace",
                      fontSize: 9.5,
                      opacity: 0.75,
                      textAlign: "end",
                    }}
                  >
                    {formatChatTime(m.created_at)}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {sendError && (
        <div style={{ marginBottom: 8, padding: "8px 10px", background: RED_SOFT, color: RED, borderRadius: 4, fontSize: 12 }}>
          {sendError}
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, alignItems: "flex-end" }}>
        <textarea
          ref={textareaRef}
          placeholder={t("chat.placeholder")}
          value={input}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          style={{
            ...inputStyle,
            flex: 1,
            marginBottom: 0,
            resize: "none",
            minHeight: CHAT_INPUT_MIN_HEIGHT,
            maxHeight: CHAT_INPUT_MAX_HEIGHT,
            overflowY: "auto",
            lineHeight: 1.4,
          }}
        />
        <button type="submit" style={{ ...primaryButtonStyle, width: "auto" }} disabled={sending || !input.trim()}>
          <Send size={14} strokeWidth={2.5} style={mirrorInRTL()} /> {sending ? t("chat.sending") : t("common.send")}
        </button>
      </form>
    </div>
  );
}

const panelStyle = {
  background: PANEL,
  border: `1px solid ${GRID}`,
  borderRadius: 6,
  padding: "1.25rem",
  alignSelf: "start",
};

const labelStyle = {
  display: "block",
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 10,
  color: INK_SOFT,
  textTransform: "uppercase",
  letterSpacing: 0.5,
  marginBottom: 5,
};

const inputStyle = {
  width: "100%",
  boxSizing: "border-box",
  padding: "8px 10px",
  marginBottom: 14,
  border: `1px solid ${GRID}`,
  borderRadius: 4,
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 13,
  color: INK,
  background: PAPER,
};

const smallInputStyle = {
  ...inputStyle,
  marginBottom: 0,
  padding: "7px 8px",
  fontSize: 12,
};

function toggleStyle(active) {
  return {
    padding: "7px 10px",
    borderRadius: 4,
    border: `1px solid ${active ? TEAL : GRID}`,
    background: active ? TEAL_SOFT : PANEL,
    color: active ? TEAL : INK_SOFT,
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: 12,
    fontWeight: 600,
    cursor: "pointer",
  };
}

const primaryButtonStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  padding: "9px 14px",
  borderRadius: 4,
  border: `1px solid ${TEAL}`,
  background: TEAL,
  color: "#FFFFFF",
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: 13,
  fontWeight: 600,
  cursor: "pointer",
};

const secondaryButtonStyle = {
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: 6,
  padding: "8px 12px",
  borderRadius: 4,
  border: `1px solid ${GRID}`,
  background: PANEL,
  color: INK,
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: 12,
  fontWeight: 600,
  cursor: "pointer",
};

const linkButtonStyle = {
  border: "none",
  background: "transparent",
  color: TEAL,
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: 12.5,
  fontWeight: 600,
  cursor: "pointer",
  padding: 0,
  flexShrink: 0,
};

const homeRowNameStyle = {
  fontFamily: "'Space Grotesk', sans-serif",
  fontSize: 13,
  fontWeight: 600,
  color: INK,
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
};

const homeCountStyle = {
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 28,
  fontWeight: 600,
  color: INK,
};

const homeCountLabelStyle = {
  fontSize: 12.5,
  color: INK_SOFT,
};

const iconButtonStyle = {
  border: "none",
  background: "transparent",
  color: INK_SOFT,
  cursor: "pointer",
  padding: 4,
};

const disabledActionButtonStyle = {
  background: "#ECEDE7",
  border: `1px solid ${GRID}`,
  color: "#9BA096",
  cursor: "not-allowed",
  opacity: 0.7,
};

function planActionButtonStyle(baseStyle, isDisabled) {
  return isDisabled ? { ...baseStyle, ...disabledActionButtonStyle } : baseStyle;
}

const foodRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "8px 0",
  borderBottom: `1px solid ${GRID}`,
};

const thStyle = {
  textAlign: "start",
  padding: "8px 10px",
  fontFamily: "'IBM Plex Mono', monospace",
  fontSize: 10.5,
  color: TEAL,
  textTransform: "uppercase",
  letterSpacing: 0.4,
};

const tdStyle = {
  padding: "7px 10px",
  fontFamily: "'IBM Plex Mono', monospace",
  color: INK,
};
