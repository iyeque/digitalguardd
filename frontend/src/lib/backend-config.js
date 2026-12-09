const configuredUrl = (process.env.REACT_APP_BACKEND_URL || '').replace(/\/$/, '');

const isLocalHost = () => {
  try {
    return ['localhost', '127.0.0.1'].includes(window.location.hostname);
  } catch (_) {
    return false;
  }
};

export const BACKEND_URL = configuredUrl || (
  isLocalHost()
    ? `${window.location.protocol}//${window.location.hostname}:8001`
    : 'https://elise-learns-backend.onrender.com'
);

export const API_BASE = `${BACKEND_URL}/api`;

export const getSyncUserId = () => {
  try {
    const settings = JSON.parse(localStorage.getItem('elise_voice_settings_v1') || '{}');
    const current = (settings.syncId || '').trim();
    if (current) return current;

    const legacy = (localStorage.getItem('elise_sync_user_id') || '').trim();
    if (legacy) {
      localStorage.setItem('elise_voice_settings_v1', JSON.stringify({ ...settings, syncId: legacy }));
      return legacy;
    }
  } catch (_) {}
  return null;
};

export const SYNC_STATUS_KEY = 'elise_sync_status_v1';
