// Sync Service: localStorage/IndexedDB <-> the FastAPI recovery backend.
import { getSettings, updateSettings } from './voice-settings';
import { saveClip, listClips, getClipBlob } from './voice-clips';
import { API_BASE, getSyncUserId, SYNC_STATUS_KEY } from './backend-config';

const PROGRESS_KEY = 'elise_learns_progress_v1';
const MILESTONES_KEY = 'elise_milestones_v1';
const AGE_KEY = 'elise_child_age_months';
const OBSERVATIONS_KEY = 'elise_observations_v1';
const SETTINGS_KEY = 'elise_voice_settings_v1';
const WEEKLY_RECORDS_KEY = 'elise_weekly_plan_records_v1';

const readJson = (key, fallback = null) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
};

const writeStatus = (patch) => {
  try {
    const current = readJson(SYNC_STATUS_KEY, {});
    localStorage.setItem(SYNC_STATUS_KEY, JSON.stringify({ ...current, ...patch }));
  } catch (_) {}
};

export const getSyncStatus = () => readJson(SYNC_STATUS_KEY, {});
export const isSyncEnabled = () => !!getSyncUserId();

const syncHeaders = (userId, json = false) => ({
  ...(json ? { 'Content-Type': 'application/json' } : {}),
  'user-id': userId,
});

const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const reader = new FileReader();
  reader.onloadend = () => resolve(reader.result.split(',')[1]);
  reader.onerror = reject;
  reader.readAsDataURL(blob);
});

const base64ToBlob = async (b64, type = 'audio/ogg; codecs=opus') => {
  const res = await fetch(`data:${type};base64,${b64}`);
  return res.blob();
};

const localProgressSnapshot = () => ({
  progress: readJson(PROGRESS_KEY, {}),
  milestones: readJson(MILESTONES_KEY, {}),
  observations: readJson(OBSERVATIONS_KEY, []),
  childAgeMonths: readJson(AGE_KEY, 32),
  weeklyPlanRecords: readJson(WEEKLY_RECORDS_KEY, []),
  settings: readJson(SETTINGS_KEY, getSettings()),
});

export const pushProgress = async () => {
  const userId = getSyncUserId();
  if (!userId) return { ok: false, skipped: true, reason: 'missing-sync-id' };

  const response = await fetch(`${API_BASE}/sync/progress`, {
    method: 'POST',
    headers: syncHeaders(userId, true),
    body: JSON.stringify({ data: localProgressSnapshot() }),
  });
  if (!response.ok) throw new Error(`Progress sync failed: ${response.status}`);
  return response.json();
};

export const pushClips = async () => {
  const userId = getSyncUserId();
  if (!userId) return { ok: false, skipped: true, reason: 'missing-sync-id' };

  const clips = await listClips();
  let uploaded = 0;
  for (const clip of clips) {
    const blob = await getClipBlob(clip.phrase);
    if (!blob) continue;
    const b64 = await blobToBase64(blob);
    const response = await fetch(`${API_BASE}/sync/clips`, {
      method: 'POST',
      headers: syncHeaders(userId, true),
      body: JSON.stringify({
        phrase: clip.phrase,
        audio_base64: b64,
        label: clip.label,
      }),
    });
    if (!response.ok) throw new Error(`Clip sync failed: ${response.status}`);
    uploaded += 1;
  }
  return { ok: true, uploaded };
};

export const pushAll = async () => {
  const result = { progress: await pushProgress(), clips: await pushClips() };
  writeStatus({ lastSuccessAt: new Date().toISOString(), lastError: null });
  return result;
};

export const pullAll = async () => {
  const userId = getSyncUserId();
  if (!userId) return { ok: false, skipped: true, reason: 'missing-sync-id' };

  const progressResponse = await fetch(`${API_BASE}/sync/progress`, {
    headers: syncHeaders(userId),
  });
  if (!progressResponse.ok) throw new Error(`Progress restore failed: ${progressResponse.status}`);

  const data = await progressResponse.json();
  if (data.progress) localStorage.setItem(PROGRESS_KEY, JSON.stringify(data.progress));
  if (data.milestones) localStorage.setItem(MILESTONES_KEY, JSON.stringify(data.milestones));
  if (Array.isArray(data.observations)) localStorage.setItem(OBSERVATIONS_KEY, JSON.stringify(data.observations));
  if (Array.isArray(data.weeklyPlanRecords)) localStorage.setItem(WEEKLY_RECORDS_KEY, JSON.stringify(data.weeklyPlanRecords));
  if (typeof data.childAgeMonths === 'number') localStorage.setItem(AGE_KEY, JSON.stringify(data.childAgeMonths));
  if (data.settings) updateSettings(data.settings);

  const clipsResponse = await fetch(`${API_BASE}/sync/clips`, {
    headers: syncHeaders(userId),
  });
  if (!clipsResponse.ok) throw new Error(`Voice restore failed: ${clipsResponse.status}`);

  const { clips = [] } = await clipsResponse.json();
  for (const clip of clips) {
    const blob = await base64ToBlob(clip.audio_base64, clip.mime_type || 'audio/ogg; codecs=opus');
    await saveClip(clip.phrase, blob, clip.label);
  }

  writeStatus({ lastSuccessAt: new Date().toISOString(), lastError: null });
  return { ok: true, clips: clips.length };
};

export const runSync = async (direction = 'push') => {
  try {
    const result = direction === 'pull' ? await pullAll() : await pushAll();
    return result;
  } catch (error) {
    writeStatus({ lastError: error.message, lastErrorAt: new Date().toISOString() });
    throw error;
  }
};
