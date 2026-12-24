import { DEFAULT_INPUTS, MAX_HISTORY, type CalcInputs, type HistoryEntry } from './types';

/**
 * 計算入力と計算履歴を localStorage に保存する（spec.md「保存仕様」参照）。
 */
export const INPUTS_KEY = 'discount-calculator-inputs';
export const SCHEMA_VERSION = 1;

const KEYS = Object.keys(DEFAULT_INPUTS) as (keyof CalcInputs)[];

function normalizeInputs(value: unknown): CalcInputs {
  if (typeof value !== 'object' || value === null) return { ...DEFAULT_INPUTS };
  const record = value as Record<string, unknown>;
  const result = { ...DEFAULT_INPUTS };
  for (const key of KEYS) {
    const v = record[key];
    result[key] = typeof v === 'number' && Number.isFinite(v) ? v : null;
  }
  return result;
}

export function loadInputs(): CalcInputs {
  try {
    const raw = localStorage.getItem(INPUTS_KEY);
    if (!raw) return { ...DEFAULT_INPUTS };
    const parsed = JSON.parse(raw) as { version?: unknown; inputs?: unknown };
    if (parsed.version !== SCHEMA_VERSION) return { ...DEFAULT_INPUTS };
    return normalizeInputs(parsed.inputs);
  } catch {
    return { ...DEFAULT_INPUTS };
  }
}

export function saveInputs(inputs: CalcInputs): void {
  try {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, inputs: normalizeInputs(inputs) }),
    );
  } catch {
    // 保存できなくても計算自体は続けられるよう、例外は握りつぶす
  }
}

export const HISTORY_KEY = 'discount-calculator-history';
export const HISTORY_SCHEMA_VERSION = 1;

function normalizeHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (entry): entry is HistoryEntry =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as HistoryEntry).id === 'string' &&
        typeof (entry as HistoryEntry).createdAt === 'string' &&
        !Number.isNaN(Date.parse((entry as HistoryEntry).createdAt)) &&
        typeof (entry as HistoryEntry).summary === 'string',
    )
    .slice(0, MAX_HISTORY);
}

export function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { version?: unknown; entries?: unknown };
    if (parsed.version !== HISTORY_SCHEMA_VERSION) return [];
    return normalizeHistory(parsed.entries);
  } catch {
    return [];
  }
}

export function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({ version: HISTORY_SCHEMA_VERSION, entries: normalizeHistory(entries) }),
    );
  } catch {
    // 保存できなくても計算自体は続けられるよう、例外は握りつぶす
  }
}
