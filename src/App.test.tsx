import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { HISTORY_KEY, INPUTS_KEY } from './domain/storage';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('初期値で割引・税込・逆算・割合を即計算して表示する', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: '割引・割合計算ツール' })).toBeInTheDocument();
    const discount = screen.getByLabelText('割引計算の結果');
    expect(discount).toHaveTextContent('200円');
    expect(discount).toHaveTextContent('800円');
    expect(discount).toHaveTextContent('880円');
    expect(discount).toHaveTextContent('1,100円');
    expect(screen.getByLabelText('逆算の結果')).toHaveTextContent('1,000円');
    const ratio = screen.getByLabelText('割合計算の結果');
    expect(ratio).toHaveTextContent('15%');
    expect(ratio).toHaveTextContent('+20%');
  });

  it('入力を変えると結果が更新され、入力が保存される', async () => {
    const user = userEvent.setup();
    render(<App />);
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '2000');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('1,760円');
    const saved = JSON.parse(localStorage.getItem(INPUTS_KEY) ?? '{}') as {
      inputs: { price: number };
    };
    expect(saved.inputs.price).toBe(2000);
  });

  it('割引前後の差額（割引額）を3桁区切りで強調表示する', async () => {
    const user = userEvent.setup();
    render(<App />);
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '10000');
    const amount = within(screen.getByLabelText('割引計算の結果')).getByText('2,000円');
    expect(amount).toBeInTheDocument();
    expect(amount).toHaveStyle({ fontWeight: '700' });
  });

  it('入力を空にすると結果は — になる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.clear(screen.getByLabelText('割引後の価格'));
    expect(screen.getByLabelText('逆算の結果')).toHaveTextContent('—');
  });

  it('税率ボタンで消費税率を切り替えられる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '税率8%（軽減）' }));
    expect(screen.getByLabelText('消費税率')).toHaveValue('8');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('864円');
    await user.click(screen.getByRole('button', { name: '税率10%' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('880円');
  });

  it('税率8%と10%の比較を表示し、消費税率入力を変えても変わらない', async () => {
    const user = userEvent.setup();
    render(<App />);
    const discount = screen.getByLabelText('割引計算の結果');
    expect(discount).toHaveTextContent('税率8%の税込価格');
    expect(discount).toHaveTextContent('864円');
    expect(discount).toHaveTextContent('税率10%の税込価格');
    expect(discount).toHaveTextContent('税率の差額（10%−8%）');
    expect(discount).toHaveTextContent('16円');
    const taxRate = screen.getByLabelText('消費税率');
    await user.clear(taxRate);
    await user.type(taxRate, '5');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('864円');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('16円');
  });

  it('保存済みの入力を復元する', () => {
    localStorage.setItem(
      INPUTS_KEY,
      JSON.stringify({
        version: 1,
        inputs: {
          price: 500,
          discountRate: 10,
          taxRate: 10,
          afterPrice: 450,
          reverseRate: 10,
          part: 1,
          whole: 4,
          before: 200,
          after: 100,
        },
      }),
    );
    render(<App />);
    expect(screen.getByLabelText('元価格')).toHaveValue('500');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('495円');
    expect(screen.getByLabelText('割合計算の結果')).toHaveTextContent('25%');
    expect(screen.getByLabelText('割合計算の結果')).toHaveTextContent('-50%');
  });

  it('初期値に戻すボタンで入力が初期値に戻る', async () => {
    const user = userEvent.setup();
    render(<App />);
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '3000');
    await user.click(screen.getByRole('button', { name: '初期値に戻す' }));
    expect(screen.getByLabelText('元価格')).toHaveValue('1000');
  });

  it('結果をコピーすると全行がクリップボードへ入り成功表示になる', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: 割引計算' }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('税込価格: 880円'));
    expect(writeText.mock.calls[0][0]).toContain('割引額: 200円');
    expect(await screen.findByText('コピーしました')).toBeInTheDocument();
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '2000');
    expect(screen.getByRole('button', { name: 'コピーボタン: 割引計算' })).toHaveTextContent(
      '結果をコピー',
    );
  });

  it('クリップボードが使えない場合は失敗表示になる', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: 逆算' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('clipboard自体がない環境では失敗表示になる', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: 'コピーボタン: 割合計算' }));
    expect(await screen.findByText('コピーできませんでした')).toBeInTheDocument();
  });

  it('割引率プリセットで割引率を設定できる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '30%引き' }));
    expect(screen.getByLabelText('割引率')).toHaveValue('30');
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('770円');
    await user.click(screen.getByRole('button', { name: '50%引き' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('550円');
    await user.click(screen.getByRole('button', { name: '10%引き' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('990円');
    await user.click(screen.getByRole('button', { name: '20%引き' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('880円');
  });

  it('逆算の割引率プリセットで逆算の割引率を設定できる', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '逆算50%引き' }));
    expect(screen.getByLabelText('逆算の割引率')).toHaveValue('50');
    expect(screen.getByLabelText('逆算の結果')).toHaveTextContent('1,600円');
  });
});

describe('計算履歴', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('現在の計算を履歴に追加でき、保存され、クリアできる', async () => {
    const user = userEvent.setup();
    render(<App />);
    expect(screen.getByText('履歴はまだありません。')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '現在の計算を履歴に追加' }));
    const list = screen.getByLabelText('計算履歴の一覧');
    expect(list).toHaveTextContent('元価格1,000円・20%引き・税10% → 税込880円');
    expect(screen.getByText('平均割引率: 20.0%（2件）')).toBeInTheDocument();
    const saved = JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '{}') as {
      entries: { summary: string }[];
    };
    expect(saved.entries).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: '履歴をクリア' }));
    expect(screen.getByText('履歴はまだありません。')).toBeInTheDocument();
  });

  it('履歴をCSVコピーでき、履歴が空のときはボタンが無効', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    expect(screen.getByRole('button', { name: '履歴をCSVコピー' })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: '現在の計算を履歴に追加' }));
    const button = screen.getByRole('button', { name: '履歴をCSVコピー' });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('追加日時,要約\n'));
    expect(writeText.mock.calls[0][0]).toContain('元価格1,000円・20%引き・税10% → 税込880円');
    expect(await screen.findByText('CSVをコピーしました')).toBeInTheDocument();
  });

  it('履歴のCSVコピーでクリップボードが使えない場合は失敗表示になる', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'));
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: '現在の計算を履歴に追加' }));
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(await screen.findByText('CSVをコピーできませんでした')).toBeInTheDocument();
  });

  it('履歴のCSVコピーでclipboard自体がない環境では失敗表示になる', async () => {
    const user = userEvent.setup();
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
    render(<App />);
    await user.click(screen.getByRole('button', { name: '現在の計算を履歴に追加' }));
    await user.click(screen.getByRole('button', { name: '履歴をCSVコピー' }));
    expect(await screen.findByText('CSVをコピーできませんでした')).toBeInTheDocument();
  });

  it('保存済みの履歴を復元する', () => {
    localStorage.setItem(
      HISTORY_KEY,
      JSON.stringify({
        version: 1,
        entries: [{ id: '1', createdAt: '2026-12-25T00:00:00.000Z', summary: '保存済みの計算' }],
      }),
    );
    render(<App />);
    expect(screen.getByLabelText('計算履歴の一覧')).toHaveTextContent('保存済みの計算');
  });
});

