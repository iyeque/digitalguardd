import { useEffect, useMemo, useRef, useState } from "react";
import { Layout } from "@/components/elise/Layout";
import {
  MILESTONES,
  MILESTONE_CATEGORIES,
  STATUS_LABELS,
  STATUS_COLORS,
  DEFAULT_MILESTONES,
} from "@/lib/milestones-data";
import {
  getMilestones,
  saveMilestones,
  getChildAgeMonths,
  setChildAgeMonths,
  imageFileToBase64,
  getObservations,
  saveObservations,
} from "@/lib/milestones";
import { OBSERVATION_STATUSES } from "@/lib/curriculum-data";
import { AGE_BANDS, getPlanForAge } from "@/lib/curriculum-plan";
import { getCurrentWeekRecords, saveWeeklyRecords, updateWeeklyRecord, WEEKLY_RECORD_STATUS } from "@/lib/weekly-records";
import { runSync } from "@/lib/sync";
import { speak } from "@/lib/speech";
import { trackOpen } from "@/lib/tracking";
import { getSettings } from "@/lib/voice-settings";
import {
  Camera, Upload, Trash2, CloudUpload, CloudDownload,
  CalendarDays, ChevronRight, Sparkles
} from "lucide-react";

const CATEGORY_ORDER = [
  "communicationLanguage", "personalSocial", "physicalDevelopment", "literacy",
  "mathematics", "understandingWorld", "expressiveArts", "lifeSkills",
  "grossMotor", "fineMotor", "cognitive", "emotional",
];
const STATUS_KEYS = ["not-yet", "in-progress", "mastered"];

function ageLabel(months) {
  const y = Math.floor(months / 12);
  const m = months % 12;
  if (y === 0) return `${m}m`;
  if (m === 0) return `${y}y`;
  return `${y}y ${m}m`;
}

