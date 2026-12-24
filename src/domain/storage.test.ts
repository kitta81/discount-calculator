import { beforeEach, describe, expect, it } from 'vitest';
import {
  HISTORY_KEY,
  HISTORY_SCHEMA_VERSION,
  INPUTS_KEY,
  SCHEMA_VERSION,
  loadHistory,
  loadInputs,
  saveHistory,
  saveInputs,
} from './storage';
import { DEFAULT_INPUTS, MAX_HISTORY, type HistoryEntry } from './types';

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('保存キーは discount-calculator-inputs', () => {
    expect(INPUTS_KEY).toBe('discount-calculator-inputs');
  });

  it('未保存なら初期値を返す', () => {
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });

  it('保存した入力を読み戻せる', () => {
    const inputs = { ...DEFAULT_INPUTS, price: 2500, discountRate: null };
    saveInputs(inputs);
    expect(loadInputs()).toEqual(inputs);
    expect(JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}')).toEqual({
      version: SCHEMA_VERSION,
      inputs,
    });
  });

  it('壊れたJSON・未知のバージョンは初期値として扱う', () => {
    localStorage.setItem(INPUTS_KEY, '{broken');
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
    localStorage.setItem(INPUTS_KEY, JSON.stringify({ version: SCHEMA_VERSION + 1, inputs: {} }));
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });

  it('数値でない項目は null として読む', () => {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, inputs: { price: '1000', discountRate: 30 } }),
    );
    const loaded = loadInputs();
    expect(loaded.price).toBeNull();
    expect(loaded.discountRate).toBe(30);
    expect(loaded.taxRate).toBeNull();
  });

  it('inputs がオブジェクトでない保存データは初期値として扱う', () => {
    localStorage.setItem(INPUTS_KEY, JSON.stringify({ version: SCHEMA_VERSION, inputs: 'x' }));
    expect(loadInputs()).toEqual(DEFAULT_INPUTS);
  });
});

describe('計算履歴の保存', () => {
  const entry = (n: number): HistoryEntry => ({
    id: String(n),
    createdAt: '2026-12-25T00:00:00.000Z',
    summary: `計算${n}`,
  });

  it('未保存なら空を返す', () => {
    expect(loadHistory()).toEqual([]);
  });

  it('保存した履歴を読み戻せる', () => {
    saveHistory([entry(2), entry(1)]);
    expect(loadHistory()).toEqual([entry(2), entry(1)]);
    expect(JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '{}').version).toBe(
      HISTORY_SCHEMA_VERSION,
    );
  });

  it('最大件数を超えた分は切り捨てる', () => {
    saveHistory(Array.from({ length: MAX_HISTORY + 3 }, (_, i) => entry(i)));
    expect(loadHistory()).toHaveLength(MAX_HISTORY);
  });

  it('壊れたJSON・未知のバージョン・不正な項目は空または除外として扱う', () => {
    localStorage.setItem(HISTORY_KEY, '{broken');
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({ version: HISTORY_SCHEMA_VERSION + 1, entries: [entry(1)] }),
    );
    expect(loadHistory()).toEqual([]);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: HISTORY_SCHEMA_VERSION,
        entries: [entry(1), { id: 1 }, 'x', null, { ...entry(2), createdAt: 'invalid-date' }],
      }),
    );
    expect(loadHistory()).toEqual([entry(1)]);
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({ version: HISTORY_SCHEMA_VERSION, entries: 'x' }),
    );
    expect(loadHistory()).toEqual([]);
  });
});