describe('計算式の表示', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('各カードに現在の入力値を当てはめた計算式を表示する', () => {
    render(<App />);
    expect(screen.getByTestId('割引計算の計算式')).toHaveTextContent(
      '1,000円 × (1 − 20%) = 800円（税抜）、800円 × (1 + 10%) = 880円（税込）',
    );
    expect(screen.getByTestId('逆算の計算式')).toHaveTextContent('800円 ÷ (1 − 20%) = 1,000円');
    expect(screen.getByTestId('割合計算の計算式')).toHaveTextContent('30 ÷ 200 × 100 = 15%');
    expect(screen.getByTestId('増減率の計算式')).toHaveTextContent(
      '(120 − 100) ÷ 100 × 100 = +20%',
    );
  });

  it('入力を変えると計算式も更新され、計算できない入力では式を表示しない', async () => {
    const user = userEvent.setup();
    render(<App />);
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '2000');
    expect(screen.getByTestId('割引計算の計算式')).toHaveTextContent(
      '2,000円 × (1 − 20%) = 1,600円（税抜）',
    );
    await user.clear(price);
    expect(screen.queryByTestId('割引計算の計算式')).not.toBeInTheDocument();
  });
});

describe('端数処理の切り替え', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('初期は切り捨てで、四捨五入に切り替えると金額が変わり、戻せる', async () => {
    const user = userEvent.setup();
    render(<App />);
    const price = screen.getByLabelText('元価格');
    await user.clear(price);
    await user.type(price, '999');
    // 999円・20%引き・税10%: 割引後799円、税込878.9円→切り捨て878円
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('878円');
    expect(screen.getByText(/金額の円未満は切り捨てです/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '四捨五入' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('879円');
    expect(screen.getByText(/金額の円未満は四捨五入です/)).toBeInTheDocument();
    // 元価格の逆算は切り替えの影響を受けない
    expect(screen.getByLabelText('逆算の結果')).toHaveTextContent('1,000円');
    await user.click(screen.getByRole('button', { name: '切り捨て' }));
    expect(screen.getByLabelText('割引計算の結果')).toHaveTextContent('878円');
  });

  it('初期値に戻すと端数処理も切り捨てに戻る', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: '四捨五入' }));
    expect(screen.getByText(/金額の円未満は四捨五入です/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '初期値に戻す' }));
    expect(screen.getByText(/金額の円未満は切り捨てです/)).toBeInTheDocument();
    expect(screen.getByLabelText('元価格')).toHaveValue('1000');
  });
});