export default function Milestones() {
  const childName = getSettings().childName || "Elise";
  const [ms, setMs] = useState(() => getMilestones());
  const [age, setAge] = useState(() => getChildAgeMonths());
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);
  const [activeCat, setActiveCat] = useState(CATEGORY_ORDER[0]);
  const [observations, setObservations] = useState(() => getObservations());
  const [observationTarget, setObservationTarget] = useState("");
  const [observationStatus, setObservationStatus] = useState("noticed");
  const [observationNote, setObservationNote] = useState("");
  const [weeklyRecords, setWeeklyRecords] = useState([]);
  const photoRefs = useRef({});

  useEffect(() => { trackOpen("milestones"); }, []);

  const categorized = useMemo(() => {
    const map = {};
    for (const cat of MILESTONE_CATEGORIES) map[cat.id] = [];
    for (const m of MILESTONES) {
      if (map[m.category]) map[m.category].push(m);
    }
    return map;
  }, []);

  const stats = useMemo(() => {
    const relevant = MILESTONES.filter(
      (m) => age >= m.ageMin - 3 && age <= m.ageMax + 6
    );
    const mastered = relevant.filter((m) => ms[m.id]?.status === "mastered").length;
    return { total: relevant.length, mastered };
  }, [ms, age]);

  const weeklyPlan = useMemo(() => getPlanForAge(age), [age]);
  const ageBand = AGE_BANDS.find((band) => age >= band.minMonths && age <= band.maxMonths) || AGE_BANDS[0];
  const currentWeekRecords = useMemo(() => getCurrentWeekRecords(weeklyPlan), [weeklyPlan]);
  const recordsByActivity = useMemo(() => new Map(weeklyRecords.map((record) => [record.activityId, record])), [weeklyRecords]);
  const weekSummary = useMemo(() => ({
    tried: weeklyRecords.filter((record) => record.status === "attempted" || record.status === "repeated").length,
    skipped: weeklyRecords.filter((record) => record.status === "skipped").length,
  }), [weeklyRecords]);

  useEffect(() => {
    setMs(getMilestones());
    setWeeklyRecords(currentWeekRecords);
  }, [currentWeekRecords]);

  const update = (id, patch) => {
    const next = { ...ms, [id]: { ...(ms[id] || {}), ...patch } };
    setMs(next);
    saveMilestones(next);
  };

  const onStatus = (id, status) => {
    const entry = ms[id] || {};
    const patch = { status };
    if (status === "mastered" && !entry.date) {
      patch.date = new Date().toISOString().slice(0, 10);
    }
    if (status === "in-progress") {
      patch.date = patch.date || new Date().toISOString().slice(0, 10);
    }
    update(id, patch);
    const m = MILESTONES.find((x) => x.id === id);
    if (status === "mastered" && m) speak("Great job, " + childName + "!");
  };

  const onNote = (id, note) => update(id, { note });
  const onDate = (id, date) => update(id, { date });

  const onPhoto = async (id, file) => {
    if (!file) return;
    try {
      const b64 = await imageFileToBase64(file, 400);
      update(id, { photo: b64 });
    } catch (_) {
      alert("Could not read photo.");
    }
  };

  const removePhoto = (id) => update(id, { photo: null });

  const addObservation = () => {
    if (!observationTarget || !observationNote.trim()) return;
    const target = MILESTONES.find((m) => m.id === observationTarget);
    const next = [{
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      targetId: observationTarget,
      targetLabel: target?.label || "Learning moment",
      category: target?.category || activeCat,
      status: observationStatus,
      note: observationNote.trim(),
      date: new Date().toISOString().slice(0, 10),
    }, ...observations];
    setObservations(next);
    saveObservations(next);
    setObservationNote("");
  };

  const removeObservation = (id) => {
    const next = observations.filter((item) => item.id !== id);
    setObservations(next);
    saveObservations(next);
  };

  const startObservation = (targetId) => {
    const activity = weeklyPlan.find((item) => item.targetId === targetId);
    if (activity) {
      const next = updateWeeklyRecord(weeklyRecords, activity, "attempted");
      setWeeklyRecords(next);
      saveWeeklyRecords(next);
    }
    const target = MILESTONES.find((item) => item.id === targetId);
    if (target) setActiveCat(target.category);
    setObservationTarget(targetId);
    document.querySelector('[data-testid="observation-journal"]')?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const setActivityStatus = (activity, status) => {
    const next = updateWeeklyRecord(weeklyRecords, activity, status);
    setWeeklyRecords(next);
    saveWeeklyRecords(next);
  };

  const handleSyncPush = async () => {
    setSyncing(true);
    try {
      await runSync("push");
      setLastSync(new Date().toLocaleString());
      speak("Growth saved to cloud!");
    } catch (e) {
      alert("Sync failed: " + e.message);
    } finally {
      setSyncing(false);
    }
  };

  const handleSyncPull = async () => {
    setSyncing(true);
    try {
      await runSync("pull");
      setMs(getMilestones());
      setObservations(getObservations());
      setWeeklyRecords(getCurrentWeekRecords(weeklyPlan));
      setAge(getChildAgeMonths());
      setLastSync(new Date().toLocaleString());
      speak("Growth pulled from cloud!");
    } catch (e) {
      alert("Sync failed: " + e.message);
    } finally {
      setSyncing(false);
    }
  };

  const relevantForAge = (m) => {
    return age >= m.ageMin - 3 && age <= m.ageMax + 6;
  };

  return (
    <Layout title="Growth" showBack={true}>
      <section className="max-w-5xl mx-auto space-y-5">
        {/* Header + age */}
        <div
          className="rounded-[2rem] p-6 sm:p-8"
          style={{ background: "#FFFFFF", border: "2px solid #EAE3D9", boxShadow: "0 8px 0 0 #EAE3D9" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-2xl sm:text-3xl text-[#5A524D]">
                {childName}'s Growth
              </h3>
              <p className="text-[#8A817C] font-medium mt-1">
                A gentle record of learning, development, and everyday independence — month by month.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => { const a = Math.max(12, age - 1); setAge(a); setChildAgeMonths(a); }}
                className="wood-press rounded-full w-10 h-10 flex items-center justify-center"
              >
                <ChevronRight size={18} strokeWidth={3} color="#5A524D" style={{ transform: "rotate(180deg)" }} />
              </button>
              <div className="wood-card rounded-2xl px-4 py-2 min-w-[90px] text-center">
                <div className="font-display font-bold text-xl text-[#5A524D]">
                  {ageLabel(age)}
                </div>
              </div>
              <button
                onClick={() => { const a = Math.min(60, age + 1); setAge(a); setChildAgeMonths(a); }}
                className="wood-press rounded-full w-10 h-10 flex items-center justify-center"
              >
                <ChevronRight size={18} strokeWidth={3} color="#5A524D" />
              </button>
            </div>
          </div>

          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-3 mt-5">
            <div className="rounded-2xl bg-[#F3EFE6] border-2 border-[#EAE3D9] p-3 text-center">
              <div className="font-display font-bold text-xl text-[#5A524D]">{stats.mastered}</div>
              <div className="text-[10px] sm:text-xs font-bold text-[#8A817C] uppercase tracking-wide">Mastered</div>
            </div>
            <div className="rounded-2xl bg-[#F3EFE6] border-2 border-[#EAE3D9] p-3 text-center">
              <div className="font-display font-bold text-xl text-[#5A524D]">{stats.total - stats.mastered}</div>
              <div className="text-[10px] sm:text-xs font-bold text-[#8A817C] uppercase tracking-wide">To go</div>
            </div>
            <div className="rounded-2xl bg-[#F3EFE6] border-2 border-[#EAE3D9] p-3 text-center">
              <div className="font-display font-bold text-xl text-[#5A524D]">{stats.total}</div>
              <div className="text-[10px] sm:text-xs font-bold text-[#8A817C] uppercase tracking-wide">Expected</div>
            </div>
          </div>

          {/* Category tabs */}
          <div className="flex gap-2 mt-5 overflow-x-auto pb-1">
            {MILESTONE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCat(cat.id)}
                data-testid={`milestone-tab-${cat.id}`}
                className={`rounded-full px-4 py-2 font-bold text-sm whitespace-nowrap ${
                  activeCat === cat.id ? "text-white" : "bg-white text-[#5A524D] border-2 border-[#EAE3D9]"
                }`}
                style={activeCat === cat.id ? { background: cat.color } : {}}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>

          {/* Cloud sync */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={handleSyncPush}
              disabled={syncing}
              className="wood-press wood-card-sage rounded-2xl px-4 py-2 inline-flex items-center gap-2 text-white text-sm font-bold"
            >
              <CloudUpload size={16} /> Save to cloud
            </button>
            <button
              onClick={handleSyncPull}
              disabled={syncing}
              className="wood-press wood-card-blue rounded-2xl px-4 py-2 inline-flex items-center gap-2 text-white text-sm font-bold"
            >
              <CloudDownload size={16} /> Load from cloud
            </button>
            {lastSync && (
              <span className="text-xs font-bold text-[#8A817C] self-center">
                Last sync: {lastSync}
              </span>
            )}
          </div>
        </div>

        {/* Curriculum Planner v1 */}
        <div
          className="rounded-[2rem] p-6 sm:p-8"
          style={{ background: "#FFF7E8", border: "2px solid #F2CA7E", boxShadow: "0 8px 0 0 #E8D4A5" }}
          data-testid="curriculum-planner"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
            <div>
              <h4 className="font-display font-bold text-xl sm:text-2xl text-[#5A524D]">This week’s play plan</h4>
              <p className="text-sm text-[#8A817C] font-medium mt-1">
                {ageBand.label} · Six flexible invitations for talking, moving, caring, creating, and exploring.
              </p>
            </div>
            <div className="text-right">
              <span className="rounded-full bg-white border-2 border-[#F2CA7E] px-3 py-1 text-xs font-bold text-[#8A817C]">
                Play, don’t test
              </span>
              <div className="text-xs font-bold text-[#8A817C] mt-2">{weekSummary.tried} tried · {weekSummary.skipped} skipped</div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {weeklyPlan.map((activity) => (
              <div
                key={activity.id}
                className="rounded-2xl bg-white border-2 border-[#EAE3D9] p-4"
                data-testid={`planner-activity-${activity.id}`}
              >
                {(() => {
                  const record = recordsByActivity.get(activity.id) || currentWeekRecords.find((item) => item.activityId === activity.id);
                  const recordStatus = WEEKLY_RECORD_STATUS[record?.status || "planned"];
                  return (
                    <>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wide text-[#8A817C]">{activity.day}</div>
                    <div className="font-display font-bold text-lg text-[#5A524D] mt-1">{activity.title}</div>
                  </div>
                  <span className="text-xs font-bold text-[#8A817C] whitespace-nowrap">{activity.duration}</span>
                </div>
                <div className="text-xs font-bold text-[#9CBFA7] mt-2">{activity.categoryLabel}</div>
                <p className="text-sm text-[#5A524D] font-medium mt-2">{activity.invitation}</p>
                <div className="text-xs text-[#8A817C] mt-2"><strong>Use:</strong> {activity.materials}</div>
                <div className="text-xs text-[#8A817C] mt-1"><strong>Notice:</strong> {activity.lookFor}</div>
                <div className="flex flex-wrap items-center gap-2 mt-3">
                  <span className="rounded-full px-2 py-1 text-[10px] font-bold text-[#5A524D]" style={{ background: recordStatus.color }}>
                    {recordStatus.label}
                  </span>
                  <button onClick={() => setActivityStatus(activity, "attempted")} className="rounded-xl border-2 border-[#A1BCE3] px-3 py-2 text-xs font-bold text-[#5A524D]" data-testid={`planner-attempt-${activity.id}`}>Tried it</button>
                  <button onClick={() => setActivityStatus(activity, "repeated")} className="rounded-xl border-2 border-[#9CBFA7] px-3 py-2 text-xs font-bold text-[#5A524D]" data-testid={`planner-repeat-${activity.id}`}>Did it again</button>
                  <button onClick={() => setActivityStatus(activity, "skipped")} className="rounded-xl border-2 border-[#F2CA7E] px-3 py-2 text-xs font-bold text-[#5A524D]" data-testid={`planner-skip-${activity.id}`}>Skip this week</button>
                  <button
                    onClick={() => startObservation(activity.targetId)}
                    className="wood-press wood-card-coral rounded-xl px-3 py-2 text-white text-xs font-bold"
                    data-testid={`planner-log-${activity.id}`}
                  >
                    Log an observation
                  </button>
                </div>
                    </>
                  );
                })()}
              </div>
            ))}
          </div>
          <p className="text-xs text-[#8A817C] font-medium mt-4">
            Follow Elise’s interest, stop when she has had enough, and repeat favourite activities across the week.
          </p>
        </div>

        {/* Milestone list for active category */}
        <div className="space-y-3">
          {categorized[activeCat]
            .filter(relevantForAge)
            .map((m) => {
              const entry = ms[m.id] || { status: "not-yet", date: "", note: "", photo: null };
              return (
                <div
                  key={m.id}
                  className="rounded-[2rem] bg-white border-2 border-[#EAE3D9] p-4 sm:p-5"
                  style={{ boxShadow: "0 6px 0 0 #EAE3D9" }}
                  data-testid={`milestone-${m.id}`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex-1 min-w-[180px]">
                      <div className="font-display font-bold text-base sm:text-lg text-[#5A524D]">
                        {m.label}
                      </div>
                      <div className="text-xs font-bold text-[#8A817C] mt-0.5">
                        Usually {ageLabel(m.ageMin)} – {ageLabel(m.ageMax)}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {STATUS_KEYS.map((sk) => (
                        <button
                          key={sk}
                          onClick={() => onStatus(m.id, sk)}
                          data-testid={`milestone-${m.id}-${sk}`}
                          className={`rounded-full px-3 py-1.5 text-xs font-bold border-2 transition ${
                            entry.status === sk ? "text-white" : "bg-white text-[#5A524D]"
                          }`}
                          style={entry.status === sk ? { background: STATUS_COLORS[sk], borderColor: STATUS_COLORS[sk] } : { borderColor: "#EAE3D9" }}
                        >
                          {STATUS_LABELS[sk]}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Date + note + photo row */}
                  <div className="flex flex-wrap gap-2 mt-3">
                    <input
                      type="date"
                      value={entry.date || ""}
                      onChange={(e) => onDate(m.id, e.target.value)}
                      data-testid={`milestone-date-${m.id}`}
                      className="rounded-xl border-2 border-[#EAE3D9] px-3 py-2 text-sm font-semibold text-[#5A524D]"
                    />
                    <input
                      type="text"
                      value={entry.note}
                      onChange={(e) => onNote(m.id, e.target.value)}
                      placeholder="Add a note..."
                      data-testid={`milestone-note-${m.id}`}
                      className="rounded-xl border-2 border-[#EAE3D9] px-3 py-2 text-sm font-semibold text-[#5A524D] flex-1 min-w-[140px]"
                    />
                    <label
                      className="rounded-full w-9 h-9 flex items-center justify-center cursor-pointer bg-white border-2 border-[#EAE3D9]"
                      data-testid={`milestone-photo-${m.id}`}
                    >
                      <Camera size={16} strokeWidth={3} color="#5A524D" />
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => onPhoto(m.id, e.target.files[0])}
                      />
                    </label>
                    {entry.photo && (
                      <button
                        onClick={() => removePhoto(m.id)}
                        className="rounded-full w-9 h-9 flex items-center justify-center bg-white border-2 border-[#E89D8A]"
                        data-testid={`milestone-photo-remove-${m.id}`}
                      >
                        <Trash2 size={14} strokeWidth={3} color="#E89D8A" />
                      </button>
                    )}
                  </div>

                  {/* Photo preview */}
                  {entry.photo && (
                    <div className="mt-3">
                      <img src={entry.photo} alt="" className="rounded-2xl border-2 border-[#EAE3D9] max-h-40 object-cover" />
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {/* Observation journal */}
        <div
          className="rounded-[2rem] p-6 sm:p-8"
          style={{ background: "#FFFFFF", border: "2px solid #EAE3D9", boxShadow: "0 8px 0 0 #EAE3D9" }}
          data-testid="observation-journal"
        >
          <h4 className="font-display font-bold text-xl text-[#5A524D] flex items-center gap-2 mb-1">
            <Sparkles size={22} strokeWidth={3} color="#E89D8A" /> Observation journal
          </h4>
          <p className="text-sm text-[#8A817C] font-medium mb-4">
            Capture what you notice in real life. This is evidence for planning, not a diagnosis.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <select
              value={observationTarget}
              onChange={(e) => setObservationTarget(e.target.value)}
              data-testid="observation-target"
              className="rounded-xl border-2 border-[#EAE3D9] px-3 py-2 text-sm font-semibold text-[#5A524D]"
            >
              <option value="">Choose a skill or goal…</option>
              {MILESTONES.filter(relevantForAge).map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
            <select
              value={observationStatus}
              onChange={(e) => setObservationStatus(e.target.value)}
              data-testid="observation-status"
              className="rounded-xl border-2 border-[#EAE3D9] px-3 py-2 text-sm font-semibold text-[#5A524D]"
            >
              {OBSERVATION_STATUSES.map((status) => <option key={status.id} value={status.id}>{status.label}</option>)}
            </select>
          </div>
          <div className="flex flex-col sm:flex-row gap-3 mt-3">
            <textarea
              value={observationNote}
              onChange={(e) => setObservationNote(e.target.value)}
              placeholder="What did you notice? Where did it happen?"
              data-testid="observation-note"
              className="flex-1 rounded-xl border-2 border-[#EAE3D9] px-3 py-2 text-sm font-semibold text-[#5A524D] min-h-[72px]"
            />
            <button
              onClick={addObservation}
              disabled={!observationTarget || !observationNote.trim()}
              data-testid="observation-add"
              className="wood-card-coral wood-press rounded-xl px-5 py-3 text-white font-bold disabled:opacity-50"
            >
              Add observation
            </button>
          </div>
          {observations.length > 0 && (
            <div className="space-y-2 mt-5">
              {observations.slice(0, 8).map((item) => {
                const status = OBSERVATION_STATUSES.find((s) => s.id === item.status);
                return (
                  <div key={item.id} className="rounded-2xl border-2 border-[#EAE3D9] p-3 flex items-start gap-3">
                    <span className="rounded-full px-2 py-1 text-[10px] font-bold text-white shrink-0" style={{ background: status?.color || "#A1BCE3" }}>{status?.label || "Noticed"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[#5A524D]">{item.targetLabel}</div>
                      <div className="text-sm text-[#8A817C] font-medium">{item.note}</div>
                      <div className="text-[10px] text-[#8A817C] font-bold mt-1">{item.date}</div>
                    </div>
                    <button onClick={() => removeObservation(item.id)} className="text-[#E89D8A]" aria-label="Remove observation"><Trash2 size={16} /></button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Simple timeline of mastered milestones */}
        <div
          className="rounded-[2rem] p-6 sm:p-8"
          style={{ background: "#FFFFFF", border: "2px solid #EAE3D9", boxShadow: "0 8px 0 0 #EAE3D9" }}
        >
          <h4 className="font-display font-bold text-xl text-[#5A524D] flex items-center gap-2 mb-4">
            <CalendarDays size={22} strokeWidth={3} color="#9CBFA7" />
            Mastered timeline
          </h4>
          {(() => {
            const mastered = MILESTONES.filter((m) => ms[m.id]?.status === "mastered" && ms[m.id]?.date);
            if (!mastered.length) {
              return (
                <p className="text-[#8A817C] font-medium text-sm">
                  Tap "Mastered" on any milestone to pin it here.
                </p>
              );
            }
            // sort by date
            const sorted = [...mastered].sort((a, b) => (ms[a.id].date || "").localeCompare(ms[b.id].date || ""));
            return (
              <div className="flex flex-wrap gap-3">
                {sorted.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl px-4 py-2 border-2 border-[#EAE3D9] flex items-center gap-2"
                    style={{ background: "#F3EFE6" }}
                  >
                    <span className="text-lg">{MILESTONE_CATEGORIES.find((c) => c.id === m.category)?.emoji}</span>
                    <div>
                      <div className="text-sm font-bold text-[#5A524D]">{m.label}</div>
                      <div className="text-[10px] font-bold text-[#8A817C]">
                        {new Date(ms[m.id].date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      </section>
    </Layout>
  );
}
