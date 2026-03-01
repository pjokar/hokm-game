const PREFIX = "hokm_table_";

export interface StoredPlayer {
  token: string;
  playerId: string;
}

export function getStoredPlayer(tableId: string): StoredPlayer | null {
  if (typeof window === "undefined" || !tableId) return null;
  try {
    const raw = localStorage.getItem(PREFIX + tableId);
    if (!raw) return null;
    const data = JSON.parse(raw) as StoredPlayer;
    if (data?.token && data?.playerId) return data;
  } catch {
    // ignore
  }
  return null;
}

export function setStoredPlayer(tableId: string, data: StoredPlayer): void {
  if (typeof window === "undefined" || !tableId) return;
  try {
    localStorage.setItem(PREFIX + tableId, JSON.stringify(data));
  } catch {
    // ignore
  }
}

export function clearStoredPlayer(tableId: string): void {
  if (typeof window === "undefined" || !tableId) return;
  try {
    localStorage.removeItem(PREFIX + tableId);
  } catch {
    // ignore
  }
}
