// Hybrid TTS client: Google Cloud via Render, with Piper on Render as fallback.
// Generation-tracked to prevent overlapping/echo when many calls fire fast.
import { getSettings } from "@/lib/voice-settings";
import { stopElevenAudio } from "@/lib/tts-elevenlabs";
import { API_BASE } from "@/lib/backend-config";
import { tryPlayCustom, stopCustom } from "@/lib/voice-clips";

const API = API_BASE;

const audioCache = new Map();   // key -> blob URL
let currentAudio = null;
let generation = 0;             // increments on every speak; only newest plays
let backendAvailable = null;

const cacheKey = (text, voice, speed) => `${voice}|${speed}|${text}`;
const setBackendAvailable = (v) => { backendAvailable = v; };
export const isCloudTtsAvailable = () => backendAvailable !== false;

export const stopCloudAudio = () => {
  generation += 1; // invalidate any in-flight requests
  if (currentAudio) {
    try { currentAudio.pause(); currentAudio.src = ''; } catch (_) {}
    currentAudio = null;
  }
  stopElevenAudio();
};

const fetchAudio = async (text, provider, voice, speed) => {
  const k = `${provider}|${cacheKey(text, voice, speed)}`;
  if (audioCache.has(k)) return audioCache.get(k);
  const r = await fetch(`${API}/tts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, provider, voice, speed }),
  });
  if (!r.ok) throw new Error(`TTS ${r.status}`);
  const blob = await r.blob();
  const url = URL.createObjectURL(blob);
  audioCache.set(k, url);
  if (audioCache.size > 80) {
    const firstKey = audioCache.keys().next().value;
    URL.revokeObjectURL(audioCache.get(firstKey));
    audioCache.delete(firstKey);
  }
  return url;
};

export const cloudSpeak = async (text, opts = {}, providerOverride = null) => {
  const settings = getSettings();
  if (!settings.useCloudTts) throw new Error('cloud-tts-disabled');
  const provider = providerOverride || settings.cloudProvider || 'google';

  // Google Cloud via backend; the backend falls back to Piper if Google is unavailable.
  stopCloudAudio();
  const myGen = ++generation;
  let url;
  try {
    url = await fetchAudio(text, provider, settings.cloudVoice || 'en-US-Neural2-F', settings.rate || 1.0);
    setBackendAvailable(true);
  } catch (err) {
    setBackendAvailable(false);
    throw err;
  }
  if (myGen !== generation) return;
  return await new Promise((resolve, reject) => {
    const audio = new Audio(url);
    audio.volume = settings.volume ?? 1;
    const onEnd = () => {
      if (currentAudio === audio) currentAudio = null;
      if (opts.onend) opts.onend();
      resolve();
    };
    audio.onended = onEnd;
    audio.onerror = (e) => { if (currentAudio === audio) currentAudio = null; reject(e); };
    currentAudio = audio;
    audio.play().catch(reject);
  });
};

export const piperSpeak = (text, opts = {}) => cloudSpeak(text, opts, 'piper');

let warmInit = false;

const lazyWarm = () => {
  if (warmInit) return;
  warmInit = true;
  warmCloud().catch(() => {});
};

export const warmCloud = async () => {
  try {
    const r = await fetch(`${API}/health`);
    if (r.ok) {
      const j = await r.json();
      setBackendAvailable(!!j.tts);
    }
  } catch (_) {
    setBackendAvailable(false);
  }
  return backendAvailable;
};

export const ensureBackendWarmed = () => lazyWarm();
