import { DEFAULT_INPUTS, type CalcInputs } from './types';

/**
 * 計算入力を localStorage に保存する（spec.md「保存仕様」参照）。
 * 計算結果は保存しない。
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
