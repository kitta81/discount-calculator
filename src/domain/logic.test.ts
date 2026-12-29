import { describe, expect, it } from 'vitest';
import {
  averageDiscountRate,
  buildHistorySummary,
  changeRateFormula,
  discountFormula,
  originalPriceFormula,
  percentFormula,
  calcDiscount,
  changeRate,
  formatPercent,
  formatHistoryCsv,
  formatResultText,
  formatYen,
  originalPrice,
  percentOf,
  taxExcludedPrice,
  taxIncludedPrice,
  taxRateComparison,
} from './logic';
import { DEFAULT_INPUTS } from './types';

describe('calcDiscount', () => {
  it('割引額・割引後価格・税額・税込価格を計算する', () => {
    expect(calcDiscount(1000, 20, 10)).toEqual({
      discountAmount: 200,
      afterDiscount: 800,
      taxAmount: 80,
      taxIncluded: 880,
    });
  });

  it('円未満は切り捨てる', () => {
    expect(calcDiscount(999, 10, 8)).toEqual({
      discountAmount: 100,
      afterDiscount: 899,
      taxAmount: 71,
      taxIncluded: 970,
    });
  });

  it('割引率0%・税率0%でも計算できる', () => {
    expect(calcDiscount(500, 0, 0)).toEqual({
      discountAmount: 0,
      afterDiscount: 500,
      taxAmount: 0,
      taxIncluded: 500,
    });
  });

  it('割引率100%は割引後0円になる', () => {
    expect(calcDiscount(500, 100, 10)?.afterDiscount).toBe(0);
  });

  it('未入力・負数・率が範囲外なら null', () => {
    expect(calcDiscount(null, 20, 10)).toBeNull();
    expect(calcDiscount(1000, null, 10)).toBeNull();
    expect(calcDiscount(1000, 20, null)).toBeNull();
    expect(calcDiscount(-1, 20, 10)).toBeNull();
    expect(calcDiscount(1000, 101, 10)).toBeNull();
    expect(calcDiscount(1000, 20, -1)).toBeNull();
    expect(calcDiscount(Number.NaN, 20, 10)).toBeNull();
  });
});

describe('taxIncludedPrice / taxExcludedPrice', () => {
  it('税抜から税込、税込から税抜を計算する', () => {
    expect(taxIncludedPrice(1000, 10)).toBe(1100);
    expect(taxIncludedPrice(1000, 8)).toBe(1080);
    expect(taxExcludedPrice(1100, 10)).toBe(1000);
    expect(taxExcludedPrice(1080, 8)).toBe(1000);
  });

  it('不正な入力は null', () => {
    expect(taxIncludedPrice(null, 10)).toBeNull();
    expect(taxExcludedPrice(-100, 10)).toBeNull();
    expect(taxIncludedPrice(100, 101)).toBeNull();
  });
});

describe('originalPrice', () => {
  it('割引後価格と割引率から元価格を逆算する', () => {
    expect(originalPrice(800, 20)).toBe(1000);
    expect(originalPrice(500, 0)).toBe(500);
    expect(originalPrice(333, 10)).toBe(370);
  });

  it('割引率100%や不正な入力は null', () => {
    expect(originalPrice(800, 100)).toBeNull();
    expect(originalPrice(null, 20)).toBeNull();
    expect(originalPrice(800, -5)).toBeNull();
  });
});

describe('percentOf / changeRate', () => {
  it('割合と増減率を計算する', () => {
    expect(percentOf(30, 200)).toBe(15);
    expect(percentOf(1, 3)).toBe(33.33);
    expect(changeRate(100, 120)).toBe(20);
    expect(changeRate(200, 150)).toBe(-25);
    expect(changeRate(100, 100)).toBe(0);
  });

  it('ゼロ除算や不正な入力は null', () => {
    expect(percentOf(30, 0)).toBeNull();
    expect(changeRate(0, 100)).toBeNull();
    expect(percentOf(null, 200)).toBeNull();
    expect(changeRate(100, -1)).toBeNull();
  });
});

