import { AppSettings, NavigationHistoryItem } from '../types/navigationTypes';

const SETTINGS_KEY = 'dullani_settings_v1';
const HISTORY_KEY = 'dullani_history_v1';
const BUILDING_KEY = 'dullani_selected_building_v1';
const CLOSED_NODES_KEY = 'dullani_closed_nodes_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  soundEnabled: true,
  preferAccessibleRoute: false,
  detailedInstructions: true,
  showCorridorNodes: false,
  showRoomLabels: true,
  showMapGrid: true,
  highContrastMap: false,
  simulationSpeedMs: 1400,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore quota errors in restricted environments
  }
}

export function loadHistory(): NavigationHistoryItem[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveHistory(history: NavigationHistoryItem[]): void {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history.slice(0, 50)));
  } catch {
    // Ignore quota errors
  }
}

export function addHistoryEntry(entry: NavigationHistoryItem): NavigationHistoryItem[] {
  const existing = loadHistory();
  const updated = [entry, ...existing.filter((item) => item.id !== entry.id)];
  saveHistory(updated);
  return updated;
}

export function clearHistoryStorage(): void {
  try {
    localStorage.removeItem(HISTORY_KEY);
  } catch {
    // Ignore
  }
}

export function loadSelectedBuildingId(fallbackId: string): string {
  try {
    return localStorage.getItem(BUILDING_KEY) || fallbackId;
  } catch {
    return fallbackId;
  }
}

export function saveSelectedBuildingId(buildingId: string): void {
  try {
    localStorage.setItem(BUILDING_KEY, buildingId);
  } catch {
    // Ignore
  }
}

export function loadClosedNodeIds(): string[] {
  try {
    const raw = localStorage.getItem(CLOSED_NODES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveClosedNodeIds(nodeIds: string[]): void {
  try {
    localStorage.setItem(CLOSED_NODES_KEY, JSON.stringify(nodeIds));
  } catch {
    // Ignore
  }
}

export function resetAllLocalData(): void {
  try {
    localStorage.removeItem(SETTINGS_KEY);
    localStorage.removeItem(HISTORY_KEY);
    localStorage.removeItem(BUILDING_KEY);
    localStorage.removeItem(CLOSED_NODES_KEY);
  } catch {
    // Ignore
  }
}
