const KEY = "elise_weekly_plan_records_v1";
const MAX_WEEKS = 12;

const read = () => {
  try {
    const raw = localStorage.getItem(KEY);
    const data = raw ? JSON.parse(raw) : [];
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
};

const write = (records) => {
  try {
    localStorage.setItem(KEY, JSON.stringify(records));
  } catch (_) {}
};

const pad = (n) => String(n).padStart(2, "0");

export const getWeekKey = (date = new Date()) => {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 4 - day);
  const yearStart = new Date(d.getFullYear(), 0, 1);
  const week = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
  return `${d.getFullYear()}-W${pad(week)}`;
};

const trimHistory = (records) => {
  const weeks = [...new Set(records.map((item) => item.weekKey).filter(Boolean))]
    .sort()
    .slice(-MAX_WEEKS);
  return records.filter((item) => weeks.includes(item.weekKey));
};

export const getWeeklyRecords = () => read();

export const getCurrentWeekRecords = (plan) => {
  const weekKey = getWeekKey();
  const records = read();
  const existing = new Map(records.filter((item) => item.weekKey === weekKey).map((item) => [item.activityId, item]));
  let changed = false;
  const current = plan.map((activity) => {
    const saved = existing.get(activity.id);
    if (saved) return saved;
    changed = true;
    return {
      id: `${weekKey}:${activity.id}`,
      weekKey,
      activityId: activity.id,
      activityTitle: activity.title,
      status: "planned",
      attemptedAt: null,
      updatedAt: new Date().toISOString(),
    };
  });
  if (changed) write(trimHistory([...records.filter((item) => item.weekKey !== weekKey), ...current]));
  return current;
};

export const saveWeeklyRecords = (records) => {
  const safe = Array.isArray(records) ? records : [];
  write(trimHistory(safe));
};

export const updateWeeklyRecord = (records, activity, status) => {
  const weekKey = getWeekKey();
  const now = new Date().toISOString();
  const next = records.map((record) => record.activityId === activity.id
    ? {
        ...record,
        activityTitle: activity.title,
        status,
        attemptedAt: status === "planned" || status === "skipped" ? record.attemptedAt : (record.attemptedAt || now),
        updatedAt: now,
      }
    : record
  );
  if (!next.some((record) => record.activityId === activity.id)) {
    next.push({
      id: `${weekKey}:${activity.id}`,
      weekKey,
      activityId: activity.id,
      activityTitle: activity.title,
      status,
      attemptedAt: status === "attempted" || status === "repeated" ? now : null,
      updatedAt: now,
    });
  }
  return next;
};

export const WEEKLY_RECORD_STATUS = {
  planned: { label: "Planned", color: "#EAE3D9" },
  attempted: { label: "Tried", color: "#A1BCE3" },
  repeated: { label: "Did it again", color: "#9CBFA7" },
  skipped: { label: "Skipped", color: "#F2CA7E" },
};