describe('formatYen / formatPercent', () => {
  it('表示形式に整える', () => {
    expect(formatYen(1234)).toBe('1,234円');
    expect(formatYen(0)).toBe('0円');
    expect(formatYen(null)).toBe('—');
    expect(formatPercent(15)).toBe('15%');
    expect(formatPercent(-25)).toBe('-25%');
    expect(formatPercent(null)).toBe('—');
  });
});

describe('formatResultText', () => {
  it('結果行を「ラベル: 値」の複数行テキストにする', () => {
    expect(
      formatResultText([
        { label: '割引額', value: '200円' },
        { label: '税込価格', value: '880円' },
      ]),
    ).toBe('割引額: 200円\n税込価格: 880円');
    expect(formatResultText([])).toBe('');
  });
});

describe('buildHistorySummary', () => {
  it('3カード分の要約を作る', () => {
    expect(buildHistorySummary(DEFAULT_INPUTS)).toBe(
      '元価格1,000円・20%引き・税10% → 税込880円 / 割引後800円・20%引き → 元価格1,000円 / 30は200の15% / 100→120は+20%',
    );
  });

  it('計算できない項目は除き、全て計算できなければ null', () => {
    expect(buildHistorySummary({ ...DEFAULT_INPUTS, price: null, part: null, before: null })).toBe(
      '割引後800円・20%引き → 元価格1,000円',
    );
    expect(
      buildHistorySummary({
        price: null,
        discountRate: null,
        taxRate: null,
        afterPrice: null,
        reverseRate: null,
        part: null,
        whole: null,
        before: null,
        after: null,
      }),
    ).toBeNull();
  });
});

describe('averageDiscountRate', () => {
  const entry = (summary: string) => ({
    id: summary,
    createdAt: '2026-12-30T00:00:00.000Z',
    summary,
  });
  it('履歴要約中の「%引き」を全件集めて平均と件数を返す', () => {
    expect(
      averageDiscountRate([
        entry('元価格1,000円・20%引き・税10% → 税込880円 / 割引後800円・20%引き → 元価格1,000円'),
        entry('元価格500円・10%引き・税8% → 税込486円'),
      ]),
    ).toEqual({ average: 16.7, count: 3 });
    expect(averageDiscountRate([entry('12.5%引き'), entry('7.5%引き')])).toEqual({
      average: 10,
      count: 2,
    });
  });
  it('割引率を含む履歴がなければ null（税率や割合は数えない）', () => {
    expect(averageDiscountRate([])).toBeNull();
    expect(averageDiscountRate([entry('30は200の15% / 税10%')])).toBeNull();
  });
});

describe('計算式の生成', () => {
  it('割引計算の式に現在の入力値を当てはめる', () => {
    expect(discountFormula(1000, 20, 10)).toBe(
      '1,000円 × (1 − 20%) = 800円（税抜）、800円 × (1 + 10%) = 880円（税込）',
    );
    expect(discountFormula(null, 20, 10)).toBeNull();
    expect(discountFormula(1000, 101, 10)).toBeNull();
  });

  it('元価格の逆算の式を生成する', () => {
    expect(originalPriceFormula(800, 20)).toBe('800円 ÷ (1 − 20%) = 1,000円');
    expect(originalPriceFormula(800, 100)).toBeNull();
    expect(originalPriceFormula(null, 20)).toBeNull();
  });

  it('割合の式を生成する', () => {
    expect(percentFormula(30, 200)).toBe('30 ÷ 200 × 100 = 15%');
    expect(percentFormula(30, 0)).toBeNull();
    expect(percentFormula(null, 200)).toBeNull();
  });

  it('増減率の式を生成し、減少は符号付きで示す', () => {
    expect(changeRateFormula(100, 120)).toBe('(120 − 100) ÷ 100 × 100 = +20%');
    expect(changeRateFormula(200, 150)).toBe('(150 − 200) ÷ 200 × 100 = -25%');
    expect(changeRateFormula(100, 100)).toBe('(100 − 100) ÷ 100 × 100 = 0%');
    expect(changeRateFormula(0, 100)).toBeNull();
    expect(changeRateFormula(100, null)).toBeNull();
  });
});

