const STORAGE_KEY = 'findit_ai_state_v1';

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        items: state.items || [],
        matches: state.matches || [],
        agentLogs: state.agentLogs || [],
        notifications: state.notifications || [],
        workflows: state.workflows || [],
        updatedAt: new Date().toISOString(),
      })
    );
    return true;
  } catch (err) {
    console.warn('Could not persist to localStorage:', err);
    return false;
  }
}

export function clearLocalState() {
  localStorage.removeItem(STORAGE_KEY);
}
