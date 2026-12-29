import type { CalcInputs, HistoryEntry, RoundingMode } from './types';

/**
 * 割引・割合の純粋な計算（spec.md「計算の仕様」参照）。
 * 金額の端数処理は既定で円未満切り捨て、四捨五入への切り替えもできる
 * （元価格の逆算のみ常時四捨五入）。入力が不正（負数・未入力・ゼロ除算等）なら null。
 */

/** 浮動小数点誤差（例: 1100 / 1.1 = 999.999…）で1円ずれないよう微小量を足して端数処理する。 */
function roundYen(value: number, mode: RoundingMode): number {
  return mode === 'round' ? Math.round(value + 1e-9) : Math.floor(value + 1e-9);
}

function isValidAmount(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0;
}

function isValidRate(value: number | null): value is number {
  return value !== null && Number.isFinite(value) && value >= 0 && value <= 100;
}

export interface DiscountResult {
  discountAmount: number;
  afterDiscount: number;
  taxAmount: number;
  taxIncluded: number;
}

/** 元価格（税抜想定）を割引し、消費税を加えた税込価格まで計算する。 */
export function calcDiscount(
  price: number | null,
  discountRate: number | null,
  taxRate: number | null,
  roundingMode: RoundingMode = 'floor',
): DiscountResult | null {
  if (!isValidAmount(price) || !isValidRate(discountRate) || !isValidRate(taxRate)) return null;
  const afterDiscount = roundYen(price * (1 - discountRate / 100), roundingMode);
  const taxIncluded = roundYen(afterDiscount * (1 + taxRate / 100), roundingMode);
  return {
    discountAmount: price - afterDiscount,
    afterDiscount,
    taxAmount: taxIncluded - afterDiscount,
    taxIncluded,
  };
}

/** 税抜価格から税込価格を求める。 */
export function taxIncludedPrice(
  price: number | null,
  taxRate: number | null,
  roundingMode: RoundingMode = 'floor',
): number | null {
  if (!isValidAmount(price) || !isValidRate(taxRate)) return null;
  return roundYen(price * (1 + taxRate / 100), roundingMode);
}

export interface TaxRateComparison {
  /** 税率8%（軽減）の税込価格 */
  taxIncluded8: number;
  /** 税率10%の税込価格 */
  taxIncluded10: number;
  /** 税込価格の差額（10% − 8%） */
  difference: number;
}

/**
 * 割引後価格について、税率8%（軽減）と10%の税込価格を比較する。
 * 現在の消費税率入力には依存しない。入力が不正なら null。
 */
export function taxRateComparison(
  price: number | null,
  discountRate: number | null,
  roundingMode: RoundingMode = 'floor',
): TaxRateComparison | null {
  const at8 = calcDiscount(price, discountRate, 8, roundingMode);
  const at10 = calcDiscount(price, discountRate, 10, roundingMode);
  if (!at8 || !at10) return null;
  return {
    taxIncluded8: at8.taxIncluded,
    taxIncluded10: at10.taxIncluded,
    difference: at10.taxIncluded - at8.taxIncluded,
  };
}

/** 税込価格から税抜価格を逆算する。 */
export function taxExcludedPrice(
  price: number | null,
  taxRate: number | null,
  roundingMode: RoundingMode = 'floor',
): number | null {
  if (!isValidAmount(price) || !isValidRate(taxRate)) return null;
  return roundYen(price / (1 + taxRate / 100), roundingMode);
}

/** 割引後の価格と割引率から元価格を逆算する。割引率100%では逆算できない。 */
export function originalPrice(
  afterPrice: number | null,
  discountRate: number | null,
): number | null {
  if (!isValidAmount(afterPrice) || !isValidRate(discountRate) || discountRate >= 100) return null;
  return Math.round(afterPrice / (1 - discountRate / 100));
}

/** part は whole の何パーセントか（小数第2位まで）。 */
export function percentOf(part: number | null, whole: number | null): number | null {
  if (!isValidAmount(part) || !isValidAmount(whole) || whole === 0) return null;
  return Math.round((part / whole) * 10000) / 100;
}

/** before から after への増減率（%）。負なら減少。小数第2位まで。 */
export function changeRate(before: number | null, after: number | null): number | null {
  if (!isValidAmount(before) || !isValidAmount(after) || before === 0) return null;
  return Math.round(((after - before) / before) * 10000) / 100;
}

/** 金額を「1,234円」形式にする。null は「—」。 */
export function formatYen(value: number | null): string {
  if (value === null) return '—';
  return `${value.toLocaleString('ja-JP')}円`;
}

/** 率を「12.5%」形式にする。null は「—」。 */
export function formatPercent(value: number | null): string {
  if (value === null) return '—';
  return `${value}%`;
}