describe('taxRateComparison', () => {
  it('割引後価格について税率8%と10%の税込価格と差額を計算する', () => {
    expect(taxRateComparison(1000, 20)).toEqual({
      taxIncluded8: 864,
      taxIncluded10: 880,
      difference: 16,
    });
  });

  it('円未満は切り捨てる', () => {
    // 割引後899円: 899*1.08=970.92→970、899*1.10=988.9→988、差額18円
    expect(taxRateComparison(999, 10)).toEqual({
      taxIncluded8: 970,
      taxIncluded10: 988,
      difference: 18,
    });
  });

  it('未入力・不正な入力は null', () => {
    expect(taxRateComparison(null, 20)).toBeNull();
    expect(taxRateComparison(1000, null)).toBeNull();
    expect(taxRateComparison(-1, 20)).toBeNull();
    expect(taxRateComparison(1000, 101)).toBeNull();
  });
});

describe('formatHistoryCsv', () => {
  it('ヘッダー付きで追加日時と要約をCSVにする', () => {
    expect(
      formatHistoryCsv([
        { id: '2', createdAt: '2026-12-28T00:00:00.000Z', summary: '新しい計算' },
        { id: '1', createdAt: '2026-12-27T00:00:00.000Z', summary: '古い計算' },
      ]),
    ).toBe('追加日時,要約\n2026-12-28T00:00:00.000Z,新しい計算\n2026-12-27T00:00:00.000Z,古い計算');
  });

  it('カンマ・二重引用符・改行を含む要約をエスケープする', () => {
    expect(
      formatHistoryCsv([{ id: '1', createdAt: '2026-12-28T00:00:00.000Z', summary: 'a,b"c\nd' }]),
    ).toBe('追加日時,要約\n2026-12-28T00:00:00.000Z,"a,b""c\nd"');
  });

  it('履歴が空ならヘッダーのみ', () => {
    expect(formatHistoryCsv([])).toBe('追加日時,要約');
  });
});

describe('端数処理の切り替え（四捨五入）', () => {
  it('calcDiscount は四捨五入で割引後価格と税込価格を求める', () => {
    expect(calcDiscount(999, 10, 8, 'round')).toEqual({
      discountAmount: 100,
      afterDiscount: 899,
      taxAmount: 72,
      taxIncluded: 971,
    });
    expect(calcDiscount(995, 10, 10, 'round')).toEqual({
      discountAmount: 99,
      afterDiscount: 896,
      taxAmount: 90,
      taxIncluded: 986,
    });
    // 既定（切り捨て）は従来どおり
    expect(calcDiscount(999, 10, 8)?.taxIncluded).toBe(970);
    expect(calcDiscount(999, 10, 8, 'floor')?.taxIncluded).toBe(970);
  });

  it('税込・税抜変換と税率比較も四捨五入に追随する', () => {
    expect(taxIncludedPrice(999, 8, 'round')).toBe(1079);
    expect(taxIncludedPrice(999, 8)).toBe(1078);
    expect(taxExcludedPrice(1050, 10, 'round')).toBe(955);
    expect(taxExcludedPrice(1050, 10)).toBe(954);
    expect(taxRateComparison(999, 10, 'round')).toEqual({
      taxIncluded8: 971,
      taxIncluded10: 989,
      difference: 18,
    });
  });

  it('計算式と履歴要約も四捨五入に追随する', () => {
    expect(discountFormula(999, 10, 8, 'round')).toBe(
      '999円 × (1 − 10%) = 899円（税抜）、899円 × (1 + 8%) = 971円（税込）',
    );
    expect(
      buildHistorySummary({ ...DEFAULT_INPUTS, price: 999, discountRate: 10, taxRate: 8 }, 'round'),
    ).toBe(
      '元価格999円・10%引き・税8% → 税込971円 / 割引後800円・20%引き → 元価格1,000円 / 30は200の15% / 100→120は+20%',
    );
  });
});
