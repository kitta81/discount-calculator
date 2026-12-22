/** 計算入力。金額は円、率はパーセント（例: 10 は 10%）。null は未入力。 */
export interface CalcInputs {
  price: number | null;
  discountRate: number | null;
  taxRate: number | null;
  afterPrice: number | null;
  reverseRate: number | null;
  part: number | null;
  whole: number | null;
  before: number | null;
  after: number | null;
}

export const DEFAULT_INPUTS: CalcInputs = {
  price: 1000,
  discountRate: 20,
  taxRate: 10,
  afterPrice: 800,
  reverseRate: 20,
  part: 30,
  whole: 200,
  before: 100,
  after: 120,
};