/** 結果行をコピー用の「ラベル: 値」複数行テキストにする。 */
export function formatResultText(rows: { label: string; value: string }[]): string {
  return rows.map((row) => `${row.label}: ${row.value}`).join('\n');
}

function escapeCsvField(value: string): string {
  return /[",\n\r]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

/**
 * 計算履歴をCSVテキストにする。ヘッダーは「追加日時,要約」で、
 * 追加日時はISO文字列のまま出す。カンマ・引用符・改行を含む項目はエスケープする。
 */
export function formatHistoryCsv(entries: HistoryEntry[]): string {
  const rows = entries.map(
    (entry) => `${escapeCsvField(entry.createdAt)},${escapeCsvField(entry.summary)}`,
  );
  return ['追加日時,要約', ...rows].join('\n');
}

export interface AverageDiscountRate {
  /** 平均割引率（%、小数第1位に四捨五入） */
  average: number;
  /** 集計した割引率の件数 */
  count: number;
}

/**
 * 履歴要約中の「○%引き」（割引計算・元価格の逆算の両方）を全件集め、
 * 平均割引率と件数を返す。割引率を含む履歴がなければ null。
 * 保存形式を変えず既存履歴にも適用できるよう、要約文から集計する。
 */
export function averageDiscountRate(entries: HistoryEntry[]): AverageDiscountRate | null {
  const rates = entries.flatMap((entry) =>
    [...entry.summary.matchAll(/(\d+(?:\.\d+)?)%引き/g)].map((match) => Number(match[1])),
  );
  if (rates.length === 0) return null;
  const total = rates.reduce((sum, rate) => sum + rate, 0);
  return { average: Math.round((total / rates.length) * 10) / 10, count: rates.length };
}

/**
 * 現在の入力から履歴用の要約文を作る。
 * 計算できるカードだけを含め、1つも計算できなければ null。
 */
export function buildHistorySummary(
  inputs: CalcInputs,
  roundingMode: RoundingMode = 'floor',
): string | null {
  const parts: string[] = [];
  const discount = calcDiscount(inputs.price, inputs.discountRate, inputs.taxRate, roundingMode);
  if (discount) {
    parts.push(
      `元価格${formatYen(inputs.price)}・${formatPercent(inputs.discountRate)}引き・税${formatPercent(inputs.taxRate)} → 税込${formatYen(discount.taxIncluded)}`,
    );
  }
  const original = originalPrice(inputs.afterPrice, inputs.reverseRate);
  if (original !== null) {
    parts.push(
      `割引後${formatYen(inputs.afterPrice)}・${formatPercent(inputs.reverseRate)}引き → 元価格${formatYen(original)}`,
    );
  }
  const percent = percentOf(inputs.part, inputs.whole);
  if (percent !== null) {
    parts.push(`${inputs.part}は${inputs.whole}の${formatPercent(percent)}`);
  }
  const change = changeRate(inputs.before, inputs.after);
  if (change !== null) {
    parts.push(
      `${inputs.before}→${inputs.after}は${change > 0 ? '+' : ''}${formatPercent(change)}`,
    );
  }
  return parts.length > 0 ? parts.join(' / ') : null;
}

/** 割引計算の式（現在の入力値を当てはめたもの）。計算できなければ null。 */
export function discountFormula(
  price: number | null,
  discountRate: number | null,
  taxRate: number | null,
  roundingMode: RoundingMode = 'floor',
): string | null {
  const result = calcDiscount(price, discountRate, taxRate, roundingMode);
  if (!result) return null;
  return `${formatYen(price)} × (1 − ${formatPercent(discountRate)}) = ${formatYen(result.afterDiscount)}（税抜）、${formatYen(result.afterDiscount)} × (1 + ${formatPercent(taxRate)}) = ${formatYen(result.taxIncluded)}（税込）`;
}

/** 元価格の逆算の式。計算できなければ null。 */
export function originalPriceFormula(
  afterPrice: number | null,
  discountRate: number | null,
): string | null {
  const result = originalPrice(afterPrice, discountRate);
  if (result === null) return null;
  return `${formatYen(afterPrice)} ÷ (1 − ${formatPercent(discountRate)}) = ${formatYen(result)}`;
}

/** 割合の式。計算できなければ null。 */
export function percentFormula(part: number | null, whole: number | null): string | null {
  const result = percentOf(part, whole);
  if (result === null) return null;
  return `${part} ÷ ${whole} × 100 = ${formatPercent(result)}`;
}

/** 増減率の式。計算できなければ null。 */
export function changeRateFormula(before: number | null, after: number | null): string | null {
  const result = changeRate(before, after);
  if (result === null) return null;
  return `(${after} − ${before}) ÷ ${before} × 100 = ${result > 0 ? '+' : ''}${formatPercent(result)}`;
}
